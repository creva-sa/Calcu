/* Días hábiles con los feriados de ArgentinaDatos */
import { DIA, ds, dias360 } from './motor.js';
import { FER } from './store.js';
export const esHabil = n => { const w = new Date(n * DIA).getUTCDay(), s = ds(n); return w && w < 6 && !FER.has(s) && !['01-01', '05-01', '05-25', '06-20', '07-09', '12-08', '12-25'].includes(s.slice(5)); };
export const habil = (n, k) => { while (k > 0) { n++; if (esHabil(n)) k--; } return n; };
export const dias360x = (a, b) => isFinite(a + b) ? dias360(ds(a), ds(b)) : NaN;
