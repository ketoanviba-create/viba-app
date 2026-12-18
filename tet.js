/* VIBA – Đơn đặt trước Tết (tet.js v3, 18/12/2026 – v3: Quản lý lập đơn hộ + Sale hưởng doanh số; v2: QR cọc, trừ cọc vào đơn giao, đẩy đơn Chắc chắn sang Kế hoạch xưởng chuối).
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
const S={db:null,me:null,st:{},staff:new Map(),cfg:null,ords:[],orders:[],prods:new Map(),custs:new Map(),tab:null,flt:'all',ready:false};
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
function prodOf(code){return (S.cfg&&S.cfg.prods||[]).find(p=>p.code===code)||{code,name:code,unit:''}}
function datesOf(o){const out=[];if(!o.from)return out;const to=o.to&&o.to>=o.from?o.to:o.from;for(let d=o.from;d<=to;d=addD(d,1)){out.push(d);if(out.length>60)break}return out}
/* phân bổ theo ngày: {date:{code:q}} */
function plan(o){const P={};const D=datesOf(o);if(!D.length)return P;
  if(o.mode==='manual'&&o.days){for(const d in o.days){P[d]=Object.assign({},o.days[d])}return P}
  if(o.mode==='once'){P[D[0]]={};(o.lines||[]).forEach(l=>{if(num(l.q)>0)P[D[0]][l.code]=num(l.q)});return P}
  D.forEach(d=>P[d]={});(o.lines||[]).forEach(l=>{const q=num(l.q);if(!(q>0))return;const n=D.length,dec=prodOf(l.code).dec?10:1;let left=Math.round(q*dec);
    D.forEach((d,i)=>{const part=i===n-1?left:Math.floor(Math.round(q*dec)/n);left-=part;if(part>0)P[d][l.code]=part/dec})});return P}
const W=()=>{const w=(S.cfg&&S.cfg.w)||{};return {c:(w.c??100)/100,h:(w.h??70)/100,d:(w.d??40)/100}};
const live=()=>S.ords.filter(o=>o.st!=='cancel');
const kgOf=(code,q)=>{const p=prodOf(code);return p.kg?q*p.kg:0};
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
function itemH(o){const P={};(o.lines||[]).forEach(l=>{if(num(l.q)>0)P[l.code]=num(l.q)});const lines=Object.keys(P).map(k=>esc(prodOf(k).name)+' '+fm(P[k])+' '+esc(prodOf(k).unit||'')).join(' · ');
  const dv=Object.keys(deliveredOf(o)).length,nd=Object.keys(plan(o)).length;
  return `<div class="tt-it ${o.st==='cancel'?'x':o.lvl}" data-o="${esc(o.id)}"><div class="t">${esc(o.custName)} <span class="tt-lvl tt-${o.lvl}">${LV[o.lvl]||''}</span>${o.st==='cancel'?' <span class="chip r">Đã huỷ</span>':''}${o.req&&o.req.st==='pend'?' <span class="chip w">Chờ duyệt sửa</span>':''}</div>
  <div class="s">${esc(o.id)} · giao ${dm(o.from)}${o.to&&o.to!==o.from?'–'+dm(o.to):''}${o.dep&&num(o.dep.amt)?' · cọc '+fm0(o.dep.amt)+(o.dep.st==='ok'?' ✓':' (chờ KT)'):''}${canSeeAll()?' · '+esc(nameOf(o.saleId)):''}${dv?' · đã lên đơn '+dv+'/'+nd+' ngày':''}</div><div style="font-size:14px;margin-top:3px">${lines||'<span class="muted">chưa có sản phẩm</span>'}</div></div>`}
function bindItems(){$$('[data-o]').forEach(b=>b.onclick=()=>openOrd(S.ords.find(o=>o.id===b.dataset.o)))}
function totLine(L){const T={};L.filter(o=>o.st!=='cancel').forEach(o=>(o.lines||[]).forEach(l=>T[l.code]=(T[l.code]||0)+num(l.q)));return Object.keys(T).map(k=>esc(prodOf(k).name)+' '+fm(T[k])+' '+esc(prodOf(k).unit||'')).join(' · ')}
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
function vAll(box){const q=S.q||'';const L=S.ords.filter(o=>!q||noAcc(o.custName+' '+o.id+' '+nameOf(o.saleId)).includes(noAcc(q)));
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
    g.fillStyle='#1b6aa5';g.font='bold 34px Arial';g.textAlign='center';g.fillText('VIBA FOOD · Tiền cọc đặt trước Tết',W/2,62);g.fillStyle='#1a2b3c';g.font='26px Arial';g.fillText(o.custName||'',W/2,104);
    g.drawImage(img,110,130,500,500);g.fillStyle='#c0392b';g.font='bold 52px Arial';g.fillText(fm0(a)+' đ',W/2,700);
    g.fillStyle='#1a2b3c';g.font='28px Arial';g.fillText(QB.bank+' · '+QB.acc,W/2,760);g.fillText(QB.name,W/2,802);g.font='bold 30px monospace';g.fillText('ND: '+depNd(o),W/2,856);g.font='22px Arial';g.fillStyle='#5b6b7b';g.fillText('Đơn đặt trước '+o.id,W/2,910);
    const blob=await new Promise(r=>cv.toBlob(r,'image/png'));const file=new File([blob],'QR_coc_'+o.id+'.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'QR cọc '+o.id});
    else{const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=file.name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Đã tải ảnh QR – mở Zalo gửi khách')}}catch(e){if(e&&e.name==='AbortError')return;toast('Không tạo được ảnh QR')}}
function openOrd(o){if(!o)return;const P=plan(o),D=Object.keys(P).sort(),dv=deliveredOf(o),mine=o.saleId===S.me.uid||isMgr();
  let h=`<div><b style="font-size:16px">${esc(o.custName)}</b> <span class="tt-lvl tt-${o.lvl}">${LV[o.lvl]}</span><div class="muted" style="font-size:13px">${esc(o.id)} · sale ${esc(nameOf(o.saleId))}${o.address?' · '+esc(o.address):''}</div></div>`;
  h+=`<div class="tt-tb"><table><tr><th>Ngày giao</th>${(o.lines||[]).map(l=>`<th>${esc(prodOf(l.code).name)}</th>`).join('')}<th>Đơn bán</th></tr>${D.map(d=>`<tr><td>${dm(d)}</td>${(o.lines||[]).map(l=>`<td>${fm(P[d][l.code]||0)}</td>`).join('')}<td>${dv[d]?dv[d].map(x=>esc(x.no||x.id)).join(', '):'<span class="muted">–</span>'}</td></tr>`).join('')}</table></div>`;
  if(o.dep&&num(o.dep.amt)){const used=depUsed(o);h+=`<div class="alert ${o.dep.st==='ok'?'g':'w'}">Cọc ${fm0(o.dep.amt)} đ · ${o.dep.st==='ok'?'kế toán đã xác nhận '+dm(new Date(o.dep.okAt+7*36e5).toISOString().slice(0,10))+(used?' · đã trừ '+fm0(used)+' · còn '+fm0(depOk(o)-used):''):'chờ kế toán xác nhận'}</div>`;
    if(o.dep.st!=='ok'&&o.st!=='cancel'&&window.vibaQR)h+=depQr(o)}
  if(o.note)h+=`<div class="muted">Ghi chú: ${esc(o.note)}</div>`;
  if(o.req&&o.req.st==='pend')h+=`<div class="alert w">Đang chờ duyệt đề nghị sửa (${esc(o.req.note||'')}).</div>`;
  h+=`<div><b>Lịch sử</b>${(o.hist||[]).slice(-8).map(x=>`<div class="tt-log">${dm(new Date(x.t+7*36e5).toISOString().slice(0,10))} ${new Date(x.t+7*36e5).toISOString().slice(11,16)} · ${esc(nameOf(x.by)||x.by)} · ${esc(x.a)}</div>`).join('')}</div>`;
  if(mine&&o.st!=='cancel')h+=`<button class="btn pri block" id="oEd">${S.cfg.locked&&!isMgr()?'✎ Đề nghị sửa (đã chốt kế hoạch)':'✎ Sửa'}</button><button class="btn danger block" id="oCx">Huỷ đơn đặt trước</button>`;
  sheet('Đơn đặt trước',h,()=>{const z=$('#dQrZ');if(z)z.onclick=()=>depQrShare(o);const e=$('#oEd');if(e)e.onclick=()=>{closeSheet();editOrd(o)};const c=$('#oCx');if(c)c.onclick=async()=>{const r=prompt('Lý do huỷ (bắt buộc):');if(!r||!r.trim())return;const n=Object.assign({},o,{st:'cancel',cancelNote:r.trim(),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Huỷ: '+r.trim()})});await saveOrd(n,'Đã huỷ đơn đặt trước');closeSheet()}})}
/* ---------- A: lập / sửa ---------- */
function custList(q){q=noAcc(q).trim();if(q.length<2)return[];const out=[];for(const c of S.custs.values()){if(noAcc(c.name+' '+c.code+' '+(c.address||'')).includes(q)){out.push(c);if(out.length>=30)break}}return out}
function editOrd(o,custCode){const c=S.cfg;if(!c||!c.code)return toast('Chưa mở đợt');const lockReq=!!(o&&c.locked&&!isMgr());
  if(!o&&today()>c.close&&!isMgr())return toast('Đợt đã hết hạn nhận đặt');
  const cu=custCode?S.custs.get(custCode):null;
  const d=o?JSON.parse(JSON.stringify(o)):{cust:cu?cu.code:'',custName:cu?cu.name:'',address:cu?cu.address||'':'',from:c.dFrom,to:c.dTo,mode:'even',lines:(c.prods||[]).map(p=>({code:p.code,q:''})),lvl:'c',dep:{amt:''},note:''};
  const mk=canMake()&&!isSale();if(mk&&!d.saleId)d.saleId=d.cust?csDef(d.cust):'';
  (c.prods||[]).forEach(p=>{if(!d.lines.some(l=>l.code===p.code))d.lines.push({code:p.code,q:''})});
  const ui=()=>`${lockReq?'<div class="alert w">Kế hoạch đã chốt → thay đổi sẽ gửi Sản xuất duyệt.</div>':''}
  <label class="f">Khách hàng<input id="eCq" value="${esc(d.custName?d.custName+' · '+d.cust:'')}" placeholder="Gõ tên hoặc mã khách (≥2 ký tự)" ${o?'disabled':''}></label><div id="eCr"></div>${mk?`<label class="f" style="border:2px solid var(--accent);border-radius:12px;padding:8px 10px">Sale hưởng doanh số<select id="eS"><option value="">– chọn khách trước –</option>${saleOpts(d.saleId)}</select><span class="muted" style="font-size:12.5px">Tự lấy theo danh mục khách · đổi được (ghi vào lịch sử). Người nhập: ${esc(nameOf(S.me.uid)||'Quản lý')}</span></label>`:''}
  <div class="fgrid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Giao từ ngày<input type="date" id="eF" value="${d.from}" min="${c.dFrom}" max="${c.dTo}"></label><label class="f">Đến ngày<input type="date" id="eT" value="${d.to}" min="${c.dFrom}" max="${c.dTo}"></label></div>
  <div><div class="muted" style="font-size:13px;margin-bottom:4px">Cách giao</div><div class="tt-chips">${[['even','Chia đều mỗi ngày'],['once','1 lần (ngày đầu)']].map(x=>`<button data-m="${x[0]}" class="${d.mode===x[0]?'on':''}">${x[1]}</button>`).join('')}</div></div>
  <div><div class="muted" style="font-size:13px">Sản phẩm dự kiến (tổng cả đợt)</div>${d.lines.map((l,i)=>`<div class="tt-ln"><span class="n">${esc(prodOf(l.code).name)}</span><input inputmode="decimal" data-q="${i}" value="${l.q===''?'':fm(l.q)}" placeholder="0"><span class="u">${esc(prodOf(l.code).unit||'')}</span></div>`).join('')}</div>
  <div><div class="muted" style="font-size:13px;margin-bottom:4px">Mức chắc chắn</div><div class="tt-chips">${['c','h','d'].map(k=>`<button data-l="${k}" class="${k} ${d.lvl===k?'on':''}">${LV[k]}</button>`).join('')}</div></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Đặt cọc (đ)<input inputmode="numeric" id="eDep" value="${num(d.dep&&d.dep.amt)?fm0(d.dep.amt):''}" placeholder="0" ${d.dep&&d.dep.st==='ok'?'disabled':''}></label><label class="f">Giá<input value="Bảng giá khách" disabled></label></div>
  <label class="f">Ghi chú<input id="eN" value="${esc(d.note||'')}" placeholder="Giao trước 7h, chuối chín vừa…"></label>
  ${lockReq?'<label class="f">Lý do sửa (bắt buộc)<input id="eR" placeholder="Khách mở thêm quầy Tết…"></label>':''}
  <div id="eMsg"></div><button class="btn pri block" id="eSave">${lockReq?'Gửi đề nghị sửa':'Lưu đơn đặt trước'}</button>
  <div class="muted" style="font-size:12.5px">${c.locked?'Kế hoạch đã chốt: sửa phải được Sản xuất duyệt.':'Sửa được đến khi Sản xuất chốt kế hoạch. Sau khi chốt, sửa phải gửi đề nghị để Sản xuất duyệt.'}</div>`;
  const read=()=>{const es=$('#eS');if(es)d.saleId=es.value;$$('[data-q]').forEach(i=>{d.lines[+i.dataset.q].q=i.value===''?'':num(i.value)});d.from=$('#eF').value;d.to=$('#eT').value;d.note=$('#eN').value;d.dep=Object.assign({},d.dep,{amt:num($('#eDep').value)})};
  const bind=()=>{$$('[data-m]').forEach(b=>b.onclick=()=>{read();d.mode=b.dataset.m;draw()});$$('[data-l]').forEach(b=>b.onclick=()=>{read();d.lvl=b.dataset.l;draw()});
    const q=$('#eCq');if(q&&!o)q.oninput=()=>{const L=custList(q.value);$('#eCr').innerHTML=L.length?'<div class="tt-res">'+L.map(x=>`<div data-c="${esc(x.code)}"><b>${esc(x.name)}</b><br><span class="muted" style="font-size:12.5px">${esc(x.code)}${x.address?' · '+esc(x.address):''}</span></div>`).join('')+'</div>':'';
      $$('[data-c]').forEach(b=>b.onclick=()=>{const x=S.custs.get(b.dataset.c);const dup=S.ords.find(z=>z.cust===x.code&&z.st!=='cancel');if(dup&&!confirm('Khách này đã có đơn đặt trước '+dup.id+'. Vẫn lập thêm?'))return;d.cust=x.code;d.custName=x.name;d.address=x.address||'';q.value=x.name+' · '+x.code;$('#eCr').innerHTML='';if(mk){d.saleId=csDef(x.code);const es=$('#eS');if(es)es.value=d.saleId}})};
    $('#eSave').onclick=async()=>{read();const m=$('#eMsg'),err=t=>m.innerHTML='<div class="alert r">'+esc(t)+'</div>';
      if(!d.cust)return err('Chưa chọn khách hàng.');if(mk&&!d.saleId)return err('Chọn sale hưởng doanh số.');if(!d.from||!d.to||d.to<d.from)return err('Khoảng ngày giao không đúng.');if(d.from<c.dFrom||d.to>c.dTo)return err('Ngày giao phải trong '+dm(c.dFrom)+'–'+dm(c.dTo)+'.');
      const L=d.lines.filter(l=>num(l.q)>0).map(l=>({code:l.code,q:num(l.q)}));if(!L.length)return err('Chưa nhập số lượng sản phẩm nào.');
      if(lockReq){const r=($('#eR').value||'').trim();if(!r)return err('Ghi lý do sửa.');const n=Object.assign({},o,{req:{lines:L,from:d.from,to:d.to,mode:d.mode,lvl:d.lvl,note:r,by:S.me.uid,at:Date.now(),st:'pend'},hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Đề nghị sửa: '+L.map(l=>prodOf(l.code).name+' '+fm(l.q)).join(', ')+' · '+r})});$('#eSave').disabled=true;await saveOrd(n,'Đã gửi đề nghị sửa');closeSheet();return}
      const depAmt=Math.round(num(d.dep.amt));const dep=o&&o.dep&&o.dep.st==='ok'?o.dep:(depAmt>0?{amt:depAmt,st:'pend',by:S.me.uid,at:Date.now()}:{amt:0,st:'none'});
      const base={type:'ord',dot:c.code,cust:d.cust,custName:d.custName,address:d.address||'',from:d.from,to:d.to,mode:d.mode,lines:L,lvl:d.lvl,dep,note:(d.note||'').trim(),st:'open'};
      $('#eSave').disabled=true;
      try{if(o){const diff=L.map(l=>prodOf(l.code).name+' '+fm(l.q)).join(', ');const sw=mk&&d.saleId&&d.saleId!==o.saleId;await saveOrd(Object.assign({},o,base,{saleId:sw?d.saleId:o.saleId,hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Sửa: '+diff+' · '+LV[d.lvl]+(sw?' · đổi sale hưởng '+nameOf(o.saleId)+' → '+(d.saleId==='co'?'Sale công ty':nameOf(d.saleId)):'')})}),'Đã lưu');closeSheet();return}
        const sid=mk?d.saleId:S.me.uid;const n=Object.assign(base,{saleId:sid,createdAt:Date.now(),createdBy:S.me.uid,hist:[{t:Date.now(),by:S.me.uid,a:'Lập: '+L.map(l=>prodOf(l.code).name+' '+fm(l.q)).join(', ')+' · '+LV[d.lvl]+(sid!==S.me.uid?' · sale hưởng '+(sid==='co'?'Sale công ty':nameOf(sid)):'')}]});
        let k=S.ords.filter(x=>x.dot===c.code).reduce((a,x)=>Math.max(a,+String(x.id).split('-').pop()||0),0)+1;
        for(let t=0;t<6;t++){const id=c.code+'-'+String(k).padStart(4,'0');try{await S.db.doc('tetord/'+id).create(Object.assign({},n,{id}));toast('✓ Đã lưu '+id);closeSheet();return}catch(e){if(e.code==='exists'){k++;continue}throw e}}throw new Error('không cấp được số')}
      catch(e){$('#eSave').disabled=false;err('Chưa lưu được: '+(e.message||e.code||'lỗi'))}}};
  const draw=()=>{const b=$('#sheet .body');b.innerHTML=ui();bind()};
  sheet(o?(lockReq?'Đề nghị sửa '+o.id:'Sửa '+o.id):'Đơn đặt trước Tết',ui(),bind)}
async function saveOrd(n,msg){try{const x=Object.assign({},n,{updatedAt:Date.now(),updatedBy:S.me.uid});await S.db.doc('tetord/'+n.id).set(x);toast(msg||'Đã lưu')}catch(e){toast('Không lưu được ('+(e.code||e.message||'lỗi')+')');throw e}}
/* ---------- C: tổng hợp ---------- */
function agg(){const w=W(),P={},Dd={},Sl={};const prods=(S.cfg.prods||[]);prods.forEach(p=>P[p.code]={c:0,h:0,d:0,wt:0});
  live().forEach(o=>{(o.lines||[]).forEach(l=>{const x=P[l.code]||(P[l.code]={c:0,h:0,d:0,wt:0});x[o.lvl]+=num(l.q);x.wt+=num(l.q)*w[o.lvl]});
    const pl=plan(o);for(const d in pl)for(const k in pl[d]){const p=prodOf(k);if(!p.kg||!p.type)continue;Dd[d]=Dd[d]||{tieu:0,tay:0};Dd[d][p.type]+=pl[d][k]*p.kg*w[o.lvl]}
    const s=Sl[o.saleId]||(Sl[o.saleId]={n:0,c:0,t:{},tieu:0,tay:0});s.n++;if(o.lvl==='c')s.c++;(o.lines||[]).forEach(l=>{s.t[l.code]=(s.t[l.code]||0)+num(l.q);const p=prodOf(l.code);if(p.type&&p.kg)s[p.type]+=num(l.q)*p.kg})});
  return {P,Dd,Sl}}
function vSum(box){const c=S.cfg,{P,Dd,Sl}=agg(),w=W(),L=live();let tieu=0,tay=0;for(const d in Dd){tieu+=Dd[d].tieu;tay+=Dd[d].tay}
  const dep=S.ords.reduce((a,o)=>a+(o.dep&&!o.dep.close?Math.max(0,depOk(o)-depUsed(o)):0),0);const prevT=(c.prods||[]).reduce((a,p)=>a+(p.kg&&p.type==='tieu'?num(p.prev)*p.kg:0),0);
  let h=`<div class="kpis" style="margin-bottom:12px"><div class="kpi"><div class="l">Khách đã đặt trước</div><div class="v">${new Set(L.map(o=>o.cust)).size}</div></div><div class="kpi"><div class="l">Chuối tiêu (quy kg, có trọng số)</div><div class="v">${fm0(tieu)} kg</div></div><div class="kpi"><div class="l">Chuối tây (quy kg, có trọng số)</div><div class="v">${fm0(tay)} kg</div></div>${prevT?`<div class="kpi"><div class="l">So Tết năm trước (chuối tiêu)</div><div class="v">${tieu>=prevT?'+':''}${Math.round((tieu/prevT-1)*100)}%</div></div>`:''}<div class="kpi"><div class="l">Tiền cọc còn giữ (131 dư Có)</div><div class="v">${fm0(dep/1e6)} tr</div></div></div>`;
  h+=`<h3 style="margin:6px 2px">Theo sản phẩm <span class="muted" style="font-size:13px;font-weight:600">· trọng số Chắc chắn ${Math.round(w.c*100)}% · Khả năng cao ${Math.round(w.h*100)}% · Dự tính ${Math.round(w.d*100)}%</span></h3><div class="tt-tb"><table><tr><th>Sản phẩm</th><th>Chắc chắn</th><th>Khả năng cao</th><th>Dự tính</th><th>Dự báo có trọng số</th><th>Tết năm trước</th><th>Năng lực tối đa</th><th>Đánh giá</th></tr>`+
    (c.prods||[]).map(p=>{const x=P[p.code]||{c:0,h:0,d:0,wt:0},cap=num(p.cap),over=cap&&x.wt>cap;return `<tr class="${over?'hl':''}"><td>${esc(p.name)} <span class="muted">(${esc(p.unit)})</span></td><td>${fm(x.c)}</td><td>${fm(x.h)}</td><td>${fm(x.d)}</td><td><b>${fm(x.wt)}</b></td><td>${num(p.prev)?fm(p.prev):'–'}</td><td>${cap?fm(cap):'–'}</td><td class="${over?'tt-red':'tt-grn'}">${!cap?'–':over?'Vượt '+fm(x.wt-cap)+' – xem lại':'Đủ'}</td></tr>`}).join('')+'</table></div>';
  const D=Object.keys(Dd).sort();if(D.length){const T=S.cfg.types||{tieu:{days:3},tay:{days:2}};
    h+=`<h3 style="margin:14px 2px 6px">Theo ngày giao <span class="muted" style="font-size:13px;font-weight:600">· kg quy đổi, có trọng số</span></h3><div class="tt-tb"><table><tr><th>Ngày giao</th>${D.map(d=>`<th>${dm(d)}</th>`).join('')}</tr><tr><td>Chuối tiêu</td>${D.map(d=>`<td>${fm0(Dd[d].tieu)}</td>`).join('')}</tr><tr><td class="muted">↳ vào phòng ủ (−${T.tieu.days+1} ngày)</td>${D.map(d=>`<td class="muted">${dm(addD(d,-(T.tieu.days+1)))}</td>`).join('')}</tr><tr><td>Chuối tây</td>${D.map(d=>`<td>${fm0(Dd[d].tay)}</td>`).join('')}</tr><tr><td class="muted">↳ vào phòng ủ (−${T.tay.days+1} ngày)</td>${D.map(d=>`<td class="muted">${dm(addD(d,-(T.tay.days+1)))}</td>`).join('')}</tr></table></div>`}
  const SK=Object.keys(Sl);if(SK.length&&!isSale()){const pc=(c.prods||[]);h+=`<h3 style="margin:14px 2px 6px">Theo sale</h3><div class="tt-tb"><table><tr><th>Sale</th><th>Khách</th>${pc.map(p=>`<th>${esc(p.name)}</th>`).join('')}<th>Tỷ lệ chắc chắn</th></tr>${SK.map(u=>`<tr><td>${esc(nameOf(u))}</td><td>${Sl[u].n}</td>${pc.map(p=>`<td>${fm(Sl[u].t[p.code]||0)}</td>`).join('')}<td>${Math.round(Sl[u].c/Sl[u].n*100)}%</td></tr>`).join('')}</table></div>`}
  h+=`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${isMgr()?(c.locked?'<button class="btn" id="sUn">Mở lại kế hoạch (cho sửa tự do)</button>':'<button class="btn pri" id="sLock">✔ Chốt kế hoạch Tết (khoá sửa tự do)</button>'):''}<button class="btn" id="sXls">⬇ Xuất Excel (CSV)</button></div>`;
  if(canAppr())h+=`<button class="btn pri block" id="sPush" style="margin-top:10px">→ Đẩy sang Kế hoạch xưởng chuối</button><div class="muted" style="font-size:12.5px;margin-top:4px">${S.push&&S.push.at?'Đã đẩy lần trước '+dm(new Date(S.push.at+7*36e5).toISOString().slice(0,10))+' '+new Date(S.push.at+7*36e5).toISOString().slice(11,16)+' ('+esc(nameOf(S.push.by)||'')+') · ':''}Chỉ đơn Chắc chắn.</div>`;
  h+='<div class="muted" style="font-size:12.5px;margin-top:8px">Dự báo tách khỏi đơn bán (kiểu "Demand Planning / S&OP" của ERP lớn): có mức tin cậy, so năng lực, chốt kế hoạch có người chịu trách nhiệm, lưu vết sửa sau khi chốt.</div>';
  box.innerHTML=h;const lk=$('#sLock');if(lk)lk.onclick=async()=>{if(!confirm('Chốt kế hoạch Tết? Sau khi chốt, sale sửa đơn phải gửi đề nghị để Sản xuất duyệt.'))return;await saveCfg(Object.assign({},c,{locked:true,lockedAt:today(),lockedBy:S.me.uid}),'Đã chốt kế hoạch')};
  const sp=$('#sPush');if(sp)sp.onclick=pushSheet;
  const un=$('#sUn');if(un)un.onclick=async()=>{if(!confirm('Mở lại kế hoạch?'))return;await saveCfg(Object.assign({},c,{locked:false}),'Đã mở lại')};
  $('#sXls').onclick=()=>{const pc=c.prods||[];const rows=[['Mã','Khách','Sale','Mức','Từ','Đến','Cách giao','Cọc','TT cọc'].concat(pc.map(p=>p.name+' ('+p.unit+')')).concat(['Ghi chú','Trạng thái'])];
    S.ords.forEach(o=>rows.push([o.id,o.custName,nameOf(o.saleId),LV[o.lvl],o.from,o.to,o.mode==='once'?'1 lần':'chia đều',num(o.dep&&o.dep.amt),o.dep&&o.dep.st==='ok'?'Đã nhận':o.dep&&num(o.dep.amt)?'Chờ KT':''].concat(pc.map(p=>{const l=(o.lines||[]).find(x=>x.code===p.code);return l?num(l.q):0})).concat([o.note||'',o.st==='cancel'?'Huỷ':''])));
    const csv='\ufeff'+rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Dat_truoc_'+c.code+'_'+today()+'.csv';a.click()}}
/* ---------- v2 – mục 3: đẩy đơn Chắc chắn sang Kế hoạch xưởng chuối (mlog/KH<ngày xuất xưởng>) ---------- */
const xp=id=>(S.xp&&S.xp[id])||{name:XNM0[id]||id,kg:XKG0[id]||1};
const xmap=()=>Object.assign({},XMAP0,(S.cfg&&S.cfg.xmap)||{});
function pushCalc(off){const M=xmap(),A={},skip=new Set();
  S.ords.filter(o=>o.st!=='cancel'&&o.lvl==='c').forEach(o=>{const P=plan(o);for(const d in P)for(const code in P[d]){const q=nv(P[d][code]);if(!(q>0))continue;const pid=M[code];if(!pid){skip.add(code);continue}
    const xd=addD(d,-off),pr=prodOf(code),kg=q*(nv(pr.kg)||1);const k=xd+'|'+pid;const r=A[k]||(A[k]={d:xd,gd:d,p:pid,kg:0,c:{}});r.kg+=kg;r.c[o.custName]=(r.c[o.custName]||0)+kg}});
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
  let h=`<label class="f" style="margin-bottom:10px">Ngày giao<input type="date" id="dD" value="${dd}"></label>`;
  if(!S.cfg.locked)h+='<div class="alert w" style="margin-bottom:10px">Kế hoạch chưa chốt – số dưới là theo đơn đặt trước hiện tại.</div>';
  h+=rows.map(r=>`<div class="tt-it ${r.o.lvl}"><div class="t">${esc(r.o.custName)} <span class="tt-lvl tt-${r.o.lvl}">${LV[r.o.lvl]}</span></div><div class="s">${esc(r.o.id)}${!isSale()?' · '+esc(nameOf(r.o.saleId)):''}${depOk(r.o)?' · 🧧 cọc còn '+fm0(depOk(r.o)-depUsed(r.o))+' đ':''}</div>
    <div style="font-size:14px;margin-top:4px">${Object.keys(r.p).map(k=>esc(prodOf(k).name)+' <b>'+fm(r.p[k])+'</b> '+esc(prodOf(k).unit||'')).join(' · ')}</div>
    ${r.done.length?`<div class="alert g" style="margin-top:8px">✓ Đã lên đơn ${r.done.map(x=>esc(x.no||x.id)).join(', ')}</div>`:(r.o.saleId===S.me.uid||isMgr()?`<div style="display:flex;gap:8px;margin-top:8px"><button class="btn pri" style="flex:1" data-go="${esc(r.o.id)}">⇄ Lên đơn giao</button><button class="btn" data-skip="${esc(r.o.id)}">Không giao</button></div>`:'')}</div>`).join('')||'<div class="empty">Không có đơn đặt trước nào giao ngày này.</div>';
  h+='<div class="muted" style="font-size:12.5px;margin-top:8px">“Lên đơn giao” mở form đơn hàng đã điền sẵn khách, sản phẩm, số lượng, ngày giao; giá theo bảng giá khách. Sửa số thực tế rồi bấm Gửi như đơn thường. Tiền cọc đã xác nhận được trừ vào đơn giao (mặc định ở ngày giao cuối), QR và công nợ dùng số còn phải thu.</div>';
  box.innerHTML=h;$('#dD').onchange=e=>{S.dd=e.target.value;render()};
  $$('[data-go]').forEach(b=>b.onclick=()=>{const o=S.ords.find(x=>x.id===b.dataset.go),p=plan(o)[dd];const rem=depOk(o)-depUsed(o),last=Object.keys(plan(o)).sort().filter(d=>!(deliveredOf(o)[d]||[]).length).pop()===dd;
    const dep=rem>0?{id:o.id,rem,last,ref:[o.dep.method,o.dep.ref].filter(Boolean).join(' ')}:null;
    try{localStorage.setItem('viba.tetFill',JSON.stringify({id:o.id,date:dd,cust:o.cust,custName:o.custName,address:o.address||'',lines:Object.keys(p).map(k=>({code:k,name:prodOf(k).name,qty:p[k]})),note:'Đặt trước Tết '+o.id,dep,at:Date.now()}))}catch(e){}
    location.href=(isMgr()?'quanly.html':'sale.html')+'#t=new&tet=1'});
  $$('[data-skip]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.skip);const r=prompt('Lý do không giao ngày '+dm(dd)+' (Khách huỷ / Dời ngày / Hết hàng…):');if(!r||!r.trim())return;
    const days=Object.assign({},plan(o));delete days[dd];await saveOrd(Object.assign({},o,{mode:'manual',days,hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Không giao '+dm(dd)+': '+r.trim()})}),'Đã ghi không giao '+dm(dd))})}
/* ---------- E: duyệt đề nghị sửa ---------- */
function vReq(box){const L=S.ords.filter(o=>o.req&&o.req.st==='pend'),w=W(),{P}=agg();
  box.innerHTML=L.map(o=>{const r=o.req;const codes=[...new Set((o.lines||[]).map(l=>l.code).concat(r.lines.map(l=>l.code)))];
    return `<div class="card" style="margin-bottom:10px"><div style="font-weight:700">${esc(o.custName)} · ${esc(o.id)}</div><div class="muted" style="font-size:13px">${esc(nameOf(r.by))} đề nghị · ${esc(r.note)}</div>
    <div class="tt-tb" style="margin-top:8px"><table><tr><th>Sản phẩm</th><th>Cũ</th><th>Mới</th><th>Năng lực còn</th></tr>${codes.map(k=>{const a=num(((o.lines||[]).find(l=>l.code===k)||{}).q),b=num((r.lines.find(l=>l.code===k)||{}).q),p=prodOf(k),cap=num(p.cap),wt=(P[k]||{}).wt||0,room=cap?cap-wt:null;
      return `<tr><td>${esc(p.name)}</td><td class="${a!==b?'tt-del':''}">${fm(a)}</td><td class="${a!==b?'tt-add':''}">${fm(b)}</td><td class="${room!=null&&room<(b-a)*w[r.lvl||o.lvl]?'tt-red':''}">${room==null?'–':fm(room)}</td></tr>`}).join('')}</table></div>
    <div class="muted" style="font-size:13px;margin-top:6px">Giao ${dm(r.from)}–${dm(r.to)} · ${LV[r.lvl||o.lvl]}</div>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn pri" style="flex:1" data-ok="${esc(o.id)}">Duyệt</button><button class="btn danger" style="flex:1" data-no="${esc(o.id)}">Không duyệt</button></div></div>`}).join('')||'<div class="empty">Không có đề nghị sửa chờ duyệt.</div>';
  $$('[data-ok]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.ok),r=o.req;if(r.by===S.me.uid&&!isMgr())return toast('Không tự duyệt đề nghị của mình');
    await saveOrd(Object.assign({},o,{lines:r.lines,from:r.from,to:r.to,mode:r.mode==='manual'?'even':r.mode,days:null,lvl:r.lvl||o.lvl,req:Object.assign({},r,{st:'ok',apBy:S.me.uid,apAt:Date.now()}),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Duyệt đề nghị sửa'})}),'Đã duyệt')});
  $$('[data-no]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.no);const why=prompt('Lý do không duyệt (có thể bỏ trống):')??null;if(why===null)return;
    await saveOrd(Object.assign({},o,{req:Object.assign({},o.req,{st:'no',apBy:S.me.uid,apAt:Date.now(),apNote:why}),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:'Không duyệt đề nghị sửa'+(why?': '+why:'')})}),'Đã trả lại')})}
/* ---------- F: tiền cọc ---------- */
function vDep(box){const c=S.cfg;const L=S.ords.filter(o=>num(o.dep&&o.dep.amt)>0&&(o.st!=='cancel'||depOk(o)));
  const ok=L.filter(o=>o.dep.st==='ok'),pend=L.filter(o=>o.dep.st!=='ok'&&o.st!=='cancel');const s=a=>a.reduce((t,o)=>t+num(o.dep.amt),0);
  const held=o=>o.dep.close?0:Math.max(0,depOk(o)-depUsed(o));const tU=ok.reduce((a,o)=>a+depUsed(o),0),tH=ok.reduce((a,o)=>a+held(o),0);
  let h=`<div class="kpis" style="margin-bottom:12px"><div class="kpi"><div class="l">Đã nhận</div><div class="v">${fm0(s(ok))}</div></div><div class="kpi"><div class="l">Đã trừ vào đơn giao</div><div class="v">${fm0(tU)}</div></div><div class="kpi"><div class="l">Còn giữ (131 dư Có)</div><div class="v">${fm0(tH)}</div></div><div class="kpi"><div class="l">Chờ xác nhận</div><div class="v">${fm0(s(pend))}</div></div></div>`;
  const dv=o=>depUsedL(o).map(x=>esc(x.no||x.id)+' ('+dm(x.date)+')').join('<br>');
  h+=`<div class="tt-tb"><table><tr><th>Khách</th><th>Sale</th><th>Đã nhận</th><th>Đã trừ vào đơn</th><th>Còn giữ</th><th>Đơn trừ cọc</th><th></th></tr>${L.map(o=>{const okk=o.dep.st==='ok',u=depUsed(o),hh=held(o),cx=o.st==='cancel';
    return `<tr class="${cx&&hh?'hl':''}"><td>${esc(o.custName)}<div class="muted" style="font-size:12px">${esc(o.id)}${cx?' · <b class="tt-red">khách huỷ</b>':''}</div></td><td>${esc(nameOf(o.saleId))}</td><td>${okk?fm0(o.dep.amt)+'<div class="muted" style="font-size:12px">'+esc(o.dep.method||'')+(o.dep.ref?' · '+esc(o.dep.ref):'')+'</div>':'<span class="muted">'+fm0(o.dep.amt)+' chờ</span>'}</td><td>${okk?fm0(u):'–'}</td><td><b>${okk?fm0(hh):'–'}</b>${o.dep.close?'<div class="muted" style="font-size:12px">'+(o.dep.close.how==='refund'?'đã hoàn cọc':'giữ cọc (711)')+'</div>':''}</td><td style="text-align:left">${dv(o)||'<span class="muted">–</span>'}</td>
      <td>${!okk?`<button class="btn sm pri" data-dep="${esc(o.id)}">Xác nhận</button>`:cx&&hh&&isMgr()?`<button class="btn sm" data-cl="refund" data-o="${esc(o.id)}">Hoàn cọc</button> <button class="btn sm" data-cl="keep" data-o="${esc(o.id)}">Giữ cọc</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="7" class="muted">Chưa có khoản cọc nào.</td></tr>'}<tr><td><b>Tổng</b></td><td></td><td><b>${fm0(s(ok))}</b></td><td><b>${fm0(tU)}</b></td><td><b>${fm0(tH)}</b></td><td></td><td></td></tr></table></div>`;
  if(ok.some(o=>o.st==='cancel'&&held(o)))h+='<div class="alert w" style="margin-top:8px">Có khách huỷ đơn đặt trước còn giữ cọc → Quản lý chọn <b>Hoàn cọc</b> (lập lệnh chi) hoặc <b>Giữ cọc</b> (thu nhập khác 711, theo thoả thuận).</div>';
  h+='<div class="muted" style="font-size:12.5px;margin-top:8px">Hạch toán MISA: nhận cọc Nợ 1111/1121 – Có 131 (khách trả trước) – <b>không phải doanh thu</b>. Khi trừ vào đơn giao: cùng mã khách nên số dư 131 tự bù trừ, không cần bút toán thêm; ghi “đối trừ cọc” khi đối chiếu công nợ. Tổng <b>Còn giữ</b> phải khớp số dư Có 131 của các khách này.</div>';
  box.innerHTML=h;
  $$('[data-cl]').forEach(b=>b.onclick=async()=>{const o=S.ords.find(x=>x.id===b.dataset.o),how=b.dataset.cl,amt=held(o);const r=prompt((how==='refund'?'Hoàn cọc ':'Giữ cọc ')+fm0(amt)+' đ cho '+o.custName+'. Ghi chú (bắt buộc):');if(!r||!r.trim())return;
    await saveOrd(Object.assign({},o,{dep:Object.assign({},o.dep,{close:{how,amt,note:r.trim(),by:S.me.uid,at:Date.now()}}),hist:(o.hist||[]).concat({t:Date.now(),by:S.me.uid,a:(how==='refund'?'Quản lý duyệt hoàn cọc ':'Quản lý giữ cọc ')+fm0(amt)+': '+r.trim()})}),how==='refund'?'Đã ghi hoàn cọc – kế toán lập lệnh chi':'Đã ghi giữ cọc')});
  $$('[data-dep]').forEach(b=>b.onclick=()=>{const o=S.ords.find(x=>x.id===b.dataset.dep);
    sheet('Xác nhận cọc',`<div><b>${esc(o.custName)}</b><div class="muted">${esc(o.id)} · ${fm0(o.dep.amt)} đ · ND chuyển khoản: <b>${esc(depNd(o))}</b></div></div><label class="f">Số tiền thực nhận<input id="cA" inputmode="numeric" value="${fm0(o.dep.amt)}"></label>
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
  db.collection('tetord').onSnapshot(s=>{const A=s.docs.map(d=>Object.assign({id:d.id},d.data()));S.cfg=A.find(x=>x.id==='cfg')||null;S.push=A.find(x=>x.id==='push'&&x.type==='push')||null;S.ords=A.filter(x=>x.id!=='cfg'&&x.type==='ord'&&(!S.cfg||x.dot===S.cfg.code)).sort((a,b)=>String(b.id).localeCompare(String(a.id)));S.ready=true;R()});
  db.collection('products').onSnapshot(s=>{S.prods=new Map(s.docs.map(d=>d.data()).filter(p=>p&&p.code&&/^(HH|TP)/i.test(p.code)&&p.active!==false).map(p=>[p.code,p]));R()});
  try{db.doc('mcfg/main').get().then(g=>{const c=g&&g.exists?(g.data()||{}).ch:null;if(c&&Array.isArray(c.prods)){S.xp={};c.prods.forEach(p=>{if(p&&p.id)S.xp[p.id]={name:p.name,kg:nv(p.kg)||1,u:p.u}})}}).catch(()=>{})}catch(e){}
  if(role()!=='sx'){try{db.doc('config/custSale').get().then(g=>{const cd=g&&g.exists?g.data():null;const m=new Map();Object.entries((cd&&cd.by)||{}).forEach(([u,L])=>{const us=String(u).split(',').filter(Boolean);(L||[]).forEach(k=>m.set(String(k).trim(),us))});Object.entries((cd&&cd.pts)||{}).forEach(([k,P])=>{if(m.has(k))return;const us=[];(P||[]).forEach(x=>String(x[1]||'').split(',').forEach(u=>u&&!us.includes(u)&&us.push(u)));if(us.length)m.set(k,us)});S.cs=m}).catch(()=>{})}catch(e){}
    const cs={ind:new Map(),pk:new Map()};const rb=()=>{const m=new Map();[...cs.pk.entries()].sort((a,b)=>a[0].localeCompare(b[0])).forEach(([,arr])=>(arr||[]).forEach(x=>{if(x&&x.code)m.set(x.code,x)}));cs.ind.forEach(x=>{if(x&&x.code)m.set(x.code,x)});S.custs=m};
    db.collection('customers').onSnapshot(s=>{cs.ind=new Map(s.docs.map(d=>[d.id,d.data()]));rb()});db.collection('custpack').onSnapshot(s=>{cs.pk=new Map(s.docs.map(d=>[d.id,(d.data()||{}).items||[]]));rb()});
    try{db.collection('orders').onSnapshot(s=>{S.orders=s.docs.map(d=>Object.assign({id:d.id},d.data()));R()})}catch(e){}}
  setTimeout(()=>{if(!S.ready){S.ready=true;R()}},6000)}
init()})();
