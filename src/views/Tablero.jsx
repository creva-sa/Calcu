/* Tablero de Datos de Creva, hecho dentro de Calcu */
import { useEffect, useRef, useState } from 'react';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '../tablero.css';
import { useCalcu, S, D, cambia } from '../lib/store.js';
import { catalogo } from '../lib/mercado.js';
import { calc } from '../lib/instrumentos.js';
import { letras, letra } from '../lib/letras.js';
import { T, cargaJson, cargaEuro, cargaPrevDol, cargaRiesgo, cargaMacro, rueda, etqM } from '../lib/tablero.js';
import { N } from '../lib/util.js';
import Radio from '../components/Radio.jsx';

const BASE = location.origin + location.pathname;
const TK0 = ['AL30', 'AL35', 'AE38', 'AO27', 'AO28', 'AO29', 'YM34D', 'VSCTD', 'TLCMO', 'TMVE8', 'TXMD8'];
const IDX = ['^IXIC', '^GSPC', '^DJI', '^N225', '^MERV', 'NQ=F', 'ES=F', '^BVSP'];
const MAT = ['CL=F', 'BZ=F', 'GC=F', 'SI=F', 'ZS=F', 'ZC=F', 'ZW=F'];
const TZ = 'America/Argentina/Buenos_Aires';
const hm = t => t ? new Date(t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }) : '–';
const dm = t => t ? new Date(t).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', timeZone: TZ }) : '';
const sg = x => !isFinite(x) ? 'igual' : x > 0 ? 'sube' : x < 0 ? 'baja' : 'igual';
const fl = x => x > 0 ? '▲' : x < 0 ? '▼' : '=';
const vp = x => isFinite(x) ? (x > 0 ? '+' : '') + N(x) : '–';
const completa = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen?.(); else d.documentElement.requestFullscreen?.().catch(() => {}); };
const Tuerca = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>;
const Flechas = ({ ant, sig, n }) => <span className="tbfl"><button type="button" aria-label={n + ': anterior'} onClick={ant}>‹</button><button type="button" aria-label={n + ': siguiente'} onClick={sig}>›</button></span>;

/* ---------- Encabezado ---------- */
function Reloj() {
  const [t, setT] = useState(new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', minute: 'numeric', second: 'numeric', hour12: false }).formatToParts(t).map(x => [x.type, +x.value]));
  const pt = (g, l) => [24 + l * Math.sin(g * Math.PI / 180), 24 - l * Math.cos(g * Math.PI / 180)];
  const mano = (g, l, w, c) => { const [x, y] = pt(g, l), [x0, y0] = pt(g + 180, l * .18); return <line x1={x0} y1={y0} x2={x} y2={y} stroke={c} strokeWidth={w} strokeLinecap="round" />; };
  return <svg className="tbreloj" viewBox="0 0 48 48" role="img" aria-label={`Hora ${p.hour}:${String(p.minute).padStart(2, '0')}`}>
    <circle cx="24" cy="24" r="22.5" fill="#0b1324" stroke="#64748b" strokeWidth="1.3" />
    {[...Array(12)].map((_, i) => { const [a, b] = pt(i * 30, 18.5), [c, d] = pt(i * 30, 21); return <line key={i} x1={a} y1={b} x2={c} y2={d} stroke="#94a3b8" strokeWidth={i % 3 ? .8 : 1.6} />; })}
    {mano((p.hour % 12 + p.minute / 60) * 30, 11, 2.6, '#f1f5f9')}{mano((p.minute + p.second / 60) * 6, 16.5, 1.8, '#f1f5f9')}{mano(p.second * 6, 18.5, .9, '#ef4444')}
    <circle cx="24" cy="24" r="1.5" fill="#ef4444" />
  </svg>;
}
function Cuenta() {
  const [, set] = useState(0); useEffect(() => { const i = setInterval(() => set(x => x + 1), 1000); return () => clearInterval(i); }, []);
  const r = rueda(), h = Math.floor(r.faltan / 3600), m = Math.floor(r.faltan % 3600 / 60), s = r.faltan % 60;
  return <div className={'tbcta' + (r.abierta ? ' ab' : '')}><span>{r.abierta ? 'Cierra en' : 'Abre en'}</span><b className="mono">{h > 47 ? Math.round(h / 24) + ' días' : `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`}</b><small>Rueda 10:30 – 18:00</small></div>;
}
function Cab({ solo, cfg }) {
  const f = new Date().toLocaleDateString('es-AR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ }).toUpperCase().replace(',', '');
  const z = S.tbz || 1;
  return <div className="tbh">
    <div className="tbfecha"><span>Fecha</span><b className="mono">{f}</b></div>
    <div className="tbrel"><Reloj />{solo && <a className="tvolver" href={BASE + '#inicio'} title="Volver a Calcu"><svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>Calcu</a>}</div>
    <div className="tbtit"><h1>CREVA</h1><p>Tablero de datos</p></div>
    <div className="tbctl">
      {solo && <><button type="button" aria-label="Pantalla completa" title="Pantalla completa" onClick={completa}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button><Radio /></>}
      <button type="button" aria-label="Configurar activos de BYMA" title="Configurar activos de BYMA" onClick={cfg}><Tuerca /></button>
      <button type="button" aria-label={`Achicar letra (${Math.round(z * 100)}%)`} onClick={() => cambia(() => S.tbz = Math.max(.8, +(z - .1).toFixed(2)))}>–</button>
      <button type="button" aria-label={`Agrandar letra (${Math.round(z * 100)}%)`} onClick={() => cambia(() => S.tbz = Math.min(1.5, +(z + .1).toFixed(2)))}>+</button>
    </div>
    <Cuenta />
  </div>;
}

/* ---------- Noticias (4 por página, pasan solas cada 20 segundos, con deslizamiento) ---------- */
const VISTAS = new Set(), NUEVAS = new Set();
function Noticias() {
  const L = T.j?.noticias?.lista || [], [pg, setPg] = useState(0), [dir, setDir] = useState(1), POR = 4, n = Math.max(1, Math.ceil(L.length / POR)), p = pg % n;
  useEffect(() => { const i = setInterval(() => { setDir(1); setPg(x => x + 1); }, 20e3); return () => clearInterval(i); }, [pg]);
  /* noticias que llegan después de abrir el tablero: se marcan para titilar la primera vez que se ven */
  const at = T.j?.noticias?.at;
  useEffect(() => {
    if (!L.length) return; const primera = !VISTAS.size; let pos = -1;
    L.forEach((x, i) => { const k = x.id || x.link; if (!VISTAS.has(k)) { VISTAS.add(k); if (!primera) { NUEVAS.add(k); if (pos < 0) pos = i; } } });
    if (pos >= 0) { setDir(1); setPg(Math.floor(pos / POR)); } /* lleva a la página de la noticia nueva */
  }, [at]);
  const ir = d => { setDir(d); setPg(p + d + n); };
  return <section className="tbp tbnot"><div className="tbph"><h2>Noticias</h2><span className="act mono">{L.length ? `Actualizado ${hm(T.j.noticias.at)} · ${L.length} noticias` : 'Cargando…'}</span><Flechas n="Noticias" ant={() => ir(-1)} sig={() => ir(1)} /></div>
    <div className="tbnl desliza" key={p} style={{ '--dx': dir > 0 ? '100%' : '-100%' }}>{L.slice(p * POR, p * POR + POR).map(x => { const k = x.id || x.link, nuevo = Date.now() - Date.parse(x.publishedAt) < 36e5, tit = NUEVAS.has(k); return <article key={k} className={tit ? 'titila' : ''} onAnimationEnd={e => { if (e.animationName == 'tbTit') { NUEVAS.delete(k); e.currentTarget.classList.remove('titila'); } }}>
      <span className={'tbtag ' + x.scope}>{x.scope == 'local' ? 'Local' : 'Global'}</span><span className="tbcat">{x.category}</span>
      <div><h3>{nuevo && <i>Nuevo</i>}<a href={x.link} target="_blank" rel="noopener noreferrer">{x.title}</a></h3>{x.summary && <p>{x.summary}</p>}<small>{x.source} · <span className="mono">{hm(x.publishedAt)}</span></small></div></article>; })}
      {!L.length && <p className="tbvac">{T.j ? 'Sin noticias disponibles.' : 'Cargando noticias…'}</p>}</div></section>;
}

/* ---------- BYMA ---------- */
function filaB(t) {
  const q = D.q[t] || {}, let_ = /^[ST]\d\d[A-Z]\d$/.test(t), usd = !let_ && /^[A-Z0-9]{3,5}[DC]$/.test(t);
  let tir = NaN, dur = NaN;
  try {
    if (let_) { const l = new Map(letras()).get(t); if (l) { const v = letra(t, l); tir = v.tirea; dur = v.dias / 365; } }
    else for (const g of ['bono', 'on']) { const C = catalogo(g), k = t.length > 4 && /[DCO]$/.test(t) ? t.slice(0, -1) : t; if (C[k]) { const v = calc(g, k, C[k]); tir = v.tir; dur = v.dur; break; } }
  } catch { }
  return { t, mon: usd ? 'US$' : '$', c: q.c, p: q.p, tir, dur };
}
function Byma({ abrir, setAbrir }) {
  const tk = S.tbTk?.length ? S.tbTk : TK0, [tx, setTx] = useState(tk.join(', '));
  return <section className="tbp tbbyma"><div className="tbph"><h2>BYMA</h2><span className="act mono">{D.foto ? 'Precios guardados' : 'Actualizado ' + hm(D.ts)}</span><button type="button" className="gear" aria-label="Configurar activos de BYMA" onClick={() => setAbrir(!abrir)}><Tuerca /></button></div>
    {abrir && <form className="tbcfg" onSubmit={e => { e.preventDefault(); const l = tx.toUpperCase().split(/[\s,;]+/).filter(Boolean); cambia(() => S.tbTk = l); setAbrir(false); }}>
      <label htmlFor="tb_tk">Activos (separados por coma)</label><textarea id="tb_tk" rows="3" value={tx} onChange={e => setTx(e.target.value)} />
      <div><button type="submit">Guardar</button><button type="button" onClick={() => { cambia(() => delete S.tbTk); setTx(TK0.join(', ')); setAbrir(false); }}>Valores iniciales</button><button type="button" onClick={() => setAbrir(false)}>Cerrar</button></div></form>}
    <div className="tbt" role="table" aria-label="Activos de BYMA" style={{ '--n': tk.length }}>
      <div className="th" role="row"><span>Ticker</span><span>Mon.</span><span>Último precio</span><span>Var. % día</span><span>TIR bruta %</span><span title="Duration en años">Duration</span></div>
      {tk.map(filaB).map(r => <div key={r.t} role="row"><span className="tk mono">{r.t}</span><span className="mn">{r.mon}</span><span className="num px mono">{isFinite(r.c) ? N(r.c, r.c >= 1000 ? 0 : 2) : '–'}</span><span className={'num vr mono ' + sg(r.p)}>{vp(r.p)}</span><span className="num mono">{isFinite(r.tir) ? N(r.tir * 100) : '–'}</span><span className="num mono">{isFinite(r.dur) ? N(r.dur) : '–'}</span></div>)}
    </div>
    <p className="tbpie">Precio c/100 VN · Fuente: BYMA (data912) · TIR y duration: cálculo de Calcu</p></section>;
}

/* ---------- Gráficos de macroeconomía (tarjetas blancas) ---------- */
const COL = ['#1f77b4', '#c8901a', '#12a37a', '#7c3aed'];
const colS = (m, i) => m.id == 'emae' ? '#111827' : COL[i];
function Grafico({ m }) {
  const ref = useRef(), [tam, setTam] = useState([240, 160]), [hv, setHv] = useState(null);
  useEffect(() => { const ro = new ResizeObserver(e => { const r = e[0].contentRect; setTam([Math.max(120, r.width), Math.max(60, r.height)]); }); ro.observe(ref.current); return () => ro.disconnect(); }, []);
  const [w, Ht] = tam, fs = Math.max(8, Math.min(12, w / 26));
  /* series de escalas muy distintas van en gráficos separados: nunca doble eje */
  const max = m.s.map(s => Math.max(...s[1].map(x => Math.abs(x[1])).filter(isFinite)));
  const grupos = max.length > 1 && Math.max(...max) / Math.min(...max) > 6 ? m.s.map((s, i) => [[s, i]]) : [m.s.map((s, i) => [s, i])];
  const H = Ht / grupos.length;
  return <div ref={ref} className="tbgr" onMouseLeave={() => setHv(null)}>{grupos.map((g, gi) => {
    const ks = [...new Set(g.flatMap(([s]) => s[1].map(x => x[0])))].sort(), vs = g.flatMap(([s]) => s[1].map(x => x[1])).filter(isFinite);
    if (!ks.length) return null;
    let lo = Math.min(...vs), hi = Math.max(...vs); const pad = (hi - lo) * .08 || 1; lo -= pad; hi += pad;
    const L = fs * 3.4, R = 6, Tp = 6, B = fs * 1.7, X = i => L + (ks.length < 2 ? 0 : i / (ks.length - 1) * (w - L - R)), Y = v => Tp + (1 - (v - lo) / (hi - lo)) * (H - Tp - B);
    const tks = [0, 1, 2, 3, 4].map(i => lo + (hi - lo) * i / 4), xi = [0, Math.floor((ks.length - 1) / 2), ks.length - 1];
    const pocas = ks.length <= 30, dec = Math.abs(hi - lo) < 10 ? 1 : 0;
    return <svg key={gi} width={w} height={H} style={{ flex: 'none' }} onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left; let b = 0; ks.forEach((_, i) => { if (Math.abs(X(i) - x) < Math.abs(X(b) - x)) b = i; }); setHv(ks[b]); }}>
      <rect x={L} y={Tp} width={w - L - R} height={H - Tp - B} fill="none" stroke="#cbd5e1" />
      {tks.map((v, i) => <g key={i}><line x1={L} x2={w - R} y1={Y(v)} y2={Y(v)} stroke="#e2e8f0" /><text x={L - 4} y={Y(v) + fs * .35} textAnchor="end" fontSize={fs}>{N(v, dec)}{m.suf || ''}</text></g>)}
      {lo < 0 && hi > 0 && <line x1={L} x2={w - R} y1={Y(0)} y2={Y(0)} stroke="#94a3b8" />}
      {xi.map(i => <text key={i} x={X(i)} y={H - fs * .45} textAnchor={i == 0 ? 'start' : i == ks.length - 1 ? 'end' : 'middle'} fontSize={fs}>{etqM(ks[i])}</text>)}
      {g.map(([s, i]) => { const pts = s[1].filter(x => isFinite(x[1])).map(x => [X(ks.indexOf(x[0])), Y(x[1])]); return <g key={i}><polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke={colS(m, i)} strokeWidth="2" strokeLinejoin="round" />{pocas && pts.map((p, j) => <circle key={j} cx={p[0]} cy={p[1]} r="2.8" fill={colS(m, i)} />)}</g>; })}
      {hv && ks.includes(hv) && <line x1={X(ks.indexOf(hv))} x2={X(ks.indexOf(hv))} y1={Tp} y2={H - B} stroke="#64748b" strokeDasharray="3 3" />}
      {hv && g.map(([s, i]) => { const p = s[1].find(x => x[0] == hv); return p && isFinite(p[1]) ? <circle key={i} cx={X(ks.indexOf(hv))} cy={Y(p[1])} r="4" fill={colS(m, i)} stroke="#fff" strokeWidth="2" /> : null; })}
    </svg>;
  })}
    {hv && <div className="tbtip"><b>{etqM(hv)}</b>{m.s.map(([n, l], i) => { const p = l.find(x => x[0] == hv); return p ? <span key={n}><i style={{ background: colS(m, i) }} />{n}: {N(p[1], m.d)}{m.suf || ''}</span> : null; })}</div>}
  </div>;
}
function Macro({ m }) {
  const ult = m.s.map(([n, l]) => [n, l.filter(y => isFinite(y[1])).pop()]);
  const fin = ult[0][1];
  return <div className="tbmac"><h3>{m.t}</h3>
    <div className="tbmv">{fin && <><b className="mono">{N(fin[1], m.d)}{m.suf || ''}</b><span>{ult[0][0]}</span></>}{ult.slice(1).map(([n, x]) => x && <em key={n}>· {n} {N(x[1], m.d)}{m.suf || ''}</em>)}</div>
    <div className="tbley">{m.s.map(([n], i) => <span key={n}><i style={{ background: colS(m, i) }} />{n}</span>)}</div>
    <Grafico m={m} />
    <p className="ult">Último dato: {fin ? etqM(fin[0]) : '–'} · {m.st}</p><p className="fte">Fuente: {m.f}</p></div>;
}

/* ---------- Columna derecha: índices y macroeconomía, por páginas ---------- */
function Derecha() {
  const M = T.macro || [], pags = 1 + Math.ceil(M.length / 4), [pg, setPg] = useState(0), p = Math.min(pg, pags - 1);
  const I = (T.j?.indices?.lista || []).filter(x => IDX.includes(x.symbol)).sort((a, b) => IDX.indexOf(a.symbol) - IDX.indexOf(b.symbol)), rp = riesgo();
  return <section className="tbp tbder"><div className="tbph"><h2>{p == 0 ? 'Índices' : 'Macroeconomía'}</h2>{p > 0 && <span className="pg mono">{p}/{pags - 1}</span>}<span className="act mono">{T.j ? 'Actualizado ' + hm(T.j.indices?.at) : 'Cargando…'}</span><Flechas n="Índices y macroeconomía" ant={() => setPg((p - 1 + pags) % pags)} sig={() => setPg((p + 1) % pags)} /></div>
    {p == 0 ? <><div className="tbt tbidx" role="table" aria-label="Índices" style={{ '--n': Math.max(1, I.length + (rp ? 1 : 0)) }}>
      <div className="th" role="row"><span>Índice</span><span>Símbolo</span><span>Último</span><span>% Var.</span><span>Referencia</span></div>
      {I.map(x => { const vivo = x.source == 'Rava' ? rueda().abierta : x.abre && x.cierra && Date.now() >= x.abre && Date.now() <= x.cierra && Date.now() - x.marketTime < 30 * 6e4; return <div key={x.symbol} role="row"><span className="nm"><small>{x.country}</small>{x.name}</span><span className="sim mono">{x.displaySymbol}</span><span className="num px mono">{N(x.price)}</span><span className={'num vr mono ' + sg(x.changePercent)}>{vp(x.changePercent)}%</span><span className={'ref' + (vivo ? ' vivo' : '')}>{vivo ? 'En vivo' : 'Cierre ' + dm(x.marketTime)}</span></div>; })}
      {rp && <div role="row"><span className="nm"><small>AR</small>Riesgo País ARG</span><span className="sim mono">RPAR</span><span className="num px mono">{N(rp.v, 0)} pb</span><span className={'num vr mono ' + sg(-rp.d)}>{isFinite(rp.d) ? fl(rp.d) + ' ' + N(Math.abs(rp.d), 0) + ' pb' : '–'}</span><span className="ref">{rp.f}</span></div>}
      {!I.length && !rp && <p className="tbvac">{T.j ? 'Sin datos de índices.' : 'Cargando índices…'}</p>}</div>
      <p className="tbpie">Fuente: Yahoo Finance · Riesgo país: {rp?.src || '–'}</p></>
      : <div className="tbmacs">{M.slice((p - 1) * 4, p * 4).map(m => <Macro key={m.id} m={m} />)}</div>}
    {p > 0 && !M.length && <p className="tbvac">{T.macroErr || 'Cargando indicadores…'}</p>}
  </section>;
}
/* Riesgo país: Rava (vía el proceso automático); si no hay dato del día, el último cierre de ArgentinaDatos */
function riesgo() {
  const h = T.rp || [], ant = h.length ? h[h.length - 1] : null, j = T.j?.riesgo;
  if (j?.value && Date.now() - Date.parse(j.at) < 864e5) { const prev = j.prevClose || (isFinite(j.changePercent) ? j.value / (1 + j.changePercent / 100) : ant?.valor); return { v: j.value, d: j.value - prev, pc: j.changePercent, f: (j.source || 'Rava') + ' · ' + (j.hora?.split(' ').pop() || hm(j.at)), src: j.source || 'Rava' }; }
  if (!ant) return null; const a2 = h[h.length - 2];
  return { v: ant.valor, d: a2 ? ant.valor - a2.valor : NaN, pc: a2 ? (ant.valor / a2.valor - 1) * 100 : NaN, f: 'Cierre ' + ant.fecha.slice(8, 10) + '/' + ant.fecha.slice(5, 7), src: 'ArgentinaDatos' };
}

/* ---------- Franja inferior: materias primas y dólares, alternando cada 30 segundos ---------- */
function Franja() {
  const [pg, setPg] = useState(0), [dir, setDir] = useState(1);
  useEffect(() => { const i = setInterval(() => { setDir(1); setPg(x => 1 - x); }, 30e3); return () => clearInterval(i); }, [pg]);
  const pv = T.prevDol || {}, dol = D.dolx || {}, MP = (T.j?.materias?.lista || []).filter(x => MAT.includes(x.symbol)).sort((a, b) => MAT.indexOf(a.symbol) - MAT.indexOf(b.symbol));
  const DL = [['oficial', 'Dólar oficial'], ['blue', 'Dólar blue'], ['contadoconliqui', 'Dólar CCL'], ['mayorista', 'Dólar mayorista'], ['tarjeta', 'Dólar tarjeta']];
  const tarj = (k, n, x, c, ch, f) => <div className="tbc" key={k}><span>{n}</span><b className="mono">{isFinite(x) ? '$ ' + N(x) : '–'}</b><em>{isFinite(ch) && <span className={'vr mono ' + sg(ch)}>{fl(ch)} {N(Math.abs(ch))}%</span>}{isFinite(c) ? <> Compra $ {N(c)}</> : null}</em><small>Fte. DolarAPI · Act. <span className="mono">{hm(f)}</span></small></div>;
  const rv = T.j?.mep, rava = rv?.value && Date.now() - Date.parse(rv.at) < 864e5;
  const mep = rava ? { v: rv.value } : dol.bolsa, ch = rava ? rv.changePercent : mep && pv.bolsa ? (mep.v / pv.bolsa.v - 1) * 100 : NaN, rp = riesgo();
  const otra = d => { setDir(d); setPg(1 - pg); };
  return <div className="tbf">
    <div className="tbc tbmep"><span>Dólar MEP</span><b className="mono">{mep ? '$ ' + N(mep.v) : '–'}</b><em>{isFinite(ch) && <span className="vr mono">{fl(ch)} {N(Math.abs(ch))}%</span>}{rava ? (rv.prevClose ? <> Anterior $ {N(rv.prevClose)}</> : null) : mep?.c ? <> Compra $ {N(mep.c)}</> : null}</em><small>{rava ? <>Fte. Rava · Act. <span className="mono">{rv.hora?.split(' ').pop() || hm(rv.at)}</span></> : <>Fte. DolarAPI · Act. <span className="mono">{hm(mep?.f)}</span></>}</small></div>
    <button type="button" className="tbfb" aria-label={pg ? 'Ver materias primas' : 'Ver dólares y euro'} onClick={() => otra(-1)}><span>‹</span></button>
    <div className="tbvent">{pg == 0 ? <div className="tbtr mp desliza" key="mp" style={{ '--dx': dir > 0 ? '100%' : '-100%' }}>{MP.map(x => <div className="tbc" key={x.symbol}><span>{x.name}</span><b className="mono">{N(x.price)}</b><em>{isFinite(x.changePercent) && <span className={'vr mono ' + sg(x.changePercent)}>{fl(x.changePercent)} {N(Math.abs(x.changePercent))}%</span>} {x.unit}</em><small>Fte. Yahoo · Act. <span className="mono">{hm(x.marketTime)}</span></small></div>)}{!MP.length && <p className="tbvac">Cargando materias primas…</p>}</div>
      : <div className="tbtr desliza" key="dl" style={{ '--dx': dir > 0 ? '100%' : '-100%' }}>{DL.map(([k, n]) => dol[k] ? tarj(k, n, dol[k].v, dol[k].c, pv[k]?.v ? (dol[k].v / pv[k].v - 1) * 100 : NaN, dol[k].f) : null)}{T.eur && tarj('eur', 'Euro oficial', T.eur.venta, T.eur.compra, NaN, T.eur.fechaActualizacion)}</div>}</div>
    <button type="button" className="tbfb" aria-label={pg ? 'Ver materias primas' : 'Ver dólares y euro'} onClick={() => otra(1)}><span>›</span></button>
    <div className="tbc tbrp"><span>Riesgo país</span><b className="mono">{rp ? N(rp.v, 0) + ' pb' : '–'}</b><em>{rp && isFinite(rp.d) && <span className="vr mono">{fl(rp.d)} {N(Math.abs(rp.d), 0)} pb ({vp(rp.pc)}%)</span>}</em><small>{rp ? 'Fte. ' + rp.f : ''}</small></div>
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
