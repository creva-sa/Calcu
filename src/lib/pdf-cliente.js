/* Resumen en PDF para clientes: instrumentos elegidos (ON y bonos), flujo de fondos consolidado y por instrumento.
   Identidad visual del brandbook de Creva: verde #64c72b, verde oscuro #609c3c, negro #171717, gris #f2f2f2, tipografía Poppins. */
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { LOGO, POPPINS } from './pdf-recursos.js';
import { nd, ds, tirnoper, duracion } from './motor.js';
import { N, FMT, fch, importa } from './util.js';

const VERDE = [100, 199, 43], VERDE2 = [96, 156, 60], NEGRO = [23, 23, 23], GRIS = [242, 242, 242], GRIS2 = [110, 110, 110], LINEA = [222, 222, 222];
const M = 16, AN = 210, ANCHO = AN - 2 * M;
const usd = x => isFinite(x) ? 'USD ' + N(x) : '–', num = x => isFinite(x) ? N(x) : '–', pc = x => isFinite(x) ? FMT.pc(x) : '–';

/* items: [{ t, et, nombre, emisor, calif, vto, cupon, v }] con v = resultado de calc (montos en USD) */
/* alto: alto de la hoja en mm (A4 por defecto). Para la imagen se arma una sola hoja larga, sin cortes */
export function armarPDF(items, meta, alto = 297) {
  const AL = alto, doc = new jsPDF({ unit: 'mm', format: alto == 297 ? 'a4' : [AN, alto] });
  for (const [w, n] of [['400', 'normal'], ['600', 'bold'], ['500', 'medium']]) { doc.addFileToVFS(`Poppins-${w}.ttf`, POPPINS[w]); doc.addFont(`Poppins-${w}.ttf`, 'Poppins', n); }
  const f = (est = 'normal', tam = 9, col = NEGRO) => { doc.setFont('Poppins', est); doc.setFontSize(tam); doc.setTextColor(...col); };
  const fecha = fch(meta.fecha);

  /* Encabezado y pie de cada página */
  const marco = () => {
    const h = 7.5, w = h * LOGO.w / LOGO.h; doc.addImage(LOGO.png, 'PNG', M, 11, w, h);
    f('normal', 9, GRIS2); doc.text(fecha, AN - M, 17, { align: 'right' });
    doc.setDrawColor(...VERDE); doc.setLineWidth(0.8); doc.line(M, 23, AN - M, 23);
    doc.setDrawColor(...LINEA); doc.setLineWidth(0.2); doc.line(M, AL - 14, AN - M, AL - 14);
    f('normal', 7.5, GRIS2); doc.text('Creva · Creamos valor', M, AL - 9.5);
  };
  const titulo = (txt, y) => { doc.setFillColor(...VERDE); doc.rect(M, y - 3.6, 1.2, 4.6, 'F'); f('bold', 11.5); doc.text(txt, M + 3.5, y); return y + 4; };
  const libre = (y, h = 30) => { if (alto == 297 && y + h > AL - 20) { doc.addPage(); doc.__marco[doc.getCurrentPageInfo().pageNumber] = 1; marco(); return 32; } return y; };

  /* Totales de la cartera */
  const F = new Map(), filas = [];
  let inv = 0, renta = 0, amort = 0, t0 = Infinity;
  for (const it of items) {
    const v = it.v; inv += v.capital; t0 = Math.min(t0, v.t0);
    F.set(v.t0, (F.get(v.t0) || 0) - v.capital);
    for (const x of v.fut) { const d = nd(x.d); renta += x.int; amort += x.am; F.set(d, (F.get(d) || 0) + x.int + x.am); filas.push({ d, it, int: x.int, am: x.am }); }
  }
  const FF = [...F.entries()].sort((a, b) => a[0] - b[0]), tir = FF.length > 1 ? tirnoper(FF) : NaN, dur = isFinite(tir) ? duracion(FF, tir, t0) : NaN;
  filas.sort((a, b) => a.d - b.d || a.it.et.localeCompare(b.it.et));

  doc.__marco = { 1: 1 }; marco();
  /* Portada: título y datos del cliente */
  let y = 32;
  /* Recuadro de datos: solo si se cargó cliente o asesor, y solo con los campos completados */
  const datos = [['Cliente', meta.cliente], ['Asesor', meta.asesor]].filter(([, b]) => String(b || '').trim());
  if (datos.length) {
    datos.push(['Fecha de valuación', fecha]);
    const pesos = datos.length == 3 ? [0.46, 0.30, 0.24] : [0.6, 0.4], cw = pesos.map(p => p * (ANCHO - 10)); let cx = M + 5;
    doc.setFillColor(...GRIS); doc.roundedRect(M, y, ANCHO, 15, 2, 2, 'F');
    datos.forEach(([a, b], i) => { f('normal', 7.5, VERDE2); doc.text(a.toUpperCase(), cx, y + 5.6); f('medium', 9.5); let t = String(b).trim(); while (doc.getTextWidth(t) > cw[i] - 3 && t.length > 4) t = t.slice(0, -2).trimEnd() + '…'; doc.text(t, cx, y + 10.8); cx += cw[i]; });
    y += 22;
  } else y += 1;

  if (meta.completo) {
  /* Indicadores principales */
  const kp = [['Monto a invertir', usd(inv)], ['Cobros totales', usd(renta + amort)], ['Ganancia estimada', usd(renta + amort - inv)], ['TIR de la cartera', pc(tir)], ['Duration', isFinite(dur) ? N(dur) + ' años' : '–']];
  const kw = (ANCHO - 4 * 3.5) / 5;
  kp.forEach(([a, b], i) => {
    const x = M + i * (kw + 3.5); doc.setDrawColor(...LINEA); doc.setLineWidth(0.25); doc.roundedRect(x, y, kw, 18, 1.6, 1.6, 'S');
    doc.setFillColor(...(i == 3 ? VERDE : VERDE2)); doc.rect(x + 0.3, y + 0.3, kw - 0.6, 1.3, 'F');
    f('normal', 7.2, GRIS2); doc.text(a, x + 3.2, y + 7); f('bold', i == 3 ? 12.5 : 10.5, i == 3 ? VERDE2 : NEGRO); doc.text(b, x + 3.2, y + 13.8);
  });
  y += 26;

  }
  /* Estilo común de tablas */
  const tabla = (o) => autoTable(doc, {
    theme: 'plain', margin: { left: M, right: M, top: 32, bottom: 20 }, startY: y,
    styles: { font: 'Poppins', fontSize: 8, cellPadding: { top: 1.9, bottom: 1.9, left: 2.2, right: 2.2 }, textColor: NEGRO, lineColor: LINEA, lineWidth: { bottom: 0.15 } },
    headStyles: { fillColor: NEGRO, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.6, lineWidth: 0 },
    footStyles: { fillColor: GRIS, textColor: NEGRO, fontStyle: 'bold', lineWidth: { top: 0.5 }, lineColor: VERDE },
    alternateRowStyles: { fillColor: [250, 250, 250] }, showFoot: 'lastPage',
    didDrawPage: () => { const p = doc.getCurrentPageInfo().pageNumber; if (!doc.__marco[p]) { doc.__marco[p] = 1; marco(); } },
    ...o
  });
  const der = n => Object.fromEntries(n.map(i => [i, { halign: 'right' }]));

  if (meta.completo) {
  /* Instrumentos elegidos */
  y = titulo('Instrumentos seleccionados', y) + 1;
  tabla({
    head: [['Ticker', 'Instrumento', 'Calif.', 'Vence', 'Cupón', 'Nominales', 'Precio', 'Monto', 'TIR', 'Dur.']],
    body: items.map(it => [it.et, it.nombre, it.calif || '–', fch(it.vto), it.cupon, N(it.v.nominales, 0), N(it.v.precio, 2), N(it.v.capital), pc(it.v.tir), num(it.v.dur)]),
    foot: [['Total', '', '', '', '', '', '', N(inv), pc(tir), num(dur)]],
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 15 }, 1: { cellWidth: 40 }, 2: { halign: 'center' }, 3: { cellWidth: 22 }, ...der([4, 5, 6, 7, 8, 9]) },
    didParseCell: d => { if (d.section != 'body' && [4, 5, 6, 7, 8, 9].includes(d.column.index)) d.cell.styles.halign = 'right'; if (d.section == 'head' && d.column.index == 2) d.cell.styles.halign = 'center'; }
  });
  y = doc.lastAutoTable.finalY + 3;
  f('normal', 6.8, GRIS2); doc.text('Precio en USD cada 100 nominales. Monto con comisión incluida. Calificación del emisor en escala nacional.', M, y + 1.5); y += 9;

  /* Gráfico: cobros por año (renta y amortización) */
  const anios = new Map(); for (const r of filas) { const a = ds(r.d).slice(0, 4), z = anios.get(a) || [0, 0]; z[0] += r.int; z[1] += r.am; anios.set(a, z); }
  const A = [...anios.entries()];
  if (A.length) {
    y = libre(y, 66); y = titulo('Cobros por año', y) + 3;
    const gh = 46, gx = M + 14, gw = ANCHO - 16, mx = Math.max(...A.map(([, z]) => z[0] + z[1])) || 1, paso = (() => { const r = mx / 4, p = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].map(m => m * p).find(m => m >= r); })(), top = Math.ceil(mx / paso) * paso;
    const Y = v => y + gh - v / top * gh;
    f('normal', 6.8, GRIS2); doc.setDrawColor(...LINEA); doc.setLineWidth(0.15);
    for (let v = 0; v <= top + 1e-9; v += paso) { doc.line(gx, Y(v), gx + gw, Y(v)); doc.text(N(v, 0), gx - 2, Y(v) + 1, { align: 'right' }); }
    const bw = Math.min(14, gw / A.length * 0.62), sp = gw / A.length;
    A.forEach(([a, [ri, am]], i) => {
      const x = gx + i * sp + (sp - bw) / 2;
      if (am > 0) { doc.setFillColor(...VERDE2); doc.rect(x, Y(ri + am), bw, Y(ri) - Y(ri + am), 'F'); }
      if (ri > 0) { doc.setFillColor(...VERDE); doc.rect(x, Y(ri), bw, Y(0) - Y(ri), 'F'); }
      f('medium', 6.6); doc.text(N(ri + am, 0), x + bw / 2, Y(ri + am) - 1.3, { align: 'center' });
      f('normal', 7, GRIS2); doc.text(a, x + bw / 2, y + gh + 4, { align: 'center' });
    });
    y += gh + 8;
    [['Renta', VERDE], ['Amortización', VERDE2]].forEach(([t, c], i) => { const x = gx + i * 32; doc.setFillColor(...c); doc.roundedRect(x, y - 2.6, 3.2, 3.2, 0.6, 0.6, 'F'); f('normal', 7.5); doc.text(t, x + 4.8, y); });
    y += 8;
  }

  /* Flujo de fondos por fecha */
  /* Aclaraciones */
  const notas = [
    `Valores estimados con precios de mercado del ${fecha} y las condiciones de emisión de cada instrumento. Los montos pueden variar según el precio efectivo de compra, la comisión y los gastos del agente.`,
    'La TIR supone que el instrumento se conserva hasta el vencimiento y que todos los pagos se cobran en tiempo y forma. La TIR de la cartera surge del flujo consolidado.',
    'Este resumen tiene fines informativos y no constituye una oferta ni una recomendación personalizada de compra o venta. Rendimientos pasados no garantizan rendimientos futuros.',
  ];
  f('normal', 7.2); const lin = notas.map(t => doc.splitTextToSize(t, ANCHO - 10)), alto = 9 + lin.reduce((a, l) => a + l.length * 3.4 + 1.2, 0);
  y = Math.max(y, AL - 22 - alto); y = libre(y, alto); doc.setFillColor(...GRIS); doc.roundedRect(M, y, ANCHO, alto, 2, 2, 'F'); f('bold', 8); doc.text('Aclaraciones', M + 5, y + 5.5); let yy = y + 10;
  f('normal', 7.2, GRIS2); for (const l of lin) { doc.text(l, M + 5, yy); yy += l.length * 3.4 + 1.2; }

  }
  /* Por pedido de Creva el PDF muestra solo el flujo de fondos y el total por instrumento; con meta.completo vuelven los indicadores, el gráfico y las aclaraciones, y el flujo pasa a la segunda hoja */
  if (meta.completo) { doc.addPage(); doc.__marco[doc.getCurrentPageInfo().pageNumber] = 1; marco(); y = 34; } else y += 4;
  y = titulo('Flujo de fondos (USD)', y) + 1;
  tabla({
    head: [['Fecha de pago', 'Ticker', 'Renta', 'Amortización', 'R + A']],
    body: filas.map(r => [fch(ds(r.d)), r.it.et, N(r.int), N(r.am), N(r.int + r.am)]),
    foot: [['Total', '', N(renta), N(amort), N(renta + amort)]],
    columnStyles: { 0: { cellWidth: 34 }, 1: { fontStyle: 'bold', cellWidth: 30 }, ...der([2, 3]), 4: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: d => { if (d.section != 'body' && d.column.index >= 2) d.cell.styles.halign = 'right'; }
  });
  y = doc.lastAutoTable.finalY + 9;

  /* Total por instrumento */
  y = libre(y, 16 + 7.4 * (items.length + 2)); y = titulo('Flujo de fondos total por instrumento (USD)', y) + 1;
  tabla({
    head: [['Ticker', 'Inversión', 'Renta', 'Amortización', 'R + A', 'Ganancia']],
    body: items.map(it => { const ri = it.v.fut.reduce((a, x) => a + x.int, 0), am = it.v.fut.reduce((a, x) => a + x.am, 0); return [it.et, N(it.v.capital), N(ri), N(am), N(ri + am), N(ri + am - it.v.capital)]; }),
    foot: [['Total', N(inv), N(renta), N(amort), N(renta + amort), N(renta + amort - inv)]],
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 30 }, ...der([1, 2, 3, 4, 5]) },
    didParseCell: d => { if (d.section != 'body' && d.column.index >= 1) d.cell.styles.halign = 'right'; }
  });
  y = doc.lastAutoTable.finalY + 9;

  /* Numeración de páginas */
  const n = doc.getNumberOfPages();
  if (alto == 297) for (let i = 1; i <= n; i++) { doc.setPage(i); f('normal', 7.5, GRIS2); doc.text(`Página ${i} de ${n}`, AN - M, AL - 9.5, { align: 'right' }); }
  doc.fin = doc.lastAutoTable?.finalY ?? 0;
  return doc;
}

/* Imagen PNG del resumen: una hoja continua del largo justo, dibujada con pdf.js a 2,5 px por punto */
export async function armarImagen(items, meta) {
  const borrador = armarPDF(items, meta, 3000), alto = Math.ceil(borrador.fin + 22);
  const doc = armarPDF(items, meta, alto);
  const pdfjs = await importa(() => import('pdfjs-dist'));
  pdfjs.GlobalWorkerOptions.workerSrc = (await importa(() => import('pdfjs-dist/build/pdf.worker.min.mjs?url'))).default;
  const pdf = await pdfjs.getDocument({ data: doc.output('arraybuffer') }).promise, pag = await pdf.getPage(1);
  const vp = pag.getViewport({ scale: 2.5 }), cv = document.createElement('canvas');
  cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
  const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
  await pag.render({ canvasContext: cx, viewport: vp }).promise;
  return await new Promise(r => cv.toBlob(r, 'image/png'));
}
