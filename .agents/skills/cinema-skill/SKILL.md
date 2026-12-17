---
name: cinema-skill
description: Builds cinematic 4K animated shots and motion-graphic widgets in Blender,
  starting from a Higgsfield reference frame the user approves first. Use ONLY when
  the user types /cinema-skill, or explicitly asks for a cinematic animated shot,
  3D motion graphic, documentary-style b-roll clip, animated UI widget or title card
  to be built and rendered (in Blender, with or without Higgsfield). Do not use for
  editing existing footage, writing scripts or voiceover, one-off image generation,
  general Blender questions, or ordinary chat.
---

# Cinema Skill

Turn a short idea plus a reference image into a finished, high-budget-looking animated shot. The skill encodes one creator's working method and every fix learned while making about twenty shots, so a new shot lands close on the first try instead of repeating the same mistakes.

The method in one line: **agree on a picture first, build to that picture, prove it with one frame, then render.**

## What the user gives you

- A short prompt describing the shot ("a 4-second shot of ...").
- Usually a reference image or screenshots of the look they want. Start, middle and end screenshots are best, because they show the motion as well as the look.
- Sometimes their own 3D models, footage or text.

If the prompt is missing something the shot cannot be built without (on-screen text, or a model for a hero character), ask for it once, alongside the reference frame. Otherwise make a sensible choice and state it.

## Step 1: Check what is connected

Look at the tools in the session before doing anything else. This decides the route, and it is done silently.

| Connected | Route |
|---|---|
| Higgsfield image generation and Blender | Full route: reference frame, approval, Blender build. Best results. |
| Blender only | Skip the generated frame. Work from the user's prompt and screenshots, and lean harder on the test frame in Step 5. |
| Higgsfield only | Generate and approve the frame, then build with the best animation tool the session has (see "Without Blender"). |
| Neither | Write the full shot brief (Step 3) and tell the user which connection gets them the rest. |

"Blender connected" means a tool that runs Python inside the user's Blender. "Higgsfield image generation" means a tool that actually creates images; a Higgsfield connector that can only browse models or past generations does not count.

## Step 2: Reference first

The approved frame is the contract for the whole build. Fixing a still costs seconds; discovering a wrong look after a three-hour render costs the evening. So nothing gets built until the user has said yes to a picture.

1. Study whatever the user attached: layout, palette, type, lighting, how much is in focus.
2. Expand their short prompt into a full frame prompt. Pick the nearest recipe from the library (Step 3 table) and borrow its structure. Describe **one moment**: the frame where the most elements are visible and the idea reads at a glance. Spell out every piece of on-screen text in quotes, the lighting, the depth of field and the finish.
3. Generate it with Higgsfield:
   - Model: **GPT Image 2.6 Sunburst** (id `gpt_image_2_6`). If the user's Higgsfield does not offer it, list the models and use the highest-quality general image model, and say which one.
   - Resolution: **4K**. Quality: high. Aspect 16:9 unless the user asked for vertical.
   - Pass the user's reference image in as an image reference so the frame follows it.
   - One image per generation. Each one spends the user's credits, so offer variations only if they ask.
4. Show the frame and ask for a yes or for changes. Regenerate until they confirm.

No Higgsfield: say plainly that there is no generated reference this time, describe the planned frame in a few lines, and get a yes on that instead.

Higgsfield is also useful **inside** a shot: printed artwork, photos, labels, card art, backdrop plates. Generate those as images and use them as textures.

## Step 3: Write the shot brief

Before touching Blender, write the brief in the layout the proven prompts use. It keeps the build honest and gives the user one last cheap place to correct course.

```
Shot: <name>, <seconds> s (<frames> frames), 3840x2160, 30 fps, Cycles
Design: what is in frame, where, all on-screen text in quotes
Animation: each move as a bullet, with timing (seconds or frames)
Lighting: key, rim, fill, practicals, haze
Finish: grade, bloom, grain, vignette
Assets: which supplied models and images are used, and for what
Output: where files are saved, what is delivered
```

Read the matching recipe file before writing the brief. Each recipe holds the prompt that worked and what went wrong before it did.

| The user wants | Read |
|---|---|
| A hero object with callout lines and labels, a see-through anatomy shot, a globe or map highlight | `references/recipes-documentary.md` |
| A desk or evidence board, a page reveal, a character with floating displays, a giant set with tiny figures, a price or auction callout, magazines or comics, a light table collage, a title card | `references/recipes-case-file-series.md` |
| A drifting figure with glowing text, a collectible card reveal, a hand with puppet strings, a callout card that follows a subject | `references/recipes-astronaut-and-puppet.md` |
| A 3-second UI widget (scan, map, code entry, lock), or rendering a set of clips together | `references/recipes-ui-widgets.md` |
| A route traced on a map, a bar chart, a line graph, a timeline, a statistic shown as people, a side-by-side comparison | `references/recipes-maps-and-data.md` |
| A product hero shot, an exploded view, a logo reveal, moving type or a quote, a lower third or other overlay for footage, a phone screen | `references/recipes-product-and-brand.md` |
| An old photo given depth, a newspaper headline, the user's footage on a period TV, a strategy or battle table, a flight over terrain | `references/recipes-archive-and-history.md` |
| A city at night, a network of glowing nodes, DNA or another science subject, a domino chain, stacks of money, a miniature room, a looping background | `references/recipes-worlds-and-metaphors.md` |

The first four files are the original library: prompts that were rendered and fixed until they worked. The last four are the extended library: prompts written to the same method to cover more kinds of shot, not yet rendered. Use both the same way, but with an extended recipe expect one more round of fixes at the test frame, and tell the user when a recipe is untested if they ask how sure the result is.

Nothing matches: use the closest recipe for structure and the house rules below for everything else. The recipes are examples of the method, not a fixed menu. `references/rescue-guide.md` has a table for matching any shot to a structure, and seven questions to answer before writing the brief.

## Step 4: Build in Blender

Read `references/blender-playbook.md` before the first Blender call. It covers scene setup, the technical fixes behind the house rules, and how to check your own work.

Read `references/craft-and-techniques.md` as well when the shot needs anything beyond that: writing a stronger reference-frame prompt, lens and lighting choices, timing, changes between Blender versions, transparent backgrounds, loops, physics, crowds of objects, footage or photos inside a shot, maps, data, or vertical video.

Build in this order: assets and layout, materials, lighting, camera move, element animation, finish. Put every move on the Blender timeline so the user can scrub it. Save the project early and often.

## Step 5: One frame before the full render

Render one 4K still at the hero moment (the same moment as the reference frame). Look at it yourself, compare it with the reference point by point, fix what does not match, and only then show the user. For a shot with a big change (a page reveal, a wide opening and a pushed-in ending), render one still of each state.

Do not start the full render until the user approves the still. This step is what makes "close on the first try" true.

If the still does not look good, or the user says something is off and cannot say what, read `references/rescue-guide.md`. It lists what to fix first, the usual cause behind each symptom, and how to simplify a shot that is still not working after two rounds of fixes.

## Step 6: Render and deliver

- Time one frame at final settings and multiply by the frame count. Keep the whole render **under three hours**; lower samples before lowering resolution.
- Render in the background so Blender stays usable, and keep the computer awake for the duration.
- Check the first few finished frames before letting the rest run.
- Deliver a 4K 30 fps MP4 plus the individual frames, saved in the user's Downloads folder (a subfolder per shot) unless they name another place.
- Finish by telling the user exactly where every file is.

## House rules

These apply to every shot. Each exists because the opposite was tried and looked wrong.

**Format and pacing**
- 3840x2160, 30 fps, rendered in Cycles.
- Widgets: 3 seconds (90 frames). Cinematic shots: 4 to 6 seconds (120 to 180 frames). Slow reveals such as a turning globe or a sliding page: 8 seconds (240 frames).
- One idea per shot. Reveal elements one after another, never all at once.
- The camera always moves, slowly: a push-in, a drift, or an orbit of 10 to 40 degrees. Movement with parallax is what separates a shot from a slideshow.
- Widgets pop in with a slight overshoot in the first half second and shrink away in the last quarter second.

**Look**
- It must read as a filmed scene, not a 3D demo on a black background. Give the subject a lit backdrop, haze or mist to sit in, and a clear light direction.
- Very little grain. No heavy specks. A gentle vignette. Heavy grain was the first mistake made and the first one fixed.
- Soft bloom on bright elements. No flat, uniform glow around objects; it looks cheap. Use a thin bright edge with layered haze falling off.
- Spend the effort on texture and light: paper fibres, wood grain, worn metal, smudged glass, dust in the air. Clean, perfect surfaces read as fake.
- Light with a key, a rim and a little fill. Keep dark shots readable: a subject lost in black is not moody, just missing.

**Text, labels and interface elements**
- Callouts are thin white leader lines from a point on the subject to a small label: a bold line with a lighter sub-line beneath.
- Interface text: a clean, medium-weight sans serif. Titles: a light serif with bold sans beneath. Retro game text: a pixel font. Anything described as handwritten must look handwritten, never typed.
- Text stays steady, readable and fully inside the frame for the whole camera move. Check the first, middle and last frame.
- Cards and labels stay square to the camera during orbits.
- Floating displays are real objects at different depths in the scene, not a flat overlay, so they shift against the subject when the camera moves.

**Colour**
- Colour comes from the reference frame. With no reference: a dark, moody base with one accent colour, and a single grade over the whole frame (cool teal, warm sepia, or black and white with one colour).
- A series shares one palette and one finish so the shots cut together.

**Sound**
- These shots are silent. This skill does not make sound; tell the user to add music and effects in their edit if they ask.

**Assets**
- Never model a hero animal, person or hand from scratch. A hand-built shark looked childish. Use the model the user supplies as the outside and build only what goes around or inside it.
- If the user has no model for a hero character, say so before building: ask them to supply one (.blend, .fbx or .glb), or agree a treatment that hides the gap, such as a silhouette or a faceted statue. Hard-surface props, rooms, paper and interface elements are fine to build.
- If an imported scene has missing textures, replace them with a plain fitting material instead of leaving them broken.

**Originality**
- Every logo, cover, title, card and name in a shot is an original design. If the user's reference contains a real logo, name or ID details, take the style and leave the specifics.

## Mistakes already made, so do not repeat them

| What went wrong | Do this instead |
|---|---|
| Far too much grain | Keep grain very low; let the denoiser do its job |
| A dial behind glass rendered dark | Make sure light passes through the glass to what is behind it |
| Hand-built animal looked childish | Use a supplied model for the outside |
| Looked like a 3D demo on black | Lit backdrop, one clear sun or key, mist to blend the subject in |
| Flat outer glow looked cheap | Thin bright edge plus layered haze |
| Page flip with objects resting on the page | Slide the page off instead |
| Interface laid on as a flat overlay | Real panels at different depths |
| Diagonal wireframe on a face | Thin horizontal scan lines following the face |
| Figures walking stiffly | Let them stand and look around; lead with the light, body follows |
| Light beams invisible | Thin haze so beams show as cones |
| Callout drifted off the edge during an orbit | Check the label's position at start, middle and end |
| Pale strip and shadow over an open page | Clean page edges, nothing shadowing the spread |
| Handwritten notes in a typed font | Real handwriting |
| Mist hid the horizon | Keep mist light enough that the curve still reads |
| Planet looked cut off | Soft mist at the edge, densest at the surface |
| Back of a spinning card was a blank slab | Design both sides of anything that turns |
| A planned light burst was missing from the render | Check every listed light is visible in the test frame |
| Files saved to the wrong folder | Downloads, and say exactly where |
| A render that ran too long | Time one frame first; stay under three hours |

## Without Blender

Blender gives the best results, and the skill should say so once, without nagging. When no Blender connector is present, still complete Steps 1 to 3, then:

- If the user has Blender installed but not connected, offer to write the whole build as one Python script they can paste into Blender's Scripting tab and run. Follow the playbook exactly as if you were running it.
- Otherwise build the shot with the best animation or rendering tool the session offers, holding to the approved frame and the house rules. Say which house rules that tool cannot meet (true depth of field, real haze, 4K) so the user knows what they are getting.

## What a good run looks like

**User:** `/cinema-skill` a 4-second shot of a vintage pocket watch with labels pointing at its parts, dark and moody. (reference image attached)

**You:**
1. Check tools: Higgsfield and Blender both present.
2. Read `references/recipes-documentary.md`, write a frame prompt for the hero moment, generate it at 4K with the reference attached, show it. "Here is the reference frame. Say yes to build it, or tell me what to change."
3. On yes: write the shot brief, read the playbook, build.
4. Render one 4K still, compare with the frame, fix, show.
5. On approval: time a frame, render in the background, deliver the MP4 and frames, and say where they are.
