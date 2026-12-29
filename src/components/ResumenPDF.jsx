/* Resumen para clientes en PDF: lista compartida entre ON y bonos con los instrumentos elegidos y sus nominales */
import { useState } from 'react';
import { S, cambia } from '../lib/store.js';
import { catalogo } from '../lib/mercado.js';
import { calc } from '../lib/instrumentos.js';
import { emisorON } from '../lib/calif.js';
import { N, FMT, hoy, importa } from '../lib/util.js';
import { Num } from './Campos.jsx';

const etiqueta = (g, k) => g == 'on' ? k + 'O' : k;
function datos(it) {
  const o = catalogo(it.g)[it.k]; if (!o) return null;
  const v = calc(it.g, it.k, o, undefined, it.vn), e = it.g == 'on' ? emisorON(o) : null;
  return { t: it.k, et: etiqueta(it.g, it.k), nombre: o.n, calif: e?.nota && e.nota != 'Sin dato' ? e.nota : '', vto: o.vto, cupon: isFinite(o.cupon) ? N(o.cupon, 3).replace(/,?0+$/, '') + '%' : '–', v };
}
export default function ResumenPDF({ g, k, v }) {
  const R = S.pdf ??= { items: [] }, [estado, setEstado] = useState('');
  const lista = R.items.map(it => ({ it, d: datos(it) }));
  const yaEsta = R.items.some(it => it.g == g && it.k == k);
  const agrega = () => cambia(() => { const vn = Math.max(1, Math.round(v.nominales || 0)); const i = R.items.findIndex(it => it.g == g && it.k == k); if (i >= 0) R.items[i].vn = vn; else R.items.push({ g, k, vn }); });
  const pon = (c, x) => cambia(() => { if (x) R[c] = x; else delete R[c]; });
  const listos = () => lista.filter(x => x.d && isFinite(x.d.v.capital)).map(x => x.d);
  const meta = () => ({ cliente: R.cliente, asesor: R.asesor, fecha: S.bg[g]?.fecha ?? hoy() });
  const nombre = ext => { const limpio = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 _.-]+/g, '').trim(); return ['Creva - Resumen renta fija', limpio(R.cliente), meta().fecha].filter(Boolean).join(' - ') + ext; };
  const corre = async (txt, fn) => { const its = listos(); if (!its.length) return; setEstado(txt); try { await fn(its, await importa(() => import('../lib/pdf-cliente.js'))); } catch (e) { setEstado('No se pudo: ' + e.message); } };
  const descarga = () => corre('Armando el PDF…', (its, m) => { m.armarPDF(its, meta()).save(nombre('.pdf')); setEstado(''); });
  const imagen = () => corre('Armando la imagen…', async (its, m) => {
    const b = await m.armarImagen(its, meta()), u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = nombre('.png'); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); setEstado('');
  });
  /* El portapapeles recibe la promesa de la imagen dentro del mismo clic (Chrome y Safari lo exigen) */
  const copia = async () => {
    const its = listos(); if (!its.length) return;
    if (!navigator.clipboard?.write || typeof ClipboardItem == 'undefined') { setEstado('Este navegador no permite copiar imágenes: usá "Descargar imagen".'); return; }
    setEstado('Copiando la imagen…');
    try {
      const prom = importa(() => import('../lib/pdf-cliente.js')).then(m => m.armarImagen(its, meta()));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': prom })]);
      setEstado('Imagen copiada: pegala con Ctrl+V (o Cmd+V).');
    } catch (e) { setEstado('No se pudo copiar la imagen (' + e.message + '). Probá con "Descargar imagen".'); }
  };
  return <section className="hoja rpdf" aria-labelledby="rpdf_t">
    <h2 id="rpdf_t">RESUMEN PARA EL CLIENTE (PDF)</h2>
    <div className="rpdf-c">
      <p className="nota">Elegí las ON y los bonos con sus nominales; el PDF incluye el flujo de fondos por fecha y el total por instrumento, con el logo de Creva. Los montos van en dólares.</p>
      <div className="rpdf-b">
        <button type="button" className="b1" onClick={agrega}>{yaEsta ? `Actualizar ${etiqueta(g, k)} a ${N(v.nominales, 0)} nominales` : `Agregar ${etiqueta(g, k)} (${N(v.nominales, 0)} nominales)`}</button>
        <label>Cliente <small>(opcional)</small><input type="text" value={R.cliente || ''} onChange={e => pon('cliente', e.target.value)} placeholder="Nombre o razón social (no es obligatorio)" /></label>
        <label>Asesor <small>(opcional)</small><input type="text" value={R.asesor || ''} onChange={e => pon('asesor', e.target.value)} placeholder="Nombre del asesor (no es obligatorio)" /></label>
      </div>
      {lista.length ? <div className="scroll"><table className="lista">
        <thead><tr><th>Ticker</th><th>Instrumento</th><th>Nominales</th><th>Precio</th><th>Monto USD</th><th>TIR</th><th /></tr></thead>
        <tbody>{lista.map(({ it, d }, i) => <tr key={it.g + it.k}>
          <th>{etiqueta(it.g, it.k)}</th><td>{d ? d.nombre : 'Ya no está en el catálogo'}</td>
          <td className="in"><Num fmt="n" aria-label={'Nominales de ' + etiqueta(it.g, it.k)} value={it.vn} onValue={x => cambia(() => { if (x > 0) R.items[i].vn = Math.round(x); })} /></td>
          <td>{d ? N(d.v.precio, 2) : '–'}</td><td>{d ? N(d.v.capital) : '–'}</td><td>{d ? FMT.pc(d.v.tir) : '–'}</td>
          <td><button type="button" className="lnk" aria-label={'Quitar ' + etiqueta(it.g, it.k)} onClick={() => cambia(() => R.items.splice(i, 1))}>Quitar</button></td></tr>)}</tbody>
        <tfoot><tr className="st"><th colSpan="4">TOTAL</th><td>{N(lista.reduce((a, x) => a + (x.d?.v.capital || 0), 0))}</td><td colSpan="2" /></tr></tfoot>
      </table></div> : <p className="nota">Todavía no agregaste instrumentos.</p>}
      <div className="rpdf-b">
        <button type="button" className="b1" disabled={!lista.length} onClick={descarga}>Descargar PDF</button>
        <button type="button" className="b2" disabled={!lista.length} onClick={imagen}>Descargar imagen</button>
        <button type="button" className="b2" disabled={!lista.length} onClick={copia}>Copiar imagen</button>
        {lista.length ? <button type="button" className="b2" onClick={() => cambia(() => { R.items = []; })}>Vaciar la lista</button> : null}
        {estado && <span role="status">{estado}</span>}
      </div>
    </div>
  </section>;
}
