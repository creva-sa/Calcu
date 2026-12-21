/* Datos del Tablero que no se pueden consultar desde el navegador: noticias, índices y materias primas.
   Corre en GitHub Actions cada 10 minutos y deja el resultado en public/datos/tablero.json.
   Si una fuente falla, se conserva lo último publicado para esa fuente. */
import { writeFileSync, mkdirSync } from 'node:fs';

const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; CalcuCreva/1.0; +https://creva-sa.github.io/Calcu/)', Accept: '*/*' };
const PUB = 'https://creva-sa.github.io/Calcu/datos/tablero.json';
const trae = async (u, o = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(u, { headers: UA, signal: c.signal, ...o }); if (!r.ok) throw Error(r.status + ''); return r; } finally { clearTimeout(t); } };

/* ---------- Noticias (RSS de medios en español) ---------- */
const FEEDS = [
  ['Ámbito', 'local', 'https://www.ambito.com/rss/pages/economia.xml'],
  ['Ámbito', 'local', 'https://www.ambito.com/rss/pages/finanzas.xml'],
  ['El Cronista', 'local', 'https://www.cronista.com/files/rss/economia.xml'],
  ['El Cronista', 'local', 'https://www.cronista.com/files/rss/finanzas-mercados.xml'],
  ['Infobae', 'local', 'https://www.infobae.com/arc/outboundfeeds/rss/category/economia/'],
  ['La Nación', 'local', 'https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/economia/?outputType=xml'],
  ['iProfesional', 'local', 'https://www.iprofesional.com/rss/finanzas'],
  ['iProfesional', 'local', 'https://www.iprofesional.com/rss/economia'],
  ['Perfil', 'local', 'https://www.perfil.com/feed/economia'],
  ['Página 12', 'local', 'https://www.pagina12.com.ar/rss/secciones/economia/notas'],
  ['Expansión', 'global', 'https://e00-expansion.uecdn.es/rss/mercados.xml'],
  ['Expansión', 'global', 'https://e00-expansion.uecdn.es/rss/economia.xml'],
  ['El País', 'global', 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada'],
  ['BBC Mundo', 'global', 'https://feeds.bbci.co.uk/mundo/rss.xml'],
  ['Bloomberg Línea', 'global', 'https://www.bloomberglinea.com/arc/outboundfeeds/rss/?outputType=xml'],
  ['Investing.com', 'global', 'https://es.investing.com/rss/news.rss'],
  ['Investing.com', 'global', 'https://es.investing.com/rss/news_25.rss'],
  ['El Economista', 'global', 'https://www.eleconomista.es/rss/rss-mercados.php'],
];
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const limpia = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
  .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] == '#' ? String.fromCodePoint(e[1].toLowerCase() == 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m)
  .replace(/\s+/g, ' ').trim();
const tag = (x, t) => { const m = x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };
const CATS = [
  ['RIESGO PAÍS', /riesgo pa[ií]s/i], ['DÓLAR', /d[oó]lar|cambiari|\bmep\b|\bccl\b|blue|devalua|brecha/i], ['MERVAL', /merval|s&p merval/i],
  ['BONOS', /\bbonos?\b|lecap|boncap|licitaci[oó]n|deuda|\bglobales?\b|bonares?|\bon\b|obligaciones negociables/i],
  ['TASAS', /\btasas?\b|plazo fijo|\bfed\b|reserva federal|bcra|tesoro de ee|bono del tesoro|rendimiento/i], ['CRIPTO', /bitcoin|cripto|ethereum|blockchain/i],
  ['AGRO', /\bagro|soja|ma[ií]z|trigo|cosecha|siembra|campo\b|ganad|granos|retenciones/i], ['ENERGÍA', /petr[oó]leo|\bgas\b|energ|vaca muerta|ypf|\bwti\b|brent|opep/i],
  ['ARANCELES', /arancel|tarifa|aduana|importaci|exportaci/i], ['WALL STREET', /wall street|nasdaq|dow jones|s&p 500|nueva york/i],
  ['ACCIONES', /acciones|bolsa|burs[aá]til|cedear/i], ['EMPRESAS', /empresa|compa[nñ][ií]a|ganancias trimestrales|resultados de|adquisici|fusi[oó]n/i],
  ['INDUSTRIA', /industria|f[aá]brica|manufactur/i], ['CONGRESO', /congreso|senado|diputados|ley\b|proyecto de ley/i], ['GOBIERNO', /gobierno|ministerio|caputo|milei|casa rosada|decreto/i],
  ['POLÍTICA', /pol[ií]tic|elecci|partido/i], ['MERCADOS', /mercado/i], ['ECONOMÍA', /econom|inflaci|pbi|actividad|salario|consumo|empleo/i]];
const cat = t => (CATS.find(([, r]) => r.test(t)) || ['ECONOMÍA'])[0];
const ECON = /econom|mercad|d[oó]lar|bolsa|acci[oó]n|bono|tasa|inflaci|precio|empresa|banco|financ|petr[oó]leo|cripto|bitcoin|arancel|comercio|deuda|fmi|pbi|inversi|wall street|fed\b|euro\b|monetari|fiscal|impuesto|export|import|agro|soja/i;
async function noticias() {
  const todos = [], fuentes = [];
  await Promise.all(FEEDS.map(async ([src, ambito, url]) => {
    try {
      const x = await (await trae(url)).text();
      const items = x.split(/<item[\s>]/i).slice(1).map(it => {
        const title = limpia(tag(it, 'title')), link = limpia(tag(it, 'link') || (it.match(/<link[^>]*href="([^"]+)"/i) || [])[1]);
        const d = tag(it, 'pubDate') || tag(it, 'dc:date') || tag(it, 'published') || tag(it, 'updated');
        const summary = limpia(tag(it, 'description') || tag(it, 'content:encoded')).slice(0, 280);
        return { title, link, summary, source: src, scope: ambito, publishedAt: d ? new Date(limpia(d)).toISOString() : null };
      }).filter(n => n.title && n.link && n.publishedAt && !isNaN(Date.parse(n.publishedAt)));
      const ok = (src == 'BBC Mundo' ? items.filter(n => ECON.test(n.title + ' ' + n.summary)) : items).slice(0, 25);
      ok.forEach(n => { n.category = cat(n.title + ' ' + n.summary); n.id = Buffer.from(n.link).toString('base64').slice(-16); });
      todos.push(...ok); fuentes.push([src, ok.length]);
    } catch (e) { fuentes.push([src, 'error ' + e.message]); }
  }));
  const vistos = new Set(), lista = todos.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter(n => { const k = n.title.toLowerCase().slice(0, 60); if (vistos.has(k)) return false; vistos.add(k); return true; })
    .filter(n => Date.parse(n.publishedAt) <= Date.now() + 6e5).slice(0, 120);
  return { lista, fuentes };
}

/* ---------- Índices y materias primas (Yahoo Finance) ---------- */
const INDICES = [['^IXIC', 'Nasdaq Composite', 'IXIC', 'US'], ['^GSPC', 'S&P 500', 'SPX', 'US'], ['^DJI', 'Dow Jones', 'DJI', 'US'], ['^N225', 'Nikkei 225', 'N225', 'JP'],
  ['^MERV', 'S&P Merval', 'MERV', 'AR'], ['NQ=F', 'Futuros Nasdaq 100', 'NQ', 'US'], ['ES=F', 'Futuros S&P 500', 'ES', 'US'], ['^BVSP', 'Bovespa', 'BVSP', 'BR'],
  ['^STOXX50E', 'Euro Stoxx 50', 'SX5E', 'EU'], ['^TNX', 'Tasa del Tesoro EE.UU. 10 años', 'TNX', 'US']];
/* factor: soja, maíz y trigo cotizan en centavos por bushel; se pasan a US$ por tonelada */
const MATERIAS = [['CL=F', 'Petróleo WTI', 'US$/barril', 1], ['BZ=F', 'Petróleo Brent', 'US$/barril', 1], ['GC=F', 'Oro', 'US$/onza', 1], ['SI=F', 'Plata', 'US$/onza', 1],
  ['ZS=F', 'Soja', 'US$/tonelada', 0.367437], ['ZC=F', 'Maíz', 'US$/tonelada', 0.393679], ['ZW=F', 'Trigo', 'US$/tonelada', 0.367437], ['NG=F', 'Gas natural', 'US$/MMBtu', 1]];
async function yahoo(sym) {
  const r = await (await trae(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=5d&interval=1d&includePrePost=false`)).json();
  const m = r.chart.result[0].meta, closes = (r.chart.result[0].indicators.quote[0].close || []).filter(x => x != null);
  const price = m.regularMarketPrice, prev = m.chartPreviousClose != null && closes.length < 2 ? m.chartPreviousClose : closes.length > 1 ? closes[closes.length - 2] : m.previousClose;
  const tp = m.currentTradingPeriod?.regular;
  return { price, prevClose: prev, changePercent: prev ? (price / prev - 1) * 100 : null, marketTime: m.regularMarketTime * 1000, tz: m.exchangeTimezoneName, abre: tp ? tp.start * 1000 : null, cierra: tp ? tp.end * 1000 : null };
}
async function cotiza(lista, f) {
  const out = [], err = [];
  for (const x of lista) { try { out.push(f(x, await yahoo(x[0]))); } catch (e) { err.push(x[0] + ': ' + e.message); } await new Promise(r => setTimeout(r, 250)); }
  return { out, err };
}

/* ---------- Riesgo país y dólar MEP de Rava Bursátil (página pública de cada especie) ---------- */
const num = s => parseFloat(String(s).replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
async function rava(especie) {
  const h = await (await trae('https://www.rava.com/perfil/' + encodeURIComponent(especie))).text();
  const pre = h.match(/class="p2-price">([^<]+)</), va = h.match(/class="p2-var[^"]*">[\s\S]*?<span>([^<]+)<\/span>/), ti = h.match(/class="p2-time">[\s\S]*?<span>([^<]+)</), an = h.match(/<dt>Anterior<\/dt><dd>([^<]+)</);
  if (!pre) throw Error('sin precio en la página');
  const value = num(pre[1]), prevClose = an ? num(an[1]) : NaN;
  return { value, changePercent: va ? num(va[1]) : (prevClose ? (value / prevClose - 1) * 100 : null), prevClose: isFinite(prevClose) ? prevClose : null, hora: ti ? ti[1].trim() : null, source: 'Rava' };
}
/* Respaldo del riesgo país: Ámbito */
async function ambito() {
  const j = await (await trae('https://mercados.ambito.com//riesgopais/variacion')).json();
  return { value: num(j.ultimo), changePercent: num(j.variacion), hora: j.fecha, source: 'Ámbito' };
}
const prev = await trae(PUB).then(r => r.json()).catch(() => ({}));
const rp = await rava('RIESGO PAIS').catch(e => ambito().then(x => ({ ...x, aviso: 'Rava: ' + e.message })).catch(f => ({ error: 'Rava: ' + e.message + ' / Ámbito: ' + f.message })));
const mep = await rava('DOLAR MEP').catch(e => ({ error: e.message }));
const [nt, ix, mp] = await Promise.all([noticias().catch(e => ({ lista: [], fuentes: [['todas', e.message]] })),
  cotiza(INDICES, ([s, n, d, p], q) => ({ symbol: s, name: n, displaySymbol: d, country: p, source: 'Yahoo Finance', ...q })),
  cotiza(MATERIAS, ([s, n, u, f], q) => ({ symbol: s, name: n, unit: u, source: 'Yahoo Finance', ...q, price: q.price * f, prevClose: q.prevClose * f }))]);
/* El S&P Merval de Yahoo suele venir desactualizado: se toma de Rava */
try { const m = await rava('MERVAL'), i = ix.out.findIndex(x => x.symbol == '^MERV'); const hoy = Date.now();
  const q = { symbol: '^MERV', name: 'S&P Merval', displaySymbol: 'MERV', country: 'AR', source: 'Rava', price: m.value, prevClose: m.prevClose, changePercent: m.changePercent, marketTime: hoy, tz: 'America/Argentina/Buenos_Aires', abre: i >= 0 ? ix.out[i].abre : null, cierra: i >= 0 ? ix.out[i].cierra : null };
  if (i >= 0) ix.out[i] = q; else ix.out.splice(4, 0, q); console.log('Merval (Rava)', JSON.stringify(m)); } catch (e) { ix.err.push('Merval Rava: ' + e.message); }
const ahora = new Date().toISOString();
const sale = {
  generatedAt: ahora,
  noticias: nt.lista.length ? { at: ahora, lista: nt.lista } : prev.noticias || { at: null, lista: [] },
  indices: ix.out.length ? { at: ahora, lista: ix.out } : prev.indices || { at: null, lista: [] },
  materias: mp.out.length ? { at: ahora, lista: mp.out } : prev.materias || { at: null, lista: [] },
  riesgo: rp.value ? { at: ahora, ...rp } : prev.riesgo || null,
  mep: mep.value ? { at: ahora, ...mep } : prev.mep || null,
  estado: { riesgo: rp.error || rp.aviso || 'ok', mep: mep.error || 'ok', noticias: nt.fuentes, indices: ix.err, materias: mp.err },
};
mkdirSync('public/datos', { recursive: true });
writeFileSync('public/datos/tablero.json', JSON.stringify(sale));
console.log('Noticias', nt.lista.length, JSON.stringify(nt.fuentes));
console.log('Índices', ix.out.length, ix.err.join(' | '));
console.log('Riesgo país', JSON.stringify(rp));
console.log('Dólar MEP', JSON.stringify(mep));
console.log('Materias primas', mp.out.length, mp.err.join(' | '));
