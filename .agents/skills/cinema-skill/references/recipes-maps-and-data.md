# Maps and data shots

Routes on maps, charts, timelines, statistics and side-by-side comparisons.

**Status of this file: extended library.** These prompts were written from the house rules and the structure of the original prompts, to cover shots the original library does not. They have not been rendered yet. Use them the same way as the originals, but treat the test frame in Step 5 as essential, and expect one more round of fixes than a proven recipe needs.

Numbers, dates and place names in the examples are placeholders. Every figure in a data shot comes from the user; never invent or round a number.

## Contents

- Map Route Trace
- Bar Chart Rise
- Line Graph Draw
- Timeline Rail
- Crowd Statistic
- Versus Comparison

## Map Route Trace

**Use it for:** Journeys, invasions, trade and supply routes, road trips, migrations, 'how it got from A to B'.

**Needs from the user:** A map image of the area (so the geography is right), the stops in order, and the label text for each stop.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame; do not rely on a generated map for real geography.

**Length:** 6 seconds (180 frames).

**Pitfalls planned for:**

- Coastlines drawn by hand or by an image model are wrong. Real places need a real map image.
- The route line comes out too thick, or changes thickness as the camera moves. Keep it thin and constant.
- The line draws behind the camera or races ahead of it. The tip of the line stays just ahead of centre frame.
- Labels sit on top of the route or each other.
- A flat, evenly lit map looks like a screenshot. Raking light and paper texture make it an object.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second shot of a route being traced across an old paper map lying on a dark wooden table, as if someone is planning a voyage by lamplight. Use the map image I supply as the surface of the map so the geography is correct; do not draw the coastlines yourself.

Give the paper real texture: visible fibres, fold creases that catch the light, slightly curled corners and a few faint stains. Around the map, partly out of frame: a brass compass, a pencil and a pair of dividers.

The route is a thin glowing red line from Lisbon, down the coast of Africa, around the Cape of Good Hope and up to Calicut. A small pin stands at each stop with an ink-style label beside it, a bold place name with a lighter line under it: "Lisbon / July 1497", "Cape of Good Hope", "Malindi", "Calicut / May 1498". Labels sit clear of the line and of each other.

Animation:
• The camera starts close and low over Lisbon and travels along the route, slowly rising and widening so the whole voyage is in frame by the end.
• The red line draws on just ahead of the camera, never behind it, following the path smoothly with no kinks.
• Each pin drops in with a tiny bounce as the line reaches it, and its label fades up a few frames later.
• In the last second the line arrives at Calicut and the final pin gives one soft pulse.

Lighting: one warm lamp from the upper left raking across the paper so the creases and fibres show, a faint cool fill, and shallow depth of field that follows the tip of the line. Finish with a warm grade, very light grain and a gentle vignette.

Keep the line the same thickness from start to finish. Show me a still from the halfway point before rendering.
```

## Bar Chart Rise

**Use it for:** Growth, revenue, subscribers, rankings by size, 'look how much bigger this one is'.

**Needs from the user:** The exact numbers, their labels, the unit, and which bar is the point of the shot.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- Bar heights that do not match the numbers. Heights are calculated from the data, with the baseline at zero.
- A wide lens makes near bars look taller than far ones. Use a long lens so the comparison stays honest.
- Count-up numbers that land on the wrong final value, or that work in the viewport but not in the background render.
- Every bar highlighted, so nothing is. One accent colour, on one bar.
- Bars that all rise at once. The eye needs an order to follow.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of a bar chart built as real objects: five tall glass bars standing in a row on a glossy black floor in a dark studio, like a product shot of a statistic.

The bars show yearly values, left to right: 2021 = 12, 2022 = 18, 2023 = 31, 2024 = 47, 2025 = 82 (thousand subscribers). Each bar's height must be exactly proportional to its number, measured from the floor. Under each bar, a small year label on the floor; above each bar, its value in a clean medium-weight sans serif. The first four bars are smoked grey glass with a faint inner glow. The 2025 bar is the point of the shot: warm gold, brighter, with light spilling onto the floor around it.

A thin grid of faint lines on the back wall gives the heights something to read against. Title low on the left: "Subscribers by year", with a lighter line under it: "thousands".

Animation:
• The bars rise from the floor one after another, left to right, each taking about half a second and settling with a very slight overshoot.
• The number above each bar counts up as it rises and stops on the exact value.
• The gold bar rises last and tallest; as it settles, its glow surges once and then holds.
• The camera pushes in slowly and drifts a few degrees to the right, ending with the gold bar slightly off centre.

Lighting: one large soft source from above, a cool rim from behind so the glass edges catch, and soft reflections of the bars in the floor. Use a long lens so the bars do not distort. Finish with a cool grade, soft bloom on the gold bar and a light vignette.

Check the heights against the numbers before you show me a still of the final frame.
```

## Line Graph Draw

**Use it for:** Stock prices, trends, crashes and recoveries, 'then this happened'.

**Needs from the user:** The data points (or a file of them), the axis labels, and the moments to call out.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- An invented or smoothed curve. The line passes through the user's real points.
- So much glow that the shape of the line is lost.
- A steep camera angle that changes how big the rise or fall looks.
- Callouts for every wiggle. Two at most.
- A line that draws at a constant speed through the important moment. Slow down at the drop.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of a line graph drawing itself in dark space, like a market chart hanging in the air of a trading room at night. Use the data points I give you and plot them exactly; do not invent or smooth the curve.

The chart: a faint grid of thin lines receding slightly into the dark, with small axis labels in grey. The line itself is a thin, bright cyan stroke with a soft glow, and a faint translucent fill beneath it that fades toward the floor. A small bright dot leads the tip of the line. The data climbs steadily, drops sharply about two-thirds of the way across, then recovers to a new high.

Two callouts only, each a thin leader line to a small label with a bold line and a lighter line under it: at the bottom of the drop, "Low / -38% in six weeks"; at the final point, "New high / +112% overall". Title top left: "Halden Index".

Out-of-focus points of light and a few dim screens sit far behind the chart so it does not float on black.

Animation:
• The line draws left to right, led by the dot. It moves quickly through the steady climb, slows as it reaches the drop so the fall can be felt, then speeds up again through the recovery.
• The fill beneath follows a few frames behind the line.
• The "Low" callout snaps on as the dot reaches the bottom, and the line colour dips briefly to red there before returning to cyan.
• The "New high" callout appears as the line finishes, and the dot pulses once.
• The camera drifts slightly to the right and pushes in a little, staying nearly square to the chart.

Finish with a cool teal grade, soft bloom on the line only, and a gentle vignette. Keep the glow light enough that the shape of the line stays crisp.
```

## Timeline Rail

**Use it for:** Histories, company stories, 'how we got here', any sequence of dated events.

**Needs from the user:** The dates and a short headline for each, plus an image per milestone if they have them.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame and for milestone images.

**Length:** 6 seconds (180 frames) for four milestones. Add about a second per extra milestone.

**Pitfalls planned for:**

- The camera travels too fast to read anything. Each card needs about a second in clear view.
- Cards that face the rail instead of the camera.
- Too many milestones for the length. Four or five, or make the shot longer.
- Uneven spacing that implies wrong gaps between dates. Say whether spacing is even or to scale.
- Travel shots strobe without motion blur.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second shot of a timeline built as a physical object: a long brushed-steel rail running left to right through a dark room, with engraved tick marks along it and four milestones standing on it. The camera travels along the rail from the first milestone to the last.

Each milestone is a small upright card of frosted glass on a thin metal stem, lit from within: a large year at the top, a bold headline under it and one lighter line beneath. The four cards: "1969 / Founded in a garage / Two people, one workbench"; "1984 / First product ships / 400 units, all by hand"; "2007 / Goes global / Offices in nine countries"; "2025 / One million customers / And still counting". Space the cards evenly along the rail and turn each one to face the camera as it passes.

Between the cards the rail carries small engraved year ticks. A thin line of light runs inside the rail and fills from left to right as the camera moves, so the path already travelled glows. The floor is dark and glossy and reflects the cards; a soft haze hangs in the room.

Animation:
• The camera tracks sideways along the rail at an eased, steady pace, pausing very slightly at each card so it can be read.
• Each card lights up as the camera arrives, its text fading up over a few frames, and dims a little once passed.
• The light in the rail fills in step with the camera.
• The move ends on the last card, slightly closer, as it brightens fully.

Lighting: dark and moody, with the cards as the main light sources, a cool rim along the top of the rail and a warm glow far behind. Shallow depth of field so the next card is soft until the camera reaches it. Add light motion blur for the travel. Finish with a cool grade, soft bloom on the cards and a gentle vignette.

Every card must be fully readable for about a second.
```

## Crowd Statistic

**Use it for:** 'One in ten', percentages of people, survey results, population comparisons.

**Needs from the user:** The exact statistic and its wording. A low-detail figure model is optional; simple faceted figures can be built.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- The count is wrong. Count the figures and the highlighted ones in code, and make the text match.
- Highlighted figures clumped in one corner, which reads as a group rather than a rate. Scatter them unless the user wants a block.
- A hundred detailed figures make the render crawl. Use one low-detail figure, instanced.
- Identical poses in perfect rows look like a spreadsheet. Small turns and height differences help.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of a statistic shown as people: exactly 100 small figures standing in a ten-by-ten grid on a dark floor, seen from a high three-quarter angle, where 10 of them light up.

The figures are simple, faceted, matte grey statues, all the same model, each turned a few degrees differently and varying slightly in height so the crowd does not look copied. They cast soft shadows on a dark, slightly glossy floor that fades into black haze at the edges.

Ten figures, scattered across the grid and not grouped together, turn a warm glowing amber and light the floor and their neighbours around them. Count the figures: there must be exactly 100, and exactly 10 lit.

Text, upper left, in a clean sans serif: a very large "1 in 10", and under it a lighter line, "people in this room".

Animation:
• The shot opens on the grey crowd in dim light.
• The ten amber figures switch on one after another over about a second and a half, each with a quick flicker before holding.
• As each one lights, the big number counts: 1, 2, 3 up to 10, then the text settles to "1 in 10".
• The camera pushes in slowly and drifts a few degrees around the crowd.

Lighting: a large soft cool source from above, a faint rim from behind to separate the heads from the floor, and the amber figures as real light sources. Shallow depth of field, focused a third of the way into the crowd. Finish with a cool desaturated grade, soft bloom on the amber and a vignette.
```

## Versus Comparison

**Use it for:** A versus B: two products, two options, two eras, before and after.

**Needs from the user:** The two subjects (models, or simple objects that can be built), the stats to compare, and which side wins, if either.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- One side lit or framed better than the other, which rigs the comparison. Mirror the setup exactly.
- Stat bars that are not proportional to the numbers.
- Copying real branded product designs. Use the user's own models or original designs.
- Too many stats. Three rows read; six do not.
- Both objects at different scales.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot comparing two phones side by side, like the title card of a head-to-head review. Both are original designs with no real brand marks.

Layout: the frame is split down the middle by a thin vertical line of white light. On the left, a phone on a low black pedestal, lit cool blue. On the right, a second phone on a matching pedestal, lit warm orange. Both phones are the same size in frame, at the same angle, mirrored toward the centre, with identical lighting setups apart from the colour.

Names above each: "AURA 5" on the left, "NOVA X" on the right, in a bold sans serif. Between them, three rows of stats, each a label in the centre with a value and a thin horizontal bar on each side, growing outward from the centre line: "Battery: 4,900 mAh / 5,200 mAh", "Weight: 187 g / 201 g", "Price: $799 / $899". Each bar's length is proportional to its value. In each row the better value is brighter.

The floor is dark and glossy with soft reflections; a faint haze carries the two colours toward the middle where they meet.

Animation:
• The centre line draws from top to bottom, then the two phones rise into the light on their pedestals at the same moment, each turning a few degrees.
• The names fade up, then the three stat rows appear one after another, bars growing outward and numbers counting up to their exact values.
• As each row finishes, the better side's value brightens.
• The camera pushes in slowly, staying centred on the dividing line.

Finish with a clean, high-contrast grade, soft bloom on the centre line and a light vignette. Keep both sides equally sharp and equally well lit.
```
