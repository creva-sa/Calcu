/* Calificación de riesgo de las ON, por emisor y en escala nacional (FIX "(arg)" o Moody's Local ".ar").
   Los valores iniciales salen de fuentes públicas citadas; cualquiera se puede cambiar desde la página
   (queda guardado en el navegador). Una ON puede tener una nota distinta a la de su emisor: en ese caso se carga a mano. */
import { S } from './store.js';

export const NOTAS = ['AAA', 'AA+', 'AA', 'AA-', 'A+', 'A', 'A-', 'BBB+', 'BBB', 'BBB-', 'BB+', 'BB', 'BB-', 'B', 'CCC', 'CC', 'C', 'D'];
export const CATS = ['AAA', 'AA', 'A', 'BBB', 'BB o menor', 'Sin dato'];
export const categoria = r => !r ? 'Sin dato' : r == 'AAA' ? 'AAA' : /^AA/.test(r) ? 'AA' : /^A/.test(r) ? 'A' : /^BBB/.test(r) ? 'BBB' : 'BB o menor';

const FIX26 = 'FIX SCR, informe "Corporates Argentina: estadísticas comparativas" 1.er semestre 2026 (Ámbito, 2026)';
/* [patrón del nombre del emisor, clave, nombre, nota, fuente] */
export const EMISORES = [
  [/YPF ENERG|YPF LUZ/, 'YPFLUZ', 'YPF Luz', 'AAA', FIX26],
  [/\bYPF\b/, 'YPF', 'YPF', 'AAA', FIX26],
  [/PAMPA/, 'PAMPA', 'Pampa Energía', 'AAA', FIX26],
  [/PAN AMERICAN/, 'PAE', 'Pan American Energy', 'AAA', FIX26],
  [/TECPETROL/, 'TECPETROL', 'Tecpetrol', 'AAA', FIX26],
  [/PLUSPETROL/, 'PLUSPETROL', 'Pluspetrol', 'AAA', FIX26],
  [/VISTA/, 'VISTA', 'Vista Energy', 'AAA', FIX26],
  [/OLDELVAL|OLEODUCTOS DEL VALLE/, 'OLDELVAL', 'Oldelval', 'AAA', FIX26],
  [/CENTRAL PUERTO/, 'CEPU', 'Central Puerto', 'AAA', FIX26],
  [/MERCADO ?LIBRE/, 'MELI', 'Mercado Libre', 'AAA', FIX26],
  [/TELECOM/, 'TELECOM', 'Telecom Argentina', 'AAA', FIX26],
  [/ARCOR/, 'ARCOR', 'Arcor', 'AAA', FIX26],
  [/ALUAR/, 'ALUAR', 'Aluar', 'AAA', FIX26],
  [/LOMA NEGRA/, 'LOMA', 'Loma Negra', 'AAA', FIX26],
  [/AEROPUERTOS|AA2000/, 'AA2000', 'Aeropuertos Argentina 2000', 'AAA', FIX26],
  [/IRSA/, 'IRSA', 'IRSA', 'AAA', FIX26],
  [/CRESUD/, 'CRESUD', 'Cresud', 'AAA', FIX26],
  [/CONSULTATIO/, 'CONSULTATIO', 'Consultatio', 'AAA', FIX26],
  [/PROFERTIL/, 'PROFERTIL', 'Profertil', 'AAA', FIX26],
  [/BBVA/, 'BBVA', 'BBVA Argentina', 'AAA', 'FIX SCR, informe de calificación de BBVA Argentina, junio 2026'],
  [/GENNEIA/, 'GENNEIA', 'Genneia', 'AA', "Moody's Local Argentina, informe de calificación de Genneia"],
  [/EDENOR|DISTRIB.*NORTE/, 'EDENOR', 'Edenor', 'AA-', "Moody's Local AR, suba de A.ar a AA-.ar (Edenor, formulario 6-K, agosto 2026)"],
  [/RIZOBACTER/, 'RIZOBACTER', 'Rizobacter', 'CC', 'FIX SCR (Ámbito, informe 2025)'],
  [/GENERACION MEDITERRANEA|GEMSA/, 'GEMSA', 'Generación Mediterránea', 'D', 'FIX SCR (Ámbito, informe 2025)'],
];
const nrm = s => String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const limpia = s => nrm(s).replace(/\s*·.*$/, '').replace(/\b(S\.?A\.?U?|S\.?R\.?L|SOCIEDAD ANONIMA|ARGENTINA)\b\.?/g, '').replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
/* Emisor de una ON del catálogo: clave, nombre a mostrar, nota y de dónde sale */
export function emisorON(o) {
  const n = o?.em || o?.n || '', u = nrm(n), e = EMISORES.find(x => x[0].test(u));
  const clave = e ? e[1] : limpia(n) || '—', propia = S.calif?.[clave];
  return { clave, nombre: e ? e[2] : n.replace(/\s*·.*$/, '') || '—', nota: propia !== undefined ? propia || null : e ? e[3] : null, fuente: propia !== undefined ? 'cargada por vos' : e ? e[4] : null };
}
