# Astronaut and puppet shots

A drifting figure with a game menu, a collectible card reveal, and a hand controlling a mannequin.

Each recipe has: what it is for, what the user must supply, the tools, the length, what went wrong before it worked, and the prompt that worked, copied word for word.

How to use a recipe: keep its structure and its fixes, and swap in the new user's subject, text and assets. File names such as `Shark.blend` or `Survival_Character.blend` are the author's own files; the person using this skill will not have them, so ask for their own model or follow the asset rule in SKILL.md. Story details (case numbers, names, captions) are examples, not content to reuse.

## Contents

- Astronaut, Game Over: figure adrift with a menu
- Astronaut Card: collectible card reveal
- Puppet Master: hand, strings and a callout card

## Astronaut, Game Over: figure adrift with a menu

**Use it for:** A lone figure sinking under a glowing retro game menu. Good for failure, endings, 'try again', burnout, choices.

**Needs from the user:** A model of the figure (the prompt uses the author's astronaut_3d_model.blend, which has no skeleton) and the menu text.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: it makes the reference frame the user approves before the build.

**Length:** 5 seconds (150 frames).

**What went wrong before it worked:**

- In the final render the mist hid the planet's horizon. Keep the mist light enough that the curve stays visible.
- The planet looked cut off like a 3D object. Wrap its edge in soft mist that is densest at the surface.
- The model has no skeleton, so move it as one piece; do not try to pose limbs.
- Lighting should be balanced, not harsh, with a little fill so the underside does not go black.

**The prompt that worked** (source heading: "Astronaut, Game Over"):

```text
File: Astronaut Game Over 4K.mp4. Length: 5 seconds.
Prompt
Make a 5-second shot of an astronaut adrift, seen from behind, as if sinking underwater, with a glowing retro game menu hanging above him. Use my astronaut_3d_model.blend, tinted so the suit is orange. The model has no skeleton, so tilt and rotate him as one piece.
Composition: astronaut in the lower centre, about half the frame height; pixel-font text in the upper centre, set back in the haze: "GAME OVER" large, then "CONTINUE?", then "YES" and "NO" with a ">" cursor. Cyan-white, glowing.
Lighting: world-class and balanced, not harsh. A wide, soft glow falls from above through dark teal haze and fades out gradually, catching his helmet and shoulders; a little cool fill keeps his underside from going black. The sides of the frame are very dark for high contrast. Fine dust drifts in the light.
Beneath him, a small rocky planet: clearly curved, with raised ridges and craters lit from behind so the relief reads. Do not let it look cut off like a 3D object: wrap its edge in a soft glowing mist that is densest at the surface and fades with height. Keep the mist light enough that the curved horizon stays visible; in my final render the mist hid the horizon.
Animation:
• He rotates slowly and sinks a little over the whole shot.
• "GAME OVER" flickers on at about 0.6 s, "CONTINUE?" at about 1.9 s, "YES" and "NO" at about 2.7 s, then the cursor at about 2.9 s.
• The cursor moves Yes, No, Yes, No every half second, and the selected option is brighter.
• The dust floats upward in two layers at different speeds, and the light shimmers gently.
• The camera drifts in very slightly.
Finish with a teal grade, strong soft bloom on the text and a deep vignette.
```

## Astronaut Card: collectible card reveal

**Use it for:** A collectible card that rises, spins and settles among ribbons and crystals. Good for reveals, rankings, 'unlocked', character or product cards.

**Needs from the user:** The artwork for the card face (the prompt uses a still from the Game Over shot) and the name plate text.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: reference frame, and it can make the card artwork.

**Length:** 5 seconds (150 frames).

**What went wrong before it worked:**

- The back of the card was a plain dark slab. It shows during the spin, so design it properly.
- The bright light burst above and behind the card was missing from the render. Check it is there in the test frame.
- Ribbons must never cross the artwork.
- Treat rise, spin, settle and hover as one cohesive movement.

**The prompt that worked** (source heading: "Astronaut Card"):

```text
File: Astronaut Card 4K.mp4. Length: 5 seconds.
Prompt
Make a 5-second shot of a sci-fi collectible card floating in dark violet-blue space, surrounded by swirling glass ribbons and crystal shards. The card's artwork is a still from my astronaut "Game Over" shot, cropped tall.
The card: a blue-steel metal frame with corner brackets, the astronaut art in the upper part, a dark name plate below reading "ADRIFT", "GAME OVER / CONTINUE?" and "NO.000152", three small white lights at the top, thin glowing cyan rails along the edges, and a thin cyan light frame hovering just in front of it. Give the back of the card a proper design too; mine was a plain dark slab.
Around it:
• Four or five long glossy ribbons in violet and blue, of different widths, swirling around and behind the card, with one sweeping in front below the card. They must never cross the artwork.
• About 70 small violet crystal shards drifting in the air, and a cluster of larger crystals rising from the bottom of frame.
• A dark backdrop with a few small red marker crosses and a thin haze.
Lighting: a cool key from the front, violet and blue rim lights from the sides, a low violet fill, and a bright light burst above and behind the card with rays in the haze. My render was missing that burst.
Animation, as one cohesive movement:
• The card starts lying flat, low among the crystals. It rises while spinning about one and a half turns, settles facing the camera at around 2.8 s, then hovers with a slow bob and sway.
• As the face is revealed, the cyan rails flicker on and the light above surges, then eases back.
• The ribbons orbit the card at different speeds and in different directions; every shard drifts and tumbles slowly.
• The camera pushes in slowly.
Finish with a violet-blue grade, strong bloom with a slight horizontal streak, and a vignette.
```

## Puppet Master: hand, strings and a callout card

**Use it for:** A hand controlling a mannequin on strings, with an ID card that pops in and follows it. Good for control, manipulation, debt, influence, 'who is really in charge'.

**Needs from the user:** A reference image for the hand pose, a detailed arm or hand model, a background room scene, and the card text (the prompt uses the author's 'Fps Arms Pack' and 'Wooden_Scne'). An ID card style reference is optional.

**Tools:** Blender with Cycles (needed to build and render). Higgsfield is optional: reference frame, and the portrait photo on the card.

**Length:** 4 seconds (120 frames).

**What went wrong before it worked:**

- Do not model the hand. Use a detailed supplied arm with its skin textures.
- Renders were going to Documents. Save to Downloads and say where every file is.
- If the room scene has missing textures, replace them with dark wood finishes instead of leaving them broken.
- The threads must stay attached to the fingers and the mannequin all the way through.
- Only the room is blurred. Hand, mannequin and card all stay sharp.
- The ID card borrows a style only. No real name, logo or details from the reference.

**The prompt that worked** (source heading: "Puppet master shot"):

```text
Using my Blender, build a 4-second cinematic shot at 3840x2160, 30 fps (120 frames), rendered in Cycles. I've attached a reference illustration of a hand controlling a wooden mannequin with strings. Match the hand position in it: back of the hand to camera, fingers spread and hanging down, thumb out to the side.

Assets in my Downloads folder: "Fps Arms Pack [Updated] Blend" (use the bare right arm, high-detail version, with its skin and normal textures) and "Wooden_Scne" (a wooden study to use as the background). Do not model the hand yourself.

Scene: the hand reaches down from the top of frame. A dark red thread is tied in a loop with a small knot around each fingertip. Below hangs a wooden artist's mannequin with wood grain, ball joints, steel pins and small brass screw eyes. Threads run from thumb and pinky to its wrists, index and ring fingers to its shoulders, middle finger to the top of its head. Add fine hair to the back of the hand and forearm and visible skin texture so nothing looks like fake 3D. Put the study behind them, out of focus: desk, chair, carpet, bookshelves, a warm lamp. If any room textures are missing, replace them with dark wood finishes.

Lighting: very dark and cinematic. Cool blue light from the window side with light haze in the air, a warm lamp glow in the background, a warm side light on the mannequin so half of it falls into shadow, and a teal light on the top of the hand.

Animation: the mannequin starts slumped with its head bowed. The fingers lift one after another and its head and arms rise as if it is being brought to life, then it sways gently. The threads stay attached the whole time. The camera starts wide and low, showing the whole mannequin and the room, and pushes slowly forward, holding focus on the mannequin.

ID card: after one second, a small target ring appears on the mannequin's chest, a thin white line draws out from it, and a laminated vintage ID card pops in beside him and follows him as he moves. Style it like the ID card reference I attached (mint green security paper, clear plastic sleeve, typed fields, ink stamp) but do not copy any real name, logo or details from it. The photo is an eerie flash portrait of the mannequin itself with its strings attached. The card says "DEBT" in large letters at the top and "-$24,000" typed in red underneath, with small supporting fields: holder "MANNEQUIN, A.", status "OWNED", an account number, a signature scribble and a red "PAST DUE" stamp.

Quality: everything sharp and detailed, with the hand, mannequin and card all in focus and only the room blurred.

Output: save renders to my Downloads folder, not Documents, and tell me exactly where every file is. First render one 4K frame of the pushed-in view with the card and one of the wide opening, check them yourself, and show me. Then render the full animation in the background with settings chosen so it finishes in under three hours, keep my Mac awake while it runs, and deliver a 4K 30 fps MP4 plus the individual frames.
```
