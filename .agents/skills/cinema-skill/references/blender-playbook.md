# Blender playbook

How to build, check and render a shot so it meets the house rules in SKILL.md. Read this before the first Blender call.

## Contents

- Before you start
- Project folder
- Scene setup
- Bringing in the user's models
- Making it look filmed
- Text, callouts and interface panels
- Animation
- Checking your own work
- Render budget
- Background render, staying awake, encoding
- Final report

## Before you start

Blender's Python API changes between versions (the compositor glare node, how animation data is stored, the default colour transform). Check the running version with `bpy.app.version_string` first, and if the connector offers an API or manual search tool, look a call up before relying on memory. A short lookup is cheaper than a failed build.

Work in small steps through the connector: one call to set up, one for assets, one per group of objects. Small calls are easy to check and easy to redo. Never run the full animation render inside a connector call; it blocks Blender and the call will time out (see "Background render").

## Project folder

Everything for a shot lives in one folder so the user can find it and nothing lands in the wrong place:

```
Downloads/<shot-name>/
    <shot-name>.blend
    stills/      test frames shown for approval
    frames/      the rendered image sequence
    <shot-name>_4K.mp4
```

Use Downloads unless the user names another folder. Save the .blend as soon as the scene exists, and again before every render.

## Scene setup

```python
import bpy
s = bpy.context.scene
s.render.engine = 'CYCLES'
s.render.resolution_x, s.render.resolution_y = 3840, 2160
s.render.resolution_percentage = 100
s.render.fps = 30
s.frame_start, s.frame_end = 1, 120          # seconds x 30
s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True
s.render.image_settings.file_format = 'PNG'  # render frames, encode after
```

Frame counts: 3 s = 90, 4 s = 120, 5 s = 150, 6 s = 180, 8 s = 240.

Use the GPU when the machine has one (Cycles render devices are set in the Cycles add-on preferences, then `s.cycles.device = 'GPU'`). Fall back to CPU without comment if there is none.

Render an image sequence, not a movie file. If a render is interrupted the finished frames survive, and single bad frames can be redone.

Vertical requests: swap to 2160x3840 and recompose; do not crop a horizontal shot.

## Bringing in the user's models

- Append from a .blend with `bpy.data.libraries.load(path, link=False)`, then link the objects into the scene. Import .fbx and .glb with their importers.
- Models often arrive with missing textures. Look for a textures folder or zip next to the model, unpack it into the project folder and relink. Anything still missing gets a plain material that fits the object (dark wood for furniture, for example), never the pink "missing" look.
- Check for a skeleton before planning a pose. No skeleton means the model moves as one piece: tilt, rotate, drift. Do not try to bend limbs.
- Pose rigged characters out of the default arms-out pose before anything else, and set an expression if the face has controls.
- A faceted statue look: duplicate the model, apply a Decimate modifier down to roughly 2,000 faces, shade flat, give it a mirror-bright metal.
- Tiny background figures: a decimated copy is enough, and it renders faster.

## Making it look filmed

These are the fixes behind the "do not repeat" table in SKILL.md.

**Something behind glass is too dark.** In Cycles, glass casts a near-solid shadow, so a watch dial or anything inside a glass shell goes black. Fix it in the glass material: mix the Glass shader with a Transparent shader, using the Light Path node's "Is Shadow Ray" output as the mix factor, so shadow rays pass straight through. A small hidden light inside the object also works. Confirm in the test frame that the thing behind the glass is readable.

**See-through bodies (the x-ray look).** Tinted glass for the shell with the same shadow fix, and raise the transparent and transmission bounce limits in the light path settings, otherwise the inside renders as black patches where rays run out.

**Not a 3D demo on black.** Never leave the world pure black behind a hero object. Use a dark but lit backdrop (a large curved plane or a dim gradient world), one clear key direction, and a thin haze so the subject sits in air.

**Haze and visible beams.** Put a large cube around the set with a volume material at very low density. Start low and raise it until light cones from spot lights just read; too much greys out the whole frame and slows the render badly. For mist around a planet or floor, drive density by height so it is thickest at the surface and gone a short way up, and keep it thin enough that the outline behind still shows.

**Edge glow that does not look cheap.** No uniform emissive halo. Use a thin bright rim on the lit side (a slightly larger shell with a fresnel-driven emission, or a real rim light) and let layered haze carry the falloff.

**Bloom.** Cycles has no bloom setting. Add it in the compositor with a Glare node (fog glow or bloom for soft glow, streaks for a horizontal streak), mixed in gently. Bright text and bulbs should glow; the whole frame should not go milky.

**Grain and specks.** Rely on the denoiser and enough samples for a clean image. If the reference has grain, add a very light amount in the compositor at the end. Fireflies (stray bright pixels) are not film grain: clamp indirect light or raise samples to remove them.

**Depth of field.** Turn on depth of field on the camera, focus on an empty placed at the subject, and animate the empty if focus should travel. Shallow focus sells scale, but check that everything the brief says must be sharp actually is.

**Texture.** Flat colour reads as fake. Layer procedural noise into roughness and bump for paper, wood, concrete, metal and glass (smudges and dust on glass especially). Where a surface needs real artwork (a magazine cover, a photo, a printed film), use an image texture; Higgsfield can generate it.

**Top-down paper and page scenes.** Give sheets a little thickness, curl and offset so they catch light. When a page with objects resting on it must go, slide it out; do not flip it. After any page move, look at the spread for stray strips, gaps and shadows falling across it.

**Light list.** Build every light named in the brief and give each a clear job (key, rim, fill, kicker, practical). In the test frame, confirm each one is visibly doing that job. A missing burst or rim is easy to overlook until the final render.

## Text, callouts and interface panels

- Build text as real text objects with a font that fits the role (see house rules), converted to mesh only if needed. Use fonts already on the user's machine; if a handwriting font is not available, make the handwriting as an image texture instead of falling back to a typed font.
- A callout is: a small marker on the subject, a thin emissive line, and a label (bold line, lighter sub-line). Make the line a curve so it can draw on by animating the curve's end bevel factor from 0 to 1.
- Labels that must face the camera during an orbit get a Copy Rotation constraint from the camera (or a track constraint). Labels that follow a moving subject are parented to an empty that follows the subject, not to the camera.
- Interface panels are planes or thin slabs placed at different distances from the camera, some in front of the subject and some behind, so the camera move produces parallax. Do not composite them as a 2D overlay.
- Scan lines on a face are thin lines projected onto or shrink-wrapped to the surface, horizontal, so they follow its shape.

**Keep it in frame.** After the camera is animated, test every label and card at the first, middle and last frame:

```python
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

problems = []
for f in (s.frame_start, (s.frame_start + s.frame_end) // 2, s.frame_end):
    s.frame_set(f)
    for ob in labels:                       # your label and card objects
        for corner in ob.bound_box:
            x, y, z = world_to_camera_view(s, s.camera, ob.matrix_world @ Vector(corner))
            if not (0.03 < x < 0.97 and 0.03 < y < 0.97 and z > 0):
                problems.append((ob.name, f, round(x, 2), round(y, 2)))
print(problems or "all labels inside the frame")
```

If anything fails, move the label or tighten the orbit and test again.

## Animation

- Put every move on the timeline as keyframes so the user can scrub it in Blender.
- Camera orbits: parent the camera to an empty at the subject and rotate the empty; add the push-in on the camera's local axis. Keep moves slow and eased.
- Pop-in with overshoot: scale 0, then slightly past full size, then settle (three keyframes over about half a second). Exit by scaling to 0 over the last quarter second.
- Stagger reveals a few frames apart in the order the brief lists them. Write the frame number of each beat in the brief and build to those numbers.
- Flicker-on for lights and text: a few on/off keyframes with constant interpolation, then hold on.
- Human-feeling motion (a figure looking around, a flashlight sweeping): slow drifts, small irregular jitter, and one quick move, each offset in time per figure. Let the light lead and the body follow a few frames later. Identical timing on every figure looks mechanical.
- Things that stay attached (threads, cables, leader lines to a moving subject) need their ends driven by the objects they join, with hooks or constraints. Check attachment at several frames, not just the first.
- A turning object shows its back. Design both sides.

## Checking your own work

Look before you show. After each stage, render a still or a viewport image to the stills folder and open it. Compare against the reference frame point by point:

1. Layout: is each element where it is in the reference, and the same size?
2. Text: is every word present, spelled right, readable, in the right font role?
3. Light: direction, contrast, colour. Is the subject readable? Is each named light visible?
4. Finish: grain low, bloom soft, vignette gentle, no fireflies, no stray strips or gaps.
5. Pitfalls: go through the recipe's "what went wrong" list and the table in SKILL.md.

Fix what fails, re-render, and only then show the user the 4K still.

## Render budget

Time one frame at final settings, then:

| Clip | Frames | Longest time per frame to stay under 3 hours |
|---|---|---|
| 3 s | 90 | 120 s |
| 4 s | 120 | 90 s |
| 5 s | 150 | 72 s |
| 6 s | 180 | 60 s |
| 8 s | 240 | 45 s |

Over budget: lower samples and let the denoiser cover it, reduce light bounces, thin or simplify volumes, and hide what the camera never sees. Lower resolution last, and only with the user's agreement. Tell the user the estimated render time before starting.

## Background render, staying awake, encoding

Save the .blend, then start a separate Blender process so the open Blender stays usable:

```python
import bpy, subprocess
blend = bpy.data.filepath
cmd = [bpy.app.binary_path, "-b", blend, "-o", "//frames/frame_####", "-a"]
# macOS: prefix with ["caffeinate", "-i"] to keep the computer awake while it runs
subprocess.Popen(cmd)
```

On Windows and Linux, ask the user to turn sleep off for the length of the render, since there is no single built-in command that is safe to run for them.

After the first three or four frames exist, open them. If they are right, let it run. If not, stop the process, fix, restart.

Encode when the sequence is complete. With ffmpeg:

```
ffmpeg -framerate 30 -i frames/frame_%04d.png -c:v libx264 -pix_fmt yuv420p -crf 14 <shot-name>_4K.mp4
```

No ffmpeg on the machine: load the image sequence into Blender's video sequencer and render it out as an H.264 MP4. To join several clips, encode each one first and then concatenate them into one more MP4.

Do not report a render as finished until the last frame exists and the MP4 opens.

## Final report

End with a short list: the MP4, the frames folder, the .blend, each with its full path, plus the render time and anything that differs from the approved frame.
