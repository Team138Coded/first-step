// The whole walkthrough, from script.json to output/walkthrough.mp4, then checks it.
//   cd video && npm run render -- http://localhost:3001
// Needs the app built and served at that URL (npm run build && npm run start -- -p 3001).
// Steps: real numbers from src/core → narration (local voice, measured) → recording of the real
// app timed to the narration → HyperFrames scenes (video/hf) timed to the narration, with captions → render.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const repo = join(root, "..");
const base = process.argv[2] ?? "http://localhost:3001";
const run = (cmd, args, cwd = root) => execFileSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
const step = (s) => console.log(`\n== ${s} ==`);

try {
  await fetch(`${base}/today`);
} catch {
  console.error(`The app is not answering at ${base}. Start it first: npm run build && npm run start -- -p 3001`);
  process.exit(1);
}

step("1. Numbers and code excerpts from src/core");
run("node", ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "video/pipeline/data.ts"], repo);

step("2. Narration, one file per sentence, measured");
run("node", ["pipeline/tts.mjs"]);

step("3. Recording the real app, timed to the narration");
run("node", ["pipeline/record.mjs", base]);

step("4. Wren's drawings from the running app");
run("node", ["pipeline/capture-wren.mjs", base]);

step("5. HyperFrames project: cue times, captions, demo panel, scene hosts");
run("node", ["pipeline/build-hf.mjs"]);

step("6. Render (HyperFrames) → output/walkthrough.mp4, captions burned in");
mkdirSync(join(repo, "output"), { recursive: true });
const hf = ["C:/Users/hp/.claude/plugins/cache/hyperframes/hyperframes/0.9.23/skills/hyperframes/scripts/plugin-cli.mjs"].find(existsSync);
run(hf ? "node" : "npx", [...(hf ? [hf] : ["--yes", "hyperframes@0.9.23"]), "render", "-o", "../../output/walkthrough.mp4", "--video-frame-format", "png"], join(root, "hf"));

step("7. Checks");
run("node", ["pipeline/verify.mjs"]);
