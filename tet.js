/* VIBA – Đơn đặt trước Tết (tet.js v4, 18/12/2026 – v4 (mẫu 3 duyệt): thêm sản phẩm ngoài danh sách đợt, giao từng ngày, ngày âm lịch; v3: Quản lý lập đơn hộ + Sale hưởng doanh số; v2: QR cọc, trừ cọc vào đơn giao, đẩy đơn Chắc chắn sang Kế hoạch xưởng chuối).
   Dữ liệu: tetord/cfg (cấu hình đợt) · tetord/<MÃĐỢT>-NNNN (đơn đặt trước).
   Đơn đặt trước KHÔNG phải đơn bán: không doanh thu, không trừ kho, không sang MISA.
   "Lên đơn giao" mở form đơn của app bán hàng (sale.html) đã điền sẵn – giá, số đơn, công nợ dùng đúng logic app. Đơn bán lưu trường tet:{id,date}. */
(function(){'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nv=v=>typeof v==='number'?(isFinite(v)?v:0):num(v);/* số đã là number giữ nguyên (0.842) */
const num=v=>{const n=parseFloat(String(v??'').replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const fm=n=>(Math.round((+n||0)*10)/10).toLocaleString('vi-VN');
const fm0=n=>Math.round(+n||0).toLocaleString('vi-VN');
const vn=()=>new Date(Date.now()+7*36e5),today=()=>vn().toISOString().slice(0,10);
const addD=(d,k)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10)};
const dm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';const dmy=d=>d?dm(d)+'/'+d.slice(0,4):'';
const noAcc=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const LV={c:'Chắc chắn',h:'Khả năng cao',d:'Dự tính'};
/* v4: âm lịch Việt Nam (thuật toán Hồ Ngọc Đức, múi giờ +7) – tính sẵn, không cần mạng */
const LUN=(()=>{const F=Math.floor,PI=Math.PI,TZ=7;
  const jd=(d,m,y)=>{const a=F((14-m)/12),yy=y+4800-a,mm=m+12*a-3;let j=d+F((153*mm+2)/5)+365*yy+F(yy/4)-F(yy/100)+F(yy/400)-32045;if(j<2299161)j=d+F((153*mm+2)/5)+365*yy+F(yy/4)-32083;return j};
  const nm=k=>{const T=k/1236.85,T2=T*T,T3=T2*T,dr=PI/180;let J=2415020.75933+29.53058868*k+0.0001178*T2-0.000000155*T3+0.00033*Math.sin((166.56+132.87*T-0.009173*T2)*dr);
    const M=359.2242+29.10535608*k-0.0000333*T2-0.00000347*T3,Mp=306.0253+385.81691806*k+0.0107306*T2+0.00001236*T3,Fa=21.2964+390.67050646*k-0.0016528*T2-0.00000239*T3;
    let C=(0.1734-0.000393*T)*Math.sin(M*dr)+0.0021*Math.sin(2*dr*M)-0.4068*Math.sin(Mp*dr)+0.0161*Math.sin(dr*2*Mp)-0.0004*Math.sin(dr*3*Mp)+0.0104*Math.sin(dr*2*Fa)-0.0051*Math.sin(dr*(M+Mp))-0.0074*Math.sin(dr*(M-Mp))+0.0004*Math.sin(dr*(2*Fa+M))-0.0004*Math.sin(dr*(2*Fa-M))-0.0006*Math.sin(dr*(2*Fa+Mp))+0.0010*Math.sin(dr*(2*Fa-Mp))+0.0005*Math.sin(dr*(2*Mp+M));
    const dt=T<-11?0.001+0.000839*T+0.0002261*T2-0.00000845*T3-0.000000081*T*T3:-0.000278+0.000265*T+0.000262*T2;return F(J+C-dt+0.5+TZ/24)};
  const sl=j=>{const T=(j-2451545.5-TZ/24)/36525,T2=T*T,dr=PI/180,M=357.52910+35999.05030*T-0.0001559*T2-0.00000048*T*T2,L0=280.46645+36000.76983*T+0.0003032*T2;
    let DL=(1.914600-0.004817*T-0.000014*T2)*Math.sin(dr*M)+(0.019993-0.000101*T)*Math.sin(dr*2*M)+0.000290*Math.sin(dr*3*M);let L=(L0+DL)*dr;L=L-PI*2*F(L/(PI*2));return F(L/PI*6)};
  const m11=y=>{const off=jd(31,12,y)-2415021,k=F(off/29.530588853);let n=nm(k);if(sl(n)>=9)n=nm(k-1);return n};
  const leapOff=a=>{const k=F((a-2415021.076998695)/29.530588853+0.5);let last=0,i=1,arc=sl(nm(k+i));do{last=arc;i++;arc=sl(nm(k+i))}while(arc!==last&&i<14);return i-1};
  const conv=iso=>{const y=+iso.slice(0,4),m=+iso.slice(5,7),d=+iso.slice(8,10),dn=jd(d,m,y),k=F((dn-2415021.076998695)/29.530588853);let ms=nm(k+1);if(ms>dn)ms=nm(k);
    let a=m11(y),b=a,ly;if(a>=ms){ly=y;a=m11(y-1)}else{ly=y+1;b=m11(y+1)}const ld=dn-ms+1,diff=F((ms-a)/29);let leap=0,lm=diff+11;
    if(b-a>365){const lo=leapOff(a);if(diff>=lo){lm=diff+10;if(diff===lo)leap=1}}if(lm>12)lm-=12;if(lm>=11&&diff<4)ly-=1;return {d:ld,m:lm,y:ly,leap}};
  const C={};const get=iso=>C[iso]||(C[iso]=conv(iso));
  const MN=['Giêng','Hai','Ba','Tư','Năm','Sáu','Bảy','Tám','Chín','Mười','Một','Chạp'];
  return {get,s:iso=>{if(!iso)return'';const x=get(iso);return x.d+'/'+x.m+(x.leap?'n':'')+' ÂL'},
    n:iso=>{if(!iso)return'';const x=get(iso);return (x.d<=10?'mùng '+x.d:x.d)+' tháng '+(x.leap?'nhuận ':'')+MN[x.m-1]}}})();
const LSt='color:#b3261e;font-weight:700;font-size:12.5px';
const dL=d=>dm(d)+(S.lun&&d?` <span style="${LSt}">${LUN.s(d)}</span>`:'');
const MODE={even:'Chia đều mỗi ngày',once:'1 lần (ngày đầu)',manual:'Từng ngày'};
/* v2: VietQR – cùng tài khoản MB và cách tạo mã của đơn hàng (app.js QR_BANK) */
const QB={bin:'970422',acc:'3375599999',bank:'MB Bank',name:'Công ty TNHH Nông nghiệp VIBA'};
const tlv=(i,v)=>i+String(v.length).padStart(2,'0')+v;
const crc=x=>{let c=0xFFFF;for(const ch of x){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')};
const qrPay=(amt,nd)=>{const p=tlv('00','01')+tlv('01','12')+tlv('38',tlv('00','A000000727')+tlv('01',tlv('00',QB.bin)+tlv('01',QB.acc))+tlv('02','QRIBFTTA'))+tlv('53','704')+tlv('54',String(Math.round(amt)))+tlv('58','VN')+tlv('62',tlv('08',nd))+'6304';return p+crc(p)};
const depNd=o=>('COC '+o.id).slice(0,25);
/* cọc đã trừ vào đơn bán (orders.dep = {id, amt}) */
const depUsedL=o=>(S.orders||[]).filter(x=>x.dep&&x.dep.id===o.id&&x.status!=='cancel');
const depUsed=o=>depUsedL(o).reduce((a,x)=>a+Math.round(+x.dep.amt||0),0);
const depOk=o=>o.dep&&o.dep.st==='ok'?Math.round(+o.dep.amt||0):0;
/* v2: Kế hoạch xưởng chuối – dòng gộp Tết */
const TETN='🧧 Nải tiêu Tết';
const XMAP0={TP001:'tkg',HH103:'tplus',HH102:'tmini',TP024:'tnai',TP003:'ykg',TP0037:'ynai',HH101:'yplus',HH100:'ymini'};
const XKG0={tkg:1,tplus:0.842,tmini:0.64,tnai:1,ykg:1,ynai:1,yplus:0.762,ymini:0.593};
const XNM0={tkg:'Chuối tiêu kg',tplus:'Chuối tiêu Plus',tmini:'Chuối tiêu Mini',tnai:'Chuối tiêu nải',ykg:'Chuối tây kg',ynai:'Chuối tây nải',yplus:'Chuối tây Plus',ymini:'Chuối tây Mini'};
const S={db:null,me:null,st:{},staff:new Map(),cfg:null,ords:[],orders:[],prods:new Map(),custs:new Map(),tab:null,flt:'all',ready:false,xn:new Map(),lun:(()=>{try{return localStorage.getItem('viba.tetLun')!=='0'}catch(e){return true}})(),dpk:'d'};
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,3200)}
/* ---------- quyền ---------- */
const role=()=>S.me&&S.me.owner?'admin':(S.st.role||'');
const isMgr=()=>!!(S.me&&S.me.owner);
const isSale=()=>role()==='sale';
const canAcct=()=>isMgr()||['ketoan','ketoantt'].includes(role());
const canAppr=()=>isMgr()||role()==='sx'||!!S.st.tetApp;
const canSeeAll=()=>!isSale();
/* v3 (18/12, mẫu 2 duyệt): Quản lý (admin) lập đơn hộ, chọn "Sale hưởng doanh số" – mặc định theo danh mục khách (config/custSale ← cột Sale, Đơn hàng tổng) */
const canMake=()=>isMgr()||role()==='admin';
const csList=code=>((S.cs&&S.cs.get(String(code||'').trim()))||[]).filter(u=>{const y=S.staff.get(u);return y&&y.active!==false&&['sale','admin'].includes(y.role)});
const csDef=code=>csList(code)[0]||'co';
const saleOpts=sel=>{const U=new Set();S.staff.forEach((y,u)=>{if(y&&y.active!==false&&y.role==='sale')U.add(u)});if(S.cs)S.cs.forEach(us=>us.forEach(u=>{const y=S.staff.get(u);if(y&&y.active!==false&&y.role==='admin')U.add(u)}));if(sel&&sel!=='co')U.add(sel);
  return [...U].sort((a,b)=>nameOf(a).localeCompare(nameOf(b),'vi')).map(u=>`<option value="${esc(u)}" ${u===sel?'selected':''}>${esc(nameOf(u))}</option>`).join('')+`<option value="co" ${sel==='co'?'selected':''}>Sale công ty (khách chưa gán)</option>`};
const nameOf=u=>u?((S.staff.get(u)||{}).name||u):'';
/* ---------- tính toán ---------- */
function prodOf(code){const c=(S.cfg&&S.cfg.prods||[]).find(p=>p.code===code);if(c)return c;const p=S.prods.get(code)||S.xn.get(code);return p?{code,name:p.name||code,unit:p.unit||'',x:1}:{code,name:code,unit:'',x:1}}
const isCfgP=code=>(S.cfg&&S.cfg.prods||[]).some(p=>p.code===code);
function datesOf(o){const out=[];if(!o.from)return out;const to=o.to&&o.to>=o.from?o.to:o.from;for(let d=o.from;d<=to;d=addD(d,1)){out.push(d);if(out.length>60)break}return out}
/* phân bổ theo ngày: {date:{code:q}} */
function plan(o){const P={};const D=datesOf(o);if(!D.length)return P;
  if(o.mode==='manual'&&o.days){for(const d in o.days){P[d]=Object.assign({},o.days[d])}return P}
  if(o.mode==='once'){P[D[0]]={};(o.lines||[]).forEach(l=>{if(num(l.q)>0)P[D[0]][l.code]=num(l.q)});return P}
  D.forEach(d=>P[d]={});(o.lines||[]).forEach(l=>{const q=num(l.q);if(!(q>0))return;const n=D.length,dec=prodOf(l.code).dec?10:1;let left=Math.round(q*dec);
    D.forEach((d,i)=>{const part=i===n-1?left:Math.floor(Math.round(q*dec)/n);left-=part;if(part>0)P[d][l.code]=part/dec})});return P}
const W=()=>{const w=(S.cfg&&S.cfg.w)||{};return {c:(w.c??100)/100,h:(w.h??70)/100,d:(w.d??40)/100}};
const live=()=>S.ords.filter(o=>o.st!=='cancel');
/* v5 (21/12/2026, anh Thuận duyệt 14:48): sản phẩm đặt theo ĐVT khác kg (vd Chuối tiêu nải theo thùng 12 kg) – Lên đơn giao quy ra kg khi mã hàng bán theo kg */
const qtyOut=(code,q,o)=>{const p=prodOf(code),m=S.prods.get(code);const mu=noAcc(m&&m.unit||''),pu=noAcc(p.unit||'');const k=kgU(o,code);return k>0&&k!==1&&/kg/.test(mu)&&!/kg/.test(pu)?Math.round(q*k*1000)/1000:q};
/* v6 (23/12/2026, anh Thuận duyệt 15:26): khách = ĐỊA ĐIỂM GIAO HÀNG như app sale (tìm cả điểm giao khác, gõ chữ không cần liền); nải đặt theo thùng – thùng nhựa 12 kg / thùng giấy 10 kg (dòng lưu box) */
const BOX={nhua:{n:'thùng nhựa',kg:12},giay:{n:'thùng giấy',kg:10}};
const isBox=code=>noAcc(prodOf(code).unit)==='thung';
const boxOf=(o,code)=>{const l=((o&&o.lines)||[]).find(x=>x.code===code);return l&&BOX[l.box]?l.box:'nhua'};
const kgU=(o,code)=>isBox(code)?BOX[boxOf(o,code)].kg:nv(prodOf(code).kg);
const uN=(o,code)=>isBox(code)?BOX[boxOf(o,code)].n:(prodOf(code).unit||'');
const rtP=s=>{const m=String(s||'').match(/^\s*\(([^)]*)\)\s*/);return m?m[1].trim():''};
const locT=s=>String(s||'').replace(/^\s*(\([^)]*\)\s*)+/,'').trim();
const cn=o=>o&&o.loc?(locT(o.loc)||o.custName||''):((o&&o.custName)||'');
const rtChip=l=>rtP(l)?'<span class="chip b" style="font-size:11.5px;padding:1px 7px">'+esc(rtP(l))+'</span> ':'';
const lnT=l=>prodOf(l.code).name+' '+fm(l.q)+(isBox(l.code)?' '+BOX[BOX[l.box]?l.box:'nhua'].n:'');
const kgOf=(code,q,o)=>{const k=kgU(o,code);return k?q*k:0};
function deliveredOf(o){/* đơn bán đã lên từ đơn đặt trước này: {date:[orders]} */const m={};S.orders.forEach(x=>{if(x.tet&&x.tet.id===o.id&&x.status!=='cancel'){(m[x.tet.date]=m[x.tet.date]||[]).push(x)}});return m}
/* ---------- khung ---------- */
function tabs(){const T=[];if(isSale())T.push(['mine','Của tôi'],['due','Đến hạn giao']);
  if(canSeeAll())T.push(['sum','Tổng hợp'],['all','Tất cả đơn']);if(!isSale()&&!['sx'].includes(role()))T.push(['due','Đến hạn giao']);
  if(canAppr())T.push(['req','Đề nghị sửa'+(S.ords.filter(o=>o.req&&o.req.st==='pend').length?' ('+S.ords.filter(o=>o.req&&o.req.st==='pend').length+')':'')]);
  if(canAcct())T.push(['dep','Tiền cọc']);if(isSale())T.push(['sum','Tổng hợp']);if(isMgr())T.push(['cfg','⚙ Cài đặt đợt']);
  const seen={};return T.filter(t=>seen[t[0]]?0:(seen[t[0]]=1))}
function render(){if(!S.ready)return;const v=$('#view');const T=tabs();if(!S.tab||!T.some(t=>t[0]===S.tab))S.tab=T[0]&&T[0][0];
  const c=S.cfg;let h='';
  if(!c||!c.code){h+=isMgr()?'<div class="alert b">Chưa mở đợt đặt trước. Vào <b>⚙ Cài đặt đợt</b> để mở.</div>':'<div class="alert w">Quản lý chưa mở đợt đặt trước Tết.</div>';if(!isMgr()){v.innerHTML=h;return}S.tab='cfg'}
  else{const left=Math.ceil((new Date(c.close+'T23:59:59+07:00')-Date.now())/864e5);
    h+=`<div class="card" style="padding:12px 14px;margin-bottom:10px"><div style="font-weight:800;font-size:16px">🧧 ${esc(c.name)} <span class="muted" style="font-weight:600">· ${esc(c.code)}</span></div><div class="muted" style="font-size:13px;margin-top:2px">Nhận đặt ${dmy(c.open)} – ${dmy(c.close)}${left>=0?' · còn <b>'+left+'</b> ngày':' · <b>đã hết hạn nhận</b>'} · giao ${dm(c.dFrom)}–${dm(c.dTo)}${c.locked?' · <span class="chip w">Đã chốt kế hoạch '+dm(c.lockedAt)+'</span>':' · <span class="chip">Chưa chốt kế hoạch</span>'}</div></div>`}
  h+='<div class="seg" style="margin-bottom:12px">'+T.map(t=>`<button data-tab="${t[0]}" class="${t[0]===S.tab?'on':''}">${esc(t[1])}</button>`).join('')+'</div>';
  h+='<div id="tb"></div>';v.innerHTML=h;$$('[data-tab]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;render()});
  const box=$('#tb');({mine:vMine,all:vAll,sum:vSum,due:vDue,req:vReq,dep:vDep,cfg:vCfg}[S.tab]||vMine)(box)}
/* ---------- B: danh sách ---------- */
function itemH(o){const P={};(o.lines||[]).forEach(l=>{if(num(l.q)>0)P[l.code]=num(l.q)});const lines=Object.keys(P).map(k=>esc(prodOf(k).name)+' '+fm(P[k])+' '+esc(uN(o,k))+(isBox(k)?' ('+fm(P[k]*kgU(o,k))+' kg)':'')).join(' · ');
  const dv=Object.keys(deliveredOf(o)).length,nd=Object.keys(plan(o)).length;
  return `<div class="tt-it ${o.st==='cancel'?'x':o.lvl}" data-o="${esc(o.id)}"><div class="t">${esc(cn(o))} <span class="tt-lvl tt-${o.lvl}">${LV[o.lvl]||''}</span>${o.st==='cancel'?' <span class="chip r">Đã huỷ</span>':''}${o.req&&o.req.st==='pend'?' <span class="chip w">Chờ duyệt sửa</span>':''}</div>
  <div class="s">${esc(o.id)} · giao ${dm(o.from)}${o.to&&o.to!==o.from?'–'+dm(o.to):''}${S.lun?` <span style="${LSt}">(${LUN.s(o.from)}${o.to&&o.to!==o.from?'–'+LUN.s(o.to).replace(' ÂL',''):''}${o.to&&o.to!==o.from?' ÂL':''})</span>`:''}${o.mode==='manual'?' · từng ngày':''}${o.dep&&num(o.dep.amt)?' · cọc '+fm0(o.dep.amt)+(o.dep.st==='ok'?' ✓':' (chờ KT)'):''}${canSeeAll()?' · '+esc(nameOf(o.saleId)):''}${dv?' · đã lên đơn '+dv+'/'+nd+' ngày':''}${o.loc?'<br>'+rtChip(o.loc)+esc(o.custName):''}</div><div style="font-size:14px;margin-top:3px">${lines||'<span class="muted">chưa có sản phẩm</span>'}</div></div>`}
function bindItems(){$$('[data-o]').forEach(b=>b.onclick=()=>openOrd(S.ords.find(o=>o.id===b.dataset.o)))}
function totLine(L){const T={},K=[];L.filter(o=>o.st!=='cancel').forEach(o=>(o.lines||[]).forEach(l=>{const k=l.code+'|'+(isBox(l.code)?boxOf(o,l.code):'');if(!(k in T)){T[k]=0;K.push(k)}T[k]+=num(l.q)}));
  return K.map(k=>{const [c,b]=k.split('|');return esc(prodOf(c).name)+' '+fm(T[k])+' '+esc(b?BOX[b].n:(prodOf(c).unit||''))+(b?' ('+fm(T[k]*BOX[b].kg)+' kg)':'')}).join(' · ')}
function vMine(box){const L=S.ords.filter(o=>o.saleId===S.me.uid);const cnt=k=>L.filter(o=>o.st!=='cancel'&&(k==='all'||o.lvl===k)).length;
  const F=L.filter(o=>S.flt==='all'?true:S.flt==='x'?o.st==='cancel':o.lvl===S.flt&&o.st!=='cancel');
  let h=`<div class="tt-chips" style="margin-bottom:10px">${[['all','Tất cả '+cnt('all')],['c','Chắc chắn '+cnt('c')],['h','Khả năng cao '+cnt('h')],['d','Dự tính '+cnt('d')]].map(x=>`<button data-f="${x[0]}" class="${x[0]} ${S.flt===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>`;
  h+=`<button class="btn pri block" id="tNew" style="margin-bottom:12px">＋ Đơn đặt trước mới</button>`;
  h+=F.map(itemH).join('')||'<div class="empty">Chưa có đơn đặt trước.</div>';
  if(L.length)h+=`<div class="card" style="background:var(--sunk);margin-top:6px"><b>Tổng của tôi</b><div style="font-size:14px;margin-top:4px">${totLine(L)}</div></div>`;
  h+=sugH();box.innerHTML=h;$$('[data-f]').forEach(b=>b.onclick=()=>{S.flt=b.dataset.f;render()});$('#tNew').onclick=()=>editOrd(null);bindItems();
  $$('[data-sug]').forEach(b=>b.onclick=()=>editOrd(null,b.dataset.sug))}
/* ⓪b: khách quen chưa đặt – mua đều 60 ngày gần đây (app chưa có số Tết năm trước) */
function sugH(){if(!isSale())return'';const from=addD(today(),-60),has=new Set(S.ords.filter(o=>o.st!=='cancel').map(o=>o.cust));const M=new Map();
  S.orders.forEach(o=>{if(o.status==='cancel'||!o.cust||o.cust==='KL'||(o.dlvDate||o.date)<from)return;if(o.saleId!==S.me.uid&&o.ownerSale!==S.me.uid)return;if(has.has(o.cust))return;const x=M.get(o.cust)||{cust:o.cust,name:o.custName,n:0,t:0};x.n++;x.t+=num(o.total);M.set(o.cust,x)});
  const L=[...M.values()].filter(x=>x.n>=3).sort((a,b)=>b.t-a.t);if(!L.length)return'';
  return `<h3 style="margin:16px 2px 6px">Khách quen chưa đặt Tết <span class="muted" style="font-size:13px;font-weight:600">(${L.length} khách mua ≥3 đơn trong 60 ngày)</span></h3><div class="group">${L.slice(0,15).map(x=>`<div class="row tap" data-sug="${esc(x.cust)}"><div class="grow"><div class="t">${esc(x.name)}</div><div class="muted" style="font-size:13px">${x.n} đơn · ${fm0(x.t)} đ / 60 ngày</div></div><span class="btn sm">＋ Đặt</span></div>`).join('')}</div>`}
function vAll(box){const q=S.q||'';const L=S.ords.filter(o=>!q||noAcc(cn(o)+' '+o.custName+' '+(o.address||'')+' '+o.cust+' '+o.id+' '+nameOf(o.saleId)).includes(noAcc(q)));
  box.innerHTML=(canMake()&&S.cfg&&S.cfg.code?`<button class="btn pri block" id="tNew" style="margin-bottom:10px">＋ Đơn đặt trước mới</button>`:'')+`<label class="f" style="margin-bottom:10px"><input id="tq" placeholder="Tìm khách, mã đơn, sale…" value="${esc(q)}"></label>`+(L.map(itemH).join('')||'<div class="empty">Chưa có đơn đặt trước.</div>');
  const tn=$('#tNew');if(tn)tn.onclick=()=>editOrd(null);const i=$('#tq');i.oninput=()=>{S.q=i.value;clearTimeout(vAll.t);vAll.t=setTimeout(()=>{render();const j=$('#tq');j.focus();j.setSelectionRange(j.value.length,j.value.length)},350)};bindItems()}
/* ---------- sheet ---------- */
function sheet(title,html,bind){const s=$('#sheet');s.innerHTML=`<div class="pane"><div class="bar"><button class="btn sm ghost" id="shX">✕</button><h3>${esc(title)}</h3><span style="width:40px"></span></div><div class="body">${html}</div></div>`;s.hidden=false;document.body.style.overflow='hidden';$('#shX').onclick=closeSheet;s.onclick=e=>{if(e.target===s)closeSheet()};bind&&bind(s)}
function closeSheet(){const s=$('#sheet');s.hidden=true;s.innerHTML='';document.body.style.overflow=''}
/* ---------- chi tiết ---------- */
function depQr(o){const a=Math.round(num(o.dep.amt));let svg='';try{svg=window.vibaQR(qrPay(a,depNd(o)))}catch(e){return ''}
  return `<div id="dQr" style="border:2px solid var(--accent);border-radius:16px;padding:12px;background:#fff;color:#1a2b3c;text-align:center"><div style="font-weight:800;color:#1b6aa5;font-size:15px">🧧 Mã QR thu tiền cọc</div><style>#dQrS svg{width:190px!important;height:190px!important;display:block}</style><div id="dQrS" style="width:190px;height:190px;margin:8px auto 10px;overflow:hidden">${svg}</div>
   <div style="font-size:24px;font-weight:900;color:#c0392b">${fm0(a)} đ</div><div style="font-size:13px;line-height:1.55">${QB.bank} · <b>${QB.acc}</b><br>${esc(QB.name)}<br>ND: <b style="font-family:monospace;background:#f1f5f9;padding:1px 5px;border-radius:5px">${esc(depNd(o))}</b></div>
   <button class="btn pri block" id="dQrZ" style="margin-top:10px">🖼️ Gửi ảnh QR cọc qua Zalo</button><div class="muted" style="font-size:12.5px;margin-top:6px;text-align:left">Khách chuyển xong, kế toán thấy khoản ở mục Tiền cọc (chờ xác nhận), đối chiếu sổ phụ MB theo nội dung <b>${esc(depNd(o))}</b> rồi bấm Xác nhận. Khách trả tiền mặt: kế toán xác nhận khi nhận tiền.</div></div>`}
async function depQrShare(o){const box=$('#dQrS svg');if(!box)return;const a=Math.round(num(o.dep.amt));
  try{const W=720,H=980,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
    const img=new Image();const xml=new XMLSerializer().serializeToString(box);img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);await new Promise((r,j)=>{img.onload=r;img.onerror=j});
    g.fillStyle='#1b6aa5';g.font='bold 34px Arial';g.textAlign='center';g.fillText('VIBA FOOD · Tiền cọc đặt trước Tết',W/2,62);g.fillStyle='#1a2b3c';g.font='26px Arial';g.fillText(cn(o),W/2,104);
    g.drawImage(img,110,130,500,500);g.fillStyle='#c0392b';g.font='bold 52px Arial';g.fillText(fm0(a)+' đ',W/2,700);
    g.fillStyle='#1a2b3c';g.font='28px Arial';g.fillText(QB.bank+' · '+QB.acc,W/2,760);g.fillText(QB.name,W/2,802);g.font='bold 30px monospace';g.fillText('ND: '+depNd(o),W/2,856);g.font='22px Arial';g.fillStyle='#5b6b7b';g.fillText('Đơn đặt trước '+o.id,W/2,910);
    const blob=await new Promise(r=>cv.toBlob(r,'image/png'));const file=new File([blob],'QR_coc_'+o.id+'.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'QR cọc '+o.id});
    else{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=file.name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Đã tải ảnh QR – mở Zalo gửi khách')}}catch(e){if(e&&e.name==='AbortError')return;toast('Không tạo được ảnh QR')}}
function openOrd(o){if(!o)return;const P=plan(o),D=Object.keys(P).sort(),dv=deliveredOf(o),mine=o.saleId===S.me.uid||isMgr();
  let h=`<div><b style="font-size:16px">${esc(cn(o))}</b> <span class="tt-lvl tt-${o.lvl}">${LV[o.lvl]}</span><div class="muted" style="font-size:13px">${esc(o.id)} · sale ${esc(nameOf(o.saleId))}${o.loc?' · '+rtChip(o.loc)+esc(o.custName)+' ('+esc(o.cust)+')':o.address&&o.address!==o.custName?' · '+esc(o.address):''}</div></div>`;
  h+=`<div class="tt-tb"><table><tr><th>Ngày giao</th>${(o.lines||[]).map(l=>`<th>${esc(prodOf(l.code).name)}${isBox(l.code)?'<br><span class="muted" style="font-weight:500">'+esc(uN(o,l.code))+'</span>':''}</th>`).join('')}<th>Đơn bán</th></tr>${D.map(d=>`<tr><td>${dL(d)}</td>${(o.lines||[]).map(l=>`<td>${fm(P[d][l.code]||0)}</td>`).join('')}<td>${dv[d]?dv[d].map(x=>esc(x.no||x.id)).join(', '):'<span class="muted">–</span>'}</td></tr>`).join('')}</table></div>`;
  if(o.dep&&num(o.dep.amt)){const used=depUsed(o);h+=`<div class="alert ${o.dep.st==='ok'?'g':'w'}">Cọc ${fm0(o.dep.amt)} đ · ${o.dep.st==='ok'?'kế toán đã xác nhận '+dm(new Date(o.dep.okAt+7*36e5).toISOString().slice(0,10))+(used?' · đã trừ '+fm0(used)+' · còn '+fm0(depOk(o)-used):''):'chờ kế toán xác nhận'}</div>`;
    if(o.dep.st!=='ok'&&o.st!=='cancel'&&window.vibaQR)h+=depQr(o)}
  if(o.note)h+=`<div class="muted">Ghi chú: ${esc(o.note)}</div>`;
  if(o.req&&o.req.st==='pend')h+=`<div class="alert w">Đang chờ duyệt đề nghị sửa (${esc(o.req.note||'')}).</div>`;
  h+=`<div><b>Lịch sử</b>${(o.hist||[]).slice(-8).map(x=>`<div class="tt-log">${dm(new Date(x.t+7*36e5).toISOString().slice(0,10))} ${new Date(x.t+7*36e5).toISOString().slice(11,16)} · ${esc(nameOf(x.by)||x.by)} · ${esc(x.a)}</div>`).join('')}</div>`;
  if(mine&&o.st!=='cancel')h+=`<button class="btn pri block" id="oEd">${S.cfg.locked&&!isMgr()?'✎ Đề nghị sửa (đã chốt kế hoạch)':'✎ Sửa'}</button><button class="btn danger block" id="oCx">Huỷ đơn đặt trước</button>`;
  sheet('Đơn đặt trước',h,()=>{const z=$('#dQrZ');if(z)z.onclick=()=>depQrShare(o);const e=$('#oEd');if(e)e.onclick=()=>{closeSheet();editOrd(o)};const c=$('#oCx');if(c)c.onclick=async()=>{const r=prompt('Lý do huỷ (bắt buộc):');if(!r||!r.trim())return;const n=Object.assign({},o,{st:'cancel',cancelNote:r.trim(),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Huỷ: '+r.trim()})});await saveOrd(n,'Đã huỷ đơn đặt trước');closeSheet()}})}
/* ---------- A: lập / sửa ---------- */
/* v6: danh sách tìm = các ĐỊA ĐIỂM GIAO HÀNG (địa chỉ giao + điểm giao khác), mỗi điểm 1 dòng như app sale; gõ các chữ không cần liền, thứ tự bất kỳ */
function custList(q){const qq=noAcc(q).replace(/[^a-z0-9]+/g,' ').trim();if(qq.length<2)return[];const Wd=qq.split(' '),out=[],sp=x=>noAcc(x).replace(/[^a-z0-9]+/g,' ').trim();
  for(const c of S.custs.values()){if(!c||c.stopped)continue;const ls=[c.address,...String(c.alt||'').split('|')].map(x=>String(x||'').trim()).filter((x,i,a)=>x&&a.indexOf(x)===i);if(!ls.length)ls.push('');
    for(const l of ls){const t=' '+sp(locT(l)+' '+rtP(l)+' '+c.name+' '+c.code)+' ';if(!Wd.every(w=>t.includes(w)))continue;const lt=sp(locT(l)||c.name);out.push({c,loc:l,r:lt.startsWith(qq)?3:lt.includes(qq)?2:1})}}
  return out.sort((a,b)=>b.r-a.r||(locT(a.loc)||a.c.name).localeCompare(locT(b.loc)||b.c.name,'vi')).slice(0,40)}
function editOrd(o,custCode){const c=S.cfg;if(!c||!c.code)return toast('Chưa mở đợt');const lockReq=!!(o&&c.locked&&!isMgr());
  if(!o&&today()>c.close&&!isMgr())return toast('Đợt đã hết hạn nhận đặt');
  const cu=custCode?S.custs.get(custCode):null;
  const d=o?JSON.parse(JSON.stringify(o)):{cust:cu?cu.code:'',custName:cu?cu.name:'',address:cu?cu.address||'':'',loc:cu?cu.address||'':'',from:c.dFrom,to:c.dTo,mode:'even',lines:(c.prods||[]).map(p=>({code:p.code,q:''})),lvl:'c',dep:{amt:''},note:''};
  const mk=canMake()&&!isSale();if(mk&&!d.saleId)d.saleId=d.cust?csDef(d.cust):'';
  (c.prods||[]).forEach(p=>{if(!d.lines.some(l=>l.code===p.code))d.lines.push({code:p.code,q:''})});
  d.lines.sort((a,b)=>(isCfgP(a.code)?0:1)-(isCfgP(b.code)?0:1));if(d.mode==='manual'&&!d.days)d.mode='even';let addOpen=false,lp=0;
  const DR=()=>datesOf(d),dayQ=(dd,k)=>d.days&&d.days[dd]&&d.days[dd][k]!=null?d.days[dd][k]:'';
  const gridC=()=>d.lines.filter(l=>num(l.q)>0||Object.values(d.days||{}).some(x=>num(x&&x[l.code])>0));
  const wd=x=>['CN','T2','T3','T4','T5','T6','T7'][new Date(x+'T00:00:00Z').getUTCDay()];
  const dateH=()=>{const all=[];for(let x=c.dFrom;x<=c.dTo;x=addD(x,1)){all.push(x);if(all.length>40)break}
    const tg=`<div class="tt-chips" style="margin-bottom:6px"><button data-dpk="d" class="${S.dpk!=='a'?'on':''}">Dương lịch</button><button data-dpk="a" class="${S.dpk==='a'?'on':''}" style="${S.dpk==='a'?'background:#b3261e;border-color:#b3261e;color:#fff':''}">Âm lịch</button></div>`;
    if(S.dpk!=='a')return tg+`<div class="fgrid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Giao từ ngày<input type="date" id="eF" value="${d.from}" min="${c.dFrom}" max="${c.dTo}">${S.lun?`<span style="${LSt}">${LUN.n(d.from)}</span>`:''}</label><label class="f">Đến ngày<input type="date" id="eT" value="${d.to}" min="${c.dFrom}" max="${c.dTo}">${S.lun?`<span style="${LSt}">${LUN.n(d.to)}</span>`:''}</label></div>`;
    return tg+`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="card" style="padding:10px 12px"><div class="muted" style="font-size:13px">Giao từ</div><div style="font-size:17px;font-weight:800;color:#b3261e">${LUN.n(d.from)}</div><div class="muted" style="font-size:13px">= ${wd(d.from)} ${dmy(d.from)}</div></div><div class="card" style="padding:10px 12px"><div class="muted" style="font-size:13px">Đến</div><div style="font-size:17px;font-weight:800;color:#b3261e">${LUN.n(d.to)}</div><div class="muted" style="font-size:13px">= ${wd(d.to)} ${dmy(d.to)}</div></div></div>
    <div class="muted" style="font-size:13px;margin:6px 0 4px">${lp?'Bấm ngày âm <b>kết thúc</b>':'Bấm ngày âm <b>bắt đầu</b>'} (lưu theo dương lịch để giao hàng, xưởng, kế toán dùng chung)</div><div class="tt-chips">${all.map(x=>{const on=x>=d.from&&x<=d.to;return `<button data-ad="${x}" style="display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;min-width:64px;${on?'background:#b3261e;border-color:#b3261e;color:#fff':''}"><b>${LUN.s(x).replace(' ÂL','')}</b><span style="font-size:11.5px;font-weight:500">${dm(x)}</span></button>`}).join('')}</div>`};
  const prodH=()=>{const man=d.mode==='manual';return `<div><div class="muted" style="font-size:13px">Sản phẩm dự kiến (tổng cả đợt)${man?' · tổng tự cộng từ từng ngày':''}</div>${d.lines.map((l,i)=>{const x=!isCfgP(l.code);return `<div class="tt-ln" ${x?'style="background:var(--sunk);border-radius:8px;padding-left:6px"':''}><span class="n">${esc(prodOf(l.code).name)}${x?' <span class="chip w" style="font-size:11.5px">thêm</span>':''}</span><input inputmode="decimal" data-q="${i}" value="${l.q===''?'':fm(l.q)}" placeholder="0" ${man?'disabled':''}><span class="u">${esc(prodOf(l.code).unit||'')}</span>${x?`<button class="btn sm ghost" data-rx="${i}" aria-label="Bỏ sản phẩm" style="min-width:40px;min-height:40px">✕</button>`:''}</div>${isBox(l.code)?(()=>{const bx=BOX[l.box]?l.box:'nhua';return `<div class="tt-chips" style="margin:6px 0 8px">${Object.entries(BOX).map(([k,b])=>`<button data-bx="${i}|${k}" class="${bx===k?'on':''}">${b.n.charAt(0).toUpperCase()+b.n.slice(1)} ${b.kg} kg</button>`).join('')}<span class="muted" style="font-size:13px;align-self:center" data-bxk="${i}">${num(l.q)>0?'= <b>'+fm(num(l.q)*BOX[bx].kg)+' kg</b>':''}</span></div>`})():''}`}).join('')}
    ${addOpen?`<div class="card" style="border:2px solid var(--accent);margin-top:8px;padding:10px"><input id="eAq" type="search" placeholder="🔍 Gõ tên hoặc mã sản phẩm" autocomplete="off"><div id="eAr" style="margin-top:6px"></div></div>`:`<button class="btn block" id="eAdd" style="margin-top:8px;border:2px dashed var(--accent);color:var(--accent);background:transparent">＋ Thêm sản phẩm khác</button>`}
    <div class="muted" style="font-size:12.5px;margin-top:4px">Chọn được mọi sản phẩm đang bán trên app (giá theo bảng giá khách khi lên đơn giao). Chuối thêm vào vẫn đẩy sang xưởng theo bảng quy đổi mã; sản phẩm khác (nem, dứa…) không vào xưởng chuối.</div></div>`};
  const gridH=()=>{if(d.mode!=='manual')return '';const C=gridC(),D=DR();if(!C.length)return '<div class="alert w">Nhập tổng sản phẩm trước rồi chọn "Từng ngày" – app chia sẵn từng ngày để sửa.</div>';
    const tot=k=>D.reduce((a,x)=>a+num(dayQ(x,k)),0);
    return `<div class="tt-tb"><table><tr><th>Ngày giao</th>${C.map(l=>`<th style="white-space:normal;min-width:62px;max-width:84px;font-size:12.5px;line-height:1.25">${esc(prodOf(l.code).name)}<br><span class="muted" style="font-weight:500">${esc(prodOf(l.code).unit||'')}</span></th>`).join('')}</tr>${D.map(x=>`<tr><td style="white-space:nowrap"><b>${dm(x)}</b> <span class="muted" style="font-size:12.5px">${wd(x)}</span>${S.lun?`<div style="${LSt}">${LUN.s(x)}</div>`:''}</td>${C.map(l=>`<td><input inputmode="decimal" data-dd="${x}" data-dc="${esc(l.code)}" value="${dayQ(x,l.code)===''?'':fm(dayQ(x,l.code))}" placeholder="–" style="width:58px;padding:6px;text-align:right;font-size:16px;min-height:40px"></td>`).join('')}</tr>`).join('')}<tr style="background:var(--sunk)"><td><b>Tổng</b></td>${C.map(l=>`<td style="text-align:right"><b data-tot="${esc(l.code)}">${fm(tot(l.code))}</b></td>`).join('')}</tr></table></div><div class="muted" style="font-size:12.5px">Nhập số từng ngày; tổng tự cộng. Ngày không giao để trống. Đổi sang “Chia đều” thì app chia lại từ tổng.</div>`};
  const ui=()=>`${lockReq?'<div class="alert w">Kế hoạch đã chốt → thay đổi sẽ gửi Sản xuất duyệt.</div>':''}
  <label class="f">Khách hàng (địa điểm giao)<input id="eCq" value="${esc(d.loc?(locT(d.loc)||d.custName)+(rtP(d.loc)?' ('+rtP(d.loc)+')':''):d.custName?d.custName+' · '+d.cust:'')}" placeholder="Gõ tên điểm giao, tên hoặc mã khách" autocomplete="off" ${o?'disabled':''}></label><div id="eCr"></div><div class="muted" id="eCi" style="font-size:12.5px;margin-top:-6px">${d.cust&&d.loc?esc(d.custName)+' · '+esc(d.cust):''}</div>${mk?`<label class="f" style="border:2px solid var(--accent);border-radius:12px;padding:8px 10px">Sale hưởng doanh số<select id="eS"><option value="">– chọn khách trước –</option>${saleOpts(d.saleId)}</select><span class="muted" style="font-size:12.5px">Tự lấy theo danh mục khách · đổi được (ghi vào lịch sử). Người nhập: ${esc(nameOf(S.me.uid)||'Quản lý')}</span></label>`:''}
  ${dateH()}
  ${prodH()}
  <div><div class="muted" style="font-size:13px;margin-bottom:4px">Cách giao</div><div class="tt-chips">${Object.entries(MODE).map(x=>`<button data-m="${x[0]}" class="${d.mode===x[0]?'on':''}">${x[1]}</button>`).join('')}<button id="eLun" style="${S.lun?'background:#b3261e;border-color:#b3261e;color:#fff':''}">🌙 ${S.lun?'Đang hiện':'Hiện'} ngày âm lịch</button></div></div>
  ${gridH()}
  <div><div class="muted" style="font-size:13px;margin-bottom:4px">Mức chắc chắn</div><div class="tt-chips">${['c','h','d'].map(k=>`<button data-l="${k}" class="${k} ${d.lvl===k?'on':''}">${LV[k]}</button>`).join('')}</div></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Đặt cọc (đ)<input inputmode="numeric" id="eDep" value="${num(d.dep&&d.dep.amt)?fm0(d.dep.amt):''}" placeholder="0" ${d.dep&&d.dep.st==='ok'?'disabled':''}></label><label class="f">Giá<input value="Bảng giá khách" disabled></label></div>
  <label class="f">Ghi chú<input id="eN" value="${esc(d.note||'')}" placeholder="Giao trước 7h, chuối chín vừa…"></label>
  ${lockReq?'<label class="f">Lý do sửa (bắt buộc)<input id="eR" placeholder="Khách mở thêm quầy Tết…"></label>':''}
  <div id="eMsg"></div><button class="btn pri block" id="eSave">${lockReq?'Gửi đề nghị sửa':'Lưu đơn đặt trước'}</button>
  <div class="muted" style="font-size:12.5px">${c.locked?'Kế hoạch đã chốt: sửa phải được Sản xuất duyệt.':'Sửa được đến khi Sản xuất chốt kế hoạch. Sau khi chốt, sửa phải gửi đề nghị để Sản xuất duyệt.'}</div>`;
  const sumDays=()=>{if(d.mode!=='manual')return;const D=new Set(DR());d.lines.forEach(l=>{if(!gridC().includes(l))return;let t=0;for(const x in d.days||{})if(D.has(x))t+=num(d.days[x][l.code]);l.q=t||''})};
  const read=()=>{const es=$('#eS');if(es)d.saleId=es.value;if(d.mode!=='manual')$$('[data-q]').forEach(i=>{d.lines[+i.dataset.q].q=i.value===''?'':num(i.value)});const f=$('#eF'),t=$('#eT');if(f)d.from=f.value;if(t)d.to=t.value;
    $$('[data-dd]').forEach(i=>{const x=i.dataset.dd,k=i.dataset.dc;d.days=d.days||{};d.days[x]=d.days[x]||{};if(i.value==='')delete d.days[x][k];else d.days[x][k]=num(i.value)});sumDays();d.note=$('#eN').value;d.dep=Object.assign({},d.dep,{amt:num($('#eDep').value)})};
  const bind=()=>{$$('[data-m]').forEach(b=>b.onclick=()=>{read();const m=b.dataset.m;if(m==='manual'&&d.mode!=='manual'){const P=plan(Object.assign({},d,{mode:d.mode,days:null,lines:d.lines.filter(l=>num(l.q)>0)}));d.days={};for(const x in P){d.days[x]=Object.assign({},P[x])}}if(m!=='manual'){sumDays();d.days=null}d.mode=m;draw()});
    const lu=$('#eLun');if(lu)lu.onclick=()=>{read();S.lun=!S.lun;try{localStorage.setItem('viba.tetLun',S.lun?'1':'0')}catch(e){}draw()};
    $$('[data-dpk]').forEach(b=>b.onclick=()=>{read();S.dpk=b.dataset.dpk;lp=0;draw()});
    $$('[data-ad]').forEach(b=>b.onclick=()=>{read();const x=b.dataset.ad;if(!lp||x<d.from){d.from=x;d.to=x;lp=1}else{d.to=x;lp=0}sumDays();draw()});
    ['eF','eT'].forEach(id=>{const i=$('#'+id);if(i)i.onchange=()=>{read();draw()}});
    $$('[data-dd]').forEach(i=>i.oninput=()=>{const k=i.dataset.dc,t=DR().reduce((a,x)=>{const j=document.querySelector(`[data-dd="${x}"][data-dc="${k}"]`);return a+(j?num(j.value):0)},0);const b=document.querySelector(`[data-tot="${k}"]`);if(b)b.textContent=fm(t)});
    $$('[data-rx]').forEach(b=>b.onclick=()=>{read();const l=d.lines[+b.dataset.rx];d.lines.splice(+b.dataset.rx,1);if(d.days)for(const x in d.days)delete d.days[x][l.code];draw()});
    const ad=$('#eAdd');if(ad)ad.onclick=()=>{read();addOpen=true;draw();const q=$('#eAq');if(q)q.focus()};
    const aq=$('#eAq');if(aq)aq.oninput=()=>{const q=noAcc(aq.value).trim();if(q.length<2){$('#eAr').innerHTML='';return}const L=[...S.prods.values()].filter(p=>noAcc(p.code+' '+p.name).includes(q)).slice(0,15);
      $('#eAr').innerHTML=L.map(p=>{const has=d.lines.some(l=>l.code===p.code);return `<div class="row tap" data-ap="${esc(p.code)}" style="min-height:44px;${has?'opacity:.5':''}"><div class="grow"><b>${esc(p.name)}</b><div class="muted" style="font-size:12.5px">${esc(p.code)} · ${esc(p.unit||'')}${has?' · đã có trong đơn':''}</div></div></div>`}).join('')||'<div class="muted" style="font-size:13px">Không thấy sản phẩm.</div>';
      $$('[data-ap]').forEach(r=>r.onclick=()=>{const p=S.prods.get(r.dataset.ap);if(!p||d.lines.some(l=>l.code===p.code))return;read();S.xn.set(p.code,{name:p.name,unit:p.unit||''});d.lines.push({code:p.code,q:''});addOpen=false;draw();const i=document.querySelector(`[data-q="${d.lines.length-1}"]`);if(i&&!i.disabled)i.focus()})};$$('[data-l]').forEach(b=>b.onclick=()=>{read();d.lvl=b.dataset.l;draw()});
    $$('[data-bx]').forEach(b=>b.onclick=()=>{read();const [i,k]=b.dataset.bx.split('|');d.lines[+i].box=k;draw()});
    $$('[data-q]').forEach(i=>{const s=document.querySelector(`[data-bxk="${i.dataset.q}"]`);if(s)i.addEventListener('input',()=>{const l=d.lines[+i.dataset.q],v=num(i.value);s.innerHTML=v>0?'= <b>'+fm(v*BOX[BOX[l.box]?l.box:'nhua'].kg)+' kg</b>':''})});
    const q=$('#eCq');if(q&&!o)q.oninput=()=>{const L=custList(q.value);$('#eCr').innerHTML=L.length?'<div class="tt-res">'+L.map((x,i)=>`<div data-c="${i}"><b>${esc(locT(x.loc)||x.c.name)}</b><br><span class="muted" style="font-size:12.5px">${rtChip(x.loc)}${esc(x.c.code)} · ${esc(x.c.name)}</span></div>`).join('')+'</div>':(noAcc(q.value).trim().length>=2?'<div class="muted" style="font-size:13px;margin-top:4px">Không thấy điểm giao nào.</div>':'');
      $$('[data-c]').forEach(b=>b.onclick=()=>{const y=L[+b.dataset.c],x=y.c;const dup=S.ords.find(z=>z.cust===x.code&&z.st!=='cancel'&&noAcc(z.address||'').trim()===noAcc(y.loc||'').trim());if(dup&&!confirm('Điểm giao này đã có đơn đặt trước '+dup.id+'. Vẫn lập thêm?'))return;d.cust=x.code;d.custName=x.name;d.address=y.loc||x.address||'';d.loc=y.loc||'';q.value=(locT(y.loc)||x.name)+(rtP(y.loc)?' ('+rtP(y.loc)+')':'');$('#eCr').innerHTML='';const ci=$('#eCi');if(ci)ci.innerHTML=esc(x.name)+' · '+esc(x.code);if(mk){d.saleId=csDef(x.code);const es=$('#eS');if(es)es.value=d.saleId}})};
    $('#eSave').onclick=async()=>{read();const m=$('#eMsg'),err=t=>m.innerHTML='<div class="alert r">'+esc(t)+'</div>';
      if(!d.cust)return err('Chưa chọn khách hàng.');if(mk&&!d.saleId)return err('Chọn sale hưởng doanh số.');if(!d.from||!d.to||d.to<d.from)return err('Khoảng ngày giao không đúng.');if(d.from<c.dFrom||d.to>c.dTo)return err('Ngày giao phải trong '+dm(c.dFrom)+'–'+dm(c.dTo)+'.');
      let days=null;if(d.mode==='manual'){const D=new Set(DR());days={};for(const x in d.days||{}){if(!D.has(x))continue;const r={};for(const k in d.days[x]){const v=num(d.days[x][k]);if(v>0)r[k]=v}if(Object.keys(r).length)days[x]=r}if(!Object.keys(days).length)return err('Chưa nhập số lượng ngày nào.');sumDays()}
      const L=d.lines.filter(l=>num(l.q)>0).map(l=>{const p=prodOf(l.code),r={code:l.code,q:num(l.q)};if(!isCfgP(l.code)){r.name=p.name;r.unit=p.unit||''}if(isBox(l.code))r.box=BOX[l.box]?l.box:'nhua';return r});if(!L.length)return err('Chưa nhập số lượng sản phẩm nào.');
      if(lockReq){const r=($('#eR').value||'').trim();if(!r)return err('Ghi lý do sửa.');const n=Object.assign({},o,{req:{lines:L,from:d.from,to:d.to,mode:d.mode,days,lvl:d.lvl,note:r,by:S.me.uid,at:Date.now(),st:'pend'},hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Đề nghị sửa: '+L.map(lnT).join(', ')+' · '+r})});$('#eSave').disabled=true;await saveOrd(n,'Đã gửi đề nghị sửa');closeSheet();return}
      const depAmt=Math.round(num(d.dep.amt));const dep=o&&o.dep&&o.dep.st==='ok'?o.dep:(depAmt>0?{amt:depAmt,st:'pend',by:S.me.uid,at:Date.now()}:{amt:0,st:'none'});
      const base={type:'ord',dot:c.code,cust:d.cust,custName:d.custName,address:d.address||'',loc:d.loc||'',from:d.from,to:d.to,mode:d.mode,days,lines:L,lvl:d.lvl,dep,note:(d.note||'').trim(),st:'open'};
      $('#eSave').disabled=true;
      try{if(o){const diff=L.map(lnT).join(', ');const sw=mk&&d.saleId&&d.saleId!==o.saleId;await saveOrd(Object.assign({},o,base,{saleId:sw?d.saleId:o.saleId,hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Sửa: '+diff+' · '+LV[d.lvl]+(sw?' · đổi sale hưởng '+nameOf(o.saleId)+' → '+(d.saleId==='co'?'Sale công ty':nameOf(d.saleId)):'')})}),'Đã lưu');closeSheet();return}
        const sid=mk?d.saleId:S.me.uid;const n=Object.assign(base,{saleId:sid,createdAt:Date.now(),createdBy:S.me.uid,hist:[{t:Date.now(),by:S.me.uid,a:'Lập: '+L.map(lnT).join(', ')+' · '+LV[d.lvl]+(sid!==S.me.uid?' · sale hưởng '+(sid==='co'?'Sale công ty':nameOf(sid)):'')}]});
        let k=S.ords.filter(x=>x.dot===c.code).reduce((a,x)=>Math.max(a,+String(x.id).split('-').pop()||0),0)+1;
        for(let t=0;t<6;t++){const id=c.code+'-'+String(k).padStart(4,'0');try{await S.db.doc('tetord/'+id).create(Object.assign({},n,{id}));toast('✓ Đã lưu '+id);closeSheet();return}catch(e){if(e.code==='exists'){k++;continue}throw e}}throw new Error('không cấp được số')}
      catch(e){$('#eSave').disabled=false;err('Chưa lưu được: '+(e.message||e.code||'lỗi'))}}};
  const draw=()=>{const b=$('#sheet .body');b.innerHTML=ui();bind()};
  sheet(o?(lockReq?'Đề nghị sửa '+o.id:'Sửa '+o.id):'Đơn đặt trước Tết',ui(),bind)}
async function saveOrd(n,msg){try{const x=Object.assign({},n,{updatedAt:Date.now(),updatedBy:S.me.uid});await S.db.doc('tetord/'+n.id).set(x);toast(msg||'Đã lưu')}catch(e){toast('Không lưu được ('+(e.code||e.message||'lỗi')+')');throw e}}
/* ---------- C: tổng hợp ---------- */
function agg(){const w=W(),P={},Dd={},Sl={},B={};const prods=(S.cfg.prods||[]);prods.forEach(p=>P[p.code]={c:0,h:0,d:0,wt:0});
  live().forEach(o=>{(o.lines||[]).forEach(l=>{const x=P[l.code]||(P[l.code]={c:0,h:0,d:0,wt:0});x[o.lvl]+=num(l.q);x.wt+=num(l.q)*w[o.lvl];
      if(isBox(l.code)){const b=boxOf(o,l.code),z=B[l.code]||(B[l.code]={}),y=z[b]||(z[b]={c:0,h:0,d:0,wt:0});y[o.lvl]+=num(l.q);y.wt+=num(l.q)*w[o.lvl]}});
    const pl=plan(o);for(const d in pl)for(const k in pl[d]){const p=prodOf(k),ku=kgU(o,k);if(!ku||!p.type)continue;Dd[d]=Dd[d]||{tieu:0,tay:0};Dd[d][p.type]+=pl[d][k]*ku*w[o.lvl]}
    const s=Sl[o.saleId]||(Sl[o.saleId]={n:0,c:0,t:{},tieu:0,tay:0});s.n++;if(o.lvl==='c')s.c++;(o.lines||[]).forEach(l=>{s.t[l.code]=(s.t[l.code]||0)+num(l.q);const p=prodOf(l.code),ku=kgU(o,l.code);if(p.type&&ku)s[p.type]+=num(l.q)*ku})});
  return {P,Dd,Sl,B}}
function vSum(box){const c=S.cfg,{P,Dd,Sl,B}=agg(),w=W(),L=live();let tieu=0,tay=0;for(const d in Dd){tieu+=Dd[d].tieu;tay+=Dd[d].tay}
  const dep=S.ords.reduce((a,o)=>a+(o.dep&&!o.dep.close?Math.max(0,depOk(o)-depUsed(o)):0),0);const prevT=(c.prods||[]).reduce((a,p)=>a+(p.kg&&p.type==='tieu'?num(p.prev)*p.kg:0),0);
  let h=`<div class="kpis" style="margin-bottom:12px"><div class="kpi"><div class="l">Khách đã đặt trước</div><div class="v">${new Set(L.map(o=>o.cust)).size}</div></div><div class="kpi"><div class="l">Chuối tiêu (quy kg, có trọng số)</div><div class="v">${fm0(tieu)} kg</div></div><div class="kpi"><div class="l">Chuối tây (quy kg, có trọng số)</div><div class="v">${fm0(tay)} kg</div></div>${prevT?`<div class="kpi"><div class="l">So Tết năm trước (chuối tiêu)</div><div class="v">${tieu>=prevT?'+':''}${Math.round((tieu/prevT-1)*100)}%</div></div>`:''}<div class="kpi"><div class="l">Tiền cọc còn giữ (131 dư Có)</div><div class="v">${fm0(dep/1e6)} tr</div></div></div>`;
  h+=`<h3 style="margin:6px 2px">Theo sản phẩm <span class="muted" style="font-size:13px;font-weight:600">· trọng số Chắc chắn ${Math.round(w.c*100)}% · Khả năng cao ${Math.round(w.h*100)}% · Dự tính ${Math.round(w.d*100)}%</span></h3><div class="tt-tb"><table><tr><th>Sản phẩm</th><th>Chắc chắn</th><th>Khả năng cao</th><th>Dự tính</th><th>Dự báo có trọng số</th><th>Tết năm trước</th><th>Năng lực tối đa</th><th>Đánh giá</th></tr>`+
    (c.prods||[]).concat(Object.keys(P).filter(k=>!isCfgP(k)).map(prodOf)).map(p=>{const x=P[p.code]||{c:0,h:0,d:0,wt:0},cap=num(p.cap),over=cap&&x.wt>cap;return `<tr class="${over?'hl':''}"><td>${esc(p.name)} <span class="muted">(${esc(p.unit)})</span></td><td>${fm(x.c)}</td><td>${fm(x.h)}</td><td>${fm(x.d)}</td><td><b>${fm(x.wt)}</b></td><td>${num(p.prev)?fm(p.prev):'–'}</td><td>${cap?fm(cap):'–'}</td><td class="${over?'tt-red':'tt-grn'}">${!cap?'–':over?'Vượt '+fm(x.wt-cap)+' – xem lại':'Đủ'}</td></tr>`+(B[p.code]?Object.keys(BOX).filter(b=>B[p.code][b]).map(b=>{const y=B[p.code][b];return `<tr><td class="muted">↳ ${esc(BOX[b].n)} ${BOX[b].kg} kg</td><td>${fm(y.c)}</td><td>${fm(y.h)}</td><td>${fm(y.d)}</td><td><b>${fm(y.wt)}</b> <span class="muted">= ${fm0(y.wt*BOX[b].kg)} kg</span></td><td></td><td></td><td></td></tr>`}).join(''):'')}).join('')+'</table></div>';
  const D=Object.keys(Dd).sort();if(D.length){const T=S.cfg.types||{tieu:{days:3},tay:{days:2}};
    h+=`<h3 style="margin:14px 2px 6px">Theo ngày giao <span class="muted" style="font-size:13px;font-weight:600">· kg quy đổi, có trọng số</span></h3><div class="tt-tb"><table><tr><th>Ngày giao</th>${D.map(d=>`<th>${dm(d)}${S.lun?`<br><span style="${LSt}">${LUN.s(d)}</span>`:''}</th>`).join('')}</tr><tr><td>Chuối tiêu</td>${D.map(d=>`<td>${fm0(Dd[d].tieu)}</td>`).join('')}</tr><tr><td class="muted">↳ vào phòng ủ (−${T.tieu.days+1} ngày)</td>${D.map(d=>`<td class="muted">${dm(addD(d,-(T.tieu.days+1)))}</td>`).join('')}</tr><tr><td>Chuối tây</td>${D.map(d=>`<td>${fm0(Dd[d].tay)}</td>`).join('')}</tr><tr><td class="muted">↳ vào phòng ủ (−${T.tay.days+1} ngày)</td>${D.map(d=>`<td class="muted">${dm(addD(d,-(T.tay.days+1)))}</td>`).join('')}</tr></table></div>`}
  const SK=Object.keys(Sl);if(SK.length&&!isSale()){const pc=(c.prods||[]).concat(Object.keys(P).filter(k=>!isCfgP(k)).map(prodOf));h+=`<h3 style="margin:14px 2px 6px">Theo sale</h3><div class="tt-tb"><table><tr><th>Sale</th><th>Khách</th>${pc.map(p=>`<th>${esc(p.name)}</th>`).join('')}<th>Tỷ lệ chắc chắn</th></tr>${SK.map(u=>`<tr><td>${esc(nameOf(u))}</td><td>${Sl[u].n}</td>${pc.map(p=>`<td>${fm(Sl[u].t[p.code]||0)}</td>`).join('')}<td>${Math.round(Sl[u].c/Sl[u].n*100)}%</td></tr>`).join('')}</table></div>`}
  h+=`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${isMgr()?(c.locked?'<button class="btn" id="sUn">Mở lại kế hoạch (cho sửa tự do)</button>':'<button class="btn pri" id="sLock">✔ Chốt kế hoạch Tết (khoá sửa tự do)</button>'):''}<button class="btn" id="sXls">⬇ Xuất Excel (CSV)</button></div>`;
  if(canAppr())h+=`<button class="btn pri block" id="sPush" style="margin-top:10px">→ Đẩy sang Kế hoạch xưởng chuối</button><div class="muted" style="font-size:12.5px;margin-top:4px">${S.push&&S.push.at?'Đã đẩy lần trước '+dm(new Date(S.push.at+7*36e5).toISOString().slice(0,10))+' '+new Date(S.push.at+7*36e5).toISOString().slice(11,16)+' ('+esc(nameOf(S.push.by)||'')+') · ':''}Chỉ đơn Chắc chắn.</div>`;
  h+='<div class="muted" style="font-size:12.5px;margin-top:8px">Dự báo tách khỏi đơn bán (kiểu "Demand Planning / S&OP" của ERP lớn): có mức tin cậy, so năng lực, chốt kế hoạch có người chịu trách nhiệm, lưu vết sửa sau khi chốt.</div>';
  box.innerHTML=h;const lk=$('#sLock');if(lk)lk.onclick=async()=>{if(!confirm('Chốt kế hoạch Tết? Sau khi chốt, sale sửa đơn phải gửi đề nghị để Sản xuất duyệt.'))return;await saveCfg(Object.assign({},c,{locked:true,lockedAt:today(),lockedBy:S.me.uid}),'Đã chốt kế hoạch')};
  const sp=$('#sPush');if(sp)sp.onclick=pushSheet;
  const un=$('#sUn');if(un)un.onclick=async()=>{if(!confirm('Mở lại kế hoạch?'))return;await saveCfg(Object.assign({},c,{locked:false}),'Đã mở lại')};
  $('#sXls').onclick=()=>{const pc=(c.prods||[]).concat([...new Set(S.ords.flatMap(o=>(o.lines||[]).map(l=>l.code)))].filter(k=>!isCfgP(k)).map(prodOf));const rows=[['Mã','Khách (địa điểm giao)','Mã khách','Công ty','Sale','Mức','Từ','Đến','Từ (ÂL)','Đến (ÂL)','Cách giao','Cọc','TT cọc'].concat(pc.map(p=>p.name+' ('+p.unit+')')).concat(['Loại thùng','Ghi chú','Trạng thái'])];
    S.ords.forEach(o=>rows.push([o.id,cn(o),o.cust,o.custName,nameOf(o.saleId),LV[o.lvl],o.from,o.to,LUN.s(o.from),LUN.s(o.to),o.mode==='once'?'1 lần':o.mode==='manual'?'từng ngày':'chia đều',num(o.dep&&o.dep.amt),o.dep&&o.dep.st==='ok'?'Đã nhận':o.dep&&num(o.dep.amt)?'Chờ KT':''].concat(pc.map(p=>{const l=(o.lines||[]).find(x=>x.code===p.code);return l?num(l.q):0})).concat([(o.lines||[]).filter(l=>isBox(l.code)&&num(l.q)>0).map(l=>prodOf(l.code).name+': '+BOX[boxOf(o,l.code)].n+' '+BOX[boxOf(o,l.code)].kg+' kg').join('; '),o.note||'',o.st==='cancel'?'Huỷ':''])));
    const csv='\ufeff'+rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Dat_truoc_'+c.code+'_'+today()+'.csv';a.click()}}
/* ---------- v2 – mục 3: đẩy đơn Chắc chắn sang Kế hoạch xưởng chuối (mlog/KH<ngày xuất xưởng>) ---------- */
const xp=id=>(S.xp&&S.xp[id])||{name:XNM0[id]||id,kg:XKG0[id]||1};
const xmap=()=>Object.assign({},XMAP0,(S.cfg&&S.cfg.xmap)||{});
function pushCalc(off){const M=xmap(),A={},skip=new Set();
  S.ords.filter(o=>o.st!=='cancel'&&o.lvl==='c').forEach(o=>{const P=plan(o);for(const d in P)for(const code in P[d]){const q=nv(P[d][code]);if(!(q>0))continue;const pid=M[code];if(!pid){skip.add(code);continue}
    const xd=addD(d,-off),kg=q*(kgU(o,code)||1),nm=cn(o);const k=xd+'|'+pid;const r=A[k]||(A[k]={d:xd,gd:d,p:pid,kg:0,c:{}});r.kg+=kg;r.c[nm]=(r.c[nm]||0)+kg}});
  const R=Object.values(A).map(r=>Object.assign(r,{kg:Math.round(r.kg*1000)/1000,n:Object.keys(r.c).length})).sort((a,b)=>(a.d+a.p).localeCompare(b.d+b.p));return {R,skip:[...skip]}}
function pushSheet(){let off=S.push&&S.push.off!=null?S.push.off:1;const draw=()=>{const {R,skip}=pushCalc(off),M=xmap(),C=S.ords.filter(o=>o.st!=='cancel'&&o.lvl==='c');
    const prev=(S.push&&S.push.rows)||[],pk=r=>r.d+'|'+r.p,PV=new Map(prev.map(r=>[pk(r),r]));let ch=0,del=0;R.forEach(r=>{const o=PV.get(pk(r));if(!o||Math.abs(nv(o.kg)-r.kg)>1e-6)ch++});prev.forEach(o=>{if(!R.some(r=>pk(r)===pk(o)))del++});
    const D=[...new Set(R.map(r=>r.d))];
    return `<div class="alert w">Chỉ đẩy đơn <b>Chắc chắn</b> (${C.length} đơn). Đơn Khả năng cao / Dự tính không sang sản xuất; khi sale đổi đơn lên Chắc chắn, lần đẩy sau tự thêm.</div>
    <div><div class="muted" style="font-size:13px;margin-bottom:4px">Ngày xuất xưởng</div><div class="tt-chips"><button data-off="1" class="${off===1?'on':''}">= ngày giao − 1 (mặc định)</button><button data-off="0" class="${off===0?'on':''}">= ngày giao</button></div></div>
    <div class="muted" style="font-size:13px">Quy đổi mã</div><div class="tt-tb"><table><tr><th>Mã bán hàng</th><th>Mã Xưởng chuối</th></tr>${(S.cfg.prods||[]).map(p=>`<tr><td>${esc(p.code)} ${esc(p.name)} <span class="muted">(${esc(p.unit)})</span></td><td>${M[p.code]?esc(xp(M[p.code]).name)+' <span class="muted">('+esc(M[p.code])+')</span>':'<span class="muted">không thuộc xưởng chuối – bỏ qua</span>'}</td></tr>`).join('')}</table></div>
    <div class="muted" style="font-size:13px">Xem trước – mỗi mã 1 dòng “${esc(TETN)} · ${esc(S.cfg.code)}” mỗi ngày (cộng tất cả khách Chắc chắn)</div>
    <div class="tt-tb"><table><tr><th>Xuất xưởng</th><th>Mã xưởng</th><th>SL</th><th>Số khách</th><th>Giao</th></tr>${R.map(r=>{const p=xp(r.p);return `<tr><td>${dm(r.d)}</td><td>${esc(p.name)}</td><td><b>${fm(p.kg&&p.kg!==1?r.kg/p.kg:r.kg)}</b> ${p.kg&&p.kg!==1?esc(p.u||'gói'):'kg'}</td><td>${r.n}</td><td>${dm(r.gd)}</td></tr>`}).join('')||'<tr><td colspan="5" class="muted">Chưa có đơn Chắc chắn nào.</td></tr>'}</table></div>
    <div class="muted" style="font-size:12.5px">${C.length} đơn Chắc chắn · ${D.length} ngày · ${R.length} dòng${prev.length?' · so lần trước: '+ch+' dòng mới/đổi số, '+del+' dòng xoá':''}. Dòng Tết nhận diện bằng tên “${esc(TETN)} · ${esc(S.cfg.code)}”, đẩy lại chỉ thay các dòng này, không cộng trùng, không đụng dòng khách khác.</div>
    <button class="btn pri block" id="xGo" ${R.length||prev.length?'':'disabled'}>Đẩy sang Kế hoạch xưởng (${R.length} dòng – chỉ Chắc chắn)</button>`};
  const open=()=>sheet('Đẩy sang Kế hoạch xưởng chuối',draw(),()=>{$$('[data-off]').forEach(b=>b.onclick=()=>{off=+b.dataset.off;open()});const g=$('#xGo');if(g)g.onclick=()=>doPush(off,g)});open()}
async function doPush(off,btn){const {R}=pushCalc(off),N=TETN+' · '+S.cfg.code,prev=(S.push&&S.push.rows)||[];const D=[...new Set(R.map(r=>r.d).concat(prev.map(r=>r.d)))].sort();
  if(!confirm('Đẩy '+R.length+' dòng Tết (chỉ đơn Chắc chắn) vào Kế hoạch xưởng chuối của '+D.length+' ngày?'))return;btn.disabled=true;const r3=x=>Math.round(x*1000)/1000,q4=x=>Math.round(x*1e4)/1e4;let ok=0,err=[];
  for(const d of D){try{const g=await S.db.doc('mlog/KH'+d).get();const o=g&&g.exists?JSON.parse(JSON.stringify(g.data())):{kind:'cplan',date:d,q:{},kh:[]};o.kind='cplan';o.date=d;o.q=o.q||{};o.kh=o.kh||[];
      for(const x of o.kh.filter(x=>x.n===N)){const p=xp(x.p);const v=q4(nv(o.q[x.p])-nv(x.kg)/(p.kg||1));if(v>1e-4)o.q[x.p]=v;else delete o.q[x.p]}o.kh=o.kh.filter(x=>x.n!==N);
      for(const r of R.filter(r=>r.d===d)){const p=xp(r.p);o.kh.push({n:N,k:'',p:r.p,kg:r3(r.kg)});o.q[r.p]=q4(nv(o.q[r.p])+r.kg/(p.kg||1))}
      o.by=S.me.uid;o.at=Date.now();await S.db.doc('mlog/KH'+d).set(o);ok++}catch(e){err.push(dm(d))}}
  try{await S.db.doc('tetord/push').set({type:'push',dot:S.cfg.code,off,at:Date.now(),by:S.me.uid,rows:R.map(r=>({d:r.d,gd:r.gd,p:r.p,kg:r3(r.kg),n:r.n,c:Object.entries(r.c).map(([k,v])=>({n:k,kg:r3(v)}))}))})}catch(e){err.push('nhật ký')}
  closeSheet();toast(err.length?'Đã đẩy '+ok+' ngày, lỗi: '+err.join(', '):'Đã đẩy '+R.length+' dòng Tết sang Kế hoạch xưởng ('+ok+' ngày)')}
/* ---------- D: đến hạn giao ---------- */
function vDue(box){const L=live().filter(o=>isSale()?o.saleId===S.me.uid:true);const dd=S.dd||addD(today(),1);
  const rows=[];L.forEach(o=>{const p=plan(o)[dd];if(p&&Object.keys(p).length)rows.push({o,p,done:(deliveredOf(o)[dd]||[])})});
  let h=`<label class="f" style="margin-bottom:10px">Ngày giao<input type="date" id="dD" value="${dd}"><span style="${LSt}">${LUN.n(dd)} (âm lịch)</span></label>`;
  if(!S.cfg.locked)h+='<div class="alert w" style="margin-bottom:10px">Kế hoạch chưa chốt – số dưới là theo đơn đặt trước hiện tại.</div>';
  h+=rows.map(r=>`<div class="tt-it ${r.o.lvl}"><div class="t">${esc(cn(r.o))} <span class="tt-lvl tt-${r.o.lvl}">${LV[r.o.lvl]}</span></div><div class="s">${esc(r.o.id)}${!isSale()?' · '+esc(nameOf(r.o.saleId)):''}${depOk(r.o)?' · 🧧 cọc còn '+fm0(depOk(r.o)-depUsed(r.o))+' đ':''}</div>
    <div style="font-size:14px;margin-top:4px">${Object.keys(r.p).map(k=>esc(prodOf(k).name)+' <b>'+fm(r.p[k])+'</b> '+esc(uN(r.o,k))+(isBox(k)?' ('+fm(r.p[k]*kgU(r.o,k))+' kg)':'')).join(' · ')}</div>
    ${r.done.length?`<div class="alert g" style="margin-top:8px">✓ Đã lên đơn ${r.done.map(x=>esc(x.no||x.id)).join(', ')}</div>`:(r.o.saleId===S.me.uid||isMgr()?`<div style="display:flex;gap:8px;margin-top:8px"><button class="btn pri" style="flex:1" data-go="${esc(r.o.id)}">⇄ Lên đơn giao</button><button class="btn" data-skip="${esc(r.o.id)}">Không giao</button></div>`:'')}</div>`).join('')||'<div class="empty">Không có đơn đặt trước nào giao ngày này.</div>';
  h+='<div class="muted" style="font-size:12.5px;margin-top:8px">“Lên đơn giao” mở form đơn hàng đã điền sẵn khách, sản phẩm, số lượng, ngày giao; giá theo bảng giá khách. Sửa số thực tế rồi bấm Gửi như đơn thường. Tiền cọc đã xác nhận được trừ vào đơn giao (mặc định ở ngày giao cuối), QR và công nợ dùng số còn phải thu.</div>';
  box.innerHTML=h;$('#dD').onchange=e=>{S.dd=e.target.value;render()};
  $$('[data-go]').forEach(b=>b.onclick=()=>{const o=S.ords.find(x=>x.id===b.dataset.go),p=plan(o)[dd];const rem=depOk(o)-depUsed(o),last=Object.keys(plan(o)).sort().filter(d=>!(deliveredOf(o)[d]||[]).length).pop()===dd;
    const dep=rem>0?{id:o.id,rem,last,ref:[o.dep.method,o.dep.ref].filter(Boolean).join(' ')}:null;
    try{localStorage.setItem('viba.tetFill',JSON.stringify({id:o.id,date:dd,cust:o.cust,custName:o.custName,address:o.address||'',lines:Object.keys(p).map(k=>({code:k,name:prodOf(k).name,qty:qtyOut(k,p[k],o)})),note:'Đặt trước Tết '+o.id+Object.keys(p).filter(k=>qtyOut(k,p[k],o)!==p[k]).map(k=>' · '+prodOf(k).name+' '+fm(p[k])+' '+uN(o,k)+' = '+fm(qtyOut(k,p[k],o))+' kg').join(''),dep,at:Date.now()}))}catch(e){}
    location.href=(isMgr()?'quanly.html':'sale.html')+'#t=new&tet=1'});
  $$('[data-skip]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.skip);const r=prompt('Lý do không giao ngày '+dm(dd)+' (Khách huỷ / Dời ngày / Hết hàng…):');if(!r||!r.trim())return;
    const days=Object.assign({},plan(o));delete days[dd];await saveOrd(Object.assign({},o,{mode:'manual',days,hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Không giao '+dm(dd)+': '+r.trim()})}),'Đã ghi không giao '+dm(dd))})}
/* ---------- E: duyệt đề nghị sửa ---------- */
function vReq(box){const L=S.ords.filter(o=>o.req&&o.req.st==='pend'),w=W(),{P}=agg();
  box.innerHTML=L.map(o=>{const r=o.req;const codes=[...new Set((o.lines||[]).map(l=>l.code).concat(r.lines.map(l=>l.code)))];
    return `<div class="card" style="margin-bottom:10px"><div style="font-weight:700">${esc(cn(o))} · ${esc(o.id)}</div><div class="muted" style="font-size:13px">${esc(nameOf(r.by))} đề nghị · ${esc(r.note)}</div>
    <div class="tt-tb" style="margin-top:8px"><table><tr><th>Sản phẩm</th><th>Cũ</th><th>Mới</th><th>Năng lực còn</th></tr>${codes.map(k=>{const a=num(((o.lines||[]).find(l=>l.code===k)||{}).q),b=num((r.lines.find(l=>l.code===k)||{}).q),p=prodOf(k),cap=num(p.cap),wt=(P[k]||{}).wt||0,room=cap?cap-wt:null;
      const ob=boxOf(o,k),nb=boxOf({lines:r.lines},k);return `<tr><td>${esc(p.name)}${isBox(k)?' <span class="muted">('+esc(BOX[ob].n)+(ob!==nb?' → '+esc(BOX[nb].n):'')+')</span>':''}</td><td class="${a!==b?'tt-del':''}">${fm(a)}</td><td class="${a!==b?'tt-add':''}">${fm(b)}</td><td class="${room!=null&&room<(b-a)*w[r.lvl||o.lvl]?'tt-red':''}">${room==null?'–':fm(room)}</td></tr>`}).join('')}</table></div>
    <div class="muted" style="font-size:13px;margin-top:6px">Giao ${dL(r.from)}–${dL(r.to)} · ${MODE[r.mode]||''} · ${LV[r.lvl||o.lvl]}</div>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn pri" style="flex:1" data-ok="${esc(o.id)}">Duyệt</button><button class="btn danger" style="flex:1" data-no="${esc(o.id)}">Không duyệt</button></div></div>`}).join('')||'<div class="empty">Không có đề nghị sửa chờ duyệt.</div>';
  $$('[data-ok]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.ok),r=o.req;if(r.by===S.me.uid&&!isMgr())return toast('Không tự duyệt đề nghị của mình');
    await saveOrd(Object.assign({},o,{lines:r.lines,from:r.from,to:r.to,mode:r.mode,days:r.mode==='manual'?r.days||null:null,lvl:r.lvl||o.lvl,req:Object.assign({},r,{st:'ok',apBy:S.me.uid,apAt:Date.now()}),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Duyệt đề nghị sửa'})}),'Đã duyệt')});
  $$('[data-no]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.no);const why=prompt('Lý do không duyệt (có thể bỏ trống):')??null;if(why===null)return;
    await saveOrd(Object.assign({},o,{req:Object.assign({},o.req,{st:'no',apBy:S.me.uid,apAt:Date.now(),apNote:why}),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Không duyệt đề nghị sửa'+(why?': '+why:'')})}),'Đã trả lại')})}
/* ---------- F: tiền cọc ---------- */
function vDep(box){const c=S.cfg;const L=S.ords.filter(o=>num(o.dep&&o.dep.amt)>0&&(o.st!=='cancel'||depOk(o)));
  const ok=L.filter(o=>o.dep.st==='ok'),pend=L.filter(o=>o.dep.st!=='ok'&&o.st!=='cancel');const s=a=>a.reduce((t,o)=>t+num(o.dep.amt),0);
  const held=o=>o.dep.close?0:Math.max(0,depOk(o)-depUsed(o));const tU=ok.reduce((a,o)=>a+depUsed(o),0),tH=ok.reduce((a,o)=>a+held(o),0);
  let h=`<div class="kpis" style="margin-bottom:12px"><div class="kpi"><div class="l">Đã nhận</div><div class="v">${fm0(s(ok))}</div></div><div class="kpi"><div class="l">Đã trừ vào đơn giao</div><div class="v">${fm0(tU)}</div></div><div class="kpi"><div class="l">Còn giữ (131 dư Có)</div><div class="v">${fm0(tH)}</div></div><div class="kpi"><div class="l">Chờ xác nhận</div><div class="v">${fm0(s(pend))}</div></div></div>`;
  const dv=o=>depUsedL(o).map(x=>esc(x.no||x.id)+' ('+dm(x.date)+')').join('<br>');
  h+=`<div class="tt-tb"><table><tr><th>Khách</th><th>Sale</th><th>Đã nhận</th><th>Đã trừ vào đơn</th><th>Còn giữ</th><th>Đơn trừ cọc</th><th></th></tr>${L.map(o=>{const okk=o.dep.st==='ok',u=depUsed(o),hh=held(o),cx=o.st==='cancel';
    return `<tr class="${cx&&hh?'hl':''}"><td>${esc(cn(o))}<div class="muted" style="font-size:12px">${esc(o.id)}${cx?' · <b class="tt-red">khách huỷ</b>':''}</div></td><td>${esc(nameOf(o.saleId))}</td><td>${okk?fm0(o.dep.amt)+'<div class="muted" style="font-size:12px">'+esc(o.dep.method||'')+(o.dep.ref?' · '+esc(o.dep.ref):'')+'</div>':'<span class="muted">'+fm0(o.dep.amt)+' chờ</span>'}</td><td>${okk?fm0(u):'–'}</td><td><b>${okk?fm0(hh):'–'}</b>${o.dep.close?'<div class="muted" style="font-size:12px">'+(o.dep.close.how==='refund'?'đã hoàn cọc':'giữ cọc (711)')+'</div>':''}</td><td style="text-align:left">${dv(o)||'<span class="muted">–</span>'}</td>
      <td>${!okk?`<button class="btn sm pri" data-dep="${esc(o.id)}">Xác nhận</button>`:cx&&hh&&isMgr()?`<button class="btn sm" data-cl="refund" data-o="${esc(o.id)}">Hoàn cọc</button> <button class="btn sm" data-cl="keep" data-o="${esc(o.id)}">Giữ cọc</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="7" class="muted">Chưa có khoản cọc nào.</td></tr>'}<tr><td><b>Tổng</b></td><td></td><td><b>${fm0(s(ok))}</b></td><td><b>${fm0(tU)}</b></td><td><b>${fm0(tH)}</b></td><td></td><td></td></tr></table></div>`;
  if(ok.some(o=>o.st==='cancel'&&held(o)))h+='<div class="alert w" style="margin-top:8px">Có khách huỷ đơn đặt trước còn giữ cọc → Quản lý chọn <b>Hoàn cọc</b> (lập lệnh chi) hoặc <b>Giữ cọc</b> (thu nhập khác 711, theo thoả thuận).</div>';
  h+='<div class="muted" style="font-size:12.5px;margin-top:8px">Hạch toán MISA: nhận cọc Nợ 1111/1121 – Có 131 (khách trả trước) – <b>không phải doanh thu</b>. Khi trừ vào đơn giao: cùng mã khách nên số dư 131 tự bù trừ, không cần bút toán thêm; ghi “đối trừ cọc” khi đối chiếu công nợ. Tổng <b>Còn giữ</b> phải khớp số dư Có 131 của các khách này.</div>';
  box.innerHTML=h;
  $$('[data-cl]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.o),how=b.dataset.cl,amt=held(o);const r=prompt((how==='refund'?'Hoàn cọc ':'Giữ cọc ')+fm0(amt)+' đ cho '+cn(o)+'. Ghi chú (bắt buộc):');if(!r||!r.trim())return;
    await saveOrd(Object.assign({},o,{dep:Object.assign({},o.dep,{close:{how,amt,note:r.trim(),by:S.me.uid,at:Date.now()}}),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:(how==='refund'?'Quản lý duyệt hoàn cọc ':'Quản lý giữ cọc ')+fm0(amt)+': '+r.trim()})}),how==='refund'?'Đã ghi hoàn cọc – kế toán lập lệnh chi':'Đã ghi giữ cọc')});
  $$('[data-dep]').forEach(b=>b.onclick=()=>{const o=S.ords.find(x=>x.id===b.dataset.dep);
    sheet('Xác nhận cọc',`<div><b>${esc(cn(o))}</b><div class="muted">${esc(o.id)} · ${fm0(o.dep.amt)} đ · ND chuyển khoản: <b>${esc(depNd(o))}</b></div></div><label class="f">Số tiền thực nhận<input id="cA" inputmode="numeric" value="${fm0(o.dep.amt)}"></label>
      <div class="muted" style="font-size:13px">Hình thức</div><div class="tt-chips">${['TM','CK Agribank','CK MB'].map((x,i)=>`<button data-pm="${x}" class="${i===2?'on':''}">${x}</button>`).join('')}</div>
      <label class="f">Mã giao dịch / số phiếu thu<input id="cR" placeholder="FT…"></label><button class="btn pri block" id="cOk">Xác nhận đã nhận cọc</button>`,()=>{let pm='CK MB';$$('[data-pm]').forEach(x=>x.onclick=()=>{pm=x.dataset.pm;$$('[data-pm]').forEach(y=>y.classList.toggle('on',y===x))});
      $('#cOk').onclick=async()=>{const a=Math.round(num($('#cA').value));if(!(a>0))return toast('Nhập số tiền');const r=$('#cR').value.trim();if(pm!=='TM'&&!r)return toast('Nhập mã giao dịch');
        await saveOrd(Object.assign({},o,{dep:Object.assign({},o.dep,{amt:a,st:'ok',method:pm,ref:r,okBy:S.me.uid,okAt:Date.now()}),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Kế toán xác nhận cọc '+fm0(a)+' ('+pm+(r?' '+r:'')+')'})}),'Đã xác nhận cọc');closeSheet()}})})}
/* ---------- ⓪: cài đặt đợt ---------- */
async function saveCfg(n,msg){try{await S.db.doc('tetord/cfg').set(Object.assign({},n,{type:'cfg',updatedAt:Date.now(),updatedBy:S.me.uid}));toast(msg||'Đã lưu')}catch(e){toast('Không lưu được ('+(e.code||'lỗi')+')')}}
function vCfg(box){if(!isMgr())return box.innerHTML='<div class="empty">Chỉ Quản lý.</div>';
  const c=JSON.parse(JSON.stringify(S.cfg&&S.cfg.code?S.cfg:{name:'Tết Đinh Mùi 2027',code:'TET27',open:today(),close:'2027-01-25',dFrom:'2027-01-20',dTo:'2027-02-05',w:{c:100,h:70,d:40},depMin:20,
    prods:[{code:'TP001',name:'Chuối tiêu kg',unit:'kg',cap:'',kg:1,type:'tieu',prev:''},{code:'HH103',name:'Chuối tiêu Plus',unit:'túi',cap:'',kg:0.842,type:'tieu',prev:''},{code:'TP003',name:'Chuối tây kg',unit:'kg',cap:'',kg:1,type:'tay',prev:''}],types:{tieu:{days:3},tay:{days:2}}}));
  const pr=()=>c.prods.map((p,i)=>`<div class="card" style="padding:10px;margin-bottom:8px"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1">${esc(p.name)}</b><span class="muted">${esc(p.code)} · ${esc(p.unit)}</span><button class="btn sm ghost" data-px="${i}">✕</button></div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:6px"><label class="f">Năng lực<input inputmode="decimal" data-pk="${i}|cap" value="${p.cap===''?'':fm(p.cap)}"></label><label class="f">Tết năm trước<input inputmode="decimal" data-pk="${i}|prev" value="${p.prev===''||p.prev==null?'':fm(p.prev)}"></label><label class="f">kg / ĐVT<input inputmode="decimal" data-pk="${i}|kg" value="${p.kg?fm(p.kg):''}"></label><label class="f">Loại<select data-pk="${i}|type"><option value="">khác</option><option value="tieu" ${p.type==='tieu'?'selected':''}>Chuối tiêu</option><option value="tay" ${p.type==='tay'?'selected':''}>Chuối tây</option></select></label></div></div>`).join('');
  box.innerHTML=`<div class="stack" style="max-width:640px"><label class="f">Tên đợt<input id="kN" value="${esc(c.name)}"></label><label class="f">Mã đợt (dùng đánh số đơn)<input id="kC" value="${esc(c.code)}" ${S.cfg&&S.cfg.code&&S.ords.length?'disabled':''}></label>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Nhận đặt từ<input type="date" id="kO" value="${c.open}"></label><label class="f">Hạn chót<input type="date" id="kX" value="${c.close}"></label><label class="f">Giao từ<input type="date" id="kF" value="${c.dFrom}"></label><label class="f">Giao đến<input type="date" id="kT" value="${c.dTo}"></label></div>
  <h3 style="margin:8px 2px 0">Sản phẩm cho đặt</h3><div class="muted" style="font-size:12.5px">Năng lực = tối đa cả đợt theo ĐVT. "kg / ĐVT" để quy đổi chuối ra kg (túi Plus 0,842; Mini 0,64…). "Tết năm trước": Quản lý tự nhập (app chưa có dữ liệu Tết 2026).</div><div id="kP">${pr()}</div>
  <label class="f">＋ Thêm sản phẩm (gõ mã hoặc tên)<input id="kAdd" placeholder="TP001, HH103, dứa…"></label><div id="kAr"></div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"><label class="f">% Chắc chắn<input id="kW1" inputmode="numeric" value="${c.w.c}"></label><label class="f">% Khả năng cao<input id="kW2" inputmode="numeric" value="${c.w.h}"></label><label class="f">% Dự tính<input id="kW3" inputmode="numeric" value="${c.w.d}"></label></div>
  <label class="f">Cọc tối thiểu khách mới (% giá trị dự kiến)<input id="kD" inputmode="numeric" value="${c.depMin}"></label>
  <button class="btn pri block" id="kSave">${S.cfg&&S.cfg.code?'Lưu cài đặt':'Mở đợt cho sale'}</button>
  <div class="muted" style="font-size:12.5px">Sau hạn chót sale không lập đơn mới được. Chốt kế hoạch ở tab Tổng hợp.</div></div>`;
  const rd=()=>{$$('[data-pk]').forEach(i=>{const [k,f]=i.dataset.pk.split('|');c.prods[+k][f]=f==='type'?i.value:(i.value===''?'':num(i.value))})};
  const bindP=()=>{$$('[data-px]').forEach(b=>b.onclick=()=>{rd();c.prods.splice(+b.dataset.px,1);$('#kP').innerHTML=pr();bindP()})};bindP();
  $('#kAdd').oninput=e=>{const q=noAcc(e.target.value);if(q.length<2){$('#kAr').innerHTML='';return}const L=[...S.prods.values()].filter(p=>noAcc(p.code+' '+p.name).includes(q)).slice(0,15);
    $('#kAr').innerHTML='<div class="tt-res">'+L.map(p=>`<div data-ap="${esc(p.code)}"><b>${esc(p.code)}</b> · ${esc(p.name)} <span class="muted">(${esc(p.unit||'')})</span></div>`).join('')+'</div>';
    $$('[data-ap]').forEach(b=>b.onclick=()=>{rd();const p=[...S.prods.values()].find(x=>x.code===b.dataset.ap);if(c.prods.some(x=>x.code===p.code))return;const n=noAcc(p.name);c.prods.push({code:p.code,name:p.name,unit:p.unit||'',cap:'',prev:'',kg:/chuoi/.test(n)&&/kg/.test(noAcc(p.unit))?1:'',type:/chuoi tieu/.test(n)?'tieu':/chuoi tay/.test(n)?'tay':''});$('#kP').innerHTML=pr();bindP();$('#kAdd').value='';$('#kAr').innerHTML=''})};
  $('#kSave').onclick=async()=>{rd();const n=Object.assign({},c,{name:$('#kN').value.trim(),code:$('#kC').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,''),open:$('#kO').value,close:$('#kX').value,dFrom:$('#kF').value,dTo:$('#kT').value,w:{c:num($('#kW1').value),h:num($('#kW2').value),d:num($('#kW3').value)},depMin:num($('#kD').value)});
    if(!n.name||!n.code)return toast('Nhập tên và mã đợt');if(!(n.open<=n.close&&n.dFrom<=n.dTo))return toast('Ngày chưa đúng');if(!n.prods.length)return toast('Chưa có sản phẩm');
    n.prods.forEach(p=>{p.dec=/kg|lit|lít/.test(noAcc(p.unit))?1:0});await saveCfg(n,S.cfg&&S.cfg.code?'Đã lưu cài đặt':'Đã mở đợt '+n.code);S.tab='sum'}}
/* ---------- khởi động ---------- */
async function init(){let c=window.claude;for(let i=0;i<80&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
  if(!(c&&c.use))return $('#view').innerHTML='<div class="alert r">Không kết nối được máy chủ.</div>';
  const db=S.db=await c.use('db');S.me=window.vibaErp&&vibaErp.me();if(!S.me)return $('#view').innerHTML='<div class="alert r">Chưa đăng nhập.</div>';
  const R=()=>{clearTimeout(R.t);R.t=setTimeout(()=>{try{if($('#sheet').hidden||!document.activeElement||!$('#sheet').contains(document.activeElement))render()}catch(e){console.error(e)}},60)};
  try{S.st=(await db.doc('staff/'+S.me.uid).get()).data()||{}}catch(e){}
  db.collection('staff').onSnapshot(s=>{S.staff=new Map(s.docs.map(d=>[d.id,d.data()]));S.st=S.staff.get(S.me.uid)||S.st;R()});
  db.collection('tetord').onSnapshot(s=>{const A=s.docs.map(d=>Object.assign({id:d.id},d.data()));S.cfg=A.find(x=>x.id==='cfg')||null;S.push=A.find(x=>x.id==='push'&&x.type==='push')||null;S.ords=A.filter(x=>x.id!=='cfg'&&x.type==='ord'&&(!S.cfg||x.dot===S.cfg.code)).sort((a,b)=>String(b.id).localeCompare(String(a.id)));S.ords.forEach(o=>(o.lines||[]).forEach(l=>{if(l.name&&!S.xn.has(l.code))S.xn.set(l.code,{name:l.name,unit:l.unit||''})}));S.ready=true;R()});
  db.collection('products').onSnapshot(s=>{S.prods=new Map(s.docs.map(d=>d.data()).filter(p=>p&&p.code&&/^(HH|TP)/i.test(p.code)&&p.active!==false).map(p=>[p.code,p]));R()});
  try{db.doc('mcfg/main').get().then(g=>{const c=g&&g.exists?(g.data()||{}).ch:null;if(c&&Array.isArray(c.prods)){S.xp={};c.prods.forEach(p=>{if(p&&p.id)S.xp[p.id]={name:p.name,kg:nv(p.kg)||1,u:p.u}})}}).catch(()=>{})}catch(e){}
  if(role()!=='sx'){try{db.doc('config/custSale').get().then(g=>{const cd=g&&g.exists?g.data():null;const m=new Map();Object.entries((cd&&cd.by)||{}).forEach(([u,L])=>{const us=String(u).split(',').filter(Boolean);(L||[]).forEach(k=>m.set(String(k).trim(),us))});Object.entries((cd&&cd.pts)||{}).forEach(([k,P])=>{if(m.has(k))return;const us=[];(P||[]).forEach(x=>String(x[1]||'').split(',').forEach(u=>u&&!us.includes(u)&&us.push(u)));if(us.length)m.set(k,us)});S.cs=m}).catch(()=>{})}catch(e){}
    const cs={ind:new Map(),pk:new Map()};const rb=()=>{const m=new Map();[...cs.pk.entries()].sort((a,b)=>a[0].localeCompare(b[0])).forEach(([,arr])=>(arr||[]).forEach(x=>{if(x&&x.code)m.set(x.code,x)}));cs.ind.forEach(x=>{if(x&&x.code)m.set(x.code,x)});S.custs=m};
    db.collection('customers').onSnapshot(s=>{cs.ind=new Map(s.docs.map(d=>[d.id,d.data()]));rb()});db.collection('custpack').onSnapshot(s=>{cs.pk=new Map(s.docs.map(d=>[d.id,(d.data()||{}).items||[]]));rb()});
    try{db.collection('orders').onSnapshot(s=>{S.orders=s.docs.map(d=>Object.assign({id:d.id},d.data()));R()})}catch(e){}}
  setTimeout(()=>{if(!S.ready){S.ready=true;R()}},6000)}
init()})();
