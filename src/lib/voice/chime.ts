/*
 * The optional "step done" chime: two soft rising sine notes (G4 then C5), about half
 * a second in all, made with Web Audio so there is no sound file to load. The only other
 * sound is Wren's chirp when she is tapped. No buzzers, no failure sounds.
 */

let context: AudioContext | undefined;

/** Peak loudness for each volume word. Medium is the original chime. */
const PEAK = { quiet: 0.06, medium: 0.12, louder: 0.22 } as const;

export function chime(volume: keyof typeof PEAK = "medium"): void {
  try {
    context ??= new AudioContext();
    void context.resume();
  } catch {
    return; // no Web Audio: the chime is optional, so stay silent
  }
  const now = context.currentTime;
  note(context, 392, now, 0.22, PEAK[volume]);
  note(context, 523.25, now + 0.16, 0.36, PEAK[volume]);
}

/** Wren's chirp when tapped (DESIGN.md 7.6): two quick, quiet high notes. Same switch as the chime. */
export function chirp(volume: keyof typeof PEAK = "medium"): void {
  try {
    context ??= new AudioContext();
    void context.resume();
  } catch {
    return;
  }
  const now = context.currentTime;
  note(context, 1318.5, now, 0.09, PEAK[volume] * 0.6);
  note(context, 1568, now + 0.08, 0.12, PEAK[volume] * 0.6);
}

/** A short buzz on devices that can (many phones; not iPhone Safari). Silent elsewhere. */
export function buzz(): void {
  try {
    navigator.vibrate?.(20);
  } catch {
    // no vibration: haptics are optional
  }
}

function note(ctx: AudioContext, frequency: number, start: number, length: number, peak: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = frequency;
  // A gentle 15ms swell, then a long fade: soft enough not to startle.
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.02);
}
