# UI widget motion graphics

Three-second interface cards that pop in, play one idea and shrink away, plus the batch render step for a set.

Each recipe has: what it is for, what the user must supply, the tools, the length, what went wrong before it worked, and the prompt that worked, copied word for word.

How to use a recipe: keep its structure and its fixes, and swap in the new user's subject, text and assets. File names such as `Shark.blend` or `Survival_Character.blend` are the author's own files; the person using this skill will not have them, so ask for their own model or follow the asset rule in SKILL.md. Story details (case numbers, names, captions) are examples, not content to reuse.

## Contents

- Fingerprint scan widget
- Map scan widget
- Six-digit code widget
- Rendering a set of clips

## Fingerprint scan widget

**Use it for:** A 3-second UI card for identity, security, login, verification or 'access granted' moments.

**Needs from the user:** A reference image of the widget to match, and the text for the tags.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference image if the user has none.

**Length:** 3 seconds (90 frames).

**What went wrong before it worked:**

- Render one 4K frame first, compare it with the reference, fix anything that does not match, and show the user before the full clip.
- Save the project and renders in Downloads and say where they are.

**The prompt that worked** (source heading: "Fingerprint scan widget"):

```text
Using my Blender, build a 3-second motion graphic at 3840x2160, 30 fps (90 frames), rendered in Cycles. I've attached a reference image; match its look closely.

Design: a dark navy background with soft blue glows, faint binary code top right and bracket glyphs bottom left, and a few out-of-focus blue light dots. In the centre, a dark glossy rounded-square device card with a recessed screen. The screen glows deep blue, brightest in the middle, with a faint grid. On it, a fingerprint made of glowing blue ridges with small gaps, a bright horizontal scan line with tick marks at each end, and three small white ring markers on the ridges. Three floating dark-glass tags with thin light borders overlap the card edges: "Identity Check / Ridge match 99.8%", "Encrypted Session / AES-256 active", "Access Granted / Level 4 clearance", each with a small arrow. A thin line connects the first tag to a marker. Under the screen: "Scanning..." and "Verifying your identity". Ridges above the scan line are bright, ridges below are dimmer.

Animation: the card pops in with a slight overshoot and tilt (first half second), the screen powers on, the ridges grow outward from the centre, the scan line slides out from under the top bezel and sweeps down then back to the middle, the markers pop as the line passes, the tags pop in one after another ending with "Access Granted", and the whole card shrinks away in the last quarter second.

Make it high quality 3D with soft bloom and premium lighting. Save the project and renders in my Downloads folder. Render one 4K frame first, compare it with my reference, fix anything that doesn't match, then show me before rendering the full clip.
```

## Map scan widget

**Use it for:** A 3-second UI card for global reach, locations, network scans, 'verified from anywhere'.

**Needs from the user:** A reference image, the pin locations, and the title and subtitle.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference image if the user has none.

**Length:** 3 seconds (90 frames).

**What went wrong before it worked:**

- Keep it in the same style as the other widgets so a set looks like one family.
- Render one 4K frame first, compare it with the reference, fix, then show.

**The prompt that worked** (source heading: "Map scan widget"):

```text
Using my Blender, build a 3-second motion graphic at 3840x2160, 30 fps (90 frames), rendered in Cycles, in the same style as the fingerprint widget. I've attached a reference image; match it closely.

Design: a near-black background with a faint teal tint and a few soft teal light dots. A dark charcoal rounded card with a fine diagonal texture, a thin light border and a soft sheen in the top right. In the upper part, a dot-matrix world map made of small grey dots. A translucent teal rectangle covers the scanned part of the map, ending in a solid white horizontal bar; dots inside the rectangle are bright cyan, dots outside stay grey. Three glowing location pins: north-east Canada, central China, and Peru (the Peru pin sits below the bar and glows greener). Bottom left: the title "Global Network Scan" in a clean medium-weight sans serif, and under it in grey "Sign-in location verified against trusted regions in real time".

Animation: the card pops in with overshoot, the map dots ripple in from the centre, the title and subtitle fade and slide up, the white bar appears at the top of the map and sweeps down to about 60% of the map height turning dots cyan as it passes, the pins pop in as the bar reaches them, then the card shrinks away in the last quarter second.

Save the project and renders in my Downloads folder. Render one 4K frame, compare it with my reference, fix anything that doesn't match, then show me before rendering the full clip.
```

## Six-digit code widget

**Use it for:** A 3-second UI card for verification codes, two-factor login, passwords and locks.

**Needs from the user:** A reference image, the digits, and the text lines.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference image if the user has none.

**Length:** 3 seconds (90 frames).

**What went wrong before it worked:**

- Do not copy a logo that appears in the reference. Use an original emblem.
- Pick the moment the test frame must match (here, the frame showing '6 3 1') and render that exact moment for the comparison.

**The prompt that worked** (source heading: "Six-digit code widget"):

```text
Using my Blender, build a 3-second motion graphic at 3840x2160, 30 fps (90 frames), rendered in Cycles, in the same style as the other two widgets. I've attached a reference image; match it closely.

Design: a dark navy background with soft blue glows left and right. A dark navy rounded card with fine horizontal lines and blue glow at its right edge and bottom. At the top, a real 3D padlock: glossy black shackle with long light reflections, matte black textured body with an embossed keyhole emblem (do not copy the logo in my reference), the bottom of the body fading into the card. Below it, the bold white title "6 digit code", then in grey "Please enter the 6 digit verification code sent to +1 (555) 123-4567". Then six rounded-square dark glass input boxes in a row; the active box has a white border and a blue text cursor. Below: "Having trouble? Resend code in 30 sec".

Animation: the card pops in, the padlock spins in and the shackle snaps shut, the title and text fade up, the boxes pop in one by one, then the digits 6, 3, 1, 4, 8, 2 type in one at a time with the white active border sliding from box to box. The frame at "6 3 1" should match my reference. The lock gives a small pulse when the code is complete, then the card shrinks away.

Save the project and renders in my Downloads folder. Render one 4K frame at the "6 3 1" moment, compare it with my reference, fix anything that doesn't match, then show me before rendering the full clip.
```

## Rendering a set of clips

**Use it for:** Rendering several finished clips in one go and joining them.

**Needs from the user:** The finished Blender projects.

**Tools:** Blender with Cycles (needed to build and render). A video encoder such as ffmpeg for the MP4s and the joined file.

**Length:** Not a shot. Applies to any batch.

**What went wrong before it worked:**

- Run the render in the background so Blender stays usable.
- Keep the computer awake for the whole render.
- Check the first few finished frames before letting it run on.
- Say exactly where every file is at the end.

**The prompt that worked** (source heading: "Rendering the three widgets"):

```text
Render all three widget clips at 3840x2160, 30 fps. Run the render in the background so Blender stays usable, keep my Mac awake while it runs, and check the first few finished frames before letting it continue. When done, put an MP4 of each clip and one joined MP4 of all three in my Downloads folder, and tell me exactly where every file is.
```
