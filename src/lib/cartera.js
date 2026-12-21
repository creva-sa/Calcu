/* Análisis de cartera: clasificación por sector y clase, lectura del Excel de tenencias y agregación */
import { S, D } from './store.js';
import { fch, hoy } from './util.js';

export const SECT_TXT=`Tecnología|Semiconductores=NVDA AMD INTC TSM AVGO QCOM MU ASML ARM TXN AMAT LRCX ADI MRVL SMCI KLAC NXPI SMH|Software=MSFT ORCL CRM ADBE NOW SAP PLTR SNOW SHOP INTU PANW CRWD ZM DDOG NET WDAY TEAM|Hardware y dispositivos=AAPL DELL HPQ HPE IBM CSCO|Internet y publicidad digital=GOOGL GOOG META BIDU SNAP PINS TWLO
Entretenimiento|Streaming=NFLX ROKU|Medios y parques=DIS WBD PARA CMCSA FOXA|Videojuegos=EA TTWO RBLX NTDOY U|Música=SPOT|Electrónica de consumo=SONY
Comunicaciones|Telecomunicaciones=T VZ TMUS VOD TEO TECO2 TEF AMX
Consumo discrecional|Comercio electrónico=AMZN MELI BABA JD PDD SE ETSY EBAY|Automotriz=TSLA F GM TM STLA RACE HMC NIO RIVN|Indumentaria y calzado=NKE LULU|Restaurantes=MCD SBUX ARCO|Viajes y movilidad=ABNB BKNG UBER DESP EXPE|Minoristas=HD LOW TGT|Electrónica=MIRG
Consumo masivo|Alimentos y bebidas=KO PEP MDLZ KHC GIS BRFS ABEV MOLI MORI|Supermercados=WMT COST|Cuidado personal=PG CL UL KMB EL|Tabaco=PM MO BTI
Salud|Farmacéuticas=PFE JNJ MRK ABBV LLY NVO AZN BMY GSK SNY RICH|Biotecnología=AMGN GILD MRNA BIIB REGN VRTX BNTX|Equipos médicos=MDT ABT ISRG SYK|Seguros y servicios de salud=UNH CVS
Financiero|Bancos=JPM BAC C WFC GS MS HSBC SAN ITUB BBD BCS DB GGAL BMA SUPV BBAR BPAT VALO BHIP|Pagos y fintech=V MA PYPL AXP NU SQ XYZ HOOD|Conglomerados y seguros=BRKB|Mercado de capitales=BYMA SCHW BLK
Energía|Petróleo y gas=XOM CVX SHEL BP PBR OXY SLB COP EQNR TTE YPFD YPF VIST XLE|Integradas=PAMP|Generación eléctrica=CEPU CECO2|Transporte de gas=TGSU2 TGNO4|Uranio y nuclear=CCJ
Servicios públicos|Electricidad=EDN TRAN DUK SO NEE|Gas=DGCU2 GBAN METR
Materiales|Minería=VALE RIO BHP FCX NEM B GOLD SCCO PAAS HMY|Siderurgia=TXAR X NUE|Aluminio=ALUA AA|Cemento y construcción=LOMA CX|Químicos=DOW LIN
Industria|Aeroespacial y defensa=BA LMT RTX GE|Maquinaria=CAT|Logística y transporte=UPS FDX|Aeropuertos y autopistas=CAAP AUSO
Inmobiliario|Real estate=IRSA IRCP
Agro|Producción agropecuaria=CRES AGRO|Agroindustria=LEDE SAMI BG ADM|Maquinaria agrícola=DE AGCO|Insumos=MOS NTR CTVA FMC
Criptomonedas|Bitcoin=IBIT BITO FBTC BTC|Ethereum=ETHA ETHE ETH|Empresas cripto=COIN MSTR MARA RIOT HUT BITF|Stablecoins=USDT USDC DAI
Índices y ETF|S&P 500=SPY VOO IVV|Nasdaq 100=QQQ|Otros índices=DIA IWM EEM EWZ ACWI|Sectoriales=XLF XLK ARKK|Metales preciosos=GLD SLV IAU`;
export const SECT={};for(const l of SECT_TXT.split('\n')){const[s,...g]=l.split('|');for(const x of g){const[sub,t]=x.split('=');for(const k of t.split(' '))SECT[k]=[s,sub]}}
export const ARG='GGAL BMA SUPV BBAR BPAT VALO BHIP BYMA YPFD PAMP CEPU CECO2 TGSU2 TGNO4 EDN TRAN DGCU2 GBAN METR TXAR ALUA LOMA IRSA CRES LEDE SAMI MIRG MOLI MORI RICH TECO2 AUSO'.split(' ');
/* Emisores de ON por prefijo del ticker */
export const ONP={YM:'YPF|Energía|Petróleo y gas',YMC:'YPF|Energía|Petróleo y gas',YFC:'YPF|Energía|Petróleo y gas',YCA:'YPF|Energía|Petróleo y gas',TLC:'Telecom|Comunicaciones|Telecomunicaciones',MGC:'Pampa Energía|Energía|Integradas',PN:'Pan American Energy|Energía|Petróleo y gas',VSC:'Vista Energy|Energía|Petróleo y gas',PLC:'Pluspetrol|Energía|Petróleo y gas',TTC:'Tecpetrol|Energía|Petróleo y gas',CP:'CGC|Energía|Petróleo y gas',TSC:'TGS|Energía|Transporte de gas',OLC:'Oldelval|Energía|Transporte de petróleo',GN:'Genneia|Energía|Renovables',LOC:'Loma Negra|Materiales|Cemento y construcción',IRC:'IRSA|Inmobiliario|Real estate',CS:'Cresud|Agro|Producción agropecuaria',BAC:'Banco Macro|Financiero|Bancos',BYC:'Banco Galicia|Financiero|Bancos',VBC:'Banco de Valores|Financiero|Bancos',HBC:'Banco Hipotecario|Financiero|Bancos',BF:'BBVA|Financiero|Bancos',HJC:'John Deere|Agro|Maquinaria agrícola',LDC:'Ledesma|Agro|Agroindustria',FO4:'FyO|Agro|Agroindustria',RC:'Arcor|Consumo masivo|Alimentos y bebidas',ARC:'AA2000|Industria|Aeropuertos y autopistas',AER:'AA2000|Industria|Aeropuertos y autopistas',LMS:'Aluar|Materiales|Aluminio',DNC:'Edenor|Servicios públicos|Electricidad',T6:'Tarjeta Naranja|Financiero|Pagos y fintech'};
export const RV=['Acciones argentinas','CEDEAR','Obligaciones negociables'];
export const ORD_C=['Liquidez','Renta fija en pesos','Bonos soberanos en dólares','Bonos subsoberanos','Obligaciones negociables','Acciones argentinas','CEDEAR','Criptomonedas','FCI'];
export const ORD_S=['Tecnología','Entretenimiento','Comunicaciones','Consumo discrecional','Consumo masivo','Salud','Financiero','Energía','Servicios públicos','Materiales','Industria','Inmobiliario','Agro','Criptomonedas','Índices y ETF','Renta fija soberana','Renta fija subsoberana','Renta fija en pesos','Fondos comunes','Dólar','Pesos'];
export const SINC='Sin clasificar';
export const nrm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
/* Clasificación automática de una tenencia: {clase, sector, sub, emisor} */
/* Sector a partir de la descripción del activo, para tickers que no están en las listas internas */
const KW=[[/agro|agri|ganad|semilla|fertiliz|cereal|granos|tambo|campo/,'Agro','Agronegocios'],
[/banco|bank|bancorp|banc|financ|credit|prestamo|seguro|insurance|asset manag|invest|capital markets|payment|pagos|visa|mastercard|paypal|fintech/,'Financiero',d=>/seguro|insurance/.test(d)?'Seguros':/payment|pagos|visa|mastercard|paypal|fintech/.test(d)?'Pagos y fintech':/banco|bank|banc/.test(d)?'Bancos':'Servicios financieros'],
[/petrol|oil|\bgas\b|gas natural|energ|ypf|pampa|vista|tgs|tgn|electric|edenor|edesur|power|hidro|central|solar|renovab|renewab|nuclear|uranium|uranio/,'Energía',d=>/solar|renovab|renewab/.test(d)?'Renovables':/electric|edenor|edesur|power|hidro|central|nuclear|uranium|uranio/.test(d)?'Electricidad':'Petróleo y gas'],
[/mining|minera|mineria|gold|\boro\b|silver|\bplata\b|lithium|litio|copper|cobre|steel|acero|alumin|ternium|cement|cemento|quimic|chemical|paper|papel|materials/,'Materiales',d=>/gold|\boro\b|silver|\bplata\b|lithium|litio|copper|cobre|mining|minera|mineria/.test(d)?'Minería':/steel|acero|alumin|ternium/.test(d)?'Siderurgia y aluminio':/cement|cemento/.test(d)?'Construcción':'Químicos y otros materiales'],
[/pharma|farma|health|salud|medic|biotec|\bbio|labs?\b|laborator|therap|genetic|hospital|clinic/,'Salud',d=>/pharma|farma|laborator|labs?\b/.test(d)?'Laboratorios':/biotec|\bbio|genetic|therap/.test(d)?'Biotecnología':'Servicios de salud'],
[/semicond|chip|software|tech|tecnolog|micro|digital|cloud|data|computer|electron|internet|online|cyber|systems|sistemas/,'Tecnología',d=>/semicond|chip/.test(d)?'Semiconductores':/software|cloud|data|cyber|sistemas|systems/.test(d)?'Software':/internet|online|digital/.test(d)?'Internet y publicidad digital':'Hardware y dispositivos'],
[/telecom|comunicac|telefon|wireless|cablevision|media|television|broadcast/,'Comunicaciones',d=>/media|television|broadcast/.test(d)?'Medios':'Telecomunicaciones'],
[/real estate|inmobil|reit|propert|irsa|desarroll/,'Inmobiliario','Inmobiliario'],
[/food|aliment|bebida|beverage|drink|coca|pepsi|tabac|tobacco|molino|ledesma|azucar|supermerc|grocery|consumer staples|household|higiene/,'Consumo masivo',d=>/tabac|tobacco/.test(d)?'Tabaco':/supermerc|grocery/.test(d)?'Supermercados':/household|higiene/.test(d)?'Cuidado personal y hogar':'Alimentos y bebidas'],
[/retail|store|tienda|auto|motor|vehic|hotel|restaurant|travel|viaje|airline|aerolin|apparel|ropa|calzado|fashion|luxury|entertain|game|juego|leisure|ecommerce|comercio/,'Consumo discrecional',d=>/auto|motor|vehic/.test(d)?'Automotriz':/hotel|restaurant|travel|viaje|airline|aerolin|leisure/.test(d)?'Turismo y viajes':/entertain|game|juego/.test(d)?'Entretenimiento':'Comercio minorista'],
[/industr|aerospace|aeroespac|defense|defensa|machin|maquinar|construc|engineer|ingenier|transport|logist|rail|ferro|shipping|naviera|metalurg/,'Industria',d=>/aerospace|aeroespac|defense|defensa/.test(d)?'Aeroespacial y defensa':/transport|logist|rail|ferro|shipping|naviera/.test(d)?'Transporte y logística':/construc|engineer|ingenier/.test(d)?'Construcción e ingeniería':'Bienes industriales'],
[/\betf\b|index|indice|s&p|nasdaq|msci|ishares|spdr|vanguard/,'Índices y ETF','ETF de índices']];
const kwSect=d=>{for(const[r,s,u]of KW)if(r.test(d))return[s,typeof u=='function'?u(d):u];return null};
/* Nombre del emisor tomado de la descripción (lo que está antes de "ON", "Clase", "Serie", el vencimiento o la moneda) */
const emisor=desc=>{const s=String(desc||'').replace(/\s+s\.?\s?a\.?(?=\s|$)/i,'').replace(/\s+s\.?r\.?l\.?(?=\s|$)/i,'').split(/\s+(?:o\.?n\.?|oblig\w*|cl(?:ase|\.)|serie|vto\.?|usd|u\$s|\$|v\.?n\.?)\b|\s+\d/i)[0].trim();return s.length>1?s.toLowerCase().replace(/(^|\s)\S/g,x=>x.toUpperCase()):''};
export function clasAuto(t0,tipo,desc,mon){const t=String(t0).toUpperCase().replace(/\s+/g,''),tf=nrm(tipo),dd=nrm(desc),R=(clase,sector,sub,emisor)=>({clase,sector,sub,emisor});
 if(/moneda|efectivo|disponible/.test(tf)||/^(ARS|USD|PESOS?|US\$|U\$S|MEP|CCL|USDC?CABLE|DOLAR(ES)?|EXT)$/.test(t)){const ars=/^(ARS|PESOS?)$/.test(t)||/peso/.test(dd)&&!/dolar/.test(dd);return ars?R('Liquidez','Pesos','Pesos'):R('Liquidez','Dólar',/cable|ccl|exterior|ext/.test(dd+' '+nrm(t))?'Dólar cable':'Dólar MEP')}
 if(/fci|fondo/.test(tf)||/^fondo|f\.?c\.?i/.test(dd))return R('FCI','Fondos comunes',/money|ahorro|liquid|cash|pesos plus/.test(dd)?'Money market':/dolar|usd|u\$s/.test(dd)?'Renta fija en dólares':/variable|accion|equity|merval/.test(dd)?'Renta variable':/renta fija|t\+1|bonos|ahorro plus/.test(dd)?'Renta fija en pesos':'Otros fondos');
 const lp=[[/^S\d\d[A-Z]\d$/,'LECAP'],[/^T\d\d[A-Z]\d$/,'BONCAP'],[/^(TZX|TX\d|DICP|PARP|CUAP|X\d\d[A-Z]\d)/,'Bonos CER'],[/^(TZV|D\d\d[A-Z]\d)/,'Dólar linked'],[/^(M\d\d[A-Z]\d|TM[A-Z]\d\d)/,'TAMAR']].find(x=>x[0].test(t));
 if(lp)return R('Renta fija en pesos','Renta fija en pesos',lp[1]);
 if(/^(AL|GD|AE|AN|AO)\d\d[CD]?$/.test(t)||/^BP(O?[A-D]|[A-D])\d[CD]?$/.test(t)||/^BPY\d/.test(t))return R('Bonos soberanos en dólares','Renta fija soberana',/^BP/.test(t)?'BOPREAL':/^GD/.test(t)?'Ley Nueva York':'Ley argentina');
 if(/^(PBA\d|PB[AM]\d|BA37|BB37|BC37|BA7D|BB7D|BC7D|CO\d\d|CO[23]D7|COD7|COY\d|PMA\d|PMM\d|PM29|NDT|NDG|SFD|SJO|BDC\d|ERF|EF25|ERM|EM33|PUA|SA24|S24D)/.test(t))return R('Bonos subsoberanos','Renta fija subsoberana','Provincias y municipios');
 const eq=SECT[t]||(/[DC]$/.test(t)&&t.length>2?SECT[t.slice(0,-1)]:null);
 if(eq&&!/obligac/.test(tf)){const clase=/cripto/.test(tf)||eq[0]=='Criptomonedas'&&/^(BTC|ETH|USDT|USDC|DAI)$/.test(t)?'Criptomonedas':/cedear/.test(tf)?'CEDEAR':/accion/.test(tf)||ARG.includes(t)?'Acciones argentinas':'CEDEAR';return R(clase,eq[0],eq[1])}
 if(/obligac|\bon\b|corporativ/.test(tf)||/^[A-Z0-9]{4}[ODC]$/.test(t)){const k=[3,2].map(n=>t.slice(0,n)).find(p=>ONP[p]);if(k){const[e,s,sub]=ONP[k].split('|');return R('Obligaciones negociables',s,sub,e)}if(/obligac|\bon\b|corporativ/.test(tf)){const e=emisor(desc),k=kwSect(dd);return R('Obligaciones negociables',k?k[0]:'Renta fija corporativa',e||(k?k[1]:'Emisor '+t.slice(0,-1)),e)}}
 if(/cripto/.test(tf))return R('Criptomonedas','Criptomonedas',/btc|bitcoin/.test(dd+nrm(t))?'Bitcoin':/eth/.test(dd+nrm(t))?'Ethereum':'Otras criptomonedas');
 if(/titulo|bono|publico|letra/.test(tf)){const l=/letra|lecap/.test(tf);return R(l?'Renta fija en pesos':'Bonos soberanos en dólares',l?'Renta fija en pesos':'Renta fija soberana',emisor(desc)||String(tipo||'').trim()||(l?'Letras':'Bonos'))}
 const tc={cedear:'CEDEAR',accion:'Acciones argentinas'};const c=Object.keys(tc).find(k=>tf.includes(k));
 /* Ticker que no está en las listas internas: se busca en los paneles de mercado (acciones y CEDEAR) que se actualizan solos */
 const g=(D.q[t]||D.q[t.replace(/[DC]$/,'')])?.g,k=kwSect(dd),nom=emisor(desc)||t;
 if(!c&&g=='ons')return R('Obligaciones negociables',k?k[0]:'Renta fija corporativa',nom,nom);
 const cl=c?tc[c]:g=='ced'?'CEDEAR':g=='acc'?'Acciones argentinas':null;
 /* Ningún activo queda sin clasificar: si la descripción no indica el sector, se agrupa por tipo de activo y empresa */
 if(cl)return R(cl,k?k[0]:cl=='CEDEAR'?'Empresas del exterior':'Empresas argentinas',k?k[1]:nom);
 if(/^[A-Z]{1,5}$/.test(t)&&k)return R('CEDEAR',k[0],k[1]);
 return R('Otros activos',k?k[0]:'Otros activos',k?k[1]:(nom!=t?nom:String(tipo||'').trim()||t))}
export const clasif=p=>{const a=clasAuto(p.t,p.tipo,p.desc,p.mon),o=S.clas?.[p.t]||{};return{...a,...o,man:!!(o.sector||o.sub||o.clase)}};
/* Grupo y subgrupo según la vista elegida */
export const grupoDe=(c,m)=>m=='c'?[c.clase,RV.includes(c.clase)?c.sector:c.sub]:[c.sector,c.sub];

/* --- Lectura del Excel --- */
let XL=null;
export const cargaXL=()=>XL??=new Promise((ok,ko)=>{const U=['https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'];const p=i=>{if(i>=U.length){XL=null;ko(Error('No se pudo cargar el lector de Excel. Revisá la conexión a internet y probá de nuevo.'));return}const s=document.createElement('script');s.src=U[i];s.onload=()=>window.XLSX?ok(window.XLSX):p(i+1);s.onerror=()=>{s.remove();p(i+1)};document.head.append(s)};p(0)});
export const aNum=x=>{if(typeof x=='number')return x;let t=String(x??'').replace(/[^\d.,\-]/g,'');if(!/\d/.test(t))return NaN;const c=t.lastIndexOf(','),d=t.lastIndexOf('.');if(c>-1&&d>-1)t=c>d?t.replace(/\./g,'').replace(',','.'):t.replace(/,/g,'');else if(c>-1)t=t.split(',').length>2?t.replace(/,/g,''):t.replace(',','.');else if(t.split('.').length>2)t=t.replace(/\./g,'');return parseFloat(t)};
const COLS=[['ptot',/^total en moneda de emision|^monto en moneda de emision/],['pmon',/^precio en moneda/],['t',/^(ticker|especie|simbolo|instrumento|codigo de especie|codigo|activo)$/],['desc',/^(descripcion|nombre|denominacion|detalle)/],['tipo',/^(tipo de activo|tipo|clase|tipo de instrumento)$/],['disp',/^unidades disponibles/],['tot',/^(total unidades|cantidad|cantidad nominal|nominales|valor nominal|v\.?n\.?|unidades|tenencia|saldo nominal)$/],['mon',/^moneda/],['pp',/^precio en pesos/],['usd',/^(total|monto|valuacion|valorizado|importe|saldo).*(usd|u\$s|dolar)|^(usd|u\$s|dolares)$/],['ars',/^(total en pesos|total ars|total \$|monto|monto (en )?(ars|pesos|\$)|valuacion|valuacion (en )?(ars|pesos)|valorizado|importe|importe (en )?(ars|pesos)|saldo valorizado)$/]];
function cabecera(c){const m={};c.forEach((x,i)=>{if(!x)return;const k=COLS.find(([k,r])=>!(k in m)&&r.test(x));if(k)m[k[0]]=i});return'ticker' in m||('t' in m&&('ars' in m||'usd' in m||'tot' in m||'ptot' in m))?m:null}
const META=[['cuenta',/^(comitente|n.? ?de comitente|numero de comitente|nro\.? de comitente|cuenta|cuenta comitente|n.? ?de cuenta|numero de cuenta|nro\.? de cuenta)\s*:?/],['nombre',/^(nombre y apellido|nombre|titular|razon social|cliente|denominacion)\s*:?/],['fecha',/^fecha de valuacion\s*:?/]];
export function interpreta(filas,archivo){const meta={},pos=new Map();let H=null,sec='',total=NaN,leidas=0,cero=0;
 for(const row of filas){const c=row.map(nrm);
  if(!H)c.forEach((x,i)=>{const m=META.find(([k,r])=>!meta[k]&&r.test(x));if(!m)return;const resto=String(row[i]).split(':').slice(1).join(':').trim();let v=resto;if(!v)for(let j=i+1;j<row.length&&!v;j++)v=row[j]instanceof Date?row[j].toLocaleDateString('es-AR'):String(row[j]??'').trim();if(v)meta[m[0]]=v});
  const pri=c.find(Boolean)||'';
  if(/^tipo de activo\s*:/.test(pri)){sec=String(row.find(x=>nrm(x))).split(':').slice(1).join(':').trim();continue}
  const hm=cabecera(c);if(hm){H=hm;continue}if(!H)continue;
  if(c.some(x=>x=='total'||x=='total general'||x=='total cartera')){const n=row.map(aNum).filter(isFinite);if(n.length)total=n.at(-1);continue}
  if(c.some(x=>/^subtotal/.test(x)))continue;
  const t=String(row[H.t]??'').trim();if(!t||/^total/i.test(t))continue;
  const v=k=>k in H?aNum(row[H[k]]):NaN,mon=String(row[H.mon]??'').trim(),usdMon=/usd|u\$s|dolar|mep|cable|ext/.test(nrm(mon));
  let unid=v('tot');if(!isFinite(unid))unid=v('disp');if(!isFinite(unid))unid=0;
  let ars=v('ars'),usd=v('usd');const ptot=v('ptot'),pp=v('pp');
  if(!isFinite(ars)&&isFinite(pp))ars=pp*unid;
  if(!isFinite(usd)&&usdMon&&isFinite(ptot))usd=ptot;
  if(!isFinite(ars)&&!usdMon&&isFinite(ptot))ars=ptot;
  leidas++;
  const p={t,desc:String(row[H.desc]??'').trim(),tipo:String(row[H.tipo]??sec??'').trim()||sec,mon,unid,ars:isFinite(ars)?ars:null,usd:isFinite(usd)&&usd?usd:null};
  if(!(p.ars>0||p.usd>0||p.unid>0)){cero++;continue}
  const q=pos.get(t);if(q){q.unid+=p.unid;q.ars=(q.ars??0)+(p.ars??0)||null;q.usd=q.usd!=null||p.usd!=null?(q.usd??0)+(p.usd??0):null}else pos.set(t,p)}
 return{archivo,nombre:meta.nombre||'',cuenta:meta.cuenta||'',fecha:meta.fecha||'',total,pos:[...pos.values()],leidas,cero}}

/* Lee el archivo y devuelve la cartera. El archivo no sale del navegador. */
export async function leeArchivo(f) {
  if (f.size > 15e6) throw Error('El archivo pesa más de 15 MB.');
  const X = await cargaXL(), wb = X.read(await f.arrayBuffer(), { type: 'array', cellDates: true }); let r = null;
  for (const n of wb.SheetNames) { const x = interpreta(X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }), f.name); if (!r || x.pos.length > r.pos.length) r = x; }
  if (!r || !r.leidas) throw Error('No encontré una tabla de tenencias. Tiene que haber una fila de títulos con “Ticker” (o Especie) y columnas de cantidad o de montos.');
  if (!r.pos.length) throw Error(`Leí ${r.leidas} tenencias pero ninguna tiene saldo ni cantidad.`);
  return { ...r, id: Date.now() };
}
const EJ=[['ARS','Pesos','Moneda','ARS',1850000],['USD','Dólar MEP','Moneda','USD',3200,'usd'],['NVDA','CEDEAR NVIDIA','Cedear','ARS',4200000],['AAPL','CEDEAR Apple','Cedear','ARS',2600000],['MSFT','CEDEAR Microsoft','Cedear','ARS',2100000],['GOOGL','CEDEAR Alphabet','Cedear','ARS',1500000],['NFLX','CEDEAR Netflix','Cedear','ARS',2400000],['DIS','CEDEAR Disney','Cedear','ARS',1300000],['SPOT','CEDEAR Spotify','Cedear','ARS',900000],['IBIT','CEDEAR iShares Bitcoin','Cedear','ARS',1100000],['MELI','CEDEAR Mercado Libre','Cedear','ARS',1700000],['KO','CEDEAR Coca-Cola','Cedear','ARS',800000],['GGAL','Grupo Galicia','Acciones','ARS',1250000],['YPFD','YPF','Acciones','ARS',1400000],['PAMP','Pampa Energía','Acciones','ARS',950000],['AL30','Bonar 2030','Títulos Públicos','ARS',2300000],['GD35','Global 2035','Títulos Públicos','ARS',1900000],['S31G7','LECAP agosto 2027','Títulos Públicos','ARS',1600000],['YM34O','ON YPF 2034','Obligaciones Negociables','ARS',1500000],['TLCMO','ON Telecom 2031','Obligaciones Negociables','ARS',1000000],['VSCRO','ON Vista 2031','Obligaciones Negociables','ARS',800000]];
export const ejemplo=()=>{const tc=1650;return {id:Date.now(),ejemplo:1,archivo:'ejemplo',nombre:'Cliente de ejemplo',cuenta:'000000',fecha:fch(hoy()),total:NaN,leidas:EJ.length,cero:0,pos:EJ.map(([t,desc,tipo,mon,v,u])=>({t,desc,tipo,mon,unid:u?v:(q=>q?Math.round(v/(/^(AL|GD|S\d|YM|TLC|VSC)/.test(t)?q/100:q)):Math.round(v/1000))(D.q[t]?.c),ars:u?v*tc:v,usd:u?v:null}))}};

/* --- Cálculo --- */
export const tcK=()=>S.ktc??D.dol.bolsa??1650;
/* Agrupa tenencias en grupos y subgrupos; los pesos se calculan sobre T */
function agrupa(P,T,m,col){
 const GM=new Map();for(const p of P){const g=GM.get(p.g)||GM.set(p.g,{n:p.g,ars:0,usd:0,S:new Map()}).get(p.g);g.ars+=p.ars;g.usd+=p.usd;const s=g.S.get(p.s)||g.S.set(p.s,{n:p.s,ars:0,usd:0,t:[],p:[]}).get(p.s);s.ars+=p.ars;s.usd+=p.usd;s.t.push(p.t);s.p.push(p)}
 const ord=m=='c'?ORD_C:ORD_S,ix=n=>n==SINC?999:ord.includes(n)?ord.indexOf(n):500;const pres=col||[...GM.keys()].sort((a,b)=>ix(a)-ix(b)||a.localeCompare(b));
 return [[...GM.values()].map(g=>{g.w=T?g.ars/T:0;g.col=g.n==SINC?'x':pres.indexOf(g.n)%12;g.subs=[...g.S.values()].map(s=>({...s,w:T?s.ars/T:0,wg:g.ars?s.ars/g.ars:0})).sort((a,b)=>b.ars-a.ars);g.subs.forEach((s,i)=>s.col=s.n==SINC||g.col=='x'?'x':(g.col+i)%12);return g}).sort((a,b)=>b.ars-a.ars),pres]}
export function analiza(CART){const m=S.kmodo||'s',tc=tcK(),P=CART.pos.map(p=>{const c=clasif(p),ars=p.ars??(p.usd!=null?p.usd*tc:0),usd=p.usd??ars/tc;const[g,s]=grupoDe(c,m);return{...p,c,g,s,ars,usd}});
 const T=P.reduce((a,p)=>a+p.ars,0),TU=P.reduce((a,p)=>a+p.usd,0);for(const p of P)p.w=T?p.ars/T:0;
 const [G,pres]=agrupa(P,T,m);
 /* Para los gráficos: solo activos (montos positivos), con pesos sobre el total de activos. Los pasivos (caución tomadora, deudas) quedan en las tablas. */
 const PA=P.filter(p=>p.ars>0),TA=PA.reduce((a,p)=>a+p.ars,0),PAS=P.filter(p=>p.ars<0);
 const [GA]=PAS.length?agrupa(PA.map(p=>({...p,w:TA?p.ars/TA:0})),TA,m,pres):[G];
 return{P:P.sort((a,b)=>b.ars-a.ars),G,T,TU,tc,m,GA,TA,PAS,TP:PAS.reduce((a,p)=>a+p.ars,0)}}


/* --- Perfil de riesgo: se compara la cartera con carteras modelo parametrizables ---
   Los activos se reparten en 5 componentes y se mide cuánto coincide la composición con cada modelo:
   coincidencia = 1 − (suma de diferencias absolutas) / 2. El perfil es el modelo con mayor coincidencia. */
export const COMP=[['acc','Acciones y ETF'],['rf','Renta fija'],['btc','Bitcoin'],['mac','Momentum acciones'],['mcr','Momentum cripto']];
export const PF0={modelos:[
  ['Conservador',{acc:60,rf:30,btc:10,mac:0,mcr:0}],
  ['Moderado',{acc:60,rf:20,btc:20,mac:0,mcr:0}],
  ['Arriesgado',{acc:30,rf:20,btc:40,mac:10,mcr:0}],
  ['Súper arriesgado',{acc:40,rf:10,btc:30,mac:10,mcr:10}]],
 btc:'BTC, IBIT, FBTC, BITO, ARKB, GBTC',mom:'',momCr:''};
export const pfP=()=>{const p=S.pf||{};return{...PF0,...p,modelos:p.modelos||PF0.modelos}};
const lista=s=>new Set(String(s||'').toUpperCase().split(/[\s,;]+/).filter(Boolean));
export function compDe(p,P=pfP()){const t=String(p.t).toUpperCase(),k=p.c?.clase||'',sec=p.c?.sector||p.g||'',sub=p.c?.sub||'';
 if(lista(P.mom).has(t))return 'mac';
 if(lista(P.btc).has(t))return 'btc';
 if(lista(P.momCr).has(t)||k=='Criptomonedas'||sec=='Criptomonedas')return /^BTC/.test(t)?'btc':'mcr';
 if(k=='Acciones argentinas'||k=='CEDEAR'||sec=='Índices y ETF'||(k=='FCI'&&/Renta variable/.test(sub)))return 'acc';
 return 'rf'}
export function perfil(A){const P=pfP(),PA=A.P.filter(p=>p.ars>0),TA=PA.reduce((a,p)=>a+p.ars,0);
 const B=Object.fromEntries(COMP.map(([k,n])=>[k,{k,n,ars:0,t:[]}]));for(const p of PA){const b=B[compDe(p,P)];b.ars+=p.ars;b.t.push(p.t)}
 for(const b of Object.values(B))b.w=TA?b.ars/TA:0;
 const M=P.modelos.map(([n,m])=>{const s=COMP.reduce((a,[k])=>a+(+m[k]||0),0)||1;const dif=COMP.reduce((a,[k])=>a+Math.abs(B[k].w-(+m[k]||0)/s),0);return{n,m,suma:s,coin:Math.max(0,1-dif/2)}});
 const mejor=M.reduce((a,b)=>b.coin>a.coin?b:a,M[0]),apal=A.PAS?.length?(A.T>0?TA/A.T:Infinity):1;
 return{B:COMP.map(([k])=>B[k]),M,mejor,apal,TA}}
