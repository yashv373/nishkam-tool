// the STA engine module in headless Edge on the Node-made routed files
const { chromium } = require("playwright-core");
(async () => {
  const br = await chromium.launch({ channel: "msedge", headless: true }), page = await br.newPage();
  await page.goto("http://127.0.0.1:8375/licenses.html");
  const r = await page.evaluate(async () => {
    const S = await import("/studio/engines/opensta.worker.js"), out = [];
    const t = async (f) => (await fetch("/_tmp375/" + f, { cache: "no-store" })).text();
    for (const c of ["nom_tt_025C_5v00", "nom_ff_n40C_5v50", "max_ff_n40C_5v50"]) {
      const x = await S.handle({ files: { "ibex_top.v": await t("ibex_top_cts.v"), "ibex_top.spef": await t(c.startsWith("max") ? "ibex_top_max.spef" : "ibex_top.spef") }, options: { top: "ibex_top", clockPort: "clk_i", periodNs: 50, inputDelayNs: 10, outputDelayNs: 10, loadPf: 0, uncertaintyNs: 0.1, propagated: true, corner: c } }, { log() {}, progress() {}, raw() {} });
      out.push(`${c} setup ${x.summary.setup_ws_ns} hold ${x.summary.hold_ws_ns}\n` + x.files["max.rpt"].slice(x.files["max.rpt"].search(/Startpoint/)).split("\n\n")[0].slice(0, 3000));
    }
    return out;
  });
  console.log(r.join("\n\n")); await br.close();
})();
