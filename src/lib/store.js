/* Estado compartido de toda la app: preferencias (S), datos de mercado (D) y cartera cargada.
   Los componentes se suscriben con useCalcu() y se vuelven a dibujar cuando algo cambia. */
import { useSyncExternalStore } from 'react';
import { FOTO, desdeFoto } from './foto.js';

const K = 'calcu.v1';
export const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const graba = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

const DEF = () => ({ tema: 'claro', casa: 'bolsa', base: 'c', cau: { t: {}, c: {} }, f: {}, let: {}, letg: {}, venc: false, inst: {}, bono: 'AL30', on: 'YM34', propios: {}, bg: {} });
export const S = Object.assign(DEF(), lee(K, {}));

/* Precios: en la versión publicada en Claude siempre los que trae la página; si no, los últimos descargados en este navegador */
export const PUB = import.meta.env.VITE_PUBLICADO == '1';
const guardado = PUB ? null : lee('calcu.datos', null);
export const D = guardado && guardado.ts > FOTO.ts ? guardado : desdeFoto();
export const EST = {};
/* Estado de la sesión que no se guarda: actualización en curso, cartera cargada */
export const R = { v: 0, andando: false, cart: null };
export const FER = new Set([...FOTO.fer, ...(PUB ? [] : lee('calcu.fer', []))]);

const subs = new Set();
export function avisa() { R.v++; subs.forEach(f => f()); }
/* Aplica un cambio a las preferencias, las guarda y avisa a la pantalla */
export function cambia(fn) { if (fn) fn(S); graba(K, S); avisa(); }
export function reinicia() { const t = S.tema; for (const k in S) delete S[k]; Object.assign(S, DEF(), { tema: t }); cambia(); }
export const useCalcu = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => R.v);
