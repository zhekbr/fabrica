"""Monta fabrica/recursos/animation_ai/mundo.json a partir do Natural Earth 110m (domínio público).

Saída:
  viewBox 2000 x 1000, projeção equiretangular (lon -180..180 -> 0..2000, lat 90..-90 -> 0..1000)
  terra:   lista de caminhos SVG (um por país, já simplificados)
  lugares: nome -> [x, y] no mesmo viewBox (o ponto de rótulo do Natural Earth)
"""
import json
import sys
from pathlib import Path

ORIGEM = Path(sys.argv[1])
DESTINO = Path(sys.argv[2])

TOLERANCIA = 0.35     # graus; Douglas-Peucker
AREA_MINIMA = 0.9     # graus^2: tira ilhota que vira um pixel
FORA = {"Antarctica"}  # o mapa da referência não mostra a Antártida


def dp(pontos, tol):
    """Douglas-Peucker."""
    if len(pontos) < 3:
        return pontos
    (x0, y0), (x1, y1) = pontos[0], pontos[-1]
    dx, dy = x1 - x0, y1 - y0
    norma = (dx * dx + dy * dy) ** 0.5
    pior, indice = 0.0, 0
    for i in range(1, len(pontos) - 1):
        x, y = pontos[i]
        d = abs(dy * x - dx * y + x1 * y0 - y1 * x0) / norma if norma else ((x - x0) ** 2 + (y - y0) ** 2) ** 0.5
        if d > pior:
            pior, indice = d, i
    if pior <= tol:
        return [pontos[0], pontos[-1]]
    return dp(pontos[:indice + 1], tol)[:-1] + dp(pontos[indice:], tol)


def area(anel):
    s = 0.0
    for i in range(len(anel) - 1):
        s += anel[i][0] * anel[i + 1][1] - anel[i + 1][0] * anel[i][1]
    return abs(s) / 2


def para_tela(lon, lat):
    return round((lon + 180) * 2000 / 360, 1), round((90 - lat) * 1000 / 180, 1)


def caminho(poligonos):
    partes = []
    for anel in poligonos:
        if len(anel) < 4 or area(anel) < AREA_MINIMA:
            continue
        simples = dp(anel, TOLERANCIA)
        if len(simples) < 4:
            continue
        pontos = [para_tela(lon, lat) for lon, lat in simples]
        partes.append("M" + " ".join(f"{x} {y}" for x, y in pontos) + "Z")
    return "".join(partes)


def aneis(geometria):
    tipo, coords = geometria["type"], geometria["coordinates"]
    if tipo == "Polygon":
        return list(coords)
    if tipo == "MultiPolygon":
        return [anel for poligono in coords for anel in poligono]
    return []


dados = json.loads(ORIGEM.read_text(encoding="utf-8"))
terra, lugares = [], {}
for f in dados["features"]:
    p = f["properties"]
    nome = p.get("NAME_EN") or p.get("NAME") or ""
    if nome in FORA:
        continue
    d = caminho(aneis(f["geometry"]))
    if d:
        terra.append(d)
    if p.get("LABEL_X") is not None and p.get("LABEL_Y") is not None:
        x, y = para_tela(float(p["LABEL_X"]), float(p["LABEL_Y"]))
        for chave in {nome, p.get("NAME"), p.get("ADMIN"), p.get("SOVEREIGNT"), p.get("BRK_NAME")}:
            if chave:
                lugares[str(chave).lower()] = [x, y]

# Lugares que não são país de hoje: impérios, cidades e mares que um roteiro de história cita.
# Coordenadas (lon, lat) do centro aproximado, à mão.
EXTRAS = {
    "persia": (53.0, 32.0), "persian empire": (53.0, 32.0), "pérsia": (53.0, 32.0),
    "rome": (12.5, 41.9), "roman empire": (12.5, 41.9), "roma": (12.5, 41.9),
    "greece": (23.7, 38.0), "macedon": (22.5, 40.8), "grécia": (23.7, 38.0),
    "mongols": (103.0, 46.9), "mongol empire": (103.0, 46.9), "mongóis": (103.0, 46.9),
    "ottoman empire": (32.0, 39.0), "byzantium": (28.9, 41.0), "constantinople": (28.9, 41.0),
    "babylon": (44.4, 32.5), "egypt (ancient)": (31.2, 26.0), "carthage": (10.3, 36.9),
    "britain": (-1.5, 53.0), "great britain": (-1.5, 53.0), "inglaterra": (-1.5, 53.0),
    "holland": (5.3, 52.2), "dutch": (5.3, 52.2), "dutch republic": (5.3, 52.2),
    "amsterdam": (4.9, 52.4), "amsterdã": (4.9, 52.4), "london": (-0.1, 51.5), "londres": (-0.1, 51.5),
    "lisbon": (-9.1, 38.7), "lisboa": (-9.1, 38.7), "madrid": (-3.7, 40.4), "paris": (2.3, 48.9),
    "venice": (12.3, 45.4), "veneza": (12.3, 45.4), "genoa": (8.9, 44.4),
    "new york": (-74.0, 40.7), "nova york": (-74.0, 40.7), "washington": (-77.0, 38.9),
    "beijing": (116.4, 39.9), "pequim": (116.4, 39.9), "shanghai": (121.5, 31.2),
    "tokyo": (139.7, 35.7), "tóquio": (139.7, 35.7), "delhi": (77.2, 28.6), "moscow": (37.6, 55.8),
    "moscou": (37.6, 55.8), "são paulo": (-46.6, -23.5), "sao paulo": (-46.6, -23.5),
    "rio de janeiro": (-43.2, -22.9), "brasília": (-47.9, -15.8), "brasilia": (-47.9, -15.8),
    "porto alegre": (-51.2, -30.0), "serra gaúcha": (-51.5, -29.2), "serra gaucha": (-51.5, -29.2),
    "bento gonçalves": (-51.5, -29.2), "vale dos vinhedos": (-51.5, -29.2),
    "atlantic": (-30.0, 10.0), "atlântico": (-30.0, 10.0), "atlantic ocean": (-30.0, 10.0),
    "pacific": (-150.0, 5.0), "pacífico": (-150.0, 5.0), "pacific ocean": (-150.0, 5.0),
    "indian ocean": (75.0, -15.0), "oceano índico": (75.0, -15.0),
    "baltic": (19.0, 57.5), "the baltic": (19.0, 57.5), "báltico": (19.0, 57.5),
    "mediterranean": (17.0, 35.0), "mediterrâneo": (17.0, 35.0),
    "cape of good hope": (18.5, -34.4), "cabo da boa esperança": (18.5, -34.4),
    "europe": (14.0, 50.0), "europa": (14.0, 50.0), "africa": (20.0, 2.0), "áfrica": (20.0, 2.0),
    "asia": (95.0, 40.0), "ásia": (95.0, 40.0), "america": (-98.0, 39.0), "américa": (-98.0, 39.0),
    "south america": (-60.0, -15.0), "américa do sul": (-60.0, -15.0),
    "north america": (-100.0, 45.0), "américa do norte": (-100.0, 45.0),
    "middle east": (45.0, 28.0), "oriente médio": (45.0, 28.0),
    # portos, cidades e regiões que um documentário cita (2026-11-20)
    "santos": (-46.3, -24.0), "porto de santos": (-46.3, -24.0), "hamburg": (10.0, 53.6), "hamburgo": (10.0, 53.6),
    "trieste": (13.8, 45.6), "roterdã": (4.5, 51.9), "rotterdam": (4.5, 51.9), "antuérpia": (4.4, 51.2),
    "antwerp": (4.4, 51.2), "le havre": (0.1, 49.5), "marselha": (5.4, 43.3), "marseille": (5.4, 43.3),
    "liverpool": (-3.0, 53.4), "glasgow": (-4.3, 55.9), "dublin": (-6.3, 53.3), "berlim": (13.4, 52.5),
    "berlin": (13.4, 52.5), "viena": (16.4, 48.2), "vienna": (16.4, 48.2), "praga": (14.4, 50.1),
    "varsovia": (21.0, 52.2), "istambul": (28.9, 41.0), "istanbul": (28.9, 41.0), "cairo": (31.2, 30.0),
    "dubai": (55.3, 25.2), "mumbai": (72.9, 19.1), "bombaim": (72.9, 19.1), "cingapura": (103.8, 1.4),
    "singapore": (103.8, 1.4), "hong kong": (114.2, 22.3), "seul": (127.0, 37.6), "seoul": (127.0, 37.6),
    "shenzhen": (114.1, 22.5), "cantão": (113.3, 23.1), "guangzhou": (113.3, 23.1), "osaka": (135.5, 34.7),
    "sydney": (151.2, -33.9), "melbourne": (145.0, -37.8), "auckland": (174.8, -36.8),
    "los angeles": (-118.2, 34.1), "chicago": (-87.6, 41.9), "houston": (-95.4, 29.8), "miami": (-80.2, 25.8),
    "boston": (-71.1, 42.4), "san francisco": (-122.4, 37.8), "detroit": (-83.0, 42.3),
    "cidade do méxico": (-99.1, 19.4), "mexico city": (-99.1, 19.4), "bogotá": (-74.1, 4.7),
    "lima": (-77.0, -12.0), "santiago": (-70.7, -33.4), "buenos aires": (-58.4, -34.6),
    "montevidéu": (-56.2, -34.9), "caracas": (-66.9, 10.5), "havana": (-82.4, 23.1),
    "lagos": (3.4, 6.5), "nairóbi": (36.8, -1.3), "nairobi": (36.8, -1.3), "joanesburgo": (28.0, -26.2),
    "johannesburg": (28.0, -26.2), "cidade do cabo": (18.4, -33.9), "cape town": (18.4, -33.9),
    "adis abeba": (38.7, 9.0), "addis ababa": (38.7, 9.0), "casablanca": (-7.6, 33.6),
    # os estados e as cidades do Brasil que mais aparecem
    "minas gerais": (-44.6, -18.5), "são paulo (estado)": (-48.6, -22.3), "espírito santo": (-40.3, -19.6),
    "bahia": (-41.7, -12.6), "paraná": (-51.6, -24.6), "rio grande do sul": (-53.2, -30.0),
    "santa catarina": (-50.2, -27.3), "goiás": (-49.3, -15.9), "mato grosso": (-55.9, -12.9),
    "pará": (-52.3, -3.8), "amazonas": (-64.7, -4.2), "ceará": (-39.4, -5.2), "pernambuco": (-37.9, -8.4),
    "belo horizonte": (-43.9, -19.9), "salvador": (-38.5, -12.9), "recife": (-34.9, -8.1),
    "fortaleza": (-38.5, -3.7), "manaus": (-60.0, -3.1), "belém": (-48.5, -1.5), "curitiba": (-49.3, -25.4),
    "campinas": (-47.1, -22.9), "santos dumont": (-43.5, -21.5),
}
for chave, (lon, lat) in EXTRAS.items():
    lugares[chave] = list(para_tela(lon, lat))

saida = {
    "fonte": "Natural Earth 110m admin-0 countries (domínio público, naturalearthdata.com)",
    "viewBox": [2000, 1000],
    "terra": terra,
    "lugares": lugares,
}
DESTINO.write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(terra)} países, {len(lugares)} lugares, {DESTINO.stat().st_size / 1024:.0f} KB")
