/* Fuentes de precios, cotizaciones y catálogo de bonos y ON */
import { nd, separar, flujoDe, BONOS, ONS } from './motor.js';
import { S, D, EST, R, FER, PUB, graba, avisa } from './store.js';
import { FOTO } from './foto.js';
import { hoy } from './util.js';

export const FUENTES = [
  ['letras', 'data912 · letras', 'https://data912.com/live/arg_notes', 'Precios de LECAP y demás letras'],
  ['bonos', 'data912 · bonos', 'https://data912.com/live/arg_bonds', 'Precios de bonos y BONCAP'],
  ['ons', 'data912 · ON', 'https://data912.com/live/arg_corp', 'Precios de obligaciones negociables'],
  ['acc', 'data912 · acciones', 'https://data912.com/live/arg_stocks', 'Precios de acciones argentinas (panel completo)'],
  ['ced', 'data912 · CEDEAR', 'https://data912.com/live/arg_cedears', 'Precios de todos los CEDEAR'],
  ['dolar', 'DolarApi', 'https://dolarapi.com/v1/dolares', 'Oficial, MEP, CCL y mayorista'],
  ['argd', 'ArgentinaDatos · letras', 'https://api.argentinadatos.com/v1/finanzas/letras', 'Letras vigentes y precio de respaldo'],
  ['fer', 'ArgentinaDatos · feriados', 'https://api.argentinadatos.com/v1/feriados/', 'Feriados para la liquidación a 24 h'],
  ['onb', 'BYMA · fichas de ON', './datos/on-byma.json', 'Condiciones de emisión de ON (ficha técnica de BYMA)'],
  ['rend', 'rendimientos.co', 'https://rendimientos.co/api/config', 'Flujos de bonos y ON que no están en el catálogo']];
export const CASAS = { bolsa: 'MEP', contadoconliqui: 'CCL', oficial: 'oficial minorista', mayorista: 'mayorista' };

async function trae(u) { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(u, { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw Error('respondió ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
/* Precios y dólar: cada minuto. Condiciones de emisión y feriados: cada 15 minutos */
export const CADA = { precios: 60e3, catalogo: 15 * 60e3 };
const CAT = ['argd', 'rend', 'fer', 'onb'];
let ultCat = 0;
export async function actualiza() {
  if (R.andando || PUB) return; R.andando = true; avisa(); let bien = 0;
  const todo = Date.now() - ultCat > CADA.catalogo - 5e3; if (todo) ultCat = Date.now();
  await Promise.all(FUENTES.filter(([id]) => todo || !CAT.includes(id)).map(async ([id, , u]) => {
    try {
      let n = 0;
      if (id == 'fer') { const a = new Date().getFullYear(), l = (await Promise.all([a, a + 1].map(x => trae(u + x)))).flat(); FER.clear(); FOTO.fer.forEach(x => FER.add(x)); l.forEach(x => FER.add(x.fecha)); graba('calcu.fer', [...FER]); n = l.length; }
      else {
        const j = await trae(u);
        if (id == 'dolar') { D.dolx = {}; for (const x of j) { if (x.venta > 0) D.dol[x.casa] = x.venta; D.dolx[x.casa] = { n: x.nombre, c: x.compra, v: x.venta, f: x.fechaActualizacion }; } n = j.length; }
        else if (id == 'argd') { D.argd = j.letras || []; n = D.argd.length; }
        else if (id == 'onb') { D.onb = { on: j.on || {}, otras: j.otras || {}, gen: j.gen }; n = Object.keys(D.onb.on).length; }
        else if (id == 'rend') { D.rend = { soberanos: j.soberanos || {}, ons: j.ons || {}, letras: j.lecaps?.letras || [] }; n = Object.keys(D.rend.soberanos).length + Object.keys(D.rend.ons).length; }
        else { if (!Array.isArray(j) || !j.length) throw Error('no trajo datos'); for (const x of j) D.q[x.symbol] = { c: +x.c, b: +x.px_bid, a: +x.px_ask, v: +x.v, p: +x.pct_change, g: id }; n = j.length; bien++; }
      }
      EST[id] = { ok: 1, n, t: Date.now() };
    } catch (e) { EST[id] = { ok: 0, e: e.name == 'AbortError' ? 'no respondió en 15 segundos' : navigator.onLine === false ? 'sin conexión a internet' : e.message == 'Failed to fetch' ? 'no se pudo conectar' : e.message }; }
  }));
  if (bien) { D.ts = Date.now(); D.foto = false; }
  graba('calcu.datos', D); R.andando = false; avisa();
}
const fh = t => new Date(t).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
export const selloTxt = () => PUB ? `Precios del ${fh(FOTO.ts)} (ON: ${fh(FOTO.tsOn)}) · data912 y DolarApi. Se renuevan cada vez que se publica una versión nueva de la página.` : R.andando && D.foto ? 'Trayendo los precios de hoy…' : D.foto ? `Precios guardados del ${fh(FOTO.ts)}: no se pudieron traer los de hoy. Se vuelve a intentar cada minuto.` : `Precios del ${fh(D.ts)} · data912 y DolarApi · se actualizan solos cada minuto.`;
export const precio = t => { const q = D.q[t]; if (!q) return NaN; const x = S.base == 'a' ? q.a || q.c : S.base == 'b' ? q.b || q.c : q.c || q.a; return x > 0 ? x : NaN; };
export const tcRef = () => S.tc ?? D.dol[S.casa] ?? NaN;

/* descarta cronogramas cuya tasa implícita salta de un período a otro */
const parejo = fl => { let r = 100; const t = fl.map(x => { const i = x[1] / r; r -= x[2]; return i; }).slice(1); return t.length < 2 || Math.max(...t) < 1.5 * Math.min(...t); };
/* Catálogo: condiciones de emisión + flujos de rendimientos.co + instrumentos propios */
export function catalogo(g) {
  const base = g == 'on' ? ONS : BONOS, o = {}; for (const k in base) o[k] = { ...base[k], src: 'condiciones de emisión' };
  const r = g == 'on' ? D.rend?.ons : D.rend?.soberanos;
  /* ON: BYMA es la referencia. Un flujo de rendimientos.co se usa solo si su vencimiento coincide con el de la ficha de BYMA (hasta 4 días de diferencia, por el corrimiento a día hábil) */
  const by = g == 'on' ? D.onb?.on || {} : {};
  for (const k in r || {}) { const x = r[k], t = (g == 'on' && x.ticker_d912 ? x.ticker_d912.replace(/D$/, '') : k); if (o[t] || !Array.isArray(x.flujos)) continue; if (by[t] && x.vencimiento && Math.abs(Date.parse(x.vencimiento.slice(0, 10)) - Date.parse(by[t].vto)) > 4 * 864e5) continue; const fl = separar(x.flujos); if (fl && parejo(fl)) o[t] = { n: x.nombre || t, vto: x.vencimiento, fl, src: 'rendimientos.co', ars: x.flujos && g == 'on' ? t + 'O' : t }; }
  for (const t in by) if (!o[t]) { const x = by[t]; o[t] = { n: x.n, vto: x.vto, cupon: x.cupon, frec: x.frec || 1, desde: x.emi, base: 360, sup: x.sup, src: 'ficha técnica de BYMA' + (x.nota ? ' · corregida: ' + x.nota : '') + (x.sup ? " · BYMA no informa la frecuencia de pago: se supone semestral" : ""), byma: 1 }; }
  for (const k in S.propios) if (S.propios[k].g == g) o[k] = { ...S.propios[k], src: 'cargado por vos' };
  const t = nd(hoy()); for (const k in o) if (nd(o[k].vto) <= t && !S.propios[k]) delete o[k];
  return o;
}
export const flujos = (k, o) => S.inst[k]?.fl || o.fl || flujoDe(o);
export const simbolo = (g, k, o, m) => simb(g, k, o, m);
const simb = (g, k, o, m) => m == 'P' ? o.ars || (g == 'on' ? k + 'O' : k) : k + m;
export const cotiza = (g, k, o, m) => m != 'P' ? precio(simb(g, k, o, m)) : precio(simb(g, k, o, 'P')) / tcRef();
