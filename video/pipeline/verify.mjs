// Checks output/walkthrough.mp4: length 4:00 to 5:00, 1920x1080 at 30 fps, audio present and not
// clipped, captions match the script, and the recorded demo reached every expected step.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const file = join(root, "..", "output", "walkthrough.mp4");
const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate", "-of", "json", file]).toString());
const duration = Number(probe.format.duration);
const video = probe.streams.find((s) => s.codec_type === "video");
const audio = probe.streams.find((s) => s.codec_type === "audio");
// volumedetect prints to stderr.
const volLog = spawnSync("ffmpeg", ["-i", file, "-af", "volumedetect", "-vn", "-f", "null", "-"], { encoding: "utf8" }).stderr;
const max = Number(/max_volume: (-?[\d.]+) dB/.exec(volLog)?.[1]);
const mean = Number(/mean_volume: (-?[\d.]+) dB/.exec(volLog)?.[1]);

const script = JSON.parse(readFileSync(join(root, "script.json"), "utf8"));
const groups = JSON.parse(readFileSync(join(root, "build", "captions.json"), "utf8"));
const captionText = groups.map((g) => g.text).join(" ").replace(/\s+/g, " ").trim();
const scriptText = script.segments.flatMap((s) => s.sentences.map((x) => x.text)).join(" ").replace(/\s+/g, " ").trim();

const demo = JSON.parse(readFileSync(join(root, "public", "demo-log.json"), "utf8"));
const expected = ["Take off your nightclothes", "Take off your nightclothes", "Take off your nightclothes", "Walk to the kitchen", "Stand up", "Take one step toward the door", "Get a bowl", "Open the fridge", "Take out the milk"];
const reached = demo.log.map((e) => e.step);

const checks = [
  [`length ${Math.floor(duration / 60)}:${String(Math.round(duration % 60)).padStart(2, "0")} within 4:00-5:00`, duration >= 240 && duration <= 300],
  [`video ${video.width}x${video.height} @ ${video.r_frame_rate}`, video.width === 1920 && video.height === 1080 && video.r_frame_rate === "30/1"],
  [`audio present, peak ${max} dB, mean ${mean} dB (not clipped: peak below 0 dB)`, !!audio && max < 0 && mean > -40],
  [`captions carry the script word for word (${captionText.split(" ").length} words)`, captionText === scriptText],
  [`demo reached every expected step: ${reached.join(" → ")}`, JSON.stringify(reached) === JSON.stringify(expected)],
];
let ok = true;
for (const [label, pass] of checks) {
  console.log(`${pass ? "PASS" : "FAIL"}  ${label}`);
  ok &&= pass;
}
process.exit(ok ? 0 : 1);
