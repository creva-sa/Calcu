import { useState } from 'react';
import { useCalcu, S, D, EST, R, PUB, cambia } from '../lib/store.js';
import { FUENTES, catalogo } from '../lib/mercado.js';
import { letras } from '../lib/letras.js';
import { N, fch, num, hoy } from '../lib/util.js';
import { Cab, Sello } from '../components/Comunes.jsx';

export default function Fuentes() {
  useCalcu();
  const [busca, setBusca] = useState(''), [grupo, setGrupo] = useState(''), [f, setF] = useState({ g: 'on', f: '2' }), [msg, setMsg] = useState('');
  const c = (k, v) => setF(x => ({ ...x, [k]: v })), solo = l => l.split(' ').includes(f.g);
  const agrega = e => {
    e.preventDefault(); setMsg(''); const g = f.g, t = (f.t || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), vto = f.v, k = g == 'on' && t.length == 5 && /[ODC]$/.test(t) ? t.slice(0, -1) : t;
    if (!k) return setMsg('Escribí un ticker.');
    if (g == 'let') { const vf = num(f.vf || '', 'p'); if (!(vf > 0)) return setMsg('Falta el valor final cada 100 VN.'); cambia(() => S.propios[k] = { g, tipo: k[0] == 'T' ? 'BONCAP' : 'LECAP', emision: f.e || '', vto, vf }); }
    else {
      const cu = num(f.c || '', 'p'); if (cu == null) return setMsg('Falta el cupón anual.'); const am = [];
      for (const p of (f.a || '').split(';').map(s => s.trim()).filter(Boolean)) { const m = p.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+([\d.,]+)%?$/); if (!m) return setMsg('No se entiende la amortización “' + p + '”. Usá 28/05/2031 33.'); am.push([`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`, num(m[4], 'p')]); }
      const s = am.reduce((a, q) => a + q[1], 0); if (am.length && s > 100.01) return setMsg('Las cuotas de amortización suman más de 100%.'); if (am.some(q => q[0] > vto)) return setMsg('Hay una cuota posterior al vencimiento.');
      cambia(() => S.propios[k] = { g, n: (f.n || '').trim() || k, vto, cupon: cu, frec: +f.f, resid: am.length ? +s.toFixed(4) : 100, amort: am, desde: hoy() });
    }
    cambia(() => { delete S.inst[k]; delete S.let[k]; }); setF({ g, f: '2' }); setMsg(k + ' quedó agregado en ' + ({ on: 'Obligaciones negociables', bono: 'Bonos', let: 'LECAP y BONCAP' })[g] + '.');
  };
  const l = Object.entries(D.q).filter(([t, x]) => (!grupo || x.g == grupo) && t.includes(busca.toUpperCase())).sort((a, b) => a[0] < b[0] ? -1 : 1), dd = x => x < 1e3 ? 3 : 2;
  const inp = (k, p = {}) => <input id={'n_' + k} value={f[k] || ''} onChange={e => c(k, e.target.value)} autoComplete="off" {...p} />;
  /* Novedades: instrumentos que operan en el mercado y todavía no tienen condiciones de emisión cargadas */
  const nov = (() => {
    const L = new Set(letras().map(x => x[0])), O = catalogo('on'), B = catalogo('bono'), r = [];
    for (const [t, x] of Object.entries(D.q)) {
      if (!(x.v > 0)) continue;
      if (/^[ST]\d\d[A-Z]\d$/.test(t) && !L.has(t)) r.push([t, 'Letra', x]);
      else if (x.g == 'ons' && /D$/.test(t) && t.length == 5 && !O[t.slice(0, -1)]) r.push([t.slice(0, -1), 'ON', x, D.onb?.otras?.[t.slice(0, -1)]]);
      else if (x.g == 'bonos' && /^(AL|GD|AE|AN|AO|BP)[A-Z0-9]{2,3}D$/.test(t) && !B[t.slice(0, -1)]) r.push([t.slice(0, -1), 'Bono', x]);
    }
    return r.sort((a, b) => b[2].v - a[2].v);
  })();
  return <><Cab t="Fuentes" d="Cotizaciones de mercado que usan los cálculos." /><Sello />
    <div className="dos pre"><div className="pila">
      <section className="caja"><h3>Agregar un instrumento a mano (opcional)</h3><p className="nota">Para emisiones que todavía no están en la lista. Quedan guardados en este navegador.</p>
        <form className="barra" onSubmit={agrega}>
          <label>Clase<select id="n_g" value={f.g} onChange={e => c('g', e.target.value)}><option value="on">ON</option><option value="bono">Bono</option><option value="let">Letra</option></select></label>
          <label>Ticker{inp('t', { required: true, maxLength: 8, placeholder: 'TLCP' })}</label>
          {solo('on bono') && <label>Emisor o nombre{inp('n')}</label>}
          {solo('let') && <label>Emisión{inp('e', { type: 'date' })}</label>}
          <label>Vencimiento{inp('v', { type: 'date', required: true })}</label>
          {solo('on bono') && <><label>Cupón anual %{inp('c', { inputMode: 'decimal' })}</label><label>Pagos por año<select id="n_f" value={f.f} onChange={e => c('f', e.target.value)}><option>2</option><option>4</option><option>1</option><option>12</option></select></label>
            <label className="ancho">Amortización (vacío: total al vencimiento){inp('a', { placeholder: '28/05/2031 33; 28/05/2032 33; 28/05/2033 34' })}</label></>}
          {solo('let') && <label>Valor final c/100 VN{inp('vf', { inputMode: 'decimal' })}</label>}
          <button className="b1">Agregar</button><em id="n_x" role="status">{msg}</em></form>
        {Object.entries(S.propios).map(([k, p]) => <p className="prop" key={k}><b>{k}</b> {p.n || p.tipo || ''} · vence {fch(p.vto)} <button className="b2" onClick={() => cambia(() => delete S.propios[k])}>Quitar</button></p>)}</section>
      <section className="caja"><h3>Cotizaciones</h3><div className="barra"><label>Buscar ticker<input id="p_b" value={busca} onChange={e => setBusca(e.target.value.trim())} autoComplete="off" /></label>
        <label>Panel<select id="p_g" value={grupo} onChange={e => setGrupo(e.target.value)}><option value="">Todos</option><option value="letras">Letras</option><option value="bonos">Bonos</option><option value="ons">ON</option><option value="acc">Acciones</option><option value="ced">CEDEAR</option></select></label></div>
        <div className="scroll alto"><table className="lista"><thead><tr><th>Ticker</th><th>Último</th><th>Compra</th><th>Venta</th><th>Variación</th><th>Volumen</th></tr></thead>
          <tbody>{l.slice(0, 300).map(([t, x]) => <tr key={t}><th>{t}</th><td>{N(x.c, dd(x.c))}</td><td>{x.b ? N(x.b, dd(x.b)) : '–'}</td><td>{x.a ? N(x.a, dd(x.a)) : '–'}</td><td className={x.p < 0 ? 'no' : 'si'}>{x.p != null ? N(x.p) + '%' : '–'}</td><td>{x.v != null ? N(x.v, 0) : '–'}</td></tr>)}</tbody></table></div>
        <p className="nota">{l.length ? l.length > 300 ? `Se muestran 300 de ${l.length}. Escribí parte del ticker para acotar.` : `${l.length} cotizaciones.` : 'No hay tickers que coincidan.'}</p></section></div>
    <div className="pila"><div className="scroll"><table className="fue"><caption>Fuentes de datos</caption><thead><tr><th>Fuente</th><th>Qué aporta</th><th>Estado</th></tr></thead>
      <tbody>{FUENTES.map(([id, n, , q]) => { const e = EST[id]; return <tr key={id}><th>{n}</th><td>{q}</td><td className={PUB ? 'si' : e ? e.ok ? 'si' : 'no' : undefined}>{PUB ? (id == 'rend' || id == 'argd' ? 'No se usa en esta versión' : 'Incluida en la página') : e ? e.ok ? e.n + ' registros, ' + new Date(e.t).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : 'Sin respuesta: ' + e.e : R.andando ? 'Consultando…' : 'Sin consultar'}</td></tr>; })}</tbody></table></div>
      <p className="nota">La página consulta las fuentes sola, sin intervención: precios y dólar cada minuto (y al volver a esta pestaña); condiciones de emisión de letras, bonos y ON nuevas, y feriados, cada 15 minutos. Los instrumentos nuevos se suman solos en cuanto sus condiciones se publican.</p>
      <section className="caja"><h3>Novedades del mercado</h3><p className="nota">Con cada actualización de precios la página revisa los paneles de letras, bonos, ON, acciones y CEDEAR. Las ON nuevas se suman solas con la ficha técnica de BYMA cuando son en dólares, de tasa fija y amortizan al vencimiento; las demás, cuando rendimientos.co publica su flujo. Las letras y bonos nuevos, cuando ArgentinaDatos o rendimientos.co publican sus condiciones; las acciones y CEDEAR nuevos se reconocen solos en el análisis de cartera. Estos instrumentos ya operan pero todavía no tienen condiciones de emisión: se pueden cargar con el formulario de la izquierda.</p>
        {nov.length ? <div className="scroll"><table className="lista"><thead><tr><th>Ticker</th><th>Tipo</th><th>Último</th><th>Volumen</th><th>Según la ficha de BYMA</th></tr></thead><tbody>{nov.slice(0, 40).map(([t, k, x, f]) => <tr key={t}><th>{t}</th><td style={{ textAlign: 'left' }}>{k}</td><td>{N(x.c, 2)}</td><td>{N(x.v, 0)}</td><td className="fby">{f ? <>{f.em} · vence {fch(f.vto)} · {f.i || 'sin tasa'} · {f.a || 'sin amortización'} <i>({f.motivo})</i></> : '—'}</td></tr>)}</tbody></table></div> : <p className="nota">No hay instrumentos operados sin condiciones cargadas.</p>}</section></div></div></>;
}
