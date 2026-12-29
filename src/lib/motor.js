/* Motor de cálculo: fechas, DIAS360, TIR.NO.PER, duration y flujos de bonos y ON */
/* ===== Motor de cálculo ===== */
export const DIA=864e5;
const nd=s=>{if(!s)return NaN;const[a,m,d]=s.split('-').map(Number);return Date.UTC(a,m-1,d)/DIA};
const ds=n=>new Date(n*DIA).toISOString().slice(0,10);
const masMeses=(s,k)=>{const[a,m,d]=s.split('-').map(Number);const t=new Date(Date.UTC(a,m-1+k,1));const u=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,0)).getUTCDate();return ds(Date.UTC(t.getUTCFullYear(),t.getUTCMonth(),Math.min(d,u))/DIA)};
/* DIAS360 de Excel (método EE.UU.) */
const dias360=(a,b)=>{let[y1,m1,d1]=a.split('-').map(Number),[y2,m2,d2]=b.split('-').map(Number);const finFeb=m1==2&&d1==new Date(Date.UTC(y1,2,0)).getUTCDate();if(d1==31||finFeb)d1=30;if(d2==31){if(d1<30){d2=1;m2++}else d2=30}return(y2-y1)*360+(m2-m1)*30+d2-d1};
/* TIR.NO.PER de Excel: flujos [[díaNúm, importe]] */
const tirnoper=f=>{f=f.filter(x=>x[1]);if(f.length<2||!f.some(x=>x[1]<0)||!f.some(x=>x[1]>0))return NaN;const t0=f[0][0],v=r=>f.reduce((s,[t,c])=>s+c/(1+r)**((t-t0)/365),0);let a=-.99,b=1;while(v(b)>0&&b<1e6)b*=4;if(v(a)<0||v(b)>0)return NaN;for(let i=0;i<200;i++){const m=(a+b)/2;v(m)>0?a=m:b=m}return(a+b)/2};
const duracion=(f,r,t0)=>{let p=0,q=0;for(const[t,c]of f)if(c>0){const y=(t-t0)/365,v=c/(1+r)**y;p+=v;q+=v*y}return q/p};
/* Genera el flujo teórico cada 100 VN a partir de las condiciones de emisión.
   o: vto, cupon (número o [[desde,tasa],...]), frec, amort [[fecha,%],...] (vacío = al vencimiento), base 360|365, ancla (fecha de cupón si difiere del vto), desde */
const flujoDe=o=>{const paso=12/(o.frec||2),anc=o.ancla||o.vto,fs=[];if(o.frec){for(let k=0;;k--){const d=masMeses(anc,k*paso);fs.unshift(d);if(nd(d)<=nd(o.desde||'2026-01-01'))break}for(let k=1;;k++){const d=masMeses(anc,k*paso);if(nd(d)>nd(o.vto))break;fs.push(d)}if(nd(fs.at(-1))<nd(o.vto))fs.push(o.vto)}else fs.push(o.desde||'2026-01-01',o.vto);
 /* primer cupón irregular: desde la emisión hasta la fecha del primer pago */
 if(o.primer&&o.emi){const r=fs.filter(d=>nd(d)>=nd(o.primer));fs.length=0;fs.push(o.emi,...r)}
 const am=o.amort&&o.amort.length?o.amort:[[o.vto,o.resid||100]];let res=o.resid||100;const out=[];
 for(let i=1;i<fs.length;i++){const a=fs[i-1],b=fs[i];const c=Array.isArray(o.cupon)?o.cupon.filter(x=>nd(x[0])<=nd(a)).at(-1)[1]:o.cupon||0;const per=o.base==365?(nd(b)-nd(a))/365:dias360(a,b)/360;const A=am.filter(x=>nd(x[0])>nd(a)&&nd(x[0])<=nd(b)).reduce((s,x)=>s+x[1],0);out.push([b,+(res*c/100*per).toFixed(6),+A.toFixed(6)]);res-=A}return out};
/* Separa interés y amortización cuando la fuente sólo publica el pago total (cada 1 o cada 100 VN) */
const separar=fl=>{const tot=fl.reduce((s,f)=>s+f.monto,0),k=tot>10?1:100,m=fl.map(f=>f.monto*k),n=m.length;if(n==1)return[[fl[0].fecha,+(m[0]-100).toFixed(4),100]];const r=[...m.slice(0,-1)].sort((a,b)=>a-b)[Math.floor((n-1)/2)];if(r>7)return null;let res=100;const o=m.map((x,i)=>{const it=Math.min(x,r*res/100);let a=i==n-1?res:x-it;if(a<.8)a=0;res-=a;return[fl[i].fecha,+(x-a).toFixed(4),+a.toFixed(4)]});return o.some(x=>x[1]<-.01)?null:o};

/* ===== Catálogo: condiciones de emisión ===== */
const cuotas=(desde,n,p)=>Array.from({length:n},(_,i)=>[masMeses(desde,6*i),p]);
const J='07-09',E='01-09';
const BONOS={
AL29:{n:'Bonar 2029 · 1%',vto:'2029-07-09',cupon:1,frec:2,resid:80,amort:cuotas('2026-07-09',7,10).map((x,i)=>x),desde:'2026-01-09',ley:'Argentina',residIni:70},
AL30:{n:'Bonar 2030',vto:'2030-07-09',cupon:[['2023-07-09',.75],['2027-07-09',1.75]],frec:2,resid:72,amort:cuotas('2026-07-09',9,8),desde:'2026-01-09',ley:'Argentina'},
AL35:{n:'Bonar 2035',vto:'2035-07-09',cupon:[['2024-07-09',4.125],['2027-07-09',4.75],['2028-07-09',5]],frec:2,amort:cuotas('2031-01-09',10,10),desde:'2026-01-09',ley:'Argentina'},
AE38:{n:'Bonar 2038',vto:'2038-01-09',cupon:5,frec:2,amort:cuotas('2027-07-09',22,100/22),desde:'2026-01-09',ley:'Argentina'},
AL41:{n:'Bonar 2041',vto:'2041-07-09',cupon:[['2022-07-09',3.5],['2029-07-09',4.875]],frec:2,amort:cuotas('2028-01-09',28,100/28),desde:'2026-01-09',ley:'Argentina'},
GD46:{n:'Global 2046',vto:'2046-07-09',cupon:[['2024-07-09',4.125],['2027-07-09',4.375],['2028-07-09',5]],frec:2,resid:100-3*100/44,amort:cuotas('2026-07-09',41,100/44),desde:'2026-01-09',ley:'Nueva York'},
AN29:{n:'Bonar Nov 2029 · 6,5%',vto:'2029-11-30',cupon:6.5,frec:2,desde:'2026-05-30',ley:'Argentina'},
AO27:{n:'Bonar Oct 2027 · 6% mensual',vto:'2027-10-29',cupon:6,frec:12,ancla:'2027-10-31',ley:'Argentina'},
AO28:{n:'Bonar Oct 2028 · 6% mensual',vto:'2028-10-31',cupon:6,frec:12,ley:'Argentina'},
AO29:{n:'Bonar Oct 2029 · 6% mensual',vto:'2029-10-31',cupon:6,frec:12,ley:'Argentina'},
};
delete BONOS.AL29.residIni;BONOS.AL29.resid=70;
for(const[g,a]of[['GD29','AL29'],['GD30','AL30'],['GD35','AL35'],['GD38','AE38'],['GD41','AL41']])BONOS[g]={...BONOS[a],n:BONOS[a].n.replace('Bonar','Global'),ley:'Nueva York'};
for(const x of'ABCD')BONOS['BP'+x+'7']={n:'BOPREAL Serie 1-'+x+' · 5%',vto:'2027-10-30',cupon:5,frec:2,amort:[['2027-04-30',50],['2027-10-30',50]],ley:'Argentina',ars:'BPO'+x+'7'};
const tr=(a,p)=>a.map((d,i)=>[d,p?p[i]:[33,33,34][i]]);
const ONS={
YM34:['YPF','2034-01-17',8.25,2,{amort:[['2032-01-17',30],['2033-01-17',30],['2034-01-17',40]]}],
YMCX:['YPF','2031-09-11',8.75,2,{amort:[['2029-09-11',20],['2030-09-11',20],['2031-09-11',60]]}],
YMCZ:['YPF','2028-10-10',7,2,{base:365}],YMCY:['YPF','2028-10-10',6.5,4,{base:365}],YM40:['YPF','2028-08-28',7.5,4,{base:365}],YM38:['YPF','2027-07-22',7.5,4,{base:365}],YM42:['YPF','2029-03-02',7,4,{base:365}],
TLCM:['Telecom Argentina','2031-07-18',9.5,2,{amort:tr(['2029-07-18','2030-07-18','2031-07-18'])}],
MGCM:['Pampa Energía','2031-09-10',7.95,2],MGCN:['Pampa Energía','2028-10-04',5.75,2,{base:365}],MGCO:['Pampa Energía','2034-12-16',7.875,2],MGCR:['Pampa Energía','2037-11-14',7.75,2],
PNXC:['Pan American Energy','2032-04-30',8.5,2,{amort:tr(['2030-04-30','2031-04-30','2032-04-30'])}],PN35:['Pan American Energy','2029-09-27',7,2,{base:365}],PN36:['Pan American Energy','2031-11-13',7.25,2,{base:365}],
VSCR:['Vista Energy','2031-10-10',7.65,2,{amort:tr(['2029-10-10','2030-10-10','2031-10-10'])}],VSCV:['Vista Energy','2033-06-10',8.5,2,{amort:tr(['2031-06-10','2032-06-10','2033-06-10'])}],VSCT:['Vista Energy','2035-12-10',7.625,2,{amort:tr(['2033-12-10','2034-12-10','2035-12-10'])}],VSCP:['Vista Energy','2029-05-03',8,2,{base:365,amort:[['2027-11-03',25],['2028-05-03',25],['2028-11-03',25],['2029-05-03',25]]}],
EAC4:['MSU Green Energy · Clase 4','2036-06-16',9.75,2,{amort:tr(['2034-06-16','2035-06-16','2036-06-16']),desde:'2026-06-16'}],
VSCX:['Vista Energy · Clase XXXI','2038-04-08',7.875,2,{amort:tr(['2036-04-08','2037-04-08','2038-04-08']),desde:'2026-04-08'}],
DNCA:['Edenor · Clase 10','2033-04-28',9.5,2,{amort:tr(['2031-04-28','2032-04-28','2033-04-28'],[33.33,33.33,33.34]),desde:'2026-04-28'}],
TTCA:['Tecpetrol · Clase 10','2033-01-22',7.625,2,{amort:tr(['2031-01-22','2032-01-22','2033-01-22'])}],
PLC7:['Pluspetrol · Clase 7','2037-09-30',7.55,2,{amort:tr(['2035-09-30','2036-09-30','2037-09-30']),emi:'2026-06-30',primer:'2027-03-30'}],
IRCP:['IRSA','2035-03-31',8,2,{amort:tr(['2033-03-31','2034-03-31','2035-03-31'])}],IRCN:['IRSA','2027-10-23',5.75,2,{base:365,ancla:'2027-07-23'}],IRCO:['IRSA','2029-10-23',7.25,2,{base:365,ancla:'2029-07-23'}],
PLC1:['Pluspetrol','2028-01-27',6,2,{base:365,ancla:'2027-10-27'}],PLC2:['Pluspetrol','2030-01-27',7.5,2],PLC4:['Pluspetrol','2032-05-30',8.5,2],PLC5:['Pluspetrol','2031-05-18',8.125,2],
TSC4:['TGS','2035-11-20',7.75,2],TTCD:['Tecpetrol','2030-11-03',7.625,2],TTC8:['Tecpetrol','2027-10-24',5,2,{base:365}],TTCB:['Tecpetrol','2027-10-16',6.5,2,{base:365}],
GN47:['Genneia','2028-10-17',6,2,{base:365}],GN49:['Genneia','2033-12-02',7.75,2,{amort:tr(['2031-12-02','2032-12-02','2033-12-02'])}],
BACG:['Banco Macro','2029-06-23',8,2],BACH:['Banco Macro','2031-01-28',8,2],BYCH:['Banco Galicia','2028-10-10',7.75,2],VBC1:['Banco de Valores','2027-03-11',7.5,2,{base:365}],
CP36:['CGC','2027-10-11',6.5,2,{base:365}],CP37:['CGC','2027-03-10',7,4,{base:365}],
CS47:['Cresud','2028-11-15',7,2,{base:365}],CS50:['Cresud','2029-03-10',7.25,2,{base:365}],CS51:['Cresud','2027-01-20',5.75,2,{base:365}],
OLC6:['Oldelval','2029-06-05',7.5,2,{base:365}],LOC5:['Loma Negra','2027-07-24',8,2,{base:365}],LDCG:['Ledesma','2027-10-04',7,4,{base:365,ancla:'2027-08-04'}],FO4A:['FyO','2027-07-20',7.9,4,{base:365}],
};
for(const k in ONS){const[n,vto,cupon,frec,o]=ONS[k];ONS[k]={n,vto,cupon,frec,...o}}

export{nd,ds,masMeses,dias360,tirnoper,duracion,flujoDe,separar,BONOS,ONS};
