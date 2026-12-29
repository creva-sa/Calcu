/* Buscador de instrumentos: busca por ticker (con o sin la letra final O, D o C), emisor, clase, ISIN o vencimiento,
   sin importar mayúsculas, tildes ni el orden de las palabras; tolera un error de tipeo en palabras largas */
import { useMemo, useRef, useState } from 'react';

const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9%.,/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
/* Un error de tipeo: sustitución, inserción, borrado o letras vecinas cambiadas */
function casi(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] == b[i]) i++;
  if (i == a.length && i == b.length) return true;
  return a.slice(i + 1) == b.slice(i + 1) || a.slice(i) == b.slice(i + 1) || a.slice(i + 1) == b.slice(i) || (a[i] == b[i + 1] && a[i + 1] == b[i] && a.slice(i + 2) == b.slice(i + 2));
}
export function puntaje(q, it) {
  const t = it.t.toLowerCase(), toks = norm(q).split(' ').filter(Boolean); if (!toks.length) return 1;
  const qq = toks.join(' ').replace(/ /g, '');
  if ([t, t + 'o', t + 'd', t + 'c'].includes(qq)) return 1000;
  let p = t.startsWith(qq) ? 600 : 0;
  for (const k of toks) {
    if (t.startsWith(k) || (t + 'o').startsWith(k)) { p += 120; continue; }
    if (it.pal.some(w => w.startsWith(k))) { p += 60; continue; }
    if (it.h.includes(k)) { p += 25; continue; }
    if (k.length >= 4 && !/\d/.test(k) && it.pal.some(w => casi(w.slice(0, k.length + 1), k) || casi(w, k))) { p += 8; continue; }
    return 0;
  }
  return p;
}
export default function Buscador({ id, items, valor, alElegir, etiqueta = 'Instrumento' }) {
  const [q, setQ] = useState(null), [act, setAct] = useState(0), lista = useRef();
  const idx = useMemo(() => items.map(x => { const h = norm([x.t, x.t + 'O', x.t + 'D', x.n, x.em, x.extra].join(' ')); return { ...x, h, pal: h.split(' ') }; }), [items]);
  const res = useMemo(() => q == null ? [] : idx.map(x => [x, puntaje(q, x)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || a[0].orden - b[0].orden).slice(0, 60).map(x => x[0]), [q, idx]);
  const sel = idx.find(x => x.t == valor), abierto = q != null;
  const elige = x => { if (x) alElegir(x.t); setQ(null); };
  const mueve = d => { const n = Math.max(0, Math.min(res.length - 1, act + d)); setAct(n); lista.current?.children[n]?.scrollIntoView({ block: 'nearest' }); };
  return <div className="busca">
    <input id={id} type="search" role="combobox" aria-expanded={abierto} aria-controls={id + '_l'} aria-autocomplete="list" autoComplete="off" spellCheck="false"
      placeholder="Ticker, empresa, clase o año de vencimiento" value={abierto ? q : sel ? sel.et : ''}
      onFocus={e => { setQ(''); setAct(0); requestAnimationFrame(() => e.target.select()); }} onBlur={() => setQ(null)}
      onChange={e => { setQ(e.target.value); setAct(0); }}
      onKeyDown={e => { if (e.key == 'ArrowDown') { e.preventDefault(); mueve(1); } else if (e.key == 'ArrowUp') { e.preventDefault(); mueve(-1); } else if (e.key == 'Enter') { e.preventDefault(); elige(res[act]); e.target.blur(); } else if (e.key == 'Escape') { setQ(null); e.target.blur(); } }} />
    {abierto && <ul className="busl" id={id + '_l'} role="listbox" aria-label={etiqueta} ref={lista}>
      {res.length ? res.map((x, i) => <li key={x.t} role="option" aria-selected={i == act} className={(i == act ? 'act' : '') + (x.t == valor ? ' sel' : '')} onMouseDown={e => { e.preventDefault(); elige(x); e.currentTarget.closest('.busca').querySelector('input').blur(); }} onMouseEnter={() => setAct(i)}>
        <b>{x.et}</b><span>{x.n}</span><small>{x.info}</small></li>) : <li className="nada">Sin resultados para “{q}”</li>}
      {res.length == 60 && <li className="nada">Hay más resultados: escribí algo más para acotar.</li>}
    </ul>}
  </div>;
}
