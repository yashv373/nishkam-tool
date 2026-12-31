// node --import ./docs/validation/logs/resize-379/peak.mjs <script> : at exit, the process peak and the largest heap each WebAssembly module reached (by module size).
const mems = [];
const real = WebAssembly.instantiate, seen = (bytes, r, imp) => { const i = r.instance || r; const m = [...Object.values(i.exports), ...Object.values(imp || {}).flatMap((o) => Object.values(o))].find((x) => x instanceof WebAssembly.Memory); if (m) mems.push([bytes, m]); return r; };   // pthread builds import their memory
WebAssembly.instantiate = async (src, imp) => seen(src?.byteLength ?? 0, await real(src, imp), imp);
const realI = WebAssembly.Instance;
WebAssembly.Instance = new Proxy(realI, { construct(T, a) { const i = new T(...a); seen(0, i, a[1]); return i; } });
const t0 = Date.now();
process.on("exit", () => {
  const by = {};
  for (const [b, m] of mems) { const mb = Math.round(m.buffer.byteLength / 1048576); by[b] = Math.max(by[b] || 0, mb); }
  process.stdout.write(`@@PEAK wall ${((Date.now() - t0) / 1000).toFixed(0)} s, process ${Math.round(process.resourceUsage().maxRSS / 1024)} MB, wasm heaps (module bytes: MB) ${JSON.stringify(by)}\n`);
});
