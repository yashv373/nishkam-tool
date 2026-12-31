// Edge run of the Studio scan chain test (section 27). Serve web/ on 127.0.0.1:8373, then: node chain-edge.cjs chain | stuck   (needs playwright-core)
const { chromium } = require("playwright-core");
const fs = require("fs");
const REPO = require("path").resolve(__dirname, "../../..").replace(/\\/g, "/");
const OUT = process.env.OUT || ".";
const IMG = REPO + "/docs/validation/img";
const DFT = () => (document.querySelector('.view[data-v="DFT"]').textContent.match(/(Chain test (passed|failed|could not run)|Running the chain)[^]*?(\.(?=Show|Test patterns)|(?=Show|Test patterns)|$)/) || [""])[0];
async function open(b, name, files, opts) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage(); pg.on("pageerror", (e) => console.log("PAGEERROR " + e.message));
  await pg.addInitScript(() => { const P = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) {
    if (m?.files?.["scan.v"] && window.__break) { const o = m.files["scan.v"]; const n = window.__breakFn(o); window.__diff = { before: o, after: n }; m = { ...m, files: { ...m.files, "scan.v": n } }; }
    return P.call(this, m, ...a); }; });
  await pg.goto("http://127.0.0.1:8373/studio.html?mock");
  await pg.evaluate(([n, f, o]) => { localStorage.clear(); localStorage.setItem("studio:project:v1:seedcleared", "1"); localStorage.setItem("studio:project:v1", JSON.stringify({ name: n, files: f })); localStorage.setItem("studio:opts", JSON.stringify(o)); localStorage.setItem("studio:guide", "1"); localStorage.setItem("studio:tour", "1"); }, [name, files, opts]);
  await pg.reload(); await pg.waitForFunction(() => window.__studio);
  return [ctx, pg];
}
async function atpg(pg) {
  await pg.click("#runAll");
  await pg.waitForFunction(() => /Scan \+ ATPG \(early\) (passed|failed)/.test(document.body.innerText), null, { timeout: 600000, polling: 250 });
  const sk = pg.getByText("Skip", { exact: true }); if (await sk.count()) await sk.first().click().catch(() => {});
  await pg.locator('[data-t="DFT"]').first().evaluate((el) => el.click());
  await pg.getByRole("button", { name: "Run chain test (early)" }).waitFor({ timeout: 60000 });
}
async function chain(pg) {
  const t0 = Date.now();
  await pg.getByRole("button", { name: "Run chain test (early)" }).evaluate((el) => el.click());
  await pg.waitForFunction(() => /Chain test (passed|failed|could not run)/.test(document.querySelector('.view[data-v="DFT"]').textContent), null, { timeout: 200000, polling: 250 });
  return [((Date.now() - t0) / 1000).toFixed(1), await pg.evaluate(DFT)];
}
(async () => {
  const b = await chromium.launch({ channel: "msedge", headless: true }); console.log("Edge", b.version());
  const part = process.argv[2];
  if (part === "chain") for (const key of ["counter", "acc"]) {
    const [ctx, pg] = await open(b, key, { [key + ".v"]: fs.readFileSync(`${REPO}/docs/validation/dft/designs/${key}.v`, "utf8") }, { dft: true, top: key });
    await atpg(pg);
    // original method: click while Run All is still going, then read only what is visible
    let [s, r] = await chain(pg); console.log(key, "during Run All", s, "s:", r);
    console.log(key, "visible text has result (old probe):", await pg.evaluate(() => /Chain test (passed|failed)/.test(document.body.innerText)), "active tab:", await pg.evaluate(() => document.querySelector(".view:not([hidden])")?.dataset.v));
    await pg.waitForFunction(() => !document.documentElement.dataset.nkBusy, null, { timeout: 400000, polling: 500 });
    await pg.locator('[data-t="DFT"]').first().evaluate((el) => el.click());
    await chain(pg); await pg.getByText(/^Chain test passed/).first().scrollIntoViewIfNeeded();
    await pg.evaluate(() => document.getElementById("firstRunOk")?.click()); await pg.screenshot({ path: `${IMG}/27-chain-${key}-pass.png` });
    await pg.getByRole("button", { name: "Show scan shift waveform" }).first().evaluate((el) => el.click()); await pg.waitForTimeout(6000);
    await pg.screenshot({ path: `${IMG}/27-chain-${key}-wave.png` });
    await pg.locator('[data-t="DFT"]').first().evaluate((el) => el.click());
    // broken chain: scan.v is altered on its way to the cocotb worker
    await pg.evaluate(() => { window.__break = true; window.__breakFn = (v) => { const m = [...v.matchAll(/scan_en \? (\S+) :/g)]; let i = 0; return v.replace(/scan_en \? (\S+) :/g, (x) => i++ === 2 ? `scan_en ? ${m[1][1]} :` : x); }; });
    [s, r] = await chain(pg); console.log(key, "broken (third flop fed from the first link source, one flop skipped)", s, "s:", r);
    await pg.evaluate(() => document.getElementById("firstRunOk")?.click()); await pg.screenshot({ path: `${IMG}/27-chain-${key}-broken.png` });
    const d = await pg.evaluate(() => window.__diff); console.log(d.before === d.after ? "NOT CHANGED\n" + d.before : "changed");
    fs.writeFileSync(`${OUT}/${key}-scan.v`, d.before);
    await ctx.close();
  }
  if (part === "stuck") {
    const [ctx, pg] = await open(b, "stuck", { "c.v": "module c (input a, output y);\n assign y = a;\nendmodule\n", "test_c.py": "import cocotb\n@cocotb.test()\nasync def spins(dut):\n    while True:\n        pass\n" }, { top: "c" });
    const t0 = Date.now(); await pg.evaluate(() => document.getElementById("cocoRun").click());
    await pg.waitForFunction(() => /ERROR:.*The Python tests did not finish|passed, \d+ failed/.test(document.body.innerText), null, { timeout: 200000, polling: 500 });
    console.log("stuck: message after", ((Date.now() - t0) / 1000).toFixed(1), "s:", (await pg.innerText("body")).match(/ERROR: [^\n]*/)?.[0]);
    await pg.evaluate(() => document.getElementById("firstRunOk")?.click()); await pg.screenshot({ path: `${IMG}/27-chain-stuck.png` });
    // the next run starts a fresh worker; two runs started together must not read each other's test state
    const res = await pg.evaluate(async () => {
      const { run } = await import("/studio/engines/cocotb.js");
      const DUT = "module c (input clk, output reg [7:0] q); initial q=0; always @(posedge clk) q<=q+1; endmodule\n";
      const T = (n, off) => "import cocotb\nfrom cocotb.clock import Clock\nfrom cocotb.triggers import ClockCycles, FallingEdge\n" + [1, 2, 3].map((i) => `@cocotb.test()\nasync def t${i}(dut):\n    cocotb.start_soon(Clock(dut.clk,10,units="ns").start())\n    await ClockCycles(dut.clk,${n * i})\n    await FallingEdge(dut.clk)\n    assert dut.q.value==${off}+${n * i}, int(dut.q.value)\n`).join("");
      const go = (n, off) => run({ files: { "c.v": DUT, "test_c.py": T(n, off) } }).then((r) => r.summary.tests.map((t) => t.status).join(","), (e) => "ERR " + e.message);
      return Promise.all([go(3, 0), go(5, 1)]);
    });
    const q = await pg.evaluate(async () => {
      const { run } = await import("/studio/engines/cocotb.js");
      const files = { "c.v": "module c (input a, output y); assign y = a; endmodule", "test_c.py": "import cocotb\n@cocotb.test()\nasync def s(dut):\n    while True:\n        pass\n" };
      const first = run({ files, options: { timeoutMs: 15000 } }).catch((e) => e.message), ac = new AbortController();
      const t0 = performance.now(), second = run({ files, signal: ac.signal }).catch((e) => e.name); setTimeout(() => ac.abort(), 1000);
      const s = [await second, Math.round(performance.now() - t0)]; return [...s, await first];
    });
    console.log("stop while queued [result, ms, the running one]:", JSON.stringify(q));
    console.log("two runs together (expect pass x3, then fail x3):", JSON.stringify(res));
    await ctx.close();
  }
  await b.close();
})();
