#!/usr/bin/env node
/**
 * Records the real app as numbered frames, one folder per clip.
 *
 *   node capture.mjs [clip ...]      (no arguments records every clip)
 *
 * Each clip drives the live site with a visible cursor, captures the browser's
 * own screencast, and resamples it to a steady 30 frames a second.
 */
import { chromium } from "playwright-core";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SITE = process.env.SITE ?? "https://look-through-psi.vercel.app";
const FPS = 30;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** A cursor the recording can see, plus a ripple on click. */
const CURSOR = `
(() => {
  if (window.__cursor) return;
  const c = document.createElement("div");
  c.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:22px;height:22px;margin:-2px 0 0 -2px;transform:translate(-100px,-100px);transition:transform 40ms linear;";
  c.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 3l14 8.5-6.2 1.4L9.6 19z" fill="#0c111d" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const add = () => document.documentElement.appendChild(c);
  document.documentElement ? add() : addEventListener("DOMContentLoaded", add);
  window.__cursor = c;
  addEventListener("mousemove", (e) => { c.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)"; }, true);
  addEventListener("mousedown", (e) => {
    const r = document.createElement("div");
    r.style.cssText = "position:fixed;z-index:2147483646;pointer-events:none;left:" + (e.clientX - 18) + "px;top:" + (e.clientY - 18) + "px;width:36px;height:36px;border-radius:50%;background:rgba(31,94,255,.28);transform:scale(.3);transition:transform .45s cubic-bezier(.22,1,.36,1),opacity .45s;";
    document.documentElement.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = "scale(1.5)"; r.style.opacity = "0"; });
    setTimeout(() => r.remove(), 500);
  }, true);
})();`;

function tools(page) {
  let pos = { x: 720, y: 450 };
  const move = async (x, y, ms = 700) => {
    const steps = Math.max(8, Math.round(ms / 16));
    const from = { ...pos };
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
      await sleep(ms / steps);
    }
    pos = { x, y };
  };
  const center = async (locator) => {
    const b = await locator.boundingBox();
    if (!b) throw new Error("not visible: " + locator);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const hover = async (locator, ms) => {
    const c = await center(locator);
    await move(c.x, c.y, ms);
  };
  const click = async (locator, ms) => {
    await hover(locator, ms);
    await sleep(140);
    await page.mouse.down();
    await sleep(70);
    await page.mouse.up();
  };
  /** Scroll by dy pixels over ms, eased, the way a hand on a trackpad does. */
  const scroll = async (dy, ms = 1400) => {
    const steps = Math.max(10, Math.round(ms / 16));
    let done = 0;
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const target = dy * e;
      await page.mouse.wheel(0, target - done);
      done = target;
      await sleep(ms / steps);
    }
  };
  const scrollTo = async (locator, offset = 160, ms = 1400) => {
    const b = await locator.boundingBox();
    if (b) await scroll(b.y - offset, ms);
  };
  return { move, hover, click, scroll, scrollTo };
}

const DESKTOP = { scale: 2, viewport: { width: 1440, height: 900 } };
const PHONE = { scale: 3, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: false, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" };

const CLIPS = {
  landing: {
    device: DESKTOP,
    path: "/",
    ready: (p) => p.getByRole("link", { name: /Strategy/ }).first().waitFor(),
    run: async (p, t) => {
      await sleep(1200);
      await t.move(760, 520, 600);
      await t.scroll(520, 1800);
      await sleep(500);
      await t.scrollTo(p.getByText("Start with the number everyone quotes.").first(), 330, 1800);
      await sleep(1500);
      await t.scroll(560, 1700);
      await sleep(1600);
      await t.scroll(560, 1700);
      await sleep(2200);
    },
  },
  board: {
    device: DESKTOP,
    path: "/board",
    ready: (p) => p.getByRole("link", { name: /Forward Industries/ }).first().waitFor(),
    run: async (p, t) => {
      await sleep(1000);
      await t.move(700, 420, 500);
      await t.scroll(330, 1300);
      await sleep(700);
      const lens = (name) => p.getByRole("radio", { name, exact: true }).first();
      await t.click(lens("Basic"), 800);
      await sleep(1500);
      await t.click(lens("After debt"), 500);
      await sleep(1500);
      await t.click(lens("Strictest"), 500);
      await sleep(900);
      await t.scroll(260, 1100);
      await sleep(400);
      const row = p.getByRole("link", { name: /Forward Industries/ }).last();
      await t.hover(row, 800);
      await sleep(700);
      await t.click(row, 200);
      await p.getByText("In plain English").waitFor();
      await sleep(2200);
    },
  },
  company: {
    device: DESKTOP,
    path: "/c/fwdi",
    ready: (p) => p.getByText("In plain English").waitFor(),
    run: async (p, t) => {
      await sleep(900);
      const lens = (name) => p.getByRole("radio", { name, exact: true }).first();
      await t.click(lens("Basic"), 800);
      await sleep(1700);
      await t.click(lens("After debt"), 500);
      await sleep(1700);
      const input = p.getByLabel("Amount to put in, in US dollars");
      await t.scrollTo(p.getByText("Try it with your own money"), 150, 1500);
      await sleep(500);
      await t.click(input, 700);
      await p.keyboard.press("ControlOrMeta+a");
      await p.keyboard.type("5000", { delay: 190 });
      await sleep(3600);
      await t.scroll(430, 1500);
      await sleep(1800);
    },
  },
  exit: {
    device: DESKTOP,
    path: "/c/fwdi",
    ready: (p) => p.getByText("In plain English").waitFor(),
    run: async (p, t) => {
      const tab = (name) => p.getByRole("tab", { name, exact: true });
      await t.scrollTo(tab("Exit and trade"), 300, 1000);
      await t.click(tab("Exit and trade"), 700);
      await sleep(3200);
      await t.click(p.getByRole("button", { name: "$25.0K", exact: true }), 800);
      await sleep(3600);
      await t.click(tab("Risks"), 800);
      await sleep(2400);
      await t.click(tab("History"), 600);
      await sleep(2600);
    },
  },
  compare: {
    device: DESKTOP,
    path: "/compare?a=fwdi&b=mstr",
    ready: (p) => p.getByText("What this shows").waitFor(),
    run: async (p, t) => {
      await sleep(900);
      await t.move(700, 560, 600);
      await t.scroll(330, 1400);
      await sleep(1500);
      await t.scroll(420, 1500);
      await sleep(1600);
    },
  },
  dark: {
    device: DESKTOP,
    path: "/c/mstr",
    ready: (p) => p.getByText("In plain English").waitFor(),
    run: async (p, t) => {
      await sleep(900);
      await t.click(p.getByRole("button", { name: /Switch to dark theme/ }), 900);
      await sleep(2000);
      await t.move(620, 520, 700);
      await t.scroll(420, 1500);
      await sleep(1800);
    },
  },
  phoneHome: {
    device: PHONE,
    path: "/",
    ready: (p) => p.getByRole("link", { name: /Strategy/ }).first().waitFor(),
    cursor: false,
    run: async (p, t) => {
      await sleep(1300);
      await t.scroll(700, 2200);
      await sleep(900);
      await t.scroll(900, 2400);
      await sleep(1200);
    },
  },
  phoneCompany: {
    device: PHONE,
    path: "/c/fwdi",
    ready: (p) => p.getByText("In plain English").waitFor(),
    cursor: false,
    run: async (p, t) => {
      await sleep(1200);
      await t.scroll(560, 2000);
      await sleep(1100);
      await t.scroll(760, 2300);
      await sleep(1500);
    },
  },
};

async function record(browser, name) {
  const clip = CLIPS[name];
  const dir = resolve(here, "frames", name);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });

  const { scale: dsf, ...device } = clip.device;
  const context = await browser.newContext({ ...device, colorScheme: "light", reducedMotion: "no-preference" });
  if (clip.cursor !== false) await context.addInitScript(CURSOR);
  const page = await context.newPage();
  await page.goto(SITE + clip.path, { waitUntil: "domcontentloaded" });
  await clip.ready(page);
  await sleep(1500);

  const cdp = await context.newCDPSession(page);
  const raw = [];
  cdp.on("Page.screencastFrame", (f) => {
    raw.push({ t: f.metadata.timestamp, data: f.data });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  const { width, height } = clip.device.viewport;
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: width * dsf, maxHeight: height * dsf, everyNthFrame: 1 });
  const started = Date.now();
  await clip.run(page, tools(page));
  await cdp.send("Page.stopScreencast");
  const seconds = (Date.now() - started) / 1000;
  await context.close();

  // The screencast only sends a frame when something changed. Hold each frame until the next one to get steady time.
  const t0 = raw[0].t;
  const total = Math.round(seconds * FPS);
  let j = 0;
  for (let i = 0; i < total; i++) {
    const t = t0 + i / FPS;
    while (j + 1 < raw.length && raw[j + 1].t <= t) j++;
    await writeFile(resolve(dir, String(i).padStart(5, "0") + ".jpg"), Buffer.from(raw[j].data, "base64"));
  }
  await writeFile(resolve(dir, "meta.json"), JSON.stringify({ name, frames: total, fps: FPS, width: width * dsf, height: height * dsf, captured: raw.length }));
  console.error(`${name}: ${seconds.toFixed(1)}s, ${raw.length} captured -> ${total} frames`);
}

const wanted = process.argv.slice(2);
const names = wanted.length ? wanted : Object.keys(CLIPS);
// The screencast records the window's real pixels, so the scale is set on the browser, one launch per scale.
for (const scale of [2, 3]) {
  const batch = names.filter((n) => CLIPS[n].device.scale === scale);
  if (!batch.length) continue;
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--hide-scrollbars", `--force-device-scale-factor=${scale}`] });
  for (const n of batch) {
    try {
      await record(browser, n);
    } catch (e) {
      console.error(`${n} FAILED: ${e.message.split("\n")[0]}`);
    }
  }
  await browser.close();
}
