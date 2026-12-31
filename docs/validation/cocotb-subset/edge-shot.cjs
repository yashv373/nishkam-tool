// Makes img/22-cocotb-side-by-side.png: Studio's console lines next to the lines of logs/373/cocotb/file/dff.log. Serve web/ on 127.0.0.1:8373; needs playwright-core.
const { chromium } = require("playwright-core");
const fs = require("fs");
const V = require("path").resolve(__dirname, "..").replace(/\\/g, "/");
(async () => {
  const b = await chromium.launch({ channel: "msedge", headless: true }); console.log("Edge", b.version());
  const pg = await b.newPage({ viewport: { width: 1200, height: 760 } });
  await pg.goto("http://127.0.0.1:8373/studio.html?mock");
  const f = { "dff.v": fs.readFileSync(V + "/cocotb-subset/dff.v", "utf8"), "test_dff.py": fs.readFileSync(V + "/cocotb-subset/test_dff.py", "utf8") };
  await pg.evaluate((f) => { localStorage.clear(); localStorage.setItem("studio:project:v1:seedcleared", "1"); localStorage.setItem("studio:project:v1", JSON.stringify({ name: "dff", files: f })); localStorage.setItem("studio:opts", JSON.stringify({ top: "dff" })); localStorage.setItem("studio:guide", "1"); localStorage.setItem("studio:tour", "1"); }, f);
  await pg.reload(); await pg.waitForFunction(() => window.__studio);
  await pg.evaluate(() => document.getElementById("cocoRun").click());
  await pg.waitForFunction(() => /\d+ passed, \d+ failed\./.test(document.body.innerText), null, { timeout: 150000, polling: 500 });
  const txt = await pg.evaluate(() => document.body.innerText);
  const lines = txt.split("\n").filter((l) => /^\s*(PASS|FAIL|SKIP)\s|passed, \d+ failed\./.test(l));
  console.log(lines.join("\n"));
  const real = fs.readFileSync(V + "/logs/373/cocotb/file/dff.log", "utf8").split("\n"), i = real.findIndex((l) => / TEST +STATUS/.test(l));
  const table = real.slice(i - 1, i + 14).map((l) => l.replace(/^\s+/, "").replace(/\s*\*\*\s*$/, "").replace(/^\*\*\s*/, "")).filter((l) => !/^\*+$/.test(l));
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  await pg.setViewportSize({ width: 1500, height: 520 });
  await pg.setContent(`<body style="margin:0;background:#fff;color:#111;font:12px/1.5 Consolas,monospace;display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px">
    <div><h3 style="font:600 15px sans-serif">Studio console, Edge (cocotb-compatible subset)</h3><pre style="white-space:pre-wrap">${esc(lines.join("\n"))}</pre></div>
    <div><h3 style="font:600 15px sans-serif">cocotb 2.0.1 + Icarus in the gf180 container (file/dff.log)</h3><pre style="white-space:pre-wrap">${esc(table.join("\n"))}</pre></div></body>`);
  await pg.screenshot({ path: V + "/img/22-cocotb-side-by-side.png", fullPage: true });
  await b.close();
})();
