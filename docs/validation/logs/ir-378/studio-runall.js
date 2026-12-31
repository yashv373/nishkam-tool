// node studio-runall.js <outdir> <pdk> <die um> [tiny8] : Run All in Edge on the counter example (or the squeeze-tiny8 demo), saving the routed
// DEF, the SDC given to Routing and Studio's IR drop, so LibreLane's step can be run on the same layout
const { chromium } = require('playwright-core');
(async () => {
  const [out, pdk, die, tiny] = process.argv.slice(2), errs = [];
  const b = await chromium.launch({ channel: 'msedge' });
  const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await pg.addInitScript(() => { const W = window.Worker; window.Worker = class extends W {
    constructor(u, o) { super(u, o); this.addEventListener('message', ({ data }) => { const r = data.result; if (r?.summary?.irDrop) { window.__ir = r.summary.irDrop; for (const [k, v] of Object.entries(r.files)) if (/_route\.def$/.test(k)) window.__def = typeof v === 'string' ? v : new TextDecoder().decode(v); } }); }
    postMessage(m, t) { const s = m?.files?.['constraints.sdc']; if (s && m.options?.mode !== 'place') window.__sdc = typeof s === 'string' ? s : new TextDecoder().decode(s); return super.postMessage(m, t); } }; });
  pg.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ' ' + m.text() + ' @ ' + (m.location().url || '')); });
  pg.on('pageerror', (e) => errs.push('pageerror ' + e));
  await pg.goto('http://127.0.0.1:8378/studio.html?mock'); await pg.waitForSelector('#nav .stage', { timeout: 30000 }); await pg.waitForTimeout(2000);
  const skip = pg.getByRole('button', { name: 'Skip', exact: true }); if (await skip.count()) await skip.click();
  if (tiny) { await pg.goto('http://127.0.0.1:8378/studio.html?mock#demo=squeeze-tiny8'); await pg.reload(); await pg.waitForSelector('#nav .stage'); await pg.waitForTimeout(3000); if (await skip.count()) await skip.click(); }
  else { await pg.getByRole('button', { name: /^Examples/ }).first().click(); await pg.waitForTimeout(500);
    await pg.locator('button, [role=menuitem]', { hasText: /^counter\s*(A 4-bit|$)/ }).first().click(); await pg.waitForTimeout(1500); }
  await pg.selectOption('#pdk', pdk); await pg.waitForTimeout(1500);
  for (const k of ['dieW', 'dieH']) await pg.evaluate(([k, v]) => { const i = document.querySelector('#propsBody .fld[data-k="' + k + '"] input'); if (i) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); } }, [k, die]);
  console.log('die fields', await pg.$$eval('#propsBody .fld[data-k="dieW"] input, #propsBody .fld[data-k="dieH"] input', (e) => e.map((x) => x.value)));
  await pg.click('#runAll'); await pg.waitForTimeout(3000);
  await pg.waitForFunction(() => document.getElementById('runAll').textContent.trim() === 'Run All', null, { timeout: 900000, polling: 2000 });
  await pg.waitForTimeout(3000);
  console.log('stages', JSON.stringify(await pg.$$eval('#nav .stage', (e) => e.filter((x) => x.offsetParent).map((x) => x.innerText.replace(/\s+/g, ' ').trim() + ' [' + x.className + ']'))));
  await pg.screenshot({ path: `${out}/studio-${pdk}-end.png` });
  const rep = pg.locator('#nav .stage', { hasText: 'Reports' }).first();
  if (await rep.count()) { await rep.click(); await pg.waitForTimeout(1500); await pg.screenshot({ path: `${out}/studio-${pdk}-reports.png` });
    const note = pg.getByText(/Same result as LibreLane 3\.0\.2 on the same layout/).first(); await note.scrollIntoViewIfNeeded(); console.log("note visible", await note.isVisible()); await pg.screenshot({ path: `${out}/studio-${pdk}-ir.png` }); const t = await pg.evaluate(() => document.body.innerText); console.log(t.split('\n').filter((l) => /IR drop|Ground bounce|PDNSim|DRC|LVS|wire|via|slack|power/i.test(l)).slice(0, 40).join('\n')); }
  const got = await pg.evaluate(() => ({ def: window.__def, sdc: window.__sdc, ir: window.__ir }));
  const fs = require('fs'); if (got.def) { fs.writeFileSync(`${out}/${pdk}${tiny ? '-tiny8' : ''}_route.def`, got.def); fs.writeFileSync(`${out}/${pdk}${tiny ? '-tiny8' : ''}.sdc`, got.sdc || ''); }
  console.log('IR', JSON.stringify(got.ir));
  const msg = pg.getByText(/^Messages/).first();
  if (await msg.count()) { const before = await pg.evaluate(() => document.body.innerText); await msg.click(); await pg.waitForTimeout(800); const after = await pg.evaluate(() => document.body.innerText); console.log('MESSAGES', after.split('\n').filter((l) => !before.includes(l)).join(' || ').slice(0, 900)); await pg.screenshot({ path: `${out}/studio-${pdk}-messages.png` }); }
  console.log('console', errs.length); errs.forEach((e) => console.log(' ', e.slice(0, 250)));
  await b.close();
})();
