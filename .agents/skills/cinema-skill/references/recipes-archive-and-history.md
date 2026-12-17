# Archive and history shots

Old photographs given depth, newspaper headlines, footage on a period screen, strategy tables and flights over terrain.

**Status of this file: extended library.** These prompts were written from the house rules and the structure of the original prompts, to cover shots the original library does not. They have not been rendered yet. Use them the same way as the originals, but treat the test frame in Step 5 as essential, and expect one more round of fixes than a proven recipe needs.

History shots carry a duty the others do not: what is on screen will be taken as fact. Real photographs are shown as they are, real positions and dates come from the user, and anything invented for atmosphere (a masthead, a set, a prop) is clearly generic.

## Contents

- Photo Parallax
- Newspaper Headline
- Retro TV with Footage
- War Room Table
- Terrain Flyover

## Photo Parallax

**Use it for:** Bringing a still photograph to life: historical photos, portraits, family archives, any image the user already has.

**Needs from the user:** The photograph, at the highest resolution they have, which they own or which is free to use.

**Tools:** Blender with Cycles. Higgsfield is optional and useful here for filling in the background hidden behind a cut-out subject.

**Length:** 6 seconds (180 frames).

**Pitfalls planned for:**

- Stretched or smeared edges where the subject was cut out, because nothing was painted behind it. Fill the hidden background before moving the camera.
- A camera move so large it reveals the trick. Keep it small.
- Faces warp when a photo is pushed into relief. Keep people as flat layers.
- Layers spaced so far apart they look like cardboard cut-outs.
- Changing what the photograph shows. Add depth and atmosphere, not content.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second shot that brings a still photograph to life with depth. Use the photograph I supply exactly as it is; do not change what it shows, add people or objects, or alter faces.

Separate the photo into three or four layers by distance: the main subject in front, anything in the middle ground, and the background. Place them at slightly different depths so they shift against each other when the camera moves. Where the subject has been lifted off the background, fill in the hidden area behind it so no stretched or smeared edge shows. Keep people as flat layers; do not push faces into relief.

Present it as a physical photographic print: a slightly glossy surface with fine paper grain, a thin white border, soft edge wear and one small crease in a corner. The print sits in dark space with a faint warm glow behind it.

Add life in front of the image, not in it: fine dust drifting slowly between the layers, a soft flicker in the light as if from an old projector, and a very slight gate weave.

Animation:
• The camera pushes in slowly toward the subject's face or the centre of interest, and drifts a small distance to one side, just enough for the layers to separate.
• Dust drifts across at two depths and speeds.
• The light breathes very gently.
• Focus starts soft on the border of the print and settles onto the subject in the first second.

Keep the camera move small. If any edge stretches or doubles, reduce the move rather than hiding it. Finish with a grade that respects the original photograph (leave black and white as black and white), very light grain and a soft vignette.

Show me the first and last frames side by side so I can check the edges before rendering.
```

## Newspaper Headline

**Use it for:** 'It made the news', dated events, public reaction, turning points in a story.

**Needs from the user:** The headline, the date, and a subheading. A photograph for the front page is optional.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame and for the front-page photograph.

**Length:** 4 seconds (120 frames).

**Pitfalls planned for:**

- Using a real newspaper's name or design. The masthead is invented and generic.
- Body text made of garbled letters. Use real, plain filler sentences, small and soft enough not to be read as the story.
- Print that looks like a clean digital font on white. Newsprint is grey, absorbent and slightly out of register.
- A perfectly flat sheet. Papers sag, fold and curl.
- A headline presented as a real historical front page when it is a recreation.

**The prompt** (new, not yet render-tested):

```text
Make a 4-second shot of a freshly printed newspaper landing on a stack, with the camera pushing in on the headline. The newspaper is an original, generic design: do not use any real newspaper's name or layout.

The front page: a masthead reading "THE HARBOUR COURIER" in a classic serif, a thin rule beneath it with the date "MONDAY, 13 NOVEMBER 1961" and "PRICE 4d". A large bold headline across the full width: "LIGHTHOUSE LAMP BURNS AGAIN AFTER NINE YEARS". A subheading beneath: "Keeper's post empty since 1952; harbour board to investigate". One halftone photograph of a lighthouse, and columns of small body text that are real, plain sentences, small enough that they are texture and not the story.

Make it real newsprint: slightly grey, soft paper with visible fibres; ink that has bled a little into the page; halftone dots in the photograph; a horizontal centre fold; corners that lift slightly. The stack beneath is a dozen identical copies, slightly offset, tied with twine, on a worn wooden counter.

Animation:
• The top copy drops onto the stack from just above frame, lands with a small slide and a slight bounce of its corners, and settles in the first second.
• The camera starts wide enough to see the stack and counter, then pushes in and tilts down until the headline fills the frame.
• Focus racks from the masthead to the headline as the camera arrives.
• In the last second, a red grease-pencil circle draws itself around the words "BURNS AGAIN".

Lighting: one warm practical lamp from the upper right raking low across the paper so the fold and fibres show, a cool dim fill from a window, and dust in the lamp beam. Shallow depth of field. Finish with a warm, slightly faded grade, very light grain and a vignette.
```

## Retro TV with Footage

**Use it for:** Presenting the user's own clip or image as archive: news reports, old ads, memories, 'as seen on TV'. Also a transition into footage.

**Needs from the user:** The video clip or image to show on the screen.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- The clip is stretched to fit the screen. Crop it to the screen's shape instead.
- The clip sits frozen on its first frame, or plays at the wrong speed, in the final render.
- The screen is too dark next to the room, or reflections hide the picture.
- Brand logos on the television. The set is a generic design.
- The effects (scan lines, curvature, glow) are so strong the footage cannot be seen.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of an old cathode-ray television in a dark living room, playing the clip I supply on its screen. The television is a generic 1980s design with no brand marks: a wood-effect cabinet, a curved glass screen, two dials, a speaker grille and a telescopic aerial.

Play my clip on the screen at its real speed. Crop it to fit the screen's shape; do not stretch it. Treat the picture like a real tube: gently curved glass, fine horizontal scan lines, slightly soft focus, a little colour fringing at the edges, and a faint reflection of the room on the glass that never hides the picture.

The room: dark, lived-in, mostly out of focus. A patterned carpet, the corner of an armchair, a side table with a lamp that is switched off. The television is the main light source, and its changing picture throws shifting coloured light onto the carpet, the chair and the dust in the air.

Animation:
• The shot opens wide and low, with the television small in the room.
• The camera pushes steadily toward the screen for the whole shot, until the screen nearly fills the frame at the end, so I can cut straight into the footage.
• In the first half second the picture rolls once and steadies, as if the set had just been switched on.
• The light the screen casts on the room changes in step with the clip.
• A very slight flicker runs through the picture throughout.

Lighting: the screen as key, a faint cool glow from a curtained window, deep shadows elsewhere. Finish with a warm, slightly soft grade, bloom on the screen and a vignette. Keep the scan lines and curvature subtle enough that the clip is clearly visible.

Check that the clip is actually playing, not frozen, in the first rendered frames.
```

## War Room Table

**Use it for:** Battles, campaigns, strategy, competition between companies, any plan with moving pieces.

**Needs from the user:** A map image of the area, the starting positions, and the moves in order. For real events, the user's own sourced positions.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 6 seconds (180 frames).

**Pitfalls planned for:**

- Positions or movements made up for a real event. Only show what the user supplies.
- Arrows so thick they hide the map.
- Blocks sliding through each other.
- Pieces out of scale with the map.
- A flat top-down view that looks like a board game screenshot. Go low, with depth of field.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second shot of a planning table in a dim operations room, with a large map spread across it and wooden blocks being moved to show a plan unfolding. Use the map image I supply as the surface of the map, and place and move the pieces only as I describe; do not invent positions.

The table: a large paper map under a sheet of scratched clear acetate, pinned at the corners, with grease-pencil notes on the acetate in real handwriting. On it: a group of blue wooden blocks in the south, a group of red wooden blocks along a ridge in the north, small flag pins on key points, a wooden pointer stick, a ruler and a mug at the table's edge. The blocks are painted wood with chipped edges and unit markings.

The plan: the blue blocks advance north in two groups. One group moves straight toward the ridge and stops short of it. The other swings wide to the east, around the end of the ridge, and arrives behind the red blocks.

Animation:
• The camera starts low at the southern edge of the table, looking across the map, and glides forward and slightly upward.
• The first blue group slides north and stops, each block easing to rest, none touching another.
• A thin blue grease-pencil arrow draws itself along the wide eastern route, and the second blue group follows it around the ridge.
• As the second group arrives, the red blocks turn to face it and one small red flag pin tips over.
• The pointer stick's shadow moves across the map as an overhead lamp sways very slightly.

Lighting: one hooded lamp hanging low over the table, warm and tight, with the room beyond falling to black; faint cigarette-smoke haze in the beam; a cool dim fill from a doorway. Shallow depth of field focused on the moving blocks. Finish with a warm, desaturated grade, very light grain and a strong vignette.

Keep the arrow thin so the map stays readable.
```

## Terrain Flyover

**Use it for:** Landscapes, borders, expeditions, where something is, the scale of a place.

**Needs from the user:** For a real place, elevation data or a height map of it, and the points to mark. For an invented place, just a description.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 6 seconds (180 frames).

**Pitfalls planned for:**

- A real mountain or valley made up from memory. Real places need real elevation data.
- Terrain that looks like smooth plastic. It needs fine surface detail and colour that changes with height and slope.
- No sense of scale. Haze over distance and small details supply it.
- A camera that flies too fast, or skims so low it clips through a ridge.
- Location pins sunk into the ground or hidden behind hills.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second flight over a mountain landscape at dawn, ending on a marked location in the valley beyond. If I give you elevation data for a real place, build the terrain from it exactly. If I do not, build an invented range and do not label it as a real place.

The terrain must not look like smooth plastic. Give it fine detail on top of the large shapes: rock faces on steep slopes, scree below them, snow on the highest ground and in shaded gullies, dark forest in the lower valleys, and a pale river on the valley floor. Colour and roughness change with height and with how steep the ground is.

Atmosphere gives it scale: thin mist lying in the valleys, haze that makes distant ridges paler and bluer than near ones, and a few low clouds below the peaks. The sun is low and to one side, so every ridge throws a long shadow and the slopes facing it glow warm.

Three location markers, each a thin vertical line of light rising from the ground with a small label at its top, a bold name with a lighter line under it: "Base camp / 2,150 m", "The col / 3,480 m", "Summit / 4,206 m". Labels always face the camera and stay clear of the terrain.

Animation:
• The camera starts low behind a near ridge, with the valley hidden.
• It rises and flies forward over the ridge, and the valley and far peaks are revealed.
• It continues in a slow, gentle arc toward the summit marker, descending slightly.
• Each marker's line draws upward and its label fades on as it comes into clear view.
• Mist drifts very slowly along the valley.

Use a moderately wide lens for scale, light motion blur, and a steady, eased flight with no sudden turns. Finish with a natural grade, cool shadows and warm highlights, very little grain and a gentle vignette.
```
