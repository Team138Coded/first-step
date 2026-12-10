# Art bible: The House

> **Retired 2026-12-10.** The photographs this file describes were removed from the app
> (owner approved). Every scene is now the SVG dusk scene in `src/components/dusk-scene.tsx`;
> DESIGN.md sections 3 and 10 are the rules. This file is kept as history only.

Every scene in First Step is the same house, photographed the same way. This file is
pasted into every image prompt, and every candidate is checked against it. Nothing
generated ships until the owner approves the look (CINEMATIC.md, phase 3 review gate).

## The house
- A modest two-storey brick house on a quiet residential street. Soft, weathered red-brown brick.
- Front door: painted wood in a muted sage green, a plain brass handle, one stone step, a small potted plant beside it.
- Inside: wide oak floorboards, limewashed warm off-white walls, simple painted skirting, off-white panelled doors.
- Hallway: a narrow console table with one brass lamp, a muted ochre runner rug, a few empty coat hooks.
- Kitchen (Everyday routines): a worn oak table, a stovetop kettle, a plain wall clock with tick marks (no numbers), a ceramic mug, a linen tea towel, a window on the left.
- Lived-in and tidy, never staged or luxurious. Nothing that suggests wealth, a clinic, a school or a care home.

## Camera
- 35mm lens look, eye height (about 1.5 m), level horizon, no tilt.
- Gentle depth of field (around f/4). Fine natural film grain. Photographic realism, not CGI, not illustration.
- Compose with the subject near the centre, so a phone crop (9:16) from the middle still works.
- Keep a calm, low-detail area in the lower half, where a text card will sit.

## Light
- One light direction for the whole house: from camera left.
- Outside: early dawn, soft and even, pale blue-grey sky warming to apricot at the horizon.
- Inside: daylight from the left plus warm lamp light (about 2700K). Lamps glow softly, never bright or flaring.
- Low contrast, soft shadows, no harsh highlights, no lens flare, no HDR look.

## Palette
| Role | Colour | Hex |
|---|---|---|
| Walls, light surfaces | warm off-white | #EFE8DC |
| Wood | honey oak | #B08A5B |
| Shadows, ironwork | soft charcoal | #3A3632 |
| Front door, accents | muted sage | #5F6B5C |
| Dawn sky | pale blue-grey | #C9D3DA |
| Dawn horizon, lamp glow | apricot | #E8B98A |
| Rug | muted ochre | #B8894A |

These are also the colours for the CSS gradient fallback when a picture fails.

## Never
- People, faces, hands, bodies, silhouettes or reflections of people. No pets.
- Readable text: signs, house numbers, book titles, screens, labels, logos.
- Red as a feature colour, strong saturated colour, or neon.
- Flashing, flickering or very bright light sources. Lit candles or open flame.
- Clutter, mess, damage, anything unsettling, dark corners that read as threatening.
- Clichés of disability or "inspiration" imagery.

## Shot prompts (phase 3 scenes)

Each prompt below is the shot line plus the shared style line.

**Shared style line:** Photorealistic photograph, 35mm lens at eye height, level horizon, soft natural light from the left, low contrast, soft shadows, fine film grain, muted calm palette of warm off-white, honey oak, sage green, soft charcoal and apricot. No people, no hands, no animals, no readable text, no logos, no red. Calm, quiet, empty, unhurried. Calm low-detail area in the lower half of the frame.

- **S1 The door:** A modest two-storey red-brown brick house on a quiet residential street at early dawn. The front door is painted muted sage green, with a plain brass handle, one stone step and a small potted plant beside it. The door is closed and centred in the frame. Pale blue-grey sky warming to apricot at the horizon. The street is empty and still.
- **S2 The hallway:** Inside the same house, a narrow hallway at dawn seen from the front door. Wide oak floorboards, limewashed warm off-white walls, a muted ochre runner rug leading forward. One small brass lamp on a narrow console table is switched on, giving a soft warm glow; the rest is dim. A few empty coat hooks. Off-white panelled doors along the walls, closed.
- **S4 The kitchen:** Inside the same house, a small kitchen in early morning light from a window on the left. A worn honey-oak table in the foreground, a stovetop kettle, a plain wall clock with tick marks and no numbers, a ceramic mug and a folded linen tea towel. Limewashed warm off-white walls, oak floor. Tidy and lived-in.

## Checking a candidate
Reject a candidate if any of these is true:
- It breaks a "Never" rule, even in a corner or reflection.
- The light comes from the wrong side, or the materials or palette drift from this file.
- It doesn't look like the same house as the approved scenes.
- There is no calm area for text, or the subject won't survive a centre crop.
- It looks like CGI, a render, or an advert.

## Delivery (once approved)
Per scene: a WebP poster (960w ≤ 120 KB, 1920w ≤ 300 KB), a 64px blurred backdrop, and a description written for the "Describe this scene" control. Clips come in the next phase. Generated images are made with Canva's image generator; check Canva's terms for commercial use and any disclosure before shipping.

## Candidates for approval (phase 3, made with Canva)

Checked against this file at preview size (198px wide), so small details such as
clock numerals or faint text need a look at full size in Canva before approval.

| Scene | Canva media | Verdict |
|---|---|---|
| S1 door, A | MAHc9-Hnhs8 | Keep. Whole house and street at dawn, sage door centred, apricot sky. |
| S1 door, B | MAHc91qR7No | Keep. Flat, symmetrical front, less sky. Calmer, less sense of place. |
| S2 hallway, A | MAHc98gFRSQ | Rejected. Long hotel or care-home corridor, lamp on the right, a wall plaque that may carry text. |
| S2 hallway, B | MAHc90eM4PE | Keep. Short domestic hallway, stairs right, lamp on the left, ochre runner. |
| S4 kitchen, A | MAHc9wuWVtQ | Keep. Oak table in front, sage cabinets, window left, wall clock. |
| S4 kitchen, B | MAHc92C_acs | Keep. Wider, open shelf with jars (check for label text), plant on the sill. |

Consistency: the sage door outside matches the sage cabinets inside; oak floors and
limewashed walls match across the hallway and kitchen. Light comes from the left in
every kept candidate.

**Approved by the owner:** door A (MAHc9-Hnhs8), hallway B (MAHc90eM4PE), kitchen A
(MAHc9wuWVtQ). Originals are 2720 × 1536 JPEG in the owner's Canva uploads.

**Delivered:** each original was placed full-bleed on a 1920 × 1080 Canva page and
exported as PNG (Canva would not export these pages at a custom size), then encoded to
`public/scenes/{door,hallway,kitchen}-{1920,960,64}.webp`. The PNGs sit in
`docs/look/originals/`, which git ignores. Checked at full size: the kitchen clock has
tick marks and no numerals. A blank plate by the door's left window, faint pale marks
above that window's arch, and a smudge under the clock's hands are a few pixels wide and
carry nothing readable.
