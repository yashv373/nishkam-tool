// node edge.cjs <verilog> <outdir> : Studio "Run All" on Ibex in headless Edge (real page, real workers). Writes status.txt, console.txt, screenshots.
const { chromium } = require("playwright-core");
const fs = require("fs");
const [vf, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const B = "http://127.0.0.1:8375", LIMIT = +(process.env.LIMIT_MIN || 180) * 60000;
const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1);
const say = (s) => fs.appendFileSync(out + "/status.txt", `${T()}s ${s}\n`);
const within = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("page busy")), ms))]);
(async () => {
  fs.writeFileSync(out + "/status.txt", "");
  const br = await chromium.launch({ channel: "msedge", headless: true });
  const page = await br.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("console", (m) => { if (/error|warn/i.test(m.type())) say("page " + m.type() + ": " + m.text().slice(0, 300)); });
  page.on("pageerror", (e) => say("pageerror: " + String(e).slice(0, 300)));
  page.on("crash", () => say("PAGE CRASHED"));
  page.on("worker", (w) => { const u = w.url().split("/").pop().split("?")[0]; say("worker start " + u); w.on("close", () => say("worker end " + u)); });
  await page.goto(B + "/index.html");
  const project = JSON.stringify({ name: "ibex", files: { "ibex_small.v": fs.readFileSync(vf, "utf8") } });
  const opts = JSON.stringify({ top: "ibex_top", tb: "", clockPort: "clk_i", clockPeriod: 50, dieW: 1000, dieH: 1000, density: 50, strategy: "AREA 0", recipe: "studio", extractor: "openroad", multiCorner: true, pdEngine: "browser", pdTool: "openroad" });
  await page.evaluate(([p, o]) => { localStorage.clear(); localStorage.setItem("studio:tour", "1"); localStorage.setItem("studio:project:v1:seedcleared", "1"); localStorage.setItem("studio:project:v1", p); localStorage.setItem("studio:opts", o); }, [project, opts]);
  await page.goto(B + "/studio.html?mock");
  await page.waitForFunction(() => window.monaco && document.getElementById("runAll"), null, { timeout: 120000 });
  await page.waitForTimeout(8000);
  say("isolated " + await page.evaluate(() => crossOriginIsolated) + " edge " + br.version());
  say("opts " + await page.evaluate(() => localStorage.getItem("studio:opts")));
  const read = () => within(page.evaluate(() => ({ st: [...document.querySelectorAll("#nav .stage")].map((e) => (e.textContent.trim().replace(/\s+/g, " ").slice(0, 40)) + "=" + (e.className.match(/st-([a-z-]+)/) || [, ""])[1]), busy: document.documentElement.dataset.nkBusy || "", log: document.getElementById("log").textContent })), 20000);
  await page.click("#runAll");
  await page.waitForFunction(() => document.documentElement.dataset.nkBusy, null, { timeout: 30000 });
  say("run started");
  let last = "", lastShot = 0, shots = 0, len = 0;
  while (Date.now() - t0 < LIMIT) {
    await new Promise((r) => setTimeout(r, 3000));
    let s; try { s = await read(); } catch (e) { say("read: " + e.message); if (/closed|crash/i.test(e.message)) break; continue; }
    const sig = s.st.join(" | ");
    if (s.log.length !== len) { len = s.log.length; fs.writeFileSync(out + "/console.txt", s.log); }
    if (sig !== last) { last = sig; say("stages " + sig); try { await within(page.screenshot({ path: `${out}/${String(shots++).padStart(2, "0")}.png` }), 30000); } catch (e) { say("shot: " + e.message); } }
    if (!s.busy) { say("run ended"); break; }
  }
  for (const tab of ["Reports", "PPA", "Layout", "GDS", "Schematic"]) {
    try { await within(page.click("#tab_" + tab), 20000); await page.waitForTimeout(tab === "GDS" || tab === "Layout" ? 20000 : 4000); await within(page.screenshot({ path: `${out}/end-${tab}.png` }), 60000);
      if (tab === "Reports" || tab === "PPA") fs.writeFileSync(`${out}/end-${tab}.txt`, await within(page.evaluate(() => document.body.innerText), 30000)); say("tab " + tab + " ok"); }
    catch (e) { say("tab " + tab + ": " + e.message.slice(0, 200)); }
  }
  say("done"); await br.close(); process.exit(0);
})().catch((e) => { say("driver error: " + e.message); process.exit(1); });
