// node compare.test.mjs : the compare and report part of run.mjs on saved logs of earlier runs (no engine, no Docker).
// Logs kept outside the repo (nishkam_379, nishkam_378) are used when present and reported as skipped when not.
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import * as C from "./compare.mjs";

// a missing or non-numeric value is "missing", never a match
for (const bad of [undefined, null, "", "  ", "n/a", "INF", "-", NaN, Infinity, {}, [], true, "12abc"]) {
  assert.equal(C.num(bad), null, "num " + String(bad));
  for (const k of ["count", "violation", "slack"]) {
    assert.equal(C.verdict(k, bad, 0), "missing"); assert.equal(C.verdict(k, 0, bad), "missing"); assert.equal(C.verdict(k, bad, bad), "missing");
  }
}
assert.equal(C.num("\u22121.5"), -1.5);                       // Studio's minus sign
assert.equal(C.verdict("violation", 1, 0), "differs");        // violations are never "close"
assert.equal(C.verdict("violation", 0, 0), "identical");
assert.equal(C.verdict("count", 101, 100), "close");
assert.equal(C.verdict("count", 104, 100), "differs");
assert.equal(C.verdict("slack", 1.0, 1.4, 50), "close");      // 1 % of 50 ns
assert.equal(C.verdict("slack", -0.01, 0.01, 130), "differs");  // met against missed
assert.equal(C.verdict("hold", 0.3, -0.9, 130), "differs");
assert.equal(C.verdict("hold", 1.0, 1.4, 130), "differs");     // hold does not scale with the period
assert.equal(C.verdict("hold", 1.0, 1.04, 130), "close");
assert.equal(C.judgeCheck([[undefined, 1], [undefined, 2]]).valid, false);   // a judge that failed must not validate itself
assert.equal(C.judgeCheck([]).valid, false);
assert.equal(C.judgeCheck([[1.001, 1], [-2, -2]]).valid, true);
assert.equal(C.judgeCheck([[1.02, 1]]).valid, false);
assert.equal(C.verdict("slack", -0.4, 0.1, 24), "differs");
assert.equal(C.verdict("area", 0, 0), "identical");
assert.throws(() => C.verdict("typo", 1, 1));

// cause: inherited when Studio's step on native's own input gives native's number; own when it does not; not known without a swap
const row = (swap) => ({ stage: "step dpl", metric: "m", kind: "count", studio: 200, nativeB: 100, nativeA: 100, ...(swap === undefined ? {} : { swap }) });
assert.deepEqual(C.judgeRows([row(100), row(200), row(undefined), row(null)], 24).map((r) => r.cause), ["inherited", "own", "not known", "not known"]);
const synth = C.judgeRows([{ stage: "synthesis", metric: "cells", kind: "count", studio: 10, nativeB: null, nativeA: 20 }], 24)[0];
assert.equal(synth.verdict, "differs"); assert.match(synth.cause, /own/);

// the report: empty sides never show as agreement
const md = C.report({ design: "x", periodNs: 24, rows: [{ stage: "synthesis", metric: "cells", kind: "count" }, { stage: "step gpl", metric: "HPWL um", kind: "length", studio: 5, nativeB: null, nativeA: undefined }] });
assert.match(md, /identical 0, close 0, differs 0, missing 2/);
assert.match(md, /First synthesis metric[^\n]*\*\* synthesis, cells/);
assert.match(md, /First layout metric[^\n]*\*\* step gpl, HPWL um/);
assert.ok(!/\| (identical|close) \|/.test(md));

// parsers on saved files
const here = (f) => new URL(f, import.meta.url);
const raw = C.parseRaw(readFileSync(here("../ibex-375/edge2/console.txt"), "utf8"));
assert.equal(raw.magicDrc, 0); assert.equal(raw.lvsMatch, 1);
assert.deepEqual([C.parseRaw("").drtErrors, C.parseRaw("").magicDrc, C.parseRaw("").lvsMatch], [null, null, null]);
// no console line (the page's log lags): the last "Final result:" of the tool log decides (#383)
const fr = (x) => `Final result: \n${x}\n.\nLogging to file "/w/out.txt" disabled\n`;
assert.equal(C.parseRaw(fr("Circuits match uniquely.")).lvsMatch, 1);
assert.equal(C.parseRaw(fr("Top level cell failed pin matching.")).lvsMatch, 0);
assert.equal(C.parseRaw(fr("Top level cell failed pin matching.") + fr("Circuits match uniquely.")).lvsMatch, 1);
assert.equal(C.parseRaw(fr("Circuits match uniquely.") + "LVS: MISMATCH; devices 1,2").lvsMatch, 0);
assert.equal(C.parseSpef(""), null);
// #383: clock skew without the uncertainty, latency of that pair (no report_clock_latency -corner in this OpenSTA); login lines off command output
assert.deepEqual(C.skewPair("Clock clk\n   1.07 source latency _423_/CLK ^\n  -1.03 target latency _428_/CLK ^\n   0.10 clock uncertainty\n   0.00 CRPR\n--------------\n   0.14 setup skew\n"), { skew: 0.04, latency_worst_skew_pair: 1.07 });
assert.deepEqual(C.skewPair(""), { skew: null, latency_worst_skew_pair: null });
assert.equal(C.noLoginLines("[INFO] Final PATH variable: /a:/b\n[INFO] Final PYTHONPATH variable: /c\nYosys 0.64\n"), "Yosys 0.64\n");
let skipped = 0;
const ext = (f, fn) => (existsSync(f) ? fn(readFileSync(f, "utf8")) : (skipped++, console.log("skipped, not on this machine:", f)));
const D = (await import("node:os")).homedir() + "/eda/designs";
ext(`${D}/nishkam_378/ll/gf180mcuD/runs/run/final/spef/nom/shreg4.nom.spef`, (t) => { const s = C.parseSpef(t); assert.ok(s.capPf > 0 && s.resOhm > 0 && s.nets > 0, JSON.stringify(s)); });
ext(`${D}/nishkam_378/ll/gf180mcuD/runs/run/final/nl/shreg4.nl.v`, (t) => assert.ok(Object.keys(C.netlistCells(t)).some((k) => k.startsWith("dff"))));
ext(`${D}/nishkam_379/ibex/studio/ibex_top_place.v`, (t) => assert.ok(Object.values(C.netlistCells(t)).reduce((a, b) => a + b, 0) > 10000));
ext(`${D}/nishkam_379/ibex/studio/ibex_top_maybe_cts.def`, (t) => {
  const d = C.parseDef(t);
  assert.deepEqual(d.die, [0, 0, 1000, 1000]); assert.ok(d.rows > 100 && d.taps > 100 && d.logic > 10000 && Object.keys(d.pdn).length >= 2, JSON.stringify([d.rows, d.taps, d.logic, d.pdn]));
  const p = C.positions(d, d); assert.equal(p.sameShare, 1); assert.equal(p.meanDistUm, 0);
});
assert.deepEqual(C.gdsCounts({ structs: new Map([["t", { polys: [], refs: [{ name: "a", cols: 2, rows: 3 }] }], ["a", { polys: [{ l: 1, d: 0 }], refs: [] }]]) }), { layers: { "1/0": 6 }, cells: { a: 6 } });
console.log(`compare.test.mjs: ok${skipped ? ` (${skipped} file checks skipped)` : ""}`);
