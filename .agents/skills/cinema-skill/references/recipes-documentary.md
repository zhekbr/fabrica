# Documentary object shots

Hero objects with callouts, see-through anatomy, and the globe.

Each recipe has: what it is for, what the user must supply, the tools, the length, what went wrong before it worked, and the prompt that worked, copied word for word.

How to use a recipe: keep its structure and its fixes, and swap in the new user's subject, text and assets. File names such as `Shark.blend` or `Survival_Character.blend` are the author's own files; the person using this skill will not have them, so ask for their own model or follow the asset rule in SKILL.md. Story details (case numbers, names, captions) are examples, not content to reuse.

## Contents

- Station Nine: labelled hero objects
- Shark X-Ray: see-through anatomy
- Globe: highlighted region

## Station Nine: labelled hero objects

**Use it for:** A documentary chapter built from single hero objects, each with thin callout lines, small labels and a chapter title. Good for mysteries, museum exhibits, evidence, product anatomy, 'five objects that tell the story'.

**Needs from the user:** A topic, the objects, and the on-screen text (labels, title, narration lines, footer). No footage or models needed for simple hard-surface objects.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** Not recorded. Use a slow push-in or drift and agree the length with the user (4 to 6 seconds each fits the rest of the library).

**What went wrong before it worked:**

- The first version had far too much grain. Keep grain very low.
- The chronometer dial came out too dark because the glass blocked the light. Make sure light reaches anything that sits behind glass.
- Shot lengths and camera paths were never written down, so they cannot be copied. Choose the move and confirm it.

**The prompt that worked** (source heading: "Station Nine (five shots)"):

```text
These were the first shots, and the only notes I still hold are the on-screen text and the look, so the scene descriptions are shorter than later sections. Shot lengths and exact camera paths were not kept; the prompts ask for a slow move and leave the length to you.
Shared look for all five
A cinematic documentary about a remote mountain listening station in 1961 where the keeper vanished. Each shot is one hero object in a dark, moody setting with movie-quality materials and lighting. Thin white leader lines run from points on the object to small labels (a bold label with a lighter sub-line). A chapter title sits low in the frame: a Roman numeral, the shot name, and two lines of narration. A small footer line names the location. Slow, immersive camera move on every shot (gentle push-in or drift with parallax). Very little grain; the first version had far too much.
1a. The Sky
A star field with a dark, uncatalogued body crossing it, visible only by the stars it hides, with first light burning along its far edge. Labels: "Limb, first light / 01:41, the far edge begins to burn"; "Uncatalogued Body / no light of its own, seen only by what it hides"; "Terminator / the line where its night ends". Title: I, The Sky, "On the first night, something dark crossed the field, and began to answer."
1b. The Chronometer
A keeper's pocket chronometer in close-up, stopped, with a fractured crystal. Labels: "Stopped 01:52 / the minute the signal went quiet"; "Crown, unwound / no hand had touched it in days"; "Crystal, fractured / struck from the inside"; "Seconds / arrested at thirty-seven". Title: II, The Chronometer, "Every clock on the mountain stopped at the same minute." Footer: "STATION NINE · KEEPER'S EFFECTS". Make sure light reaches the dial through the glass; my first render left the dial too dark.
1c. The Valve
A glowing radio receiver valve (vacuum tube) in the dark receiver hall, its anode running red. Labels: "Getter Flash / mirror of spent barium"; "Filament / 1,900 K, and holding"; "Anode / running red, driven far past its rating"; "Type 314 / receiver valve, three of nine". Title (right side): III, The Valve, "Eight had burned out by the ninth night. One was still listening." Footer: "STATION NINE · RECEIVER HALL".
1d. The Fragment
A recovered meteorite fragment on a dark surface: a burnt outer crust with a broken face that still glows faintly inside. Labels: "Fusion Crust / ablated on entry, 1,600 °C"; "Interior / still emitting, nine days after recovery"; "Mass 412 g / denser than any catalogued iron". Title: IV, The Fragment, "Recovered forty metres from the dome, on the morning the signal stopped." Footer: "STATION NINE · EXHIBIT B".
1e. The Chair
The keeper's empty chair at the receiver desk: a lamp left burning, a headset still plugged in, an open logbook. Labels: "Lamp, left burning / forty watts, eleven nights"; "Headset / still plugged in, still carrying a tone"; "Logbook / last entry, 01:52, 'It is answering.'" Title (right side): V, The Chair, "No one came down the mountain. The line is still open." Footer: "STATION NINE · RECEIVER HALL, 12 NOV 1961".
```

## Shark X-Ray: see-through anatomy

**Use it for:** A living x-ray of an animal, body, machine or product: a transparent outer shell with the inside visible, labels, and one part that lights up on cue.

**Needs from the user:** A 3D model of the subject to use as the outer shell (the prompt uses the author's Shark.blend). Which part should light up, and when.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** 6 seconds (180 frames).

**What went wrong before it worked:**

- A shark modelled by hand from scratch looked childish. Use a supplied model for the outside and only build the inside.
- Approve a few rendered frames before the full render, and put the camera move on the Blender timeline so the user can scrub it.

**The prompt that worked** (source heading: "Shark X-Ray"):

```text
File: Shark X-Ray 4K.mp4. Length: 6 seconds.
Prompt
Make a 6-second underwater shot of a shark seen like a living x-ray. Use my Shark.blend as the outer body and make it transparent, like tinted glass, so the inside shows through. Build a skeleton inside it (a clear spine, ribs, skull and jaw) and a set of organs. Do not model the shark's outside from scratch; an earlier hand-built shark looked childish.
Setting: deep blue water with soft light from above, a sandy sea floor with real texture (ripples, grain, small stones), and seaweed swaying in the background. Add thin label lines and small text naming parts of the shark, in a clean documentary style.
Animation:
• The camera slowly pans around the shark for the whole shot.
• About halfway through, the liver lights up red and stays glowing, with its label highlighted.
Make it look like a million-dollar nature documentary: rich texture on the sand, depth in the water, and very little grain. Render a few frames for me to approve first, and put the move on the Blender timeline.
```

## Globe: highlighted region

**Use it for:** Geography beats: a continent, country or region highlighted on a glass globe in space. Works for 'where this happened', markets, empires, routes.

**Needs from the user:** Which region to highlight and its colour. Any labels. No models needed.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** About 8 seconds (240 frames).

**What went wrong before it worked:**

- It looked like a 3D demo on a black background. Light it with one sun, give it a lit teal backdrop, and blend it into the space with faint mist.
- A flat, uniform outer glow looked cheap. Use a thin bright atmosphere line on the sunlit edge with layered haze fading outward.
- Text has to stay steady and readable while the globe turns.
- Keep the full render under three hours; test one frame first.

**The prompt that worked** (source heading: "Globe, North America"):

```text
File: Globe North America 4K.mp4. Length: about 8 seconds (240 frames).
Prompt
Make a shot of a polished, highly detailed glass globe floating in outer space. The oceans are clear glass; the land is matte and raised slightly, with small labels on it. One continent, North America, is highlighted in a different colour and its edges glow softly.
It must look real, not like a 3D demo on a black background. Light it with a single sun so there is a clear day side and night side with a soft line between them. Put a lit, deep teal backdrop behind it (not pure black), add a thin bright atmosphere line on the sunlit edge with layered haze fading outward, and add a faint mist so the globe blends into the space around it. No flat, uniform outer glow; that looked cheap.
Animation:
• The globe rotates slowly throughout.
• The camera slowly pushes forward and drifts around it at the same time.
• North America starts white and warms to a gold-yellow, reaching full gold within the first 2 to 3 seconds.
Keep text positions steady and readable. Render a test frame first; keep the full render under three hours.
```
