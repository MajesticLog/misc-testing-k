// Browser test of the "draw the layers" page.
// Needs the server running and reachable at BASE (default http://localhost:8765,
// e.g. through an SSH tunnel). Playwright is installed outside the repo:
//   NODE_PATH=<path to node_modules with playwright> node mimi-layers/tests/ui_test.cjs [outdir]
const { chromium, firefox, devices } = require("playwright");

const BASE = process.env.BASE || "http://localhost:8765";
const OUT = process.argv[2] || ".";

const envs = [
  { name: "chromium-desktop", type: chromium, ctx: { viewport: { width: 1280, height: 800 } } },
  { name: "firefox-desktop", type: firefox, ctx: { viewport: { width: 1280, height: 800 } } },
  { name: "chromium-mobile", type: chromium, ctx: { ...devices["Pixel 7"] } },
];

async function run(env) {
  const browser = await env.type.launch();
  const context = await browser.newContext(env.ctx);
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") problems.push(`console ${m.type()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("requestfailed", (r) => problems.push(`request failed: ${r.url()} ${r.failure()?.errorText}`));
  const log = [];
  const check = (ok, what) => { log.push(`${ok ? "PASS" : "FAIL"} ${what}`); if (!ok) problems.push(`check failed: ${what}`); };

  await page.goto(BASE);
  await page.getByText("Ready.").waitFor({ timeout: 15000 });
  check(true, "page loads, config received");
  const empty = await page.evaluate(() => curve.slice());
  check(empty.length === 62 && empty.every((v) => v === null), "chart starts empty (62 frames, nothing drawn)");
  check(await page.locator("#play").isDisabled(), "Play my curve is disabled while nothing is drawn");
  await page.getByRole("button", { name: "Try an example" }).click();
  const before = await page.evaluate(() => curve.slice());
  check(JSON.stringify(before) === JSON.stringify(await page.evaluate(() => cfg.default_curve)), "Try an example loads the example curve");
  check(!(await page.locator("#play").isDisabled()), "Play my curve is enabled once a curve exists");

  // Draw a stroke from low-left to high-right across the middle of the chart
  const box = await page.locator("#board").boundingBox();
  const at = (fx, fy) => [box.x + fx * box.width, box.y + fy * box.height];
  await page.mouse.move(...at(0.3, 0.85));
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(...at(0.3 + 0.3 * i / 20, 0.85 - 0.75 * i / 20));
  await page.mouse.up();
  const after = await page.evaluate(() => curve.map((v) => Math.round(v)));
  const changed = after.filter((v, i) => v !== before[i]).length;
  check(changed > 10, `drawing changes the curve (${changed} frames changed)`);
  check(Math.max(...after) >= 28, `stroke reaches the top (max ${Math.max(...after)})`);
  check(after.every((v) => v >= 1 && v <= 32), "all values within 1..32");
  await page.screenshot({ path: `${OUT}/${env.name}_drawn.png` });

  // Play my curve: a render request, then playback with a moving readout
  const [res] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/render")),
    page.getByRole("button", { name: "Play my curve" }).click(),
  ]);
  const sent = JSON.parse(res.request().postData());
  check(res.status() === 200 && (await res.body()).length > 200000, `render returns audio (status ${res.status()}, ${res.headers()["x-render-ms"]} ms)`);
  check(JSON.stringify(sent.codebooks) === JSON.stringify(after) && sent.voice === "en", "page sends the drawn curve and the English voice");
  await page.getByText("Playing").waitFor({ timeout: 5000 });
  await page.waitForTimeout(1500);
  const readout = await page.locator("#readout").textContent();
  check(/layer.*kbit\/s/.test(readout), `readout during playback: "${readout}"`);
  await page.screenshot({ path: `${OUT}/${env.name}_playing.png` });
  await page.getByText("Done.").waitFor({ timeout: 10000 });
  check(true, "playback ends");

  // Full quality with the French voice
  await page.selectOption("#voice", "fr");
  const [res2] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith("/api/render")),
    page.getByRole("button", { name: "Play full quality" }).click(),
  ]);
  const sent2 = JSON.parse(res2.request().postData());
  check(res2.status() === 200 && sent2.voice === "fr" && sent2.codebooks.every((v) => v === 32), "full quality sends 32 layers, French voice");
  await page.getByText("Playing").waitFor({ timeout: 5000 });

  // Clear stops playback and empties the chart
  await page.getByRole("button", { name: "Clear" }).click();
  const cleared = await page.evaluate(() => curve.slice());
  check(cleared.every((v) => v === null) && (await page.locator("#play").isDisabled()), "Clear empties the chart and disables Play my curve");
  await page.screenshot({ path: `${OUT}/${env.name}_cleared.png` });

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
