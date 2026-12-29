/* Opciones: Black-Scholes-Merton (europeas), griegas, volatilidad implícita y estrategias multipata.
   Tasa y dividendos: nominales anuales que entran al modelo como tasas continuas. */

const fi = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
/* Distribución normal acumulada (Cody / W. J. Cody, error < 1e-15) */
export function Nc(x) {
  const a = Math.abs(x) / Math.SQRT2, t = 1 / (1 + .5 * a);
  const y = t * Math.exp(-a * a - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277)))))))));
  return x >= 0 ? 1 - y / 2 : y / 2;
}

/* Tiempo al vencimiento en años según la convención */
const DIA = 864e5;
export function habiles(desde, hasta) { /* lunes a viernes, sin feriados, excluye el día inicial */
  const a = Date.parse(desde + 'T00:00:00Z'), b = Date.parse(hasta + 'T00:00:00Z'); if (!(b > a)) return 0;
  let n = 0; for (let t = a + DIA; t <= b; t += DIA) { const d = new Date(t).getUTCDay(); if (d && d < 6) n++; }
  return n;
}
export function anios(dias, conv, desde) {
  if (conv == 360) return dias / 360;
  if (conv == 252 && desde) { const h = new Date(Date.parse(desde + 'T00:00:00Z') + dias * DIA).toISOString().slice(0, 10); return habiles(desde, h) / 252; }
  return dias / 365;
}

/* Prima y griegas. tipo 'C' o 'P'; r y q en tanto por uno, T en años */
export function bs(tipo, S, K, T, r, q, s) {
  const c = tipo == 'C';
  if (!(S > 0 && K > 0)) return null;
  if (!(T > 0) || !(s > 0)) { /* al vencimiento: valor intrínseco */
    const v = Math.max(0, c ? S - K : K - S);
    return { prima: v, d1: NaN, d2: NaN, Nd1: NaN, Nd2: NaN, delta: c ? (S > K ? 1 : 0) : (S < K ? -1 : 0), gamma: 0, vega: 0, theta: 0, rho: 0 };
  }
  const v = s * Math.sqrt(T), d1 = (Math.log(S / K) + (r - q + s * s / 2) * T) / v, d2 = d1 - v, eq = Math.exp(-q * T), er = Math.exp(-r * T);
  const prima = c ? S * eq * Nc(d1) - K * er * Nc(d2) : K * er * Nc(-d2) - S * eq * Nc(-d1);
  const delta = c ? eq * Nc(d1) : eq * (Nc(d1) - 1);
  const gamma = eq * fi(d1) / (S * v);
  const vega = S * eq * fi(d1) * Math.sqrt(T) / 100; /* por punto de volatilidad */
  const thA = -S * eq * fi(d1) * s / (2 * Math.sqrt(T)) + (c ? -r * K * er * Nc(d2) + q * S * eq * Nc(d1) : r * K * er * Nc(-d2) - q * S * eq * Nc(-d1)); /* por año */
  const rho = (c ? K * T * er * Nc(d2) : -K * T * er * Nc(-d2)) / 100; /* por punto de tasa */
  return { prima, d1, d2, Nd1: Nc(d1), Nd2: Nc(d2), delta, gamma, vega, thetaA: thA, rho };
}

/* Volatilidad implícita por bisección (devuelve NaN si la prima está fuera de los límites del modelo) */
export function vi(tipo, S, K, T, r, q, prima) {
  if (!(prima > 0 && T > 0)) return NaN;
  const f = s => bs(tipo, S, K, T, r, q, s).prima - prima;
  let a = 1e-4, b = 5; if (f(a) > 0 || f(b) < 0) return NaN;
  for (let i = 0; i < 100; i++) { const m = (a + b) / 2; f(m) > 0 ? b = m : a = m; }
  return (a + b) / 2;
}

/* ---------- Estrategias multipata ----------
   pata: { lado: 1 compra / -1 venta, tipo: 'C' | 'P' | 'S' (subyacente), cant, K (strike o precio de entrada), prima (por unidad) } */
export const pagoVto = (p, S) => p.tipo == 'S' ? S - p.K : p.tipo == 'C' ? Math.max(0, S - p.K) - p.prima : Math.max(0, p.K - S) - p.prima;
export function valorHoy(p, S, m) { /* resultado si se cierra hoy, valuando con Black-Scholes */
  if (p.tipo == 'S') return S - p.K;
  const T = m.dias / 365; return bs(p.tipo, S, p.K, T, m.tasa, 0, m.vol).prima - p.prima;
}
export const resultado = (P, S, m, hoy) => P.reduce((a, p) => a + p.lado * p.cant * m.unid * (hoy ? valorHoy(p, S, m) : pagoVto(p, S)), 0);

/* Resumen de la posición: prima neta, máximos, equilibrios y griegas */
export function resumen(P, m) {
  if (!P.length) return null;
  const T = m.dias / 365, u = m.unid;
  const neta = P.reduce((a, p) => a + (p.tipo == 'S' ? 0 : -p.lado * p.cant * u * p.prima), 0); /* + crédito, − débito */
  const ks = [...new Set(P.map(p => p.K))].sort((a, b) => a - b), top = Math.max(m.S, ...ks) * 3;
  const pts = [0, ...ks, top], val = s => resultado(P, s, m, false);
  /* pendiente al final (más allá del último strike) y en el origen */
  const pend = P.reduce((a, p) => a + p.lado * p.cant * u * (p.tipo == 'S' || p.tipo == 'C' ? 1 : 0), 0);
  const vs = pts.map(val), max = pend > 1e-9 ? Infinity : Math.max(...vs), min = pend < -1e-9 ? -Infinity : Math.min(...vs);
  /* puntos de equilibrio: cambios de signo entre los vértices (la función es lineal por tramos) */
  const eq = []; for (let i = 0; i < pts.length - 1; i++) { const a = vs[i], b = vs[i + 1]; if (Math.abs(a) < 1e-9 && i > 0) { if (!eq.some(x => Math.abs(x - pts[i]) < 1e-9)) eq.push(pts[i]); } else if (a * b < 0) eq.push(pts[i] + (pts[i + 1] - pts[i]) * a / (a - b)); }
  if (pend && vs.at(-1) && Math.sign(vs.at(-1)) != Math.sign(pend) && P.length) { const x = top - vs.at(-1) / pend; if (x > top) eq.push(x); }
  const G = P.reduce((g, p) => { const k = p.lado * p.cant * u; if (p.tipo == 'S') { g.delta += k; return g; } const b = bs(p.tipo, m.S, p.K, T, m.tasa, 0, m.vol); g.delta += k * b.delta; g.gamma += k * b.gamma; g.vega += k * b.vega; g.theta += k * b.thetaA / 365; return g; }, { delta: 0, gamma: 0, vega: 0, theta: 0 });
  return { neta, max, min, eq: eq.filter(x => x > 0).sort((a, b) => a - b), enS: val(m.S), ...G };
}

/* Volatilidad implícita de cada pata y ponderada por vega */
export function viPatas(P, m) {
  const T = m.dias / 365, L = P.map(p => p.tipo == 'S' ? null : { vi: vi(p.tipo, m.S, p.K, T, m.tasa, 0, p.prima), vega: bs(p.tipo, m.S, p.K, T, m.tasa, 0, m.vol).vega * p.cant });
  const ok = L.filter(x => x && isFinite(x.vi)), sw = ok.reduce((a, x) => a + x.vega, 0);
  return { L, pond: sw ? ok.reduce((a, x) => a + x.vi * x.vega, 0) / sw : NaN, lo: ok.length ? Math.min(...ok.map(x => x.vi)) : NaN, hi: ok.length ? Math.max(...ok.map(x => x.vi)) : NaN };
}

/* Tasa implícita de una sintética (call y put del mismo strike, lados opuestos): S − C + P = K·e^(−rT) */
export function tasaSintetica(P, m) {
  const c = P.find(p => p.tipo == 'C'), pu = c && P.find(p => p.tipo == 'P' && p.K == c.K && p.lado == -c.lado && p.cant == c.cant);
  if (!c || !pu || P.filter(p => p.tipo != 'S').length != 2) return null;
  const base = m.S - c.prima + pu.prima; if (!(base > 0) || !(m.dias > 0)) return null;
  const d = c.K / base - 1; return { compra: c.lado > 0, directa: d, tna: d * 365 / m.dias };
}

/* ---------- Biblioteca de estrategias ----------
   Cada pata: [lado, tipo, cantidad, multiplicador del precio actual para el strike] */
export const BIBLIO = [
  ['Direccionales simples', [
    ['Compra de call', 'Comprar 1 call, en general en el dinero o algo fuera del dinero.', 'Alcista. Pierde como máximo la prima; la ganancia no tiene techo. El paso del tiempo juega en contra.', [[1, 'C', 1, 1]]],
    ['Venta de call descubierta', 'Vender 1 call fuera del dinero sin tener el subyacente.', 'Bajista o lateral. Cobra la prima, pero la pérdida al alza es ilimitada y exige garantías.', [[-1, 'C', 1, 1.1]]],
    ['Compra de put', 'Comprar 1 put en el dinero o fuera del dinero.', 'Bajista o cobertura sin tener el papel. Pérdida máxima = prima.', [[1, 'P', 1, 1]]],
    ['Venta de put', 'Vender 1 put fuera del dinero con el efectivo reservado para ejercer.', 'Alcista moderado. Cobra prima y acepta comprar el subyacente al strike si cae.', [[-1, 'P', 1, .9]]],
    ['Compra de subyacente', 'Comprar el subyacente al precio actual.', 'Referencia lineal para comparar contra cualquier estrategia armada.', [[1, 'S', 1, 1]]],
    ['Venta de subyacente', 'Vender en descubierto el subyacente.', 'Bajista lineal, con pérdida ilimitada al alza.', [[-1, 'S', 1, 1]]]]],
  ['Con subyacente en cartera', [
    ['Call cubierta (covered call)', 'Tener el subyacente y vender 1 call fuera del dinero por cada lote.', 'Lateral o levemente alcista. La prima baja el costo de entrada y pone techo a la ganancia en el strike vendido.', [[1, 'S', 1, 1], [-1, 'C', 1, 1.1]]],
    ['Put protectora (protective put)', 'Tener el subyacente y comprar 1 put fuera del dinero por cada lote.', 'Seguro contra caídas. La pérdida queda fija por debajo del strike y se paga con la prima.', [[1, 'S', 1, 1], [1, 'P', 1, .9]]],
    ['Collar', 'Subyacente + put comprada por debajo + call vendida por arriba.', 'La call vendida financia el seguro. Resultado acotado arriba y abajo: es la cobertura barata clásica.', [[1, 'S', 1, 1], [1, 'P', 1, .9], [-1, 'C', 1, 1.1]]],
    ['Put cubierta', 'Estar vendido en el subyacente y vender 1 put por debajo.', 'Espejo de la call cubierta para posiciones cortas: cobra prima y limita la ganancia a la baja.', [[-1, 'S', 1, 1], [-1, 'P', 1, .9]]]]],
  ['Sintéticos y arbitraje', [
    ['Sintética comprada', 'Comprar 1 call y vender 1 put del mismo strike y vencimiento.', 'Replica la compra del subyacente sin desembolsar el capital. El panel de tasa muestra a qué costo financiero estás comprando.', [[1, 'C', 1, 1], [-1, 'P', 1, 1]]],
    ['Sintética vendida', 'Vender 1 call y comprar 1 put del mismo strike y vencimiento.', 'Replica la venta en descubierto. El panel de tasa muestra a qué rendimiento queda colocado el efectivo.', [[-1, 'C', 1, 1], [1, 'P', 1, 1]]],
    ['Conversión', 'Comprar el subyacente + vender call + comprar put, mismo strike.', 'Posición sin riesgo direccional. Captura desvíos de la paridad put-call: el resultado queda fijo el día uno.', [[1, 'S', 1, 1], [-1, 'C', 1, 1], [1, 'P', 1, 1]]],
    ['Reversión (reversal)', 'Vender el subyacente + comprar call + vender put, mismo strike.', 'La conversión al revés. Se arma cuando la sintética cotiza por encima del contado.', [[-1, 'S', 1, 1], [1, 'C', 1, 1], [-1, 'P', 1, 1]]],
    ['Caja (box)', 'Spread alcista con calls (K1 comprada, K2 vendida) + spread bajista con puts (K2 comprada, K1 vendida).', 'A vencimiento vale siempre K2 − K1. Es una tasa implícita, sin exposición al precio.', [[1, 'C', 1, .95], [-1, 'C', 1, 1.05], [1, 'P', 1, 1.05], [-1, 'P', 1, .95]]]]],
  ['Spreads verticales', [
    ['Alcista con calls (débito)', 'Comprar call K1 y vender call K2, con K2 > K1.', 'Alcista moderado. Paga débito, con ganancia y pérdida acotadas.', [[1, 'C', 1, 1], [-1, 'C', 1, 1.1]]],
    ['Alcista con puts (crédito)', 'Vender put K2 y comprar put K1, con K1 < K2.', 'Alcista o lateral. Cobra crédito y gana si el papel no perfora K2. Riesgo máximo = diferencia de strikes − crédito.', [[-1, 'P', 1, 1], [1, 'P', 1, .9]]],
    ['Bajista con calls (crédito)', 'Vender call K1 y comprar call K2, con K2 > K1.', 'Bajista o lateral con riesgo tapado por la call comprada.', [[-1, 'C', 1, 1], [1, 'C', 1, 1.1]]],
    ['Bajista con puts (débito)', 'Comprar put K2 y vender put K1, con K1 < K2.', 'Bajista moderado. Abarata la put comprada resignando la caída más profunda.', [[1, 'P', 1, 1], [-1, 'P', 1, .9]]]]],
  ['Ratios y ratios invertidos', [
    ['Ratio call spread (1×2)', 'Comprar 1 call K1 y vender 2 calls K2 por arriba.', 'Alcista suave hasta K2. Deja una call descubierta: pérdida ilimitada si el papel se dispara.', [[1, 'C', 1, 1], [-1, 'C', 2, 1.1]]],
    ['Ratio put spread (1×2)', 'Comprar 1 put K2 y vender 2 puts K1 por abajo.', 'Bajista suave. Máxima ganancia en K1 y riesgo creciente si la caída se profundiza.', [[1, 'P', 1, 1], [-1, 'P', 2, .9]]],
    ['Ratio invertido con calls (backspread)', 'Vender 1 call K1 y comprar 2 calls K2 por arriba.', 'Apuesta a un salto fuerte al alza o a una suba de volatilidad. El peor escenario es terminar en K2.', [[-1, 'C', 1, 1], [1, 'C', 2, 1.1]]],
    ['Ratio invertido con puts (backspread)', 'Vender 1 put K2 y comprar 2 puts K1 por abajo.', 'Cobertura barata contra un derrumbe. Pierde si el papel se queda justo en K1.', [[-1, 'P', 1, 1], [1, 'P', 2, .9]]]]],
  ['Mariposas y cóndores', [
    ['Mariposa comprada (calls)', 'Comprar call K1, vender 2 calls K2 y comprar call K3, con strikes equidistantes.', 'Apuesta a que el papel termine en K2. Costo bajo, ganancia acotada y muy sensible al strike central.', [[1, 'C', 1, .9], [-1, 'C', 2, 1], [1, 'C', 1, 1.1]]],
    ['Mariposa vendida (calls)', 'Vender call K1, comprar 2 calls K2 y vender call K3.', 'Cobra crédito y gana si el papel se va lejos del strike central, para cualquier lado.', [[-1, 'C', 1, .9], [1, 'C', 2, 1], [-1, 'C', 1, 1.1]]],
    ['Mariposa de hierro (iron butterfly)', 'Vender call y put en el dinero, comprar call arriba y put abajo.', 'Mismo perfil que la mariposa comprada, armada con crédito. Máximo resultado si vence en el strike central.', [[-1, 'C', 1, 1], [-1, 'P', 1, 1], [1, 'C', 1, 1.1], [1, 'P', 1, .9]]],
    ['Cóndor comprado (calls)', 'Comprar call K1, vender K2, vender K3 y comprar K4, todas del mismo vencimiento.', 'Mariposa con meseta: gana en toda una zona de precios en vez de un punto.', [[1, 'C', 1, .9], [-1, 'C', 1, .95], [-1, 'C', 1, 1.05], [1, 'C', 1, 1.1]]],
    ['Cóndor de hierro (iron condor)', 'Vender un spread de puts por abajo y un spread de calls por arriba.', 'La venta de rango más usada. Cobra crédito y gana si el papel queda entre los strikes vendidos.', [[1, 'P', 1, .85], [-1, 'P', 1, .95], [-1, 'C', 1, 1.05], [1, 'C', 1, 1.15]]]]],
  ['Volatilidad', [
    ['Cono comprado (straddle)', 'Comprar call y put del mismo strike, en el dinero.', 'Compra de volatilidad. Gana con un movimiento amplio para cualquier lado; pierde si el papel se queda quieto.', [[1, 'C', 1, 1], [1, 'P', 1, 1]]],
    ['Cono vendido', 'Vender call y put del mismo strike en el dinero.', 'Venta de volatilidad. Cobra las dos primas y gana con el paso del tiempo, con riesgo ilimitado al alza.', [[-1, 'C', 1, 1], [-1, 'P', 1, 1]]],
    ['Cuna comprada (strangle)', 'Comprar put por debajo y call por arriba, ambas fuera del dinero.', 'Cono más barato: necesita un movimiento más grande para entrar en ganancia.', [[1, 'P', 1, .9], [1, 'C', 1, 1.1]]],
    ['Cuna vendida', 'Vender put por debajo y call por arriba, ambas fuera del dinero.', 'Cobra menos que el cono vendido, pero deja una zona ancha de ganancia entre los dos strikes.', [[-1, 'P', 1, .9], [-1, 'C', 1, 1.1]]],
    ['Strip', 'Comprar 1 call y 2 puts del mismo strike.', 'Cono con sesgo bajista: espera un movimiento fuerte, con más chance de que sea hacia abajo.', [[1, 'C', 1, 1], [1, 'P', 2, 1]]],
    ['Strap', 'Comprar 2 calls y 1 put del mismo strike.', 'Cono con sesgo alcista: mismo razonamiento, para el otro lado.', [[1, 'C', 2, 1], [1, 'P', 1, 1]]]]]];

/* Strike redondeado a un paso razonable según el precio */
export const redondea = (x, S) => { const p = S >= 1000 ? 10 : S >= 200 ? 5 : S >= 50 ? 1 : S >= 10 ? .5 : .05; return Math.round(x / p) * p; };
export function cargaEstrategia(patas, m) {
  return patas.map(([lado, tipo, cant, f]) => {
    const K = tipo == 'S' ? m.S : redondea(m.S * f, m.S);
    const prima = tipo == 'S' ? 0 : +bs(tipo, m.S, K, m.dias / 365, m.tasa, 0, m.vol).prima.toFixed(2);
    return { lado, tipo, cant, K, prima };
  });
}
