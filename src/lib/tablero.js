/* Tablero de Datos: datos que se consultan desde el navegador y datos del proceso automático de GitHub */
import { avisa, FER } from './store.js';

export const T = { j: null, jAt: 0, macro: null, macroErr: '', rp: null, prevDol: null, eur: null };
const ok = r => { if (!r.ok) throw Error('respondió ' + r.status); return r; };
const json = u => fetch(u, { cache: 'no-store' }).then(ok).then(r => r.json());
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const graba = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
export const hoyAR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());

/* Noticias, índices, materias primas y riesgo país del día: los deja el proceso automático cada 10 minutos */
export async function cargaJson() {
  try { T.j = await json('./datos/tablero.json?t=' + Date.now()); T.jAt = Date.now(); } catch { }
  avisa();
}
/* Euro oficial (DolarApi) */
export async function cargaEuro() { try { T.eur = await json('https://dolarapi.com/v1/cotizaciones/eur'); avisa(); } catch { } }
/* Cierre del día hábil anterior de cada dólar, para calcular la variación (una vez por día) */
const CASAS = ['oficial', 'blue', 'bolsa', 'contadoconliqui', 'mayorista', 'tarjeta', 'cripto'];
export async function cargaPrevDol() {
  const h = hoyAR(), c = lee('tb.prevdol', null);
  if (c && c.h == h) { T.prevDol = c.d; avisa(); return; }
  const d = {};
  await Promise.all(CASAS.map(async k => { try { const l = await json('https://api.argentinadatos.com/v1/cotizaciones/dolares/' + k); const a = l.filter(x => x.fecha < h).pop(); if (a) d[k] = { v: a.venta, c: a.compra, f: a.fecha }; } catch { } }));
  T.prevDol = d; graba('tb.prevdol', { h, d }); avisa();
}
/* Riesgo país: historia de ArgentinaDatos (para el gráfico y como respaldo del dato del día) */
export async function cargaRiesgo() {
  try { const l = await json('https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais'); T.rp = l.slice(-400); avisa(); } catch { }
}

/* ---------- Rueda de BYMA: 10:30 a 18:00, días hábiles ---------- */
const partes = d => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hour12: false }).formatToParts(d).map(p => [p.type, p.value]));
const habil = (iso, wd) => !['Sat', 'Sun'].includes(wd) && !FER.has(iso);
export function rueda(now = new Date()) {
  const p = partes(now), iso = `${p.year}-${p.month}-${p.day}`, s = (+p.hour % 24) * 3600 + +p.minute * 60 + +p.second;
  const AB = 10.5 * 3600, CI = 18 * 3600;
  if (habil(iso, p.weekday) && s >= AB && s < CI) return { abierta: true, faltan: CI - s };
  /* próxima apertura */
  let falta = habil(iso, p.weekday) && s < AB ? AB - s : 86400 - s + AB;
  if (!(habil(iso, p.weekday) && s < AB)) {
    for (let k = 1; k < 15; k++) { const q = partes(new Date(now.getTime() + k * 864e5)); if (habil(`${q.year}-${q.month}-${q.day}`, q.weekday)) break; falta += 86400; }
  }
  return { abierta: false, faltan: falta };
}

/* ---------- Macroeconomía (INDEC, BCRA, Hacienda; datos.gob.ar y ArgentinaDatos) ---------- */
const SER = 'https://apis.datos.gob.ar/series/api/series/?format=json&';
const serie = async (ids, last) => (await json(SER + 'ids=' + ids.join(',') + '&last=' + last)).data;
const bcra = async (id, desde) => (await json(`https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/${id}?desde=${desde}&hasta=${hoyAR()}&limit=3000`)).results[0].detalle.slice().reverse();
const busca = async (q, re) => { const c = lee('tb.ids', {}); if (c[q]) return c[q]; const d = (await json('https://apis.datos.gob.ar/series/api/search/?limit=10&q=' + encodeURIComponent(q))).data.find(x => re.test(x.field.description)); if (d) { c[q] = d.field.id; graba('tb.ids', c); } return d?.field.id; };
const mes = f => f.slice(0, 7);
const pct = rows => rows.every(r => r.slice(1).every(v => v == null || Math.abs(v) <= 1)) ? rows.map(([f, ...v]) => [f, ...v.map(x => x == null ? null : x * 100)]) : rows;
const ultMes = (l, n) => { const m = new Map(); l.forEach(x => m.set(mes(x.fecha), x.valor)); return [...m].slice(-n); };
const promMes = (l, n) => { const m = new Map(); l.forEach(x => { const k = mes(x.fecha), a = m.get(k) || [0, 0]; m.set(k, [a[0] + x.valor, a[1] + 1]); }); return [...m].map(([k, [s, c]]) => [k, s / c]).slice(-n); };
const etqM = k => { const [y, m] = k.split('-'); return ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][+m - 1] + '-' + y.slice(2); };

export async function cargaMacro() {
  const c = lee('tb.macro2', null);
  if (c && Date.now() - c.t < 6 * 36e5) { T.macro = c.m; avisa(); return; }
  const desde = new Date(Date.now() - 4 * 365 * 864e5).toISOString().slice(0, 10);
  const inf = await json('https://api.argentinadatos.com/v1/finanzas/indices/inflacion').catch(() => []);
  /* índice de precios a partir de la inflación mensual, para pasar valores a pesos del último mes */
  const ipc = new Map(); let acc = 1; inf.forEach(x => { acc *= 1 + x.valor / 100; ipc.set(mes(x.fecha), acc); });
  const ultIpc = [...ipc.keys()].pop(), real = (k, v) => v != null && ipc.get(k) && ipc.get(ultIpc) ? v * ipc.get(ultIpc) / ipc.get(k) : null;
  const P = [];
  const add = async (fn) => { try { const x = await fn(); if (x) P.push(x); } catch (e) { console.warn('Macro', e.message); } };
  await Promise.all([
    add(async () => { const d = await serie(['143.3_NO_PR_2004_A_31'], 36); return { id: 'emae', o: 1, t: 'Actividad económica (EMAE)', st: 'Índice base 2004 = 100, serie desestacionalizada', d: 1, s: [['EMAE', d.map(r => [mes(r[0]), r[1]])]], f: 'INDEC (datos.gob.ar)' }; }),
    add(async () => { const i = await json('https://api.argentinadatos.com/v1/finanzas/indices/inflacionInteranual'); return { id: 'infl', o: 2, t: 'Inflación', st: '% mensual y % interanual', suf: '%', d: 1, s: [['Mensual', inf.slice(-36).map(x => [mes(x.fecha), x.valor])], ['Interanual', i.slice(-36).map(x => [mes(x.fecha), x.valor])]], f: 'INDEC (ArgentinaDatos)' }; }),
    add(async () => { const d = pct(await serie(['42.3_EPH_PUNTUATAL_0_M_24', '42.3_EPH_PUNTUATAL_0_M_30', '52.2_ASDJ_0_0_37'], 12)); return { id: 'trab', o: 3, t: 'Mercado de trabajo', st: '% trimestral (EPH). Informalidad: asalariados sin descuento jubilatorio', suf: '%', d: 1, trim: 1, s: [['Tasa de empleo', d.map(r => [mes(r[0]), r[1]])], ['Desocupación', d.map(r => [mes(r[0]), r[2]])], ['Informalidad', d.map(r => [mes(r[0]), r[3]])]], f: 'INDEC, EPH (datos.gob.ar)' }; }),
    add(async () => { const ind = await busca('Población con ingresos debajo de línea de indigencia desde 2003 TOTAL', /indigencia \(%\) desde 2003\. TOTAL/i); const d = pct(await serie(['64.2_POBLACION_NUA_0_0_34_74', ...(ind ? [ind] : [])], 10)); return { id: 'pob', o: 4, t: ind ? 'Pobreza e indigencia' : 'Pobreza', st: '% de personas, por semestre (EPH)', suf: '%', d: 1, sem: 1, s: [['Pobreza', d.map(r => [mes(r[0]), r[1]])], ...(ind ? [['Indigencia', d.map(r => [mes(r[0]), r[2]])]] : [])], f: 'INDEC, EPH (datos.gob.ar)' }; }),
    add(async () => { const l = await bcra(1, desde); return { id: 'res', o: 5, t: 'Reservas BCRA', st: 'Reservas internacionales brutas, millones de USD, fin de mes', d: 0, s: [['Reservas brutas', ultMes(l, 36)]], f: 'BCRA (API de estadísticas)' }; }),
    add(async () => { const [dp, pr] = await Promise.all([bcra(104, desde), bcra(26, desde)]); const r = s => s.map(([k, v]) => [k, real(k, v)]).filter(x => x[1] != null && isFinite(x[1])).map(([k, v]) => [k, v / 1000]); return { id: 'din', o: 6, t: 'Depósitos y préstamos al sector privado', st: `Miles de millones de pesos de ${etqM(ultIpc)}, promedio mensual, ajustado por inflación`, d: 0, s: [['Depósitos', r(promMes(dp, 36))], ['Préstamos', r(promMes(pr, 36))]], f: 'BCRA / IPC: INDEC' }; }),
    add(async () => { const d = await serie(['452.3_RESULTADO_RIO_0_M_18_54', '452.3_RESULTADO_ERO_0_M_20_25'], 48); const rr = d.map(r => [mes(r[0]), real(mes(r[0]), r[1]), real(mes(r[0]), r[2])]); const suma = j => rr.map((x, i) => i < 11 ? null : [x[0], rr.slice(i - 11, i + 1).reduce((a, y) => a + (y[j] ?? NaN), 0) / 1000]).filter(x => x && isFinite(x[1])).slice(-36); return { id: 'fis', o: 7, t: 'Resultado primario y financiero del Sector Público Nacional', st: `Miles de millones de pesos de ${etqM(ultIpc)}, suma de 12 meses, base caja, ajustado por inflación`, d: 0, s: [['Resultado primario', suma(1)], ['Resultado financiero', suma(2)]], f: 'Secretaría de Hacienda (datos.gob.ar) / IPC: INDEC' }; }),
    add(async () => { const d = await serie(['160.2_TL_CUENNTE_0_T_22', '160.2_CTA_CORIOS_0_T_39', '160.2_TL_CUENERA_0_T_23'], 12); return { id: 'ext', o: 8, t: 'Balanza de pagos', st: 'Millones de USD por trimestre', d: 0, trim: 1, s: [['Cuenta corriente', d.map(r => [mes(r[0]), r[1]])], ['Bienes y servicios', d.map(r => [mes(r[0]), r[2]])], ['Cuenta financiera', d.map(r => [mes(r[0]), r[3]])]], f: 'INDEC, balanza de pagos (datos.gob.ar)' }; }),
    add(async () => { const l = await json('https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais'); const m = new Map(); l.slice(-800).forEach(x => m.set(x.fecha.slice(0, 7), x.valor)); return { id: 'rp', o: 9, t: 'Riesgo país', st: 'Puntos básicos, último dato de cada mes', d: 0, s: [['Riesgo país', [...m].slice(-24)]], f: 'ArgentinaDatos' }; }),
  ]);
  P.sort((a, b) => a.o - b.o);
  if (P.length) { T.macro = P; graba('tb.macro2', { t: Date.now(), m: P }); } else T.macroErr = 'No se pudieron traer los indicadores.';
  avisa();
}
export { etqM };
