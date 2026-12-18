import { useEffect, useState } from 'react';
import { useCalcu } from '../lib/store.js';
import { F, CATS, MON, cargaFci, top } from '../lib/fci.js';
import { N, fch } from '../lib/util.js';
import { Cab, Seg } from '../components/Comunes.jsx';

const pc = x => isFinite(x) ? N(x * 100) + '%' : '–';
const mill = x => !isFinite(x) ? '–' : x >= 1e9 ? N(x / 1e9, 1) + ' mil M' : x >= 1e6 ? N(x / 1e6, 1) + ' M' : N(x, 0);
const ficha = n => 'https://www.google.com/search?q=' + encodeURIComponent(n + ' ficha CAFCI');
const COL = [['n', 'Fondo'], ['catn', 'Categoría'], ['hor', 'Horizonte'], ['mon', 'Moneda'], ['fecha', 'Fecha'], ['vcp', 'Valor cuotaparte'], ['rd', 'Var. último día'], ['tna', 'TNA (último día)'], ['r30', '30 días'], ['tna30', 'TNA 30 días'], ['pat', 'Patrimonio']];

function Top({ mon }) {
  const [cat, setCat] = useState(''), t = top(mon, cat);
  return <section className="hoja"><h2>TOP 5 EN {MON[mon].toUpperCase()}</h2>
    <div className="barra" style={{ padding: '10px 12px 0' }}><label>Categoría<select value={cat} onChange={e => setCat(e.target.value)} aria-label={'Categoría del top 5 en ' + MON[mon]}><option value="">Todas</option>{CATS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div>
    {F.h30 == null ? <p className="nota" style={{ padding: '0 12px 10px' }}>Calculando el rendimiento de los últimos 30 días…</p> : t.l.length ? <table className="lista"><thead><tr><th>#</th><th>Fondo</th><th>{t.usa == 'r30' ? '30 días' : 'TNA (último día)'}</th><th>Patrimonio</th></tr></thead>
      <tbody>{t.l.map((x, i) => <tr key={x.n}><td>{i + 1}</td><th style={{ whiteSpace: 'normal' }}><a href={ficha(x.n)} target="_blank" rel="noopener noreferrer">{x.n}</a><small style={{ display: 'block', color: 'var(--t2)' }}>{x.catn}{x.hor ? ' · horizonte ' + x.hor : ''}</small></th><td><b>{pc(x[t.usa])}</b>{t.usa == 'r30' && <small style={{ display: 'block', color: 'var(--t2)' }}>TNA {pc(x.tna30)}</small>}</td><td>{mill(x.pat)}</td></tr>)}</tbody></table>
      : <p className="nota" style={{ padding: '0 12px' }}>{mon == 'DL' ? 'No hay fondos dólar linked con datos recientes en esta categoría.' : 'Sin fondos con datos suficientes.'}</p>}</section>;
}

export default function Fci() {
  useCalcu(); useEffect(() => { cargaFci(); }, []);
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [mon, setMon] = useState(''), [hor, setHor] = useState(''), [ord, setOrd] = useState(['pat', -1]);
  if (F.estado != 'listo') return <><Cab t="FCI" d="Fondos comunes de inversión con los valores diarios que publica CAFCI." /><p className="nota">{F.estado == 'error' ? 'No se pudieron traer los fondos: ' + F.error + '. Probá recargar la página.' : 'Trayendo los fondos de CAFCI…'}</p></>;
  const w = q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter(Boolean);
  const l = F.lista.filter(x => (!cat || x.cat == cat) && (!mon || x.mon == mon) && (!hor || x.hor == hor) && w.every(p => x.n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(p)));
  const [ok, od] = ord; l.sort((a, b) => { const x = a[ok], y = b[ok]; return typeof x == 'string' ? x.localeCompare(y) * od : (isFinite(x) ? 0 : 1) - (isFinite(y) ? 0 : 1) || (x - y) * od; });
  const hors = [...new Set(F.lista.map(x => x.hor).filter(Boolean))];
  return <><Cab t="FCI" d={`${F.lista.length.toLocaleString('es-AR')} clases de fondos con valor de cuotaparte al ${fch(F.fecha)} (CAFCI, vía ArgentinaDatos).`} />
    <div className="tres">{['ARS', 'USD', 'DL'].map(m => <Top key={m} mon={m} />)}</div>
    <p className="nota">Ranking: {F.h30 == null ? 'buscando los valores de hace 30 días…' : 'rendimiento de los últimos 30 días (con su TNA equivalente); si en una moneda no hay datos suficientes, tasa anual del último día sin saltos diarios mayores al 1%.'} Quedan afuera las clases de blanqueo (leyes 27.260 y 27.743) y los fondos con patrimonio menor a la mediana de su moneda. La moneda se deduce del nombre del fondo. Rendimientos pasados no aseguran rendimientos futuros.</p>

    <section className="hoja"><h2>BUSCADOR DE FONDOS</h2>
      <div className="barra" style={{ padding: '10px 12px 0' }}>
        <label className="ancho">Buscar por nombre o sociedad<input id="f_q" value={q} onChange={e => setQ(e.target.value)} placeholder="Ej.: Balanz, Alpha Dólar, money market" autoComplete="off" /></label>
        <label>Categoría<select id="f_cat" value={cat} onChange={e => setCat(e.target.value)}><option value="">Todas</option>{CATS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label>Moneda<select id="f_mon" value={mon} onChange={e => setMon(e.target.value)}><option value="">Todas</option>{Object.entries(MON).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label>Horizonte<select id="f_hor" value={hor} onChange={e => setHor(e.target.value)}><option value="">Todos</option>{hors.map(x => <option key={x}>{x}</option>)}</select></label>
      </div>
      <div className="scroll alto" style={{ minHeight: 520 }}><table className="lista fci"><thead><tr>{COL.map(([k, n]) => <th key={k}><button onClick={() => setOrd([k, ok == k ? -od : k == 'n' ? 1 : -1])}>{n}{ok == k ? (od > 0 ? ' ▲' : ' ▼') : ''}</button></th>)}<th>Ficha</th></tr></thead>
        <tbody>{l.slice(0, 300).map(x => <tr key={x.n}><th>{x.n}</th><td>{x.catn}</td><td>{x.hor}</td><td>{MON[x.mon]}</td><td>{fch(x.fecha)}</td><td>{N(x.vcp, 3)}</td><td className={x.rd < 0 ? 'no' : undefined}>{pc(x.rd)}</td><td>{pc(x.tna)}</td><td className={x.r30 < 0 ? 'no' : undefined}>{pc(x.r30)}</td><td>{pc(x.tna30)}</td><td>{mill(x.pat)}</td><td><a href={ficha(x.n)} target="_blank" rel="noopener noreferrer">Ver</a></td></tr>)}</tbody></table></div>
      <p className="nota" style={{ padding: '0 12px 10px' }}>{l.length > 300 ? `Se muestran 300 de ${l.length.toLocaleString('es-AR')}: escribí parte del nombre para acotar.` : `${l.length} fondos.`} La composición de cartera, el reglamento y el sitio de cada sociedad gerente no se publican en fuentes de acceso libre: “Ver” busca la ficha oficial del fondo en CAFCI.</p></section>

    {F.cuentas.length > 0 && <section className="hoja" style={{ marginTop: 18 }}><h2>CUENTAS REMUNERADAS Y BILLETERAS</h2><div className="scroll"><table className="lista"><thead><tr><th>Entidad</th><th>TNA</th><th>TEA</th><th>Tope</th><th>Condiciones</th></tr></thead>
      <tbody>{F.cuentas.map(x => <tr key={x.fondo}><th>{x.fondo}</th><td>{pc(x.tna)}</td><td>{pc(x.tea)}</td><td>{x.tope ? '$ ' + N(x.tope, 0) : 'Sin tope'}</td><td style={{ textAlign: 'left', whiteSpace: 'normal' }}>{x.condicionesCorto || x.condiciones || ''}</td></tr>)}</tbody></table></div></section>}
  </>;
}
export { Seg };
