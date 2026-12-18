import { useCalcu, S, cambia } from '../lib/store.js';
import { CASAS_D, cotiz, implicitos, mep, mepDef, BONOS_MEP } from '../lib/dolar.js';
import { N, FMT, fija } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, Sello, BtnCopia } from '../components/Comunes.jsx';

const pc = x => isFinite(x) ? (x > 0 ? '+' : '') + N(x * 100) + '%' : '–';
const ars = x => isFinite(x) ? '$ ' + N(x) : '–';
const hora = f => f ? new Date(f).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }) : '';

export default function Dolar() {
  useCalcu();
  const of = cotiz('oficial')?.v, I = implicitos(), v = mep(), pon = (k, x) => cambia(() => fija(S.mep ??= {}, k, x));
  const ref = [['Oficial BNA (venta)', of], ['Tarjeta', cotiz('tarjeta')?.v ?? v.tarjeta], ['Blue', cotiz('blue')?.v], ['MEP de mercado', cotiz('bolsa')?.v], ['CCL de mercado', cotiz('contadoconliqui')?.v]];
  const fila = (n, x, cl, f = ars) => <tr className={cl}><th>{n}</th><td>{f(x)}</td></tr>;
  return <><Cab t="Dólar" d="Cotizaciones del día, dólar implícito en cada bono y calculadora para comprar dólar MEP." /><Sello />
    <div className="dcards">{CASAS_D.map(([k, n]) => { const x = cotiz(k); if (!x) return null; return <div key={k} className={k == 'bolsa' ? 'act' : undefined}>
      <h3>{n}</h3><b>{ars(x.v)}</b><span>Compra {ars(x.c)}</span><span>Brecha con el oficial {k == 'oficial' ? '–' : pc(x.v / of - 1)}</span><small>{hora(x.f)}</small></div>; })}</div>

    <section className="hoja"><h2>MEP y CCL implícitos por bono</h2><div className="scroll"><table className="lista"><thead><tr><th>Bono</th><th>Precio en pesos</th><th>Precio en USD MEP</th><th>MEP (último)</th><th>MEP para comprar</th><th>MEP para vender</th><th>CCL (último)</th><th>Canje CCL/MEP</th><th>Volumen USD</th></tr></thead>
      <tbody>{I.map(x => <tr key={x.t} className={x.t == v.bono ? 'act' : undefined}><th><button onClick={() => cambia(() => { S.mep = { ...(S.mep || {}), bono: x.t }; delete S.mep.px; delete S.mep.pxu; })}>{x.t}</button></th><td>{N(x.ars)}</td><td>{N(x.usd)}</td><td>{ars(x.mep)}</td><td>{ars(x.mepC)}</td><td>{ars(x.mepV)}</td><td>{ars(x.ccl)}</td><td>{pc(x.canje)}</td><td>{isFinite(x.vol) ? N(x.vol, 0) : '–'}</td></tr>)}</tbody></table></div>
      <p className="nota">“Para comprar” usa la punta vendedora del bono en pesos y la compradora del bono en dólares; “para vender”, al revés. Tocá un bono para usarlo en la calculadora.</p></section>

    <Cab sub id="calc-mep" t="Calculadora de Dólar MEP" d="Compra del bono en pesos y venta en dólares, con las fórmulas de la planilla. Las celdas con fondo marfil se pueden modificar; al vaciarlas vuelve el dato de mercado." />
    <div className="tres">
      <section className="hoja"><h2>DÓLAR MEP <small>({v.bono})</small></h2><table><tbody>
        <tr className="sub"><th colSpan="2">Compra bonos $</th></tr>
        {fila('Cantidad bonos', v.cant, undefined, x => N(x, 0))}{fila('Precio*', v.px)}{fila('Precio', v.p8)}{fila('Costo parcial operación ARS $', v.D9)}{fila('Arancel', v.D10)}{fila('Rec. Derecho de mercado', v.D11)}{fila('COSTO OPERACIÓN COMPRA', v.D12, 'st')}
        <tr className="sub"><th colSpan="2">Venta bonos USD</th></tr>
        {fila('Cantidad bonos', v.cant, undefined, x => N(x, 0))}{fila('Precio*', v.pxu, undefined, x => 'USD ' + N(x))}{fila('Precio', v.p17, undefined, x => 'USD ' + N(x, 4))}{fila('Costo parcial operación', v.D18, undefined, x => 'USD ' + N(x))}{fila('Arancel', v.D19)}{fila('Rec. Derecho de mercado', v.D20)}{fila('Arancel', v.D21)}{fila('Tipo de cambio $ * 1USD - BNA', v.bna)}{fila('COSTO OPERACIÓN VENTA', v.D23, 'st')}
        <tr className="sub"><th colSpan="2">Resultado</th></tr>
        {fila('GASTOS OPERACIONALES', v.D25)}{fila('DÓLARES OBTENIDOS', v.D26, 'ver', x => 'USD ' + N(x))}{fila('TIPO DE CAMBIO COMPRA', v.D28, 'ama')}
      </tbody></table><p className="nota">* Precio cada 100 nominales. Como en la planilla, la venta en dólares suma dos líneas de arancel (la primera con mínimo de $ {N(v.min, 0)} y bonificable).</p></section>

      <section className="hoja"><h2>PARÁMETROS</h2><table><tbody>
        <tr><th><label htmlFor="m_modo">Calcular a partir de</label></th><td className="in"><select id="m_modo" value={v.modo} onChange={e => pon('modo', e.target.value)}><option value="cant">Cantidad de bonos</option><option value="pesos">Pesos a invertir</option><option value="usd">Dólares a obtener</option></select></td></tr>
        {v.modo == 'cant' && <tr><th><label htmlFor="m_cant">CANTIDAD DE BONOS</label></th><td className="in"><Num id="m_cant" fmt="n" value={v.cant} onValue={x => pon('cant', x)} /></td></tr>}
        {v.modo == 'pesos' && <tr><th><label htmlFor="m_pesos">PESOS A INVERTIR</label></th><td className="in"><Num id="m_pesos" value={v.pesos} onValue={x => pon('pesos', x)} /></td></tr>}
        {v.modo == 'usd' && <tr><th><label htmlFor="m_usd">DÓLARES A OBTENER</label></th><td className="in"><Num id="m_usd" value={v.usd} onValue={x => pon('usd', x)} /></td></tr>}
        <tr><th><label htmlFor="m_bono">Bono</label></th><td className="in"><select id="m_bono" value={v.bono} onChange={e => cambia(() => { S.mep = { ...(S.mep || {}), bono: e.target.value }; delete S.mep.px; delete S.mep.pxu; })}>{BONOS_MEP.map(t => <option key={t}>{t}</option>)}</select></td></tr>
        <tr><th><label htmlFor="m_px">COTIZACIÓN BONO $ <small>(c/100)</small></label></th><td className="in"><Num id="m_px" mod={S.mep?.px != null} value={v.px} onValue={x => pon('px', x)} /></td></tr>
        <tr><th><label htmlFor="m_pxu">COTIZACIÓN BONO USD <small>(c/100)</small></label></th><td className="in"><Num id="m_pxu" mod={S.mep?.pxu != null} value={v.pxu} onValue={x => pon('pxu', x)} /></td></tr>
        <tr><th><label htmlFor="m_bna">TDC VEND. BNA</label></th><td className="in"><Num id="m_bna" mod={S.mep?.bna != null} value={v.bna} onValue={x => pon('bna', x)} /></td></tr>
        <tr><th><label htmlFor="m_rec">Recargo dólar tarjeta</label></th><td className="in"><Num id="m_rec" fmt="pc" value={v.recargo} onValue={x => pon('recargo', x)} /></td></tr>
        <tr><th>DÓLAR TARJETA</th><td>{ars(v.tarjeta)}</td></tr>
        <tr><th><label htmlFor="m_ar">ARANCELES</label></th><td className="in"><Num id="m_ar" fmt="pc" value={v.ar} onValue={x => pon('ar', x)} /></td></tr>
        <tr><th><label htmlFor="m_dm">REG DERECHO MERC</label></th><td className="in"><Num id="m_dm" fmt="pc" value={v.dm} onValue={x => pon('dm', x)} /></td></tr>
        <tr><th><label htmlFor="m_min">Arancel mínimo venta ($)</label></th><td className="in"><Num id="m_min" value={v.min} onValue={x => pon('min', x)} /></td></tr>
        <tr><th><label htmlFor="m_bon">Bonificar arancel de venta</label></th><td className="in"><select id="m_bon" value={v.bonif ? 'SI' : 'NO'} onChange={e => pon('bonif', e.target.value == 'SI')}><option>NO</option><option>SI</option></select></td></tr>
        <tr><th><label htmlFor="m_fv">Factor tipo de cambio venta</label></th><td className="in"><Num id="m_fv" fmt="r" value={v.fv} onValue={x => pon('fv', x)} /></td></tr>
      </tbody></table></section>

      <aside className="pila"><table className="comp"><caption>Resumen</caption><tbody>
        <tr><th>TC BRUTO <small>(precio $ / precio USD)</small></th><td>{ars(v.G19)}</td></tr>
        <tr className="ama"><th>TIPO DE CAMBIO COMPRA <small>(con gastos)</small></th><td>{ars(v.D28)}</td></tr>
        <tr><th>TIPO DE CAMBIO VENTA</th><td>{ars(v.G23)}</td></tr>
        <tr><th>Costo de la operación sobre el TC bruto</th><td>{pc(v.costo)}</td></tr>
        <tr><th>Pesos totales</th><td>{ars(v.D25)}</td></tr><tr><th>Dólares obtenidos</th><td>USD {N(v.D26)}</td></tr></tbody></table>
        <table className="comp"><caption>Contra otros dólares</caption><thead><tr><th>Dólar</th><th>Cotización</th><th>MEP con gastos vs. este</th></tr></thead><tbody>
          {ref.filter(x => isFinite(x[1])).map(([n, x]) => <tr key={n}><th>{n}</th><td>{ars(x)}</td><td>{pc(v.D28 / x - 1)}</td></tr>)}</tbody></table>
        <div className="acc"><button className="b2" onClick={() => cambia(() => S.mep = { bono: v.bono })}>Volver a los valores de mercado</button><BtnCopia txt="Copiar tablas" /></div>
        <p className="nota">Verificá con tu bróker los aranceles vigentes y los plazos de liquidación que exige la normativa para operar MEP.</p></aside>
    </div></>;
}
export { mepDef };
