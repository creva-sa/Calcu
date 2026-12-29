/* Opciones: calculadora Black-Scholes y estrategias con opciones (réplica de las calculadoras de BYMA Educa) */
import { useEffect, useRef, useState } from 'react';
import { useCalcu, S, cambia } from '../lib/store.js';
import { bs, vi, anios, Nc, BIBLIO, cargaEstrategia, resultado, resumen, viPatas, tasaSintetica, pagoVto, valorHoy } from '../lib/opciones.js';
import { N, hoy } from '../lib/util.js';
import { Cab, Seg } from '../components/Comunes.jsx';

const DIA = 864e5;
const sumaDias = (f, d) => new Date(Date.parse(f + 'T00:00:00Z') + d * DIA).toISOString().slice(0, 10);
const difDias = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DIA);
const pc = (x, d = 2) => isFinite(x) ? N(x, d) + ' %' : '–';
const sg = x => isFinite(x) ? (x > 0 ? '+' : '') + N(x, 4) : '–';
const $ = (x, d = 2) => !isFinite(x) ? (x > 0 ? 'ilimitada' : x < 0 ? 'ilimitada' : '–') : (x < 0 ? '-$' : '$') + N(Math.abs(x), d);

/* Dato con deslizador */
function Campo({ id, label, v, set, min, max, step = 1, base, dec = 2, chico }) {
  const [t, setT] = useState(null);
  return <div className={'ocampo' + (chico ? ' chico' : '')}>
    <label htmlFor={id}><span>{label}</span>{base != null && <small>base {N(base, dec)}</small>}</label>
    <input id={id} type="text" inputMode="decimal" value={t ?? String(v).replace('.', ',')} onFocus={e => { setT(String(v).replace('.', ',')); e.target.select(); }}
      onChange={e => { setT(e.target.value); const x = parseFloat(e.target.value.replace(/\./g, '').replace(',', '.')); if (isFinite(x)) set(x); }} onBlur={() => setT(null)} />
    <input type="range" aria-label={label + ' (deslizador)'} min={min} max={max} step={step} value={Math.min(max, Math.max(min, v))} onChange={e => set(+e.target.value)} />
  </div>;
}

/* Gráfico de resultado según el precio del subyacente */
function Grafico({ curvas, S0, ks, lo, hi, yl, xl = 'Precio del subyacente al vencimiento' }) {
  const box = useRef(), [w, setW] = useState(700), [hv, setHv] = useState(null);
  useEffect(() => { const ro = new ResizeObserver(e => setW(Math.max(300, e[0].contentRect.width))); ro.observe(box.current); return () => ro.disconnect(); }, []);
  const H = w < 560 ? 280 : 340, L = 62, R = 14, T = 14, B = 42, n = 241;
  const xs = Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1));
  const Y = curvas.map(c => xs.map(c.f)), todos = Y.flat().filter(isFinite);
  let a = Math.min(0, ...todos), b = Math.max(0, ...todos); const pad = (b - a) * .08 || 1; a -= pad; b += pad;
  const paso = (() => { const r = (b - a) / 6, e = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map(x => x * e).find(x => x >= r); })();
  const X = x => L + (x - lo) / (hi - lo) * (w - L - R), Yp = y => T + (1 - (y - a) / (b - a)) * (H - T - B);
  const tks = []; for (let y = Math.ceil(a / paso) * paso; y <= b; y += paso) tks.push(y);
  const pxs = (() => { const r = (hi - lo) / 8, e = 10 ** Math.floor(Math.log10(r)); const p = [1, 2, 2.5, 5, 10].map(x => x * e).find(x => x >= r); const o = []; for (let x = Math.ceil(lo / p) * p; x <= hi; x += p) o.push(x); return o; })();
  const mueve = e => { const r = e.currentTarget.getBoundingClientRect(), x = lo + (e.clientX - r.left - L) / (w - L - R) * (hi - lo); setHv(Math.max(lo, Math.min(hi, x))); };
  const dec = Math.abs(b - a) < 20 ? 2 : 0;
  return <div className="ograf" ref={box}>
    <svg width={w} height={H} role="img" aria-label={'Resultado según el precio del subyacente: ' + curvas.map(c => c.n).join(', ')} onMouseMove={mueve} onMouseLeave={() => setHv(null)}>
      {tks.map(y => <g key={y}><line x1={L} x2={w - R} y1={Yp(y)} y2={Yp(y)} className={Math.abs(y) < 1e-9 ? 'cero' : 'gr'} /><text x={L - 6} y={Yp(y) + 4} textAnchor="end">{N(y, dec)}</text></g>)}
      {pxs.map(x => <text key={x} x={X(x)} y={H - 24} textAnchor="middle">{N(x, x % 1 ? 1 : 0)}</text>)}
      {ks.filter(k => k > lo && k < hi).map((k, i) => <line key={'k' + i} x1={X(k)} x2={X(k)} y1={T} y2={H - B} className="kst" />)}
      {S0 > lo && S0 < hi && <line x1={X(S0)} x2={X(S0)} y1={T} y2={H - B} className="spot" />}
      {/* zonas de ganancia y pérdida de la curva principal */}
      <clipPath id="ogc"><rect x={L} y={T} width={w - L - R} height={H - T - B} /></clipPath>
      <g clipPath="url(#ogc)">
        {curvas.map((c, j) => <polyline key={j} points={Y[j].map((y, i) => X(xs[i]) + ',' + Yp(y)).join(' ')} fill="none" stroke={c.col} strokeWidth={c.w || 2} strokeDasharray={c.dash || undefined} strokeLinejoin="round" />)}
      </g>
      <text x={(L + w - R) / 2} y={H - 6} textAnchor="middle" className="ax">{xl}</text>
      <text transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" className="ax">{yl}</text>
      {hv != null && <><line x1={X(hv)} x2={X(hv)} y1={T} y2={H - B} className="guia" />{curvas.map((c, j) => { const y = c.f(hv); return isFinite(y) ? <circle key={j} cx={X(hv)} cy={Yp(y)} r="3.5" fill={c.col} stroke="#fff" strokeWidth="1.5" /> : null; })}</>}
    </svg>
    {hv != null && <div className="otip" style={{ left: Math.min(X(hv) + 12, w - 210) }}><b>Subyacente {N(hv)}</b>{curvas.filter(c => !c.sinTip).map((c, j) => <span key={j}><i style={{ background: c.col }} />{c.n}: <b>{N(c.f(hv), 2)}</b></span>)}</div>}
    <div className="oley">{curvas.filter(c => !c.sinTip).map((c, j) => <span key={j}><i style={{ borderTop: `${c.w || 2}px ${c.dash ? 'dashed' : 'solid'} ${c.col}` }} />{c.n}</span>)}<span><i className="lspot" />Precio actual</span>{ks.length > 0 && <span><i className="lks" />Strikes</span>}</div>
  </div>;
}

/* ================= Calculadora Black-Scholes ================= */
const BS0 = () => ({ modo: 'prima', tipo: 'C', fecha: hoy(), dias: 90, conv: 365, S: 100, K: 100, tasa: 30, div: 0, vol: 45, prima: 12.6076, pos: 1, mom: 'vto' });
function calcBS(x) {
  const T = anios(x.dias, x.conv, x.fecha), r = x.tasa / 100, q = x.div / 100;
  const s = x.modo == 'vol' ? vi(x.tipo, x.S, x.K, T, r, q, x.prima) : x.vol / 100;
  const g = isFinite(s) ? bs(x.tipo, x.S, x.K, T, r, q, s) : null;
  const op = g && bs(x.tipo == 'C' ? 'P' : 'C', x.S, x.K, T, r, q, s);
  const intr = Math.max(0, x.tipo == 'C' ? x.S - x.K : x.K - x.S);
  return { T, r, q, s, g, op, intr, thetaD: g ? g.thetaA * T / Math.max(1, x.dias) : NaN };
}
const money = (x) => { const d = x.S / x.K - 1, itm = x.tipo == 'C' ? d : -d; return Math.abs(d) <= .01 ? ['ATM', 'en el dinero'] : itm > 0 ? ['ITM', 'dentro del dinero'] : ['OTM', 'fuera del dinero']; };

function BlackScholes() {
  const x = { ...BS0(), ...(S.opc?.bs || {}) }, base = S.opc?.bsBase || null;
  const set = (k, v) => cambia(() => { const o = (S.opc ??= {}); o.bs = { ...x, [k]: v }; if (k == 'dias') o.bs.vto = undefined; });
  const R = calcBS(x), B = base ? calcBS(base) : R, vto = sumaDias(x.fecha, x.dias), [mn, mt] = money(x);
  const prima = R.g?.prima, tv = prima - R.intr;
  const copia = () => { const t = [['Indicador', 'Actual', 'Base'], ...filas.map(f => [f[0], f[2], f[3]])].map(r => r.join('\t')).join('\n'); navigator.clipboard?.writeText(t); };
  const filas = [
    ['Tiempo al vencimiento (T)', 'en años, según la convención elegida', N(R.T, 6) + ' años', N(B.T, 6)],
    ['d₁', '', N(R.g?.d1, 4), N(B.g?.d1, 4)], ['d₂', '', N(R.g?.d2, 4), N(B.g?.d2, 4)], ['N(d₁)', '', N(R.g?.Nd1, 4), N(B.g?.Nd1, 4)],
    ['N(d₂)', 'probabilidad de ejercicio bajo la medida neutral al riesgo (en una call)', N(R.g?.Nd2, 4), N(B.g?.Nd2, 4)],
    ['Prima teórica', '', N(prima, 4), N(B.g?.prima, 4)], ['Volatilidad utilizada', x.modo == 'vol' ? 'implícita en la prima cargada' : '', pc(R.s * 100), pc(B.s * 100)],
    ['Delta', 'cambio de la prima por $1 del subyacente', N(R.g?.delta, 4), N(B.g?.delta, 4)], ['Gamma', 'cambio del delta por $1 del subyacente', N(R.g?.gamma, 6), N(B.g?.gamma, 6)],
    ['Vega', 'por cada punto de volatilidad', N(R.g?.vega, 4), N(B.g?.vega, 4)], ['Theta', 'por día corrido', N(R.thetaD, 4), N(B.thetaD, 4)],
    ['Rho', 'por cada punto de tasa', N(R.g?.rho, 4), N(B.g?.rho, 4)], ['Paridad put-call', 'prima teórica de la opción opuesta', N(R.op?.prima, 4), N(B.op?.prima, 4)]];
  /* posición */
  const lado = x.pos, K = x.K, p = prima, lo = Math.max(0, x.S * .5), hi = x.S * 1.5;
  const fVto = (pr, k, tipo) => s => lado * (Math.max(0, tipo == 'C' ? s - k : k - s) - pr);
  const fHoy = (y, Ry) => s => lado * (bs(y.tipo, s, y.K, Ry.T, Ry.r, Ry.q, Ry.s).prima - Ry.g.prima);
  const curvas = R.g ? [{ n: 'Escenario actual', col: '#2563eb', w: 2.5, f: x.mom == 'vto' ? fVto(p, K, x.tipo) : fHoy(x, R) }] : [];
  if (base && B.g) curvas.push({ n: 'Base', col: '#94a3b8', dash: '6 4', f: x.mom == 'vto' ? fVto(B.g.prima, base.K, base.tipo) : fHoy(base, B) });
  const be = x.tipo == 'C' ? K + p : K - p;
  const gmax = lado > 0 ? (x.tipo == 'C' ? Infinity : K - p) : p, pmax = lado > 0 ? p : (x.tipo == 'C' ? Infinity : K - p);
  return <section className="ocalc" id="bs">
    <Cab sub t="Calculadora Black-Scholes" d="Prima teórica, griegas y volatilidad implícita de una opción europea. Cada dato tiene un deslizador: al moverlo, el gráfico compara contra el escenario base que fijaste. La tasa y el rendimiento por dividendos se cargan como nominales anuales." />
    <div className="acc"><button className="b1" onClick={() => cambia(() => { (S.opc ??= {}).bsBase = { ...x }; })}>Fijar base</button><button className="b2" onClick={() => cambia(() => { (S.opc ??= {}).bs = BS0(); delete S.opc.bsBase; })}>Restablecer</button><button className="b2" onClick={copia}>Copiar resultados</button></div>
    <div className="ogrid">
      <div className="hoja oin"><h2>DATOS DE ENTRADA</h2><div className="opad">
        <Seg label="Qué calcular" ops={[['prima', 'Prima desde la volatilidad'], ['vol', 'Volatilidad desde la prima']]} val={x.modo} set={v => set('modo', v)} />
        <Seg label="Tipo de opción" ops={[['C', 'Call'], ['P', 'Put']]} val={x.tipo} set={v => set('tipo', v)} />
        <div className="odos"><label className="ofecha">Fecha de cálculo<input type="date" value={x.fecha} onChange={e => e.target.value && set('fecha', e.target.value)} /></label>
          <label className="ofecha">Vencimiento<input type="date" value={vto} onChange={e => { const d = difDias(x.fecha, e.target.value); if (d >= 0) set('dias', d); }} /></label></div>
        <Campo id="bs_d" label="Días al vencimiento" v={x.dias} set={v => set('dias', Math.max(0, Math.round(v)))} min={0} max={730} base={base?.dias} dec={0} />
        <label className="ofecha">Convención de días<select value={x.conv} onChange={e => set('conv', +e.target.value)}><option value={365}>Corridos / 365</option><option value={360}>Corridos / 360</option><option value={252}>Hábiles / 252</option></select></label>
        <Campo id="bs_s" label="Precio del subyacente" v={x.S} set={v => set('S', v)} min={0} max={Math.max(300, x.S * 2)} step={.5} base={base?.S} />
        <Campo id="bs_k" label="Precio de ejercicio" v={x.K} set={v => set('K', v)} min={0} max={Math.max(300, x.K * 2)} step={.5} base={base?.K} />
        <div className="odos"><Campo id="bs_r" label="Tasa TNA %" v={x.tasa} set={v => set('tasa', v)} min={0} max={150} step={.5} base={base?.tasa} chico /><Campo id="bs_q" label="Dividendos TNA %" v={x.div} set={v => set('div', v)} min={0} max={30} step={.25} base={base?.div} chico /></div>
        {x.modo == 'prima' ? <Campo id="bs_v" label="Volatilidad anual %" v={x.vol} set={v => set('vol', v)} min={1} max={200} step={.5} base={base?.vol} />
          : <Campo id="bs_p" label="Prima de mercado" v={x.prima} set={v => set('prima', v)} min={0} max={Math.max(50, x.S)} step={.05} base={base?.prima} dec={4} />}
        <p className="nota">Tasa y dividendos nominales anuales, como tasas continuas en el modelo. {x.conv == 252 ? 'Con la convención 252 se cuentan los días hábiles de lunes a viernes, sin feriados.' : ''}</p>
      </div></div>
      <div className="pila">
        <div className="hoja ores"><h2>RESULTADO</h2>
          {R.g ? <div className="opad">
            <div className="oprima"><span>{x.modo == 'vol' ? 'Volatilidad implícita' : 'Prima teórica'}</span><b>{x.modo == 'vol' ? pc(R.s * 100) : N(prima, 4)}</b><small>{x.tipo == 'C' ? 'Call' : 'Put'} europea · {x.dias} días {x.conv == 252 ? 'hábiles/252' : 'corridos'} · {x.modo == 'vol' ? 'prima ' + N(x.prima, 4) : 'volatilidad ' + pc(x.vol)}</small></div>
            <div className="omon"><b>{mn} · {mt}</b> <span>Subyacente {N(x.S)} · strike {N(x.K)}. {R.intr > 0 ? `Valor intrínseco ${N(R.intr, 4)}: la opción tiene ejercicio favorable hoy.` : 'Sin valor intrínseco: toda la prima es valor tiempo.'} El ejercicio automático de BYMA alcanza solo a las series con valor intrínseco positivo.</span></div>
            <div className="okpi"><div><span>Valor intrínseco</span><b>{N(R.intr, 4)}</b><small>ejercicio inmediato</small></div><div><span>Valor tiempo</span><b>{N(tv, 4)}</b><small>{prima > 0 ? N(tv / prima * 100, 1) + ' % de la prima' : ''}</small></div>
              <div><span>Delta</span><b>{N(R.g.delta, 4)}</b><small>≈ {N(R.g.delta * 100, 1)} unidades del subyacente por lote de 100</small></div><div><span>Theta diaria</span><b>{N(R.thetaD, 4)}</b><small>{R.thetaD < 0 ? 'pérdida de valor por día' : 'variación por día'}</small></div></div>
            <div className="scroll"><table className="otab"><thead><tr><th>Indicador</th><th>Actual</th><th>Base</th></tr></thead><tbody>{filas.map(f => <tr key={f[0]}><th>{f[0]}{f[1] && <small>{f[1]}</small>}</th><td>{f[2]}</td><td>{base ? f[3] : f[2]}</td></tr>)}</tbody></table></div>
          </div> : <p className="nota opad">{x.modo == 'vol' ? 'La prima cargada está fuera de los límites del modelo (menor al valor intrínseco descontado o mayor al precio del subyacente): no hay volatilidad que la explique.' : 'Revisá los datos: el precio, el strike y la volatilidad tienen que ser mayores a cero.'}</p>}
        </div>
        {R.g && <div className="hoja"><h2>RESULTADO DE LA POSICIÓN</h2><div className="opad">
          <div className="odos"><div><small className="olab">Posición</small><Seg label="Posición" ops={[[1, 'Comprador'], [-1, 'Lanzador']]} val={x.pos} set={v => set('pos', +v)} /></div><div><small className="olab">Momento</small><Seg label="Momento" ops={[['vto', 'Al vencimiento'], ['hoy', 'Valor hoy']]} val={x.mom} set={v => set('mom', v)} /></div></div>
          <Grafico curvas={curvas} S0={x.S} ks={[K]} lo={lo} hi={hi} yl="Resultado por unidad" xl={x.mom == 'vto' ? 'Precio del subyacente al vencimiento' : 'Precio del subyacente hoy'} />
          <p className="nota">Escenario actual · {x.tipo == 'C' ? 'call' : 'put'} K {N(K)} · prima {N(p)} · vol {pc(R.s * 100)} · {x.dias} d · equilibrio {N(be)}</p>
          <div className="okpi seis"><div><span>{lado > 0 ? 'Prima pagada' : 'Prima cobrada'}</span><b>{N(p, 4)}</b></div><div><span>Punto de equilibrio</span><b>{N(be)}</b></div><div><span>Ganancia máxima</span><b>{isFinite(gmax) ? N(gmax) : 'ilimitada'}</b></div>
            <div><span>Pérdida máxima</span><b>{isFinite(pmax) ? N(pmax) : 'ilimitada'}</b></div><div><span>Moneyness</span><b>{mn}</b></div><div><span>Δ prima vs base</span><b>{base ? sg(p - B.g?.prima) : '+0,0000'}</b></div></div>
          <p className="nota">{x.mom == 'vto' ? 'Al vencimiento el resultado depende solo del strike y de la prima pagada o cobrada: la volatilidad, la tasa y los dividendos entran al gráfico a través de la prima de cada escenario.' : 'Valor hoy: lo que daría cerrar la posición ahora si el subyacente estuviera en cada precio, con los días, la tasa y la volatilidad cargados.'}</p>
        </div></div>}
      </div>
    </div>
    <p className="nota oaviso">Black-Scholes-Merton supone ejercicio europeo, volatilidad y tasa constantes, y dividendos como rendimiento continuo. Las opciones sobre acciones y CEDEAR de BYMA son americanas, así que la prima teórica es una referencia: en una call sobre una acción sin dividendos ambos valores coinciden, y en una put muy dentro del dinero el modelo europeo queda por debajo del americano.</p>
  </section>;
}

/* ================= Estrategias con opciones ================= */
const M0 = () => ({ S: 100, vol: 35, dias: 30, tasa: 0, unid: 100, hoy: true, sep: false, B: false, rango: 35, act: 'A' });
const P0 = () => cargaEstrategia(BIBLIO[3][1][0][3], { S: 100, vol: .35, dias: 30, tasa: 0 });
const mk = m => ({ S: m.S, vol: m.vol / 100, dias: m.dias, tasa: m.tasa / 100, unid: m.unid });

function Patas({ P, set, m, cual }) {
  const V = viPatas(P, m), T = m.dias / 365;
  const cambiaPata = (i, k, v) => set(P.map((p, j) => j == i ? { ...p, [k]: v } : p));
  return <div className="opatas">{P.map((p, i) => { const L = V.L[i], d0 = L && isFinite(L.vi) ? (L.vi - m.vol) * 100 : NaN, dif = Math.abs(d0) < .05 ? 0 : d0; return <div className="opata" key={i}>
    <div className="opcab"><b>Pata {i + 1}</b>
      <select aria-label={`Pata ${i + 1}: compra o venta`} value={p.lado} onChange={e => cambiaPata(i, 'lado', +e.target.value)}><option value={1}>Compra</option><option value={-1}>Venta</option></select>
      <select aria-label={`Pata ${i + 1}: tipo`} value={p.tipo} onChange={e => { const t = e.target.value; set(P.map((q, j) => j == i ? { ...q, tipo: t, prima: t == 'S' ? 0 : +bs(t, m.S, q.K, T, m.tasa, 0, m.vol).prima.toFixed(2), K: t == 'S' ? m.S : q.K } : q)); }}><option value="C">Call</option><option value="P">Put</option><option value="S">Subyacente</option></select>
      <input type="number" min="1" step="1" aria-label={`Pata ${i + 1}: cantidad de contratos o lotes`} value={p.cant} onChange={e => cambiaPata(i, 'cant', Math.max(1, Math.round(+e.target.value || 1)))} />
      <button type="button" className="ox" aria-label={`Quitar la pata ${i + 1}`} onClick={() => set(P.filter((_, j) => j != i))}>×</button></div>
    <div className="odos">
      <Campo id={`${cual}k${i}`} label={p.tipo == 'S' ? 'Precio de entrada' : 'Strike'} v={p.K} set={v => cambiaPata(i, 'K', v)} min={0} max={m.S * 2} step={.5} chico />
      {p.tipo != 'S' && <div><Campo id={`${cual}p${i}`} label="Prima" v={p.prima} set={v => cambiaPata(i, 'prima', v)} min={0} max={Math.max(10, m.S * .4)} step={.01} chico />
        <button type="button" className="b2 mini" onClick={() => cambiaPata(i, 'prima', +bs(p.tipo, m.S, p.K, T, m.tasa, 0, m.vol).prima.toFixed(2))}>Teórica</button></div>}
    </div>
    {p.tipo != 'S' && <div className="ovi"><span>VI {isFinite(L?.vi) ? pc(L.vi * 100, 1) : '–'}</span><span>{isFinite(dif) ? (dif >= 0 ? '+' : '') + N(dif, 1) + ' pts vs modelo' : 'la prima no tiene volatilidad que la explique'}</span>{isFinite(L?.vi) && <button type="button" className="b2 mini" onClick={() => set(P, { vol: +(L.vi * 100).toFixed(2) })}>Usar</button>}</div>}
  </div>; })}
    <button type="button" className="b2" onClick={() => set([...P, { lado: 1, tipo: 'C', cant: 1, K: m.S, prima: +bs('C', m.S, m.S, T, m.tasa, 0, m.vol).prima.toFixed(2) }])}>+ Agregar pata</button>
    {isFinite(V.pond) && <div className="ovi tot"><span>VI ponderada por vega: {pc(V.pond * 100, 1)}</span><span>Rango: {pc(V.lo * 100, 1)} a {pc(V.hi * 100, 1)}</span><button type="button" className="b2 mini" onClick={() => set(P, { vol: +(V.pond * 100).toFixed(2) })}>Usar como vol del modelo</button></div>}
  </div>;
}

function Resultado({ P, m, cual }) {
  const R = resumen(P, m); if (!R) return <p className="nota opad">Agregá patas o cargá una estrategia de la biblioteca.</p>;
  const riesgo = R.min, ret = isFinite(R.max) && isFinite(riesgo) && riesgo < 0 ? R.max / -riesgo : NaN, tna = ret * 365 / Math.max(1, m.dias), tea = (1 + ret) ** (365 / Math.max(1, m.dias)) - 1;
  const sint = tasaSintetica(P, m);
  return <div className="opad">
    <div className="okpi nueve">
      <div><span>Prima neta</span><b>{R.neta >= 0 ? 'Crédito ' : 'Débito '}{$(Math.abs(R.neta))}</b></div>
      <div><span>Ganancia máxima</span><b className="pos">{$(R.max)}</b></div><div><span>Pérdida máxima</span><b className="neg">{isFinite(R.min) ? $(R.min) : 'ilimitada'}</b></div>
      <div><span>Puntos de equilibrio</span><b>{R.eq.length ? R.eq.map(x => N(x)).join(' · ') : '—'}</b></div><div><span>Resultado en {N(m.S)}</span><b className={R.enS >= 0 ? 'pos' : 'neg'}>{$(R.enS)}</b></div>
      <div><span>Delta</span><b>{N(R.delta, 1)}</b></div><div><span>Gamma</span><b>{N(R.gamma, 3)}</b></div><div><span>Vega (por 1 pto vol)</span><b>{$(R.vega)}</b></div><div><span>Theta (por día)</span><b>{$(R.theta)}</b></div></div>
    <div className="oret"><h3>Retorno máximo anualizado</h3><div className="okpi"><div><span>Riesgo máximo</span><b>{isFinite(riesgo) ? $(riesgo) : 'ilimitado'}</b></div><div><span>Sobre el riesgo</span><b>{pc(ret * 100)}</b></div><div><span>TNA</span><b>{pc(tna * 100)}</b></div><div><span>TEA</span><b>{isFinite(tea) && tea < 1e4 ? pc(tea * 100) : isFinite(tea) ? 'más de 1.000.000 %' : '–'}</b></div></div>
      <p className="nota">Es un techo, no una tasa: compara la ganancia máxima contra la pérdida máxima si la posición se lleva a vencimiento. Se alcanza solo si el subyacente termina en la zona favorable.</p></div>
    {sint && <div className="oret"><h3>Tasa implícita de la sintética</h3><p className="nota">{sint.compra ? 'Comprar la sintética equivale a comprar el subyacente financiado' : 'Vender la sintética equivale a colocar el efectivo'} a una tasa directa de {pc(sint.directa * 100)} en {m.dias} días: <b>{pc(sint.tna * 100)} TNA</b>, según la paridad put-call (S − C + P = K descontado).</p></div>}
  </div>;
}

function Estrategias() {
  const g = { ...M0(), ...(S.opc?.es || {}) }, A = S.opc?.A || P0(), Bp = S.opc?.Bp || [], base = S.opc?.esBase || null, m = mk(g);
  const setM = (k, v) => cambia(() => { (S.opc ??= {}).es = { ...g, [k]: v }; });
  const setP = cual => (P, extra) => cambia(() => { const o = (S.opc ??= {}); o[cual] = P; if (extra) o.es = { ...g, ...extra }; });
  const act = g.B ? g.act : 'A', Pa = act == 'A' ? A : Bp;
  const carga = pat => cambia(() => { const o = (S.opc ??= {}); o[act == 'A' ? 'A' : 'Bp'] = cargaEstrategia(pat, m); });
  const ks = [...new Set([...A, ...(g.B ? Bp : [])].filter(p => p.tipo != 'S').map(p => p.K))];
  const lo = Math.max(0, g.S * (1 - g.rango / 100)), hi = g.S * (1 + g.rango / 100);
  const curvas = [{ n: g.B ? 'A · a vencimiento' : 'Resultado a vencimiento', col: '#2563eb', w: 2.5, f: s => resultado(A, s, m, false) }];
  if (g.hoy) curvas.push({ n: g.B ? 'A · a hoy' : 'Resultado a hoy', col: '#0f9f6e', dash: '6 4', f: s => resultado(A, s, m, true) });
  if (g.sep) A.forEach((p, i) => curvas.push({ n: `Pata ${i + 1}`, col: '#9aa5b5', w: 1, dash: '2 3', sinTip: true, f: s => p.lado * p.cant * m.unid * pagoVto(p, s) }));
  if (g.B && Bp.length) { curvas.push({ n: 'B · a vencimiento', col: '#ea7a00', w: 2.5, f: s => resultado(Bp, s, m, false) }); if (g.hoy) curvas.push({ n: 'B · a hoy', col: '#ea7a00', dash: '6 4', f: s => resultado(Bp, s, m, true) }); }
  if (base) { const mb = mk(base.g); curvas.push({ n: 'Base · a vencimiento', col: '#94a3b8', dash: '3 3', f: s => resultado(base.A, s, mb, false) }); }
  return <section className="ocalc" id="estrategias">
    <Cab sub t="Estrategias con opciones" d="Armá la posición pata por pata, mirá el resultado a vencimiento y la curva a hoy. Cada dato tiene un deslizador: al moverlo, el gráfico compara contra la posición base que fijaste." />
    <div className="acc"><button className="b1" onClick={() => cambia(() => { (S.opc ??= {}).esBase = { g: { ...g }, A: A.map(p => ({ ...p })) }; })}>Fijar base</button>
      <button className="b2" disabled={!base} onClick={() => cambia(() => { const o = S.opc; o.es = { ...o.esBase.g }; o.A = o.esBase.A.map(p => ({ ...p })); })}>Volver a la base</button>
      <button className="b2" onClick={() => cambia(() => { (S.opc ??= {})[act == 'A' ? 'A' : 'Bp'] = []; })}>Vaciar patas</button></div>
    <div className="ogrid">
      <div className="pila">
        <div className="hoja oin"><h2>MERCADO</h2><div className="opad">
          <Campo id="es_s" label="Precio del subyacente" v={g.S} set={v => setM('S', v)} min={0} max={Math.max(300, g.S * 2)} step={.5} base={base?.g.S} />
          <div className="odos"><Campo id="es_v" label="Volatilidad anual %" v={g.vol} set={v => setM('vol', v)} min={1} max={200} step={.5} chico /><Campo id="es_d" label="Días al vencimiento" v={g.dias} set={v => setM('dias', Math.max(0, Math.round(v)))} min={0} max={365} chico /></div>
          <div className="odos"><Campo id="es_r" label="Tasa anual %" v={g.tasa} set={v => setM('tasa', v)} min={0} max={150} step={.5} chico /><label className="ofecha">Unidades por contrato<input type="number" min="1" value={g.unid} onChange={e => setM('unid', Math.max(1, +e.target.value || 100))} /></label></div>
          <label className="ochk"><input type="checkbox" checked={g.hoy} onChange={e => setM('hoy', e.target.checked)} />Mostrar curva a hoy (con los días y la volatilidad de arriba)</label>
          <label className="ochk"><input type="checkbox" checked={g.sep} onChange={e => setM('sep', e.target.checked)} />Mostrar cada pata por separado, punteada</label>
          <label className="ochk"><input type="checkbox" checked={g.B} onChange={e => setM('B', e.target.checked)} />Comparar contra una segunda estrategia (abre el panel B)</label>
          <label className="orango">Rango del gráfico ±{g.rango} %<input type="range" min="5" max="90" value={g.rango} onChange={e => setM('rango', +e.target.value)} /></label>
        </div></div>
        <div className="hoja"><h2>BIBLIOTECA DE ESTRATEGIAS</h2><p className="nota opad">Cargar una estrategia reemplaza las patas de la posición {g.B ? `elegida (${act})` : ''} y calcula las primas con Black-Scholes según los datos de mercado.</p>
          <div className="obib">{BIBLIO.map(([grupo, L], gi) => <details key={grupo} open={gi == 0}><summary>{grupo}</summary>{L.map(([n, arm, txt, pat]) => <div className="oest" key={n}><div><b>{n}</b><button type="button" className="b2 mini" onClick={() => carga(pat)}>Cargar</button></div><p><b>Armado:</b> {arm}</p><p className="nota">{txt}</p></div>)}</details>)}</div></div>
      </div>
      <div className="pila">
        <div className="hoja"><h2>RESULTADO{g.B ? ' · POSICIÓN A' : ''}</h2><Resultado P={A} m={m} cual="A" />
          <div className="opad"><Grafico curvas={curvas} S0={g.S} ks={ks} lo={lo} hi={hi} yl={`Resultado ($, ${m.unid} unidades por contrato)`} /></div>
          {g.B && <><h2 className="osub">RESULTADO · POSICIÓN B</h2><Resultado P={Bp} m={m} cual="B" /></>}</div>
        <div className="hoja"><h2>PATAS DE LA POSICIÓN</h2><div className="opad">
          {g.B && <Seg label="Posición a editar" ops={[['A', 'Posición A'], ['B', 'Posición B']]} val={act} set={v => setM('act', v)} />}
          <Patas key={act} P={Pa} set={setP(act == 'A' ? 'A' : 'Bp')} m={m} cual={act} />
          <p className="nota">La prima y el precio de entrada se cargan por unidad de subyacente, no por contrato. El botón Teórica reemplaza la prima por el valor Black-Scholes con los datos de mercado. Debajo de cada pata aparece la volatilidad implícita de esa prima: la volatilidad que hay que darle a Black-Scholes para que devuelva el precio cargado. Las griegas y la curva a hoy usan una única volatilidad para todas las patas, así que la dispersión entre las VI es la sonrisa de volatilidad que el modelo no ve.</p>
        </div></div>
      </div>
    </div>
  </section>;
}

export default function Opciones() {
  useCalcu();
  return <><Cab t="Opciones" d="Calculadora Black-Scholes y estrategias con opciones." />
    <nav className="osubnav" aria-label="Calculadoras de opciones"><a href="#bs" onClick={e => { e.preventDefault(); document.getElementById('bs')?.scrollIntoView({ behavior: 'smooth' }); }}>Calculadora Black-Scholes</a><a href="#estrategias" onClick={e => { e.preventDefault(); document.getElementById('estrategias')?.scrollIntoView({ behavior: 'smooth' }); }}>Estrategias con opciones</a></nav>
    <BlackScholes /><Estrategias /></>;
}
