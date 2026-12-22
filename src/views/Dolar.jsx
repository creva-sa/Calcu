import { useCalcu, S, cambia } from '../lib/store.js';
import { CASAS_D, cotiz, mep, mepVenta, mepDef, BONOS_MEP } from '../lib/dolar.js';
import { N, FMT, fija } from '../lib/util.js';
import { Num } from '../components/Campos.jsx';
import { Cab, Sello, BtnCopia } from '../components/Comunes.jsx';

const pc = x => isFinite(x) ? (x > 0 ? '+' : '') + N(x * 100) + '%' : '–';
const ars = x => isFinite(x) ? '$ ' + N(x) : '–';
const hora = f => f ? new Date(f).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }) : '';

export default function Dolar() {
  useCalcu();
  const of = cotiz('oficial')?.v, vende = S.mep?.modo == 'vender', v = vende ? mepVenta() : mep(), pon = (k, x) => cambia(() => fija(S.mep ??= {}, k, x));
  const ref = [['Oficial BNA (venta)', of], ['Tarjeta', cotiz('tarjeta')?.v ?? v.tarjeta], ['Blue', cotiz('blue')?.v], ['MEP de mercado', cotiz('bolsa')?.v], ['CCL de mercado', cotiz('contadoconliqui')?.v]];
  const fila = (n, x, cl, f = ars) => <tr className={cl}><th>{n}</th><td>{f(x)}</td></tr>;
  return <><Cab t="Dólar" d="Cotizaciones del día y calculadora para comprar dólar MEP." /><Sello />
    <div className="dcards">{CASAS_D.map(([k, n]) => { const x = cotiz(k); if (!x) return null; return <div key={k} className={k == 'bolsa' ? 'act' : undefined}>
      <h3>{n}</h3><b>{ars(x.v)}</b><span>Compra {ars(x.c)}</span><span>Brecha con el oficial {k == 'oficial' ? '–' : pc(x.v / of - 1)}</span><small>{hora(x.f)}</small></div>; })}</div>


    <Cab sub id="calc-mep" t="Calculadora de Dólar MEP" d="Compra del bono en pesos y venta en dólares, con las fórmulas de la planilla." />
    <details className="guia" open><summary>Cómo se usa</summary><ol>
      <li><b>Monto.</b> En “Calcular a partir de” elegí si cargás la cantidad de bonos, los pesos a invertir o los dólares que querés obtener, y escribí el valor en el renglón de abajo.</li>
      <li><b>Bono y precios.</b> Elegí el bono (AL30 por defecto). Las cotizaciones en pesos y en dólares se completan solas con el mercado: punta vendedora del bono en pesos y punta compradora del bono en dólares. Podés escribir otro precio encima.</li>
      <li><b>Comisiones.</b> “Arancel compra” es la comisión del bróker al comprar el bono en pesos; “Arancel venta”, la de vender el bono en dólares. Escribí cada porcentaje por separado (por ejemplo, 0,5 para 0,50%). Cada operación paga sus gastos en su moneda: lo que se paga en pesos se suma a los pesos y lo que se cobra en dólares se descuenta de los dólares. La venta tiene un arancel mínimo en pesos, que se puede bonificar con “SI”. El derecho de mercado se aplica a las dos patas. El resumen muestra cuánto pesa cada gasto.</li>
      <li><b>Dólar oficial.</b> “TDC VEND. BNA” pasa a dólares el arancel mínimo de la venta en dólares y se usa para comparar con el oficial y la tarjeta.</li>
      <li><b>Venta de dólares.</b> Con “Dólares a vender (venta de USD)” la operación se invierte: se compra el bono en dólares y se vende en pesos. Cargá los dólares que querés vender y la calculadora indica los pesos que vas a recibir y el tipo de cambio de venta con gastos.</li>
      <li><b>Resultado.</b> “Tipo de cambio compra” es lo que te cuesta cada dólar con todos los gastos (pesos totales ÷ dólares obtenidos). En el resumen se compara con el oficial, la tarjeta, el blue, el MEP y el CCL.</li>
    </ol><p>Las celdas con fondo marfil se pueden modificar; si borrás una, vuelve el valor automático. “Volver a los valores de mercado” deshace todos los cambios. Lo que modifiques queda guardado en este navegador.</p></details>
    <div className="tres">
{vende ? <>      <section className="hoja"><h2>VENTA DE DÓLAR MEP <small>({v.bono})</small></h2><table><tbody>
        <tr className="sub"><th colSpan="2">Compra bonos USD</th></tr>
        {fila('Cantidad bonos', v.cant, undefined, x => N(x, 0))}{fila('Precio*', v.pxu, undefined, x => 'USD ' + N(x))}{fila('Precio', v.pu, undefined, x => 'USD ' + N(x, 4))}{fila('Costo parcial operación', v.U1, undefined, x => 'USD ' + N(x))}{fila('Arancel', v.U2, undefined, x => 'USD ' + N(x))}{fila('Rec. Derecho de mercado', v.U3, undefined, x => 'USD ' + N(x))}{fila('DÓLARES VENDIDOS (CON GASTOS)', v.UT, 'st', x => 'USD ' + N(x))}
        <tr className="sub"><th colSpan="2">Venta bonos $</th></tr>
        {fila('Cantidad bonos', v.cant, undefined, x => N(x, 0))}{fila('Precio*', v.px)}{fila('Precio', v.p)}{fila('Monto bruto ARS $', v.P1)}{fila('Arancel', v.P2)}{fila('Rec. Derecho de mercado', v.P3)}{fila('PESOS OBTENIDOS', v.PT, 'ver')}
        <tr className="sub"><th colSpan="2">Resultado</th></tr>
        {fila('TIPO DE CAMBIO VENTA', v.tc, 'ama')}
      </tbody></table><p className="nota">* Precio cada 100 nominales. Se compra el bono en dólares a la punta vendedora y se vende en pesos a la punta compradora. Los gastos de la compra se cobran en dólares; los de la venta, en pesos (arancel con mínimo de $ {N(v.min, 0)}, bonificable). La cantidad de bonos se redondea hacia abajo para no superar los dólares a vender; lo que sobra queda en dólares.</p></section></> : <>      <section className="hoja"><h2>DÓLAR MEP <small>({v.bono})</small></h2><table><tbody>
        <tr className="sub"><th colSpan="2">Compra bonos $</th></tr>
        {fila('Cantidad bonos', v.cant, undefined, x => N(x, 0))}{fila('Precio*', v.px)}{fila('Precio', v.p8)}{fila('Costo parcial operación ARS $', v.D9)}{fila('Arancel', v.D10)}{fila('Rec. Derecho de mercado', v.D11)}{fila('COSTO OPERACIÓN COMPRA', v.D12, 'st')}
        <tr className="sub"><th colSpan="2">Venta bonos USD</th></tr>
        {fila('Cantidad bonos', v.cant, undefined, x => N(x, 0))}{fila('Precio*', v.pxu, undefined, x => 'USD ' + N(x))}{fila('Precio', v.p17, undefined, x => 'USD ' + N(x, 4))}{fila('Monto bruto USD', v.D18, undefined, x => 'USD ' + N(x))}{fila('Arancel', v.D19, undefined, x => 'USD ' + N(x))}{fila('Rec. Derecho de mercado', v.D20, undefined, x => 'USD ' + N(x))}{fila('COSTO OPERACIÓN VENTA', v.D23, 'st', x => 'USD ' + N(x))}
        <tr className="sub"><th colSpan="2">Resultado</th></tr>
        {fila('PESOS PAGADOS (CON GASTOS)', v.D25)}{fila('DÓLARES OBTENIDOS (NETOS DE GASTOS)', v.D26, 'ver', x => 'USD ' + N(x))}{fila('TIPO DE CAMBIO COMPRA', v.D28, 'ama')}
      </tbody></table><p className="nota">* Precio cada 100 nominales. Los gastos de la compra se suman a los pesos pagados; los de la venta se descuentan de los dólares cobrados (arancel con mínimo de $ {N(v.min, 0)}, pasado a dólares con el BNA, y bonificable).</p></section></>}

      <section className="hoja"><h2>PARÁMETROS</h2><table><tbody>
        <tr><th><label htmlFor="m_modo">Calcular a partir de</label></th><td className="in"><select id="m_modo" value={v.modo} onChange={e => pon('modo', e.target.value)}><option value="cant">Cantidad de bonos</option><option value="pesos">Pesos a invertir</option><option value="usd">Dólares a obtener (compra de USD)</option><option value="vender">Dólares a vender (venta de USD)</option></select></td></tr>
        {v.modo == 'cant' && <tr><th><label htmlFor="m_cant">CANTIDAD DE BONOS</label></th><td className="in"><Num id="m_cant" fmt="n" value={v.cant} onValue={x => pon('cant', x)} /></td></tr>}
        {v.modo == 'pesos' && <tr><th><label htmlFor="m_pesos">PESOS A INVERTIR</label></th><td className="in"><Num id="m_pesos" value={v.pesos} onValue={x => pon('pesos', x)} /></td></tr>}
        {vende && <tr><th><label htmlFor="m_uv">DÓLARES A VENDER</label></th><td className="in"><Num id="m_uv" value={v.obj} onValue={x => pon('usdVender', x)} /></td></tr>}
        {v.modo == 'usd' && <tr><th><label htmlFor="m_usd">DÓLARES A OBTENER</label></th><td className="in"><Num id="m_usd" value={v.usd} onValue={x => pon('usd', x)} /></td></tr>}
        <tr><th><label htmlFor="m_bono">Bono</label></th><td className="in"><select id="m_bono" value={v.bono} onChange={e => cambia(() => { S.mep = { ...(S.mep || {}), bono: e.target.value }; delete S.mep.px; delete S.mep.pxu; delete S.mep.pxV; delete S.mep.pxuV; })}>{BONOS_MEP.map(t => <option key={t}>{t}</option>)}</select></td></tr>
        <tr><th><label htmlFor="m_px">COTIZACIÓN BONO $ <small>(c/100)</small></label></th><td className="in"><Num id="m_px" mod={S.mep?.[vende ? 'pxV' : 'px'] != null} value={v.px} onValue={x => pon(vende ? 'pxV' : 'px', x)} /></td></tr>
        <tr><th><label htmlFor="m_pxu">COTIZACIÓN BONO USD <small>(c/100)</small></label></th><td className="in"><Num id="m_pxu" mod={S.mep?.[vende ? 'pxuV' : 'pxu'] != null} value={v.pxu} onValue={x => pon(vende ? 'pxuV' : 'pxu', x)} /></td></tr>
        <tr><th><label htmlFor="m_bna">TDC VEND. BNA</label></th><td className="in"><Num id="m_bna" mod={S.mep?.bna != null} value={v.bna} onValue={x => pon('bna', x)} /></td></tr>
        <tr><th><label htmlFor="m_rec">Recargo dólar tarjeta</label></th><td className="in"><Num id="m_rec" fmt="pc" value={v.recargo} onValue={x => pon('recargo', x)} /></td></tr>
        <tr><th>DÓLAR TARJETA</th><td>{ars(v.tarjeta)}</td></tr>
        <tr><th><label htmlFor="m_arc">ARANCEL COMPRA <small>({vende ? 'bono en USD' : 'bono en pesos'})</small></label></th><td className="in"><Num id="m_arc" fmt="pc" mod={S.mep?.arC != null} value={v.arC} onValue={x => pon('arC', x)} /></td></tr>
        <tr><th><label htmlFor="m_arv">ARANCEL VENTA <small>({vende ? 'bono en pesos' : 'bono en USD'})</small></label></th><td className="in"><Num id="m_arv" fmt="pc" mod={S.mep?.arV != null} value={v.arV} onValue={x => pon('arV', x)} /></td></tr>
        <tr><th><label htmlFor="m_dm">REG DERECHO MERC</label></th><td className="in"><Num id="m_dm" fmt="pc" value={v.dm} onValue={x => pon('dm', x)} /></td></tr>
        <tr><th><label htmlFor="m_min">Arancel mínimo venta ($)</label></th><td className="in"><Num id="m_min" value={v.min} onValue={x => pon('min', x)} /></td></tr>
        <tr><th><label htmlFor="m_bon">Bonificar arancel de venta</label></th><td className="in"><select id="m_bon" value={v.bonif ? 'SI' : 'NO'} onChange={e => pon('bonif', e.target.value == 'SI')}><option>NO</option><option>SI</option></select></td></tr>
        {!vende && <tr><th><label htmlFor="m_fv">Factor tipo de cambio venta</label></th><td className="in"><Num id="m_fv" fmt="r" value={v.fv} onValue={x => pon('fv', x)} /></td></tr>}
      </tbody></table></section>

      <aside className="pila">{vende ? <table className="comp"><caption>Resumen</caption><tbody>
        <tr><th>TC BRUTO <small>(precio $ / precio USD)</small></th><td>{ars(v.bruto)}</td></tr>
        <tr className="ama"><th>TIPO DE CAMBIO VENTA <small>(con gastos)</small></th><td>{ars(v.tc)}</td></tr>
        <tr><th>Costo de la operación sobre el TC bruto</th><td>{pc(v.costo)}</td></tr>
        <tr className="dsg"><th>Gastos de la compra del bono en USD <small>(arancel + derechos)</small></th><td>USD {N(v.U2 + v.U3)} · {pc(v.gC)}</td></tr>
        <tr className="dsg"><th>Gastos de la venta del bono en pesos <small>(arancel + derechos)</small></th><td>{ars(v.P2 + v.P3)} · {pc(v.gV)}</td></tr>
        <tr><th>Dólares vendidos <small>(con gastos)</small></th><td>USD {N(v.UT)}</td></tr><tr><th>Pesos obtenidos <small>(netos de gastos)</small></th><td>{ars(v.PT)}</td></tr>
        {v.sobra > .005 && <tr><th>Sobrante sin usar <small>(por redondeo de nominales)</small></th><td>USD {N(v.sobra)}</td></tr>}</tbody></table> : <><table className="comp"><caption>Resumen</caption><tbody>
        <tr><th>TC BRUTO <small>(precio $ / precio USD)</small></th><td>{ars(v.G19)}</td></tr>
        <tr className="ama"><th>TIPO DE CAMBIO COMPRA <small>(con gastos)</small></th><td>{ars(v.D28)}</td></tr>
        <tr><th>TIPO DE CAMBIO VENTA</th><td>{ars(v.G23)}</td></tr>
        <tr><th>Costo de la operación sobre el TC bruto</th><td>{pc(v.costo)}</td></tr>
        <tr className="dsg"><th>Gastos de la compra del bono en pesos <small>(arancel + derechos)</small></th><td>{ars(v.D10 + v.D11)} · {pc(v.gC)}</td></tr>
        <tr className="dsg"><th>Gastos de la venta del bono en USD <small>(arancel + derechos)</small></th><td>USD {N(v.D23)} · {pc(v.gV)}</td></tr>
        <tr><th>Pesos pagados <small>(con gastos)</small></th><td>{ars(v.D25)}</td></tr><tr><th>Dólares obtenidos <small>(netos de gastos)</small></th><td>USD {N(v.D26)}</td></tr>
        {v.sobra > .005 && <tr><th>{v.modo == 'pesos' ? 'Pesos sin usar' : 'Dólares de más'} <small>(por redondeo de nominales)</small></th><td>{v.modo == 'pesos' ? ars(v.sobra) : 'USD ' + N(v.sobra)}</td></tr>}</tbody></table></>}
        <table className="comp"><caption>Contra otros dólares</caption><thead><tr><th>Dólar</th><th>Cotización</th><th>{vende ? 'Venta MEP con gastos vs. este' : 'MEP con gastos vs. este'}</th></tr></thead><tbody>
          {ref.filter(x => isFinite(x[1])).map(([n, x]) => <tr key={n}><th>{n}</th><td>{ars(x)}</td><td>{pc((vende ? v.tc : v.D28) / x - 1)}</td></tr>)}</tbody></table>
        <div className="acc"><button className="b2" onClick={() => cambia(() => S.mep = { bono: v.bono, ...(vende ? { modo: 'vender' } : {}) })}>Volver a los valores de mercado</button><BtnCopia txt="Copiar tablas" /></div>
        <p className="nota">Verificá con tu bróker los aranceles vigentes y los plazos de liquidación que exige la normativa para operar MEP.</p></aside>
    </div></>;
}
export { mepDef };
