/* Historial de precios para el análisis de riesgo de la cartera.
   Corre una vez por día en GitHub Actions y deja <carpeta>/historial.json con un índice diario en USD MEP por activo.
   Uso: node scripts/historial.mjs <carpeta>   (la carpeta conserva propio.json, los cierres que guarda Calcu)
   Fuentes: data912 (acciones, CEDEAR y bonos en pesos) ArgentinaDatos (dólar MEP) y Binance (Bitcoin y Ethereum). */
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { BONOS, flujoDe, nd } from '../src/lib/motor.js';

const DIR = process.argv[2] || 'public/datos', RUEDAS = 760, MIN = 60, MIN_PROPIO = 120;
const UA = { 'User-Agent': 'CalcuCreva/1.0 (+https://creva-sa.github.io/Calcu/)' };
const espera = ms => new Promise(r => setTimeout(r, ms));
async function trae(u, n = 3) { for (let i = 1; ; i++) try { const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('respondió ' + r.status); return await r.json(); } catch (e) { if (i >= n) throw e; await espera(1500 * i); } }

/* Pagos de los soberanos (interés y amortización cada 100 VN), incluidos los anteriores al catálogo de Calcu */
const PREV = { 30: [['2024-07-09', 4], ['2025-01-09', 8], ['2025-07-09', 8], ['2026-01-09', 8]], 29: [['2025-01-09', 10], ['2025-07-09', 10], ['2026-01-09', 10]], 46: ['2025-01-09', '2025-07-09', '2026-01-09'].map(d => [d, 100 / 44]) };
function pagos(t) {
  const o = BONOS[t]; if (!o) return [];
  const prev = /^(AL|GD)/.test(t) ? PREV[t.slice(2)] || [] : [], cupon = Array.isArray(o.cupon) ? [['2000-01-01', o.cupon[0][1]], ...o.cupon] : o.cupon;
  return flujoDe({ ...o, cupon, resid: 100, amort: o.amort ? [...prev, ...o.amort] : undefined, desde: '2023-01-09' }).map(x => [nd(x[0]), x[1] + x[2]]);
}

/* Precio en pesos -> índice en USD MEP, con los pagos de los bonos reinvertidos y sin saltos por cambio de ratio */
export function indice(t, filas, mep, tipo) {
  const P = filas.filter(x => x.c > 0 && mep(x.date) > 0).map(x => ({ d: nd(x.date), f: x.date, p: x.c / mep(x.date) }));
  if (P.length < 2) return null;
  /* Errores de carga: un salto grande que se revierte en la rueda siguiente */
  const pico = tipo == 'ced' ? .12 : .22;
  for (let i = 1; i < P.length - 1; i++) { const a = Math.log(P[i].p / P[i - 1].p), b = Math.log(P[i + 1].p / P[i].p); if (Math.abs(a) > pico && Math.abs(a + b) < .08) P[i].p = P[i - 1].p; }
  const r = P.map((x, i) => i ? x.p / P[i - 1].p - 1 : 0), aj = [];
  if (tipo == 'bono') for (const [d, m] of pagos(t)) {
    let k = -1; for (let i = 1; i < P.length; i++) if (P[i].d >= d - 5 && P[i].d <= d + 1 && (k < 0 || r[i] < r[k])) k = i;
    /* precios cada 100 VN originales: el pago se suma en la rueda del corte de cupón */
    if (k > 0) { r[k] += m / P[k - 1].p; aj.push([P[k].f, +(m / P[k - 1].p).toFixed(4), +r[k].toFixed(4)]); }
  }
  /* Cambios de ratio, splits y dividendos en acciones: saltos demasiado grandes para ser un movimiento de mercado */
  const [baja, sube] = tipo == 'ced' ? [-.45, .8] : tipo == 'acc' ? [-.45, .6] : [-.7, 2]; let v = 1, saltos = 0;
  const out = P.map((x, i) => { let q = r[i]; if (q > sube || q < baja) { q = 0; saltos++; } v *= 1 + q; return [x.f, v]; });
  return { out, aj, saltos };
}

async function main() {
  mkdirSync(DIR, { recursive: true });
  const M = new Map((await trae('https://api.argentinadatos.com/v1/cotizaciones/dolares/bolsa')).filter(x => x.venta > 0).map(x => [x.fecha, x.venta]));
  const mep = f => { let n = Date.parse(f); for (let i = 0; i < 6; i++, n -= 864e5) { const v = M.get(new Date(n).toISOString().slice(0, 10)); if (v) return v; } return NaN; };
  const L = {}; for (const [k, u] of [['acc', 'arg_stocks'], ['ced', 'arg_cedears'], ['bono', 'arg_bonds'], ['on', 'arg_corp'], ['let', 'arg_notes']]) L[k] = (await trae('https://data912.com/live/' + u)).filter(x => x.c > 0);
  const ult = M.get([...M.keys()].sort().at(-1));
  /* Se descartan las especies en dólares (D, C) cuando existe la especie en pesos */
  const enPesos = l => { const m = new Map(l.map(x => [x.symbol, x.c])); return l.filter(x => { const b = m.get(x.symbol.slice(0, -1)); return !(/[DCB]$/.test(x.symbol) && b && b / x.c > ult * .5); }).map(x => x.symbol); };
  const base = await trae('https://data912.com/historical/stocks/GGAL'), cal = base.map(x => x.date).slice(-RUEDAS), pos = new Map(cal.map((d, i) => [d, i]));
  const tareas = [['acc', 'stocks'], ['ced', 'cedears'], ['bono', 'bonds']].flatMap(([k, ruta]) => enPesos(L[k]).map(t => [t, k, ruta]));
  const s = {}, est = { sinHistorial: [], error: [], saltos: {}, cupones: {} };
  const pone = (t, out) => { const a = Array(cal.length).fill(null); let n = 0; for (const [f, v] of out) { const i = pos.get(f); if (i != null) { a[i] = v; n++; } } if (n < MIN) return false; const u = a.findLast(x => x); s[t] = a.map(x => x == null ? null : +(x / u * 1000).toPrecision(5)); return true; };
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < tareas.length) {
      const [t, k, ruta] = tareas[i++];
      try {
        const j = await trae(`https://data912.com/historical/${ruta}/${encodeURIComponent(t)}`, 2); if (!Array.isArray(j)) { est.sinHistorial.push(t); continue; }
        const r = indice(t, j.filter(x => x.date >= cal[0]), mep, k); if (!r || !pone(t, r.out)) { est.sinHistorial.push(t); continue; }
        if (r.saltos) est.saltos[t] = r.saltos; if (r.aj.length) est.cupones[t] = r.aj;
      } catch (e) { est.error.push(t + ': ' + e.message); }
      await espera(120);
    }
  }));
  /* Cripto en dólares, sobre el mismo calendario */
  for (const [t, par] of [['BTC', 'BTCUSDT'], ['ETH', 'ETHUSDT']]) try {
    const v = f => trae(`https://data-api.binance.vision/api/v3/klines?symbol=${par}&interval=1d&limit=1000&startTime=${f}`), t0 = Date.parse(cal[0]), j = [...await v(t0), ...await v(t0 + 1000 * 864e5)]; pone(t, j.map(x => [new Date(x[0]).toISOString().slice(0, 10), +x[4]]));
  } catch (e) { est.error.push(t + ': ' + e.message); }
  /* ETF de referencia para el comparativo de la cartera: precios en dólares con dividendos (Yahoo, cierre ajustado) */
  const ref = {};
  for (const t of ['SPY', 'QQQ', 'SMH', 'XLF', 'XLV']) try {
    const rq = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${t}?range=5y&interval=1d&includePrePost=false&events=div`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CalcuCreva/1.0; +https://creva-sa.github.io/Calcu/)' }, signal: AbortSignal.timeout(20000) }); if (!rq.ok) throw Error('respondió ' + rq.status); const j = (await rq.json()).chart.result[0], off = (j.meta.gmtoffset || 0) * 1000;
    const v = j.indicators.adjclose?.[0]?.adjclose || j.indicators.quote[0].close, m = new Map(j.timestamp.map((x, i) => [new Date(x * 1000 + off).toISOString().slice(0, 10), v[i]]).filter(x => x[1] > 0));
    /* sobre el calendario de BYMA: si ese día no operó Wall Street, queda el último cierre */
    let u = null; const a = cal.map(f => { const x = m.get(f); if (x) u = x; return u == null ? null : +u.toPrecision(7); });
    if (a.filter(Boolean).length < MIN) throw Error('pocos datos'); ref[t] = a;
  } catch (e) { est.error.push('Referencia ' + t + ': ' + e.message); }
  /* Lo que data912 no tiene (ON, letras, algunos CEDEAR y bonos): Calcu guarda el cierre en dólares de cada día y lo usa cuando junta MIN_PROPIO ruedas */
  let pr = {}; try { pr = JSON.parse(readFileSync(DIR + '/propio.json')); } catch { /* primera vez */ }
  /* Solo se guarda si el panel es de la última rueda del calendario o de una posterior */
  const dia = new Date(Date.now() - 3 * 36e5), hoy = dia.toISOString().slice(0, 10), fer = await trae('https://api.argentinadatos.com/v1/feriados/' + hoy.slice(0, 4)).catch(() => []), habil = !fer.some(x => x.fecha == hoy) && dia.getUTCDay() % 6 > 0 && dia.getUTCHours() >= 17, guarda = (t, v) => { (pr[t] ??= {})[hoy] = +v.toPrecision(6); };
  let nuevos = 0; const falta = new Set(est.sinHistorial);
  if (habil) {
    for (const x of L.on) if (/D$/.test(x.symbol) && x.v > 0) { guarda(x.symbol.slice(0, -1) + 'O', x.c); nuevos++; }
    for (const k of ['ced', 'acc', 'bono', 'let']) { const enP = new Set(enPesos(L[k])); for (const x of L[k]) if (x.v > 0 && enP.has(x.symbol) && (k == 'let' || falta.has(x.symbol)) && !s[x.symbol]) { guarda(x.symbol, x.c / mep(hoy)); nuevos++; } }
  }
  const tipoDe = new Map(['ced', 'acc', 'bono'].flatMap(k => L[k].map(x => [x.symbol, k]))); let maduras = 0;
  for (const t in pr) { const f = Object.entries(pr[t]).sort().filter(x => x[0] >= cal[0]); pr[t] = Object.fromEntries(f); if (!f.length) { delete pr[t]; continue; } if (f.length < MIN_PROPIO || s[t]) continue; const r = indice(t, f.map(([date, c]) => ({ date, c })), () => 1, tipoDe.get(t)); if (r && pone(t, r.out)) maduras++; }
  if (Object.keys(s).length < 100) throw Error('Historial incompleto: ' + Object.keys(s).length + ' activos');
  writeFileSync(DIR + '/propio.json', JSON.stringify(pr));
  writeFileSync(DIR + '/historial.json', JSON.stringify({ gen: new Date().toISOString(), f: cal, mep: cal.map(mep), s, ref }));
  writeFileSync(DIR + '/estado.json', JSON.stringify(est, null, 1));
  console.log(`Activos con historial: ${Object.keys(s).length} · sin historial: ${est.sinHistorial.length} · errores: ${est.error.length} · cierres propios guardados hoy: ${nuevos} · series propias en uso: ${maduras} · referencias: ${Object.keys(ref).join(', ') || 'ninguna'} · última rueda ${cal.at(-1)}`);
}
if (process.argv[1]?.endsWith('historial.mjs')) await main();
