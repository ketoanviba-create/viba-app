/* VIBA – Hồ sơ · Giấy tờ (hoso.js v2 21/12/2026: lượt gửi → hosolog, quyền đọc/ghi siết ở máy chủ, kiểm nghiệm không thời hạn; v1, 19/12/2026 – mẫu 1 "Hồ sơ – Giấy tờ" người dùng duyệt 19/12)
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
const S={db:null,me:null,st:{},staff:new Map(),docs:[],hl:[],f:'need',q:'',ready:false};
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
  let h=`<div class="hs-top"><h2>📁 Hồ sơ – Giấy tờ</h2>${canEdit()?'<button class="btn sm pri" id="hAdd">＋ Thêm</button>':''}</div>`;
  if(c.over||c.soon)h+=`<div class="alert ${c.over?'r':'w'}" style="margin-bottom:10px">${c.over?`<b>${c.over} giấy đã quá hạn</b> – không gửi khách được. `:''}${c.soon?`<b>${c.soon} giấy hết hạn trong 30 ngày</b> – cần gia hạn.`:''}</div>`;
  h+=`<div class="hs-kg"><button class="hs-k r" data-f="over"><span>Đã quá hạn</span><b>${c.over}</b><i>không gửi khách được</i></button><button class="hs-k o" data-f="soon"><span>Hết hạn ≤ 30 ngày</span><b>${c.soon}</b><i>cần gia hạn ngay</i></button><button class="hs-k" data-f="mid"><span>31–90 ngày</span><b>${c.mid}</b><i>chuẩn bị hồ sơ</i></button><button class="hs-k g" data-f="all"><span>Còn hiệu lực</span><b>${c.ok}</b><i>tổng ${L.length} hồ sơ</i></button></div>`;
  h+=`<input class="hs-q" id="hQ" type="search" placeholder="🔍 Tìm giấy tờ, sản phẩm, số hiệu" value="${esc(S.q)}">`;
  const need=L.filter(d=>['over','soon','mid'].includes(stOf(d).k)).length;
  const chips=[['need','Cần xử lý · '+need],['all','Tất cả · '+L.length]].concat(Object.entries(CAT).map(([k,t])=>[k,t+' · '+L.filter(d=>d.cat===k).length])).concat([['old','Lưu trữ · '+S.docs.filter(d=>d.st==='old').length]]);
  h+=`<div class="hs-chips">${chips.map(x=>`<button data-f="${x[0]}" class="${S.f===x[0]?'on':''}">${esc(x[1])}</button>`).join('')}</div>`;
  let F=S.f==='old'?S.docs.filter(d=>d.st==='old'):L.filter(d=>S.f==='all'?1:S.f==='need'?['over','soon','mid'].includes(stOf(d).k):['over','soon','mid'].includes(S.f)?stOf(d).k===S.f:d.cat===S.f);
  if(S.q){const q=noAcc(S.q);F=F.filter(d=>noAcc([d.name,d.no,d.product,d.issuer,d.scope].join(' ')).includes(q))}
  F.sort((a,b)=>stOf(a).n-stOf(b).n||String(a.name).localeCompare(String(b.name),'vi'));
  h+=F.length?`<div class="hs-list">${F.map(d=>{const s=stOf(d);return `<div class="hs-row" data-id="${esc(d.id)}"><div class="g"><b>${esc(d.name)}</b><div class="s">${esc(CAT[d.cat]||'')}${d.exp?' · hết hạn '+dmy(d.exp):''}${d.prog&&s.k!=='ok'?' · <span style="color:var(--accent)">'+esc(d.prog.t)+'</span>':''}</div></div><span class="hs-pill ${s.c}">${esc(s.t)}</span></div>`}).join('')}</div>`:`<div class="empty">${S.f==='need'?'Không có giấy nào cần xử lý. ✓':'Không có hồ sơ.'}</div>`;
  h+=`<button class="btn pri block" id="hSend" style="margin-top:12px">📤 Gửi bộ hồ sơ cho khách</button>`;
  h+=`<div class="hs-note">Cảnh báo ở mốc 90 / 60 / 30 / 7 ngày và khi quá hạn. Phiếu kiểm nghiệm tính hạn 12 tháng từ ngày trả kết quả (siêu thị thường yêu cầu ≤ 1 năm). Người phụ trách gia hạn: ${OWN.join(', ')}.</div>`;
  v.innerHTML=h;
  $$('[data-f]').forEach(b=>b.onclick=()=>{S.f=b.dataset.f;render()});
  const q=$('#hQ');q.oninput=()=>{S.q=q.value;clearTimeout(q.t);q.t=setTimeout(()=>{render();const n=$('#hQ');n.focus();n.setSelectionRange(n.value.length,n.value.length)},250)};
  $$('[data-id]').forEach(r=>r.onclick=()=>openDoc(S.docs.find(x=>x.id===r.dataset.id)));
  const a=$('#hAdd');if(a)a.onclick=()=>editDoc(null);$('#hSend').onclick=sendSet}
function row(k,v){return v?`<tr><td>${k}</td><td>${v}</td></tr>`:''}
function openDoc(d){if(!d)return;const s=stOf(d);
  let h=`<div class="card hs-d"><div class="t">${esc(d.name)}</div><div style="margin-top:6px"><span class="hs-pill ${s.c}">${esc(s.t)}${d.exp?' · hết hạn '+dmy(d.exp):''}</span></div>
  <table class="hs-tb">${row('Loại',esc(CAT[d.cat]||''))}${row('Sản phẩm',esc(d.product))}${row('Số hiệu',esc(d.no))}${row('Cơ quan cấp',esc(d.issuer))}${row('Ngày cấp',dmy(d.issued))}${row('Hiệu lực đến',d.exp?dmy(d.exp)+(d.expRule?' <span class="muted">('+esc(d.expRule)+')</span>':''):'Không thời hạn')}${row('Phạm vi',esc(d.scope))}${row('Người phụ trách',esc(d.owner))}${row('Bản gốc giấy để ở',esc(d.paper))}${row('Được gửi khách',d.send===false?'Không':'Có')}${row('Ghi chú',esc(d.note))}</table></div>`;
  if(d.file)h+=`<a class="btn block" href="${esc(d.file)}" target="_blank" rel="noopener" style="margin-top:8px">📄 Mở file ${esc(d.fileName||'trên Drive')}</a>`;
  if(d.prog)h+=`<div class="alert b" style="margin-top:8px">✅ Việc gia hạn: ${esc(d.prog.t)} <span class="muted">– ${esc(d.prog.by||'')} ${dmy((d.prog.at||'').slice(0,10))}</span></div>`;
  if(canEdit()&&d.st!=='old')h+=`<button class="btn pri block" id="dRen" style="margin-top:8px">🔄 Gia hạn – nhập giấy mới</button><button class="btn block" id="dProg" style="margin-top:8px">✅ Ghi tiến độ gia hạn</button><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" style="flex:1" id="dEd">✎ Sửa thông tin</button><button class="btn" style="flex:1" id="dOld">Chuyển lưu trữ</button></div>`;
  const V=(d.vers||[]).slice().reverse();
  h+=`<div class="hs-sec">Phiên bản (không xoá bản cũ)</div><div class="hs-ver on"><b>${d.no?esc(d.no)+' · ':''}${d.issued?dmy(d.issued):'?'} – ${d.exp?dmy(d.exp):'không thời hạn'}</b> · ${d.st==='old'?'hết hiệu lực':'đang dùng'}</div>${V.map(x=>`<div class="hs-ver"><b>${x.no?esc(x.no)+' · ':''}${x.issued?dmy(x.issued):'?'} – ${x.exp?dmy(x.exp):'không thời hạn'}</b> · hết hiệu lực${x.file?` · <a href="${esc(x.file)}" target="_blank" rel="noopener">file</a>`:''}</div>`).join('')}`;
  /* v2 21/12: lượt gửi ghi ở hosolog (máy chủ chỉ cho sale đọc lượt của chính mình); sale không thấy nhật ký sửa */
  const G=(canEdit()?(d.log||[]):[]).concat((S.hl||[]).filter(x=>x.doc===d.id)).sort((a,b)=>String(a.at||'').localeCompare(String(b.at||''))).slice(-12).reverse();
  if(G.length)h+=`<div class="hs-sec">${canEdit()?'Nhật ký':'Bạn đã gửi giấy này'}</div><div class="hs-log">${G.map(x=>`${dmy((x.at||'').slice(0,10))} · ${esc(x.t)}${x.by?' – '+esc(x.by):''}`).join('<br>')}</div>`;
  sheet('Chi tiết giấy tờ',h,()=>{const b=k=>$(k);if(b('#dRen'))b('#dRen').onclick=()=>renew(d);if(b('#dProg'))b('#dProg').onclick=()=>prog(d);if(b('#dEd'))b('#dEd').onclick=()=>editDoc(d);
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
  <div class="hs-note" style="text-align:left;margin:0 0 8px">Để trống "Hiệu lực đến" nếu giấy không thời hạn. Phiếu kiểm nghiệm: để trống thì app tự tính 12 tháng từ ngày cấp.</div>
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
/* Gửi bộ hồ sơ cho khách (mẫu C) */
function sendSet(){const L=live().filter(d=>d.send!==false);let set='ncc',cust='',pick=new Set();
  const preset=k=>{pick=new Set(L.filter(d=>stOf(d).k!=='over'&&(k==='ncc'?['phaply','attp','chungnhan'].includes(d.cat):k==='kn'?d.cat==='kiemnghiem':false)).map(d=>d.id))};preset('ncc');
  const draw=()=>{const G=['phaply','attp','chungnhan','congbo','kiemnghiem'];const over=L.filter(d=>pick.has(d.id)&&stOf(d).k==='over');
    const h=`<label class="f">Khách nhận<input id="sC" value="${esc(cust)}" placeholder="Tên khách / siêu thị"></label>
    <div class="hs-chips" style="margin:4px 0 8px">${[['ncc','Hồ sơ NCC siêu thị'],['kn','Chỉ kiểm nghiệm'],['self','Tự chọn']].map(x=>`<button data-set="${x[0]}" class="${set===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>
    ${G.map(g=>{const A=L.filter(d=>d.cat===g);if(!A.length)return'';return `<div class="hs-sec">${CAT[g]}</div><div class="hs-list">${A.map(d=>{const s=stOf(d),bad=s.k==='over';return `<label class="hs-row ck${bad?' off':''}"><input type="checkbox" data-pk="${esc(d.id)}" ${pick.has(d.id)?'checked':''} ${bad?'disabled':''}><div class="g">${esc(d.name)}</div><span class="hs-pill ${s.c}">${bad?'Quá hạn – chặn':esc(s.t)}</span></label>`}).join('')}</div>`}).join('')}
    ${L.some(d=>stOf(d).k==='over')?'<div class="alert r" style="margin-top:8px">Giấy đã quá hạn không gửi được. Người phụ trách cần gia hạn trước.</div>':''}
    <div class="hs-note" style="text-align:left">App tạo tin nhắn gồm tên giấy và link Google Drive, rồi mở Zalo / email để gửi. Người nhận mở được link khi file trên Drive đã bật "Bất kỳ ai có đường liên kết". App ghi lại ai gửi, gửi cho ai, lúc nào.</div>
    <button class="btn pri block" id="sGo">📤 Tạo nội dung gửi (${pick.size} giấy)</button>`;
    sheet('Gửi hồ sơ cho khách',h,()=>{$('#sC').oninput=e=>cust=e.target.value;$$('[data-set]').forEach(b=>b.onclick=()=>{set=b.dataset.set;if(set!=='self')preset(set);draw()});
      $$('[data-pk]').forEach(c=>c.onchange=()=>{c.checked?pick.add(c.dataset.pk):pick.delete(c.dataset.pk);set='self';$('#sGo').textContent='📤 Tạo nội dung gửi ('+pick.size+' giấy)'});
      $('#sGo').onclick=async()=>{cust=$('#sC').value.trim();if(!cust)return toast('Nhập tên khách nhận');const P=L.filter(d=>pick.has(d.id)&&stOf(d).k!=='over');if(!P.length)return toast('Chưa chọn giấy nào');
        const txt=`CÔNG TY TNHH NÔNG NGHIỆP VIBA gửi ${cust} hồ sơ (${dmy(today())}):\n`+P.map((d,i)=>`${i+1}. ${d.name}${d.no?' – số '+d.no:''}${d.exp?' – hiệu lực đến '+dmy(d.exp):''}${d.file?'\n   '+d.file:''}`).join('\n');
        {const at=new Date().toISOString(),k=Date.now();for(const d of P){try{await S.db.doc('hosolog/'+S.me.uid+'_'+k+'_'+d.id).set({doc:d.id,name:d.name,t:'gửi cho '+cust,cust,by:who(),uid:S.me.uid,at})}catch(e){console.warn(e)}}}
        let ok=false;if(navigator.share){try{await navigator.share({title:'Hồ sơ VIBA',text:txt});ok=true}catch(e){}}
        if(!ok){try{await navigator.clipboard.writeText(txt);toast('Đã chép nội dung – dán vào Zalo / email')}catch(e){}}
        sheet('Nội dung gửi '+cust,`<textarea class="hs-txt" readonly>${esc(txt)}</textarea><button class="btn pri block" id="sCp">📋 Chép nội dung</button>`,()=>{$('#sCp').onclick=async()=>{try{await navigator.clipboard.writeText(txt);toast('Đã chép')}catch(e){const t=$('.hs-txt');t.select();document.execCommand('copy');toast('Đã chép')}}})}})};
  draw()}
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
