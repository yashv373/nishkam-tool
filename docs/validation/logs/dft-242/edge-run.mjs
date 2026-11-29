import { createRequire } from "module";
import fs from "fs";
const require = createRequire("C:/Users/Asus/AppData/Local/Temp/nk/package.json");
const { chromium } = require("C:/Users/Asus/AppData/Local/Temp/nk/node_modules/playwright");
const REPO = "C:/Users/Asus/Desktop/Keller/.claude/worktrees/agent-a928df954af89280c";
const OUT = "C:/Users/Asus/Nishkam/research/dft-242";
const keys = (process.argv[2] || "counter,c17").split(",");
const b = await chromium.launch({ channel: "msedge", headless: true });
const res = { browser: b.version(), runs: [] };
for (const key of keys) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  pg.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); else if (/cocotb|pyodide|icarus|chain/i.test(m.text())) errs.push("LOG " + m.text()); });
  pg.on("pageerror", (e) => errs.push("PAGEERROR " + e.message));
  await pg.goto("http://127.0.0.1:8052/studio.html?mock");
  const src = fs.readFileSync(`${REPO}/docs/validation/dft/designs/${key}.${key === "c17" ? "v" : "v"}`, "utf8");
  await pg.evaluate(([k, s]) => {
    localStorage.clear();
    localStorage.setItem("studio:project:v1:seedcleared", "1");
    localStorage.setItem("studio:project:v1", JSON.stringify({ name: k, files: { [k + ".v"]: s } }));
    localStorage.setItem("studio:opts", JSON.stringify({ dft: true, top: k }));
  }, [key, src]);
  await pg.reload(); await pg.waitForFunction(() => window.__studio);
  const t0 = Date.now();
  await pg.click("#runAll");
  const r = { key };
  try {
    await pg.waitForFunction(() => document.body.innerText.includes("Scan + ATPG (early) passed") || document.body.innerText.includes("Scan + ATPG (early) failed"), null, { timeout: 900000, polling: 500 });
    r.ms = Date.now() - t0;
    r.passed = await pg.evaluate(() => document.body.innerText.includes("Scan + ATPG (early) passed"));
    const txt = await pg.innerText("body");
    r.chainLine = (txt.match(/Chain check:[^\n]*/) || ["(none)"])[0];
    const sk = pg.getByText("Skip", { exact: true }); if (await sk.count()) await sk.first().click().catch(() => {});
    await pg.locator('[data-t="DFT"]').first().evaluate((el) => el.click());
    await pg.waitForFunction(() => document.body.innerText.includes("Fault coverage"), null, { timeout: 60000 });
    const t2 = await pg.innerText("body"); const i = t2.indexOf("Fault coverage"); r.dftView = t2.slice(i, i + 300);
    const btn = pg.getByText("Run chain test (early)");
    if (await btn.count()) { await btn.first().evaluate((el) => el.click()); await pg.waitForFunction(() => /Chain test (passed|failed|could not run)/.test(document.body.innerText), null, { timeout: 300000 }); const t3 = await pg.innerText("body"); const j = t3.indexOf("Chain test"); r.chainTest = t3.slice(j, j + 160); r.consoleDft = t3.split("\n").filter((x) => /cocotb|pyodide|icarus|chain/i.test(x)).slice(-12); }
    else r.chainTest = "no button (no flops or no clock)";
  } catch (e) { r.error = String(e).slice(0, 300); r.tail = (await pg.innerText("body")).slice(-600); }
  await pg.screenshot({ path: `${OUT}/dft-${key}-run-all.png`, fullPage: false });
  r.consoleErrors = errs;
  res.runs.push(r);
  console.log(JSON.stringify(r, null, 1));
  await pg.close();
}
await b.close();
fs.writeFileSync(`${OUT}/dft-browser-${keys.join("-")}.json`, JSON.stringify(res, null, 1));
