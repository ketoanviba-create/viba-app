/* VIBA – Hồ sơ · Giấy tờ (hoso.js v5 21/12/2026: tạm gửi email bằng hộp thư của sale (mailto) thay email công ty; v4 21/12/2026: chống gửi trùng khi mạng chậm (mã yêu cầu rid); v3 21/12/2026: "📤 Gửi cho khách" – chọn riêng/nhiều giấy, gửi theo bộ, link có hạn 7 ngày + dấu chìm, kênh Zalo/Messenger/Email công ty/ứng dụng khác/chép link (mẫu duyệt 09:05 21/12); v2 21/12/2026: lượt gửi → hosolog, quyền đọc/ghi siết ở máy chủ, kiểm nghiệm không thời hạn; v1, 19/12/2026 – mẫu 1 "Hồ sơ – Giấy tờ" người dùng duyệt 19/12)
   - Danh mục giấy tờ công ty, chứng nhận, công bố, phiếu kiểm nghiệm: hạn, cảnh báo 90/60/30/7 ngày + quá hạn
   - Gia hạn tạo phiên bản mới, giữ bản cũ (kiểm toán); nhật ký ai sửa / gửi cho ai
   - Gửi bộ hồ sơ cho khách: chặn giấy quá hạn, tạo nội dung kèm link Drive, ghi nhật ký
   - Dữ liệu: collection `hoso` (mỗi giấy 1 doc). Sửa: Quản lý (owner), vai trò admin, ketoantt. Xem: + ketoan, sale. */
(function(){
"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const vn=()=>new Date(Date.now()+7*36e5),today=()=>vn().toISOString().slice(0,10);
const dmy=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const days=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/864e5);
const addM=(d,m)=>{const x=new Date(d+'T00:00:00Z');x.setUTCMonth(x.getUTCMonth()+m);return x.toISOString().slice(0,10)};
const noAcc=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const S={db:null,me:null,st:{},staff:new Map(),docs:[],hl:[],f:'need',q:'',ready:false,sel:false,pick:new Set()};
const CAT={phaply:'Pháp lý',attp:'ATTP',chungnhan:'Chứng nhận',congbo:'Công bố SP',kiemnghiem:'Kiểm nghiệm'};
const OWN=['Kế toán trưởng','Giám đốc','CEO','Quản lý'];
const role=()=>S.me&&S.me.owner?'admin':(S.st.role||'');
const canEdit=()=>!!(S.me&&S.me.owner)||['admin','ketoantt'].includes(role());
const canSee=()=>canEdit()||['ketoan','sale'].includes(role());
const who=()=>(S.staff.get(S.me.uid)||{}).name||S.st.name||(S.me.owner?'Quản lý':'');
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,3200)}
/* tình trạng hạn */
function stOf(d){if(d.st==='old')return{k:'old',t:'Hết hiệu lực',c:'p-x',n:1e9};if(!d.exp)return{k:'ok',t:'Không thời hạn',c:'p-g',n:1e8};
  const n=days(d.exp,today());if(n<0)return{k:'over',t:'Quá hạn '+(-n)+' ngày',c:'p-r',n};if(n<=30)return{k:'soon',t:'còn '+n+' ngày',c:'p-o',n};
  if(n<=90)return{k:'mid',t:'còn '+n+' ngày',c:'p-y',n};return{k:'ok',t:'Hiệu lực',c:'p-g',n}}
function sheet(title,html,bind){const s=$('#sheet');s.innerHTML=`<div class="pane"><div class="bar"><button class="btn sm ghost" id="shX" aria-label="Đóng">✕</button><h3>${esc(title)}</h3><span style="width:40px"></span></div><div class="body">${html}</div></div>`;s.hidden=false;document.body.style.overflow='hidden';$('#shX').onclick=closeSheet;s.onclick=e=>{if(e.target===s)closeSheet()};bind&&bind(s)}
function closeSheet(){const s=$('#sheet');s.hidden=true;s.innerHTML='';document.body.style.overflow='';try{render()}catch(e){}}
const live=()=>S.docs.filter(d=>d.st!=='old');
function render(){const v=$('#view');if(!S.me)return;
  if(!canSee()){v.innerHTML='<div class="alert w">Mục Hồ sơ – Giấy tờ chỉ dành cho Quản lý, Kế toán và Sale.</div>';return}
  if(!S.ready){v.innerHTML='<div class="chip">Đang tải…</div>';return}
  const L=live(),c={over:0,soon:0,mid:0,ok:0};L.forEach(d=>c[stOf(d).k]++);
  let h=`<div class="hs-top"><h2>📁 Hồ sơ – Giấy tờ</h2><span style="display:flex;gap:6px"><button class="btn sm${S.sel?' pri':''}" id="hSel">${S.sel?'✓ Đang chọn':'☑ Chọn'}</button>${canEdit()&&!S.sel?'<button class="btn sm pri" id="hAdd">＋ Thêm</button>':''}</span></div>`;
  if(c.over||c.soon)h+=`<div class="alert ${c.over?'r':'w'}" style="margin-bottom:10px">${c.over?`<b>${c.over} giấy đã quá hạn</b> – không gửi khách được. `:''}${c.soon?`<b>${c.soon} giấy hết hạn trong 30 ngày</b> – cần gia hạn.`:''}</div>`;
  h+=`<div class="hs-kg"><button class="hs-k r" data-f="over"><span>Đã quá hạn</span><b>${c.over}</b><i>không gửi khách được</i></button><button class="hs-k o" data-f="soon"><span>Hết hạn ≤ 30 ngày</span><b>${c.soon}</b><i>cần gia hạn ngay</i></button><button class="hs-k" data-f="mid"><span>31–90 ngày</span><b>${c.mid}</b><i>chuẩn bị hồ sơ</i></button><button class="hs-k g" data-f="all"><span>Còn hiệu lực</span><b>${c.ok}</b><i>tổng ${L.length} hồ sơ</i></button></div>`;
  h+=`<input class="hs-q" id="hQ" type="search" placeholder="🔍 Tìm giấy tờ, sản phẩm, số hiệu" value="${esc(S.q)}">`;
  const need=L.filter(d=>['over','soon','mid'].includes(stOf(d).k)).length;
  const chips=[['need','Cần xử lý · '+need],['all','Tất cả · '+L.length]].concat(Object.entries(CAT).map(([k,t])=>[k,t+' · '+L.filter(d=>d.cat===k).length])).concat([['old','Lưu trữ · '+S.docs.filter(d=>d.st==='old').length]]);
  h+=`<div class="hs-chips">${chips.map(x=>`<button data-f="${x[0]}" class="${S.f===x[0]?'on':''}">${esc(x[1])}</button>`).join('')}</div>`;
  let F=S.f==='old'?S.docs.filter(d=>d.st==='old'):L.filter(d=>S.f==='all'?1:S.f==='need'?['over','soon','mid'].includes(stOf(d).k):['over','soon','mid'].includes(S.f)?stOf(d).k===S.f:d.cat===S.f);
  if(S.q){const q=noAcc(S.q);F=F.filter(d=>noAcc([d.name,d.no,d.product,d.issuer,d.scope].join(' ')).includes(q))}
  F.sort((a,b)=>stOf(a).n-stOf(b).n||String(a.name).localeCompare(String(b.name),'vi'));
  h+=F.length?`<div class="hs-list">${F.map(d=>{const s=stOf(d),no=!sendable(d);return S.sel?`<label class="hs-row ck${no?' off':''}"><input type="checkbox" data-pk="${esc(d.id)}" ${S.pick.has(d.id)?'checked':''} ${no?'disabled':''}><div class="g"><b>${esc(d.name)}</b><div class="s">${esc(CAT[d.cat]||'')}${d.exp?' · hết hạn '+dmy(d.exp):' · không thời hạn'}</div></div><span class="hs-pill ${no?'p-x':s.c}">${no?esc(whyNo(d)):'OK'}</span></label>`:`<div class="hs-row" data-id="${esc(d.id)}"><div class="g"><b>${esc(d.name)}</b><div class="s">${esc(CAT[d.cat]||'')}${d.exp?' · hết hạn '+dmy(d.exp):''}${d.prog&&s.k!=='ok'?' · <span style="color:var(--accent)">'+esc(d.prog.t)+'</span>':''}</div></div><span class="hs-pill ${s.c}">${esc(s.t)}</span></div>`}).join('')}</div>`:`<div class="empty">${S.f==='need'?'Không có giấy nào cần xử lý. ✓':'Không có hồ sơ.'}</div>`;
  if(!S.sel)h+=`<button class="btn pri block" id="hSend" style="margin-top:12px">📤 Gửi hồ sơ cho khách</button>`;
  h+=`<div class="hs-note">Cảnh báo ở mốc 90 / 60 / 30 / 7 ngày và khi quá hạn. Phiếu kiểm nghiệm không thời hạn. Giấy quá hạn không chọn gửi được. Người phụ trách gia hạn: ${OWN.join(', ')}.</div>`;
  if(S.sel)h+=`<div style="height:70px"></div><div class="hs-bar"><span style="flex:1"><b>${S.pick.size} giấy</b> đã chọn<br><button class="lnk" id="hClr">Bỏ chọn tất cả</button></span><button class="btn pri" id="hGo" ${S.pick.size?'':'disabled'}>📤 Gửi ${S.pick.size} giấy cho khách</button></div>`;
  v.innerHTML=h;
  $$('[data-f]').forEach(b=>b.onclick=()=>{S.f=b.dataset.f;render()});
  const q=$('#hQ');q.oninput=()=>{S.q=q.value;clearTimeout(q.t);q.t=setTimeout(()=>{render();const n=$('#hQ');n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)};
  $$('[data-id]').forEach(r=>r.onclick=()=>openDoc(S.docs.find(x=>x.id===r.dataset.id)));
  $$('#view [data-pk]').forEach(c=>c.onchange=()=>{c.checked?S.pick.add(c.dataset.pk):S.pick.delete(c.dataset.pk);render()});
  $('#hSel').onclick=()=>{S.sel=!S.sel;render()};const a=$('#hAdd');if(a)a.onclick=()=>editDoc(null);
  const sb=$('#hSend');if(sb)sb.onclick=()=>sendSet();const cl=$('#hClr');if(cl)cl.onclick=()=>{S.pick.clear();render()};
  const go=$('#hGo');if(go)go.onclick=()=>{if(S.pick.size)sendSet('self',[...S.pick])}}
/* v3: giấy gửi được – còn hiệu lực, không quá hạn, cho phép gửi khách, có file */
const fidOf=d=>d.fileId||((String(d.file||'').match(/\/d\/([A-Za-z0-9_-]{20,})/)||[])[1]||'');
function whyNo(d){if(d.st==='old')return'Hết hiệu lực';if(stOf(d).k==='over')return'Quá hạn – chặn';if(d.send===false)return'Không gửi khách';if(!fidOf(d))return'Chưa có file';return''}
const sendable=d=>!whyNo(d);
function row(k,v){return v?`<tr><td>${k}</td><td>${v}</td></tr>`:''}
function openDoc(d){if(!d)return;const s=stOf(d);
  let h=`<div class="card hs-d"><div class="t">${esc(d.name)}</div><div style="margin-top:6px"><span class="hs-pill ${s.c}">${esc(s.t)}${d.exp?' · hết hạn '+dmy(d.exp):''}</span></div>
  <table class="hs-tb">${row('Loại',esc(CAT[d.cat]||''))}${row('Sản phẩm',esc(d.product))}${row('Số hiệu',esc(d.no))}${row('Cơ quan cấp',esc(d.issuer))}${row('Ngày cấp',dmy(d.issued))}${row('Hiệu lực đến',d.exp?dmy(d.exp)+(d.expRule?' <span class="muted">('+esc(d.expRule)+')</span>':''):'Không thời hạn')}${row('Phạm vi',esc(d.scope))}${row('Người phụ trách',esc(d.owner))}${row('Bản gốc giấy để ở',esc(d.paper))}${row('Được gửi khách',d.send===false?'Không':'Có')}${row('Ghi chú',esc(d.note))}</table></div>`;
  if(d.file&&canEdit())h+=`<a class="btn block" href="${esc(d.file)}" target="_blank" rel="noopener" style="margin-top:8px">📄 Mở file ${esc(d.fileName||'trên Drive')}</a>`;
  if(d.st!=='old'){const w=whyNo(d);h+=w?`<div class="alert w" style="margin-top:8px">Không gửi khách được: ${esc(w)}.</div>`:`<button class="btn pri block" id="dSend" style="margin-top:8px">📤 Gửi giấy này cho khách</button><button class="btn block" id="dAddP" style="margin-top:8px">${S.pick.has(d.id)?'✓ Đã có trong bộ đang chọn':'➕ Thêm vào bộ đang chọn'} (${S.pick.size})</button>`}
  if(d.prog)h+=`<div class="alert b" style="margin-top:8px">✅ Việc gia hạn: ${esc(d.prog.t)} <span class="muted">– ${esc(d.prog.by||'')} ${dmy((d.prog.at||'').slice(0,10))}</span></div>`;
  if(canEdit()&&d.st!=='old')h+=`<button class="btn pri block" id="dRen" style="margin-top:8px">🔄 Gia hạn – nhập giấy mới</button><button class="btn block" id="dProg" style="margin-top:8px">✅ Ghi tiến độ gia hạn</button><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" style="flex:1" id="dEd">✎ Sửa thông tin</button><button class="btn" style="flex:1" id="dOld">Chuyển lưu trữ</button></div>`;
  const V=(d.vers||[]).slice().reverse();
  h+=`<div class="hs-sec">Phiên bản (không xoá bản cũ)</div><div class="hs-ver on"><b>${d.no?esc(d.no)+' · ':''}${d.issued?dmy(d.issued):'?'} – ${d.exp?dmy(d.exp):'không thời hạn'}</b> · ${d.st==='old'?'hết hiệu lực':'đang dùng'}</div>${V.map(x=>`<div class="hs-ver"><b>${x.no?esc(x.no)+' · ':''}${x.issued?dmy(x.issued):'?'} – ${x.exp?dmy(x.exp):'không thời hạn'}</b> · hết hiệu lực${x.file?` · <a href="${esc(x.file)}" target="_blank" rel="noopener">file</a>`:''}</div>`).join('')}`;
  /* v2 21/12: lượt gửi ghi ở hosolog (máy chủ chỉ cho sale đọc lượt của chính mình); sale không thấy nhật ký sửa */
  const G=(canEdit()?(d.log||[]):[]).concat((S.hl||[]).filter(x=>x.doc===d.id)).sort((a,b)=>String(a.at||'').localeCompare(String(b.at||''))).slice(-12).reverse();
  if(G.length)h+=`<div class="hs-sec">${canEdit()?'Nhật ký':'Bạn đã gửi giấy này'}</div><div class="hs-log">${G.map(x=>`${dmy((x.at||'').slice(0,10))} · ${esc(x.t)}${x.by?' – '+esc(x.by):''}`).join('<br>')}</div>`;
  sheet('Chi tiết giấy tờ',h,()=>{const b=k=>$(k);if(b('#dSend'))b('#dSend').onclick=()=>sendSet('self',[d.id]);if(b('#dAddP'))b('#dAddP').onclick=()=>{S.pick.add(d.id);S.sel=true;toast('Đã thêm – '+S.pick.size+' giấy đang chọn');closeSheet()};if(b('#dRen'))b('#dRen').onclick=()=>renew(d);if(b('#dProg'))b('#dProg').onclick=()=>prog(d);if(b('#dEd'))b('#dEd').onclick=()=>editDoc(d);
    if(b('#dOld'))b('#dOld').onclick=async()=>{if(!confirm('Chuyển "'+d.name+'" sang lưu trữ (hết hiệu lực)? Vẫn giữ để tra cứu.'))return;await save(d,{st:'old'},'chuyển lưu trữ');closeSheet()}})}
async function save(d,patch,what){const log=(d.log||[]).concat([{t:what,by:who(),at:new Date().toISOString()}]).slice(-60);
  const n=Object.assign({},d,patch,{log,upAt:new Date().toISOString(),upBy:S.me.uid});delete n.id;
  try{await S.db.doc('hoso/'+d.id).set(n);toast('Đã lưu');return true}catch(e){toast('Lỗi lưu: '+(e&&e.message||e));return false}}
function fields(d,mode){d=d||{};const ren=mode==='renew';return `
  ${ren?'':`<label class="f">Tên giấy tờ<input id="eN" value="${esc(d.name)}" placeholder="VD: GCN cơ sở đủ điều kiện ATTP – Nhà máy"></label>
  <label class="f">Loại<select id="eC">${Object.entries(CAT).map(([k,t])=>`<option value="${k}" ${d.cat===k?'selected':''}>${t}</option>`).join('')}</select></label>
  <label class="f">Sản phẩm (nếu là công bố / kiểm nghiệm)<input id="eP" value="${esc(d.product)}"></label>`}
  <label class="f">Số hiệu${ren?' giấy mới':''}<input id="eNo" value="${ren?'':esc(d.no)}"></label>
  ${ren?'':`<label class="f">Cơ quan cấp<input id="eI" value="${esc(d.issuer)}"></label>`}
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="f">Ngày cấp<input type="date" id="eD" value="${ren?'':esc(d.issued)}"></label><label class="f">Hiệu lực đến<input type="date" id="eE" value="${ren?'':esc(d.exp)}"></label></div>
  <div class="hs-note" style="text-align:left;margin:0 0 8px">Để trống "Hiệu lực đến" nếu giấy không thời hạn. Phiếu kiểm nghiệm: không thời hạn.</div>
  <label class="f">Link file trên Google Drive<input id="eF" value="${ren?'':esc(d.file)}" placeholder="https://drive.google.com/…"></label>
  ${ren?'':`<label class="f">Phạm vi / ghi chú<input id="eS" value="${esc(d.scope)}"></label>
  <label class="f">Người phụ trách gia hạn<select id="eO">${['',...OWN].map(o=>`<option ${d.owner===o?'selected':''}>${o}</option>`).join('')}</select></label>
  <label class="f">Bản gốc giấy để ở<input id="eG" value="${esc(d.paper)}" placeholder="VD: Tủ hồ sơ VP Hà Nội, ngăn 2"></label>
  <label class="f" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="eX" ${d.send===false?'':'checked'} style="width:22px;height:22px">Được gửi cho khách</label>`}
  <div id="eMsg"></div>`}
function readF(ren){const g=k=>{const e=$(k);return e?e.value.trim():undefined},o={no:g('#eNo'),issued:g('#eD'),exp:g('#eE'),file:g('#eF')};
  if(!ren)Object.assign(o,{name:g('#eN'),cat:g('#eC'),product:g('#eP'),issuer:g('#eI'),scope:g('#eS'),owner:g('#eO'),paper:g('#eG'),send:$('#eX').checked});
  Object.keys(o).forEach(k=>{if(o[k]===undefined)delete o[k]});return o}
function fixExp(o,cat){/* 21/12/2026: người dùng chốt phiếu kiểm nghiệm không thời hạn (bỏ +12 tháng) */if(cat==='kiemnghiem'){o.exp='';o.expRule=''}else if(o.exp)o.expRule=''}
function editDoc(d){if(!canEdit())return;sheet(d?'Sửa giấy tờ':'Thêm giấy tờ',fields(d,'edit')+`<button class="btn pri block" id="eOk">Lưu</button>`,()=>{$('#eOk').onclick=async()=>{const o=readF(false);
  if(!o.name){$('#eMsg').innerHTML='<div class="alert r">Nhập tên giấy tờ.</div>';return}if(o.exp&&o.issued&&o.exp<o.issued){$('#eMsg').innerHTML='<div class="alert r">Ngày hết hạn trước ngày cấp.</div>';return}
  fixExp(o,o.cat);if(d){const ch=Object.keys(o).filter(k=>String(o[k]??'')!==String(d[k]??''));if(!ch.length)return closeSheet();if(await save(d,o,'sửa: '+ch.join(', ')))closeSheet()}
  else{const id='HS'+Date.now().toString(36).toUpperCase();const n=Object.assign({cat:'phaply',st:'ok',vers:[],log:[{t:'tạo mới',by:who(),at:new Date().toISOString()}],at:new Date().toISOString(),by:S.me.uid},o);
    try{await S.db.doc('hoso/'+id).set(n);toast('Đã thêm');closeSheet()}catch(e){$('#eMsg').innerHTML='<div class="alert r">Lỗi lưu: '+esc(e&&e.message||e)+'</div>'}}}})}
function renew(d){sheet('Gia hạn – '+d.name,`<div class="alert b">Giấy hiện tại (${esc(d.no||'')} · hết hạn ${d.exp?dmy(d.exp):'—'}) sẽ chuyển thành <b>phiên bản cũ</b>, vẫn giữ để tra cứu.</div>`+fields(d,'renew')+`<button class="btn pri block" id="eOk">Lưu giấy mới</button>`,()=>{$('#eOk').onclick=async()=>{const o=readF(true);
  if(!o.issued){$('#eMsg').innerHTML='<div class="alert r">Nhập ngày cấp của giấy mới.</div>';return}if(d.issued&&o.issued<d.issued){$('#eMsg').innerHTML='<div class="alert r">Ngày cấp giấy mới phải sau giấy cũ.</div>';return}
  fixExp(o,d.cat);const old={no:d.no||'',issued:d.issued||'',exp:d.exp||'',file:d.file||'',at:new Date().toISOString()};
  if(await save(d,Object.assign(o,{vers:(d.vers||[]).concat([old]),prog:null,st:'ok'}),'gia hạn: giấy mới '+(o.no||'')+' đến '+(o.exp?dmy(o.exp):'không thời hạn')))closeSheet()}})}
function prog(d){sheet('Tiến độ gia hạn',`<label class="f">Đã làm đến đâu<input id="pT" value="${esc(d.prog&&d.prog.t||'')}" placeholder="VD: Đã nộp hồ sơ 15/12, hẹn trả 05/01"></label><button class="btn pri block" id="pOk">Lưu</button>`,()=>{$('#pOk').onclick=async()=>{const t=$('#pT').value.trim();if(!t)return;
  if(await save(d,{prog:{t,by:who(),at:new Date().toISOString()}},'tiến độ gia hạn: '+t))closeSheet()}})}
/* v3 21/12: Gửi hồ sơ cho khách (mẫu C, D duyệt 09:05) – bộ công ty / bộ sản phẩm / bộ NCC siêu thị / tự chọn → "📤 Gửi cho khách" → chọn cách gửi */
const prodOf=d=>noAcc(d.product||String(d.name||'').split(/\s[–-]\s/).slice(1).join(' '));
const COMP=d=>['phaply','attp','chungnhan'].includes(d.cat);
function prodSet(L,P){const out=[];P.forEach(p=>{const cb=L.filter(d=>d.cat==='congbo'&&prodOf(d)===p);const kn=L.filter(d=>d.cat==='kiemnghiem'&&prodOf(d)===p).sort((a,b)=>String(b.issued||'').localeCompare(String(a.issued||'')));out.push(...cb.map(d=>d.id));if(kn[0])out.push(kn[0].id)});return out}
function msgOf(cust,P,url,expS){return `Công ty TNHH Nông nghiệp VIBA gửi ${cust} hồ sơ (${P.length} giấy):\n`+P.map((d,i)=>`${i+1}. ${d.name}${d.no?' – số '+d.no:''}`).join('\n')+`\nXem và tải tại (hiệu lực đến ${expS||'7 ngày'}):\n${url||'[link tạo khi bấm Gửi]'}`}
function sendSet(set0,ids0){const L=live().filter(sendable);let set=set0||'comp',cust='',prods=new Set(),pick=new Set(ids0||[]),more=false;
  const prodsAll=[...new Map(L.filter(d=>d.cat==='congbo'||d.cat==='kiemnghiem').map(d=>[prodOf(d),(d.product||String(d.name).split(/\s[–-]\s/).slice(1).join(' '))])).entries()].filter(x=>x[0]).sort((a,b)=>a[1].localeCompare(b[1],'vi'));
  const apply=()=>{if(set==='comp')pick=new Set(L.filter(COMP).map(d=>d.id));else if(set==='prod')pick=new Set(prodSet(L,prods));else if(set==='ncc')pick=new Set(L.filter(COMP).map(d=>d.id).concat(prodSet(L,prods)))};if(!ids0)apply();
  const draw=()=>{const sel=L.filter(d=>pick.has(d.id)),showP=set==='prod'||set==='ncc';const PL=more?prodsAll:prodsAll.filter((x,i)=>i<6||prods.has(x[0]));
    const list=set==='self'?L:L.filter(d=>pick.has(d.id)||(set==='comp'&&COMP(d)));
    const h=`<div class="hs-sec" style="margin-top:2px">Chọn bộ</div><div class="hs-chips">${[['comp','🏢 Bộ giấy tờ công ty'],['prod','🥭 Bộ giấy tờ sản phẩm'],['ncc','🛒 Bộ NCC siêu thị'],['self','✋ Tự chọn']].map(x=>`<button data-set="${x[0]}" class="${set===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>
    ${showP?`<div class="hs-sec">Sản phẩm (chọn 1 hoặc nhiều)</div><div class="hs-chips">${PL.map(([k,t])=>`<button data-pr="${esc(k)}" class="${prods.has(k)?'on':''}">${prods.has(k)?'✓ ':''}${esc(t)}</button>`).join('')}${!more&&prodsAll.length>PL.length?`<button id="sMore">+ ${prodsAll.length-PL.length} sản phẩm</button>`:''}</div>`:''}
    ${list.length?`<div class="hs-list">${list.map(d=>`<label class="hs-row ck"><input type="checkbox" data-pk="${esc(d.id)}" ${pick.has(d.id)?'checked':''}><div class="g">${esc(d.name)}<div class="s">${esc(d.no||CAT[d.cat]||'')}${d.issued?' · ngày '+dmy(d.issued):''}</div></div></label>`).join('')}</div>`:`<div class="hs-note">${showP?'Chọn sản phẩm ở trên.':'Chưa có giấy nào.'}</div>`}
    ${showP?'<div class="hs-note">Bộ sản phẩm = công bố + phiếu kiểm nghiệm mới nhất của từng sản phẩm. Bỏ tích được từng giấy.</div>':''}
    <div class="hs-sec">Gửi cho khách</div><input class="hs-q" id="sC" value="${esc(cust)}" placeholder="Tên khách / siêu thị (in lên dấu chìm)" autocomplete="off">
    <div class="hs-sec">Tin nhắn</div><div class="hs-msg">${esc(msgOf(cust||'[tên khách]',sel))}</div>
    <button class="btn pri block" id="sGo" style="margin-top:10px" ${sel.length?'':'disabled'}>📤 Gửi cho khách (${sel.length} giấy)</button>
    <div class="hs-note">Link có hạn 7 ngày · PDF đóng dấu chìm "Bản cấp cho <span id="sWk">${esc(cust||'[khách]')}</span> – ${dmy(today())}". App ghi ai gửi, kênh nào, khách mở lúc nào.</div>`;
    sheet('📤 Gửi hồ sơ cho khách',h,()=>{const c=$('#sC');c.oninput=()=>{cust=c.value;const m=$('.hs-msg');if(m)m.textContent=msgOf(cust.trim()||'[tên khách]',L.filter(d=>pick.has(d.id)));const w=$('#sWk');if(w)w.textContent=cust.trim()||'[khách]'};
      $$('[data-set]').forEach(b=>b.onclick=()=>{set=b.dataset.set;if(set!=='self')apply();draw()});
      $$('[data-pr]').forEach(b=>b.onclick=()=>{const k=b.dataset.pr;prods.has(k)?prods.delete(k):prods.add(k);apply();draw()});
      const mo=$('#sMore');if(mo)mo.onclick=()=>{more=true;draw()};
      $$('#sheet [data-pk]').forEach(x=>x.onchange=()=>{x.checked?pick.add(x.dataset.pk):pick.delete(x.dataset.pk);if(set!=='self'){set='self'}draw()});
      $('#sGo').onclick=()=>{cust=$('#sC').value.trim();if(!cust){toast('Nhập tên khách nhận');$('#sC').focus();return}channels(cust,L.filter(d=>pick.has(d.id)))}})};
  draw()}
/* D: chọn cách gửi */
function channels(cust,P){const sh=$('#sheet');const old=sh.querySelector('.hs-ch');if(old)old.remove();
  const box=document.createElement('div');box.className='hs-ch';box.innerHTML=`<div class="hs-chp"><div class="hs-grab"></div><b style="font-size:17px">Gửi ${P.length} giấy cho ${esc(cust)}</b><div class="hs-note" style="margin:2px 0 6px">Link hiệu lực 7 ngày · có dấu chìm tên khách</div>
  ${[['zalo','💬','Zalo','Chép sẵn tin nhắn, mở Zalo để chọn người nhận'],['fb','📘','Messenger (Facebook)','Gửi link qua Messenger'],['mail','✉️','Email','Mở email của bạn (Gmail…) với tin nhắn và link soạn sẵn'],['other','📱','Ứng dụng khác…','Gmail, SMS, Viber, Telegram… (bảng chia sẻ của điện thoại)'],['link','🔗','Chép link','Dán vào cổng nhà cung cấp của siêu thị']].map(x=>`<button class="hs-chi" data-ch="${x[0]}"><span>${x[1]}</span><span class="g"><b>${x[2]}</b><small>${x[3]}</small></span></button>`).join('')}
  <div id="chEm"></div></div>`;
  sh.appendChild(box);box.onclick=e=>{if(e.target===box)box.remove()};
  $$('.hs-chi').forEach(b=>b.onclick=()=>{const ch=b.dataset.ch;if(ch==='email'){$('#chEm').innerHTML=`<label class="f" style="margin-top:8px">Email người nhận<input id="chE" type="email" inputmode="email" placeholder="ncc@sieuthi.vn" autocomplete="email"></label><button class="btn pri block" id="chEG">✉️ Gửi email</button>`;const e=$('#chE');e.focus();$('#chEG').onclick=()=>{const m=e.value.trim();if(!/^[^\s@,;]+@[^\s@,;]+\.[A-Za-z]{2,}$/.test(m))return toast('Email chưa đúng');go(cust,P,'email',m)};return}go(cust,P,ch,'')})}
async function go(cust,P,ch,email){const box=$('.hs-ch .hs-chp');if(box)box.innerHTML=`<div style="padding:30px 0;text-align:center"><div class="chip">⏳ Đang tạo link${ch==='email'?' và gửi email':''}…</div><div class="hs-note">Lần đầu gửi một giấy có thể mất 10–20 giây.</div></div>`;
  let r;try{r=await vibaErp.call('hsShare',{ids:P.map(d=>d.id),cust,ch,email,rid:S.me.uid.slice(-6)+Date.now().toString(36)}/* v4: mã yêu cầu – app tự thử lại sau 20 giây không gửi trùng */)}catch(e){if(box)box.innerHTML=`<div class="alert r">${esc(e&&e.message||e)}</div><button class="btn block" onclick="this.closest('.hs-ch').remove()">Đóng</button>`;return}
  {const at=new Date().toISOString(),k=Date.now(),kn={mail:'email của người gửi',zalo:'Zalo',fb:'Messenger',email:'email '+email,other:'ứng dụng khác',link:'chép link'}[ch]||ch;for(const d of P){try{await S.db.doc('hosolog/'+S.me.uid+'_'+k+'_'+d.id).set({doc:d.id,name:d.name,t:'gửi cho '+cust+' qua '+kn,cust,ch,by:who(),uid:S.me.uid,at})}catch(e){console.warn(e)}}}
  const txt=msgOf(cust,P,r.url,r.expS);S.pick.clear();S.sel=false;
  const btn={mail:'✉️ Mở email để gửi',zalo:'💬 Chép tin nhắn & mở Zalo',fb:'📘 Mở Messenger',other:'📱 Chọn ứng dụng gửi',link:'🔗 Chép link'}[ch];
  const res=`<div style="font-size:17px;font-weight:800">✅ ${ch==='email'?'Đã gửi email tới '+esc(email):'Đã tạo link cho '+esc(cust)}</div>
    <div class="hs-note" style="margin:4px 0 8px">${r.n} giấy · hiệu lực đến ${esc(r.expS)}${ch==='email'?` · đính kèm ${r.attached}/${r.n} PDF`:''}</div>
    <textarea class="hs-txt" readonly style="min-height:150px">${esc(txt)}</textarea>
    ${btn?`<button class="btn pri block" id="rGo" style="margin-top:8px">${btn}</button>`:''}<button class="btn block" id="rCp" style="margin-top:8px">📋 Chép tin nhắn</button><button class="btn block" id="rX" style="margin-top:8px">Xong</button>`;
  if(box)box.innerHTML=res;
  const copy=async t=>{try{await navigator.clipboard.writeText(t);return true}catch(e){const a=$('.hs-txt');if(a){a.value=t;a.select();try{document.execCommand('copy');return true}catch(x){}}return false}};
  $('#rCp').onclick=async()=>{if(await copy(txt))toast('Đã chép tin nhắn')};$('#rX').onclick=()=>{closeSheet()};
  const g=$('#rGo');if(g)g.onclick=async()=>{if(ch==='mail'){location.href='mailto:?subject='+encodeURIComponent('VIBA FOOD gửi hồ sơ cho '+cust)+'&body='+encodeURIComponent(txt)}
    else if(ch==='zalo'){await copy(txt);toast('Đã chép – dán vào Zalo');location.href='https://zalo.me/'}
    else if(ch==='fb'){await copy(txt);location.href='fb-messenger://share?link='+encodeURIComponent(r.url)}
    else if(ch==='link'){if(await copy(r.url))toast('Đã chép link')}
    else if(navigator.share){try{await navigator.share({title:'Hồ sơ VIBA',text:txt})}catch(e){}}else{await copy(txt);toast('Đã chép tin nhắn')}}}
async function init(){let c=window.claude;for(let i=0;i<80&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
  if(!(c&&c.use))return $('#view').innerHTML='<div class="alert r">Không kết nối được máy chủ.</div>';
  const db=S.db=await c.use('db');S.me=window.vibaErp&&vibaErp.me();if(!S.me)return $('#view').innerHTML='<div class="alert r">Chưa đăng nhập.</div>';
  const R=()=>{clearTimeout(R.t);R.t=setTimeout(()=>{try{if($('#sheet').hidden)render()}catch(e){console.error(e)}},60)};
  try{S.st=(await db.doc('staff/'+S.me.uid).get()).data()||{}}catch(e){}
  db.collection('staff').onSnapshot(s=>{S.staff=new Map(s.docs.map(d=>[d.id,d.data()]));S.st=S.staff.get(S.me.uid)||S.st;R()});
  db.collection('hosolog').onSnapshot(s=>{S.hl=s.docs.map(d=>d.data()).filter(x=>x&&x.doc);R()});
  db.collection('hoso').onSnapshot(s=>{S.docs=s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(d=>d&&d.name);S.ready=true;R();
    const o=$('#sheet');if(!o.hidden&&o.querySelector('.hs-d')){/* chi tiết đang mở: vẽ lại theo dữ liệu mới */const t=o.querySelector('.hs-d .t');const d=t&&S.docs.find(x=>x.name===t.textContent);if(d)openDoc(d)}});
  render();setTimeout(()=>{if(!S.ready){S.ready=true;R()}},6000)}
window.__hoso=S;init()})();
