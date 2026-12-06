# CINEMATIC.md: story, look and asset pipeline for First Step
(Replaces the earlier CINEMATIC.md, the stones-and-water concept and the origami direction.)

Read PRODUCT.md first. PRODUCT.md decides behaviour and accessibility; this file
decides story, look, motion and assets. If they conflict, PRODUCT.md wins.
Delete every origami, paper, stones and water asset, motif and reference from the codebase.

## Emotional core
Most learning tools rush people, test them and overwhelm their senses.
First Step is the opposite: a quiet home that waits for you.
The feeling to deliver: "You are not behind. You are arriving."
Empathy comes from patience, predictability and control, not from sentimental copy.

## The story: "The House"
The house starts dark. The learner's progress is light spreading through it.
Each beat of the story IS a product step. The story never blocks function.

1. The door. Dawn, a quiet street, a closed front door. Title "First step."
   One line of copy, one button: "Come in."
2. The hallway. One lamp is on. "Getting to know you." (the baseline)
   Copy tone: "There is nothing to pass here. This just helps us start in the right place."
3. The rooms. Doors along the hallway. Recommended rooms are softly lit from within;
   others are dim but never greyed-out or locked-looking.
4. Inside a room. Each room is a subject, with its own light and its own sound.
5. The house from outside, at night. Your path: windows lit for what is learned,
   the next room glowing gently. Progress readable at a glance.

Rooms and subjects (confirm the subject list with the owner):
- Kitchen: everyday routines and planning (sound: kettle, a clock tick)
- Study: focus and executive skills (sound: pen, quiet room tone)
- Reading nook: reading and language (sound: pages)
- Workshop table: numbers and money (sound: coins, measuring tape)
- Living room: communication and social skills (sound: soft conversation murmur)
- Window seat: emotions and regulation (sound: rain on glass)
- Desk with devices: digital skills (sound: keyboard, gentle UI tones)
Every room has a distinct sound signature, so blind learners navigate by sound as
equals. Sound is optional, off by default, and never the only signal.

## Story rules (empathy and respect)
- Co-design: include neurodivergent and blind people in the design and review of
  the story, copy and sound from the start. Treat their feedback as a release gate.
- No pity, no "overcoming", no inspiration tropes, no "special needs" language.
  Ask the community for preferred terms (identity-first or person-first) and use them.
- No generated faces or people. Hands, objects, rooms and light only. This avoids
  uncanny results and stereotyped representation of disability.
- Story is skippable at any time and a returning learner goes straight to Today.
- Copy: plain, short, concrete. Run humanizer on anything written by the model.
  No melodrama, no motivational-poster lines.
- Narration is optional: user-chosen voice and speed; always has a text equivalent.

## Two layers (non-negotiable architecture)
1. CONTENT LAYER: semantic HTML, always present, single source of truth. Works with
   screen reader, keyboard, voice and with all media switched off.
2. EXPERIENCE LAYER: the photoreal media and 3D depth effects (aria-hidden).
   Atmosphere and orientation only. It never carries information absent from the content layer.
If media fails to load, the poster stills still make the page look designed.

## Modes (user-controlled, saved)
- Cinematic: scroll-driven story, short looping room clips, depth parallax.
- Calm: poster stills only, no scroll-driven motion, no smooth-scroll hijack. Same content.
- Step mode: Next / Back buttons replace scrolling; same transitions.
- Default to Calm if prefers-reduced-motion is set or the device is weak. Otherwise offer
  a live preview in setup. Switch available on every story screen and in Settings.

## Where the story appears
USE: Welcome, the hallway and rooms (as navigation), Your path (the house at night),
gentle milestone moments. DO NOT USE during the baseline or lessons: those are
calm, one-thing-per-screen, with a still softly blurred room as backdrop.

## Photoreal asset pipeline (generated)
Goal: believable, consistent photography-like scenes, assembled into the story.
1. Art bible first: one fixed house, lens (35mm look), time of day, palette,
   materials, light direction. Write it down and feed it into every prompt.
2. Keyframes: generate key stills per scene with an image model, using reference
   images to keep the house consistent across rooms. Curate by hand; reject drifting results.
3. Motion: animate stills with an image-to-video model using a start frame and an end
   frame so camera moves between scenes are continuous. Clips are short (about 8 s).
   Simple camera moves only (slow push-in, slight dolly, light drift). No people,
   no complex physics.
4. Download every generated clip immediately; hosted copies expire quickly.
   Generated video may carry a provider watermark; check the provider's terms for
   commercial use and disclosure before shipping.
5. Delivery on the web:
   - Per scene: a WebP poster plus a short muted looping clip (H.264 and AV1/WebM),
     720p on mobile, aim for under 1.5 MB per clip, lazy-loaded.
   - Depth effect: use depth maps from stills for gentle parallax in WebGL
     (three.js) as the scroll-linked layer, not scroll-scrubbed raw video
     (too heavy and fragile).
   - Preload the next scene only. Total initial payload small; stream the rest.
6. Safety review of every clip: no flashing or flicker (check frame by frame with a
   photosensitivity tool), no sudden brightness jumps, no morphing artefacts.
7. Alt text for every still, transcripts for any narration, captions if there is speech.

## Tech stack and workflow
- React + three.js via @react-three/fiber and drei for depth-parallax layers.
  Use drei ScrollControls / useScroll for simple scenes. For multiple scenes,
  one GSAP ScrollTrigger writes progress to a ref read in useFrame each frame.
- Lenis smooth scroll only in Cinematic mode.
- React Bits (via its shadcn or jsrepo CLI) for calm text reveals and subtle
  backgrounds only. No glitch, scramble, splash-cursor or flashing effects.
- Postprocessing (subtle bloom, vignette, grain) in Cinematic only.

## Motion and sensory rules
- No flashing or strobing. No sudden camera moves. Ease-in-out, limited speed.
- One thing moves at a time. Text never moves while being read.
- No scroll-jacking. Text sits on a calm area with contrast of at least 4.5:1.
- Sound off by default, independent volume per layer, never the only signal.
- prefers-reduced-motion forces Calm unless the user explicitly chooses otherwise.

## Performance budget
- Smooth on a mid-range phone, or auto-downgrade (lower resolution, drop effects,
  fall back to Calm). Measure real frame rates; do not assume.
- Cap devicePixelRatio at 1.5. Lazy-load media after content is interactive.

## Build phases (stop and wait after each)
1. Plan: art bible, shot list (one shot per scene), asset budget, fallback strategy.
2. Content layer and mode system with placeholder stills. No generation yet.
3. Generate and curate keyframes for door, hallway and ONE room. Owner approves the look.
4. Generate clips for those scenes, encode, integrate. Measure performance.
5. Story scroll, Step mode, Your path (house at night) synced with the semantic list.
6. Remaining rooms, sound design, polish, hardening.

## Review gate (after phases 3, 4 and 5)
Screenshots at 1280 and 375 px in Cinematic and Calm; frame rates; screen-reader pass
with media ignored; keyboard-only pass; reduced-motion pass; flicker check on clips.
List failures against PRODUCT.md and this file, fix, then continue.
