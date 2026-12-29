/* Formatos y lectura de números en formato argentino */
import { ds } from './motor.js';

export const hoy = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
export const N = (x, d = 2) => isFinite(x) && x !== null && x !== '' ? Number(x).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–';
export const fch = s => s ? s.split('-').reverse().join('/') : '–';
export const FMT = {
  m: x => N(x), p: x => N(x, 3), p4: x => N(x, 4), n: x => N(x, 0), r: x => N(x, 4),
  pc: x => isFinite(x) ? N(x * 100) + '%' : '–', pc3: x => isFinite(x) ? N(x * 100, 3) + '%' : '–', pc4: x => isFinite(x) ? N(x * 100, 4) + '%' : '–',
  f: x => isFinite(x) ? fch(ds(x)) : '–', usd: x => isFinite(x) ? 'USD ' + N(x) : '–', ars: x => isFinite(x) ? '$ ' + N(x) : '–'
};
/* Lee 1.234.567,89 · 1234567.89 · 23,9 %. En montos, un punto seguido de 3 cifras es separador de miles. */
export const num = (t, tipo) => {
  t = String(t).replace(/[^\d.,\-]/g, ''); if (!/\d/.test(t)) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if ((t.match(/\./g) || []).length > 1 || (tipo == 'm' || tipo == 'n') && /^-?\d{1,3}\.\d{3}$/.test(t)) t = t.replace(/\./g, '');
  const x = parseFloat(t); return isFinite(x) ? (/^pc/.test(tipo) ? x / 100 : x) : null;
};
/* Texto para mostrar en un campo editable */
export const inTxt = (x, f) => f == 'pc' ? N(x * 100, Math.max(2, Math.min(6, (String(+(x * 100).toFixed(8)).split('.')[1] || '').length))) + '%' : FMT[f](x);
export const fija = (o, k, x) => { if (x == null || x === '') delete o[k]; else o[k] = x; };
export const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const pasoLindo = (d, n) => { const p = 10 ** Math.floor(Math.log10(d / n)), q = d / n / p; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; };
/* Copia al portapapeles las tablas de la sección, listas para pegar en Excel */
export async function copiaTablas(btn) {
  const x = [...document.querySelectorAll('main table:not(.lista)')].map(t => [...t.rows].map(r => [...r.cells].map(c => {
    const i = c.querySelector('input,select');
    return (i ? i.type == 'date' ? fch(i.value) : i.tagName == 'SELECT' ? i.selectedOptions[0]?.text : i.value : c.textContent).trim().replace(/\s+/g, ' ');
  }).join('\t')).join('\n')).join('\n\n');
  let ok = true;
  try { await navigator.clipboard.writeText(x); } catch { const a = document.createElement('textarea'); a.value = x; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); }
  const t = btn.textContent; btn.textContent = ok ? 'Copiada, pegala en Excel' : 'No se pudo copiar'; setTimeout(() => btn.textContent = t, 2500);
}
/* Carga de módulos bajo demanda. Si la pestaña quedó abierta con una versión vieja y el archivo ya no existe
   en el servidor (pasa después de cada publicación), recarga la página una vez para tomar la versión nueva */
export async function importa(fn) {
  try { const m = await fn(); try { sessionStorage.removeItem('calcu.recarga'); } catch {} return m; }
  catch (e) {
    let ya = false; try { ya = !!sessionStorage.getItem('calcu.recarga'); if (!ya) sessionStorage.setItem('calcu.recarga', '1'); } catch {}
    if (!ya) { location.reload(); throw new Error('Calcu se actualizó: recargando la página…'); }
    throw new Error('no se pudo cargar una parte de Calcu. Recargá la página (F5) y volvé a intentar.');
  }
}
