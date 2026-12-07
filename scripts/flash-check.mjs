// Checks a clip for flashes and sudden brightness changes before it ships (CINEMATIC.md,
// safety review). Needs ffmpeg on PATH; adds no dependency.
//
// usage: node scripts/flash-check.mjs <clip> [<clip> ...]
//
// The frame is cut into an 8 × 8 grid and each cell's relative luminance is followed
// frame by frame. A transition is a change of 0.1 or more where the darker side is
// below 0.8 (WCAG 2.3.1 general flash). A flash is two opposite transitions, so more
// than 6 transitions inside any one second is more than 3 flashes and fails. Checking
// every cell on its own is stricter than WCAG's area rule, on purpose. The script also
// fails a jump of 0.1 or more in whole-frame brightness between two frames, and reports
// the jump at the loop seam (last frame back to first).
import { spawnSync } from "node:child_process";

const GRID = 8;
const STEP = 0.1;
const DARK_BELOW = 0.8;
const MAX_TRANSITIONS_PER_SECOND = 6;
const MAX_FRAME_JUMP = 0.1;

/** sRGB value (0–255) to relative luminance (0–1). */
const linear = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

function frameRate(file) {
  const out = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", file], { encoding: "utf8" });
  if (out.status !== 0) throw new Error(`ffprobe failed on ${file}: ${out.stderr}`);
  const [n, d] = out.stdout.trim().split("/").map(Number);
  return d ? n / d : n;
}

/** Each frame as GRID × GRID cell luminances, from ffmpeg's area-averaged grey frames. */
function frames(file) {
  const out = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-vf", `scale=${GRID}:${GRID}:flags=area,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 28 });
  if (out.status !== 0) throw new Error(`ffmpeg failed on ${file}: ${out.stderr}`);
  const size = GRID * GRID;
  const list = [];
  for (let i = 0; i + size <= out.stdout.length; i += size) list.push(Array.from(out.stdout.subarray(i, i + size), linear));
  return list;
}

/** Frame indexes where a cell's luminance turns by STEP or more past its last extreme. */
function transitions(series) {
  const at = [];
  let extreme = series[0];
  let direction = 0;
  for (let i = 1; i < series.length; i++) {
    const v = series[i];
    const d = v - extreme;
    if (Math.abs(d) >= STEP && Math.min(v, extreme) < DARK_BELOW && Math.sign(d) !== direction) {
      at.push(i);
      direction = Math.sign(d);
      extreme = v;
    } else if ((direction >= 0 && v > extreme) || (direction <= 0 && v < extreme)) {
      extreme = v; // follow the swing to its peak before measuring the turn back
    }
  }
  return at;
}

function check(file) {
  const fps = frameRate(file);
  const all = frames(file);
  const mean = (f) => f.reduce((a, b) => a + b, 0) / f.length;
  let worst = 0;
  for (let c = 0; c < GRID * GRID; c++) {
    const at = transitions(all.map((f) => f[c]));
    for (let i = 0; i < at.length; i++) {
      let j = i;
      while (j < at.length && at[j] - at[i] < fps) j++;
      worst = Math.max(worst, j - i);
    }
  }
  let jump = 0;
  for (let i = 1; i < all.length; i++) jump = Math.max(jump, Math.abs(mean(all[i]) - mean(all[i - 1])));
  const seam = Math.abs(mean(all.at(-1)) - mean(all[0]));
  const pass = worst <= MAX_TRANSITIONS_PER_SECOND && jump < MAX_FRAME_JUMP;
  console.log(
    `${pass ? "PASS" : "FAIL"} ${file}: ${all.length} frames at ${fps.toFixed(2)} fps, ` +
      `most transitions in one second in any cell ${worst} (limit ${MAX_TRANSITIONS_PER_SECOND}), ` +
      `largest frame-to-frame brightness change ${jump.toFixed(4)} (limit ${MAX_FRAME_JUMP}), loop seam ${seam.toFixed(4)}`,
  );
  return pass;
}

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: node scripts/flash-check.mjs <clip> [<clip> ...]");
  process.exit(2);
}
const results = files.map(check);
process.exit(results.every(Boolean) ? 0 : 1);
