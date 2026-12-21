/* Calculadora de cauciones: copia de calculadora_cauciones-v2.xlsx */
import { S } from './store.js';
import { aplica } from './formulas.js';
export const CENT = [['monto', 'Monto Inicial (ARS)', 'm'], ['plazo', 'Plazo (días)', 'n'], ['tna', 'Tasa Bruta Pactada (TNA)', 'pc'], ['arancel', 'Arancel / Comisión Bróker (TNA)', 'pc'], ['derechos', 'Derechos de Mercado (TNA)', 'pc'], ['iva', 'Alícuota IVA', 'pc']];
export const CDEF = { t: { monto: 3766724, plazo: 7, tna: .239, arancel: .035, derechos: .00365, iva: .21 }, c: { monto: 24025909.78, plazo: 1, tna: .235, arancel: .02, derechos: .001825, iva: .21 } };
export const CAL = s => [['interes', 'Interés Bruto del período', 'm', 'monto*tna*plazo/365'], ['bruto', 'Monto Bruto (Capital + Interés)', 'm', 'monto+interes', 'st'], ['comision', 'Arancel / Comisión Bróker', 'm', 'bruto*arancel*plazo/365'], ['iva_comision', 'IVA s/ Arancel', 'm', 'comision*iva'], ['derecho', 'Impuestos / Derechos de Mercado', 'm', 'bruto*derechos*plazo/365'], ['iva_derecho', 'IVA s/ Derechos de Mercado', 'm', 'derecho*iva'], ['gastos', 'Total Gastos + IVA', 'm', 'comision+iva_comision+derecho+iva_derecho', 'st'], ['final', 'MONTO FINAL POST COBROS', 'm', s == 't' ? 'bruto+gastos' : 'bruto-gastos', 'fin ' + s], ['gasto_sin', 'Tasa de Gastos sin IVA (TNA)', 'pc3', 'arancel+derechos'], ['gasto_con', 'Tasa de Gastos con IVA (TNA)', 'pc', '(arancel+derechos)*(1+iva)'], ['neta', 'Tasa Neta Efectiva (TNA)', 'pc', s == 't' ? 'tna+gasto_con' : 'tna-gasto_con', 'st'], ['resultado', 'Resultado Neto en Pesos (ARS)', 'm', 'final-monto', 'st']];
/* Moneda de la caución: pesos o dólares. Cada moneda guarda sus propios valores */
export const CDEF_U = { t: { monto: 10000, plazo: 7, tna: .025, arancel: .035, derechos: .00365, iva: .21 }, c: { monto: 10000, plazo: 1, tna: .02, arancel: .02, derechos: .001825, iva: .21 } };
export const monC = () => S.cauMon == 'USD' ? 'USD' : 'ARS';
export const datC = () => monC() == 'USD' ? (S.cauU ??= { t: {}, c: {} }) : S.cau;
export const cauc = (s, x) => aplica('cau' + s, CAL(s), { ...(monC() == 'USD' ? CDEF_U : CDEF)[s], ...datC()[s], ...x });
export const labC = t => t.replace('(ARS)', '(' + monC() + ')').replace('en ARS', 'en ' + monC());
export const VARS_C = CENT.map(x => x[0]);
export const TS = { t: ['CAUCIÓN TOMADORA', 'Tomar dinero'], c: ['CAUCIÓN COLOCADORA', 'Colocar dinero'] };
export const PLZ = [1, 3, 7, 14, 21, 30, 45, 60, 90, 120], DT = [-.03, -.02, -.01, 0, .01, .02, .03];
