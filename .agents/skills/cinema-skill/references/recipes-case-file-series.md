# Case file series

Desk and evidence shots, a character with floating displays, a giant maze set, a statue for sale, pulp magazines, a light table, and a title card. All from one detective story, so they also show how to keep a series consistent.

Each recipe has: what it is for, what the user must supply, the tools, the length, what went wrong before it worked, and the prompt that worked, copied word for word.

How to use a recipe: keep its structure and its fixes, and swap in the new user's subject, text and assets. File names such as `Shark.blend` or `Survival_Character.blend` are the author's own files; the person using this skill will not have them, so ask for their own model or follow the asset rule in SKILL.md. Story details (case numbers, names, captions) are examples, not content to reuse.

## Contents

- Case File: desk and page reveal
- Detective HUD: character with floating displays
- Maze Searchers: huge set with tiny figures
- Statue Price Band: object for sale
- Pulp Magazines: the story as print
- Light Table: layered evidence from above
- Shattered Glass: title card

## Case File: desk and page reveal

**Use it for:** A top-down desk covered in evidence, where one page slides away to reveal the next. Good for investigations, research, history, 'here is the paper trail'.

**Needs from the user:** The case or topic, what is on page one and page two, and the title text. Photos on the pages can be generated or supplied.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: reference frame, and it can make the photos, clippings and diagrams printed on the pages.

**Length:** 8 seconds (240 frames).

**What went wrong before it worked:**

- Do not flip the page: objects sit on it, so a flip looks wrong. Slide the top page off the desk instead.
- Heavy specks and grain cheapen it. Very light grain, gentle vignette only.
- Approve still frames of both pages before animating.

**The prompt that worked** (source heading: "Case File"):

```text
File: Case File 4K.mp4. Length: 8 seconds.
Prompt
Make an 8-second top-down shot of a vintage detective's desk in warm sepia light. On the dark wooden desk lies an aged paper case page laid out like an evidence board: pinned photographs of a lighthouse, a house and a pier, a newspaper clipping, a small survey map and a fingerprint card, joined by red string between pins, with handwritten ink notes. Objects rest on and around the pages: a brass magnifier, an old skeleton key, a fountain pen and an ink bottle.
The case is "The Point Light, Case 0152": a lighthouse lamp, dark for nine years, that lit itself one night.
Spend the time on texture and light: paper fibres, creases, stains and curled corners, wood grain, worn brass, soft lamp shadows. Very light grain, a gentle vignette, and no heavy specks.
Animation:
• Because objects sit on the pages, do not flip the page. The top page slides smoothly off the desk and reveals a second page beneath it.
• The second page is similar in style but different: an ink technical diagram of the lighthouse lantern with notes.
• The camera drifts very slightly, and a title fades across as the new page settles.
Show me still frames of both pages for approval, then set the slide up on the Blender timeline before rendering.
```

## Detective HUD: character with floating displays

**Use it for:** A person studied through floating interface panels: scans, ID tags, match results. Good for 'analysing the suspect', profiles, tech and sci-fi beats.

**Needs from the user:** A rigged character model with textures (the prompt uses the author's Survival_Character.blend and Textures.zip). The text for each panel.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** 4 seconds (120 frames).

**What went wrong before it worked:**

- Displays laid on as a flat overlay look fake. Build them as real objects at different distances so they shift against the character as the camera moves.
- A diagonal wireframe mesh on the face looked wrong. Use thin horizontal scan lines that follow the surface of the face.
- The default pose has the arms out. Lower them and set an expression.
- Glitch bars belong at the frame edges only, never over the face or text.

**The prompt that worked** (source heading: "Detective HUD"):

```text
File: Detective HUD 4K.mp4. Length: 4 seconds.
Prompt
Make a 4-second shot of a detective in the future studying a crime scene through floating interface displays. Use my Survival_Character.blend (load its textures from Textures.zip). Frame him chest-up, right of centre, turned three-quarters toward the displays on the left and leaning slightly forward. Lower his arms from the default pose and give him a focused expression: brows down, slight squint, mouth set. Super cinematic dark lighting: a cool rim light from behind, dim face, out-of-focus lights in a dark room behind him. Grungy, high-budget feel.
The displays must be real objects fixed in the room at different distances, not a flat overlay, so they shift against him when the camera moves:
• A "Scene Reconstruction" text block with a progress bar and a button (Case 0152, The Point Light).
• A nine-tile evidence grid, with a curved line running from its fingerprint tile over his head to a fingerprint panel that reads "No Match" in amber.
• A small live-feed window, a radar ring behind the text, and a title low in frame: "The Point Light".
• Tracking brackets around his whole face with an ID tag.
• About 40 thin horizontal scan lines that follow the surface of his face, like a 3D scanner. No diagonal wireframe mesh on the face.
• Two crosshair markers pinned to his jacket chest and shoulder strap, each with a leader line to a small readout.
Animation:
• The camera arcs about 11 degrees around his head and pushes in slightly.
• He starts as a dark silhouette. The face brackets snap on, then a thin beam of light sweeps down his face while the scan lines appear from the forehead down, in step with the beam.
• The text prints top to bottom, the grid and title wipe on, the line draws to the match panel, and "No Match" blinks amber three times as the last readouts appear.
• The light on his face steps up as each panel switches on.
Finish with a cold, desaturated grade, faint scan lines and a dot grid, and black glitch bars that jump around at the frame edges only.
```

## Maze Searchers: huge set with tiny figures

**Use it for:** A big idea shown as a giant physical set with small people searching it. Good for 'lost in the problem', investigations, complexity, scale.

**Needs from the user:** What the rooms hold (the story pieces), any wall text, and a character model for the tiny figures (the prompt uses a low-detail copy of the author's Survival_Character.blend).

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** 4 seconds (120 frames).

**What went wrong before it worked:**

- The searchers should not walk. They stand and look around, and the flashlight leads: slow drifts, small jitters, one quick glance each at a different time, with the body turning a little after the light.
- Flashlight beams are invisible without haze. Add a thin haze so each beam shows as a cone.
- This is the heaviest shot in the library: about 51 seconds a frame even at reduced samples. Time one frame before committing to the full render.

**The prompt that worked** (source heading: "Maze Searchers"):

```text
File: Maze Searchers 4K.mp4. Length: 4 seconds.
Prompt
Make a 4-second shot of the lighthouse case shown as a huge concrete maze seen straight on, like a wall of thick grey channels (about 10 m wide, walls about 0.6 m deep). The walls are rough, stained concrete with lighter worn edges and a bolt at every junction; the back wall is dark, grimy plaster. Grungy, extremely high-budget movie look with a lot of detail.
Set eight rooms into the maze, each holding a piece of the case: a centre room with a rusted clockwork lamp mechanism (layered gears, bridge bars, bright steel levers, copper wires); the detective's jacket on a hook; a clippings wall of pinned photos joined by red string; a wooden chair; a lit lantern on crates; a stack of books; a brass key on a string; and a wall lamp raking light down a corridor. Add warm bare bulbs on wires in the rooms and corridors, tiny white pin lights, pipes along the floor, sagging cables, stencilled marks on the back wall ("0152", "LAMP ROOM", "KEEPER", "NO EXIT", arrows), and a little rubble.
Put nine tiny searchers in the corridors, seen from above, each holding a flashlight. Use a low-detail faceted copy of my Survival_Character.blend. Add a thin haze so every beam shows as a cone in the air and lands on the walls and floor.
Animation:
• A slow pan across while the camera pushes forward about a quarter closer.
• The searchers are not walking; they look around. Each flashlight sweeps back and forth with human movement: slow drifts, small jitters, and one quick glance to the side at a different moment for each, with the body turning a little after the light.
Lighting: one cool key light raking from the upper left, warm bulbs in the rooms, cool-white flashlights. Finish with a slightly desaturated warm grade, soft blur toward the corners, bloom on the bulbs and a vignette. This is the heaviest shot to render (about 51 seconds a frame at reduced samples).
```

## Statue Price Band: object for sale

**Use it for:** A subject on a pedestal with a glowing price band and a callout card. Good for value, price, auctions, 'what this is worth', product hero shots.

**Needs from the user:** A model of the subject (the prompt builds the statue from the author's Survival_Character.blend), the price text, and the card fields.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** 4 seconds (120 frames).

**What went wrong before it worked:**

- The callout card drifted partly off the right edge during the orbit. Check it stays fully inside the frame at the start, middle and end of the move.
- The card must stay square to the camera for the whole orbit.
- Lighting is the point of this shot; do not settle for flat light.

**The prompt that worked** (source heading: "Statue Price Band"):

```text
File: Statue Price Band 4K.mp4. Length: 4 seconds.
Prompt
Make a 4-second shot of a polished silver, faceted (low-polygon) statue of a detective standing on a pedestal, as if he is a lot for sale in the future. Build the statue from my Survival_Character.blend: raise his right forearm so he holds a small faceted lantern at chest height, then turn the whole figure into a flat-faceted statue of about 2,000 faces in mirror-bright steel.
The pedestal is a glossy black drum with chrome hoops and lugs, a thin white ring on its top and a larger white ring on the glossy dark floor around it. Place two more pedestals out of focus: one behind with a faceted lighthouse, one in front with a faceted gear. The whole image is black and white except for red.
Around him:
• A red LED dot-matrix band circling his chest, tilted slightly, reading "$2600 · LOT 07" repeated around the ring. The far side shows through dimmer.
• A smaller red band at his knees and two thin red rings, one at head height and one wide.
• A callout card to his right, always square to the camera, with a thin line to his shoulder: "LOT 07 / SILVER", "THE INVESTIGATOR", material "Faceted steel, polished", origin "Harbour Div. Case 0152", and "Reserve $2600" in red.
Animation:
• The camera circles the statue about 40 degrees.
• The main band lights up progressively around the ring, then spins slowly; the lower band lights a moment later and spins the other way.
• The thin rings flicker on and grow to size, the line draws out to the card, and the card wipes on.
Lighting is the point of this shot: one large soft source from above, a hard rim from behind, a low kicker, a shallow depth of field, and red reflections sliding over the facets and the floor. Keep the callout fully inside the frame for the whole orbit; in my render it drifted partly off the right edge.
```

## Pulp Magazines: the story as print

**Use it for:** Magazines on a line where one opens to reveal a comic spread. Good for telling a story as headlines, covers, or a comic; retro and newsstand looks.

**Needs from the user:** The story, cover titles and lines, and the comic panels' captions. A character model if a cover should show the user's own character.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: reference frame, and it can paint the cover and comic artwork used as textures.

**Length:** 4 seconds (120 frames).

**What went wrong before it worked:**

- The render had a thin pale strip over the right-hand page. Keep page edges clean and check the open spread closely.
- Nothing should cast a shadow over the opened pages.
- All covers are original designs. No real magazine titles or artwork.

**The prompt that worked** (source heading: "Pulp Magazines"):

```text
File: Pulp Magazines 4K.mp4. Length: 4 seconds.
Prompt
Make a 4-second shot of old pulp magazines pegged to a sagging line of twine in a warm back room, as if a newsstand is telling the story of the lighthouse case. The look is slightly illustrated but still realistic, with a warm orange hue: one warm spotlight from the upper left with deep falloff, a dark plank wall, a faded lamp-oil advertising poster behind ("Keeper's Lamp Oil: a steady light in every storm!"), a hanging "All issues 10c" tag, a second row of magazines on a lower line, more leaning along a shelf at the bottom, wooden clothes pegs with springs, warm haze in the light and floating dust.
Draw original pulp covers with aged paper, creases, halftone dots and worn edges. No real magazine titles or artwork. The four hanging covers:
• "True HARBOUR Stories": a painted, posterised portrait of my detective (render a lit bust of Survival_Character.blend and paint over it), with "The lamp that lit itself" and "25c".
• "Today's KEEPER": a lighthouse with beams, "Who wound the clockwork?"
• "FIXING Things": flat-colour gears and a wrench.
• "NIGHT WATCH": a moonlit pier, "No boat was missing".
The back rows are simpler covers: "Salt & Steel Weekly", "Lantern Fiction", "The Fog Review", "Tide Tables", "Signal! Monthly", "Wreckers Stories".
Animation:
• The camera slowly pushes forward toward the centre issue.
• The centre issue ("True Harbour Stories") opens: its cover swings out toward the camera and over to the left, revealing a two-page comic about the case with seven panels, yellow caption boxes, speech balloons ("Somebody wound the clockwork.", "One print. No match.") and sound effects ("CLICK!", "TICK", "KA-CHUNK").
• Focus follows the open spread.
Make sure nothing casts a shadow over the opened pages, and keep the page edges clean; my render had a thin pale strip over the right-hand page.
```

## Light Table: layered evidence from above

**Use it for:** Black-and-white films, cards and objects on a glowing light table. Good for archives, evidence, research montages, 'piecing it together'.

**Needs from the user:** The case or topic and the text printed on the films and cards. No models needed.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: reference frame, and it can make the negatives and printed films.

**Length:** 4 seconds (120 frames).

**What went wrong before it worked:**

- Notes meant to be handwritten came out in a typed font. Draw handwriting as real handwriting.
- Without halation, a side sheen on the films and shallow depth of field it looks fake.

**The prompt that worked** (source heading: "Light Table"):

```text
File: Light Table 4K.mp4. Length: 4 seconds.
Prompt
Make a 4-second black-and-white, photoreal shot looking down at evidence spread over a lit light table. The table itself is the light source, glowing up through overlapping see-through films, so stacked layers get darker where they overlap.
Layers and objects:
• A large clear sheet printed as an "Exhibit Index, Case 0152": columns of codes with small black tags and grids of punched blocks.
• A dark film negative of the lighthouse with a big "C0152" and a dot matrix.
• Two or three smoked acetate sheets with grids and perforations, laid at angles.
• A fingerprint film, an "ARCHIVE" pass card with hazard stripes, an "EVIDENCE KEY" label, two strips of 35mm negatives with sprocket holes, and a clear sheet of grease-pencil circles, arrows and a question mark.
• Pieces of tape, a dark optical disc in a translucent sleeve, a black tablet, a film canister on its side, a small black drive, a glass tumbler with dark liquid, wire paper clips, and a magnifying loupe with a real glass lens that enlarges what is under it.
• Dust specks and stray fibres on the glass, plus fine dust hanging in the air.
It must not look fake: add a soft glow where the table shines through the films (halation), a faint sheen on the films from a low side light, shallow depth of field so tall objects blur, and a light vignette.
Animation:
• A spiral zoom: the camera rotates about 38 degrees around the centre while pushing about a third closer.
• The films slide and turn very slightly, each in its own direction, and the disc rotates slowly.
If any note is meant to be handwritten, draw it as real handwriting; mine came out in a typed font.
```

## Shattered Glass: title card

**Use it for:** A title card with glass breaking in front of a detailed mechanism. Good for episode titles, part openers, thumbnails.

**Needs from the user:** The title lines and what sits behind the glass. No models needed.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** Still only. Never animated; the suggested move is 4 seconds (120 frames).

**What went wrong before it worked:**

- This exists only as a 4K still. If the user wants it animated, say the move is untested and follow the suggestion at the end of the prompt.
- Clean glass reads as fake. It needs smudges and dust specks.

**The prompt that worked** (source heading: "Shattered-glass title card (still only, never animated)"):

```text
File: 05_shattered_glass_4K.jpg. This one exists only as a 4K still; no move was ever chosen for it.
Prompt
Make a title-card shot of a glass pane shattering in front of a rusted lighthouse lamp mechanism. The mechanism fills the right two-thirds of the frame: a rusty back plate with layered gears in iron, steel and brass at several depths, bridge bars with screws, bright curved steel levers, a spring coil, rivets and copper wires dropping in from the top, framed by rough concrete above and to the left with a warm bare bulb hanging nearby.
The glass: an impact point right of centre with radial and ring cracks. Shards near the impact are blown toward the camera and tumbling, some missing to reveal the gears; far shards stay in place with long cracks. Small fragments fly toward the lens and blur out of focus, and glittering dust hangs in the air. The glass has smudges and dust specks so it reads as real.
Lighting: a cool key from the upper right on the mechanism, a teal rim from the left, soft panels reflected in the glass, a dark teal haze. Shallow depth of field focused on the mechanism.
Title on the left: "THE POINT LIGHT" in a light serif, "PART ONE" and "CASE 0152" in bold sans beneath, with a soft glow. Finish with a desaturated green-teal grade, bloom with a horizontal streak, dust specks and a vignette.
If you animate it, I suggest 4 seconds: the shards drift and tumble outward in slow motion while the camera pushes in and the title fades up.
```
