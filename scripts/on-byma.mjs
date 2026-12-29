/* Condiciones de emisión de ON tomadas de BYMA (API pública open.bymadata.com.ar, ficha técnica de cada especie).
   Corre en GitHub Actions y publica public/datos/on-byma.json. La ficha se renueva una vez por día;
   en las corridas intermedias solo se consultan las especies nuevas.
   De la ficha se arman automáticamente las ON en dólares de tasa fija (o cupón cero) que amortizan al vencimiento.
   Si la ficha no dice cada cuánto paga, se supone semestral y queda marcado. El resto queda listado con el texto de BYMA. */
import { mkdirSync, writeFileSync } from 'node:fs';

const B = 'https://open.bymadata.com.ar/vanoms-be-core/rest/api/bymadata/free/';
const PUB = 'https://creva-sa.github.io/Calcu/datos/on-byma.json';
const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; CalcuCreva/1.0; +https://creva-sa.github.io/Calcu/)' };
const post = async (p, b) => { const r = await fetch(B + p, { method: 'POST', headers: H, body: JSON.stringify(b), signal: AbortSignal.timeout(30000) }); if (!r.ok) throw Error('BYMA respondió ' + r.status); return r.json(); };
const base = t => t.replace(/[ODCP]$/, '');

/* --- lectura de los textos de la ficha --- */
const U = s => String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function tasa(i) {
  const u = U(i);
  if (/CERO/.test(u)) return 0;
  if (/TAMAR|BADLAR|REFERENCIA|MARGEN|VARIABLE|ESCALONAD|CONDICIONES GENERALES|UVA|\bCER\b|CUOTAS|TRANSFERENCIA/.test(u)) return null;
  const m = u.match(/(\d+(?:[.,]\d+)?)\s*%/g);
  if (!m || m.length != 1) return null; /* más de un porcentaje: escalonada o ambigua */
  const v = parseFloat(m[0].replace(',', '.'));
  return v > 0 && v < 25 ? v : null;
}
export function frecuencia(...t) {
  const u = U(t.join(' '));
  if (/MENSUAL/.test(u)) return 12; if (/TRIMESTRAL/.test(u)) return 4; if (/SEMESTRAL/.test(u)) return 2; if (/PAGOS ANUALES|ANUALMENTE|ANUAL(ES)? VENCID/.test(u)) return 1;
  return null;
}
export function bullet(a) {
  const u = U(a);
  return /(AL VENC|AL VENVC|UN PAGO AL|UNA CUOTA AL|UN UNICO PAGO|100% AL)/.test(u) && !/CUOTAS|PAGOS,|PAGOS DE|\bDOS\b|\bTRES\b/.test(u);
}

/* Correcciones verificadas con fuentes públicas cuando la ficha de BYMA trae un dato evidentemente erróneo */
export const CORRIGE = {
  FYC1: { vto: '2029-05-11', nota: 'BYMA informa vencimiento 11/10/2202; según el anuncio de la emisión (abogados.com.ar, Bruchou & Funes de Rioja), vence el 11/05/2029, a 36 meses de la emisión' },
};
/* Controles de coherencia de la ficha: devuelve el problema o null */
export function revisa(f) {
  const a = s => Date.parse(s + 'T00:00:00Z'), e = a(f.emi || f.dev), v = a(f.vto), anios = (v - e) / 315576e5;
  if (!f.vto || !isFinite(v)) return 'BYMA no informa la fecha de vencimiento';
  if (!isFinite(e)) return 'BYMA no informa la fecha de emisión';
  if (v <= e) return 'el vencimiento informado por BYMA es anterior a la emisión';
  if (anios > 40) return `vencimiento informado por BYMA (${f.vto}) a más de 40 años de la emisión: dato inconsistente`;
  if (anios < 0.08) return 'plazo de menos de un mes entre emisión y vencimiento: dato inconsistente';
  if (f.dev && f.emi && Math.abs(a(f.dev) - a(f.emi)) > 400 * 864e5) return 'fecha de devengamiento muy distinta de la emisión';
  return null;
}
async function main() {
  const prev = await fetch(PUB, { signal: AbortSignal.timeout(20000) }).then(r => r.ok ? r.json() : null).catch(() => null);
  const lista = await post('negociable-obligations', { excludeZeroPxAndQty: false, T2: true, T1: false, T0: false });
  const vistas = new Set(lista.filter(x => x.securityType == 'CORP' && /^[A-Z0-9]{4}O$/.test(x.symbol)).map(x => base(x.symbol)));
  /* Incremental: cada ficha se renueva a las 20 horas; cada corrida trabaja como máximo 150 segundos, con 3 consultas en paralelo */
  const F = { ...(prev?.fichas || {}) }, t0 = Date.now(), viejo = b => !F[b] || !F[b].t || t0 - F[b].t > 20 * 36e5;
  const cola = [...vistas].filter(viejo).sort((a, b) => (F[a] ? 1 : 0) - (F[b] ? 1 : 0));
  let pedidas = 0, errores = 0;
  const ficha = async b => {
    try {
      const j = await post('bnown/fichatecnica/especies/general', { symbol: b + 'O' }); pedidas++;
      const f = j.data?.[0];
      F[b] = f ? { t: Date.now(), em: f.emisor, cl: f.denominacion, emi: f.fechaEmision?.slice(0, 10), dev: f.fechaDevenganIntereses?.slice(0, 10), vto: f.fechaVencimiento?.slice(0, 10), mon: f.moneda, i: f.interes, a: f.formaAmortizacion, isin: f.codigoIsin, res: f.montoResidual, ley: f.ley || f.paisLey || '' } : { t: Date.now(), sin: 1 };
    } catch (e) { errores++; }
  };
  await Promise.all(Array.from({ length: 3 }, async () => { while (cola.length && Date.now() - t0 < 150e3) await ficha(cola.shift()); }));
  for (const b in F) if (!vistas.has(b)) delete F[b];
  const hoy = new Date().toISOString().slice(0, 10), on = {}, otras = {};
  for (const [b, f] of Object.entries(F)) {
    if (f.sin) continue;
    if (CORRIGE[b]) Object.assign(f, CORRIGE[b], { corr: 1 });
    const mal = revisa(f);
    if (mal) { otras[b] = { em: f.em, cl: f.cl, vto: f.vto, mon: f.mon, i: f.i, a: f.a, motivo: mal }; continue; }
    if (f.vto <= hoy) continue;
    const c = tasa(f.i), fr = frecuencia(f.i, f.a), bu = bullet(f.a), usd = /DOLAR/.test(U(f.mon));
    if (usd && c != null && bu) on[b] = { n: `${f.em}${f.cl ? ' · ' + f.cl : ''}`.replace(/\s+/g, ' ').trim(), em: f.em, vto: f.vto, emi: f.emi || f.dev, cupon: c, frec: c == 0 ? 0 : fr || 2, sup: c > 0 && !fr ? 1 : 0, isin: f.isin, ...(f.corr ? { nota: f.nota } : {}) };
    else otras[b] = { em: f.em, cl: f.cl, vto: f.vto, mon: f.mon, i: f.i, a: f.a, motivo: !usd ? 'no está en dólares' : c == null ? 'tasa variable, escalonada o sin dato' : 'amortiza en cuotas sin fechas en la ficha' };
  }
  await auditoria(F, on, otras);
  const out = { gen: new Date().toISOString(), pendientes: cola.length, fuente: 'BYMA · open.bymadata.com.ar (ficha técnica)', fichas: F, on, otras };
  mkdirSync('public/datos', { recursive: true });
  writeFileSync('public/datos/on-byma.json', JSON.stringify(out));
  console.log(`ON en BYMA: ${vistas.size} · fichas pedidas: ${pedidas} · pendientes para la próxima corrida: ${cola.length} · errores: ${errores} · armadas: ${Object.keys(on).length} (frecuencia supuesta: ${Object.values(on).filter(x => x.sup).length}) · sin armar: ${Object.keys(otras).length}`);
}
/* Auditoría en el registro de la corrida: compara BYMA con el catálogo propio y con rendimientos.co */
async function auditoria(F, on, otras) {
  try {
    const { ONS } = await import('../src/lib/motor.js');
    const R = await fetch('https://rendimientos.co/api/config', { signal: AbortSignal.timeout(20000) }).then(r => r.json()).catch(() => ({}));
    const rend = {}; for (const [k, x] of Object.entries(R?.on || R?.ons || {})) rend[x.ticker_d912 ? x.ticker_d912.replace(/D$/, '') : k] = x;
    const L = [];
    for (const [b, o] of Object.entries(ONS)) { const f = F[b]; if (!f || f.sin) L.push(`catálogo ${b}: sin ficha en BYMA`); else if (f.vto && Math.abs(Date.parse(f.vto) - Date.parse(o.vto)) > 4 * 864e5) L.push(`catálogo ${b}: vto propio ${o.vto} vs BYMA ${f.vto}`); const c = tasa(f?.i); if (c != null && o.cupon != null && Math.abs(c - o.cupon) > 1e-6) L.push(`catálogo ${b}: cupón propio ${o.cupon} vs BYMA ${c}`); }
    for (const [b, x] of Object.entries(rend)) { const f = F[b]; if (f && !f.sin && x.vencimiento && f.vto && Math.abs(Date.parse(x.vencimiento.slice(0, 10)) - Date.parse(f.vto)) > 4 * 864e5) L.push(`rendimientos ${b}: vto ${x.vencimiento.slice(0, 10)} vs BYMA ${f.vto}`); }
    for (const [b, x] of Object.entries(otras)) if (/inconsistente|no informa|anterior|devengamiento/.test(x.motivo)) L.push(`BYMA ${b}: ${x.motivo}`);
    for (const b in F) if (F[b].corr) L.push(`BYMA ${b}: corregida a mano (${F[b].vto})`);
    console.log('AUDITORIA ' + L.length + ' observaciones\n' + L.join('\n'));
  } catch (e) { console.log('AUDITORIA falló: ' + e.message); }
}
if (process.argv[1]?.endsWith('on-byma.mjs')) main().catch(e => { console.error('ON BYMA:', e.message); process.exit(0); });
