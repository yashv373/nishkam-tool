// Makes img/34-*.png: Studio's console lines next to the Verilator logs. Serve web/ on 127.0.0.1:8373; NAT = the native/ folder of run-native.sh; needs playwright-core.
const { chromium } = require("playwright-core");
const fs = require("fs");
const V = require("path").resolve(__dirname, "..").replace(/\\/g, "/");
const NAT = process.env.NAT || V + "/logs/373/xezim/verilator";
(async () => {
  const b = await chromium.launch({ channel: "msedge", headless: true }); console.log("Edge", b.version());
  const studio = {};
  for (const [bench, v] of [["uvm", "good"], ["uvm", "bad"], ["class", "good"], ["class", "bad"]]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), pg = await ctx.newPage();
    await pg.goto("http://127.0.0.1:8373/studio.html?mock");
    const src = (v === "bad" ? "`define BAD\n" : "") + fs.readFileSync(`${V}/xezim/benches/${bench}.sv`, "utf8");
    await pg.evaluate((s) => { localStorage.clear(); localStorage.setItem("studio:project:v1:seedcleared", "1"); localStorage.setItem("studio:project:v1", JSON.stringify({ name: "x", files: { "tb.sv": s } })); localStorage.setItem("studio:opts", JSON.stringify({ tb: "tb.sv", top: "tb", simEngine: "xezim" })); localStorage.setItem("studio:guide", "1"); localStorage.setItem("studio:tour", "1"); }, src);
    await pg.reload(); await pg.waitForFunction(() => window.__studio);
    await pg.evaluate(() => { window.__studio.start(window.__studio.plan("one", "sim")); });
    await pg.waitForTimeout(1500);
    await pg.waitForFunction(() => !document.documentElement.dataset.nkBusy, null, { timeout: 120000, polling: 500 });
    await pg.evaluate(() => { document.querySelector('#dockTabs [data-d="Console"]')?.click(); document.getElementById("firstRunOk")?.click(); });
    const t = await pg.evaluate(() => document.body.innerText);
    studio[bench + "-" + v] = t.split("\n").filter((l) => /^R |\bR checked|UVM_(ERROR|FATAL) |\*\* Error|simulation (passed|failed)|verification (passed|failed)|Testbench (passed|failed)|UVM reported|testbench reported|error:/i.test(l)).slice(0, 8);
    console.log(bench, v, JSON.stringify(studio[bench + "-" + v]));
    if (bench === "uvm" && v === "bad") await pg.screenshot({ path: `${V}/img/34-xezim-studio-uvm-bad.png` });
    await ctx.close();
  }
  const nat = {}; for (const k of Object.keys(studio)) nat[k] = fs.readFileSync(`${NAT}/vlt-${k}.log`, "utf8").split("\n").filter((l) => /^R |\bR checked|UVM_(ERROR|FATAL)|%Error|exit \d/.test(l)).slice(0, 8);
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const col = (title, o) => `<div><h3 style="font:600 15px sans-serif">${title}</h3>` + Object.entries(o).map(([k, l]) => `<b>${k}</b><pre style="white-space:pre-wrap;margin:4px 0 14px">${esc(l.join("\n"))}</pre>`).join("") + "</div>";
  const pg = await b.newPage({ viewport: { width: 1500, height: 600 } });
  await pg.setContent(`<body style="margin:0;background:#fff;color:#111;font:12px/1.45 Consolas,monospace;display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px">${col("Studio (xezim), Edge console", studio)}${col("Verilator 5.046 in the gf180 container", nat)}</body>`);
  await pg.screenshot({ path: `${V}/img/34-xezim-side-by-side.png`, fullPage: true });
  await b.close();
})();
