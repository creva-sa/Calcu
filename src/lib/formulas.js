/* Fórmulas editables: un intérprete chico con operadores de planilla y funciones en castellano */
import { ds, dias360 } from './motor.js';
import { habil } from './fechas.js';
import { S } from './store.js';

const FN = { si: (a, b, c) => a ? b : c, min: Math.min, max: Math.max, abs: Math.abs, entero: Math.floor, redondear: (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d, raiz: Math.sqrt, dias360: (a, b) => isFinite(a + b) ? dias360(ds(a), ds(b)) : NaN, habil: (a, k) => isFinite(a) ? habil(a, k) : NaN };
function compila(txt) {
  const T = []; let s = txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*=/, '');
  while ((s = s.trimStart())) { const m = s.match(/^(\d+(?:[.,]\d+)?|[a-z_]\w*|<=|>=|<>|[-+*/^()<>=;%])/); if (!m) throw Error('Símbolo no válido: ' + s[0]); T.push(m[0]); s = s.slice(m[0].length); }
  let i = 0; const come = x => T[i] === x && (i++, true), pide = x => { if (!come(x)) throw Error('Falta “' + x + '”'); };
  const bin = (sig, ops) => () => { let a = sig(); for (;;) { const o = T[i]; if (!(o in ops)) return a; i++; const b = sig(), x = a, f = ops[o]; a = v => f(x(v), b(v)); } };
  const atomo = () => {
    const t = T[i++]; if (t === undefined) throw Error('Fórmula incompleta');
    if (t == '(') { const e = expr(); pide(')'); return e; }
    if (/^\d/.test(t)) { const x = +t.replace(',', '.'); return () => x; }
    if (/^[a-z_]/.test(t)) {
      if (come('(')) { const f = Object.hasOwn(FN, t) && FN[t]; if (!f) throw Error('Función desconocida: ' + t); const a = []; if (!come(')')) { do a.push(expr()); while (come(';')); pide(')'); } return v => f(...a.map(q => q(v))); }
      usa.add(t); return v => v[t];
    }
    throw Error('No se esperaba “' + t + '”');
  };
  const post = () => { let a = atomo(); while (come('%')) { const x = a; a = v => x(v) / 100; } return a; };
  const pot = () => { const a = post(); if (come('^')) { const b = uno(); return v => a(v) ** b(v); } return a; };
  const uno = () => { if (come('-')) { const a = uno(); return v => -a(v); } come('+'); return pot(); };
  const mul = bin(uno, { '*': (a, b) => a * b, '/': (a, b) => a / b }), sum = bin(mul, { '+': (a, b) => a + b, '-': (a, b) => a - b });
  const expr = bin(sum, { '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '=': (a, b) => a == b, '<>': (a, b) => a != b });
  const usa = new Set(), e = expr(); if (i < T.length) throw Error('Sobra “' + T[i] + '”'); e.usa = usa; return e;
}
const cache = {};
export const form = t => cache[t] ??= compila(t);
/* filas: [clave, etiqueta, formato, fórmula original, clase]. Calcula en orden, con las fórmulas que haya cambiado el usuario. */
export const aplica = (hoja, filas, v) => { for (const r of filas) if (r[3]) { const t = S.f[hoja + '.' + r[0]] ?? r[3]; let x; try { x = form(t)(v); } catch { x = NaN; } v[r[0]] = typeof x == 'boolean' ? +x : x; } return v; };
