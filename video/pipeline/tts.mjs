// Narration: one WAV per sentence (local Windows voice), then one WAV per segment with
// short pauses, and build/timeline.json with every measured start and end in seconds.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const script = JSON.parse(readFileSync(join(root, "script.json"), "utf8"));
const out = join(root, "build", "audio");
mkdirSync(out, { recursive: true });
const GAP = 0.35; // silence after each sentence
const LEAD = 0.4; // silence before a segment's first sentence

const items = [];
script.segments.forEach((seg) => seg.sentences.forEach((s, i) => items.push({ text: s.text, out: join(out, `${seg.id}-${String(i).padStart(2, "0")}.wav`) })));
writeFileSync(join(out, "list.json"), JSON.stringify(items));
execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", join(root, "pipeline", "tts.ps1"), "-List", join(out, "list.json"), "-Voice", script.voice, "-Rate", String(script.rate)], { stdio: "inherit" });

const seconds = (file) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim());
let t = 0;
const segments = [];
for (const seg of script.segments) {
  const start = t;
  t += LEAD;
  const sentences = seg.sentences.map((s, i) => {
    const file = join(out, `${seg.id}-${String(i).padStart(2, "0")}.wav`);
    const d = seconds(file);
    const entry = { ...s, file, start: +t.toFixed(3), end: +(t + d).toFixed(3) };
    t += d + GAP;
    return entry;
  });
  segments.push({ id: seg.id, title: seg.title, start: +start.toFixed(3), end: +t.toFixed(3), sentences });
}

// One segment WAV each, then the whole narration, with the pauses as real silence.
for (const seg of segments) {
  const parts = [];
  let at = seg.start;
  for (const s of seg.sentences) {
    parts.push({ silence: s.start - at }, { file: s.file });
    at = s.end;
  }
  parts.push({ silence: seg.end - at });
  const args = ["-y", "-v", "error"];
  const labels = [];
  parts.forEach((p, i) => {
    if (p.file) args.push("-i", p.file);
    else args.push("-f", "lavfi", "-t", Math.max(0.01, p.silence).toFixed(3), "-i", "anullsrc=r=44100:cl=mono");
    labels.push(`[${i}:a]`);
  });
  args.push("-filter_complex", `${labels.join("")}concat=n=${parts.length}:v=0:a=1[a]`, "-map", "[a]", "-ar", "44100", "-ac", "1", join(out, `${seg.id}.wav`));
  execFileSync("ffmpeg", args);
  seg.measured = seconds(join(out, `${seg.id}.wav`));
}
const list = segments.map((s) => `file '${join(out, `${s.id}.wav`).replace(/\\/g, "/")}'`).join("\n");
writeFileSync(join(out, "concat.txt"), list);
execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", join(out, "concat.txt"), "-c", "copy", join(out, "narration.wav")]);

const total = seconds(join(out, "narration.wav"));
writeFileSync(join(root, "build", "timeline.json"), JSON.stringify({ total, segments }, null, 1));
mkdirSync(join(root, "public"), { recursive: true });
writeFileSync(join(root, "public", "timeline.json"), JSON.stringify({ total, segments }, null, 1));
for (const s of segments) console.log(`${s.id.padEnd(13)} ${s.start.toFixed(1).padStart(6)} -> ${s.end.toFixed(1).padStart(6)}  (${(s.end - s.start).toFixed(1)} s, file ${s.measured.toFixed(2)} s)`);
console.log(`total narration ${total.toFixed(2)} s = ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, "0")}`);
