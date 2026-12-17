# Worlds and metaphor shots

Cities, networks, science subjects, chain reactions, money, miniature rooms and looping backgrounds.

**Status of this file: extended library.** These prompts were written from the house rules and the structure of the original prompts, to cover shots the original library does not. They have not been rendered yet. Use them the same way as the originals, but treat the test frame in Step 5 as essential, and expect one more round of fixes than a proven recipe needs.

Several of these rely on simulation or on many repeated objects, which are the two things most likely to make a render slow or unpredictable. Read "Physics", "Many objects" and "Seamless loops" in `craft-and-techniques.md` before building them.

## Contents

- City at Night
- Neural Network
- DNA Helix
- Domino Chain
- Money Stacks
- Miniature Room
- Abstract Loop Background

## City at Night

**Use it for:** Economy, technology, scale, 'the city never sleeps', establishing shots, one company among many.

**Needs from the user:** The mood, and the label for the highlighted building if there is one. No models needed.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- Identical boxes in a grid. Vary height, width, setbacks and rooftop detail.
- Every window lit the same. Windows are on and off at random, in a few different warmths.
- Thousands of small lights cause stray bright pixels and long renders. Light windows with a texture, not with thousands of lamps.
- A black sky. Cities glow at the horizon.
- Copying a real skyline or landmark.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot gliding over an invented city at night toward one tower that stands out from the rest. Do not copy any real skyline or landmark.

Build the city so it does not look like boxes on a grid: buildings of many heights and widths, some stepped back as they rise, with rooftop detail (water tanks, plant rooms, aerials, parapets, a few red warning lights). Windows are lit at random, most dark, the lit ones in a mix of warm white, cool white and a few amber, some with blinds half down. Far below, streets carry soft streaks of white and red light. Thin low cloud drifts between the taller buildings and catches the glow from below.

The sky is not black: a deep blue above, with a band of warm sodium glow at the horizon and haze that makes distant buildings paler.

One tower near the centre is the subject: taller than its neighbours, darker glass, with a thin vertical line of cyan light up one corner. A small label floats beside its top, connected by a thin leader line, a bold name with a lighter line under it: "Halden Tower / 61 floors, one tenant".

Animation:
• The camera glides forward over the rooftops, slightly descending, with near rooftops passing close underneath for a strong sense of speed and depth.
• It curves gently so the tower moves to the centre of frame.
• The cyan line on the tower draws upward from street to roof between 1.5 and 3 seconds, and the label fades on as it finishes.
• Red rooftop lights blink slowly, out of step with each other.
• Cloud drifts slowly across.

Use a moderately wide lens, light motion blur, and depth of field that keeps the tower sharp. Finish with a cool blue and warm amber grade, soft bloom on the brightest lights, very little grain and a vignette.
```

## Neural Network

**Use it for:** Artificial intelligence, the brain, ideas connecting, the internet, how information spreads.

**Needs from the user:** The idea to show, and one label if wanted. No models needed.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- It looks like a screensaver: flat, even, everything the same size and brightness. Depth, focus falloff and variation fix that.
- Too many pulses moving at once, so the eye follows none. About four at a time.
- Connection lines too thick.
- A uniform glow over everything.
- The label lost among the nodes.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot drifting through a network of glowing points joined by fine threads, like the inside of a thinking mind. It must feel like a real, deep space photographed with a macro lens, not a flat screensaver.

The network: several hundred small nodes of different sizes scattered through deep space in loose clusters, joined by very fine threads to their nearest neighbours. Most nodes are dim blue-white beads of frosted glass. The threads are hair-thin and catch light only faintly. Fine dust and a thin haze fill the space, so depth is visible: near nodes are large and blurred, a middle band is sharp, far ones fade into the dark.

Pulses of brighter light travel along the threads from node to node, starting at the left and spreading right, each node flaring briefly as a pulse arrives. Keep it readable: no more than about four pulses moving at any moment, each one followable by eye.

One cluster right of centre is the destination. When the pulses reach it, the whole cluster warms from blue-white to gold, and a small label appears beside it on a thin leader line, a bold word with a lighter line under it: "Recognition / 0.3 seconds".

Animation:
• The camera drifts slowly forward and to the right through the network, with near nodes sliding past out of focus.
• Pulses begin at the left edge in the first half second and work their way across.
• The gold cluster lights at about 3.2 seconds, in a quick ripple from its centre outward, and holds.
• Focus eases from a near node to the gold cluster as it lights.
• Every node has a slow, slight breathing glow, out of step with its neighbours.

Lighting comes from the nodes themselves plus a faint cool backlight through the haze. Finish with a deep blue grade, soft bloom on the brightest nodes only, very little grain and a vignette.
```

## DNA Helix

**Use it for:** Genetics, biology, medicine, heredity, 'it is in our code'. The same approach suits molecules and cells.

**Needs from the user:** What to highlight and the label wording, from their own source.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- The structure is wrong. A double helix has two strands and rungs between them, twisting right-handed, about ten rungs to a full turn.
- It looks like a plastic toy. Translucent material, depth haze and tiny drifting particles make it microscopic.
- Oversaturated rainbow colours.
- Science labels written from memory. The wording comes from the user.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second macro shot of a strand of DNA turning slowly in dark fluid, as if seen through an impossible microscope. Build it correctly: two strands winding around each other in a right-handed double helix, joined by rungs of paired bases, about ten rungs for each full turn.

Make it feel organic and tiny, not like a plastic model. The two backbones are smooth, slightly translucent, pearly strands that glow softly from within where light passes through them. The rungs are paired half-rods in two muted colour pairs (soft teal with coral, pale gold with violet), meeting in the middle. Surfaces have a faint wet sheen.

The helix runs diagonally through the frame, from lower left in the foreground to upper right in the distance, so it passes through the plane of focus: the near end is large and blurred, the middle is sharp, the far end dissolves into the haze.

The fluid: deep teal-black, with a soft glow from behind, fine particles drifting slowly at several depths, and a few larger out-of-focus specks close to the lens.

One rung in the sharp middle section is the subject. It brightens to a warm white, and a thin leader line draws out to a small label, a bold line with a lighter line under it: "One base pair / of three billion".

Animation:
• The helix rotates slowly about its own axis for the whole shot, about a third of a turn.
• The camera drifts very slightly along the strand toward the highlighted rung.
• The rung brightens at about 2 seconds and the label follows.
• Particles drift past at different speeds, the nearest ones fastest.
• The inner glow of the strands shimmers faintly.

Lighting: a soft backlight through the fluid so the strands glow at their edges, a gentle cool key from the upper left, no hard shadows. Very shallow depth of field. Finish with a teal grade, soft bloom on the highlighted rung and a vignette.
```

## Domino Chain

**Use it for:** Cause and effect, one decision leading to another, collapse, momentum, 'it only took one'.

**Needs from the user:** What the last domino stands for (a word or number), and how long the fall should take.

**Tools:** Blender with Cycles and its rigid body physics. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- The simulation is not baked, so the background render differs from what was approved, or the dominoes do not move at all.
- Spacing is wrong and the chain stalls. Start with gaps of about half a domino's height.
- Dominoes slide, jitter or fly apart before anything touches them.
- The fall finishes too early or too late for the clip. Adjust count and spacing, then re-bake.
- The camera does not keep up with the falling front.
- Fast-falling pieces strobe without motion blur.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of a line of dominoes falling in a chain along a dark surface, ending on one large final domino. Use real physics for the fall, and bake the simulation before rendering so the render matches exactly what I approve.

The dominoes: about sixty tall, thin tiles of matte black stone with slightly rounded edges and fine surface scratches, standing in a line that curves in a long gentle S across a dark, polished concrete floor. Space them evenly, close enough that each one reliably knocks down the next. They must stand perfectly still until struck.

The final domino is three times the size of the others, in brushed gold, with one word engraved on its face in a clean bold sans serif: "TRUST". It stands a little apart, at the end of the line.

Animation:
• The first domino tips in the first few frames, pushed by nothing we see.
• The fall travels along the whole line at a steady, satisfying pace, timed so the last small domino strikes the gold one at about 4 seconds.
• The gold domino rocks, hangs for a moment, and falls forward toward the camera in the final second, landing with a small bounce.
• The camera travels low alongside the line, keeping pace with the falling front, and swings around at the end to face the gold domino as it comes down.
• Fine dust lifts from the floor where the tiles land.

Lighting: one long soft light from the side, raking low so each tile throws a shadow and the falling edge catches a highlight; a cool rim from behind; the gold domino lit a little warmer than the rest. The floor reflects softly. Shallow depth of field following the falling front, with light motion blur.

Finish with a dark, high-contrast grade, very little grain and a vignette. Show me the simulation playing on the timeline before you render.
```

## Money Stacks

**Use it for:** Wealth, costs, budgets, debt, salaries, 'where the money went'.

**Needs from the user:** The amounts and their labels.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- Reproducing real banknotes. Use an invented currency design with no real country's notes, portraits or symbols.
- Stacks that grow by stretching one tall block. Build each stack out of individual notes.
- Perfectly aligned stacks look computer-made. Offset notes slightly, add paper bands and worn corners.
- Stack heights that do not match the amounts.
- A flat green cast over everything.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of stacks of banknotes rising on a dark desk, each stack a different height, like a bar chart made of cash. The banknotes are an invented currency: an original design with abstract patterns and a plain number, not a copy of any real country's notes, with no real portraits, seals or symbols.

Three stacks stand in a row, and their heights are exactly proportional to three amounts: "Rent: 14,400", "Food: 6,200", "Savings: 900". Each stack is built from individual notes, not one stretched block. The notes are slightly uneven: a few turned a degree or two, some corners lifted or worn, and a paper band around every hundredth note. The third stack is so short it is only a few notes high, and that is the point of the shot.

Under each stack a small label lies on the desk like a typed card, with the name in bold and the amount beneath. The desk is dark walnut with a visible grain and a soft reflection. A brass desk lamp sits out of focus behind, and a pen and a pair of reading glasses lie at the edge of frame.

Animation:
• The three stacks grow upward at the same time, note by note, each stopping at its own height: the tall one keeps climbing after the others have stopped.
• As each stack stops, its amount counts up to the exact figure on its card.
• The camera starts level with the desk, looking along the row, and rises slowly so the difference in heights becomes clear, then pushes gently toward the smallest stack.
• In the last second the light narrows slightly onto the smallest stack.

Lighting: one warm lamp from the upper left raking across the notes so their edges and bands show, a cool dim fill, deep shadows behind. Shallow depth of field. Finish with a warm, slightly muted grade, very little grain and a vignette.

Check the stack heights against the amounts before showing me the final frame.
```

## Miniature Room

**Use it for:** A workspace, a studio tour, a 'day in the life', a story set in one room, a cosy establishing shot.

**Needs from the user:** What kind of room, and the objects that matter in it.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 6 seconds (180 frames).

**Pitfalls planned for:**

- It looks like a video game asset: razor-sharp edges, flat colours, even lighting. Round every edge slightly, add wear and warm practical lights.
- Bare walls and an empty floor. A room is made of small things.
- Objects at inconsistent scale.
- A true orthographic camera makes depth effects harder. A very long lens gives the same look and keeps shallow focus.
- All the lights already on, so nothing happens.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second shot of a miniature room seen from outside, like a handmade model on a table: a small creator's studio with two walls and the floor, the other two walls cut away so we look in from a high corner.

The room is full of small, specific things: a desk with a monitor, keyboard and a tiny mug; a microphone on an arm; a camera on a tripod; shelves with books, plants and a few figures; a small sofa with a blanket; a rug; a pinboard with notes; cables along the skirting board; a window with a blind and a street lamp outside. Everything is to the same scale.

Make it feel handmade, not like a video game. Every edge is very slightly rounded. Materials have small imperfections: wood grain, fabric weave, a scuff on the floor, dust on a shelf. The cut edges of the walls and floor are thick and painted, like a model base, and the whole room sits on a plain dark surface that falls away into shadow.

Animation:
• The shot opens with the room in blue evening light from the window only.
• The lights come on one at a time, about half a second apart: the desk lamp, a strip of warm light behind the monitor, the monitor itself, a small lamp by the sofa, a string of tiny lights along the shelf.
• With each one, the room gets warmer and the shadows shift.
• The camera circles the room slowly, about 25 degrees, and pushes in slightly toward the desk.
• The blind stirs very slightly, and the monitor's picture changes once.

Use a very long lens from far away so the room looks like a miniature with almost no perspective distortion, and a shallow band of focus across the desk so the near and far corners go soft, like a photograph of a small model.

Lighting: cool window light as the base, warm practical lamps as they switch on, a faint rim on the cut edges. Finish with a warm, gentle grade, very little grain and a soft vignette.
```

## Abstract Loop Background

**Use it for:** A moving background behind titles, text, a talking head or a screen recording; intros, outros and waiting screens.

**Needs from the user:** The colour, and how busy or calm it should be.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 6 seconds (180 frames), made to loop without a visible join.

**Pitfalls planned for:**

- A visible jump where the loop restarts. Every moving thing must return exactly to where it began.
- Too busy or too bright to put text over. Low contrast, with a calm centre.
- Banding (visible steps) in dark, smooth gradients.
- Rendering the join frame twice, which makes a tiny stutter each loop.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second moving background that loops perfectly: slow folds of dark, glossy material, like heavy silk or liquid glass, with soft light sliding over them. I will put text over it, so it must stay calm and never compete.

The surface: broad, smooth, overlapping folds filling the whole frame, in a deep navy that is almost black in the hollows, with long soft highlights along the crests in a slightly lighter blue and one faint accent of violet. No sharp detail, no small busy patterns, no bright spots. The middle of the frame is the calmest and darkest part; the brighter highlights stay toward the edges.

Fine, barely visible dust floats in front of the surface, at two depths.

Animation:
• The folds move in a slow, continuous rolling motion, like a very gentle swell.
• The highlights slide along the crests as the folds move.
• The dust drifts slowly upward.
• The camera does not move.

The loop is the whole point. Every motion in the shot must complete a whole number of cycles in exactly 180 frames, so that the frame after the last one would be identical to the first. Do not render that repeated frame. Before the full render, show me the first and last frames next to each other and play the join on the timeline so I can see there is no jump.

Lighting: two large soft sources from opposite sides, low and raking, and nothing from the front. Keep contrast low overall. Add the faintest grain to prevent visible steps in the dark gradients. No vignette, so the edges still work when cropped.
```
