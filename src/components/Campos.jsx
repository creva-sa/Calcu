/* Campos editables con formato argentino: muestran el número formateado y, al escribir, conservan lo tipeado */
import { useState } from 'react';
import { inTxt, num } from '../lib/util.js';

export function Num({ value, fmt = 'm', onValue, mod, className = '', placeholder, ...p }) {
  const [txt, setTxt] = useState(null);
  const shown = txt ?? (value == null || !isFinite(value) ? '' : inTxt(value, fmt));
  return <input {...p} inputMode="decimal" autoComplete="off" placeholder={placeholder}
    className={(className + (mod ? ' mod' : '')).trim() || undefined} value={shown}
    onFocus={e => { setTxt(shown); const t = e.target; requestAnimationFrame(() => t.select()); }}
    onChange={e => { setTxt(e.target.value); onValue(num(e.target.value, fmt)); }}
    onBlur={() => setTxt(null)}
    onKeyDown={e => { if (e.key == 'Enter') e.target.blur(); }} />;
}
