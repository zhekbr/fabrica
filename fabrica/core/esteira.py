"""Esteira única de produção da Fábrica de Vídeos.

Centraliza a ordem oficial das etapas (mapa → narração/cenas → acervo + IA adiantada → conferência + IA ao fundo →
imagens → fechamento/garantia → animações/trilha/render adiantado → qualidade/tempos) para que tanto o editor/API
(`fabrica/api.py`) quanto o terminal/robô (`fabrica/cli.py`) executem exatamente o mesmo fluxo.
"""
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from datetime import datetime
import os
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Set

from fabrica.core import cenas, qualidade
from fabrica.provedores import video_ia
from fabrica.etapas import animacoes, animation_ai, avatar, corrigir, diretor_criativo, efeitos, imagens, midia, narracao, render, roteirista, trilha
from fabrica.infra import memoria_claude, skills_canal, tempos, vez
from fabrica.core.projeto import Projeto

# Ordem oficial e declarativa das fases da esteira de criação (antes do render final).
ETAPAS: tuple[str, ...] = (
    "mapa",
    "narracao",
    "cenas",
    "animacao_total",
    "midia",
    "conferir",
    "imagens",
    "completar",
    "animacao_complementar",
    "efeitos",
    "video_ia",
    "paralelo_final",
    "qualidade_e_tempos",
)

RODADAS_PARA_COMPLETAR = 3


class ParadaPrecisaDeVoce(Exception):
    """Situação que repetir não resolve (sem foto nos bancos, chave inválida, teto pago): pede ação da pessoa."""


# -----------------------------------------------------------------------------
# Utilitários de estado de cenas da esteira
# -----------------------------------------------------------------------------

def _nomes_em(pasta: Path, sub: str) -> set:
    """Os nomes dentro de uma subpasta do projeto, de uma vez só (em minúsculas: o Windows não diferencia)."""
    try:
        return {e.name.lower() for e in os.scandir(pasta / sub)}
    except OSError:
        return set()


def _cenas_sem_arquivo(pasta: Path, lista_cenas: List[dict]) -> List[int]:
    """Cenas sem arquivo de mídia/imagem no disco, lendo cada pasta uma única vez."""
    dentro: Dict[str, set] = {}

    def tem(caminho: str) -> bool:
        sub, _, nome = caminho.replace("\\", "/").rpartition("/")
        if sub not in dentro:
            dentro[sub] = _nomes_em(pasta, sub)
        return nome.lower() in dentro[sub]

    faltam = []
    for c in lista_cenas:
        m = c.get("midia")
        arquivo = m.get("arquivo") if m else None
        if not tem(str(arquivo) if arquivo else f"imagens/{c['n']:04d}.png"):
            faltam.append(c["n"])
    return faltam


def cenas_sem_arquivo(p: Projeto) -> List[int]:
    """Cenas que o render recusaria: a mesma regra do render.origem_da_cena."""
    return _cenas_sem_arquivo(p.pasta, p.ler_json("cenas.json")["cenas"])


def soltar_midia_sumida(p: Projeto) -> None:
    """Cena que aponta para um arquivo que não existe mais volta a esperar material, para a busca pegar ela."""
    dados = p.ler_json("cenas.json")
    mexeu = False
    for c in dados["cenas"]:
        m = c.get("midia")
        if m and m.get("arquivo") and not (p.pasta / m["arquivo"]).exists():
            c.pop("midia", None)
            mexeu = True
    if mexeu:
        p.salvar_json("cenas.json", dados)


def marcar_sem_foto_no_banco(p: Projeto, log: Callable[[str], None] = print) -> list[int]:
    """A cena de acervo que terminou a esteira sem nenhuma foto passa a ser cena de IA (sem_midia_real)."""
    dados = p.ler_json("cenas.json")
    sem_arquivo = set(cenas_sem_arquivo(p))
    marcadas = [
        c for c in dados["cenas"]
        if c["n"] in sem_arquivo and not c.get("midia") and not midia.precisa_ia(c)
    ]
    if not marcadas:
        return []
    for c in marcadas:
        c["sem_midia_real"] = True
    p.salvar_json("cenas.json", dados)
    log(
        f"  {len(marcadas)} cena(s) sem nenhuma foto no banco viram imagem de IA: "
        + ", ".join(str(c["n"]) for c in marcadas[:30])
    )
    return [c["n"] for c in marcadas]


def aprovada_na_captura(cena: dict, minima: float) -> bool:
    """Indica se a cena já foi aprovada pelo Jev durante a captura (dispensa nova conferência)."""
    cap = cena.get("captura") or {}
    return bool(cap.get("conferida") and not cap.get("suspeita") and (cap.get("nota") or 0) >= minima)


# -----------------------------------------------------------------------------
# Contexto e orquestrador único
# -----------------------------------------------------------------------------

@dataclass
class ContextoEsteira:
    """Adapta a esteira única a diferentes interfaces (API/editor ou CLI/robô)."""

    projeto: Projeto
    log: Callable[[str], None] = print
    executar: Optional[Callable[[str, Callable[[], Any]], Any]] = None
    ao_progresso: Optional[Callable[..., None]] = None
    feitas: Set[str] = field(default_factory=set)
    ao_concluir_etapa: Optional[Callable[[str], None]] = None
    ao_esperar_agente: Optional[Callable[[Any], None]] = None
    trava_animacoes: Any = None
    conferir_cenas: Optional[List[int]] = None
    conferir_forcadas: Set[int] = field(default_factory=set)
    forcar: bool = False
    imagens_direto: bool = False
    incluir_efeitos: bool = True
    inicio_iso: Optional[str] = None

    def progresso(self, **campos: Any) -> None:
        if self.ao_progresso:
            self.ao_progresso(**campos)

    def marcar(self, etapa: str) -> None:
        self.feitas.add(etapa)
        if self.ao_concluir_etapa:
            self.ao_concluir_etapa(etapa)

    def rodar(self, rotulo: str, funcao: Callable[[], Any]) -> Any:
        if self.executar is not None:
            return self.executar(rotulo, funcao)
        with tempos.medir(self.projeto, rotulo, log=self.log):
            return funcao()


def executar_criacao(ctx: ContextoEsteira) -> Dict[str, Any]:
    """Executa a esteira completa de criação de um vídeo (até antes do render final).

    Retorna um dicionário com metadados coletados (qualidade, resumo de tempos, relatório de tempo).
    """
    p = ctx.projeto
    log = ctx.log
    inicio = ctx.inicio_iso or datetime.now().isoformat(timespec="seconds")
    resultado: Dict[str, Any] = {}

    if not ctx.forcar and p.existe("cenas.json"):
        ctx.feitas |= {"mapa", "narracao", "cenas"}
        if (p.pasta / "conferir").exists() and ctx.conferir_cenas is None:
            ctx.feitas.add("conferir")  # conferência paga o Jev: já rodada não roda de novo

    ctx.progresso(status="processando", erro=None, precisa_voce=False, aguardando_ate=None)
    memoria_claude.iniciar_producao(p, log=log)
    skills_canal.preparar_para_producao(p, log=log)

    # ------------------------------------------------------------------
    # PASSO 0 e 1: Mapa do roteiro + Narração em paralelo com JSON de cenas
    # ------------------------------------------------------------------
    agente = cenas_prontas = None
    if "cenas" not in ctx.feitas and roteirista.ativo(p):
        ctx.progresso(etapa="mapa", progresso_pct=8,
                      mensagem="Lendo o roteiro inteiro e montando o mapa do vídeo...")
        mapa_video = ctx.rodar("Mapa do roteiro", lambda: roteirista.mapa(p, log=log, forcar=ctx.forcar))
        ctx.progresso(mapa=mapa_video)
        ctx.marcar("mapa")

        def _montar_cenas():
            dados = ctx.rodar("JSON de cenas", lambda: roteirista.roteiro_de_cenas(p, log=log, forcar=ctx.forcar))
            ctx.progresso(cenas_planejadas=len(dados["cenas"]))
            return dados

        agente = ThreadPoolExecutor(max_workers=1)
        cenas_prontas = agente.submit(_montar_cenas)
    elif "cenas" not in ctx.feitas:
        log("  agente de roteiro desligado neste projeto (perfil com personagem ou efeitos, modo offline "
            "ou roteirista.ativo: false no config.yaml): as cenas seguem pelo caminho antigo")

    if "narracao" not in ctx.feitas:
        ctx.progresso(
            etapa="narracao", passo_atual=1, progresso_pct=15,
            mensagem=("Gravando a narração enquanto o agente monta o JSON das cenas..."
                      if agente else "Gerando áudio da narração e marcando tempo das palavras..."),
        )
        try:
            ctx.rodar("Narração", lambda: narracao.narrar(p, log=log))
        finally:
            if agente:
                agente.shutdown(wait=False)
        ctx.marcar("narracao")

    if diretor_criativo.config(p).get("ativo") and not getattr(p, "offline", False) and p.existe("alinhamento.json"):
        try:
            alin_dc = p.ler_json("alinhamento.json")
            unidades_dc = alin_dc.get("unidades") or []
            if unidades_dc and (ctx.forcar or not p.existe("storyboard_mestre.json")):
                diretor_criativo.planejar_storyboard(p, unidades_dc, log=log, forcar=ctx.forcar)
        except Exception:  # noqa: BLE001 - diretor criativo nunca derruba a esteira
            pass

    if cenas_prontas is not None:
        ctx.progresso(mensagem="Narração pronta! Esperando o agente terminar o JSON das cenas...")
        with tempos.medir(p, "Esperando o JSON de cenas", log=log):
            if ctx.ao_esperar_agente is not None:
                ctx.ao_esperar_agente(cenas_prontas)
            else:
                cenas_prontas.result()

    # ------------------------------------------------------------------
    # PASSO 2: Divisão e encaixe de cenas no tempo real da narração
    # ------------------------------------------------------------------
    if "cenas" not in ctx.feitas:
        ctx.progresso(etapa="cenas", passo_atual=2, progresso_pct=40,
                      mensagem="Encaixando o JSON de cenas no tempo da narração...")
        ctx.rodar("Divisão de cenas", lambda: cenas.planejar(p, log=log))
        ctx.marcar("cenas")

    somente_avatar = avatar.somente_avatar(p.perfil)

    # ------------------------------------------------------------------
    # PASSO 2b: Perfil todo em animação (animation_ai.tudo)
    # ------------------------------------------------------------------
    if not somente_avatar and animation_ai.tudo_pedido(p):
        ctx.progresso(etapa="motion", progresso_pct=40,
                      mensagem="Criando as cenas animadas de todas as cenas...")
        try:
            with tempos.medir(p, "Cenas animadas (vídeo todo)", log=log):
                animation_ai.video_todo(p, log=log)
        except (Exception, SystemExit) as erro_anim:
            log(f"  as cenas animadas falharam, as que faltam seguem com foto: {erro_anim}")

    # ------------------------------------------------------------------
    # PASSOS 3 a 6: Acervo, Conferência, Imagens de IA, Garantia e Animação
    # ------------------------------------------------------------------
    if not somente_avatar:
        # PASSO 3: Busca de acervo + adiantamento de imagens de IA
        ctx.progresso(etapa="midia", passo_atual=3, progresso_pct=65,
                      mensagem="Buscando fotos e vídeos de acervo (Pexels, Pixabay e Wikimedia)...")
        soltar_midia_sumida(p)
        imagens_adiantadas = imagens.adiantar(p, log)
        ctx.rodar("Busca de acervo", lambda: midia.buscar(p, log=log))
        ctx.marcar("midia")

        # PASSO 4: Conferência das cenas de acervo em dúvida (com IA ao fundo)
        cfg_corr = p.config.get("corrigir") or {}
        minima = midia.nota_minima_da_conferencia(p)
        if ctx.conferir_cenas is None:
            na_duvida = {c["n"] for c in corrigir.conferiveis(p) if not aprovada_na_captura(c, minima)}
        else:
            na_duvida = {
                c["n"] for c in corrigir.conferiveis(p, numeros=set(ctx.conferir_cenas))
                if c["n"] in ctx.conferir_forcadas or not aprovada_na_captura(c, minima)
            }
        if not p.offline and "conferir" not in ctx.feitas and cfg_corr.get("automatico", True) and na_duvida:
            ctx.progresso(etapa="conferir", passo_atual=4, progresso_pct=78,
                          mensagem=f"Conferindo as {len(na_duvida)} cena(s) que ficaram na dúvida na captura...")
            log(f"  {len(na_duvida)} cena(s) na dúvida vão para a conferência; as aprovadas na captura ficam como estão")
            try:
                with imagens.ao_fundo(p, log, onde="a conferência"):
                    resultado_conf = ctx.rodar(
                        "Conferência",
                        lambda: corrigir.corrigir(
                            p, numeros=na_duvida, rodadas=cfg_corr.get("rodadas", corrigir.RODADAS),
                            nota_minima=minima, nota_para_trocar=minima, log=log,
                        ),
                    )
                ctx.progresso(conferencia={
                    "avaliadas": resultado_conf["avaliadas"],
                    "trocadas": resultado_conf["trocadas"],
                    "para_revisar": resultado_conf.get("para_revisar", []),
                    "precisam_ia": resultado_conf.get("precisam_ia", []),
                })
            except ParadaPrecisaDeVoce:
                raise
            except (Exception, SystemExit) as erro_conf:
                log(f"  a conferência das cenas falhou, seguindo sem ela: {erro_conf}")
            ctx.marcar("conferir")

        # PASSO 5: Imagens de IA + adiantamento dos clipes do render
        render.adiantar_clipes(p, log)
        ctx.progresso(etapa="imagens", passo_atual=5, progresso_pct=88, mensagem="Gerando imagens de IA...")
        if imagens_adiantadas:
            with tempos.medir(p, "Esperando as imagens adiantadas", log=log):
                imagens_adiantadas.join()
        ctx.rodar("Imagens de IA", lambda: imagens.gerar(p, log=log, direto=ctx.imagens_direto))
        ctx.marcar("imagens")

        # PASSO 6: Completar vazias, tirar repetidas/chroma, conferir completadas e garantia
        for rodada in range(1, RODADAS_PARA_COMPLETAR + 1):
            faltam = cenas_sem_arquivo(p)
            if not faltam:
                break
            ctx.progresso(progresso_pct=94,
                          mensagem=f"Completando {len(faltam)} cena(s) que ficaram sem imagem (rodada {rodada})...")
            log(f"  {len(faltam)} cena(s) sem imagem: " + ", ".join(map(str, faltam[:30])))
            soltar_midia_sumida(p)
            ctx.rodar("Completar cenas", lambda: corrigir.preparar_gratis(p, log=log))
            ctx.rodar("Imagens de IA", lambda: imagens.gerar(p, log=log, direto=ctx.imagens_direto))

        faltam = cenas_sem_arquivo(p)
        if faltam:
            soltar_midia_sumida(p)
            ctx.progresso(progresso_pct=95,
                          mensagem=f"Procurando foto nos bancos para {len(faltam)} cena(s) que ficaram sem imagem...")
            ctx.rodar("Completar cenas", lambda: midia.buscar(p, apenas=set(faltam), log=log, permissivo=True))

        ctx.progresso(progresso_pct=95, mensagem="Conferindo se nenhuma imagem se repete no vídeo...")
        ctx.rodar("Sem imagens repetidas", lambda: midia.tirar_repetidas(p, log=log))

        if not p.offline:
            try:
                ctx.progresso(progresso_pct=96,
                              mensagem="Conferindo com o Jev as cenas completadas no fim (a errada é refeita)...")
                with vez.na_vez("conferencia_completadas", p, log, "conferência das completadas"):
                    with tempos.medir(p, "Conferência das completadas", log=log), \
                            imagens.ao_fundo(p, log, onde="a conferência das completadas"):
                        corrigir.conferir_completadas(p, log=log)
            except ParadaPrecisaDeVoce:
                raise
            except (Exception, SystemExit) as erro_comp:
                log(f"  a conferência das cenas completadas falhou, seguindo sem ela: {erro_comp}")

            try:
                ctx.progresso(progresso_pct=96,
                              mensagem="Trocando por imagem de IA as cenas que ainda não combinam com a fala...")
                with tempos.medir(p, "Garantia das cenas", log=log):
                    corrigir.garantir(p, log=log)
            except ParadaPrecisaDeVoce:
                raise
            except (Exception, SystemExit) as erro_gar:
                log(f"  a garantia das cenas falhou, seguindo sem ela: {erro_gar}")

        if cenas_sem_arquivo(p) and midia.ia_ativa(p):
            marcar_sem_foto_no_banco(p, log)
            ctx.progresso(progresso_pct=97,
                          mensagem=f"Imagem de IA para {len(cenas_sem_arquivo(p))} cena(s) que os bancos não tinham...")
            ctx.rodar("Imagens de IA", lambda: imagens.gerar(p, log=log, direto=ctx.imagens_direto))

        if cenas_sem_arquivo(p):
            por_n = {c["n"]: c for c in p.ler_json("cenas.json")["cenas"]}
            lista = "; ".join(
                f"cena {n} ({por_n[n].get('sujeito') or por_n[n].get('busca')})"
                for n in cenas_sem_arquivo(p)[:15]
            )
            if midia.ia_ativa(p):
                raise ParadaPrecisaDeVoce(
                    f"Nem os bancos nem a imagem de IA entregaram estas cenas: {lista}. Veja o motivo no log e clique em "
                    "Retomar, ou suba uma foto delas no editor."
                )
            raise ParadaPrecisaDeVoce(
                f"Os bancos de imagens não têm nenhuma foto destes assuntos: {lista}. Suba uma foto dessas cenas no editor "
                "(ou ligue a IA no config.yaml) e clique em Retomar."
            )

        render.adiantar_clipes(p, log)

        # PASSO 6b: Cenas animadas complementares (animation_ai)
        if animation_ai.ligado(p):
            ctx.progresso(etapa="motion", progresso_pct=96,
                          mensagem="Procurando onde uma cena animada ajuda o roteiro...")
            try:
                with tempos.medir(p, "Cenas animadas (animation-ai)", log=log):
                    animation_ai.nas_uteis(p, log=log)
            except (Exception, SystemExit) as erro_anim:
                log(f"  as cenas animadas falharam, elas seguem com a foto: {erro_anim}")

    # ------------------------------------------------------------------
    # PASSO 6c: Efeitos sonoros (perfis com efeitos.ativo) e Vídeo de IA
    # ------------------------------------------------------------------
    if ctx.incluir_efeitos and (p.perfil.get("efeitos") or {}).get("ativo"):
        ctx.rodar("Efeitos", lambda: efeitos.gerar(p, log=log))

    if not somente_avatar and video_ia.config(p).get("fracao"):
        ctx.rodar("Vídeo de IA", lambda: video_ia.gerar(p, log=log))

    # ------------------------------------------------------------------
    # PASSOS 7 e 8 + Render adiantado, em paralelo
    # ------------------------------------------------------------------
    def _passo_animacoes():
        if somente_avatar or not animacoes.ligada(p):
            return
        try:
            with tempos.medir(p, "Animações (diagramas, textos, mapas)", log=log):
                resumo_anim = animacoes.gerar(p, log=log, trava=ctx.trava_animacoes)
            ctx.progresso(animacoes={
                "feitas": resumo_anim["feitas"],
                "prontas": resumo_anim["prontas"],
                "ficaram_com_foto": sorted(resumo_anim["falharam"]),
            })
        except (Exception, SystemExit) as erro_anim:
            log(f"  as animações falharam, as cenas seguem com foto: {erro_anim}")

    def _passo_trilha():
        if not trilha.ligada(p):
            return
        try:
            with tempos.medir(p, "Trilha", log=log):
                trilha.gerar(p, log=log)
        except (Exception, SystemExit) as erro_trilha:
            log(f"  a trilha não saiu agora, o render tenta de novo: {erro_trilha}")

    def _adiantar_render():
        if somente_avatar or cenas_sem_arquivo(p):
            return
        try:
            render.adiantar_clipes(p, log)
        except (Exception, SystemExit) as erro_render:
            log(f"  o render adiantado parou, o render de verdade monta o que faltar: {str(erro_render)[:200]}")

    ctx.progresso(etapa="animacoes", progresso_pct=97,
                  mensagem="Animações, trilha e os clipes do render, ao mesmo tempo...")
    with ThreadPoolExecutor(max_workers=3) as juntos:
        for futuro in [juntos.submit(f) for f in (_passo_animacoes, _passo_trilha, _adiantar_render)]:
            futuro.result()

    # ------------------------------------------------------------------
    # PASSO 9: Nota de qualidade e relatório de tempos
    # ------------------------------------------------------------------
    try:
        with tempos.medir(p, "Nota de qualidade", log=log):
            nota = qualidade.registrar(p, "criação", log)
            resultado["qualidade"] = nota
            ctx.progresso(qualidade=nota)
    except (Exception, SystemExit) as erro_q:
        log(f"  a nota de qualidade não saiu: {erro_q}")

    resumo_tempos = tempos.texto_do_resumo(p, desde=inicio or None)
    if resumo_tempos:
        resultado["resumo_tempos"] = resumo_tempos
        log(f"  {resumo_tempos}")
    try:
        from fabrica.infra import relatorio_tempo
        caminho_rel = relatorio_tempo.salvar(p, desde=inicio or None)
        resultado["relatorio_tempo"] = str(caminho_rel)
        log(f"  onde foi o tempo, por IA: {caminho_rel}")
    except Exception as erro_t:
        log(f"  o relatório de tempo não saiu: {erro_t}")

    try:
        memoria_claude.finalizar_producao(p, resultado=resultado, log=log)
    except Exception:  # noqa: BLE001 - memória nunca derruba o encerramento da esteira
        pass
    try:
        skills_canal.atualizar_apos_producao(p, resultado=resultado, log=log)
    except Exception:  # noqa: BLE001 - skills locais nunca derrubam o encerramento da esteira
        pass

    return resultado
