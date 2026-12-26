/* VIBA – Sale đi tuyến (tuyen.js v1, 26/12/2026). Người dùng duyệt mẫu Mau_sale_di_tuyen.png 14:45; ngưỡng khoảng cách 100 m (15:00).
   Dữ liệu: ảnh mặt tiền cửa hàng sale chụp khi "Đi thị trường" (Supabase ccl/<ngày>_<wid>.fv[] qua hàm tuyen_api – chỉ Quản lý, KTT).
   Toạ độ cửa hàng đã duyệt: config/fvGeo {items:{<mã KH>:{lat,lng,acc,src:{wid,t},by,at}}} – Quản lý duyệt từ vị trí lần chụp đầu. */
(function(){'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vn=()=>new Date(Date.now()+7*36e5),today=()=>vn().toISOString().slice(0,10);
const addD=(d,k)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10)};
const dm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const hm=t=>new Date(+t+7*36e5).toISOString().slice(11,16);
const dur=ms=>{const m=Math.round(ms/60000);return m<60?m+' phút':Math.floor(m/60)+'g'+String(m%60).padStart(2,'0')};
const MAXD=100;/* mét – người dùng chốt 26/12 15:00 */
const DRIVE='https://drive.google.com/drive/folders/1qQ7jHiP59ODBPHRHW85Qaybx9Izq6OBV';
const S={date:today(),rows:null,err:'',sel:null,geo:{},orders:[],staff:[],me:null,st:{},db:null,ph:new Map()};
const role=()=>S.me&&S.me.owner?'admin':(S.st.role||'');
const canSee=()=>['admin','ketoantt'].includes(role());
const canGeo=()=>role()==='admin';
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2600)};
function dist(a,b){const R=6371000,r=x=>x*Math.PI/180,dl=r(b.lat-a.lat),dn=r(b.lng-a.lng),h=Math.sin(dl/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(dn/2)**2;return Math.round(2*R*Math.asin(Math.sqrt(h)))}
const gOf=c=>c&&S.geo[c]&&isFinite(S.geo[c].lat)?S.geo[c]:null;
/* khoảng cách so với toạ độ đã duyệt; chưa có → dùng dist sale lúc chụp (theo địa chỉ) nếu có */
function chk(e){const g=gOf(e.cust);if(g){const d=dist({lat:+e.lat,lng:+e.lng},g);return {d,far:d>MAXD,src:'duyệt'}}if(e.dist!=null&&e.dist!=='null'&&isFinite(+e.dist))return {d:+e.dist,far:+e.dist>MAXD,src:'địa chỉ'};return null}
async function load(){S.rows=null;S.err='';render();try{const r=await vibaSb.rpc('tuyen_api',{fn:'days',a:{from:S.date,to:S.date}});S.rows=r.rows||[]}catch(e){S.err=String(e.message||e).replace(/^.*invalid_argument:\s*/,'')}render()}
const saleUid=row=>{const ph=String(row.wid||'').replace(/^w/,'');const s=S.staff.find(x=>String(x.phone||'').replace(/\D/g,'')===ph);return s?s.id:null};
/* đơn tại các cửa hàng đã ghé: đơn tạo trong ngày đó hoặc giao ngày đó (mọi sale) */
const cDay=t=>t?new Date(+t+7*36e5).toISOString().slice(0,10):'';
function ordersAt(row){const C=new Set((row.fv||[]).map(e=>e.cust).filter(Boolean));return S.orders.filter(o=>C.has(o.cust)&&!o.deleted&&o.status!=='cancel'&&(o.date===row.date||cDay(o.createdAt)===row.date))}
function sum(row){const F=(row.fv||[]).slice().sort((a,b)=>a.t-b.t),n=F.length,cs=new Set(F.map(e=>e.cust||e.cn)).size;const C=F.map(chk);return {F,n,cs,t0:n?F[0].t:null,t1:n?F[n-1].t:null,far:C.filter(c=>c&&c.far).length,nogeo:C.filter(c=>!c).length,ord:ordersAt(row)}}
function viewDay(v){const R=S.rows;
 const nav=`<div class="tu-nav"><button class="btn sm" id="dP">‹</button><input type="date" id="dD" value="${S.date}"><button class="btn sm" id="dN">›</button><button class="btn sm" id="dT">Hôm nay</button></div>`;
 if(S.err)return v.innerHTML=nav+`<div class="alert r" style="margin-top:10px">${esc(S.err)}</div>`;
 if(!R)return v.innerHTML=nav+'<div class="empty">Đang tải…</div>';
 const go=R.filter(r=>(r.fv||[]).length),no=R.filter(r=>!(r.fv||[]).length);const X=go.map(r=>[r,sum(r)]);
 const tot=X.reduce((s,[,x])=>s+x.n,0),far=X.reduce((s,[,x])=>s+x.far,0),ng=X.reduce((s,[,x])=>s+x.nogeo,0);
 v.innerHTML=nav+`<div class="tu-kpi"><div>Sale đi tuyến<b>${go.length}</b></div><div>Cửa hàng<b>${tot}</b></div><div>Quá ${MAXD} m<b style="${far?'color:var(--bad)':''}">${far}</b></div></div>
 <div class="tu-card">${X.map(([r,x])=>`<div class="tu-row" data-r="${esc(r.id)}"><div style="flex:1"><div class="t">${esc(r.name)}</div><div class="s">${x.n} ảnh · ${x.cs} cửa hàng · ${hm(x.t0)} → ${hm(x.t1)} (${dur(x.t1-x.t0)})${x.ord.length?' · '+x.ord.length+' đơn':''}</div></div>${x.far?`<span class="tu-c r">${x.far} quá ${MAXD} m</span>`:''}<span class="tu-lk">Xem ›</span></div>`).join('')||'<div class="empty">Ngày này chưa có sale chụp ảnh cửa hàng.</div>'}</div>
 ${ng?`<div class="alert w" style="margin-top:8px">⚠ ${ng}/${tot} ảnh chưa so được khoảng cách: cửa hàng chưa có toạ độ. Mở từng sale → <b>Duyệt toạ độ</b> (lấy vị trí lần chụp đầu) để lần sau app tự so ${MAXD} m.</div>`:''}
 ${no.length?`<div class="sec">Đăng ký đi thị trường nhưng chưa chụp ảnh (${no.length})</div><div class="tu-card">${no.map(r=>`<div class="tu-row"><div class="t">${esc(r.name)}</div></div>`).join('')}</div>`:''}
 <div class="tu-btns"><button class="btn" id="mX">⬇ Excel tháng ${S.date.slice(5,7)}</button><a class="btn" href="${DRIVE}" target="_blank" rel="noopener">📁 Ảnh gốc trên Drive</a></div>`;
 bindNav();$$('[data-r]').forEach(el=>el.onclick=()=>{S.sel=el.dataset.r;render();scrollTo(0,0)});$('#mX').onclick=xlsMonth}
function bindNav(){const g=d=>{S.date=d;S.sel=null;load()};$('#dP').onclick=()=>g(addD(S.date,-1));$('#dN').onclick=()=>g(addD(S.date,1));$('#dT').onclick=()=>g(today());$('#dD').onchange=e=>e.target.value&&g(e.target.value)}
function viewSale(v){const r=(S.rows||[]).find(x=>x.id===S.sel);if(!r){S.sel=null;return viewDay(v)}const x=sum(r);
 const pts=x.F.filter(e=>isFinite(+e.lat)).map(e=>(+e.lat)+','+(+e.lng));
 v.innerHTML=`<button class="btn sm" id="bk">‹ Danh sách ${dm(r.date)}</button><h1 class="big" style="margin:8px 0 4px">${esc(r.name)}</h1><div class="s">${dm(r.date)}/${r.date.slice(0,4)}</div>
 <div class="tu-kpi"><div>Cửa hàng<b>${x.cs}</b></div><div>Giờ đầu → cuối<b style="font-size:15px">${hm(x.t0)} → ${hm(x.t1)}</b></div><div>Đơn tại các điểm<b>${x.ord.length}</b></div></div>
 <div class="tu-card">${x.F.map((e,i)=>{const c=chk(e),g=gOf(e.cust),gap=i?`<div class="tu-gap">⋮ ${dur(e.t-x.F[i-1].t)}</div>`:'';const od=x.ord.filter(o=>o.cust===e.cust).length;
  const tag=c?`<span class="tu-c ${c.far?'r':'g'}">${c.d} m${c.far?' – quá '+MAXD+' m':''}${c.src==='địa chỉ'?' (theo địa chỉ)':''}</span>`:'<span class="tu-c">chưa có toạ độ cửa hàng</span>';
  return gap+`<div class="tu-vi"><div class="tu-th" data-ph="${esc(e.ph)}">📷</div><div style="flex:1;min-width:0"><div class="t">${hm(e.t)} · ${esc(e.cn||'(chưa chọn cửa hàng)')}</div><div class="s">${esc(e.cust||'')}${e.acc?' · GPS ±'+e.acc+' m':''}${od?' · '+od+' đơn':''}</div>${tag}
  ${!g&&e.cust&&canGeo()?`<button class="btn sm" data-geo="${i}" style="margin-top:6px;max-width:100%;white-space:normal">📍 Duyệt toạ độ từ ảnh này</button>`:''}${g&&canGeo()?`<button class="btn sm" data-ungeo="${esc(e.cust)}" style="margin-top:6px">Bỏ toạ độ đã duyệt</button>`:''}</div></div>`}).join('')}</div>
 <div class="tu-btns">${pts.length?`<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/${pts.slice(0,10).join('/')}">🗺 Xem trên bản đồ</a>`:''}<a class="btn" href="${DRIVE}" target="_blank" rel="noopener">📁 Ảnh gốc trên Drive</a></div>
 <div class="tiny muted" style="margin:8px 2px">Khoảng cách so với toạ độ cửa hàng đã duyệt; quá ${MAXD} m tô đỏ. Toạ độ chỉ Quản lý duyệt – nên duyệt ảnh có GPS ±${'\u2264'}30 m.</div>`;
 $('#bk').onclick=()=>{S.sel=null;render();scrollTo(0,0)};
 $$('[data-geo]').forEach(b=>b.onclick=()=>geoSet(x.F[+b.dataset.geo],r));$$('[data-ungeo]').forEach(b=>b.onclick=()=>geoDel(b.dataset.ungeo));
 loadPhotos()}
async function loadPhotos(){await Promise.all($$('[data-ph]').map(async el=>{const id=el.dataset.ph;if(!id)return;try{let d=S.ph.get(id);if(!d){const g=await S.db.doc('photos/'+id).get();d=g.exists&&g.data()?g.data().data:null;if(d)S.ph.set(id,d)}if(d&&document.body.contains(el)){el.innerHTML=`<img src="${d}" alt="">`;el.onclick=()=>zoom(d)}}catch(e){}}))}
function zoom(d){const z=$('#zoom');z.innerHTML=`<img src="${d}">`;z.hidden=false;z.onclick=()=>z.hidden=true}
async function geoSet(e,r){const acc=+e.acc||0;if(!confirm(`Lấy vị trí ảnh ${hm(e.t)} làm toạ độ của "${e.cn}"?${acc>30?'\nGPS ảnh này sai số ±'+acc+' m – nên chọn ảnh chính xác hơn.':''}\nTừ nay ảnh chụp cách điểm này quá ${MAXD} m sẽ tô đỏ.`))return;
 const g=await S.db.doc('config/fvGeo').get(),d=(g.exists&&g.data())||{},it=Object.assign({},d.items||{});it[e.cust]={lat:+e.lat,lng:+e.lng,acc,cn:e.cn,src:{wid:r.wid,date:r.date,t:e.t},by:S.me.uid,at:Date.now()};
 try{await S.db.doc('config/fvGeo').set(Object.assign({},d,{items:it}));S.geo=it;toast('✓ Đã duyệt toạ độ '+e.cn);render()}catch(x){toast('Lỗi: '+(x.message||x))}}
async function geoDel(c){if(!confirm('Bỏ toạ độ đã duyệt của cửa hàng này?'))return;const g=await S.db.doc('config/fvGeo').get(),d=(g.exists&&g.data())||{},it=Object.assign({},d.items||{});delete it[c];try{await S.db.doc('config/fvGeo').set(Object.assign({},d,{items:it}));S.geo=it;toast('✓ Đã bỏ');render()}catch(x){toast('Lỗi: '+(x.message||x))}}
async function xlsMonth(){const m=S.date.slice(0,7),from=m+'-01',to=addD(addD(m+'-01',32).slice(0,7)+'-01',-1);toast('Đang tải tháng '+m.slice(5)+'…');
 try{const r=await vibaSb.rpc('tuyen_api',{fn:'days',a:{from,to}});const rows=[['Ngay','Sale','Gio chup','Ma KH','Cua hang','Khoang cach (m)','Qua '+MAXD+' m','GPS sai so (m)','Lat','Lng']];
  for(const x of r.rows||[])for(const e of (x.fv||[]).slice().sort((a,b)=>a.t-b.t)){const c=chk(e);rows.push([x.date,x.name,hm(e.t),e.cust||'',e.cn||'',c?c.d:'',c&&c.far?'Co':'',e.acc||'',e.lat,e.lng])}
  const csv='\ufeff'+rows.map(a=>a.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='sale-di-tuyen-'+m+'.csv';a.click()}catch(e){toast('Lỗi: '+String(e.message||e))}}
function render(){const v=$('#view');if(!S.me)return;if(!canSee())return v.innerHTML='<div class="alert r">Trang Sale đi tuyến dành cho Quản lý và Kế toán trưởng.</div>';S.sel?viewSale(v):viewDay(v)}
async function init(){let c=window.claude;for(let i=0;i<80&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
 if(!(c&&c.use))return $('#view').innerHTML='<div class="alert r">Không kết nối được máy chủ.</div>';
 const db=S.db=await c.use('db');S.me=window.vibaErp&&vibaErp.me();if(!S.me)return $('#view').innerHTML='<div class="alert r">Chưa đăng nhập.</div>';
 try{S.st=(await db.doc('staff/'+S.me.uid).get()).data()||{}}catch(e){}
 if(!canSee())return render();
 try{db.doc('config/fvGeo').onSnapshot(g=>{S.geo=(g&&g.exists&&g.data()&&g.data().items)||{};if(S.rows)render()})}catch(e){}
 try{db.collection('staff').onSnapshot(s=>{S.staff=s.docs.map(d=>Object.assign({id:d.id},d.data()))})}catch(e){}
 try{db.collection('orders').onSnapshot(s=>{S.orders=s.docs.map(d=>Object.assign({id:d.id},d.data()));if(S.rows)render()})}catch(e){}
 load()}
window.__tu={S};
init()})();
