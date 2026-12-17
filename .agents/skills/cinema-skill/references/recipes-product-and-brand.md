# Product and brand shots

Product heroes, exploded views, logo reveals, moving type, overlays for footage, and phone screens.

**Status of this file: extended library.** These prompts were written from the house rules and the structure of the original prompts, to cover shots the original library does not. They have not been rendered yet. Use them the same way as the originals, but treat the test frame in Step 5 as essential, and expect one more round of fixes than a proven recipe needs.

Brand names, product names and text in the examples are invented placeholders. A user's real logo, label and brand colours come from the files they supply, used exactly as given.

## Contents

- Product Turntable
- Exploded View
- Logo Reveal
- Kinetic Quote
- Lower Third Overlay
- Phone Screen Mockup

## Product Turntable

**Use it for:** A hero shot of a product: bottle, can, box, device, shoe, watch. Ads, launches, sponsor segments.

**Needs from the user:** A 3D model of the product, or for simple shapes (bottle, can, box) the label artwork as an image plus the dimensions. Brand colours if exact colour matters.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames).

**Pitfalls planned for:**

- The label comes out stretched, mirrored or unreadable. Check it in the test frame.
- A glossy product in an empty black room has nothing to reflect and looks dead. Reflections come from large soft lights placed to be seen in the surface.
- A wide lens bulges the product. Use a long lens.
- The product floats. It needs a contact shadow and a reflection.
- Too many water droplets, all the same size.
- Brand colours shift under a filmic colour transform.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second hero shot of a product: a matte black glass bottle of cold brew coffee standing on a dark wet stone surface in a studio. Use the label artwork I supply and wrap it around the bottle exactly as designed, the right way round and not stretched. The brand on the label is "NORTH".

Make it look like a high-end drinks commercial. The bottle has a brushed metal cap, fine condensation on the glass with a few larger drops that have run down and left trails, and a slightly rough matte finish that catches light along its edges. The stone beneath is dark slate with a thin film of water, so the bottle reflects in it softly.

Lighting is the point of this shot: two tall, narrow soft lights, one each side and slightly behind, to draw long clean highlights down the edges of the bottle; a large dim soft source overhead for the cap and shoulders; a faint warm glow low in the background so it is not black. Nothing in the frame is flatly lit.

Animation:
• The bottle turns slowly, about 30 degrees over the shot, while the camera drifts a few degrees the other way and pushes in slightly.
• A narrow band of light sweeps once across the label from left to right, between about 1.5 and 3 seconds, making the print catch.
• One drop of condensation breaks free and runs down the glass.
• Focus stays on the label throughout.

Use a long lens, like a product photographer would, so the bottle does not distort. Shallow depth of field with a soft, dark, out-of-focus background. Finish with a rich, slightly warm grade, very little grain and a gentle vignette.

Show me a still with the label facing camera so I can check it reads correctly.
```

## Exploded View

**Use it for:** Showing what something is made of: devices, tools, machines, layered materials, 'here is how it works inside'.

**Needs from the user:** A model with separate parts, or a simple hard-surface object that can be built part by part. The part names for the labels.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 6 seconds (180 frames).

**Pitfalls planned for:**

- Parts pass through each other as they separate. Move them along one axis, outermost first.
- Hollow shells with nothing inside. Every part needs thickness and a believable inner face.
- Uneven gaps between parts.
- Labels and leader lines crossing the parts or each other.
- Separating too quickly to follow.
- A single supplied mesh cannot be exploded. Say so and ask for a model with parts.

**The prompt** (new, not yet render-tested):

```text
Make a 6-second shot of a handheld flashlight separating into its parts in mid-air, like a technical drawing brought to life. Build each part as a proper solid object with thickness, so it holds up when seen from the inside.

The parts, front to back along one straight axis: a knurled lens ring, a glass lens, a polished reflector cone, an LED module on a small circuit board, a spring, a battery, the anodised aluminium body tube, and a tail cap with a rubber button. Materials should be distinct and real: brushed and knurled metal, clear glass, mirror reflector, green circuit board with tiny components, matte battery wrap.

Setting: a dark workshop, out of focus, with a soft pool of light on a workbench below so the object is not floating on black. Fine dust hangs in the light.

Animation:
• The flashlight starts fully assembled, turned three-quarters to camera, hovering just above the bench.
• Over about two seconds the parts slide apart along the axis, front parts first, each easing to a stop with even gaps between them. Nothing passes through anything else.
• As each part settles, a thin white leader line draws out to a small label, a bold name with a lighter line under it: "Lens ring / knurled aluminium", "Reflector / polished cone", "LED module / 1,200 lumens", "Battery / rechargeable", "Body / anodised tube", "Tail cap / switch".
• The whole exploded assembly rotates slowly, about 15 degrees, and the camera pushes in a little.
• In the final half second the LED glows on and light passes through the lens.

Lighting: a soft key from the upper left, a cool rim from behind to outline every edge, a low warm kicker. Labels stay square to the camera and never cross the parts. Finish with a neutral, slightly cool grade, soft bloom on the LED and a light vignette.
```

## Logo Reveal

**Use it for:** Channel intros, brand stings, sponsor cards, end cards.

**Needs from the user:** Their own logo as a vector file (SVG) or a clean high-resolution image, their brand colours, and a tagline if wanted.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame; it must not redraw the logo.

**Length:** 4 seconds (120 frames).

**Pitfalls planned for:**

- The logo gets redrawn, approximated or distorted. Import the user's file and leave its shape alone.
- A heavy bevel swallows thin strokes and small text.
- Brand colours shift under a filmic colour transform. Match the given colour values.
- The reveal is all build-up and the finished logo is on screen for a few frames. Hold the final logo for at least a second.
- The logo touches the frame edge.
- Using a logo the user does not own.

**The prompt** (new, not yet render-tested):

```text
Make a 4-second logo reveal. Import my logo from the file I supply and use its exact shape; do not redraw or restyle it. Use my brand colours exactly as given.

The logo is built as a real object: extruded slightly, in brushed dark metal with thin polished edges, standing upright in a dark space above a glossy black floor. Keep the bevel small so thin lines and small details in the logo stay crisp.

Animation:
• The shot opens in near darkness with only faint haze visible.
• A narrow beam of light sweeps across from left to right, catching the polished edges of the logo so its outline appears as a moving line of highlights before the face is seen.
• Behind the sweep, the face of the logo warms up to its brand colour, as if it were powering on, and reflects in the floor.
• A handful of fine sparks or dust motes drift up past it and fade.
• The logo is fully revealed by 2.5 seconds and then holds, perfectly still and readable, while the camera pushes in very slightly.
• The tagline fades up beneath it in a clean, light sans serif at about 2.8 seconds: "Stories worth the watch".

Lighting: a cool rim from behind to separate the logo from the dark, the sweeping key light, and a soft low fill so the face is never black. Keep the logo centred with generous space on every side. Finish with soft bloom on the brightest edges, very little grain and a gentle vignette.

Show me the final held frame first so I can check the logo is exact.
```

## Kinetic Quote

**Use it for:** A quote, a hook line, a key sentence from the voiceover, chapter statements.

**Needs from the user:** The exact words. A voiceover file or word timings if the words should land on the speech.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames) for about ten words. Longer lines need longer shots.

**Pitfalls planned for:**

- Words arrive faster than they can be read, or leave before the sentence is finished.
- Awkward line breaks that split a phrase.
- Depth of field blurs part of the sentence.
- Text runs to the frame edge.
- Every word emphasised. One word carries the accent.
- If there is a voiceover, timing guessed instead of taken from it.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of a sentence arriving word by word as large, solid letters, like a title sequence. The words are: "Nobody notices the edit. Everybody feels it."

Set the type in a heavy, clean sans serif as real objects with a little thickness, in a matte off-white material, standing on a dark floor that picks up soft shadows and a faint reflection. Lay it out on two lines, broken at the full stop: "Nobody notices the edit." above, "Everybody feels it." below. The word "feels" is the point of the sentence: give it a warm amber colour and a soft glow of its own.

Background: deep charcoal, with a soft pool of light behind the text and fine dust in the air, so the words sit in a space and not on a flat colour.

Animation:
• The first line arrives word by word over about 1.4 seconds. Each word drops into place from slightly above with a small settle, a few frames after the one before.
• A short beat of stillness, about a third of a second.
• The second line arrives the same way, and "feels" lands last with a slightly stronger settle as its glow comes up.
• Everything then holds, fully readable, for the final second and a half.
• The camera pushes in slowly for the whole shot and drifts a few degrees, enough to feel the depth of the letters.

If I give you a voiceover, land each word on the moment it is spoken instead of using these timings.

Lighting: a soft key from the upper left so the letters cast gentle shadows, a cool rim on their top edges, and the amber word lighting the floor around it. Keep every letter sharp: no shallow focus across the text. Keep the text well inside the frame. Finish with a light vignette and very little grain.
```

## Lower Third Overlay

**Use it for:** Name tags, location tags, subscribe prompts, source credits: anything laid over existing footage.

**Needs from the user:** The text lines, the brand colour, and which corner it sits in.

**Tools:** Blender with Cycles. No Higgsfield needed.

**Length:** 4 seconds (120 frames).

**Pitfalls planned for:**

- Delivered as an MP4, which cannot carry transparency, so the background is black. Deliver an image sequence with an alpha channel.
- A backdrop, vignette, grain or haze baked in. An overlay has nothing behind it.
- Glow and soft shadows cut off hard at their edges, or leave a dark fringe on bright footage.
- Text too small to read on a phone.
- Placed too close to the frame edge, where platforms crop or cover it.

**The prompt** (new, not yet render-tested):

```text
Make a 4-second lower-third name tag that I can lay over my own footage. Render it with a transparent background, with nothing behind the graphic at all: no backdrop, no floor, no haze, no vignette and no grain.

Design: in the lower left of the frame, a slim horizontal bar of dark frosted glass with softly rounded corners and a thin light edge. At its left end, a short vertical accent line in my brand colour. On the bar, two lines of text in a clean sans serif: the name in bold white, "Maya Okafor", and under it in lighter grey, "Marine Biologist". Keep it inside the safe area, well away from the left and bottom edges, and large enough to read on a phone.

Give it real depth and light so it does not look like a flat sticker: a soft highlight along the top edge of the glass, a faint glow from the accent line, and a gentle sheen that moves across the bar once.

Animation:
• The accent line draws upward first, over a few frames.
• The glass bar slides out from behind it to the right, with a slight overshoot, and settles.
• The name fades and slides up into place, then the title a few frames later.
• A soft sheen passes across the bar once at about 1.5 seconds.
• It holds until 3.3 seconds, then exits in reverse order, quicker than it arrived.

Deliver it as a PNG image sequence with an alpha channel, plus a video file with alpha if you can make one. Do not deliver it as a normal MP4, because that cannot hold transparency. Before the full render, show me one frame placed over a bright image and over a dark image so I can check the edges are clean on both.
```

## Phone Screen Mockup

**Use it for:** Text conversations, notifications, a post going viral, an app demo, vertical short-form hooks.

**Needs from the user:** The messages or notifications in order, or a screen recording to play on the screen.

**Tools:** Blender with Cycles. Higgsfield is optional for the reference frame.

**Length:** 5 seconds (150 frames). Works in vertical (2160x3840) as well as horizontal.

**Pitfalls planned for:**

- Copying a real app's interface or a real phone's design. Use an original, generic interface and device.
- The screen is washed out by reflections, or so bright it blows out.
- Text too small once the phone is tilted.
- Every message appears at once.
- A supplied screen recording plays at the wrong speed, starts on the wrong frame, or is stretched.
- Fine screen detail shimmers in motion.

**The prompt** (new, not yet render-tested):

```text
Make a 5-second shot of a phone floating upright in a dark room while a text conversation appears on its screen, one message at a time. The phone is an original, generic design with no logos, and the messaging screen is an original, simple interface, not a copy of any real app.

The phone: thin dark metal frame, glass front with a faint fingerprint smudge and a soft reflection of a window, tilted a few degrees back and turned slightly so it has depth. The screen is the brightest thing in the frame and lights the air around it.

On screen: a plain dark chat view with a contact name at the top, "Sam", and messages in rounded bubbles, grey on the left for Sam and blue on the right for the reply. The messages, in order: "you up?" (left), "barely. why" (right), "check the news" (left), "which news" (right), "all of it." (left). Text is large enough to read easily.

Background: a dark bedroom, far out of focus, with one warm lamp and a cool glow from a window, and a little dust in the air.

Animation:
• The screen wakes from black in the first few frames.
• Each message pops in from the bottom with a small bounce, pushing the earlier ones up, about 0.7 seconds apart. Before each of Sam's messages, a typing indicator of three dots shows for a moment.
• The phone drifts and sways very slightly, as if held by an unseen hand.
• The camera pushes in slowly; by the last message the screen fills most of the frame.
• On the final message the screen light flickers once.

Lighting: the screen as the key light, a cool rim along one edge of the phone, the warm lamp as a soft background glow. Keep reflections on the glass faint so the text is never hidden. Finish with a cool grade, soft bloom on the screen and a vignette.

If I give you a screen recording instead, play it on the screen at its real speed, uncropped and unstretched.
```
