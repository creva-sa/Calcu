/* Sondeo temporal: ON que cotizan en BYMA/data912 sin condiciones en Calcu, con la ficha técnica de BYMA */
import { ONS } from '../src/lib/motor.js';
const B = 'https://open.bymadata.com.ar/vanoms-be-core/rest/api/bymadata/free/';
const H = { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; CalcuCreva/1.0)' };
const post = async (p, b) => (await fetch(B + p, { method: 'POST', headers: H, body: JSON.stringify(b), signal: AbortSignal.timeout(30000) })).json();
const d912 = await (await fetch('https://data912.com/live/arg_corp')).json();
const rend = await (await fetch('https://rendimientos.co/api/config')).json().catch(() => ({}));
const tieneRend = new Set(Object.entries(rend.ons || {}).filter(([k, x]) => Array.isArray(x.flujos)).map(([k, x]) => (x.ticker_d912 ? x.ticker_d912.replace(/D$/, '') : k)));
const by = await post('negociable-obligations', { excludeZeroPxAndQty: false, T2: true, T1: false, T0: false });
const base = t => t.replace(/[ODCP]$/, '');
const conPrecio = new Map(); for (const x of d912) if (x.c > 0) conPrecio.set(base(x.symbol), (conPrecio.get(base(x.symbol)) || 0) + (x.v || 0));
const bymaO = new Set(by.filter(x => /O$/.test(x.symbol)).map(x => base(x.symbol)));
const falta = [...new Set([...conPrecio.keys(), ...bymaO])].filter(b => !ONS[b] && !tieneRend.has(b)).sort();
console.log(`ON en catálogo propio: ${Object.keys(ONS).length} · con flujo en rendimientos.co: ${tieneRend.size} · bases con precio en data912: ${conPrecio.size} · bases ON en BYMA: ${bymaO.size} · faltan: ${falta.length}`);
const out = [];
for (const b of falta) { try { const j = await post('bnown/fichatecnica/especies/general', { symbol: b + 'O' }); const f = j.data?.[0]; if (!f) { out.push({ b, sin: 1 }); continue; } out.push({ b, em: f.emisor, ve: f.fechaVencimiento?.slice(0, 10), ie: f.fechaEmision?.slice(0, 10), i: f.interes, a: f.formaAmortizacion, m: f.moneda, d: f.denominacion, r: f.montoResidual, vol: Math.round(conPrecio.get(b) || 0) }); } catch (e) { out.push({ b, err: e.message }); } }
for (const x of out) console.log('ON|' + [x.b, x.em, x.ie, x.ve, x.m, x.i, x.a, x.d, x.r, x.vol, x.sin ? 'SIN FICHA' : '', x.err || ''].join('|'));
