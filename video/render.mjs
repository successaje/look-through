#!/usr/bin/env node
/**
 * Renders the film frame by frame.
 *   node render.mjs                 full film -> out/look-through-demo.mp4 (silent)
 *   node render.mjs --stills 1,5.5  PNG stills at those seconds -> tmp/still_<s>.jpg
 *   node render.mjs --range 20 40   only those seconds -> out/part_20_40.mp4
 */
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const FPS = 30;
const args = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--force-device-scale-factor=1", "--allow-file-access-from-files", "--hide-scrollbars"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on("pageerror", (e) => console.error("page error:", e.message));
await page.goto(pathToFileURL(resolve(here, "compose/index.html")).href);
await page.evaluate(() => window.ready);
const total = await page.evaluate(() => window.TOTAL_FRAMES);

if (args[0] === "--stills") {
  await mkdir(resolve(here, "tmp"), { recursive: true });
  for (const s of args[1].split(",")) {
    await page.evaluate((f) => window.renderFrame(f), Math.round(Number(s) * FPS));
    await writeFile(resolve(here, "tmp", `still_${s}.jpg`), await page.screenshot({ type: "jpeg", quality: 80 }));
  }
} else {
  const [from, to] = args[0] === "--range" ? [Math.round(Number(args[1]) * FPS), Math.round(Number(args[2]) * FPS)] : [0, total];
  await mkdir(resolve(here, "out"), { recursive: true });
  const out = resolve(here, "out", args[0] === "--range" ? `part_${args[1]}_${args[2]}.mp4` : "look-through-demo-silent.mp4");
  const ff = spawn("ffmpeg", ["-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  const started = Date.now();
  for (let f = from; f < to; f++) {
    await page.evaluate((n) => window.renderFrame(n), f);
    const buf = await page.screenshot({ type: "jpeg", quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if ((f - from) % 150 === 0) console.error(`frame ${f}/${to}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
  console.error("wrote", out);
}
await browser.close();
