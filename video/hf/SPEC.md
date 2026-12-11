GOAL:    the class understands what First Step does, how one action flows through it, and what each
         of the seven algorithms decides, using one breakfast task throughout. Played mid-presentation.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps
TIME:    narration 277.6 s (measured, Microsoft Zira, rate 1) + 3 s end hold = about 280.6 s
LOOK:    the app's own light tokens (DESIGN.md): ground #fbf8f3, card #ffffff, ink #2a2140,
         muted #4a4060, accent #5b3fa8 (one focus per shot), lit #ffc56b (success moments only),
         pastels lavender #c9b6f2, peach #f8d9be, mint #cdebc8, sky #cfe3f5 as card fills.
         Atkinson Hyperlegible Next (the app's face), display 700 at 96-140 px, -1% tracking;
         body 400 at 36-44 px; code in Consolas 26-28 px on #1b1530.
         Cards: radius 28 px, shadow 0 8 24 rgba(42,33,64,.10). No grain, no vignette.
OBJECTS: the to-do card (white card, checkbox, task text); the clock (big digits); Wren (the app's
         own SVG, captured from /characters); the real app screen (Playwright recording);
         graph nodes as white cards with ink outline 3 px; the dot that is "the tap" (accent, 28 px).
MOTION:  enter expo.out 0.5-0.7 s; move power2.inOut 0.6 s; exit power3.in 0.3 s;
         words blur 8 px -> 0 in 0.15 s, 0.07 s apart; springs back.out(1.4) on Wren only.
         Each element appears when the voice names it.
SHOTS:   see compositions/: hook (clock 7:30 -> 7:45 -> 8:10, flip line, title, task splits into
         steps, four ways in); arch (one diagram that grows as the tap travels screen -> engine ->
         core -> storage, lesson route branch); demo (real recording + "what the engine did" panel);
         alg-* (one shot per algorithm, all on breakfast data from src/core); decisions (three
         decisions, limits, next, end line).
BANNED:  dark void; glow; purple gradients; glass cards; three cards in a row; bullet slides;
         titles that drift after landing; every element fading and sliding up; docked logo.
QA:      0 s (not empty), each cue's reveal, demo panel matches the log, captions inside 80% safe box.
