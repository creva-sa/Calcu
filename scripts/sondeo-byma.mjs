/* Sondeo temporal de la API pública de BYMA (open.bymadata.com.ar) */
const B = 'https://open.bymadata.com.ar/vanoms-be-core/rest/api/bymadata/free/';
const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; CalcuCreva/1.0)', Origin: 'https://open.bymadata.com.ar', Referer: 'https://open.bymadata.com.ar/' };
const post = async (p, b) => { const r = await fetch(B + p, { method: 'POST', headers: H, body: JSON.stringify(b), signal: AbortSignal.timeout(30000) }); const t = await r.text(); return [r.status, t]; };
for (const [p, b] of [
  ['negociable-obligations', { excludeZeroPxAndQty: true, T2: true, T1: false, T0: false }],
  ['bnown/fichatecnica/especies/general', { symbol: 'EAC4O' }],
  ['bnown/fichatecnica/especies/general', { symbol: 'EAC4D' }],
  ['bnown/fichatecnica/especies/cronograma', { symbol: 'EAC4O' }],
  ['bnown/fichatecnica/especies/cashflow', { symbol: 'EAC4O' }],
  ['bnown/seriesHistoricas/iamc/bonos', { symbol: 'EAC4O' }],
  ['bnown/fichatecnica/especies/emisor', { symbol: 'EAC4O' }],
]) try { const [s, t] = await post(p, b); console.log('=== ' + p + ' ' + JSON.stringify(b) + ' → ' + s + ' (' + t.length + ' bytes)\n' + t.slice(0, 2500)); } catch (e) { console.log('=== ' + p + ' ERROR ' + e.message); }
