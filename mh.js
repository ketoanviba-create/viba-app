/* mh.js v2 (28/12/2026): bỏ phiếu Sản xuất đã xoá (deleted) khi cộng xưởng xuất. v1 (28/12/2026) – Danh mục mã chuẩn kho (bước 2 đồng bộ xưởng → kho HN → bán)
   - Một mã kho = mã MISA. Chuối: tồn theo KG, kiểm soát theo nhóm (tiêu / tây); hàng Nhà máy: theo gói.
   - Đơn siêu thị giữ mã theo PO (kg) – không đổi mã; app quy đổi kg ở kho.
   - Mã phụ (hỗ trợ / khuyến mại / đổi trả) trỏ về mã gốc, không có tồn riêng.
   - Đọc: products, itemstd, mlog (cxuat / xuat), vouchers (N nội bộ), orders (done).
   - Ghi: itemstd/<MÃ> (chỉ Quản lý – Supabase app_can_write: bảng mới chỉ owner). */
(function(){'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=typeof v==='number'?v:parseFloat(String(v??'').replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const fmt=(x,d=0)=>x==null||!isFinite(x)?'–':(Math.round(x*10**d)/10**d).toLocaleString('vi-VN',{maximumFractionDigits:d});
const U=s=>String(s||'').trim().toUpperCase();
const GRP={tieu:'🍌 Chuối tiêu',tay:'🍌 Chuối tây',nm:'🏭 Nhà máy'};
const RT={hn:'Qua kho HN',mix:'Đa phần qua kho HN',thang:'Giao thẳng từ xưởng'};
/* Danh mục khởi tạo – theo bảng ghép đã chốt 27–28/12/2026 (tài liệu dong-bo-xuong-kho-hn-ma-hang-thiet-ke) */
const T=(c,n,su,k,xc,subs,rt)=>({c,n,grp:'tieu',su,iu:'kg',k,xc,subs:subs||[],rt:rt||'hn'}),Y=(c,n,su,k,xc,subs)=>({c,n,grp:'tay',su,iu:'kg',k,xc,subs:subs||[],rt:'hn'});
const N=(c,n,su,item,g,subs,iu,k)=>({c,n,grp:'nm',su,iu:iu||su,k:k||g/1000,nm:item?[[item,g]]:[],subs:subs||[],rt:'hn'});
const DEF=[
 T('TP001','Chuối tiêu kg','kg',1,['tkg','twin'],['TP002','VT00001','TP0033']),
 T('HH103','Chuối tiêu gói 800g (Plus)','gói',.842,['tplus','tgop'],['TP0061']),
 T('HH102','Chuối tiêu gói 600g (Mini)','gói',.64,['tmini','tgom'],['TP0060']),
 T('TP0067','Chuối tiêu 350g','gói',.38,['t350']),
 T('HH105','Chuối tiêu gói 500g','gói',.5,[]),
 T('HH106','Chuối tiêu gói 700g','gói',.7,[]),
 T('TP0064','Chuối tiêu quả 170g (Circle K)','quả',.17,['tck'],[],'thang'),
 T('TP063','Chuối tiêu quả 110g (bếp trường)','quả',.11,['tbepq','tbep'],[],'mix'),
 T('TP0062','Chuối tiêu quả 120g','quả',.12,[]),
 T('TP024','Chuối tiêu nải','kg',1,['tnai']),
 Y('TP003','Chuối tây kg','kg',1,['ykg','ywin','ybep'],['TP004','TP0036']),
 Y('HH101','Chuối tây gói 700g (Plus)','gói',.762,['yplus'],['TP0059']),
 Y('HH100','Chuối tây gói 600g (Mini)','gói',.593,['ymini'],['TP0058']),
 Y('TP0068','Chuối tây 250g','gói',.25,[]),
 Y('TP0037','Chuối tây nải','kg',1,['ynai']),
 N('TP898','Mía cắt khúc 300g','gói','mia',300,['TP0056']),
 N('TP0051','Dứa bổ miếng 250g','hộp','duam',250,['TP0057']),
 N('TP014','Sấu 300g','gói','sau',300,['TP0032']),
 N('TP012','Sấu 500g','gói','sau',500),
 N('TP011','Sấu 1kg','gói','sau',1000),
 N('TP8960','Sấu 454g','gói','sau',454),
 N('TP069','Khoai sọ 300g','gói','ksq',300),
 N('TP042','Khoai sọ 1kg','gói','ksq',1000,['TP0044']),
 N('TP087','Khoai môn 250g','gói','kmo',250),
 N('TP0035','Sắn 250g','gói','san',250,['TP0063','TP0085']),
 N('TP0670','Sắn 1kg','gói','san',1000),
 N('TP088','Dọc mùng 200g','gói','docm',200),
 N('TP097','Dọc mùng 1kg','gói','docm',1000),
 N('TP107','Bơ 1kg','gói','bo',1000),
 N('TP045','Xoài 1kg','gói','xoai',1000),
 N('TP039','Dâu tây 900g','hộp','daut',900),
 N('TP106','Dâu tây 1kg','hộp','daut',1000),
 N('TP097852','Ớt 100g','gói','ot',100),
 N('TP8986986','Ớt 250g','gói','ot',250),
 N('TP0103','Ớt 1kg','gói','ot',1000),
 N('TP0053','Dứa chín quả (tính kg)','kg','duaquajbo',1000,['TP0065'],'kg',1),
 N('TP072','Khoai sọ 1kg – nhãn Julia','gói',null,1000),
 N('TP073','Khoai môn 1kg – nhãn Julia','gói',null,1000),
 N('TP074','Sắn 1kg – nhãn Julia','gói',null,1000)];
const S={db:null,me:null,PK:{},P:new Map(),I:new Map(),L:[],V:[],O:[],ym:'',q:'',f:'all',ed:null,ready:{}};
function toast(t){const e=$('#toast');if(!e)return;e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2800)}
function ymNow(){const d=new Date(Date.now()+7*3600e3);return d.toISOString().slice(0,7)}
function cat(){/* danh mục hiệu lực = khởi tạo + bản đã lưu (itemstd) */const m=new Map();for(const d of DEF)m.set(d.c,Object.assign({},d,{saved:false}));
  for(const[id,v]of S.I){const c=U(id);m.set(c,Object.assign({},m.get(c)||{c,n:'',grp:'nm',su:'gói',iu:'gói',k:1,subs:[],rt:'hn'},v,{c,saved:true}))}return m}
function calc(C){const ym=S.ym,inM=d=>String(d||'').slice(0,7)===ym,sub=new Map();
  for(const[c,it]of C)for(const s of it.subs||[])sub.set(U(s),c);
  const xcMap=new Map(),nmMap=new Map();for(const[c,it]of C){for(const p of it.xc||[])xcMap.set(p,c);for(const[i,g]of it.nm||[])if(!nmMap.has(i+'|'+g))nmMap.set(i+'|'+g,c)}
  const R=new Map(),r=c=>{if(!R.has(c))R.set(c,{x:0,xt:0,h:0,b:0,bo:0});return R.get(c)};const odd=new Map();
  for(const m of S.L){if(!inM(m.date)||m.huy||m.dest==='huy'||m.deleted)continue;
    if(m.kind==='cxuat')for(const l of m.lines||[]){const c=xcMap.get(l.p);if(!c)continue;/* q = số đơn vị của mã xưởng; kg = l.kg nếu có, không thì q × kg/đv trong danh mục xưởng */const kg=num(l.kg)>0?num(l.kg):num(l.q)*(S.PK[l.p]!=null?S.PK[l.p]:1);if(l.g==='ck'||l.g==='win')r(c).xt+=kg;else if(l.g==='hn'||l.g==='bep')r(c).x+=kg}
    if(m.kind==='xuat'&&m.dest==='hn')for(const l of m.lines||[]){const c=nmMap.get(l.item+'|'+num(l.g));if(c)r(c).x+=num(l.q)}}
  for(const v of S.V){if(v.type!=='N'||!inM(v.date)||!/nội bộ/i.test(v.reason||''))continue;for(const l of v.lines||[]){let c=U(l.code);c=sub.get(c)||c;if(!C.has(c))continue;const it=C.get(c);r(c).h+=it.iu==='kg'&&it.su!=='kg'?num(l.qty)*it.k:num(l.qty)}}
  for(const o of S.O){if(o.status!=='done'||!inM(o.dlvDate||o.date))continue;for(const l of o.lines||[]){const c0=U(l.code),c=sub.get(c0)||c0,q=num(l.qty)-num(l.ret)+num(l.promo);if(!q)continue;
      if(C.has(c)){r(c).b+=q;r(c).bo+=1}else if(c0&&!fee(c0)){const e=odd.get(c0)||{q:0,n:0};e.q+=q;e.n++;odd.set(c0,e)}}}
  return{R,odd}}
function fee(c){/* bỏ dòng phí: phí ship, chi phí vận chuyển (ĐVT chuyến) */for(const p of S.P.values())if(U(p.code)===c)return /chuy[eế]n/i.test(p.unit||'')||/^(ph[ií]|chi ph[ií])\s/i.test(p.name||'');return /^(VT00003|CPVC)/.test(c)}
function pn(c){for(const p of S.P.values())if(U(p.code)===c)return p.name||'';return ''}
function kgOf(it,v){return it.su==='kg'?v:v*it.k}
function render(){const el=$('#mhv');if(!el)return;if(!(S.ready.p&&S.ready.l&&S.ready.v&&S.ready.o&&S.ready.k)){el.innerHTML='<div class="chip">Đang tải danh mục và số liệu tháng…</div>';return}
  const C=cat(),{R,odd}=calc(C),z={x:0,xt:0,h:0,b:0,bo:0};
  const grp={tieu:{x:0,xt:0,h:0,b:0},tay:{x:0,xt:0,h:0,b:0}};
  for(const[c,it]of C){if(!grp[it.grp])continue;const v=R.get(c)||z;grp[it.grp].x+=v.x;grp[it.grp].xt+=v.xt;grp[it.grp].h+=v.h;grp[it.grp].b+=kgOf(it,v.b)}
  const q=U(S.q),rows=[];let cnt={all:0,bad:0,ok:0,miss:0};
  for(const[c,it]of C){const v=R.get(c)||z,has=v.x||v.xt||v.h||v.b,inApp=[...S.P.values()].some(p=>U(p.code)===c);
    let st='';if(it.rt==='thang'&&!v.x)st='thang';else if(it.grp!=='nm')st='grp';else if(!has)st='none';else if(!v.x&&!v.h)st='buy';else{const d=Math.abs(v.x-v.h),base=Math.max(v.x,v.h,1);st=d/base<=.02?'ok':'bad'}
    if(!inApp)st='miss';
    const show=has||!inApp||it.saved;if(!show&&S.f!=='none')continue;
    if(st!=='none'){cnt.all++;if(st==='bad')cnt.bad++;if(st==='ok')cnt.ok++;if(st==='miss')cnt.miss++}
    if(S.f==='bad'&&st!=='bad'||S.f==='ok'&&st!=='ok'||S.f==='miss'&&st!=='miss'||S.f==='none'&&st!=='none')continue;
    if(q&&!U(c+' '+it.n+' '+(it.xc||[]).join(' ')+' '+(it.subs||[]).join(' ')).includes(q))continue;rows.push({c,it,v,st})}
  const LB={bad:['s-r','● Lệch'],ok:['s-g','✓ Khớp'],grp:['s-x','Theo nhóm kg'],thang:['s-x','○ Giao thẳng'],none:['s-x','Không phát sinh'],buy:['s-x','Không nhập nội bộ'],miss:['s-v','● Chưa có trên app']};
  const card=({c,it,v,st})=>{const kgItem=it.grp!=='nm',ap=x=>kgItem&&it.su!=='kg'?`${fmt(x,0)} kg <small>≈ ${fmt(x/it.k)} ${esc(it.su)}</small>`:fmt(x,kgItem?0:0);
    const xs=it.rt==='thang'&&!v.x?`${fmt(v.xt)} kg`:ap(v.x),hs=it.rt==='thang'&&!v.x?'–':ap(v.h),bs=kgItem&&it.su!=='kg'?`${fmt(v.b)} ${esc(it.su)} <small>≈ ${fmt(v.b*it.k)} kg</small>`:fmt(v.b,kgItem?0:0);
    const pct=it.grp==='nm'&&v.x&&st==='bad'?` · HN nhập ${fmt(v.h/v.x*100)}%`:'';
    return `<div class="mh-c ${st}" data-ed="${esc(c)}"><div class="mh-l1"><b>${esc(c)}</b><span class="mh-nm">${esc(it.n)}</span><span class="mh-st ${LB[st][0]}">${LB[st][1]}</span></div>
     <div class="mh-sub">Bán theo ${esc(it.su)}${it.su!=='kg'&&it.k?` · ${fmt(it.k,3)} kg/${esc(it.su)}`:''} · tồn theo ${it.grp==='nm'?esc(it.iu):'kg'} · ${RT[it.rt]||''}${(it.xc||[]).length?` · xưởng: ${esc(it.xc.join(', '))}`:''}${(it.subs||[]).length?` · mã phụ: ${esc(it.subs.join(', '))}`:''}${pct}${v.xt&&!(it.rt==='thang'&&!v.x)?` · <b>giao thẳng từ xưởng ${fmt(v.xt)} kg</b> (Winmart, Circle K)`:''}</div>
     <div class="mh-n"><div><span>${it.rt==='thang'&&!v.x?'Xưởng giao thẳng':'Xưởng → HN'}</span><b>${xs}</b></div><div><span>Kho HN nhập</span><b class="${v.x&&!v.h&&it.rt!=='thang'?'bad':''}">${hs}</b></div><div><span>Đã giao</span><b>${bs}</b></div></div></div>`};
  const gcard=k=>{const g=grp[k],d=g.x?((g.h-g.x)/g.x*100):0,bad=Math.abs(d)>5;
    return `<div class="mh-g ${bad?'bad':'ok'}"><div class="mh-l1"><b>${GRP[k]} – tổng kg cả nhóm</b><span class="mh-st ${bad?'s-r':'s-g'}">${bad?'● Lệch '+fmt(d,0)+'%':'✓ Trong 5%'}</span></div>
     <div class="mh-n"><div><span>Xưởng → HN</span><b>${fmt(g.x)} kg</b></div><div><span>Kho HN nhập</span><b>${fmt(g.h)} kg</b></div><div><span>Đã giao (quy kg)</span><b>${fmt(g.b)} kg</b></div></div>
     <div class="mh-sub">Xưởng giao thẳng (Winmart, Circle K): <b>${fmt(g.xt)} kg</b> · đã giao trừ giao thẳng ≈ <b>${fmt(Math.max(g.b-g.xt,0))} kg</b>. Đơn siêu thị giữ mã kg theo PO nên so theo cả nhóm bằng kg; số từng mã gói chỉ để tham khảo.</div></div>`};
  const mo=[];{const d=new Date(Date.now()+7*3600e3);for(let i=0;i<4;i++){const x=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-i,1));mo.push(x.toISOString().slice(0,7))}}
  let h=`<h1 class="mh-h1">Danh mục mã chuẩn kho</h1><div class="mh-lab">Một mã kho = mã MISA. Chuối tồn theo kg theo nhóm, hàng Nhà máy theo gói. Mã phụ (hỗ trợ, khuyến mại, đổi trả) trừ vào mã gốc. "Đã giao" gồm cả hàng hỗ trợ.</div>
   <div class="mh-bar"><input id="mhq" placeholder="🔍 Tìm mã, tên, tên bên xưởng…" value="${esc(S.q)}"><select id="mhym">${mo.map(m=>`<option value="${m}" ${m===S.ym?'selected':''}>${m.slice(5)}/${m.slice(0,4)}</option>`).join('')}</select></div>
   <div class="mh-flt">${[['all','Tất cả',cnt.all],['bad','🔴 Lệch',cnt.bad],['ok','🟢 Khớp',cnt.ok],['miss','🟡 Chưa có trên app',cnt.miss],['none','Không phát sinh','']].map(([k,t,n])=>`<button class="${S.f===k?'on':''}" data-mf="${k}">${t}${n!==''?`<b>${n}</b>`:''}</button>`).join('')}</div>`;
  for(const k of ['tieu','tay','nm']){const L=rows.filter(r=>r.it.grp===k);if(!L.length&&!(k!=='nm'&&S.f==='all'))continue;h+=`<div class="mh-gh">${GRP[k]}</div>`;if(k!=='nm'&&(S.f==='all'||S.f==='bad'))h+=gcard(k);h+=L.map(card).join('')}
  const od=[...odd].sort((a,b)=>b[1].q-a[1].q);
  if(od.length&&(S.f==='all'||S.f==='miss'))h+=`<div class="mh-gh">⚠ Mã có bán trong tháng, chưa vào danh mục chuẩn (hàng mua ngoài hoặc mã ghi sai) (${od.length})</div><div class="mh-c"><div class="mh-sub" style="margin:0">${od.map(([c,e])=>`<span class="mh-ch">${esc(c)}${pn(c)?' '+esc(pn(c)):''} · ${fmt(e.q,1)}</span>`).join('')}</div><div class="mh-sub">Bấm ＋ để thêm mã vào danh mục, hoặc khai báo làm mã phụ của mã gốc.</div><button class="mh-btn2" data-ed="__new">＋ Thêm mã</button></div>`;
  el.innerHTML=h;
  $('#mhq').oninput=e=>{S.q=e.target.value;const p=e.target.selectionStart;render();const i=$('#mhq');i.focus();i.setSelectionRange(p,p)};
  $('#mhym').onchange=e=>{S.ym=e.target.value;render()};
  el.querySelectorAll('[data-mf]').forEach(b=>b.onclick=()=>{S.f=b.dataset.mf;render()});
  el.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>edit(b.dataset.ed))}
function edit(c){const C=cat(),it=c==='__new'?{c:'',n:'',grp:'nm',su:'gói',iu:'gói',k:1,xc:[],subs:[],rt:'hn',smp:[]}:C.get(c);if(!it)return;S.ed=c;
  const p=[...S.P.values()].find(x=>U(x.code)===it.c);const smp=(it.smp||[]).slice(-6).reverse();
  const box=document.createElement('div');box.className='mh-sh';box.innerHTML=`<div class="mh-sb"><div class="mh-l1" style="margin-bottom:6px"><b style="font-size:17px">${c==='__new'?'Thêm mã chuẩn':esc(it.c)+' · '+esc(it.n||(p&&p.name)||'')}</b><button class="mh-x" data-x>✕</button></div>
   <div class="mh-sub" style="margin:0 0 10px">${p?'Tên trên app: '+esc(p.name)+' · ĐVT '+esc(p.unit||''):'<span style="color:var(--bad)">Mã chưa có trong danh mục sản phẩm app</span>'}</div>
   ${c==='__new'?`<label>Mã kho (= mã MISA)<input id="e_c" autocapitalize="characters"></label>`:''}
   <label>Tên mã chuẩn<input id="e_n" value="${esc(it.n)}"></label>
   <div class="mh-2"><label>Nhóm tồn<select id="e_g">${Object.entries({tieu:'Chuối tiêu (kg)',tay:'Chuối tây (kg)',nm:'Nhà máy / mã riêng'}).map(([k,t])=>`<option value="${k}" ${it.grp===k?'selected':''}>${t}</option>`).join('')}</select></label>
   <label>Đơn vị bán<select id="e_su">${['kg','gói','hộp','quả','thùng'].map(u=>`<option ${it.su===u?'selected':''}>${u}</option>`).join('')}</select></label></div>
   <div class="mh-2"><label>kg trung bình / 1 đơn vị bán<input id="e_k" inputmode="decimal" value="${String(it.k??'').replace('.',',')}"></label>
   <label>Đường đi<select id="e_rt">${Object.entries(RT).map(([k,t])=>`<option value="${k}" ${it.rt===k?'selected':''}>${t}</option>`).join('')}</select></label></div>
   <label>Mã bên Xưởng chuối (cách nhau dấu phẩy)<input id="e_xc" value="${esc((it.xc||[]).join(', '))}"></label>
   <label>Mã phụ trỏ về mã này – hỗ trợ, khuyến mại, đổi trả (cách nhau dấu phẩy)<input id="e_sub" autocapitalize="characters" value="${esc((it.subs||[]).join(', '))}"></label>
   <div class="mh-gh" style="margin-top:12px">⚖ Lịch sử cân mẫu kg/đơn vị</div>
   ${smp.length?`<table class="mh-tb"><tr><th>Ngày</th><th>kg/đv</th><th>Người cân</th></tr>${smp.map(s=>`<tr><td>${esc(String(s.d).split('-').reverse().slice(0,2).join('/'))}</td><td>${fmt(s.k,3)}</td><td>${esc(s.by||'')}</td></tr>`).join('')}</table>`:'<div class="mh-sub">Chưa có lần cân mẫu. Hệ số đang lấy theo danh mục xưởng.</div>'}
   <div class="mh-2"><label>Cân mẫu mới – kg/đv<input id="e_sk" inputmode="decimal" placeholder="vd 0,85"></label><label>Ngày cân<input id="e_sd" type="date" value="${new Date(Date.now()+7*3600e3).toISOString().slice(0,10)}"></label></div>
   <div class="mh-sub">Nhập cân mẫu thì hệ số kg/đv đổi theo lần cân mới nhất khi bấm Lưu.</div>
   <button class="mh-btn" data-sv>Lưu mã</button></div>`;
  document.body.appendChild(box);const close=()=>{box.remove();S.ed=null};box.onclick=e=>{if(e.target===box||e.target.closest('[data-x]'))close()};
  box.querySelector('[data-sv]').onclick=async()=>{const g=id=>box.querySelector('#'+id),list=s=>String(s||'').split(/[,;\s]+/).map(x=>x.trim()).filter(Boolean);
    const code=c==='__new'?U(g('e_c').value):it.c;if(!/^[A-Z0-9][A-Z0-9_.-]{1,30}$/.test(code))return toast('Mã kho không hợp lệ');if(c==='__new'&&C.has(code))return toast('Mã đã có trong danh mục');
    let k=num(g('e_k').value);const sk=num(g('e_sk').value),smp=(it.smp||[]).slice();
    if(sk){if(sk<=0||sk>50)return toast('Số cân mẫu không hợp lệ');smp.push({d:g('e_sd').value,k:sk,by:(S.me&&S.me.name)||'',at:Date.now()});k=sk}
    if(!(k>0))return toast('Nhập kg trung bình / đơn vị');
    const subs=list(g('e_sub').value).map(U).filter(x=>x!==code);for(const s of subs){for(const[c2,o]of C)if(c2!==code&&((o.subs||[]).map(U).includes(s)||c2===s))return toast(s+' đang thuộc / là mã '+c2)}
    const xc=list(g('e_xc').value);for(const x of xc)for(const[c2,o]of C)if(c2!==code&&(o.xc||[]).includes(x))return toast('Mã xưởng '+x+' đang ghép với '+c2);
    const grpV=g('e_g').value,su=g('e_su').value;
    const d={n:g('e_n').value.trim(),grp:grpV,su,iu:grpV==='nm'?su:'kg',k,xc,nm:it.nm||[],subs,rt:g('e_rt').value,smp,by:(S.me&&S.me.uid)||'',at:Date.now()};
    try{await S.db.doc('itemstd/'+code).set(d);S.I.set(code,d);toast('✓ Đã lưu '+code);close();render()}catch(e){toast('Chưa lưu được: '+(e.message||'lỗi mạng'))}}}
async function init(){let c=window.claude;for(let i=0;i<80&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
  const el=$('#mhv');if(!(c&&c.use)){if(el)el.innerHTML='<div class="alert r">Không kết nối được máy chủ dữ liệu.</div>';return}
  S.db=await c.use('db');for(let i=0;i<80&&!(window.vibaErp&&vibaErp.me());i++)await new Promise(r=>setTimeout(r,100));S.me=window.vibaErp&&vibaErp.me();
  if(!S.me||!S.me.owner){if(el)el.innerHTML='<div class="alert r">Trang này chỉ dành cho Quản lý / Giám đốc.</div>';return}
  S.ym=ymNow();render();const on=(col,f,k)=>S.db.collection(col).onSnapshot(s=>{f(s.docs);S.ready[k]=1;render()});
  S.db.doc('mcfg/main').get().then(d=>{const p=((d.data()||{}).ch||{}).prods||[];(Array.isArray(p)?p:Object.entries(p).map(([id,x])=>Object.assign({id},x))).forEach(x=>{if(x&&x.id)S.PK[x.id]=num(x.kg)||1});S.ready.k=1;render()}).catch(()=>{S.ready.k=1;render()});
  on('products',D=>{S.P=new Map(D.map(d=>[d.id,d.data()]))},'p');on('itemstd',D=>{S.I=new Map(D.map(d=>[d.id,d.data()]))},'i');
  on('mlog',D=>{S.L=D.map(d=>d.data()).filter(m=>m.kind==='cxuat'||m.kind==='xuat')},'l');
  on('vouchers',D=>{S.V=D.map(d=>d.data()).filter(v=>v.type==='N')},'v');on('orders',D=>{S.O=D.map(d=>d.data()).filter(o=>o.status==='done')},'o')}
window.vibaMH={init,DEF,_S:S};
init()})();
