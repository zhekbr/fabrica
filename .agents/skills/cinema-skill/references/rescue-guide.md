# Rescue guide

What to do when a shot is not in the library, when a test frame does not look good, and when it still does not after fixing. Thousands of people will ask for shots nobody planned for; this file is the plan for those.

## Contents

- A shot that is not in the library
- Reading a test frame: fix in this order
- Symptoms and fixes: the picture
- Symptoms and fixes: the motion
- Symptoms and fixes: the render
- Problems with what the user supplied
- When two rounds of fixes have not worked
- Telling the user the truth

## A shot that is not in the library

Every shot in the library is one of a small number of structures. Find the structure, borrow the nearest recipe for layout and pitfalls, and write the brief as usual.

| Structure | What defines it | Borrow from |
|---|---|---|
| Hero object with callouts | One object, dark setting, labels on leader lines | Station Nine, Shark X-Ray, Exploded View, Product Turntable |
| Surface seen from above | Things laid on a table, map or light box | Case File, Light Table, Map Route Trace, War Room Table |
| Character with graphics | A figure plus panels, text or a card | Detective HUD, Astronaut Game Over, Puppet Master |
| Large set, small subjects | Scale, many repeated things, travelling camera | Maze Searchers, City at Night, Terrain Flyover, Crowd Statistic |
| Card or screen | A flat designed thing presented as an object | UI widgets, Astronaut Card, Phone Screen Mockup, Retro TV |
| Data made physical | Numbers as bars, lines, stacks, people | Bar Chart Rise, Line Graph Draw, Money Stacks |
| Type as the subject | Words or a logo are the shot | Kinetic Quote, Logo Reveal, Shattered Glass |
| Abstract or atmospheric | No subject; mood, texture, motion | Neural Network, Abstract Loop Background |

Then answer seven questions before writing the brief. If the user's prompt does not answer one, choose and say what was chosen.

1. What is the single idea the viewer should get in the first second?
2. What is the subject, and is there a model for it?
3. What is the hero moment: the one frame that would work as a still?
4. Where is it: what is behind and around the subject so it is not floating on black?
5. Where does the light come from, and what colour is the shot?
6. What is the one camera move, and why?
7. What text appears, word for word, and when?

A shot that needs something the method avoids (a realistic human performance, a large fluid or fire simulation, a long take with many events) should be reshaped before building: suggest the nearest version that will look good, and say why.

## Reading a test frame: fix in this order

When a still looks wrong, the cause is usually earlier in this list than it seems. Fix one thing, render again, and compare. Changing five things at once hides which one mattered.

1. **Composition.** Is the subject the right size and in the right place? Is there a clear place for the eye to land? Does the text have room?
2. **Light.** Is there one clear direction? Is the subject separated from the background? Can its form be read?
3. **Materials.** Do surfaces have texture and variation? Does anything look like plain plastic?
4. **Atmosphere.** Is there air in the scene: haze, dust, depth falloff, a background that is not black?
5. **Finish.** Bloom, grade, grain, vignette. These polish a good frame; they cannot rescue a bad one.

## Symptoms and fixes: the picture

| It looks like | Likely cause | Fix |
|---|---|---|
| A video game or a 3D demo | Razor-sharp edges, even lighting, clean surfaces, black background | Round edges slightly; one strong key with shadow; add wear, dust and smudges; add a lit backdrop and haze |
| Flat, no depth | Front lighting, everything in focus, no foreground | Move the key to the side or behind; add a rim; shallow focus; put something close to the lens |
| Plastic | One flat colour and one roughness value per object | Break up colour and roughness with texture; add bump; add edge wear |
| Too dark to read | Key too weak, or no fill at all | Raise exposure first, then add a small soft fill; keep the subject's edges lit |
| Grey and washed out | Too much haze, or bloom over the whole frame | Thin the haze; restrict bloom to bright elements; add contrast in the grade |
| A miniature when it should be huge | No distance haze, lens too long, focus too shallow | Add haze with distance; use a wider lens; deepen focus; add small details for scale |
| Huge when it should be a miniature | The reverse | Long lens from far away, narrow band of focus |
| Floating objects | No contact shadow or reflection | Make sure objects touch the ground; add a soft shadow or a reflective floor |
| Cheap glow | A uniform halo around objects | Thin bright edge plus haze falloff; limit bloom |
| Busy, nowhere to look | Too many elements at equal brightness | Dim everything except the subject; remove elements; simplify the background |
| Unreadable text | Too small, too thin, low contrast, blurred by focus, or glowing | Enlarge; use a heavier weight; put a darker area behind it; keep it in the focus band; reduce bloom on text |
| Text misspelled or garbled | It came from a generated image used as a texture | Rebuild the text as real text objects |
| Wrong colours for a brand | The filmic colour transform shifted them | Use the Standard view transform for that shot, or correct the material until the render matches |
| Black patches inside glass | Rays ran out of bounces | Raise transmission and transparent bounces |
| Something behind glass is dark | Glass is blocking the light | Let shadow rays pass through the glass (see the playbook) |
| Not like the reference frame | The build drifted | Put the two side by side and list differences in order: layout, light, colour, detail. Fix in that order |

## Symptoms and fixes: the motion

| It looks like | Likely cause | Fix |
|---|---|---|
| Robotic movement | Linear keyframes; everything starts and stops together | Ease in and out; stagger; add a small overshoot or settle |
| Too fast to follow | Too many events for the length | Cut events or lengthen the shot; give each beat its own half second |
| Nothing happens | Only the camera moves, and slowly | Add one clear change in the scene: a light coming on, a part moving, a line drawing |
| Strobing or stutter | Fast motion with no motion blur; or a doubled frame at a loop join | Turn on motion blur; slow the move; fix the loop range |
| Camera feels seasick | Several moves at once, or a move with no ease | One move; ease it; shorten the distance |
| Elements pop in harshly | No transition | A short fade, scale or draw-on of 8 to 12 frames |
| Shimmering between frames | Too few samples for the denoiser to be stable | Raise samples one step |
| Fine detail crawls or flickers | Very thin lines or tight patterns | Thicken lines slightly; soften the pattern; add a little motion blur |
| Label slides off or gets covered mid-move | Only checked at one frame | Run the in-frame check at start, middle and end; adjust the label or the move |

## Symptoms and fixes: the render

| Problem | Likely cause | Fix |
|---|---|---|
| Estimate is over three hours | Volumes, too many samples, too many bounces, too many lights | Thin or shrink volumes; lower samples and rely on the denoiser; cut bounces; replace many lamps with emissive textures. Lower resolution last, and only with the user's agreement |
| Out of memory or a crash | Huge textures, very dense models, or too many separate objects | Reduce texture sizes; decimate distant models; instance repeated objects; render on CPU if the graphics card is the limit |
| The background render looks different from the test frame | Unsaved changes, an unbaked simulation, a script that only ran in the open session, or textures with broken paths | Save before launching; bake simulations; avoid per-frame scripts; pack or relink textures |
| Pink surfaces | Missing texture files | Relink, or replace with a fitting plain material |
| Black frames | No camera set, everything hidden from render, or lights hidden | Check the scene camera and what is enabled for rendering |
| The background is black in an overlay | Saved in a format without transparency | Transparent film on; PNG with RGBA |
| A simulation explodes or stalls | Unapplied scale, overlapping starting positions, or spacing | Apply scale; separate objects; adjust spacing; re-bake |
| Video on a screen is frozen | Auto-refresh off, or the frame offset is wrong | Turn on auto-refresh; set the start frame and offset; check early frames |
| A Blender call fails with an attribute error | The code targets an older version | See "Blender version traps" in `craft-and-techniques.md` and look the call up |
| The render stopped partway | Computer slept, or Blender was closed | Keep the computer awake; restart from the first missing frame, since finished frames are kept |

## Problems with what the user supplied

- **A model with no textures.** Look for a texture folder or archive beside it. If there is none, say so, and either apply fitting materials or agree a treatment that does not need them (a statue, a silhouette, clay).
- **A model that is extremely dense.** Make a reduced copy for the shot. Keep the original untouched.
- **A model at the wrong scale or facing the wrong way.** Fix it once at import and apply the change, before lighting or animating.
- **One solid mesh when parts are needed.** It cannot be exploded or opened. Say so and ask for a version with parts, or change the shot.
- **A low-resolution image that must fill a 4K frame.** Keep it smaller in frame, behind glass, in soft focus, or presented as a physical print with a border. Do not blow it up and hope.
- **A reference that contains a real logo, real person or real document.** Take the style and layout; replace the specifics with original ones.
- **A request to show a real event, place or statistic without a source.** Ask for the source. Do not fill gaps with invention.
- **No model for a hero character or animal.** Do not model it. Ask for one, or reshape the shot around something that can be built well.

## When two rounds of fixes have not worked

Stop adding. Simplify until it is good, in this order:

1. **Remove elements.** A strong shot of three things beats a weak shot of ten.
2. **Shrink the camera move.** A small move hides weak areas and shows less of the set.
3. **Go darker and shallower.** Let the background fall into shadow and soft focus, and keep light on the one thing that works.
4. **Change the treatment of the weak part.** A silhouette, a faceted statue, frosted glass or an out-of-focus shape instead of a detailed thing that is not convincing.
5. **Shorten the shot.** Three good seconds are more useful in an edit than six uneven ones.
6. **Swap the structure.** If the idea is not working as this kind of shot, propose the nearest structure from the table above that will.

Each step is a change to what was approved, so tell the user what is being simplified and why before doing it.

## Telling the user the truth

When a shot is limited by something outside the build, say which thing, plainly, and offer the choice:

- **The asset.** "The character model is the weak point. With a better model this shot works as planned; without one, I suggest a silhouette."
- **The hardware.** "At full quality this would take about nine hours on this computer. I can get it under three by thinning the haze and lowering samples, and it will look slightly softer."
- **The scope.** "This is three shots' worth of events in four seconds. I suggest splitting it, or keeping only the reveal."
- **The reference.** "The approved frame shows flowing water. I can do a still surface with ripples well; real flowing water would take much longer and may not match."

Never deliver a full render of a frame that was not good as a still. A weak test frame becomes a weak clip, only slower.
