// Freehand test: draw a whole new curve in one irregular stroke, as a person would,
// on the empty chart, and check the played curve follows it everywhere, edges included.
// Desktop browsers draw with the mouse; the mobile run draws with real touch events
// (Chrome DevTools Protocol), which the mouse-based ui_test.cjs does not cover.
//   NODE_PATH=<path to node_modules with playwright> node mimi-layers/tests/freehand_test.cjs [outdir]
const { chromium, firefox, devices } = require("playwright");

const BASE = process.env.BASE || "http://localhost:8765";
const OUT = process.argv[2] || ".";
const PAD = { left: 44, right: 12, top: 12, bottom: 30 }; // same as index.html (canvas units)
const CANVAS = { w: 840, h: 380 };

// Deterministic pseudo-random numbers, so a failure can be reproduced
function rng(seed) { return () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648); }

// Target shape in "layers" as a function of position u in 0..1 across the plot
const shape = (u) => 16 + 11 * Math.sin(2 * Math.PI * 1.3 * u) + 6 * Math.sin(2 * Math.PI * 3.1 * u + 1);

// Build a hand-like stroke in canvas units: starts left of the plot, ends right of it,
// uneven steps (fast and slow), small jitter, one backtrack, and a moment above the chart.
function stroke(seed) {
  const r = rng(seed), pts = [];
  const plotW = CANVAS.w - PAD.left - PAD.right, plotH = CANVAS.h - PAD.top - PAD.bottom;
  const y = (u, extra = 0) => {
    const layers = shape(u) + extra;
    return PAD.top + (1 - (layers - 1) / 31) * plotH + (r() - 0.5) * 4; // ±2 px tremor
  };
  let u = -0.03;
  while (u < 1.03) {
    const above = u > 0.55 && u < 0.6 ? 20 : 0; // overshoot above 32 for a moment
    pts.push([PAD.left + u * plotW, y(u, above)]);
    if (Math.abs(u - 0.4) < 0.01 && !pts.backtracked) { // go back a little, then forward again
      pts.backtracked = true;
      for (let b = 1; b <= 5; b++) pts.push([PAD.left + (u - b * 0.01) * plotW, y(u - b * 0.01)]);
    }
    u += r() < 0.15 ? 0.06 : 0.004 + r() * 0.012; // sometimes a fast jump (gap between events)
  }
  return pts;
}

// Layers the page should hold for each frame, from the target shape (clamped to 1..32)
function expected(frames) {
  return Array.from({ length: frames }, (_, f) => {
    const u = (f + 0.5) / frames;
    const above = u > 0.55 && u < 0.6 ? 20 : 0;
    return Math.max(1, Math.min(32, shape(u) + above));
  });
}

const envs = [
  { name: "chromium-desktop", type: chromium, ctx: { viewport: { width: 1280, height: 800 } }, touch: false },
  { name: "firefox-desktop", type: firefox, ctx: { viewport: { width: 1280, height: 800 } }, touch: false },
  { name: "chromium-mobile-touch", type: chromium, ctx: { ...devices["Pixel 7"] }, touch: true },
];

async function run(env) {
  const browser = await env.type.launch();
  const page = await (await browser.newContext(env.ctx)).newPage();
  const problems = [], log = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(`console ${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  const check = (ok, what) => { log.push(`${ok ? "PASS" : "FAIL"} ${what}`); if (!ok) problems.push(`check failed: ${what}`); };

  await page.goto(BASE);
  await page.getByText("Ready.").waitFor({ timeout: 15000 });
  check(await page.evaluate(() => curve.every((v) => v === null)), "chart starts empty");
  const box = await page.locator("#board").boundingBox();
  const toPage = ([x, y]) => [box.x + x * box.width / CANVAS.w, box.y + y * box.height / CANVAS.h];
  const pts = stroke(42).map(toPage);

  if (env.touch) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, [x, y]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    await touch("touchStart", pts[0]);
    for (const p of pts.slice(1)) await touch("touchMove", p);
    await touch("touchEnd", pts[pts.length - 1]);
    // In Chromium's touch emulation, the first tap after a CDP swipe is ignored, even when the
    // swipe is over plain text outside the chart (checked 2026-12-06): an emulation quirk, not
    // the page. One tap on an empty corner clears it. Real phones: to check by hand.
    await page.touchscreen.tap(5, 5);
  } else {
    await page.mouse.move(...pts[0]);
    await page.mouse.down();
    for (const p of pts.slice(1)) await page.mouse.move(...p);
    await page.mouse.up();
  }

  const def = await page.evaluate(() => cfg.default_curve);
  // what will be played: drawn frames, plus undrawn frames filled from the nearest drawn one
  const got = await page.evaluate(() => playedCurve());
  const exp = expected(got.length);
  const err = got.map((v, i) => Math.abs(v - exp[i]));
  const maxErr = Math.max(...err);
  const leftover = got.filter((v, i) => v === def[i] && Math.abs(def[i] - exp[i]) > 2).length;
  check(got.length === 62, `62 frames (${got.length})`);
  check(leftover === 0, `no frame left from the example curve where the new stroke differs (${leftover})`);
  check(maxErr <= 3, `curve follows the stroke: max gap ${maxErr.toFixed(1)} layers, mean ${(err.reduce((a, b) => a + b) / err.length).toFixed(2)}`);
  check(got.every((v) => v >= 1 && v <= 32), `values clamped to 1..32 (min ${Math.min(...got)}, max ${Math.max(...got)})`);
  log.push(`     drawn: ${got.join(",")}`);
  await page.screenshot({ path: `${OUT}/${env.name}_freehand.png` });

  // Play it
  const playBtn = page.getByRole("button", { name: "Play my curve" });
  const [res] = await Promise.all([page.waitForResponse((r) => r.url().endsWith("/api/render")), env.touch ? playBtn.tap() : playBtn.click()]);
  const sent = JSON.parse(res.request().postData()).codebooks;
  check(res.status() === 200 && JSON.stringify(sent) === JSON.stringify(got), `the drawn curve is sent and rendered (status ${res.status()}, ${res.headers()["x-render-ms"]} ms)`);
  await page.getByText("Done.").waitFor({ timeout: 12000 });
  check(true, "playback ends");

  await browser.close();
  return { env: env.name, log, problems };
}

(async () => {
  let failed = false;
  for (const env of envs) {
    let r;
    try { r = await run(env); } catch (e) { r = { env: env.name, log: [], problems: [`exception: ${e.message.split("\n")[0]}`] }; }
    console.log(`\n== ${r.env}`);
    r.log.forEach((l) => console.log("  " + l));
    console.log(r.problems.length ? r.problems.map((p) => "  PROBLEM " + p).join("\n") : "  no console errors or warnings");
    failed ||= r.problems.length > 0;
  }
  process.exit(failed ? 1 : 0);
})();
