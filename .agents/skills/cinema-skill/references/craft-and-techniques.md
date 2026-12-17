# Craft and techniques

Background knowledge for building shots well: how to write the reference-frame prompt, camera and lighting craft, motion timing, and the Blender techniques the extended library needs. `blender-playbook.md` covers the core build and render steps; this file adds to it and does not replace it.

## Contents

- Writing the reference-frame prompt
- Camera and lens
- Lighting
- Motion and timing
- Blender version traps
- Colour management
- Clean renders in less time
- Transparent backgrounds (overlays)
- Seamless loops
- Physics
- Many objects
- Images and video inside a shot
- Photographs with depth
- Maps and terrain
- Data shots
- Vertical video

## Writing the reference-frame prompt

The reference frame is a target for the build, so two things matter: the image model must follow the prompt, and Blender must be able to build what comes back.

**Order.** Work from wide to narrow: the setting and backdrop, then the subject, then the details, then the constraints. State what the image is for at the start ("a single frame from a cinematic 3D animation, 16:9") because that sets the level of polish.

**Be concrete.** Name materials, textures, light direction and colour: "brushed aluminium with fine scratches, soft light from the upper left" works; "premium" and "cinematic" on their own do not. For low-light and atmospheric scenes, describe scale, atmosphere and colour instead of mood words.

**Text.** Put every word that must appear in quotes, and say where it sits and what kind of type it is. Ask for no other text. Dense or small text needs the higher quality setting. Read every word in the result; image models misspell.

**Reference images.** When passing more than one, number them and give each a job: "Image 1: layout to follow. Image 2: colour and lighting only." Say how they combine.

**Constraints.** Say what must not appear: real logos, brand names, watermarks, extra labels.

**Changes.** To revise, feed the last result back in and ask for one change at a time, in the form "change only X; keep everything else the same". Restate anything critical if it starts to drift.

**Keep it buildable.** A frame that shows realistic crowds, flowing hair, splashing liquid or a detailed creature promises something the build may not deliver in the render budget. If the approved frame contains something like that, say so before building and agree how it will be handled (a supplied model, a simpler treatment, or leaving it out).

**Images made to be used inside the shot** (labels, covers, photos, screens) are different from the reference frame: ask for them flat-on, evenly lit, with no perspective and no cast shadows, and filling the frame, so they work as textures. For a cut-out, set the transparent background option on the tool; asking in words alone can produce a drawn checkerboard instead of real transparency.

## Camera and lens

Focal length changes how a subject feels, not only how big it is.

| Lens | Look | Use it for |
|---|---|---|
| 18 to 28 mm (wide) | Deep space, strong perspective, near things loom | Landscapes, cities, large sets, a sense of scale |
| 35 to 50 mm (normal) | Close to how the eye sees | Rooms, desks, people in a space |
| 85 to 135 mm (long) | Flattened perspective, soft backgrounds, true proportions | Products, objects, faces, charts, anything whose shape must not distort |
| 200 mm and up, from far away | Almost no perspective | Miniature and isometric looks, while keeping shallow focus |

- Wide lenses close to a subject bulge it. Products and charts want a long lens.
- Camera height carries meaning: low looks up and makes a subject imposing; high looks down and makes it small or observed; eye level is neutral.
- Compose with the text in mind. Leave clear, quiet space where labels and titles will go, and put the subject off-centre when a title shares the frame.
- One move per shot, with a reason: push in to say "this matters", orbit to show form, travel sideways for a journey or a sequence, rise to reveal scale. Combining a push with a slight drift is fine; three moves at once is restless.
- Ease every camera move in and out. A move that starts and stops at full speed looks mechanical.
- Foreground objects passing close to the lens are the cheapest way to get depth.

## Lighting

- Start with a key light that has a clear direction, add a rim or backlight to separate the subject from the background, then just enough fill that shadows hold detail. Add practical lights (lamps, screens, bulbs) that appear in frame and justify the light.
- Size of the source sets the mood: large and soft for products, faces and calm; small and hard for drama, texture and long shadows.
- Raking light (low, from the side) is what reveals texture on paper, stone, fabric and terrain. Front light flattens it.
- Glossy and metal objects show what surrounds them. Light them by placing large soft shapes where the surface will reflect them, not by pointing lamps at them.
- Warm against cool gives depth with no extra geometry: a warm key with cool shadows, or the reverse.
- Dark is not the same as unlit. In a dark shot, the subject's edges and its key features still read clearly.

## Motion and timing

At 30 frames a second:

| Move | Frames | Notes |
|---|---|---|
| Pop-in or pop-out of a small element | 8 to 12 | Exits a little quicker than entrances |
| Overshoot | Past the target by 5 to 10 percent | Then settle in 4 to 6 frames |
| Stagger between items in a group | 3 to 6 | Cap the whole group at about a second |
| Flicker-on | 3 or 4 on/off steps over 6 to 10 frames | Then hold |
| A line drawing on | 15 to 30 | Longer for long routes |
| Hold for readable text | About 1 second for a short label, longer for a sentence | Text should be readable twice over |

- Nothing starts or stops instantly unless it is meant to snap. Ease in and out.
- A small counter-move before a big one (anticipation) and a little carry-on after it (follow-through) make motion feel physical.
- People can follow about four moving things at once. Past that, motion becomes texture. Decide what the eye should follow at each moment and keep the rest still or slow.
- Give every shot a moment of stillness at the end. The edit needs somewhere to cut.

## Blender version traps

Code written from memory often targets an older Blender. As of late 2026 the current release is 5.3, with 5.2 as the long-term support version, and several things changed on the way there. Check `bpy.app.version` and look calls up when unsure.

- **Animation curves.** From 5.0, an action no longer has `fcurves` directly; curves live in a channelbag for the action's slot. Setting keyframes with `keyframe_insert` works everywhere. To reach the curves (to change interpolation, for example):

```python
def fcurves_of(obj):
    ad = obj.animation_data
    if not ad or not ad.action:
        return []
    if hasattr(ad.action, "fcurves"):                 # Blender 4.x
        return list(ad.action.fcurves)
    from bpy_extras import anim_utils                 # Blender 5.x
    bag = anim_utils.action_get_channelbag_for_slot(ad.action, ad.action_slot)
    return list(bag.fcurves) if bag else []
```

- **Compositor.** From 5.0 the compositor tree is no longer `scene.node_tree`; it is a node group assigned to `scene.compositing_node_group`, and the output node changed with it. Look up the current setup before adding bloom or a grade.
- **Material sockets.** The Principled shader's inputs were renamed in 4.0 (for example "Emission" became "Emission Color", "Transmission" became "Transmission Weight"). Read the socket names from the node instead of assuming them.
- **Colour.** AgX replaced Filmic as the default view transform in 4.0.

When a call fails with an attribute error, it is usually one of these. Look it up; do not guess a second spelling.

## Colour management

- AgX is the right view transform for photoreal scenes: it handles very bright light gracefully and gives a filmed look. Pick one of its contrast looks if the frame feels flat.
- AgX also shifts colours, and desaturates very bright ones. When an exact colour matters (a brand colour, a logo, interface elements that must match a reference), use the Standard view transform, or check the rendered colour against the target value and adjust.
- Images that carry data instead of colour (bump, roughness, height maps) must be set to non-colour, or they will be read wrongly.

## Clean renders in less time

- Use adaptive sampling with a noise threshold and let the denoiser finish the job. A threshold around 0.01 is clean; 0.03 to 0.05 with denoising is a sensible place to start when the budget is tight.
- Give the denoiser the albedo and normal passes; it keeps far more detail than with colour alone.
- If denoised frames shimmer or crawl from frame to frame, the samples are too low for animation. Raise them a step.
- Cap light bounces at what the scene needs. Dark, moody scenes rarely need many diffuse bounces; glass needs enough transmission and transparent bounces to see through every layer.
- Clamp indirect light to remove stray bright pixels.
- Turn on persistent data for animations where the scene does not change much between frames, so Blender does not rebuild everything each frame.
- Volumes are the most expensive thing in most of these shots. Keep haze thin and confined to where the camera sees it.

## Transparent backgrounds (overlays)

For anything meant to sit over other footage:

- Turn on transparent film in the render settings, and save frames as PNG with the colour mode set to RGBA.
- A normal H.264 MP4 cannot hold transparency. Deliver the PNG sequence, and if a single file is wanted, encode one that can, for example ProRes 4444:

```
ffmpeg -framerate 30 -i frames/frame_%04d.png -c:v prores_ks -profile:v 4444 -pix_fmt yuva444p10le overlay.mov
```

- Leave out everything that belongs to a scene: backdrop, floor, haze, vignette, grain.
- Glow added in the compositor often stops dead at the edge of the object's transparency. Build soft glow as real geometry or check that it carries into the transparent area.
- Always test one frame over a bright image and over a dark one. Dark fringes show on bright footage, light fringes on dark.

## Seamless loops

A loop works when frame N+1 would be identical to frame 1.

- Every animated value completes a whole number of cycles in exactly N frames: whole turns for rotations, sine waves whose period divides N.
- Use linear interpolation for anything cycling. Eased keyframes slow down at the join and give the loop away.
- To loop a moving texture, move its coordinates around a circle so they return to the start, instead of sliding them in a straight line.
- Render frames 1 to N only. Rendering frame N+1 as well doubles the join frame and causes a stutter.
- Check by rendering frame 1 and frame N+1 as stills and comparing them; they should match.

## Physics

Simulations (falling, colliding, cloth, particles) are the least predictable part of a build.

- Apply scale to every object before simulating; unapplied scale is the usual cause of objects that jitter or fly apart.
- Things that should stay still until hit need to start deactivated.
- Bake the simulation to its cache, then save the file. Bake before rendering: an unbaked simulation can come out differently each time, and a separate background render will not match what was approved, or will not move at all.
- If the timing is wrong for the clip, change the setup (count, spacing, mass, start time), clear the bake, and bake again. Do not try to retime a bake by hand.
- Raise simulation steps if fast objects pass through each other.
- When a simulation will not behave after two attempts, fake it with keyframes. A staggered, eased, hand-keyed fall often looks better than a bad simulation and always renders the same.

## Many objects

Crowds, cities, crystals, notes in a stack, nodes in a network.

- Make one object and instance it; do not make thousands of separate copies. Instances share their mesh, so memory and render time stay low.
- Vary instances by rotation, scale and a random value fed into the material, so they do not look cloned.
- Use a low-detail version for anything small in frame.
- Light many small things (windows, screens, nodes) with emissive materials or textures, not with one lamp each. Thousands of lamps make noise and long renders.
- When a count matters ("exactly 100, exactly 10 lit"), count in code and print the result before rendering.

## Images and video inside a shot

- Put the user's image on a plane or screen as an emissive texture when it should glow (a screen, a light box), or as an ordinary surface when it should take the scene's light (a print, a poster).
- Never stretch artwork to fit. Fit by cropping, and keep the aspect ratio.
- For video on a screen, use a movie texture with auto-refresh on, and set its frame range and offset so it starts where the shot starts. Check the first rendered frames to confirm it is playing.
- Blender plays a clip one clip-frame per scene-frame. A 24 or 25 fps clip in a 30 fps scene runs fast. Convert the clip to 30 fps first if speed matters.
- Balance a screen's brightness against the room: bright enough to be the key light, not so bright the picture clips to white.

**Numbers that count up.** Text contents cannot be keyframed, and a script that updates text every frame will not run in a separate background render unless it is saved in the file and allowed to auto-run, which is off by default for safety. The dependable way: make one text object per displayed value (ten to fifteen steps is enough to read as counting), and keyframe which one is visible. The last one shows the exact final figure.

## Photographs with depth

- Cut the photo into layers by distance, each on its own plane with transparency.
- Fill in what the front layers were hiding. An image edit with "remove the subject and fill in the background; change nothing else" does this well. Without it, edges smear the moment the camera moves.
- Place layers at different distances and scale each so that, from the starting camera position, the stack looks exactly like the original photo.
- Keep the move small: a slow push and a slight sideways drift. The effect breaks long before it stops looking good.
- People stay flat. Depth-mapping a face distorts it.

## Maps and terrain

- Real geography comes from a real source: a map image or elevation data the user supplies. Never draw a real coastline, border or mountain from memory, and do not trust a generated map to be accurate.
- A route is a curve lying on the map surface, drawn on by animating how much of it is revealed. Keep its width constant in screen terms; a route that fattens as the camera nears looks wrong.
- Move the camera along a path with eased speed, and keep the route's leading end a little ahead of frame centre.
- Place labels after the camera move is set, then check for overlaps with the route and with each other at several frames.
- Terrain needs detail at more than one scale (large forms, medium ridges, fine surface) and materials that change with height and slope.
- Distance haze is what makes terrain read as large. Without it, mountains look like a tabletop model.

## Data shots

- Geometry is calculated from the numbers, in code, with the baseline at zero. After building, print each value next to its measured height or length and confirm the ratios.
- Use a long lens and a camera close to square-on, so perspective does not exaggerate one value.
- One accent colour for the single thing the shot is about.
- Reveal in the order the viewer should read. Slow down or pause at the moment that matters.
- Label directly on or beside the data. Avoid legends the eye has to travel to.
- Every number shown is the user's number, unrounded unless they rounded it.

## Vertical video

For 9:16, set the resolution to 2160x3840 and recompose the shot for a tall frame; do not crop a horizontal one. Stack elements vertically, keep text in the middle band of the frame (platform interfaces cover the top and bottom), and bring the subject closer, since the frame is narrow.
