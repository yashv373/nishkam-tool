// node cmp.mjs <wasm dir> <outdir> : run the nine native Tcl scripts' equivalent through a WebAssembly sta build, save full output
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const H = "C:/Users/me/eda/designs/nishkam_375/sta", [dir, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const sta = pathToFileURL(dir + "/");
const create = (await import(new URL("sta.js", sta).href)).default;
for (const pvt of (process.env.PVT || "tt_025C_5v00 ss_125C_4v50 ff_n40C_5v50").split(" ")) for (const rc of ["nom", "min", "max"]) {
  const c = `${rc}_${pvt}`, lines = [], say = (s) => lines.push(s);
  const mod = await create({ print: say, printErr: say, locateFile: (f) => new URL(f, sta).href });
  const tcl = readFileSync(`${H}/${c}.tcl`, "utf8").replace(/\nexit\n$/, "\n").replaceAll("/foss/designs/nishkam_375/sta/", "/w/");
  mod.FS.mkdirTree("/w");
  for (const f of new Set([...tcl.matchAll(/\/w\/([\w.]+)/g)].map((m) => m[1]))) mod.FS.writeFile("/w/" + f, readFileSync(`${H}/${f}`));
  mod.FS.writeFile("/w/run.tcl", tcl);
  let r = "ok"; const t = Date.now(); try { mod.callMain(["/w/run.tcl"]); } catch (e) { if (e?.status === undefined) r = "CRASH " + (e?.message || e); }
  writeFileSync(`${out}/${c}.log`, lines.join("\n") + "\n");
  console.log(c, r, lines.filter((l) => /^worst slack/.test(l)).join(" "), ((Date.now() - t) / 1000).toFixed(0) + "s");
}
process.exit(0);
