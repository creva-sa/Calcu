/* Tablero de Datos de Creva, hecho dentro de Calcu */
import { useEffect, useRef, useState } from 'react';
import { useCalcu, S, D, cambia } from '../lib/store.js';
import { catalogo } from '../lib/mercado.js';
import { calc } from '../lib/instrumentos.js';
import { letras, letra } from '../lib/letras.js';
import { T, cargaJson, cargaEuro, cargaPrevDol, cargaRiesgo, cargaMacro, rueda, etqM } from '../lib/tablero.js';
import { N } from '../lib/util.js';
import Radio from '../components/Radio.jsx';

const BASE = location.origin + location.pathname;
const TK0 = ['AL30', 'AL35', 'AE38', 'AO27', 'AO28', 'AO29', 'YM34D', 'VSCTD', 'TLCMO', 'TMVE8', 'TXMD8'];
const hm = t => t ? new Date(t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Buenos_Aires' }) : '–';
const dm = t => t ? new Date(t).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' }) : '';
const sg = x => !isFinite(x) ? '' : x > 0 ? 'sube' : x < 0 ? 'baja' : '';
const vp = x => isFinite(x) ? (x > 0 ? '+' : '') + N(x) : '–';
const completa = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen?.(); else d.documentElement.requestFullscreen?.().catch(() => {}); };
const Flechas = ({ ant, sig, n }) => <span className="tbfl"><button type="button" aria-label={n + ': anterior'} onClick={ant}>‹</button><button type="button" aria-label={n + ': siguiente'} onClick={sig}>›</button></span>;

/* ---------- Encabezado ---------- */
function Reloj() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Argentina/Buenos_Aires', hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).formatToParts(t).map(x => [x.type, +x.value]));
  const a = (v, tot) => v / tot * 360, mano = (g, l, w, c) => <line x1="24" y1="24" x2={24 + l * Math.sin(g * Math.PI / 180)} y2={24 - l * Math.cos(g * Math.PI / 180)} stroke={c} strokeWidth={w} strokeLinecap="round" />;
  return <svg className="tbreloj" viewBox="0 0 48 48" role="img" aria-label={'Hora ' + p.hour + ':' + String(p.minute).padStart(2, '0')}>
    <circle cx="24" cy="24" r="22" fill="#0b1220" stroke="#5b6b86" strokeWidth="1.5" />
    {[...Array(12)].map((_, i) => <line key={i} x1={24 + 18 * Math.sin(i * Math.PI / 6)} y1={24 - 18 * Math.cos(i * Math.PI / 6)} x2={24 + 20.5 * Math.sin(i * Math.PI / 6)} y2={24 - 20.5 * Math.cos(i * Math.PI / 6)} stroke="#8a9ab5" strokeWidth={i % 3 ? 1 : 2} />)}
    {mano(a(p.hour % 12 + p.minute / 60, 12), 11, 2.6, '#e6edf7')}{mano(a(p.minute + p.second / 60, 60), 16, 1.8, '#e6edf7')}{mano(a(p.second, 60), 18, 1, '#64c72b')}<circle cx="24" cy="24" r="1.6" fill="#64c72b" />
  </svg>;
}
function Cuenta() {
  const [, set] = useState(0); useEffect(() => { const i = setInterval(() => set(x => x + 1), 1000); return () => clearInterval(i); }, []);
  const r = rueda(), h = Math.floor(r.faltan / 3600), m = Math.floor(r.faltan % 3600 / 60), s = r.faltan % 60;
  return <div className={'tbcta' + (r.abierta ? ' ab' : '')}><span>{r.abierta ? 'Cierra en' : 'Abre en'}</span><b>{h > 47 ? Math.round(h / 24) + ' días' : `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`}</b><small>Rueda 10:30 – 18:00</small></div>;
}
function Cab({ solo, cfg }) {
  const f = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' }).toUpperCase().replace(',', '');
  const z = S.tbz || 1;
  return <div className="tbh">
    <div className="tbfecha"><span>Fecha</span><b>{f}</b></div><Reloj />
    {solo && <a className="tvolver" href={BASE + '#inicio'} title="Volver a Calcu"><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>Calcu</a>}
    <div className="tbtit"><h1>CREVA</h1><p>Tablero de datos</p></div>
    <div className="tbctl" aria-label={'Tamaño de letra: ' + Math.round(z * 100) + '%'}>
      {solo && <><button type="button" aria-label="Pantalla completa" title="Pantalla completa" onClick={completa}><svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></button><Radio /></>}
      <button type="button" aria-label="Configurar activos de BYMA" title="Configurar activos de BYMA" onClick={cfg}><svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
      <button type="button" aria-label="Achicar letra" onClick={() => cambia(() => S.tbz = Math.max(.8, +(z - .1).toFixed(2)))}>–</button>
      <button type="button" aria-label="Agrandar letra" onClick={() => cambia(() => S.tbz = Math.min(1.5, +(z + .1).toFixed(2)))}>+</button>
    </div>
    <Cuenta />
  </div>;
}

/* ---------- Noticias ---------- */
function Noticias() {
  const L = T.j?.noticias?.lista || [], [pg, setPg] = useState(0), POR = 4, n = Math.max(1, Math.ceil(L.length / POR)), p = Math.min(pg, n - 1);
  return <section className="tbp tbnot"><div className="tbph"><h2>Noticias</h2><span>{L.length ? `Actualizado ${hm(T.j.noticias.at)} · ${L.length} noticias · ${p + 1}/${n}` : 'Cargando…'}</span><Flechas n="Noticias" ant={() => setPg((p - 1 + n) % n)} sig={() => setPg((p + 1) % n)} /></div>
    <div className="tbnl">{L.slice(p * POR, p * POR + POR).map(x => { const nuevo = Date.now() - Date.parse(x.publishedAt) < 36e5; return <article key={x.id || x.link}>
      <div className="tbtag"><span className={x.scope}>{x.scope == 'local' ? 'Local' : 'Global'}</span><em>{x.category}</em></div>
      <div><h3>{nuevo && <i>Nuevo</i>}<a href={x.link} target="_blank" rel="noopener noreferrer">{x.title}</a></h3>{x.summary && <p>{x.summary}</p>}<small>{x.source} · {hm(x.publishedAt)}</small></div></article>; })}
      {!L.length && <p className="tbvac">{T.j ? 'Sin noticias disponibles.' : 'Cargando noticias…'}</p>}</div></section>;
}

/* ---------- BYMA ---------- */
function filaB(t) {
  const q = D.q[t] || {}, let_ = /^[ST]\d\d[A-Z]\d$/.test(t), usd = !let_ && /^[A-Z0-9]{3,5}[DC]$/.test(t) && (D.q[t]?.g != 'letras');
  let tir = NaN, dur = NaN;
  try {
    if (let_) { const l = new Map(letras()).get(t); if (l) { const v = letra(t, l); tir = v.tirea; dur = v.dias / 365; } }
    else for (const g of ['bono', 'on']) { const C = catalogo(g), k = t.length > 4 && /[DCO]$/.test(t) ? t.slice(0, -1) : t; if (C[k]) { const v = calc(g, k, C[k]); tir = v.tir; dur = v.dur; break; } }
  } catch { }
  return { t, mon: usd ? 'US$' : '$', c: q.c, p: q.p, tir, dur };
}
function Byma({ abrir, setAbrir }) {
  const tk = S.tbTk?.length ? S.tbTk : TK0, [tx, setTx] = useState(tk.join(', '));
  return <section className="tbp tbbyma"><div className="tbph"><h2>BYMA</h2><span>{D.foto ? 'Precios guardados' : 'Precios ' + hm(D.ts)}</span></div>
    {abrir && <form className="tbcfg" onSubmit={e => { e.preventDefault(); const l = tx.toUpperCase().split(/[\s,;]+/).filter(Boolean); cambia(() => S.tbTk = l); setAbrir(false); }}>
      <label htmlFor="tb_tk">Activos (separados por coma)</label><textarea id="tb_tk" rows="3" value={tx} onChange={e => setTx(e.target.value)} />
      <div><button type="submit">Guardar</button><button type="button" onClick={() => { cambia(() => delete S.tbTk); setTx(TK0.join(', ')); setAbrir(false); }}>Valores iniciales</button><button type="button" onClick={() => setAbrir(false)}>Cerrar</button></div></form>}
    <div className="tbtab"><table><thead><tr><th>Ticker</th><th title="Moneda del precio">Mon.</th><th>Último precio</th><th>Var. % día</th><th>TIR bruta %</th><th title="Duration en años">Duration</th></tr></thead>
      <tbody>{tk.map(filaB).map(r => <tr key={r.t}><th>{r.t}</th><td>{r.mon}</td><td>{isFinite(r.c) ? N(r.c, r.c >= 1000 ? 0 : 2) : '–'}</td><td className={sg(r.p)}>{vp(r.p)}</td><td>{isFinite(r.tir) ? N(r.tir * 100) : '–'}</td><td>{isFinite(r.dur) ? N(r.dur) : '–'}</td></tr>)}</tbody></table></div>
    <p className="tbpie">Precio c/100 VN · Fuente: data912 (BYMA) · TIR y duration: cálculo de Calcu</p></section>;
}

/* ---------- Gráficos de macroeconomía ---------- */
const COL = ['#4a8fe8', '#d9a21b', '#19b3a8', '#64c72b', '#e0709e'];
function Grafico({ m }) {
  const ref = useRef(), [w, setW] = useState(300), [hv, setHv] = useState(null);
  useEffect(() => { const ro = new ResizeObserver(e => setW(Math.max(160, e[0].contentRect.width))); ro.observe(ref.current); return () => ro.disconnect(); }, []);
  /* series de escalas muy distintas (inflación mensual e interanual) van en gráficos separados, sin doble eje */
  const max = m.s.map(s => Math.max(...s[1].map(x => Math.abs(x[1])).filter(isFinite)));
  const grupos = max.length > 1 && Math.max(...max) / Math.min(...max) > 6 ? m.s.map((s, i) => [[s, i]]) : [m.s.map((s, i) => [s, i])];
  const H = grupos.length > 1 ? 92 : 170;
  return <div ref={ref} className="tbgr">{grupos.map((g, gi) => {
    const ks = [...new Set(g.flatMap(([s]) => s[1].map(x => x[0])))].sort(), vs = g.flatMap(([s]) => s[1].map(x => x[1])).filter(isFinite);
    if (!ks.length) return null;
    let lo = Math.min(...vs), hi = Math.max(...vs); const pad = (hi - lo) * .08 || 1; lo -= pad; hi += pad; if (lo > 0 && lo < (hi - lo) * .6) lo = Math.min(lo, 0);
    const L = 42, R = 8, Tp = 8, B = 18, X = i => L + (ks.length < 2 ? 0 : i / (ks.length - 1) * (w - L - R)), Y = v => Tp + (1 - (v - lo) / (hi - lo)) * (H - Tp - B);
    const tks = [0, 1, 2, 3].map(i => lo + (hi - lo) * i / 3), xi = [0, Math.floor((ks.length - 1) / 2), ks.length - 1];
    return <svg key={gi} width={w} height={H} onMouseLeave={() => setHv(null)} onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left; let b = 0; ks.forEach((_, i) => { if (Math.abs(X(i) - x) < Math.abs(X(b) - x)) b = i; }); setHv(ks[b]); }}>
      {tks.map((v, i) => <g key={i}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#26324a" /><text x={L - 5} y={Y(v) + 3.5} textAnchor="end">{N(v, Math.abs(hi - lo) < 10 ? 1 : 0)}</text></g>)}
      {lo < 0 && hi > 0 && <line x1={L} x2={w - R} y1={Y(0)} y2={Y(0)} stroke="#5b6b86" />}
      {xi.map(i => <text key={i} x={X(i)} y={H - 4} textAnchor={i == 0 ? 'start' : i == ks.length - 1 ? 'end' : 'middle'}>{etqM(ks[i])}</text>)}
      {g.map(([s, i]) => { const pts = s[1].filter(x => isFinite(x[1])).map(x => [X(ks.indexOf(x[0])), Y(x[1])]); return <polyline key={i} points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={COL[i]} strokeWidth="2" strokeLinejoin="round" />; })}
      {hv && <line x1={X(ks.indexOf(hv))} x2={X(ks.indexOf(hv))} y1={Tp} y2={H - B} stroke="#8a9ab5" strokeDasharray="3 3" />}
      {hv && g.map(([s, i]) => { const p = s[1].find(x => x[0] == hv); return p && isFinite(p[1]) ? <circle key={i} cx={X(ks.indexOf(hv))} cy={Y(p[1])} r="3.5" fill={COL[i]} stroke="#0f1622" strokeWidth="1.5" /> : null; })}
    </svg>;
  })}
    {hv && <div className="tbtip"><b>{etqM(hv)}</b>{m.s.map(([n, l], i) => { const p = l.find(x => x[0] == hv); return p ? <span key={n}><i style={{ background: COL[i] }} />{n}: {N(p[1], m.d)}{m.suf || ''}</span> : null; })}</div>}
  </div>;
}
function Macro({ m }) {
  const ult = m.s.map(([n, l], i) => { const x = l.filter(y => isFinite(y[1])).pop(); return x && <span key={n}><i style={{ background: COL[i] }} />{n} <b>{N(x[1], m.d)}{m.suf || ''}</b></span>; });
  const fin = m.s[0][1].filter(y => isFinite(y[1])).pop();
  return <div className="tbmac"><h3>{m.t}</h3><p className="tbst">{m.st}</p><div className="tbley">{ult}</div><Grafico m={m} /><p className="tbpie">Último dato: {fin ? etqM(fin[0]) : '–'} · {m.f}</p></div>;
}

/* ---------- Columna derecha: índices y macroeconomía, por páginas ---------- */
function Derecha() {
  const M = T.macro || [], pags = 1 + Math.ceil(M.length / 4), [pg, setPg] = useState(0), p = Math.min(pg, pags - 1);
  const I = T.j?.indices?.lista || [], rp = riesgo();
  return <section className="tbp tbder"><div className="tbph"><h2>{p == 0 ? 'Índices' : 'Macroeconomía'}</h2><span>{p == 0 ? (T.j ? 'Actualizado ' + hm(T.j.indices?.at) : 'Cargando…') : `${p}/${pags - 1}`}</span><Flechas n="Índices y macroeconomía" ant={() => setPg((p - 1 + pags) % pags)} sig={() => setPg((p + 1) % pags)} /></div>
    {p == 0 ? <div className="tbtab"><table className="tbidx"><thead><tr><th>Índice</th><th>Símbolo</th><th>Último</th><th>% Var.</th><th>Referencia</th></tr></thead>
      <tbody>{I.map(x => { const vivo = x.abre && x.cierra && Date.now() >= x.abre && Date.now() <= x.cierra && Date.now() - x.marketTime < 30 * 6e4; return <tr key={x.symbol}><th><small>{x.country}</small> {x.name}</th><td className="sim">{x.displaySymbol}</td><td>{N(x.price, x.symbol == '^TNX' ? 3 : 2)}{x.symbol == '^TNX' ? '%' : ''}</td><td className={sg(x.changePercent)}>{vp(x.changePercent)}%</td><td className="ref">{vivo ? <><i className="vivo" />En vivo</> : 'Cierre ' + dm(x.marketTime)}</td></tr>; })}
        {rp && <tr><th><small>AR</small> Riesgo país ARG</th><td className="sim">RPAR</td><td>{N(rp.v, 0)} pb</td><td className={sg(-rp.d)}>{isFinite(rp.d) ? (rp.d > 0 ? '▲ ' : '▼ ') + N(Math.abs(rp.d), 0) + ' pb' : '–'}</td><td className="ref">{rp.f}</td></tr>}
        {!I.length && <tr><td colSpan="5" className="tbvac">{T.j ? 'Sin datos de índices.' : 'Cargando índices…'}</td></tr>}</tbody></table>
      <p className="tbpie">Fuente: Yahoo Finance (actualización cada 10 minutos) · Riesgo país: {rp?.src || '–'}</p></div>
      : <div className="tbmacs">{M.slice((p - 1) * 4, p * 4).map(m => <Macro key={m.id} m={m} />)}</div>}
    {p > 0 && !M.length && <p className="tbvac">{T.macroErr || 'Cargando indicadores…'}</p>}
  </section>;
}
/* Riesgo país: el dato del día (Ámbito, vía el proceso automático) o el último cierre (ArgentinaDatos) */
function riesgo() {
  const h = T.rp || [], ant = h.length > 1 ? h[h.length - 1] : null, j = T.j?.riesgo;
  if (j?.value && Date.now() - Date.parse(j.at) < 864e5) { const prev = j.prevClose || (isFinite(j.changePercent) ? j.value / (1 + j.changePercent / 100) : ant?.valor); return { v: j.value, d: j.value - prev, pc: j.changePercent, f: (j.source || 'Rava') + ' · ' + (j.hora || hm(j.at)), src: j.source || 'Rava' }; }
  if (!ant) return null; const a2 = h[h.length - 2];
  return { v: ant.valor, d: a2 ? ant.valor - a2.valor : NaN, pc: a2 ? (ant.valor / a2.valor - 1) * 100 : NaN, f: 'Cierre ' + ant.fecha.slice(8, 10) + '/' + ant.fecha.slice(5, 7), src: 'ArgentinaDatos' };
}

/* ---------- Franja inferior ---------- */
function Franja() {
  const ref = useRef(), pv = T.prevDol || {}, dol = D.dolx || {}, mov = d => ref.current?.scrollBy({ left: d * ref.current.clientWidth * .8, behavior: 'smooth' });
  const DL = [['blue', 'Dólar blue'], ['contadoconliqui', 'Dólar CCL'], ['mayorista', 'Dólar mayorista'], ['tarjeta', 'Dólar tarjeta'], ['oficial', 'Dólar oficial'], ['cripto', 'Dólar cripto']];
  const tarj = (k, n, x, c, pvv, f, src) => { const ch = pvv ? (x / pvv - 1) * 100 : NaN; return <div className="tbc" key={k}><span>{n}</span><b>{isFinite(x) ? '$ ' + N(x) : '–'}</b><em className={sg(ch)}>{isFinite(ch) ? (ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : '= ') + N(Math.abs(ch)) + '%' : ''}{isFinite(c) ? <> Compra $ {N(c)}</> : null}</em><small>Fte. {src} · Act. {hm(f)}</small></div>; };
  const rv = T.j?.mep, rava = rv?.value && Date.now() - Date.parse(rv.at) < 864e5;
  const mep = rava ? { v: rv.value, ant: rv.prevClose, f: rv.at } : dol.bolsa, ch = rava ? rv.changePercent : mep && pv.bolsa ? (mep.v / pv.bolsa.v - 1) * 100 : NaN, rp = riesgo(), MP = T.j?.materias?.lista || [];
  return <div className="tbf">
    <div className="tbc tbmep"><span>Dólar MEP</span><b>{mep ? '$ ' + N(mep.v) : '–'}</b><em className={sg(ch)}>{isFinite(ch) ? (ch > 0 ? '▲ ' : '▼ ') + N(Math.abs(ch)) + '%' : ''}{rava ? (rv.prevClose ? <> Anterior $ {N(rv.prevClose)}</> : null) : mep ? <> Compra $ {N(mep.c)}</> : null}</em><small>{rava ? 'Fte. Rava · Act. ' + (rv.hora || hm(rv.at)) : 'Fte. DolarApi · Act. ' + hm(mep?.f)}</small></div>
    <button type="button" className="tbfb" aria-label="Ver cotizaciones anteriores" onClick={() => mov(-1)}>‹</button>
    <div className="tbtr" ref={ref}>
      {DL.map(([k, n]) => dol[k] ? tarj(k, n, dol[k].v, dol[k].c, pv[k]?.v, dol[k].f, 'DolarApi') : null)}
      {T.eur && tarj('eur', 'Euro oficial', T.eur.venta, T.eur.compra, null, T.eur.fechaActualizacion, 'DolarApi')}
      {MP.map(x => <div className="tbc" key={x.symbol}><span>{x.name}</span><b>{N(x.price)}</b><em className={sg(x.changePercent)}>{isFinite(x.changePercent) ? (x.changePercent > 0 ? '▲ ' : x.changePercent < 0 ? '▼ ' : '= ') + N(Math.abs(x.changePercent)) + '%' : ''} {x.unit}</em><small>Fte. Yahoo · Act. {hm(x.marketTime)}</small></div>)}
    </div>
    <button type="button" className="tbfb" aria-label="Ver más cotizaciones" onClick={() => mov(1)}>›</button>
    <div className="tbc tbrp"><span>Riesgo país</span><b>{rp ? N(rp.v, 0) + ' pb' : '–'}</b><em>{rp && isFinite(rp.d) ? `${rp.d > 0 ? '▲' : '▼'} ${N(Math.abs(rp.d), 0)} pb (${vp(rp.pc)}%)` : ''}</em><small>{rp ? 'Fte. ' + rp.f : ''}</small></div>
  </div>;
}

export default function Tablero({ solo }) {
  useCalcu(); const [cfg, setCfg] = useState(false);
  useEffect(() => {
    cargaJson(); cargaEuro(); cargaPrevDol(); cargaRiesgo(); cargaMacro();
    const a = setInterval(() => { if (!document.hidden) { cargaJson(); cargaEuro(); } }, 60e3);
    return () => clearInterval(a);
  }, []);
  return <div className={'tablero' + (solo ? ' solo' : '')}><div className="tb" style={{ zoom: S.tbz || 1 }}>
    <Cab solo={solo} cfg={() => setCfg(!cfg)} />
    <div className="tbb"><Noticias /><Byma abrir={cfg} setAbrir={setCfg} /><Derecha /></div>
    <Franja /></div>
    {!solo && <a className="tabext" href={BASE + '?solo=1#tablero'} target="_blank" rel="noopener">Abrir en una pestaña nueva ↗</a>}
  </div>;
}
