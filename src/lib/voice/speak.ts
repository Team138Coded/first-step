/*
 * Speaking, with our own queue on top of speechSynthesis so that cancelling is clean:
 * every pending line resolves, nothing half-spoken resumes later, and listeners know
 * when speech starts (so the microphone can stop and never hear the app itself).
 */

export const DEFAULT_RATE = 0.9;
export const MIN_RATE = 0.6;
export const MAX_RATE = 1.4;

type Item = { text: string; rate: number; done: () => void };

/** The person's chosen voice (a voiceURI, "" for the device default) and pitch, used for every line. */
const chosen = { voice: "", pitch: 1 };

export function configureSpeech({ voice, pitch }: { voice: string; pitch: number }): void {
  chosen.voice = voice;
  chosen.pitch = Number.isFinite(pitch) ? Math.min(MAX_RATE, Math.max(MIN_RATE, pitch)) : 1;
}

/** The voices this device offers. Often empty until the browser fires "voiceschanged". */
export function listVoices(): SpeechSynthesisVoice[] {
  return canSpeak() ? (window.speechSynthesis.getVoices?.() ?? []) : [];
}

const queue: Item[] = [];
const idleWaiters: (() => void)[] = [];
const startListeners = new Set<() => void>();
let speaking = false;
let active: { stop: () => void } | undefined;
let pendingStart: ReturnType<typeof setTimeout> | undefined;
let lastLine = { text: "", at: 0 };
/** When the engine was last cancelled mid-line. Chrome drops a line queued right after that. */
let cutAt = -Infinity;
const CUT_GAP_MS = 250;

/** The line the app finished saying in the last few seconds, or "". The microphone can hear its echo. */
export function recentlySaid(withinMs = 4000): string {
  return Date.now() - lastLine.at < withinMs ? lastLine.text : "";
}

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function clampRate(rate: number): number {
  return Number.isFinite(rate) ? Math.min(MAX_RATE, Math.max(MIN_RATE, rate)) : DEFAULT_RATE;
}

/**
 * Say a line. By default it replaces anything being said; with `interrupt: false`
 * it waits its turn. Resolves when it has been said or cancelled.
 */
export function speak(text: string, { rate = DEFAULT_RATE, interrupt = true } = {}): Promise<void> {
  if (!canSpeak() || !text.trim()) return Promise.resolve();
  if (interrupt) cancelSpeech();
  // A cut just now, here or by the screen we came from, needs a beat before the next line.
  const justCut = Date.now() - cutAt < CUT_GAP_MS;
  return new Promise((done) => {
    queue.push({ text, rate: clampRate(rate), done });
    if (speaking) return;
    speaking = true;
    startListeners.forEach((notify) => notify());
    // Chrome can drop an utterance queued in the same tick as cancel(); give it a beat.
    if (justCut) pendingStart = setTimeout(next, 50);
    else next();
  });
}

/** Stop talking now and drop everything queued. */
export function cancelSpeech(): void {
  const engine = canSpeak() ? window.speechSynthesis : undefined;
  if (speaking || engine?.speaking || engine?.pending) cutAt = Date.now();
  clearTimeout(pendingStart);
  queue.splice(0).forEach((item) => item.done());
  active?.stop();
  if (canSpeak()) window.speechSynthesis.cancel();
  setIdle();
}

/** Resolves once nothing is being said. */
export function speechIdle(): Promise<void> {
  return speaking ? new Promise((resolve) => idleWaiters.push(resolve)) : Promise.resolve();
}

/** Called whenever the app starts speaking. Returns an unsubscribe. */
export function onSpeechStart(notify: () => void): () => void {
  startListeners.add(notify);
  return () => startListeners.delete(notify);
}

function next() {
  const item = queue.shift();
  if (!item) return setIdle();

  const utterance = new SpeechSynthesisUtterance(item.text);
  utterance.rate = item.rate;
  utterance.pitch = chosen.pitch;
  const voice = chosen.voice ? listVoices().find((v) => v.voiceURI === chosen.voice) : undefined;
  // A chosen voice that this device no longer has falls back to the default, quietly.
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? "en";

  let settled = false;
  const settle = (advance: boolean) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    active = undefined;
    lastLine = { text: item.text, at: Date.now() };
    item.done();
    if (advance) next();
  };
  // Some browsers never fire `end` (no voices installed, a stuck engine). Never wait forever.
  const timer = setTimeout(() => settle(true), 2000 + (item.text.length * 90) / item.rate);
  utterance.onend = () => settle(true);
  utterance.onerror = () => settle(true);
  active = { stop: () => settle(false) };
  window.speechSynthesis.speak(utterance);
}

function setIdle() {
  speaking = false;
  idleWaiters.splice(0).forEach((resolve) => resolve());
}
