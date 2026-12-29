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
const espera = ms => new Promise(r => setTimeout(r, ms));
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

async function main() {
  const prev = await fetch(PUB, { signal: AbortSignal.timeout(20000) }).then(r => r.ok ? r.json() : null).catch(() => null);
  const lista = await post('negociable-obligations', { excludeZeroPxAndQty: false, T2: true, T1: false, T0: false });
  const vistas = new Set(lista.filter(x => x.securityType == 'CORP').map(x => base(x.symbol)));
  const renovar = !prev?.fichasAt || Date.now() - Date.parse(prev.fichasAt) > 20 * 36e5;
  const F = renovar ? {} : { ...(prev.fichas || {}) };
  let pedidas = 0, errores = 0;
  for (const b of [...vistas].sort()) {
    if (F[b]) continue;
    try {
      let j = await post('bnown/fichatecnica/especies/general', { symbol: b + 'O' }); pedidas++;
      if (!j.data?.[0]) { j = await post('bnown/fichatecnica/especies/general', { symbol: b + 'D' }); pedidas++; }
      const f = j.data?.[0];
      F[b] = f ? { em: f.emisor, cl: f.denominacion, emi: f.fechaEmision?.slice(0, 10), dev: f.fechaDevenganIntereses?.slice(0, 10), vto: f.fechaVencimiento?.slice(0, 10), mon: f.moneda, i: f.interes, a: f.formaAmortizacion, isin: f.codigoIsin, res: f.montoResidual, ley: f.ley || f.paisLey || '' } : { sin: 1 };
    } catch (e) { errores++; if (prev?.fichas?.[b]) F[b] = prev.fichas[b]; }
    await espera(120);
  }
  const hoy = new Date().toISOString().slice(0, 10), on = {}, otras = {};
  for (const [b, f] of Object.entries(F)) {
    if (f.sin || !f.vto || f.vto <= hoy) continue;
    const c = tasa(f.i), fr = frecuencia(f.i, f.a), bu = bullet(f.a), usd = /DOLAR/.test(U(f.mon));
    if (usd && c != null && bu) on[b] = { n: `${f.em}${f.cl ? ' · ' + f.cl : ''}`.replace(/\s+/g, ' ').trim(), em: f.em, vto: f.vto, emi: f.emi || f.dev, cupon: c, frec: c == 0 ? 0 : fr || 2, sup: c > 0 && !fr ? 1 : 0, isin: f.isin };
    else otras[b] = { em: f.em, cl: f.cl, vto: f.vto, mon: f.mon, i: f.i, a: f.a, motivo: !usd ? 'no está en dólares' : c == null ? 'tasa variable, escalonada o sin dato' : 'amortiza en cuotas sin fechas en la ficha' };
  }
  const out = { gen: new Date().toISOString(), fichasAt: renovar ? new Date().toISOString() : prev.fichasAt, fuente: 'BYMA · open.bymadata.com.ar (ficha técnica)', fichas: F, on, otras };
  mkdirSync('public/datos', { recursive: true });
  writeFileSync('public/datos/on-byma.json', JSON.stringify(out));
  console.log(`ON en BYMA: ${vistas.size} · fichas pedidas: ${pedidas} (${renovar ? 'renovación diaria' : 'solo nuevas'}) · errores: ${errores} · armadas: ${Object.keys(on).length} (frecuencia supuesta: ${Object.values(on).filter(x => x.sup).length}) · sin armar: ${Object.keys(otras).length}`);
}
if (process.argv[1]?.endsWith('on-byma.mjs')) main().catch(e => { console.error('ON BYMA:', e.message); process.exit(0); });
