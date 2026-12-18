import { useState } from 'react';
import { useCalcu, S, cambia } from '../lib/store.js';
import { selloTxt } from '../lib/mercado.js';
import { copiaTablas } from '../lib/util.js';
import { form } from '../lib/formulas.js';

export const Cab = ({ t, d, id, sub }) => <div className={'tit' + (sub ? ' tsub' : '')} id={id}>{sub ? <h2>{t}</h2> : <h1>{t}</h1>}{d && <p>{d}</p>}</div>;
export const Sello = () => { useCalcu(); return <p className="sello">{selloTxt()}</p>; };
export const BtnCopia = ({ txt = 'Copiar tabla' }) => <button className="b2" onClick={e => copiaTablas(e.currentTarget)}>{txt}</button>;
export const Seg = ({ label, ops, val, set }) => <div className="seg" role="group" aria-label={label}>{ops.map(([k, n]) => <button key={k} aria-pressed={val == k} onClick={() => set(k)}>{n}</button>)}</div>;

/* Panel para reescribir las fórmulas de una hoja */
export function Formulas({ hoja, filas, vars, titulo = 'Modificar fórmulas' }) {
  useCalcu();
  const F = filas.filter(r => r[3]), ids = F.map(r => r[0]);
  return <details className="formulas"><summary>{titulo}</summary>
    <p>Cada cálculo se puede reescribir. Operadores + − * / ^ y funciones <code>si(cond; a; b)</code>, <code>redondear(x; dec)</code>, <code>entero(x)</code>, <code>min</code>, <code>max</code>, <code>dias360(a; b)</code>. Vaciá el campo para volver a la fórmula original.</p>
    <p>Datos disponibles: {vars.map(x => <code key={x}>{x} </code>)}</p>
    {F.map((r, i) => <Formula key={r[0] + (S.f[hoja + '.' + r[0]] ?? '')} hoja={hoja} r={r} ok={new Set([...vars, ...ids.slice(0, i)])} ids={ids} />)}
  </details>;
}
function Formula({ hoja, r, ok, ids }) {
  const k = hoja + '.' + r[0], [txt, setTxt] = useState(S.f[k] ?? r[3]), [err, setErr] = useState('');
  const valida = t => {
    t = t.trim(); if (!t || t === r[3]) { setErr(''); if (S.f[k]) cambia(() => delete S.f[k]); return; }
    try { for (const x of form(t).usa) if (!ok.has(x)) throw Error(ids.includes(x) ? `“${x}” se calcula después de este renglón` : 'Dato desconocido: ' + x); setErr(''); cambia(() => S.f[k] = t); }
    catch (e) { setErr(e.message + '. Se mantiene la fórmula anterior.'); }
  };
  const id = 'f_' + hoja + '_' + r[0];
  return <label htmlFor={id}><span>{r[1]} <code>{r[0]}</code></span>
    <input id={id} value={txt} spellCheck="false" autoComplete="off" className={err ? 'mal' : S.f[k] ? 'mod' : undefined}
      onChange={e => setTxt(e.target.value)} onBlur={() => { valida(txt); if (!txt.trim()) setTxt(r[3]); }} onKeyDown={e => e.key == 'Enter' && e.target.blur()} />
    <em>{err}</em></label>;
}
