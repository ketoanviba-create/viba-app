/* VIBA – Lệnh điều xe (dx.js v6 29/12/2026: lệnh nhiều điểm có hàng – mỗi điểm Lấy/Giao + hàng + điểm đến, dán tin nhắn Zalo tự tách điểm, gộp lệnh tự lập, hàng trên xe từng chặng, xe thuê ngoài, danh mục điểm (phí kho thuê), lái xe bấm Đã lấy/Đã giao từng điểm (dx_api sdone), lương 1 chuyến + phụ cấp điểm (duyệt 16:43); v5 29/12/2026: bước 5 chạy thử gửi MISA (phiếu xuất chi nhánh dự kiến, so phiếu kế toán nhập tay; MSRUN) – duyệt 15:43; v4 29/12/2026: điểm đi / giao nhập tay – tuyến mẫu khi lập lệnh tay, quản lý + lái xe thêm điểm đến khi xác nhận, phụ cấp từng điểm thêm do quản lý tự điền, cộng vào tiền chuyến, khoá khi Đã xác nhận – duyệt 15:10; v3 28/12/2026: bước 3 – hàng trên xe theo mã chuẩn, tab 🚚 Chuyển kho đối chiếu phiếu nhập MISA, điền sẵn xe/lái xe, nút Giao lệnh; v2 26/12/2026: chốt lương chỉ khi tháng có lệnh, đã xác nhận hết và từ ngày cuối tháng – duyệt 14:25). v1 26/12/2026.
   Người dùng duyệt mẫu Mau_lenh_dieu_xe.png 10:50 và quy tắc tự lập lệnh (Mau_lenh_dieu_xe_tu_lap.png) 11:47.
   Dữ liệu: dx/cfg (đơn giá chuyến, xe, lái xe, NCC Lào Cai, ngày bắt đầu) · dx/<id> lệnh {type:'ldx'} · dx/lock-YYYY-MM chốt lương.
   Lệnh tự lập từ phiếu Sản xuất (mlog): ① nhập mía/dứa (không có tiền vận chuyển), nhập chuối xanh, ④ xuất NM, ③ lấy kho thuê về đóng gói, ④ Xưởng chuối.
   Lái xe (vai trò laixe) không đọc được dx – dùng hàm Supabase dx_api (mine/recv/done/add), tiền tính ở máy chủ. */
(function(){'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const n=parseFloat(String(v??'').replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const fm=n=>Math.round(+n||0).toLocaleString('vi-VN');
const vn=()=>new Date(Date.now()+7*36e5),today=()=>vn().toISOString().slice(0,10),hhmm=()=>vn().toISOString().slice(11,16);
const addD=(d,k)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10)};
const dm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const noAcc=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const slug=s=>noAcc(s).replace(/[^a-z0-9]+/g,'').slice(0,24);
const digits=s=>String(s||'').replace(/\D/g,'');
const TEST=!!window.__DXTEST;/* chạy thử: không ghi dữ liệu */
const S={ready:false,tab:'day',date:today(),logs:[],dx:new Map(),cfg:null,mcfg:null,st:{},me:null,ui:{},I:new Map(),nk:null,nkErr:'',nkAt:0,ckF:'all'};
/* Đơn giá theo file "Cơ chế tính lương lái xe Hoà Bình" (người dùng gửi 26/12 08:58) */
const RATES0=[
 {k:'lc_to',n:'Lấy chuối Lào Cai – xe to',p:1200000,acc:'NL'},
 {k:'lc_inn',n:'Lấy chuối Lào Cai – Innova',p:800000,acc:'NL'},
 {k:'lc',n:'Lấy chuối',p:300000,acc:'NL'},
 {k:'hn_diem',n:'Chuối kho HN + giao các điểm',p:300000,ht:30000,acc:'641'},
 {k:'vin',n:'Giao Vin Bắc Ninh',p:300000,sa:true,sot:100000,aeon:50000,acc:'641'},
 {k:'x_ghl',n:'Nhà máy → GHL (kho thuê)',p:300000,acc:'627/641'},
 {k:'x_hn',n:'Nhà máy → kho HN',p:300000,acc:'641'},
 {k:'hb_hn',n:'Nhà máy + Xưởng chuối → Kho HN (+ giao các điểm)',p:300000,ht:30000,acc:'641'},
 {k:'ghl_hn',n:'GHL → kho HN',p:300000,acc:'641'},
 {k:'kt_hn',n:'Nhà máy + Xưởng → GHL / Vân Hồ → Kho HN (2 chặng: 300.000 + 300.000)',p:600000,acc:'641',leg:[300000,300000]},
 {k:'ghl_x',n:'GHL → Nhà máy (lấy hàng về đóng gói)',p:300000,acc:'627',gd:1},
 {k:'mia',n:'Nhà máy lấy mía / dứa',p:300000,acc:'NL'},
 {k:'xuong',n:'Xuống hàng chuối kho HN (theo ngày)',p:200000,acc:'641'}];
const XE0=[{bs:'28A-30735',n:'Hyundai'},{bs:'28H-00259',n:'Isuzu'},{bs:'30B-80630',n:'Innova'}];
const DRV0=[];/* danh sách lái xe (tên, SĐT) lưu trong dx/cfg – không để trong mã nguồn công khai */
const ST={new:['Chưa nhận','b'],run:['Đang chạy','b'],wait:['Chờ xác nhận','w'],back:['Trả lại – lái xe sửa','r'],ok:['Đã xác nhận','g'],cancel:['Không cần chuyến','x']};
const cfg=()=>{const c=S.cfg||{};return {rates:Array.isArray(c.rates)&&c.rates.length?c.rates.concat(c.rates.some(x=>x.k==='kt_hn')?[]:RATES0.filter(r=>r.k==='kt_hn')):RATES0,an:num(c.an)||40000,boc:num(c.boc)||80000,xe:Array.isArray(c.xe)&&c.xe.length?c.xe:XE0,drv:Array.isArray(c.drv)&&c.drv.length?c.drv:DRV0,lc:Array.isArray(c.lc)?c.lc:[],from:c.from||'2026-12-26'}};
const rateOf=k=>cfg().rates.find(r=>r.k===k)||{k,n:k,p:0};
const xeName=bs=>{const x=cfg().xe.find(x=>x.bs===bs);return x?bs+' '+x.n:bs};
const drvOf=ph=>cfg().drv.find(d=>digits(d.phone)===digits(ph));
const role=()=>S.me&&S.me.owner?'admin':(S.st.role||'');
const isMgr=()=>{const r=role();if(['admin','ketoan','ketoantt'].includes(r))return true;const m=(S.mcfg||{}).mgrs;return r==='sx'&&Array.isArray(m)&&m.includes(S.me&&S.me.uid)};
const isDrv=()=>role()==='laixe';
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2600)};
const locked=d=>S.dx.has('lock-'+d.slice(0,7));
/* ---------- Tự lập lệnh từ phiếu Sản xuất ---------- */
function splitXe(s){return String(s||'').split(/[,;+]/).map(x=>(x.match(/\d{2}[A-Z]{1,2}-?\d{3}\.?\d{2}/i)||[''])[0].toUpperCase()).filter(Boolean)}
function isLc(l){const L=cfg().lc.map(x=>noAcc(x).trim()).filter(Boolean);return L.includes(noAcc(l.nccCode).trim())||L.includes(noAcc(l.ncc).trim())}
function isInnova(bs){const x=cfg().xe.find(x=>x.bs===bs);return !!x&&/innova/i.test(x.n)}
function sugOf(d){const L=S.logs.filter(l=>!l.deleted&&l.date===d),M=new Map();
 const add=(k,xe,key,src,o)=>{const id='A'+d.replace(/-/g,'')+'-'+k+'-'+(xe?slug(xe):'x'+slug(key||''));let s=M.get(id);if(!s){s={id,k,xe:xe||'',src:[],acc:rateOf(k).acc||'',note:[]};M.set(id,s)}s.src.push(src);if(o&&o.acc)s.acc=o.acc;if(o&&o.note&&!s.note.includes(o.note))s.note.push(o.note)};
 const skip=[];
 for(const l of L){const sid={id:l.id,kind:l.kind};
  if(l.kind==='nvl'){const t=num(l.ship)+num(l.shipT);
   if(/^(mia|dua)/.test(l.nvl||'')){if(t>0)skip.push({l,why:'Phiếu có tiền vận chuyển '+fm(t)+' đ → xe ngoài chở'});else add('mia',splitXe(l.xe)[0],'nvl',Object.assign(sid,{t:'Nhập '+(l.nvl==='mia'?'mía':'dứa')+' – '+(l.ncc||'')+' '+fm(l.kg)+' kg'}))}
   else skip.push({l,why:t>0?'Phiếu có tiền vận chuyển → xe ngoài chở':'Cơ chế không có chuyến lấy '+(({san:'sắn',kmo:'khoai môn',ksq:'khoai sọ'})[l.nvl]||l.nvl||'nguyên liệu')+' – lập lệnh tay nếu xe công ty đi'});continue}
  if(l.kind==='cnx'){const X=splitXe(l.xe),lc=isLc(l),t='Nhập chuối xanh – '+(l.ncc||'')+' '+fm(l.kg)+' kg';
   if(!X.length)add(lc?'lc_to':'lc','','ncc'+(l.nccCode||l.ncc||''),Object.assign(sid,{t}),{note:'Phiếu không ghi xe'});
   else X.forEach(x=>add(lc?(isInnova(x)?'lc_inn':'lc_to'):'lc',x,'',Object.assign({},sid,{t}),X.length>1?{note:'Phiếu ghi '+X.length+' xe → mỗi xe 1 lệnh'}:null));continue}
  if(l.kind==='xuat'){const src=l.src||'nm',ds=l.dest,X=splitXe(l.xe),x=X[0]||'';const kg=(l.lines||[]).reduce((s,r)=>s+num(r.q)*num(r.g||r.w*1000||0)/1000,0);const t='④ Xuất '+(src==='thue'||String(src).startsWith('t')?'kho thuê':'NM')+' → '+({hn:'Kho HN',thue:'kho thuê',dong:'kho thuê',nm:'về NM',mau:'hàng mẫu',ban:'bán tại NM'}[ds]||ds);
   const fromT=src==='thue'||String(src).startsWith('t:');
   if(ds==='hn')add(fromT?'ghl_hn':'x_hn',x,'',Object.assign(sid,{t}));
   else if(ds==='thue'||ds==='dong'){const allB=(l.lines||[]).length&&(l.lines||[]).every(r=>r.t==='bl');add('x_ghl',x,'',Object.assign(sid,{t}),{acc:allB?'627':'641'})}
   else if(ds==='nm'&&fromT)add('ghl_x',x,'',Object.assign(sid,{t}),{note:'Đơn giá tạm (file chưa có dòng này)'});
   else skip.push({l,why:'Không phải chuyến xe công ty ('+t+')'});continue}
  if(l.kind==='dg'&&Array.isArray(l.fromK)&&l.fromK.length){add('ghl_x',splitXe(l.xe)[0],'',Object.assign(sid,{t:'③ Đóng gói lấy từ kho thuê'}),{note:'Đơn giá tạm (file chưa có dòng này)'});continue}
  if(l.kind==='cxuat'&&!l.huy&&!l.adj){const G=new Set((l.lines||[]).filter(r=>num(r.q)>0).map(r=>r.g));const K=[...new Set((l.lines||[]).filter(r=>r.k).map(r=>r.k))];
   if(G.has('win'))add('vin','','cx',Object.assign({},sid,{t:'Xưởng chuối ④ – Winmart'}),{note:'Sọt / điểm Aeon: lái xe báo khi hoàn thành'});
   if([...G].some(g=>g!=='win'&&g!=='huy'))add('hn_diem','','cx',Object.assign({},sid,{t:'Xưởng chuối ④ – '+(K.filter(k=>!/winmart/i.test(k)).slice(0,6).join(', ')||'Kho HN')}))}}
 /* v10 (31/12/2026, duyệt 10:52): cùng ngày có ④ Nhà máy → Kho HN và ④ Xưởng chuối → Kho HN → gộp 1 lệnh (lương 1 chuyến, 2 phiếu chuyển kho) */
 const xh=[...M.values()].filter(s=>s.k==='x_hn'),hd=[...M.values()].filter(s=>s.k==='hn_diem');
 if(xh.length&&hd.length){const id='A'+d.replace(/-/g,'')+'-hb_hn-x',g={id,k:'hb_hn',xe:(xh.find(s=>s.xe)||{}).xe||'',src:[],acc:'641',note:['Gộp Nhà máy + Xưởng chuối cùng ra Kho HN']};
  xh.concat(hd).forEach(s=>{M.delete(s.id);s.src.forEach(x=>{if(!g.src.some(y=>y.id===x.id))g.src.push(x)});s.note.forEach(t=>{if(!g.note.includes(t))g.note.push(t)})});M.set(id,g)}
 return {S:[...M.values()],skip}}
const amtPlan=r=>num(r.p)+num(r.ht);
/* ---------- Điểm đi / giao (v4) ---------- */
const STQ=['Nhà máy','Xưởng chuối','Kho thuê GHL','Kho Vân Hồ','Kho HN','Giao Aeon','Lấy thùng giấy','Lấy xốp','Lấy vật tư','Giao đơn xuất khẩu'];
const TUYEN=[['Nhà máy + Xưởng → Kho HN',[['Nhà máy','lay'],['Xưởng chuối','lay'],['Kho HN','giao']]],['Nhà máy + Xưởng → GHL → Kho HN',[['Nhà máy','lay'],['Xưởng chuối','lay'],['Kho thuê GHL','giao'],['Kho HN','giao']],'kt_hn'],['Nhà máy + Xưởng → Vân Hồ → Kho HN',[['Nhà máy','lay'],['Xưởng chuối','lay'],['Kho Vân Hồ','giao'],['Kho HN','giao']],'kt_hn'],['Nhà máy → Kho Vân Hồ',[['Nhà máy','lay'],['Kho Vân Hồ','giao']]],['GHL → Vân Hồ',[['Kho thuê GHL','lay'],['Kho Vân Hồ','giao']]],['Nhà máy → Vân Hồ → Kho HN',[['Nhà máy','lay'],['Kho Vân Hồ','giao'],['Kho HN','giao']]],['Nhà máy → GHL → Vân Hồ',[['Nhà máy','lay'],['Kho thuê GHL','giao'],['Kho Vân Hồ','giao']]]];
const stOf=o=>Array.isArray(o&&o.stops)?o.stops:[];
const pcSum=o=>stOf(o).reduce((t,x)=>t+(x.pc!=null&&x.pc!==''?num(x.pc):0),0);
const pcMiss=o=>stOf(o).filter(x=>x.add&&(x.pc==null||x.pc==='')).length;
const stEdit=o=>['new','run','back','wait'].includes(o.st)&&!locked(o.date);
const actN=a=>a==='lay'?'Lấy':'Giao';
function stRow(x,i,o,mg){const pc=x.pc!=null&&x.pc!==''?`<div class="dx-pc">+${fm(x.pc)}</div>`:x.add?`<div class="dx-pc e">chưa điền</div>`:'';const dn=x.done&&x.done.t?new Date(x.done.t+7*36e5).toISOString().slice(11,16):'';
 return `<div class="dx-st"${mg?` data-si="${i}"`:''}><div class="dx-dot ${x.done||(o&&['wait','ok'].includes(o.st)&&!opsOf(x).length)?'g':x.add?'o':''}">${i+1}</div><div style="flex:1;min-width:0"><div class="dx-sn">${esc(x.n)}${x.add?'<span class="dx-tg">Thêm</span>':''}</div><div class="dx-sm">${opsOf(x).length?'':actN(x.act)}${x.note?(opsOf(x).length?'':' · ')+esc(x.note):''}${x.drv?' · lái xe thêm':''}${dn?` <b style="color:var(--good)">✓ ${x.done.mg?'xác nhận':(opsOf(x).some(op=>op.act==='giao')?'đã giao':'đã lấy')} ${dn}</b>`:''}</div>${opsH(x)}</div>${mg?pc:''}</div>`}
const stLine=o=>stOf(o).length?'📍 '+stOf(o).map(x=>x.n).join(' → '):'';
/* ---------- v6 (29/12/2026, duyệt 16:43): điểm có hàng (lấy / giao), danh mục điểm, dán tin nhắn, hàng trên xe, xe thuê ngoài, lái xe bấm từng điểm ---------- */
const LOCS0=[{k:'NM',n:'Nhà máy',t:'kho'},{k:'XC',n:'Xưởng chuối',t:'kho'},{k:'GHL',n:'Kho thuê GHL',t:'thue',luu:14500,boc:45000},{k:'VH',n:'Kho Vân Hồ (đông thuê)',t:'thue',luu:13000,boc:60000},{k:'HN',n:'Kho HN',t:'kho'}];
const locs=()=>{const L=(S.cfg||{}).locs;return Array.isArray(L)&&L.length?L:LOCS0};
const locN=k=>(locs().find(x=>x.k===k)||{}).n||k||'';
function locOf(t){const s=' '+noAcc(t).replace(/[^a-z0-9]+/g,' ')+' ';if(/ van ho /.test(s))return 'VH';if(/ ghl | kho thue /.test(s))return 'GHL';if(/ xuong /.test(s))return 'XC';if(/ nha ?may | nm /.test(s))return 'NM';if(/ ha ?noi | hn /.test(s))return 'HN';return ''}
function itemOf(name){const s=noAcc(name).replace(/\s+/g,' ').trim();if(!s||!S.I||!S.I.size)return null;let best=null;
 for(const[c,it]of S.I){const n=noAcc(it.n||'').replace(/\s+/g,' ').trim();if(n===s)return Object.assign({c},it);
  const ts=s.split(' ');if(ts.every(t=>(' '+n+' ').includes(' '+t+' '))&&!n.split(' ').some(w=>/\d/.test(w)&&!ts.includes(w))&&(!best||n.length<best.len))best={c,it,len:n.length}}
 return best?Object.assign({c:best.c},best.it):null}
const kgName=n=>{const m=String(n||'').match(/(\d+(?:[.,]\d+)?)\s*(kg|g)(?![a-z])/i);return m?parseFloat(m[1].replace(',','.'))*(m[2].toLowerCase()==='kg'?1:0.001):0};
function mkLine(n,q,u){n=String(n||'').trim();q=num(q);const it=itemOf(n);u=String(u||'').trim()||(it&&it.su)||'';
 const kg=/^kg$/i.test(u)?q:(it&&it.k&&!/^kg$/i.test(it.su||'')?q*num(it.k):q*kgName(n));return {c:it?it.c:'',n:it?it.n:n,q,u,kg:Math.round(kg*100)/100}}
/* Tin nhắn dạng: "Lệnh từ nhà máy ra kho hà nội" / "Sắn 250g: 900 hộp" */
function parseMsg(t){const F=[];let cur=null;const bad=[];
 for(let ln of String(t||'').split(/\n+/)){ln=ln.trim();if(!ln)continue;
  const L=ln.match(/^(.+?)\s*[:：]\s*(\d[\d.,]*)\s*(.*)$/);
  if(L){if(!cur){bad.push(ln);continue}const q=num(L[2]);if(q>0)cur.L.push(mkLine(L[1].replace(/^[-•*+\s]+/,''),q,(L[3]||'').split(/\s+/)[0]));continue}
  const h=ln.replace(/[:：]\s*$/,'').replace(/^(lệnh|lenh)\s+/i,'').replace(/^(hàng|hang)\s+/i,'').replace(/^(từ|tu)\s+/i,'');
  const m=h.match(/^(.+?)\s+(?:ra|về|ve|đến|den|sang|tới|toi|đi|->|→)\s+(.+)$/i);
  if(m){const fr=locOf(m[1]),to=locOf(m[2]);if(fr&&to&&fr!==to){cur={fr,to,L:[]};F.push(cur);continue}}
  if(!/^(mai|ngày|ngay|hôm|hom)\b/i.test(ln))bad.push(ln)}
 return {F:F.filter(f=>f.L.length),bad}}
function routeOf(F){const st=[],done=new Set(),on=new Set();if(!F.length)return st;let cur=F[0].fr,g=0;
 while(g++<40){const O=[];F.forEach((f,i)=>{if(on.has(i)&&f.to===cur){O.push({act:'giao',ot:f.fr,L:f.L.map(l=>Object.assign({},l))});on.delete(i);done.add(i)}});
  F.forEach((f,i)=>{if(!on.has(i)&&!done.has(i)&&f.fr===cur){O.push({act:'lay',ot:f.to,L:f.L.map(l=>Object.assign({},l))});on.add(i)}});
  if(O.length)st.push({n:locN(cur),loc:cur,act:O[0].act,ops:O,add:0});
  const pend=F.map((f,i)=>i).filter(i=>!on.has(i)&&!done.has(i));if(!pend.length&&!on.size)break;
  cur=pend.length?F[pend[0]].fr:F[[...on][0]].to}
 return st}
const opsOf=x=>Array.isArray(x&&x.ops)?x.ops:[];
const flatL=x=>{const R=[];opsOf(x).forEach((op,oi)=>(op.L||[]).forEach((l,li)=>R.push([oi,li])));return R};
function lqOf(x,oi,li){const d=x&&x.done;if(d&&Array.isArray(d.q)){const k=flatL(x).findIndex(([a,b])=>a===oi&&b===li);if(k>=0&&d.q[k]!=null)return num(d.q[k])}return num(((opsOf(x)[oi]||{}).L||[])[li]?opsOf(x)[oi].L[li].q:0)}
const opsH=x=>opsOf(x).map((op,oi)=>`<div class="dx-op"><span class="dx-tg2 ${op.act==='lay'?'lay':'giao'}">${actN(op.act)}</span> <span class="dx-sm">${op.ot?(op.act==='lay'?'đi ':'từ ')+esc(locN(op.ot)):''}</span>${(op.L||[]).map((l,li)=>{const q=lqOf(x,oi,li);return `<div class="dx-ln"><span>${esc(l.n)}</span><span>${fm(q)} ${esc(l.u||'')}${x.done&&q!==num(l.q)?` <s class="tiny muted">${fm(l.q)}</s>`:''}</span></div>`}).join('')}</div>`).join('');
function legs(o){const L=stOf(o),R=[],on={};let kg=0;
 L.forEach((x,i)=>{opsOf(x).forEach((op,oi)=>(op.L||[]).forEach((l,li)=>{const q=lqOf(x,oi,li),k=num(l.q)?num(l.kg)*q/num(l.q):0,s=op.act==='lay'?1:-1;on[l.n]=(on[l.n]||0)+s*q;kg+=s*k}));
  if(i<L.length-1)R.push({a:x.n,b:L[i+1].n,kg:Math.max(0,Math.round(kg)),it:Object.entries(on).filter(([,q])=>q>0.001)})});return R}
const legsH=o=>{const R=legs(o);return R.length&&stOf(o).some(x=>opsOf(x).length)?`<div class="dx-box"><b>🚚 Hàng trên xe từng chặng</b><table class="dx-t">${R.map(r=>`<tr><td>${esc(r.a)} → ${esc(r.b)}<div class="tiny muted">${r.it.length?esc(r.it.map(([n,q])=>n.replace(/\s*–.*$/,'')+' '+fm(q)).join(' · ')):'xe trống'}</div></td><td>≈ ${fm(r.kg)} kg</td></tr>`).join('')}</table></div>`:''};
const nextSt=o=>stOf(o).findIndex(x=>!x.done);
const extH=o=>o.ext?`🚛 Xe thuê ngoài · ${esc(o.nx||'')}${o.bsx?' · '+esc(o.bsx):''}${o.tien?' · thuê '+fm(o.tien)+' đ':''}`:'';

/* v7 (29/12/2026) – Phiếu chuyển kho sinh từ lệnh: mỗi luồng kho đi → kho đến = 1 phiếu CK-yymmdd-nn (o.ck[{k,no,fix}]). Trạng thái suy từ điểm lái xe bấm: Nháp → Trên xe → Đã nhập / Lệch. Chưa ghi tồn MISA (bước 5). */
const isKho=k=>!!k&&locs().some(x=>x.k===k);
function ckFlows(stops){const M=new Map();const g=(f,t)=>{const k=f+'>'+t;if(!M.has(k))M.set(k,{k,f,t,L:[],sl:-1,sg:-1,dl:null,dg:null});return M.get(k)};
 const row=(fl,l)=>{const key=l.c||noAcc(l.n);let r=fl.L.find(x=>x.key===key);if(!r){r={key,c:l.c||'',n:l.n,u:l.u||'',pt:num(l.pt)||0,kg1:num(l.q)?num(l.kg)/num(l.q):0,qpl:0,qpg:0,ql:0,qg:0};fl.L.push(r)}return r};
 (stops||[]).forEach((x,i)=>{if(!isKho(x.loc))return;opsOf(x).forEach((op,oi)=>{if(!isKho(op.ot)||op.ot===x.loc)return;const lay=op.act==='lay',fl=lay?g(x.loc,op.ot):g(op.ot,x.loc);
  if(lay){fl.sl=i;fl.dl=x.done||null}else{fl.sg=i;fl.dg=x.done||null}
  (op.L||[]).forEach((l,li)=>{const r=row(fl,l),q=lqOf(x,oi,li);if(lay){r.qpl+=num(l.q);r.ql+=q}else{r.qpg+=num(l.q);r.qg+=q}})})});
 return [...M.values()].map(fl=>{const hL=fl.sl>=0,hG=fl.sg>=0;fl.L.forEach(r=>{r.qp=hL?r.qpl:r.qpg;if(!hL)r.ql=r.qg;if(!hG)r.qg=r.ql});
  const out=hL?!!fl.dl:!!fl.dg;let st='nhap';if(out)st='xe';if(out&&hG&&fl.dg)st=fl.L.some(r=>Math.abs(r.ql-r.qg)>1e-6)?'lech':'ok';
  fl.st=st;fl.kg=fl.L.reduce((t,r)=>t+(st==='nhap'?r.qp:r.ql)*r.kg1,0);return fl})}
function ckNos(o,stops){const F=ckFlows(stops),d=o.date,old=o.ck||[];const res=F.map(fl=>{const e=old.find(c=>c.k===fl.k);return e?Object.assign({},e):{k:fl.k,no:''}});
 const used=[...S.dx.values()].filter(x=>x.type==='ldx'&&x.date===d&&x.id!==o.id).flatMap(x=>x.ck||[]).concat(res).map(c=>c.no).filter(Boolean);
 let n=used.reduce((m,s)=>Math.max(m,+String(s).slice(-2)||0),0);const p='CK-'+d.slice(2,4)+d.slice(5,7)+d.slice(8,10)+'-';
 res.forEach(c=>{if(!c.no)c.no=p+String(++n).padStart(2,'0')});return res}
const CKS={nhap:['Nháp','n'],xe:['Trên xe','x'],ok:['Đã nhập','g'],lech:['Lệch – chờ xử lý','w'],fix:['Lệch – đã xử lý','g']};
const ckC=st=>{const s=CKS[st]||[st,'n'];return `<span class="dx-c ${s[1]}">${s[0]}</span>`};
function ckList(o){return ckFlows(stOf(o)).map(fl=>{const m=(o.ck||[]).find(c=>c.k===fl.k)||{};return Object.assign(fl,{no:m.no||'',fix:m.fix||null,st:fl.st==='lech'&&m.fix?'fix':fl.st})})}
const tAt=d=>d&&d.t?new Date(d.t+7*36e5).toISOString().slice(11,16):'';
const ckDiff=x=>x.L.filter(l=>Math.abs(l.ql-l.qg)>1e-6).map(l=>(l.qg<l.ql?'thiếu ':'thừa ')+fm(Math.abs(l.ql-l.qg))+' '+l.u+' '+l.n).join(' · ');
const FIXN={hh:'Hao hụt vận chuyển',lx:'Lái xe chịu',sx:'Sửa số xuất (lấy sai)'};
const FIXD={hh:'Ghi giảm hàng đi đường → chi phí (641/627 theo loại hàng)',lx:'Trừ lương lái xe theo giá vốn',sx:'Kho đi thực xuất bằng số giao, phần chênh trả về tồn kho đi'};
function ckH(o){const R=ckList(o);if(!R.length)return '';
 return `<div class="dx-box"><b>📄 Phiếu chuyển kho (${R.length})</b><div class="tiny muted">Mỗi luồng kho đi → kho đến = 1 phiếu. Lái xe bấm Đã lấy = xuất kho đi (vào hàng trên xe); Đã giao = nhập kho đến.</div>${R.map((x,i)=>`<div class="dx-ck"${x.st==='lech'&&isMgr()?` data-fx="${i}" style="cursor:pointer"`:''}><div class="dx-ckh"><b>${esc(x.no||'(chưa đánh số)')}</b>${ckC(x.st)}</div><div style="font-size:14px">${esc(locN(x.f))} → ${esc(locN(x.t))}</div>
  ${x.L.map(l=>{const df=(x.st==='lech'||x.st==='fix')&&Math.abs(l.ql-l.qg)>1e-6;return `<div class="dx-ln"><span>${l.c?'':'⚠ '}${esc(l.n)}</span><span>${df?`lấy ${fm(l.ql)} · giao ${fm(l.qg)}`:fm(x.dg?l.qg:x.st!=='nhap'?l.ql:l.qp)} ${esc(l.u)}${esc(thH(Object.assign({},l,{q:x.dg?l.qg:x.st!=='nhap'?l.ql:l.qp})))}</span></div>`}).join('')}
  <div class="dx-ckt">${x.st==='nhap'?'Chưa lấy hàng':'Xuất '+(tAt(x.dl)||tAt(x.dg))}${x.dg?' · Nhập '+tAt(x.dg):x.st==='xe'?' · chờ giao '+esc(locN(x.t)):''}${x.st==='lech'?` · <b style="color:var(--warn)">${esc(ckDiff(x))}</b>${isMgr()?' · bấm để xử lý':''}`:''}${x.fix?` · ${esc(FIXN[x.fix.how]||'')}: ${esc(x.fix.note||'')} (${esc(x.fix.nm||'')})`:''}</div></div>`).join('')}</div>`}
function fixForm(o,i){const x=ckList(o)[i];if(!x)return;let how='hh';
 sheet(`<div class="dx-shh"><b>Xử lý lệch · ${esc(x.no)}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="dx-box">${x.L.filter(l=>Math.abs(l.ql-l.qg)>1e-6).map(l=>`${esc(l.n)}: lấy tại ${esc(locN(x.f))} <b>${fm(l.ql)}</b> · giao ${esc(locN(x.t))} <b>${fm(l.qg)}</b> → <b style="color:var(--bad)">${l.qg<l.ql?'thiếu':'thừa'} ${fm(Math.abs(l.ql-l.qg))} ${esc(l.u)}</b>`).join('<br>')}</div>
 <div class="lab">Nguyên nhân / cách xử lý</div><div id="fxO">${Object.keys(FIXN).map(k=>`<div class="dx-opt${k===how?' on':''}" data-h="${k}"><b>${FIXN[k]}</b><div class="tiny muted">${FIXD[k]}</div></div>`).join('')}</div>
 <label class="f" style="margin-top:8px"><span class="lab">Ghi chú (bắt buộc)</span><input id="fxN" maxlength="200" placeholder="vd thùng rách khi bốc tại GHL"></label>
 <div class="tiny muted">Lưu người, giờ, lý do vào lịch sử lệnh (phục vụ kiểm toán). Hạch toán theo cách chọn làm khi gửi MISA.</div>
 <div class="dx-btns"><button class="btn pri" id="fxOk">Xác nhận xử lý</button></div>`);
 $('#xC').onclick=()=>openLx(S.dx.get(o.id)||o);
 $$('#fxO [data-h]').forEach(b=>b.onclick=()=>{how=b.dataset.h;$$('#fxO [data-h]').forEach(y=>y.classList.toggle('on',y===b))});
 $('#fxOk').onclick=async()=>{const note=$('#fxN').value.trim();if(note.length<3)return toast('Ghi lý do (ít nhất 3 ký tự)');const o2=S.dx.get(o.id)||o,nm=(S.st&&S.st.name)||'Quản lý';
  const ck=(o2.ck&&o2.ck.length?o2.ck:ckNos(o2,stOf(o2))).map(c=>c.k===x.k?Object.assign({},c,{fix:{how,note,by:S.me.uid,nm,t:Date.now()}}):c);
  await put(o2,{ck},'Xử lý lệch '+(x.no||x.k)+': '+FIXN[how]+' – '+note+' ('+nm+')');close()}}
function viewTx(v){const from=addD(today(),-13),td=today();const O=[...S.dx.values()].filter(o=>o.type==='ldx'&&o.date>=from&&o.st!=='cancel');
 const R=[],LE=[];O.forEach(o=>{ckList(o).forEach(x=>{if(x.st==='lech')LE.push({o,x});if(x.st==='xe')x.L.forEach(l=>R.push({o,no:x.no,t:locN(x.t),n:l.n,u:l.u,q:l.ql,kg:l.ql*l.kg1}))});
  if(!stOf(o).some(s=>opsOf(s).length)&&CKK.includes(o.k)&&o.st==='run')gOf(o).forEach(g=>R.push({o,no:'',t:'Kho HN',n:g.n||g.c,u:g.u,q:num(g.q),kg:num(g.kg)||0}))});
 const byO=new Map();R.forEach(r=>{if(!byO.has(r.o.id))byO.set(r.o.id,[]);byO.get(r.o.id).push(r)});
 const xe=new Set([...byO.keys()].map(id=>{const o=S.dx.get(id);return o.xe||o.bsx||id})).size,kg=R.reduce((t,r)=>t+r.kg,0);
 const D=new Map();R.forEach(r=>{const k=r.t+'|'+r.n+'|'+r.u;D.set(k,(D.get(k)||0)+r.q)});const DK=[...new Set(R.map(r=>r.t))];
 v.innerHTML=`<div class="dx-kp"><div><b>${xe}</b><span>xe đang chở</span></div><div><b>${fm(kg)}</b><span>kg trên xe</span></div><div><b style="color:${LE.length?'var(--warn)':'inherit'}">${LE.length}</b><span>phiếu lệch</span></div></div>
 ${[...byO.entries()].map(([id,rs])=>{const o=S.dx.get(id),old=o.date<td;return `<div class="dx-it ${old?'r':''}" data-o="${esc(id)}"><div class="t">${esc(o.ext?(o.bsx||o.nx||'Xe thuê ngoài'):(o.xe||'chưa có xe'))} · ${esc(o.no)}</div><div class="s">${esc(o.ext?'Xe thuê ngoài':(o.drvName||''))} · ${dm(o.date)}${old?' · <b style="color:var(--bad)">⚠ quá ngày chưa giao – kiểm tra / lái xe quên bấm</b>':''}</div>
  <table class="dx-tb"><tr><th>Hàng</th><th>Phiếu</th><th>Đến</th><th>SL</th></tr>${rs.map(r=>`<tr><td>${esc(r.n)}</td><td>${esc(r.no?'CK-'+r.no.slice(-2):'theo lệnh')}</td><td>${esc(r.t)}</td><td>${fm(r.q)} ${esc(r.u)}</td></tr>`).join('')}</table></div>`}).join('')||'<div class="empty">Không có hàng trên xe.</div>'}
 ${DK.length?`<div class="sec" style="margin-top:10px">Đang đến theo kho</div>${DK.map(k=>`<div class="dx-it" style="cursor:default"><table class="dx-tb"><tr><th>${esc(k)}</th><th>Đang đến</th></tr>${[...D.entries()].filter(([x])=>x.split('|')[0]===k).map(([x,q])=>{const p=x.split('|');return `<tr><td>${esc(p[1])}</td><td>${fm(q)} ${esc(p[2])}</td></tr>`}).join('')}</table></div>`).join('')}`:''}
 ${LE.length?`<div class="sec" style="margin-top:10px">Phiếu lệch chờ xử lý (${LE.length})</div>${LE.map(({o,x})=>`<div class="dx-it w" data-o="${esc(o.id)}"><div class="t">${esc(x.no)} · ${esc(locN(x.f))} → ${esc(locN(x.t))}</div><div class="s">${esc(o.no)} · ${dm(o.date)} · ${esc(ckDiff(x))}</div></div>`).join('')}`:''}
 <div class="alert" style="margin-top:10px">Cuối ngày hàng trên xe phải về 0. Còn hàng → chưa giao hoặc lái xe quên bấm. Tồn từng kho (GHL, Vân Hồ, Nhà máy) chưa có số dư đầu – cột tồn sẽ thêm sau khi kiểm kê đầu kỳ; tồn Kho HN xem ở trang Nhập – xuất – tồn.</div>`;
 $$('[data-o]').forEach(el=>el.onclick=()=>{const o=S.dx.get(el.dataset.o);if(o)openLx(o)})}
/* v8 (30/12/2026) – Tồn kho thuê (GHL, Vân Hồ): số dư đầu nhập từ file Excel tồn kho do kho thuê / chị Huyền giữ (tab Tong hop) → dx/sodu-<kho> {type:'sodu',kho,at(mốc hết ngày),lines[{src,c,n,q,u,kg}],ok}; tồn = số dư + nhận − xuất theo phiếu chuyển kho của lệnh sau mốc; cảnh báo lấy vượt tồn khi nhập luồng. */
const thueK=()=>locs().filter(x=>x.t==='thue');
const sdOf=k=>S.dx.get('sodu-'+k)||null;
const lkey=(c,n)=>c||noAcc(n).replace(/\s+/g,' ').trim();
function sdMap(n){n=noAcc(n).replace(/(\d)\s+(kg|g)\b/g,'$1$2').replace(/[^a-z0-9]+/g,' ').trim();const t=' '+n+' ';
 if(/ \d+([.,]\d+)? ?kg /.test(t)&&/ 1[0-9] ?kg /.test(t)&&!/ \d{2,3}g /.test(t))return null;
 const jul=/ julia /.test(t),xk=/ xk /.test(t);let best=null;
 for(const[c,it]of S.I){const nm=String(it.n||''),ij=/julia/i.test(nm);if(ij!==jul)continue;if(xk&&!/xk/i.test(nm))continue;
  const b=noAcc(nm.split(' – ')[0]).replace(/[^a-z0-9]+/g,' ').trim();if(!b)continue;if(b.split(' ').every(w=>t.includes(' '+w+' '))&&(!best||b.length>best.l))best={c,it,l:b.length}}
 return best}
const sdBtp=n=>{const t=' '+noAcc(n).replace(/(\d)\s+(kg)\b/g,'$1$2').replace(/[^a-z0-9]+/g,' ')+' ';return / 1[0-9] ?kg /.test(t)&&!/ \d{2,3}g /.test(t)};
function sdLine(src,kg,c){const it=c&&S.I.get(c);if(it){const k=num(it.k)||1;return {src,c,n:it.n,q:Math.round(kg/k*100)/100,u:it.su||'',kg}}return {src,c:'',n:src,q:kg,u:'kg',kg,btp:sdBtp(src)?1:0}}
function tonOf(k,excl){const sd=sdOf(k);if(!sd)return null;const M=new Map();
 (sd.lines||[]).forEach(l=>{const key=lkey(l.c,l.n);const r=M.get(key)||{key,c:l.c,n:l.n,u:l.u,kg1:num(l.q)?num(l.kg)/num(l.q):0,sd:0,nh:0,xu:0,xe:0};r.sd+=num(l.q);M.set(key,r)});
 const add=(l,f,q)=>{const key=lkey(l.c,l.n);const r=M.get(key)||{key,c:l.c,n:l.n,u:l.u,kg1:l.kg1||0,sd:0,nh:0,xu:0,xe:0};r[f]+=q;M.set(key,r)};
 [...S.dx.values()].forEach(o=>{if(o.type!=='ldx'||o.st==='cancel'||o.date<=sd.at||o.id===excl)return;ckList(o).forEach(x=>{if(x.st==='nhap')return;
  if(x.f===k)x.L.forEach(l=>add(l,'xu',l.ql));if(x.t===k){if(x.st==='xe')x.L.forEach(l=>add(l,'xe',l.ql));else x.L.forEach(l=>add(l,'nh',l.qg))}})});
 M.forEach(r=>r.ton=Math.round((r.sd+r.nh-r.xu)*100)/100);return {sd,M}}
const fq=v=>{const x=Math.round(num(v)*100)/100;return x.toLocaleString('vi-VN',{maximumFractionDigits:2})};
function tonChk(k,L){const T=tonOf(k);if(!T)return null;const need=new Map();L.forEach(l=>{const key=lkey(l.c,l.n);need.set(key,(need.get(key)||0)+num(l.q))});
 return L.map(l=>{const key=lkey(l.c,l.n),r=T.M.get(key),ton=r?r.ton:0,q=need.get(key)||0;return {key,n:l.n,u:l.u||(r&&r.u)||'',ton,q,over:q>ton+1e-6}})}
async function xlsxLib(){if(window.XLSX)return 1;await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});return !!window.XLSX}
function sdParse(rows){let h=-1,cn=-1,ct=-1;for(let i=0;i<Math.min(rows.length,40);i++){const r=rows[i].map(x=>noAcc(String(x||'')));const a=r.findIndex(x=>/ten vat tu/.test(x)),b=r.findIndex(x=>/ton cuoi/.test(x));if(a>=0&&b>=0){h=i;cn=a;ct=b;break}}
 if(h<0)return {err:'Không thấy dòng tiêu đề "Tên Vật Tư" và "Tồn cuối kỳ" (chọn đúng file, tab Tong hop).'};
 const L=[];let tong=null;for(let i=h+1;i<rows.length;i++){if(rows[i].some(x=>/tong cong/.test(noAcc(String(x||''))))){tong=num(rows[i][ct]);continue}const n=String(rows[i][cn]||'').trim(),t=num(rows[i][ct]);if(!n||/^tong/i.test(noAcc(n))||!t)continue;const m=sdMap(n);L.push(sdLine(n,t,m?m.c:''))}return {L,tong}}
function sdForm(k,draft){const sd=sdOf(k),kn=locN(k);let D=draft||(sd?JSON.parse(JSON.stringify(sd)):{kho:k,at:addD(today(),-1),lines:[],src:''});const ed=!(sd&&sd.ok)||!!draft;
 const opts=cur=>`<option value="">– theo tên –</option>${[...S.I.entries()].map(([c,it])=>`<option value="${esc(c)}"${c===cur?' selected':''}>${esc(c)} · ${esc(it.n)}</option>`).join('')}`;
 const tkg=D.lines.reduce((t,l)=>t+num(l.kg),0),nm=D.lines.filter(l=>!l.c&&!l.btp).length;
 sheet(`<div class="dx-shh"><b>Số dư đầu · ${esc(kn)}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="dx-box">📄 Nguồn: ${esc(D.src||'file tồn kho (tab Tong hop)')}<div class="tiny muted">Mốc số dư: hết ngày ${dm(D.at)}/${String(D.at).slice(0,4)} · sau mốc app tính theo phiếu chuyển kho của lệnh xe</div>${sd&&sd.ok?`<div class="tiny" style="color:var(--good);font-weight:700;margin-top:4px">✓ Kế toán duyệt: ${esc(sd.ok.nm||'')} ${new Date(sd.ok.t+7*36e5).toISOString().slice(0,10).split('-').reverse().slice(0,2).join('/')}</div>`:sd?'<div class="tiny" style="color:var(--warn);font-weight:700;margin-top:4px">Chưa duyệt</div>':''}</div>
 ${ed?`<div class="grid2"><label class="f"><span class="lab">Mốc (hết ngày)</span><input id="sdAt" type="date" value="${esc(D.at)}"></label><label class="f"><span class="lab">File Excel tồn kho</span><input id="sdF" type="file" accept=".xlsx,.xls"></label></div><div class="tiny muted">Tải file trên Drive về dạng Excel (Tệp → Tải xuống → .xlsx) rồi chọn ở đây. App đọc tab "Tong hop": cột Tên Vật Tư + Tồn cuối kỳ (kg).</div>`:''}
 ${D.lines.length?`<div class="dx-kp"><div><b>${D.lines.length}</b><span>dòng còn tồn</span></div><div><b>${fq(tkg)}</b><span>kg</span></div><div><b style="color:${nm?'var(--warn)':'inherit'}">${nm}</b><span>chưa có mã</span></div></div>
 ${D.tong!=null&&Math.abs(num(D.tong)-tkg)>0.01?`<div class="alert r" style="margin-top:6px">Ô "Tổng cộng" trên file ghi ${fq(D.tong)} kg – các dòng cộng lại ${fq(tkg)} kg (lệch ${fq(tkg-num(D.tong))} kg). App lấy theo từng dòng; nên sửa công thức tổng trên file.</div>`:''}
 <table class="dx-tb"><tr><th>Tên trên file</th><th>Mã app</th><th>Số dư</th></tr>${D.lines.map((l,i)=>`<tr><td style="font-size:13px">${esc(l.src)}</td><td style="font-size:12px">${ed?`<select data-sc="${i}" style="max-width:120px;font-size:13px;min-height:34px">${opts(l.c)}</select>${l.c?'':l.btp?'<div><span class="dx-c n">BTP kg</span></div>':'<div style="color:var(--warn)">⚠ chưa có mã</div>'}`:l.c?`<span style="color:var(--good)">${esc(l.c)}</span>`:l.btp?'<span class="dx-c n">BTP kg</span>':'<span style="color:var(--warn)">⚠ chưa có mã</span>'}</td><td>${fq(l.q)} ${esc(l.u)}</td></tr>`).join('')}</table>`:'<div class="empty">Chưa có số dư – chọn file.</div>'}
 <div class="dx-btns">${ed&&D.lines.length?`<button class="btn pri" id="sdSv">Lưu số dư</button>`:''}${sd&&!sd.ok&&!draft&&['admin','ketoan','ketoantt'].includes(role())?`<button class="btn pri" id="sdOk">✓ Kế toán duyệt số dư</button>`:''}${sd&&sd.ok&&!draft?`<button class="btn" id="sdRe">Nhập lại số dư</button>`:''}</div>`);
 $('#xC').onclick=()=>{close();render()};
 $$('[data-sc]').forEach(s=>s.onchange=()=>{const i=+s.dataset.sc,l=D.lines[i];D.lines[i]=sdLine(l.src,l.kg,s.value);sdForm(k,Object.assign({},D))});
 const f=$('#sdF');if(f)f.onchange=async()=>{const file=f.files[0];if(!file)return;try{if(!await xlsxLib())return toast('Chưa tải được thư viện Excel');const wb=XLSX.read(await file.arrayBuffer());const sn=wb.SheetNames.find(n=>/tong ?hop/i.test(noAcc(n)))||wb.SheetNames[0];
  const P=sdParse(XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,defval:''}));if(P.err)return toast(P.err);D=Object.assign({},D,{at:$('#sdAt').value||D.at,lines:P.L,src:file.name+' · tab '+sn,tong:P.tong});sdForm(k,D)}catch(e){toast('Lỗi đọc file: '+(e.message||e))}};
 const at=$('#sdAt');if(at)at.onchange=()=>{D.at=at.value};
 const sv=$('#sdSv');if(sv)sv.onclick=async()=>{if(TEST)return toast('Chạy thử – không ghi');if(!/^\d{4}-\d{2}-\d{2}$/.test(D.at||''))return toast('Chọn mốc ngày');const nmU=(S.st&&S.st.name)||'Quản lý';
  const doc={type:'sodu',kho:k,at:D.at,src:D.src||'',lines:D.lines,at2:Date.now(),by:S.me.uid,nm:nmU,ok:null,hist:((sd&&sd.hist)||[]).concat([{t:Date.now(),by:S.me.uid,a:'Lưu số dư '+locN(k)+' mốc '+D.at+': '+D.lines.length+' dòng, '+fq(D.lines.reduce((t,l)=>t+num(l.kg),0))+' kg ('+nmU+')'}])};
  try{await S.db.doc('dx/sodu-'+k).set(doc);toast('✓ Đã lưu số dư – chờ kế toán duyệt');close()}catch(e){toast('Lỗi: '+(e.message||e))}};
 const ok=$('#sdOk');if(ok)ok.onclick=async()=>{if(TEST)return toast('Chạy thử – không ghi');const nmU=(S.st&&S.st.name)||'Kế toán';try{await S.db.doc('dx/sodu-'+k).set(Object.assign({},strip(sd),{ok:{by:S.me.uid,nm:nmU,t:Date.now()},hist:(sd.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:'Kế toán duyệt số dư ('+nmU+')'}])}));toast('✓ Đã duyệt');close()}catch(e){toast('Lỗi: '+(e.message||e))}};
 const re=$('#sdRe');if(re)re.onclick=()=>sdForm(k,Object.assign({},JSON.parse(JSON.stringify(sd)),{ok:null}))}
function viewTk(v){const K=thueK();if(!S.ui.tk||!K.some(x=>x.k===S.ui.tk))S.ui.tk=(K[0]||{}).k;const k=S.ui.tk,T=tonOf(k);
 const vu=[...S.dx.values()].filter(o=>o.type==='ldx'&&o.st!=='cancel'&&(o.vuot||[]).some(x=>x.k===k)&&!o.vuotOk);
 let h=`<div class="dx-seg">${K.map(x=>`<button data-tk="${esc(x.k)}" class="${x.k===k?'on':''}">${esc(x.n.replace(/\s*\(.*\)/,''))}</button>`).join('')}</div>`;
 if(!T){h+=`<div class="alert" style="margin-top:8px">${esc(locN(k))} chưa có số dư đầu – chưa tính tồn, chưa cảnh báo vượt tồn được.</div><div class="dx-btns"><button class="btn pri" id="tkSd">Nhập số dư đầu</button></div>`}
 else{const R=[...T.M.values()].filter(r=>Math.abs(r.ton)>1e-6||r.nh||r.xu||r.xe).sort((a,b)=>(b.ton*(b.kg1||1))-(a.ton*(a.kg1||1)));const kg=R.reduce((t,r)=>t+r.ton*(r.kg1||(r.u==='kg'?1:0)),0);const neg=R.filter(r=>r.ton<-1e-6);const nm=(T.sd.lines||[]).filter(l=>!l.c&&!l.btp);
  h+=`<div class="tiny muted" style="margin:6px 0">Số dư đầu: ${esc(T.sd.src||'')} · hết ${dm(T.sd.at)} ${T.sd.ok?'(kế toán duyệt)':'<b style="color:var(--warn)">(chưa duyệt)</b>'} · nhận / xuất theo phiếu chuyển kho từ ${dm(addD(T.sd.at,1))}</div>
  <div class="dx-it" style="cursor:default"><table class="dx-tb"><tr><th>Hàng</th><th>Số dư</th><th>Nhận</th><th>Xuất</th><th>Tồn</th></tr>${R.map(r=>`<tr><td style="font-size:13px">${esc(r.n)}${r.c?'':' <span class="tiny muted">(kg)</span>'}</td><td>${fq(r.sd)}</td><td>${fq(r.nh)}</td><td>${fq(r.xu)}</td><td><b style="${r.ton<0?'color:var(--bad)':''}">${fq(r.ton)}</b></td></tr>`).join('')}</table>
  <div class="tiny muted" style="margin-top:6px">Tổng tồn ≈ ${fq(kg)} kg${R.some(r=>r.xe)?' · đang đến (trên xe): '+R.filter(r=>r.xe).map(r=>fq(r.xe)+' '+r.u+' '+r.n).join(', '):''}</div></div>
  ${neg.length||nm.length||vu.length||!T.sd.ok?`<div class="sec" style="margin-top:10px">Cần xử lý</div>`:''}
  ${!T.sd.ok?`<div class="dx-it w" data-sd="1"><div class="t">Số dư đầu chưa kế toán duyệt</div><div class="s">Bấm để xem, duyệt</div></div>`:''}
  ${neg.length?`<div class="dx-it r"><div class="t">${neg.length} mã tồn âm</div><div class="s">${esc(neg.map(r=>r.n+' '+fq(r.ton)).join(' · '))} → lấy nhiều hơn số dư; kiểm lại số dư / phiếu</div></div>`:''}
  ${vu.map(o=>`<div class="dx-it w" data-o="${esc(o.id)}"><div class="t">${esc(o.no)} lập vượt tồn</div><div class="s">${esc(o.vuot.filter(x=>x.k===k).map(x=>x.n+' lấy '+fq(x.q)+' · tồn app '+fq(x.ton)).join(' · '))} → kế toán kiểm lại</div></div>`).join('')}
  ${nm.length?`<div class="dx-it" data-sd="1"><div class="t">${nm.length} dòng số dư chưa có mã chuẩn</div><div class="s">${esc(nm.map(l=>l.src).join(' · '))} → chọn mã trong Số dư đầu hoặc thêm mã ở Danh mục</div></div>`:''}
  <div class="dx-btns"><button class="btn" id="tkSd">Số dư đầu</button></div>`}
 v.innerHTML=h;$$('[data-tk]').forEach(b=>b.onclick=()=>{S.ui.tk=b.dataset.tk;render()});const sb=$('#tkSd');if(sb)sb.onclick=()=>sdForm(k);$$('[data-sd]').forEach(el=>el.onclick=()=>sdForm(k));$$('[data-o]').forEach(el=>el.onclick=()=>{const o=S.dx.get(el.dataset.o);if(o)openLx(o)})}
/* v9 (30/12/2026) – Báo kho thuê: ảnh "Đề nghị xuất kho" (lấy, báo trước 1 ngày) / "Báo hàng đến" (gửi, trong ngày) gửi Zalo nhóm kho; o.bk['<kho>|lay|gui']={t,by,nm,sig}; cảnh báo lệnh ngày mai chưa báo; số gói/thùng cfg.pt (mặc định PT0, mã có 2 cách đóng thùng) → số thùng trên luồng, phiếu. */
const PT0={TP069:[45],TP042:[13],TP014:[45],TP012:[20,24],TP039:[10],TP097:[13],TP088:[50],TP0035:[30],TP087:[45],TP045:[12,13],TP107:[12],TP8986986:[52],TP072:[10],TP073:[10],TP074:[10]};
const ptMap=()=>Object.assign({},PT0,(S.cfg||{}).pt||{});
const btpKg=n=>{const m=noAcc(n).match(/(?:^|[^0-9])(1[0-9])\s*kg/);return m&&!/\d{2,3}\s*g\b/.test(noAcc(n))?+m[1]:0};
function ptOpts(l){const P=ptMap()[l.c];if(P&&P.length)return P.map(Number).filter(x=>x>0);const k=btpKg(l.n||'');return k&&/^kg$/i.test(l.u||'kg')?[k]:[]}
const ptOf=l=>num(l.pt)||(ptOpts(l)[0]||0);
const thung=l=>{const p=ptOf(l);return p?Math.round(num(l.q)/p*10)/10:0};
const thH=l=>{const t=thung(l);return t?` · ${fq(t)} thùng`:''};
function bkGroups(o){const G=new Map();ckList(o).forEach(x=>{const th=thueK().map(y=>y.k);[[x.f,'lay'],[x.t,'gui']].forEach(([k,lo])=>{if(!th.includes(k))return;const key=k+'|'+lo;if(!G.has(key))G.set(key,{key,k,lo,F:[]});G.get(key).F.push(x)})});
 return [...G.values()].map(g=>{g.L=g.F.flatMap(x=>x.L.map(l=>Object.assign({},l,{q:x.st==='nhap'?l.qp:(g.lo==='lay'?l.ql:l.qg),ot:g.lo==='lay'?x.t:x.f,no:x.no})));g.sig=JSON.stringify(g.L.map(l=>[l.n,num(l.q),ptOf(l)]));const b=(o.bk||{})[g.key];g.st=!b?'no':b.sig!==g.sig?'doi':'ok';g.b=b;return g})}
const bkTm=t=>t?new Date(t+7*36e5).toISOString().slice(11,16)+' '+new Date(t+7*36e5).toISOString().slice(8,10)+'/'+new Date(t+7*36e5).toISOString().slice(5,7):'';
function bkH(o){const G=bkGroups(o);if(!G.length)return '';const ok=G.every(g=>g.st==='ok');
 return `<div class="dx-box"${ok?'':' style="border:1.5px solid var(--warn)"'}><b>📨 Báo kho thuê</b>${G.map(g=>`<div class="dx-ck"><div class="dx-ckh"><b>${esc(locN(g.k))} · ${g.lo==='lay'?'lấy hàng':'gửi hàng'} ${dm(o.date)}</b>${g.st==='ok'?`<span class="dx-c g">Đã báo ${esc(bkTm(g.b.t))}</span>`:g.st==='doi'?'<span class="dx-c w">Đã đổi số – báo lại</span>':'<span class="dx-c w">Chưa báo</span>'}</div>
  <div class="tiny muted">${g.lo==='lay'?'Lấy hàng báo trước 1 ngày':'Gửi hàng báo trong ngày'} · ${g.L.length} dòng · ${fq(g.L.reduce((t,l)=>t+thung(l),0))} thùng</div>
  <div class="dx-btns" style="margin-top:6px"><button class="btn ${g.st==='ok'?'':'pri'}" data-bk="${esc(g.key)}" style="flex:1">📨 ${g.st==='ok'?'Báo lại':'Báo kho '+esc(locN(g.k).replace(/^Kho (thuê )?/,''))+' – tạo ảnh phiếu'}</button></div></div>`).join('')}</div>`}
function bkWarn(){const td=today(),tm=addD(td,1),R=[];[...S.dx.values()].forEach(o=>{if(o.type!=='ldx'||o.st==='cancel'||(o.date!==td&&o.date!==tm))return;bkGroups(o).forEach(g=>{if(g.st==='ok')return;if(g.lo==='lay'||o.date===td)R.push({o,g,late:o.date===td&&g.lo==='lay'})})});
 if(!R.length)return '';return `<div class="alert r" style="margin-bottom:10px">📨 Chưa báo kho thuê:${R.map(r=>`<div data-o="${esc(r.o.id)}" style="margin-top:4px;cursor:pointer">• ${esc(r.o.no)} ${dm(r.o.date)} · ${r.g.lo==='lay'?'lấy':'gửi'} ${esc(locN(r.g.k))} (${fq(r.g.L.reduce((t,l)=>t+thung(l),0))} thùng)${r.late?' <b>– báo muộn</b>':r.g.st==='doi'?' – đã đổi số':''} ›</div>`).join('')}</div>`}
function bkDraw(o,g,note){const W=900,P=40,cv=document.createElement('canvas'),x=cv.getContext('2d');const dv=drvOf(o.drv)||{};
 const rows=g.L.map((l,i)=>{const p=ptOf(l);return [String(i+1),l.n+(p?` (${p} ${btpKg(l.n)&&!l.c?'kg':(l.u||'gói')}/thùng)`:''),thung(l)?fq(thung(l)):'',fq(l.q)+' '+(l.u||''),fq(num(l.q)*(num(l.kg1)||0))]});
 const tt=g.L.reduce((t,l)=>t+thung(l),0),tk=g.L.reduce((t,l)=>t+num(l.q)*(num(l.kg1)||0),0);
 const info=[[g.lo==='lay'?'Ngày lấy hàng':'Ngày hàng đến',dm(o.date)+'/'+o.date.slice(0,4)],['Xe',o.ext?(o.bsx||'')+' (xe thuê: '+(o.nx||'')+')':xeName(o.xe||'')||'—'],['Lái xe',o.ext?'—':((o.drvName||dv.name||'—')+(dv.phone?' · '+dv.phone:''))],[g.lo==='lay'?'Chở về':'Từ',[...new Set(g.L.map(l=>locN(l.ot)))].join(', ')]];
 const H=P*2+200+info.length*40+50+rows.length*46+46+114;cv.width=W*2;cv.height=H*2;x.scale(2,2);x.fillStyle='#fff';x.fillRect(0,0,W,H);x.fillStyle='#111';
 const T=(s,X,Y,f,al)=>{x.font=f||'26px Arial';x.textAlign=al||'left';x.fillText(s,X,Y)};
 const fit=(s,w,f)=>{x.font=f;if(x.measureText(s).width<=w)return s;while(s.length>3&&x.measureText(s+'…').width>w)s=s.slice(0,-1);return s+'…'};
 let y=P+26;T('CÔNG TY TNHH NÔNG NGHIỆP VIBA',P,y,'bold 24px Arial');y+=32;x.fillStyle='#555';T('Gửi: '+locN(g.k),P,y,'22px Arial');x.fillStyle='#111';
 y+=60;T(g.lo==='lay'?'ĐỀ NGHỊ XUẤT KHO':'BÁO HÀNG ĐẾN (GỬI KHO)',W/2,y,'bold 40px Arial','center');y+=38;T('Số: '+[...new Set(g.L.map(l=>l.no).filter(Boolean))].join(', ')+' · Lệnh '+o.no,W/2,y,'24px Arial','center');y+=44;
 info.forEach(([a,b])=>{T(a,P,y,'24px Arial');T(fit(b,W-2*P-220,'bold 24px Arial'),W-P,y,'bold 24px Arial','right');y+=40});
 const C=[P,P+50,P+470,P+570,P+730,W-P];y+=6;x.fillStyle='#eee';x.fillRect(P,y,W-2*P,44);x.fillStyle='#111';['#','Hàng','Thùng','SL','Kg'].forEach((h,i)=>T(h,i<2?C[i]+8:C[i+1]-8,y+30,'bold 22px Arial',i<2?'left':'right'));y+=44;
 rows.forEach(r=>{x.strokeStyle='#ccc';x.beginPath();x.moveTo(P,y);x.lineTo(W-P,y);x.stroke();T(r[0],C[0]+8,y+31,'22px Arial');T(fit(r[1],C[2]-C[1]-16,'22px Arial'),C[1]+8,y+31,'22px Arial');T(r[2],C[3]-8,y+31,'bold 22px Arial','right');T(fit(r[3],C[4]-C[3]-16,'22px Arial'),C[4]-8,y+31,'22px Arial','right');T(r[4],C[5]-8,y+31,'22px Arial','right');y+=46});
 x.strokeStyle='#111';x.beginPath();x.moveTo(P,y);x.lineTo(W-P,y);x.stroke();T('Tổng',C[1]+8,y+31,'bold 22px Arial');T(fq(tt),C[3]-8,y+31,'bold 22px Arial','right');T(fq(tk),C[5]-8,y+31,'bold 22px Arial','right');y+=84;
 x.fillStyle='#333';T(fit(note||'',W-2*P,'22px Arial'),P,y,'22px Arial');y+=34;x.fillStyle='#888';T('Người báo: '+((S.st&&S.st.name)||'Quản lý')+' · lập lúc '+bkTm(Date.now())+'/'+today().slice(0,4)+' trên app VIBA',P,y,'20px Arial');
 return cv}
function bkSend(o,key){const g=bkGroups(o).find(x=>x.key===key);if(!g)return;const n0=g.lo==='lay'?'Đề nghị kho chuẩn bị hàng, lấy theo lô gửi trước – lấy trước.':'Hàng đến trong ngày, đề nghị kho bố trí chỗ.';
 sheet(`<div class="dx-shh"><b>📨 ${g.lo==='lay'?'Đề nghị xuất kho':'Báo hàng đến'} · ${esc(locN(g.k))}</b><button class="btn sm" id="xC">✕</button></div>
 <label class="f"><span class="lab">Ghi chú trên phiếu</span><input id="bkN" value="${esc(n0)}" maxlength="120"></label>
 <div id="bkI" style="margin-top:6px;border:1px solid var(--line);border-radius:10px;overflow:hidden"></div>
 <div class="tiny muted" style="margin-top:6px">Bấm Gửi → chọn Zalo → nhóm ${esc(locN(g.k))}. Trên máy tính: Tải ảnh rồi gửi Zalo, bấm "Đã gửi".</div>
 <div class="dx-btns"><button class="btn" id="bkD">⬇ Tải ảnh</button><button class="btn" id="bkM">✓ Đã gửi</button><button class="btn pri" id="bkS">📤 Gửi (chia sẻ)</button></div>`);
 let cv;const draw=()=>{cv=bkDraw(o,g,$('#bkN').value.trim());cv.style.width='100%';$('#bkI').innerHTML='';$('#bkI').appendChild(cv)};draw();$('#bkN').oninput=draw;
 const fname=()=>'Bao kho '+locN(g.k).replace(/[^\w\sÀ-ỹ]/g,'')+' '+o.date.slice(8,10)+'-'+o.date.slice(5,7)+' '+o.no+'.png';
 const mark=async how=>{if(TEST)return toast('Chạy thử – không ghi');const o2=S.dx.get(o.id)||o,bk=Object.assign({},o2.bk||{});bk[key]={t:Date.now(),by:S.me.uid,nm:(S.st&&S.st.name)||'Quản lý',sig:g.sig};await put(o2,{bk},'Báo kho '+locN(g.k)+' – '+(g.lo==='lay'?'đề nghị xuất kho':'báo hàng đến')+' ('+how+')');close();const o3=S.dx.get(o.id);if(o3)openLx(o3)};
 $('#xC').onclick=()=>openLx(S.dx.get(o.id)||o);
 $('#bkD').onclick=()=>{const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download=fname();a.click()};
 $('#bkM').onclick=()=>mark('đánh dấu đã gửi');
 $('#bkS').onclick=()=>cv.toBlob(async b=>{const f=new File([b],fname(),{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:fname()});mark('chia sẻ')}catch(e){if(e&&e.name!=='AbortError')toast('Không chia sẻ được: '+(e.message||e))}}else{toast('Máy này không chia sẻ ảnh được – Tải ảnh rồi gửi Zalo, bấm Đã gửi')}},'image/png')}
function ptForm(){const P=ptMap(),cs=[...new Set(Object.keys(P).concat([...S.I.keys()].filter(c=>/^TP/.test(c))))].filter(c=>S.I.has(c)).sort((x,y)=>((P[x]||[]).length?0:1)-((P[y]||[]).length?0:1)||x.localeCompare(y));
 sheet(`<div class="dx-shh"><b>Số gói / thùng</b><button class="btn sm" id="xC">✕</button></div><div class="tiny muted">Phiếu báo kho ghi số thùng = số gói ÷ gói/thùng. Mã có 2 cách đóng thùng ghi "12, 13" – khi lập luồng chọn từng dòng. Hàng BTP thùng 13 / 15 kg: thùng = kg ÷ 13 / 15.</div>
 <table class="dx-tb"><tr><th>Mã · tên</th><th>Gói/thùng</th></tr>${cs.map(c=>`<tr><td style="font-size:13px">${esc(c)} · ${esc(S.I.get(c).n)}</td><td><input data-pc="${esc(c)}" value="${esc((P[c]||[]).join(', '))}" placeholder="?" style="width:84px;text-align:right;font-size:16px;min-height:36px"></td></tr>`).join('')}</table>
 <div class="dx-btns"><button class="btn pri" id="ptSv">Lưu</button></div>`);
 $('#xC').onclick=()=>{close();render()};
 $('#ptSv').onclick=async()=>{if(TEST)return toast('Chạy thử – không ghi');const pt={};$$('[data-pc]').forEach(i=>{const v=i.value.split(/[,;\s]+/).map(Number).filter(x=>x>0&&x<10000);if(v.length)pt[i.dataset.pc]=v});try{await S.db.doc('dx/cfg').set(Object.assign({},strip(S.cfg||{}),{pt,at:Date.now(),by:S.me.uid}));toast('✓ Đã lưu số gói / thùng');close()}catch(e){toast('Lỗi: '+(e.message||e))}}}
/* Luồng hàng khi lập lệnh: {fr,to,L} → tuyến tự sắp (routeOf); giữ phụ cấp, ghi chú, điểm không phải kho */
function reroute(dr){const old=(dr.stops||[]).map(x=>Object.assign({},x));const st=routeOf(dr.F||[]);const used=new Set();
 st.forEach(x=>{const j=old.findIndex((y,k)=>!used.has(k)&&y.loc===x.loc);if(j>=0){used.add(j);const y=old[j];if(y.pc!=null&&y.pc!=='')x.pc=y.pc;if(y.note)x.note=y.note}});
 return st.concat(old.filter(y=>!isKho(y.loc)))}
function flForm(d,dr,i){const ed=i!=null,f0=ed?JSON.parse(JSON.stringify(dr.F[i])):{fr:'',to:'',L:[]};let L=f0.L.length?f0.L.map(l=>({n:l.n,q:l.q,u:l.u})):[{n:'',q:'',u:''}];
 const op=v=>`<option value="">– chọn –</option>${locs().map(x=>`<option value="${esc(x.k)}"${x.k===v?' selected':''}>${esc(x.n)}</option>`).join('')}`;
 const dl=`<datalist id="dxItems">${[...new Set([...(S.I||new Map()).values()].map(it=>it.n).concat(thueK().flatMap(k=>((sdOf(k.k)||{}).lines||[]).filter(l=>!l.c).map(l=>l.n))))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
 sheet(`<div class="dx-shh"><b>${ed?'Luồng hàng '+(i+1):'Thêm luồng hàng'}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="grid2"><label class="f"><span class="lab">Từ kho</span><select id="fFr">${op(f0.fr)}</select></label><label class="f"><span class="lab">Đến kho</span><select id="fTo">${op(f0.to)}</select></label></div>
 <div class="lab" style="margin-top:6px">Hàng (gõ vài chữ → chọn mã chuẩn; ĐVT, kg tự điền)</div><div id="fL"></div>${dl}
 <button class="btn sm" id="fLa" style="width:100%;margin-top:8px">＋ Dòng hàng</button>
 <div class="dx-btns">${ed?'<button class="btn" id="fDel">Xoá luồng</button>':''}<button class="btn pri" id="fOk">Lưu luồng</button></div>`);
 const read=()=>$$('#fL [data-li]').map(r=>({n:r.querySelector('[data-ln]').value.trim(),q:r.querySelector('[data-lq]').value,u:r.querySelector('[data-lu]').value.trim(),pt:(r.querySelector('[data-pt]')||{}).value||''}));
 const hint=l=>{if(!l.n)return '';const it=itemOf(l.n),m=mkLine(l.n,l.q||0,l.u);let h=esc(it&&it.n===m.n?'mã chuẩn ✓'+(m.kg&&!/^kg$/i.test(m.u)?' · ≈ '+fm(m.kg)+' kg':''):'⚠ chưa khớp mã chuẩn – lưu theo tên');
  const fr=$('#fFr')&&$('#fFr').value;if(!fr||!thueK().some(x=>x.k===fr))return h;const T=tonOf(fr);if(!T)return h+' · '+esc(locN(fr))+' chưa có số dư';const r=T.M.get(lkey(m.c,m.n)),ton=r?r.ton:0;
  return m.q>ton+1e-6?`<b style="color:var(--bad)">⚠ ${esc(locN(fr))} còn ${fq(ton)} ${esc(m.u||(r&&r.u)||'')} – lấy ${fq(m.q)} là vượt ${fq(m.q-ton)}</b>`:h+' · còn '+fq(ton)+' ✓'};
 const draw=()=>{$('#fL').innerHTML=L.map((l,li)=>`<div data-li="${li}"><div class="dx-lr"><input data-ln value="${esc(l.n)}" placeholder="Tên hàng" list="dxItems" style="flex:1;min-width:0"><input data-lq inputmode="decimal" value="${l.q!==''&&l.q!=null?fm(num(l.q)):''}" placeholder="SL" style="width:76px;text-align:right"><input data-lu value="${esc(l.u||'')}" placeholder="ĐVT" style="width:56px"><button class="btn sm" data-lx="${li}">✕</button></div><div class="tiny muted" data-h style="margin:0 0 2px 4px">${hint(l)}</div>${(()=>{const m=mkLine(l.n||'',l.q||0,l.u),o=ptOpts(m),p=num(l.pt)||o[0]||'';return l.n?`<div class="tiny muted" style="margin:0 0 8px 4px;display:flex;align-items:center;gap:6px">${btpKg(m.n)&&!m.c?'Kg/thùng':'Gói/thùng'} <input data-pt inputmode="numeric" list="pt${li}" value="${p}" placeholder="?" style="width:84px;min-height:34px;font-size:16px;text-align:right"><datalist id="pt${li}">${o.map(v=>`<option value="${v}">`).join('')}</datalist>${o.length>1?`<span>(có ${o.join(' / ')})</span>`:''}${p?` · ${fq(Math.round(num(m.q)/p*10)/10)} thùng`:''}</div>`:''})()}</div>`).join('');
  $$('#fL [data-li]').forEach(r=>{const n=r.querySelector('[data-ln]'),q=r.querySelector('[data-lq]'),u=r.querySelector('[data-lu]'),h=r.querySelector('[data-h]');
   const up=()=>{h.innerHTML=hint({n:n.value.trim(),q:q.value,u:u.value.trim()})};
   n.onchange=()=>{const it=itemOf(n.value);if(it&&it.n===mkLine(n.value,1,'').n&&!u.value)u.value=it.su||'';else if(!u.value){const sl=thueK().flatMap(k=>((sdOf(k.k)||{}).lines||[])).find(l=>!l.c&&l.n===n.value.trim());if(sl)u.value=sl.u||''}const li=+r.dataset.li;L=read();L[li].pt='';draw()};q.oninput=up;q.onchange=()=>{L=read();draw()};u.oninput=up});
  $$('#fL [data-lx]').forEach(b=>b.onclick=()=>{L=read();L.splice(+b.dataset.lx,1);if(!L.length)L=[{n:'',q:'',u:''}];draw()})};
 draw();$('#fFr').onchange=()=>{L=read();draw()};$('#xC').onclick=()=>openNew(d,dr);$('#fLa').onclick=()=>{L=read();L.push({n:'',q:'',u:''});draw()};
 const del=$('#fDel');if(del)del.onclick=()=>{dr.F.splice(i,1);dr.stops=reroute(dr);dr.tu=-1;dr.k='';openNew(d,dr)};
 $('#fOk').onclick=()=>{const fr=$('#fFr').value,to=$('#fTo').value;if(!fr||!to)return toast('Chọn từ kho, đến kho');if(fr===to)return toast('Từ kho và đến kho phải khác nhau');
  const R=read().filter(l=>l.n||l.q);if(!R.length)return toast('Thêm ít nhất 1 dòng hàng');if(R.some(l=>!l.n||!(num(l.q)>0)))return toast('Dòng hàng thiếu tên hoặc số lượng');
  const f={fr,to,L:R.map(l=>{const m=mkLine(l.n,l.q,l.u),p=num(l.pt)||ptOpts(m)[0]||0;if(p)m.pt=p;return m})};const ck=thueK().some(x=>x.k===fr)?tonChk(fr,f.L):null;const ov=ck?ck.filter(x=>x.over):[];if(ov.length){if(!confirm('Lấy vượt tồn '+locN(fr)+':\n'+ov.map(x=>x.n+' lấy '+fq(x.q)+' / còn '+fq(x.ton)).join('\n')+'\n\nVẫn lưu? (app ghi "lập vượt tồn", kế toán kiểm lại)'))return;f.vuot=ov.map(x=>({k:fr,n:x.n,q:x.q,ton:x.ton}))}
  if(ed)dr.F[i]=f;else dr.F.push(f);dr.stops=reroute(dr);dr.tu=-1;dr.k='';openNew(d,dr)}}
/* v3 (28/12/2026) – Bước 3 chuyển kho: hàng trên xe theo mã chuẩn kho (itemstd), đối chiếu phiếu nhập kho nội bộ MISA (ck_api). Chưa tự nhập kho HN (chờ bước 5). */
const CKK=['x_hn','ghl_hn','hn_diem','hb_hn','kt_hn'];
function ckMaps(){const xc=new Map(),nm=new Map();for(const[c,it]of S.I){for(const p of it.xc||[])xc.set(p,c);for(const[i,g]of it.nm||[])if(!nm.has(i+'|'+num(g)))nm.set(i+'|'+num(g),c)}
 const pk={};const pr=((S.mcfg||{}).ch||{}).prods;(Array.isArray(pr)?pr:Object.entries(pr||{}).map(([id,x])=>Object.assign({id},x))).forEach(x=>{if(x&&x.id)pk[x.id]=num(x.kg)||1});return{xc,nm,pk}}
function goodsOf(src){if(!S.I.size)return null;const{xc,nm,pk}=ckMaps(),M=new Map();
 const add=(c,n,q,u,kg)=>{const k=c||('?'+n);const g=M.get(k)||{c:c||'',n,q:0,u,kg:0};g.q+=q;g.kg+=kg;M.set(k,g)};
 for(const s of src||[]){const l=S.logs.find(x=>x.id===s.id);if(!l||l.deleted)continue;
  if(l.kind==='xuat'&&l.dest==='hn')for(const r of l.lines||[]){const c=nm.get(r.item+'|'+num(r.g)),it=c&&S.I.get(c),q=num(r.q);if(!q)continue;add(c,it?it.n:(r.item+' '+num(r.g)+'g'),q,it?it.su:'gói',q*num(r.g)/1000)}
  if(l.kind==='cxuat'&&!l.huy&&!l.adj)for(const r of l.lines||[]){if(!(r.g==='hn'||r.g==='bep'))continue;const kg=num(r.kg)>0?num(r.kg):num(r.q)*(pk[r.p]!=null?pk[r.p]:1);if(!kg)continue;const c=xc.get(r.p),it=c&&S.I.get(c);
   add(c,it?it.n:r.p,it&&it.su!=='kg'&&it.k?kg/it.k:kg,it?it.su:'kg',kg)}}
 return [...M.values()].map(g=>Object.assign(g,{q:Math.round(g.q*10)/10,kg:Math.round(g.kg*10)/10})).sort((a,b)=>String(a.c).localeCompare(String(b.c)))}
const gOf=o=>(o.goods&&o.goods.length)?o.goods:(CKK.includes(o.k)&&S.logs.length?(goodsOf(o.src)||[]):[]);
const gq=g=>(g.u==='kg'?String(g.q).replace('.',','):fm(g.q))+' '+g.u;
const gSum=G=>(G||[]).slice(0,4).map(g=>(g.n||g.c).replace(/^Chuối (tiêu|tây) /,'$1 ')+' '+gq(g)).join(' · ')+((G||[]).length>4?' …':'');
const gTbl=G=>(G&&G.length)?`<table class="dx-t"><tr><td><b>Mã · tên</b></td><td><b>Số lượng</b></td></tr>${G.map(g=>`<tr><td><b>${esc(g.c||'?')}</b> ${esc(g.n)}</td><td>${esc(gq(g))}${g.u!=='kg'&&g.kg?`<div class="tiny muted">≈ ${String(g.kg).replace('.',',')} kg</div>`:''}</td></tr>`).join('')}</table>`:'';
/* gợi ý xe, lái xe theo chuyến gần nhất cùng loại */
function lastOf(o){return [...S.dx.values()].filter(x=>x.type==='ldx'&&x.k===o.k&&x.id!==o.id&&x.drv&&x.st!=='cancel'&&x.date<=o.date).sort((a,b)=>String(b.date).localeCompare(String(a.date))||(b.at||0)-(a.at||0))[0]||null}
/* Lệnh tự lập được ghi khi Quản lý / chị Huyền mở trang (ngày ≥ cfg.from). Lệnh đã nhận không sửa tự động – chỉ báo. */
let syncing=false;
async function autoSync(d){if(TEST||syncing||!S.logsOk||!isMgr()||d<cfg().from||locked(d))return;syncing=true;try{
 const {S:G}=sugOf(d),ids=new Set(G.map(s=>s.id));let n=[...S.dx.values()].filter(x=>x.type==='ldx'&&x.date===d).length;
 for(const s of G){const r=rateOf(s.k),o=S.dx.get(s.id);
  if(!o){n++;const doc={type:'ldx',auto:1,no:'LDX-'+d.slice(2,4)+d.slice(5,7)+d.slice(8,10)+'-'+String(n).padStart(2,'0'),date:d,k:s.k,kn:r.n,acc:s.acc,xe:s.xe,drv:'',drvName:'',src:s.src,note:s.note.join(' · '),st:'new',plan:amtPlan(r),at:Date.now(),by:S.me.uid,hist:[{t:Date.now(),by:S.me.uid,a:'App tự lập lệnh từ phiếu'}]};if(CKK.includes(s.k)){const G=goodsOf(s.src);if(G)doc.goods=G}
   await S.db.doc('dx/'+s.id).set(doc)}
  else if(o.st==='new'&&!o.man){const a=JSON.stringify(o.src||[]),b=JSON.stringify(s.src);if(a!==b||o.acc!==s.acc){await S.db.doc('dx/'+s.id).set(Object.assign({},strip(o),{src:s.src,acc:s.acc,note:s.note.join(' · '),hist:(o.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:'Phiếu nguồn thay đổi – app cập nhật lệnh'}])}))}}
  else if(o.st==='cancel'&&o.gone){await S.db.doc('dx/'+s.id).set(Object.assign({},strip(o),{st:'new',gone:0,src:s.src,hist:(o.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:'Phiếu nguồn có lại – mở lại lệnh'}])}))}}
 for(const o of S.dx.values()){if(o.type!=='ldx'||o.date!==d||!CKK.includes(o.k)||!['new','run','back','wait'].includes(o.st)||!(o.src||[]).length)continue;const G=goodsOf(o.src);if(G&&JSON.stringify(G)!==JSON.stringify(o.goods||[])){const cur=S.dx.get(o.id)||o;await S.db.doc('dx/'+o.id).set(Object.assign({},strip(cur),{goods:G,hist:(cur.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:'Cập nhật hàng trên xe theo phiếu xuất'}])}))}}
 for(const o of S.dx.values())if(o.type==='ldx'&&o.auto&&o.date===d&&!ids.has(o.id)&&o.st==='new'&&!o.gone){await S.db.doc('dx/'+o.id).set(Object.assign({},strip(o),{st:'cancel',gone:1,why:'Phiếu nguồn đã xoá / đổi',hist:(o.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:'Phiếu nguồn đã xoá – app huỷ lệnh'}])}))}
}catch(e){console.error(e);toast('Chưa ghi được lệnh tự lập: '+(e.message||e))}finally{syncing=false}}
const strip=o=>{const x=Object.assign({},o);delete x.id;return x};
async function put(o,patch,act){if(TEST){toast('Chạy thử – không ghi');return}if(locked(o.date)){toast('Tháng '+o.date.slice(5,7)+' đã chốt lương');return}
 if(patch.stops&&o.type==='ldx'){const ck=ckNos(o,patch.stops);if(ck.length||(o.ck||[]).length)patch=Object.assign({},patch,{ck})}
 const x=Object.assign({},strip(o),patch,{hist:(o.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:act}])});try{await S.db.doc('dx/'+o.id).set(x);toast('✓ '+act)}catch(e){toast('Lỗi: '+(e.message||e))}}
/* ---------- Giao diện Quản lý ---------- */
const chip=(st)=>{const s=ST[st]||[st,'b'];const c={b:'var(--accent-soft);color:var(--accent)',w:'var(--warn-soft);color:var(--warn)',r:'var(--bad-soft);color:var(--bad)',g:'var(--good-soft);color:var(--good)',x:'var(--sunk);color:var(--muted)'}[s[1]];return `<span class="dx-chip" style="background:${c}">${s[0]}</span>`};
const amtOf=o=>o.ext?0:(o.amt&&o.amt.tot!=null?num(o.amt.tot):num(o.plan))+pcSum(o);
/* dx v11 (02/01/2027, người dùng duyệt 16:35): chị Huyền / chị Thảo / Quản lý XOÁ lệnh điều xe cũ – xoá mềm (st:'cancel', del:1, st0 = trạng thái cũ): ẩn khỏi danh sách, không tính lương / chi phí xe, app không tự lập lại (gone:0); xem ở "Xem đã xoá", Quản lý (admin) khôi phục. Tháng đã khoá lương: chỉ admin. */
const canDel=o=>isMgr()&&!o.pv&&(!locked(o.date)||role()==='admin');
function delBtn(o){if(o.del)return role()==='admin'?'<button class="btn" id="xRs">♻ Khôi phục lệnh</button>':'';return canDel(o)?'<button class="btn" id="xDel" style="color:var(--bad)">🗑 Xoá lệnh</button>':''}
async function delMany(L){L=L.filter(o=>!o.del);const no=L.filter(o=>!canDel(o));if(no.length){toast(no.length+' lệnh thuộc tháng đã khoá lương – chỉ Quản lý xoá được');L=L.filter(canDel)}if(!L.length)return;
  const w=prompt(`Xoá ${L.length} lệnh: ${L.map(o=>o.no||o.id).join(', ')}\n\nLý do xoá:`);if(!w||w.trim().length<3)return toast('Ghi lý do (ít nhất 3 ký tự)');
  if(!confirm(`Xoá ${L.length} lệnh? Lệnh không tính lương / chi phí xe. Quản lý khôi phục được.`))return;
  for(const o of L)await put(o,{st:'cancel',st0:o.st,del:1,gone:0,why:'Đã xoá: '+w.trim()},'Xoá lệnh: '+w.trim());
  S._sel=new Set();S._selOn=false;toast('✓ Đã xoá '+L.length+' lệnh');render()}
function bindDel(o,close){const x=document.getElementById('xDel');if(x)x.onclick=async()=>{await delMany([o]);close()};
  const r=document.getElementById('xRs');if(r)r.onclick=async()=>{await put(o,{st:o.st0||'new',del:0,why:''},'Khôi phục lệnh');toast('✓ Đã khôi phục');close()}}
function lxCard(o){const drv=o.drv?(o.drvName||(drvOf(o.drv)||{}).name||o.drv):'';const miss=!o.ext&&(!o.xe||!o.drv);
 return `<div class="dx-it ${o.st==='cancel'?'x':miss&&o.st==='new'?'w':''}" data-o="${esc(o.id)}"><div class="dx-h"><div style="flex:1;min-width:0"><div class="t">${S._selOn&&!o.pv&&!o.del?(S._sel.has(o.id)?'☑ ':'☐ '):''}${esc(o.no||o.id)} · ${esc(o.kn||rateOf(o.k).n)}${o.del?' <span class="dx-chip" style="background:var(--bad-soft);color:var(--bad)">Đã xoá</span>':''}${o.ps?' <span class="dx-chip" style="background:var(--orange-soft);color:var(--orange)">Phát sinh</span>':''}</div>
 <div class="s">${o.ext?extH(o):(o.xe?esc(xeName(o.xe)):'<b style="color:var(--bad)">chưa có xe</b>')+' · '+(drv?esc(drv):'<b style="color:var(--bad)">chưa gán lái xe</b>')}</div>
 ${gOf(o).length?`<div class="s2">📦 ${esc(gSum(gOf(o)))}</div>`:''}${stLine(o)?`<div class="s2">${esc(stLine(o))}</div>`:''}<div class="s2">${(o.src||[]).map(s=>esc(s.t||s.kind)).filter((v,i,a)=>a.indexOf(v)===i).join(' · ')||esc(o.why||'')}${o.note?'<br>'+esc(o.note):''}${o.st==='cancel'&&o.why?'<br>Lý do: '+esc(o.why):''}</div></div>
 <div style="text-align:right">${chip(o.st)}<div class="dx-m">${o.st==='cancel'?'—':o.ext?fm(o.tien||0):fm(amtOf(o))}</div>${o.ext?'<div class="tiny muted">tiền thuê</div>':o.amt&&o.amt.tot!=null?'<div class="tiny muted">lái xe báo</div>':'<div class="tiny muted">dự kiến</div>'}</div></div></div>`}
function viewDay(v){const d=S.date,G=sugOf(d),O0=[...S.dx.values()].filter(o=>o.type==='ldx'&&o.date===d).sort((a,b)=>String(a.no).localeCompare(String(b.no)));
 const nDel=O0.filter(o=>o.del).length,O=O0.filter(o=>!o.del||S._showDel);if(S._selD!==d){S._sel=new Set();S._selOn=false;S._selD=d}
 const live=d>=cfg().from;const shown=live?O:G.S.map(s=>({id:s.id,no:'(xem trước)',k:s.k,kn:rateOf(s.k).n,xe:s.xe,src:s.src,note:s.note.join(' · '),st:'new',plan:amtPlan(rateOf(s.k)),pv:1}));
 const act=shown.filter(o=>o.st!=='cancel'),need=act.filter(o=>!o.ext&&o.st==='new'&&(!o.xe||!o.drv)).length,tot=act.reduce((s,o)=>s+amtOf(o),0);
 const late=d===today()&&hhmm()>='18:00'&&act.some(o=>['new','run','back'].includes(o.st));
 v.innerHTML=`${d>=today()?bkWarn():''}${late?`<div class="alert r" style="margin-bottom:10px">⏰ 18:00 – còn ${act.filter(o=>['new','run','back'].includes(o.st)).length} lệnh hôm nay lái xe chưa báo hoàn thành.</div>`:''}
 <div class="dx-nav"><button class="btn sm" id="dP">‹</button><input type="date" id="dD" value="${d}"><button class="btn sm" id="dN">›</button><button class="btn sm" id="dT">Hôm nay</button></div>
 ${!live?`<div class="alert" style="margin:8px 0">Ngày trước ${dm(cfg().from)}: chỉ xem trước lệnh app sẽ lập, không ghi.</div>`:''}
 <div class="dx-kpi"><div>Lệnh<b>${act.length}</b></div><div>Thiếu xe / lái<b style="${need?'color:var(--bad)':''}">${need}</b></div><div>Tiền dự kiến<b>${fm(tot)}</b></div></div>
 <div class="sec" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="flex:1">Lệnh ngày ${dm(d)}</span>${live&&isMgr()?`<button class="btn sm" id="dSel">${S._selOn?'Bỏ chọn':'☑ Chọn để xoá'}</button>`:''}${nDel?`<button class="btn sm" id="dSd">${S._showDel?'Ẩn':'Xem'} đã xoá (${nDel})</button>`:''}</div>${shown.map(lxCard).join('')||'<div class="empty">Không có lệnh.</div>'}
 ${S._selOn&&S._sel.size?`<button class="btn" id="dDelN" style="width:100%;margin-top:8px;color:var(--bad);font-weight:700">🗑 Xoá ${S._sel.size} lệnh đã chọn</button>`:''}
 ${G.skip.length?`<div class="sec">Phiếu không lập lệnh (${G.skip.length})</div>${G.skip.map(x=>`<div class="dx-it x"><div class="t">${esc(lab(x.l))}</div><div class="s">${esc(x.why)}</div></div>`).join('')}`:''}
 ${live?`<button class="btn pri" id="dAdd" style="width:100%;margin-top:8px">＋ Lập lệnh</button>`:''}`;
 $('#dP').onclick=()=>{S.date=addD(d,-1);render()};$('#dN').onclick=()=>{S.date=addD(d,1);render()};$('#dT').onclick=()=>{S.date=today();render()};$('#dD').onchange=e=>{if(e.target.value){S.date=e.target.value;render()}};
 $$('[data-o]').forEach(el=>el.onclick=()=>{const o=S.dx.get(el.dataset.o);if(S._selOn){if(!o||o.del)return;S._sel.has(o.id)?S._sel.delete(o.id):S._sel.add(o.id);return render()}if(o)openLx(o);else toast('Lệnh xem trước – chưa ghi')});
 const sl=$('#dSel');if(sl)sl.onclick=()=>{S._selOn=!S._selOn;S._sel=new Set();render()};const sd=$('#dSd');if(sd)sd.onclick=()=>{S._showDel=!S._showDel;render()};
 const dn=$('#dDelN');if(dn)dn.onclick=()=>delMany([...S._sel].map(id=>S.dx.get(id)).filter(Boolean));
 const a=$('#dAdd');if(a)a.onclick=()=>openLd(d);
 if(live)autoSync(d)}
function lab(l){const K={nvl:'① Nhập NL',cnx:'Nhập chuối xanh',xuat:'④ Xuất',dg:'③ Đóng gói',cxuat:'Xưởng chuối ④'};const N={mia:'mía',dua:'dứa',san:'sắn',kmo:'khoai môn',ksq:'khoai sọ'};return (K[l.kind]||l.kind)+' '+(N[l.nvl]||l.nvl||'')+' '+(l.ncc||'')+(l.kg?' '+fm(l.kg)+' kg':'')}
const xeOpts=cur=>`<option value="">– chọn xe –</option>${cfg().xe.map(x=>`<option value="${esc(x.bs)}"${x.bs===cur?' selected':''}>${esc(x.bs+' '+x.n)}</option>`).join('')}`;
const drvOpts=cur=>`<option value="">– chọn lái xe –</option>${cfg().drv.map(x=>`<option value="${esc(digits(x.phone))}"${digits(x.phone)===digits(cur)?' selected':''}>${esc(x.name)}</option>`).join('')}`;
function sheet(h){const s=$('#sheet');s.innerHTML=`<div class="dx-sh"><div class="dx-shc">${h}</div></div>`;s.hidden=false;s.querySelector('.dx-sh').onclick=e=>{if(e.target.classList.contains('dx-sh'))s.hidden=true}}
const close=()=>{$('#sheet').hidden=true};
function openLx(o){if(o.ext)return openExt(o);const r=rateOf(o.k),dn=o.done||{},a=o.amt||{};const ed=['new','run','back'].includes(o.st)&&!locked(o.date);const lp=ed&&(!o.xe||!o.drv)?lastOf(o):null;const xe0=o.xe||(lp&&lp.xe)||'',dr0=o.drv||(lp&&lp.drv)||'';
 sheet(`<div class="dx-shh"><b>${esc(o.no)} · ${esc(o.kn||r.n)}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="s" style="margin-bottom:8px">${dm(o.date)} · ${chip(o.st)} · hạch toán ${esc(o.acc||r.acc||'')}</div>
 <label class="f"><span class="lab">Xe</span><select id="xXe" ${ed?'':'disabled'}>${xeOpts(xe0)}</select></label>
 <label class="f"><span class="lab">Lái xe</span><select id="xDr" ${ed?'':'disabled'}>${drvOpts(dr0)}</select></label>${lp?`<div class="tiny muted" style="margin:-4px 0 6px">Điền sẵn theo chuyến ${esc(lp.no||'')} (${dm(lp.date)}) – đổi nếu cần</div>`:''}
 <label class="f"><span class="lab">Giờ đi dự kiến · ghi chú cho lái xe</span><input id="xNt" value="${esc(o.msg||'')}" ${ed?'':'disabled'} placeholder="vd 04:30, lấy sọt ở Vin"></label>
 <div class="s2" style="margin:6px 0">Nguồn: ${(o.src||[]).map(s=>esc(s.t||s.kind)).join(' · ')||esc(o.why||'—')}</div>${gOf(o).length?`<div class="dx-box"><b>📦 Hàng trên xe</b>${gTbl(gOf(o))}</div>`:''}
 <div class="dx-box"><b>📍 Điểm đi / giao (${stOf(o).length})</b>${stOf(o).map((x,i)=>stRow(x,i,o,1)).join('')||'<div class="tiny muted" style="margin-top:4px">Chưa có điểm.</div>'}${stEdit(o)?`<button class="dx-add" id="xSt">＋ Thêm điểm</button>`:''}${stOf(o).length>1&&stEdit(o)?`<div class="tiny muted" style="margin-top:6px">Bấm vào điểm để sửa hàng, phụ cấp điểm, đổi thứ tự.</div>`:''}${o.st==='ok'?`<div class="dx-lk">🔒 Lệnh đã xác nhận, tiền đã chốt – không thêm điểm. Cần thêm: bấm <b>Trả lại lái xe</b>, thêm điểm, rồi xác nhận lại.</div>`:''}</div>${legsH(o)}${ckH(o)}${bkH(o)}
 ${o.done?`<div class="dx-box"><b>Lái xe báo hoàn thành</b><div>Đi ${esc(dn.t1)} – về ${esc(dn.t2)}${dn.km1!=null?' · km '+fm(dn.km1)+' → '+fm(dn.km2):''}</div><div>Bốc ${dn.ton||0} tấn · tiền ăn ${dn.an||0} lần${dn.sot?' · lấy sọt':''}${dn.aeon?' · '+dn.aeon+' điểm Aeon':''}</div>${dn.note?'<div>'+esc(dn.note)+'</div>':''}
  <table class="dx-t"><tr><td>Đơn giá chuyến + phụ cấp</td><td>${fm(a.base)}</td></tr><tr><td>Bốc</td><td>${fm(a.boc)}</td></tr><tr><td>Tiền ăn</td><td>${fm(a.an)}</td></tr>${a.sot?`<tr><td>Lấy sọt</td><td>${fm(a.sot)}</td></tr>`:''}${a.aeon?`<tr><td>Điểm Aeon</td><td>${fm(a.aeon)}</td></tr>`:''}${stOf(o).some(x=>x.add||(x.pc!=null&&x.pc!==''))?`<tr><td>Phụ cấp điểm (${stOf(o).filter(x=>x.pc!=null&&x.pc!=='').length} điểm${pcMiss(o)?', '+pcMiss(o)+' chưa điền':''})</td><td>${fm(pcSum(o))}</td></tr>`:''}<tr><td><b>Tổng</b></td><td><b>${fm(amtOf(o))}</b></td></tr></table></div>`:`<div class="s">Tiền dự kiến: <b>${fm(amtOf(o))}</b> (chưa gồm bốc, tiền ăn${pcSum(o)?'; có '+fm(pcSum(o))+' phụ cấp điểm':''})</div>`}${o.st==='wait'&&pcMiss(o)?`<div class="alert" style="margin-top:8px">Còn ${pcMiss(o)} điểm thêm chưa điền phụ cấp → chưa xác nhận được. Điền 0 nếu không tính tiền.</div>`:''}
 <div class="dx-btns">${ed?`<button class="btn pri" id="xSv">${o.drv?'Lưu xe / lái xe':'Giao lệnh'}</button>`:''}${o.st==='wait'&&!locked(o.date)?`<button class="btn pri" id="xOk" ${pcMiss(o)?'disabled':''}>✓ Xác nhận</button><button class="btn" id="xBk">Trả lại lái xe</button>`:''}${['new','run','back'].includes(o.st)&&!locked(o.date)?`<button class="btn" id="xCx">Không cần chuyến</button>`:''}${o.st==='cancel'&&!o.gone&&!locked(o.date)?`<button class="btn" id="xRo">Mở lại lệnh</button>`:''}${delBtn(o)}<button class="btn" id="xPr">🖨 In lệnh A5</button></div>
 <details style="margin-top:8px"><summary class="tiny muted">Lịch sử</summary>${(o.hist||[]).map(h=>`<div class="tiny muted">${new Date(h.t+7*36e5).toISOString().slice(5,16).replace('T',' ')} · ${esc(h.a)}</div>`).join('')}</details>`);
 $('#xC').onclick=close;
 const sv=$('#xSv');if(sv)sv.onclick=async()=>{const xe=$('#xXe').value,ph=$('#xDr').value,dv=drvOf(ph);if(ph&&busy(o,ph)){if(!confirm('Lái xe này đã có lệnh khác chưa xong trong ngày. Vẫn giao?'))return}await put(o,{xe,drv:ph,drvName:dv?dv.name:'',msg:$('#xNt').value.trim(),man:1},(o.drv?'Gán xe ':'Giao lệnh – xe ')+(xe||'–')+' · lái xe '+(dv?dv.name:'–'));close()};
 const ok=$('#xOk');if(ok)ok.onclick=async()=>{if(pcMiss(o))return toast('Điền phụ cấp cho các điểm thêm trước');await put(o,{st:'ok',okBy:S.me.uid,okAt:Date.now()},'Xác nhận ('+((S.st&&S.st.name)||'Quản lý')+') – '+fm(amtOf(o))+' đ'+(pcSum(o)?' (gồm phụ cấp điểm '+fm(pcSum(o))+')':''));close()};
 const xs=$('#xSt');if(xs)xs.onclick=()=>stForm({o,mg:1});
 if(stEdit(o))$$('[data-si]').forEach(el=>el.onclick=()=>stForm({o,mg:1,i:+el.dataset.si}));
 const bk=$('#xBk');if(bk)bk.onclick=async()=>{const w=prompt('Lý do trả lại (lái xe sẽ thấy):');if(!w||w.trim().length<3)return toast('Ghi lý do (ít nhất 3 ký tự)');await put(o,{st:'back',backWhy:w.trim()},'Trả lại: '+w.trim());close()};
 const cx=$('#xCx');if(cx)cx.onclick=async()=>{if(o.st!=='new'&&!confirm('Lái xe đã nhận lệnh. Vẫn huỷ?'))return;const w=prompt('Lý do không cần chuyến (vd khách tự chở, gộp xe khác):');if(!w||w.trim().length<3)return toast('Ghi lý do (ít nhất 3 ký tự)');await put(o,{st:'cancel',why:w.trim(),gone:0},'Không cần chuyến: '+w.trim());close()};
 const ro=$('#xRo');if(ro)ro.onclick=async()=>{await put(o,{st:'new',why:''},'Mở lại lệnh');close()};
 $('#xPr').onclick=()=>printLx(o);bindDel(o,close);$$('[data-fx]').forEach(el=>el.onclick=()=>fixForm(o,+el.dataset.fx));$$('[data-bk]').forEach(el=>el.onclick=()=>bkSend(o,el.dataset.bk));if(isMgr()&&!TEST&&!locked(o.date)&&ckList(o).some(x=>!x.no))put(o,{ck:ckNos(o,stOf(o))},'Đánh số phiếu chuyển kho')}
function busy(o,ph){return [...S.dx.values()].some(x=>x.type==='ldx'&&x.id!==o.id&&x.date===o.date&&digits(x.drv)===digits(ph)&&['new','run'].includes(x.st))}
const MRG=['x_hn','x_ghl','ghl_hn','ghl_x','hn_diem','hb_hn'];
const mrgCand=d=>[...S.dx.values()].filter(x=>x.type==='ldx'&&x.date===d&&!x.man&&!x.ext&&x.st==='new'&&!x.done&&MRG.includes(x.k));
function kOfStops(st){const F=[];st.forEach(x=>opsOf(x).forEach(op=>{if(op.act==='lay')F.push([x.loc,op.ot])}));
 if(F.some(([a,b])=>a==='NM'&&b==='HN')&&F.some(([a,b])=>a==='XC'&&b==='HN'))return 'hb_hn';if(F.some(([a,b])=>(a==='NM'||a==='XC')&&(b==='GHL'||b==='VH'))&&F.some(([a,b])=>(a==='GHL'||a==='VH')&&b==='HN'))return 'kt_hn';if(F.some(([a,b])=>a==='NM'&&b==='HN'))return 'x_hn';if(F.some(([a,b])=>b==='HN'))return 'ghl_hn';if(F.some(([a,b])=>a==='NM'&&(b==='GHL'||b==='VH')))return 'x_ghl';if(F.length)return 'ghl_x';return ''}
/* v13 (02/01/2027, người dùng 18:00–18:03): Lập lệnh gọn để chấm công lái xe – chọn Xe, Lái xe, Điểm bắt đầu → Điểm tiếp theo → ＋ Thêm điểm; tiền = cộng giá từng chặng theo bảng giá chặng (LEG0 / dx/cfg.legp). Tạm bỏ luồng hàng, dán Zalo, tuyến mẫu, gộp lệnh, chọn loại chuyến tay (hàm cũ openNew vẫn giữ). Nhà máy + Xưởng chuối = 1 điểm. */
const PTS0=[{k:'HB',n:'Nhà máy + Xưởng chuối',loc:'NM'},{k:'GHL',n:'Kho thuê GHL',loc:'GHL'},{k:'VH',n:'Kho Vân Hồ',loc:'VH'},{k:'HN',n:'Kho HN',loc:'HN'},{k:'DG',n:'Điểm giao (Aeon, siêu thị…)'},{k:'TG',n:'Lấy thùng giấy'},{k:'XOP',n:'Lấy xốp'},{k:'VT',n:'Lấy vật tư'},{k:'VIN',n:'Giao Vin Bắc Ninh'},{k:'LC',n:'Lấy chuối Lào Cai'},{k:'LCH',n:'Lấy chuối (vùng gần)'},{k:'MIA',n:'Lấy mía / dứa'}];
const LEG0={kho:300000,diem:30000,vin:300000,lcTo:1200000,lcInn:800000,lch:300000,mia:300000};
/* v14 (02/01/2027, người dùng duyệt 18:17): sửa bảng giá chặng trong tab Đơn giá · NCC – Quản lý, Kế toán trưởng, chị Huyền, chị Thảo (quản lý sản xuất trong mcfg.mgrs) sửa được; kế toán khác chỉ xem. Mỗi lần lưu = 1 phiên bản dx/cfg.legv[{from,p,at,by,byName,chg}]; lệnh có ngày ≥ from dùng giá phiên bản đó, lệnh đã lập giữ tiền đã lưu. */
let legD='';
const legVer=d=>{const V=((S.cfg&&S.cfg.legv)||[]).filter(v=>!d||String(v.from)<=d).slice().sort((a,b)=>String(a.from).localeCompare(String(b.from))||(num(a.at)-num(b.at)));return V.length?V[V.length-1]:null};
const legCfg=()=>{const v=legVer(legD);return Object.assign({},LEG0,(S.cfg&&S.cfg.legp)||{},v?v.p:{})};
const canLeg=()=>isMgr()&&role()!=='ketoan';
const LEGN=[['kho','Giữa các kho: Nhà máy + Xưởng, GHL, Vân Hồ, Kho HN'],['diem','Điểm giao, thùng giấy, xốp, vật tư (mỗi điểm)'],['vin','Giao Vin Bắc Ninh'],['lcTo','Lấy chuối Lào Cai – xe to'],['lcInn','Lấy chuối Lào Cai – Innova'],['lch','Lấy chuối (vùng gần)'],['mia','Nhà máy lấy mía / dứa']];
function legSec(){legD=today();const c=legCfg(),ed=canLeg(),H=((S.cfg&&S.cfg.legv)||[]).slice().sort((a,b)=>num(b.at)-num(a.at));
 return `<div class="sec">Bảng giá chặng (Lập lệnh theo điểm)</div><div class="dx-tb"><table><tr><th>Chặng</th><th style="text-align:right">Tiền (đ)</th></tr>${LEGN.map(([k,n])=>`<tr><td>${esc(n)}</td><td style="text-align:right">${ed?`<input data-lg="${k}" inputmode="numeric" value="${fm(c[k])}" style="width:120px;min-height:40px;text-align:right;font-size:15px;font-weight:700">`:`<b>${fm(c[k])}</b>`}</td></tr>`).join('')}</table></div>
 ${ed?`<div class="grid2" style="margin-top:6px"><label class="f"><span class="lab">Áp dụng từ ngày</span><input type="date" id="lgF" value="${today()}"></label><div class="f" style="display:flex;align-items:flex-end"><button class="btn pri" id="lgSv" style="width:100%">Lưu bảng giá</button></div></div><div class="tiny muted">Lệnh có ngày từ ngày áp dụng trở đi dùng giá mới. Lệnh đã lập giữ nguyên tiền.</div>`:`<div class="tiny muted">Chỉ Quản lý, Kế toán trưởng, chị Huyền, chị Thảo sửa được giá.</div>`}
 ${H.length?`<div class="tiny" style="margin-top:6px"><b>Lịch sử sửa giá</b>${H.slice(0,20).map(v=>`<div class="muted" style="padding:3px 0;border-bottom:1px solid var(--line,#eee)">${new Date(num(v.at)+7*36e5).toISOString().slice(0,16).replace('T',' ').replace(/^(\d{4})-(\d\d)-(\d\d)/,'$3/$2')} · ${esc(v.byName||'')} · ${esc((v.chg||[]).join('; ')||'không đổi')} · áp dụng từ ${dm(v.from)}</div>`).join('')}</div>`:''}`}
function bindLeg(){const b=$('#lgSv');if(!b)return;b.onclick=async()=>{if(!canLeg())return toast('Không có quyền sửa giá');const from=$('#lgF').value;if(!from)return toast('Chọn ngày áp dụng');legD=from;const cur=legCfg(),p={},chg=[];
 for(const[k,n]of LEGN){const el=document.querySelector(`[data-lg="${k}"]`),v=num(el&&el.value);if(!(v>=0))return toast('Giá không hợp lệ: '+n);p[k]=v;if(v!==num(cur[k]))chg.push(n+' '+fm(cur[k])+' → '+fm(v))}
 if(!chg.length)return toast('Chưa đổi giá nào');if(!confirm('Lưu bảng giá chặng, áp dụng từ '+dm(from)+'?\n\n'+chg.join('\n')))return;if(TEST)return toast('Chạy thử – không ghi');
 const legv=((S.cfg&&S.cfg.legv)||[]).concat([{from,p,at:Date.now(),by:S.me.uid,byName:(S.st&&S.st.name)||'',chg}]);await S.db.doc('dx/cfg').set(Object.assign({},strip(S.cfg||{}),{legv,at:Date.now(),by:S.me.uid}));toast('✓ Đã lưu bảng giá chặng')}}
const pt13=k=>PTS0.find(p=>p.k===k)||{k,n:k};
const isInn=xe=>{const x=cfg().xe.find(v=>v.bs===xe);return !!x&&/innova/i.test(x.n||'')};
function legP(a,b,xe){const L=legCfg(),W=['HB','GHL','VH','HN'],D=['DG','TG','XOP','VT'],F=['VIN','LC','LCH','MIA'];
 if(!a||!b)return null;if(W.includes(a)&&W.includes(b))return a===b?0:L.kho;
 if(D.includes(b))return L.diem;if(b==='VIN')return L.vin;if(b==='LC')return isInn(xe)?L.lcInn:L.lcTo;if(b==='LCH')return L.lch;if(b==='MIA')return L.mia;
 if(W.includes(b)&&(D.includes(a)||F.includes(a)))return 0;return null}
function legsOf(dr){const R=[];for(let i=1;i<dr.pts.length;i++){const a=dr.pts[i-1],b=dr.pts[i],p0=legP(a,b,dr.xe),man=dr.man&&dr.man[i]!=null&&dr.man[i]!=='';R.push({a,b,p:man?num(dr.man[i]):p0,auto:p0,man})}return R}
function kOfPts(P){const h=k=>P.includes(k);if(h('LC'))return 'lc_to';if(h('LCH'))return 'lc';if(h('MIA'))return 'mia';if(h('VIN'))return 'vin';
 const iHB=P.indexOf('HB'),iHN=P.indexOf('HN'),mid=P.some(k=>k==='GHL'||k==='VH');if(iHB>=0&&iHN>iHB)return mid?'kt_hn':'hb_hn';if(iHB>=0&&mid)return 'x_ghl';if(iHN>=0&&mid)return 'ghl_hn';if(mid&&iHB>0)return 'ghl_x';if(h('HN'))return 'hn_diem';return 'hb_hn'}
function openLd(d,dr){legD=d;dr=dr||{xe:'',drv:'',pts:['HB',''],man:{},ext:0,nx:'',bsx:'',tien:'',w:''};
 const L=legsOf(dr),tot=L.reduce((s,x)=>s+(x.p==null?0:num(x.p)),0),miss=L.filter(x=>x.p==null).length;
 const sel=(i)=>`<select data-pi="${i}" style="flex:1;min-height:44px;font-size:16px"><option value="">– chọn điểm –</option>${PTS0.map(p=>`<option value="${p.k}"${dr.pts[i]===p.k?' selected':''}>${esc(p.n)}</option>`).join('')}</select>`;
 const row=(i)=>`${i>0?(()=>{const x=L[i-1];return `<div style="margin:2px 0 2px 13px;border-left:2px dashed var(--line,#90a4ae);padding:6px 0 6px 18px;font-size:14px;${x.p==null?'color:var(--bad,#c62828)':'color:var(--ok,#2e7d32)'};font-weight:700">${esc(pt13(x.a).n)} → ${esc(pt13(x.b).n||'…')} · ${x.b?(x.p==null?'chưa có giá':fm(x.p)+' đ'+(x.man?' (sửa tay)':'')):'…'} ${x.b?`<input data-mi="${i}" inputmode="numeric" placeholder="${x.auto==null?'nhập tiền':'sửa'}" value="${x.man?fm(x.p):''}" style="width:96px;min-height:32px;font-size:14px;margin-left:6px">`:''}</div>`})():''}
  <div class="lab" style="margin-top:6px">${i===0?'Điểm bắt đầu':'Điểm tiếp theo'}</div><div style="display:flex;gap:8px;align-items:center"><span style="width:28px;height:28px;border-radius:14px;background:var(--pri,#1565c0);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;flex:none">${i+1}</span>${sel(i)}${i>0?`<button class="btn sm" data-px="${i}" style="min-width:40px;min-height:40px">✕</button>`:''}</div>`;
 sheet(`<div class="dx-shh"><b>Lập lệnh · ${dm(d)}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="dx-seg" id="nE"><button data-e="0" class="${dr.ext?'':'on'}">🚚 Xe công ty</button><button data-e="1" class="${dr.ext?'on':''}">Xe thuê ngoài</button></div>
 ${dr.ext?`<label class="f"><span class="lab">Nhà xe</span><input id="nNx" value="${esc(dr.nx)}" placeholder="vd Nhà xe Hùng"></label><div class="grid2"><label class="f"><span class="lab">Biển số</span><input id="nBs" value="${esc(dr.bsx)}"></label><label class="f"><span class="lab">Tiền thuê (đ)</span><input id="nTi" inputmode="numeric" value="${dr.tien?fm(dr.tien):''}"></label></div>`
 :`<div class="grid2"><label class="f"><span class="lab">Xe</span><select id="nXe">${xeOpts(dr.xe)}</select></label><label class="f"><span class="lab">Lái xe</span><select id="nDr">${drvOpts(dr.drv)}</select></label></div>`}
 <div class="sec" style="margin-top:10px">📍 Tuyến đi</div>${dr.pts.map((_,i)=>row(i)).join('')}
 <button class="dx-add" id="nAdd" style="margin-top:8px">＋ Thêm điểm</button>
 <div class="tiny muted" style="margin-top:4px">Nhà máy + Xưởng chuối là 1 điểm. Chặng chưa có giá → nhập tiền tay.</div>
 ${dr.ext?'':`<div class="dx-box" style="margin-top:10px"><b>Tiền chuyến (tự tính)</b>${L.filter(x=>x.b).map((x,i)=>`<div style="display:flex;justify-content:space-between;font-size:14px;margin-top:4px"><span>Chặng ${i+1} · ${esc(pt13(x.a).n)} → ${esc(pt13(x.b).n)}</span><b>${x.p==null?'chưa có giá':fm(x.p)}</b></div>`).join('')}<div style="display:flex;justify-content:space-between;font-size:17px;font-weight:700;border-top:1px solid var(--line,#e3e6ea);margin-top:6px;padding-top:6px"><span>Tổng dự kiến</span><span>${fm(tot)} đ</span></div><div class="tiny muted">Chưa gồm tiền ăn, tiền bốc (tính như hiện nay).</div></div>`}
 <label class="f"><span class="lab">Ghi chú</span><input id="nW" value="${esc(dr.w)}" placeholder="để trống = tự ghi theo tuyến"></label>
 <div class="dx-btns"><button class="btn pri" id="nOk">${dr.ext?'Lưu chuyến xe ngoài':'Lập lệnh'}</button></div>`);
 const keep=()=>{dr.w=$('#nW').value;if(dr.ext){dr.nx=$('#nNx').value;dr.bsx=$('#nBs').value;dr.tien=num($('#nTi').value)}else{dr.xe=$('#nXe').value;dr.drv=$('#nDr').value}};
 $('#xC').onclick=close;$$('#nE [data-e]').forEach(b=>b.onclick=()=>{keep();dr.ext=+b.dataset.e;openLd(d,dr)});
 if($('#nXe'))$('#nXe').onchange=()=>{keep();openLd(d,dr)};
 $$('[data-pi]').forEach(el=>el.onchange=()=>{keep();dr.pts[+el.dataset.pi]=el.value;openLd(d,dr)});
 $$('[data-px]').forEach(el=>el.onclick=()=>{keep();const i=+el.dataset.px;dr.pts.splice(i,1);const m={};Object.keys(dr.man||{}).forEach(k=>{const j=+k;if(j<i)m[j]=dr.man[k];else if(j>i)m[j-1]=dr.man[k]});dr.man=m;openLd(d,dr)});
 $$('[data-mi]').forEach(el=>el.onchange=()=>{keep();dr.man=dr.man||{};dr.man[+el.dataset.mi]=el.value.trim()===''?'':num(el.value);openLd(d,dr)});
 $('#nAdd').onclick=()=>{keep();if(dr.pts.some(p=>!p))return toast('Chọn điểm còn trống trước');dr.pts.push('');openLd(d,dr)};
 $('#nOk').onclick=async()=>{keep();const P=dr.pts.filter(Boolean);if(P.length<2)return toast('Chọn ít nhất điểm bắt đầu và 1 điểm tiếp theo');if(dr.pts.some(p=>!p))return toast('Còn điểm chưa chọn – chọn hoặc bấm ✕');
  if(dr.ext&&!dr.nx.trim())return toast('Ghi nhà xe');if(!dr.ext&&(!dr.xe||!dr.drv))return toast('Chọn xe và lái xe');const LG=legsOf(dr);if(!dr.ext&&LG.some(x=>x.p==null))return toast('Còn chặng chưa có giá – nhập tiền tay');if(TEST)return toast('Chạy thử – không ghi');
  const k=dr.ext?'':kOfPts(P),r=dr.ext?{n:'Xe thuê ngoài',acc:''}:rateOf(k),ph=dr.ext?'':dr.drv,dv=drvOf(ph);
  const n=[...S.dx.values()].filter(x=>x.type==='ldx'&&x.date===d).length+1,id='M'+d.replace(/-/g,'')+'-'+Date.now().toString(36),no='LDX-'+d.slice(2,4)+d.slice(5,7)+d.slice(8,10)+'-'+String(n).padStart(2,'0');
  const rt=P.map(p=>pt13(p).n).join(' → '),plan=dr.ext?0:LG.reduce((s,x)=>s+num(x.p),0);
  const stops=P.map((p,i)=>({n:pt13(p).n,pt:p,loc:pt13(p).loc||'',act:i===0?'lay':'giao',ops:[],note:'',by:S.me.uid,at:Date.now()}));
  const doc={type:'ldx',man:1,v13:1,no,date:d,k,kn:dr.ext?'Xe thuê ngoài':rt,acc:r.acc||'',xe:dr.ext?'':dr.xe,drv:ph,drvName:dv?dv.name:'',src:[],why:dr.w.trim()||rt,note:'',stops,legs:LG.map(x=>({a:x.a,b:x.b,p:num(x.p),man:x.man?1:0})),st:'new',plan,at:Date.now(),by:S.me.uid,hist:[{t:Date.now(),by:S.me.uid,a:'Lập lệnh'+(dr.ext?' xe thuê ngoài':'')+': '+rt+(dr.ext?'':' · '+LG.map(x=>fm(x.p)).join(' + ')+' = '+fm(plan))}]};
  if(dr.ext)Object.assign(doc,{ext:1,nx:dr.nx.trim(),bsx:dr.bsx.trim(),tien:num(dr.tien)});
  await S.db.doc('dx/'+id).set(doc);toast('✓ Đã lập '+no);close()}}
function openNew(d,dr){dr=dr||{k:'',xe:'',drv:'',w:'',stops:[],F:[],tu:-1,ext:0,nx:'',bsx:'',tien:'',mg:null};if(!dr.F)dr.F=[];const nck=ckFlows(dr.stops).length;
 const C=mrgCand(d);if(dr.mg==null)dr.mg=C.map(x=>x.id);
 const tmp={stops:dr.stops};const kSug=kOfStops(dr.stops);const k0=dr.k||kSug||(cfg().rates[0]&&cfg().rates[0].k);
 sheet(`<div class="dx-shh"><b>Lập lệnh · ${dm(d)}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="dx-seg" id="nE"><button data-e="0" class="${dr.ext?'':'on'}">🚚 Xe công ty</button><button data-e="1" class="${dr.ext?'on':''}">Xe thuê ngoài</button></div>
 ${dr.ext?`<label class="f"><span class="lab">Nhà xe</span><input id="nNx" value="${esc(dr.nx)}" placeholder="vd Nhà xe Hùng"></label><div class="grid2"><label class="f"><span class="lab">Biển số</span><input id="nBs" value="${esc(dr.bsx)}"></label><label class="f"><span class="lab">Tiền thuê (đ)</span><input id="nTi" inputmode="numeric" value="${dr.tien?fm(dr.tien):''}"></label></div>`
 :`<label class="f"><span class="lab">Xe</span><select id="nXe">${xeOpts(dr.xe)}</select></label><label class="f"><span class="lab">Lái xe</span><select id="nDr">${drvOpts(dr.drv)}</select></label>`}
 <div class="sec" style="margin-top:10px">Luồng hàng (${dr.F.length}) – mỗi luồng sinh 1 phiếu chuyển kho</div>${dr.F.map((f,i)=>`<div class="dx-fl" data-fi="${i}"><div class="dx-flh"><span>Luồng ${i+1} · ${esc(locN(f.fr))} → ${esc(locN(f.to))}</span><span class="tiny muted">sửa ›</span></div>${(f.vuot||[]).length?`<div class="tiny" style="color:var(--bad);font-weight:700">⚠ vượt tồn: ${esc(f.vuot.map(x=>x.n+' '+fq(x.q)+'/'+fq(x.ton)).join(' · '))}</div>`:''}${f.L.map(l=>`<div class="dx-ln"><span>${l.c?'':'⚠ '}${esc(l.n)}</span><span>${fm(l.q)} ${esc(l.u)}${esc(thH(l))}${l.kg&&!/^kg$/i.test(l.u)?` <span class="tiny muted">· ${fm(l.kg)} kg</span>`:''}</span></div>`).join('')}</div>`).join('')}
 <button class="dx-add" id="nFl">＋ Thêm luồng hàng</button>
 <button class="btn" id="nPs" style="width:100%;margin-top:6px">📋 Dán tin nhắn Zalo – app tự tách luồng (lối phụ)</button>
 <div class="lab" style="margin-top:8px">Hoặc tuyến mẫu</div><div>${TUYEN.map((t,i)=>`<span class="dx-cp${dr.tu===i?' on':''}" data-tu="${i}">${esc(t[0])}</span>`).join('')}</div>
 ${dr.stops.length?`<div class="sec" style="margin-top:10px">📍 Tuyến ${dr.F.length?'app tự sắp ':''}– bấm điểm để sửa, điền phụ cấp</div>`:''}<div style="margin-top:6px">${dr.stops.map((x,i)=>stRow(x,i,null,1).replace('data-si=','data-ni=')).join('')}</div>
 <button class="dx-add" id="nSt">＋ Thêm điểm</button>${legsH(tmp)}
 ${dr.ext?'':`<label class="f"><span class="lab">Loại chuyến (lương 1 chuyến + phụ cấp điểm)</span><select id="nK">${cfg().rates.map(r=>`<option value="${esc(r.k)}"${r.k===k0?' selected':''}>${esc(r.n)} · ${fm(amtPlan(r))}</option>`).join('')}</select></label>`}
 ${C.length?`<div class="dx-box"><b>Gộp lệnh tự lập cùng ngày vào chuyến này</b><div class="tiny muted">Lệnh được gộp sẽ chuyển "Không cần chuyến – gộp vào lệnh này", không tính lương 2 lần.</div>${C.map(x=>`<label style="display:flex;gap:8px;align-items:center;margin-top:6px;font-size:14px"><input type="checkbox" data-mg="${esc(x.id)}" ${dr.mg.includes(x.id)?'checked':''} style="width:22px;height:22px"> ${esc(x.no)} · ${esc(x.kn||rateOf(x.k).n)}</label>`).join('')}</div>`:''}
 <label class="f"><span class="lab">Ghi chú / hàng chở</span><input id="nW" value="${esc(dr.w)}" placeholder="để trống = tự ghi theo tuyến"></label>
 <div class="dx-btns"><button class="btn pri" id="nOk">${dr.ext?'Lưu chuyến xe ngoài':'Lập lệnh'}${nck?' + '+nck+' phiếu nháp':''}</button></div>`);
 const keep=()=>{dr.w=$('#nW').value;if(dr.ext){dr.nx=$('#nNx').value;dr.bsx=$('#nBs').value;dr.tien=num($('#nTi').value)}else{dr.xe=$('#nXe').value;dr.drv=$('#nDr').value;dr.k=$('#nK').value}dr.mg=$$('[data-mg]').filter(e=>e.checked).map(e=>e.dataset.mg)};
 $('#xC').onclick=close;
 $$('#nE [data-e]').forEach(b=>b.onclick=()=>{keep();dr.ext=+b.dataset.e;openNew(d,dr)});
 $('#nPs').onclick=()=>{keep();pasteForm(d,dr)};
 $$('[data-tu]').forEach(el=>el.onclick=()=>{keep();const t=TUYEN[+el.dataset.tu];dr.tu=+el.dataset.tu;dr.F=[];if(t[2])dr.k=t[2];dr.stops=t[1].map(([n,act])=>({n,loc:locOf(n),act,ops:[{act,ot:'',L:[]}],note:''}));openNew(d,dr)});
 $('#nSt').onclick=()=>{keep();stForm({dr,d,mg:1})};$('#nFl').onclick=()=>{keep();flForm(d,dr)};$$('[data-fi]').forEach(el=>el.onclick=()=>{keep();flForm(d,dr,+el.dataset.fi)});
 $$('[data-ni]').forEach(el=>el.onclick=()=>{keep();stForm({dr,d,mg:1,i:+el.dataset.ni})});
 $('#nOk').onclick=async()=>{keep();if(!dr.stops.length)return toast('Thêm ít nhất 1 luồng hàng hoặc 1 điểm');if(dr.ext&&!dr.nx.trim())return toast('Ghi nhà xe');if(TEST)return toast('Chạy thử – không ghi');
  const k=dr.ext?'':dr.k,r=dr.ext?{n:'Xe thuê ngoài',acc:''}:rateOf(k),ph=dr.ext?'':dr.drv,dv=drvOf(ph);
  const n=[...S.dx.values()].filter(x=>x.type==='ldx'&&x.date===d).length+1,id='M'+d.replace(/-/g,'')+'-'+Date.now().toString(36),no='LDX-'+d.slice(2,4)+d.slice(5,7)+d.slice(8,10)+'-'+String(n).padStart(2,'0');
  const M=dr.mg.map(i=>S.dx.get(i)).filter(Boolean);const src=[];M.forEach(x=>(x.src||[]).forEach(s=>{if(!src.some(y=>y.id===s.id))src.push(s)}));
  const stops=dr.stops.map(x=>Object.assign({},x,{by:S.me.uid,at:Date.now()}));const rt=stops.map(x=>x.n).join(' → ');
  const doc={type:'ldx',man:1,no,date:d,k,kn:dr.ext?'Xe thuê ngoài':r.n,acc:r.acc||'',xe:dr.ext?'':dr.xe,drv:ph,drvName:dv?dv.name:'',src,why:dr.w.trim()||rt,note:'',stops,st:'new',plan:dr.ext?0:amtPlan(r),at:Date.now(),by:S.me.uid,hist:[{t:Date.now(),by:S.me.uid,a:'Lập lệnh'+(dr.ext?' xe thuê ngoài':'')+': '+rt+(M.length?' · gộp '+M.map(x=>x.no).join(', '):'')}]};
  const vu=(dr.F||[]).flatMap(f=>f.vuot||[]);if(vu.length){doc.vuot=vu;doc.hist[0].a+=' · LẬP VƯỢT TỒN: '+vu.map(x=>locN(x.k)+' '+x.n+' '+fq(x.q)+'/'+fq(x.ton)).join(', ')}
  const ck=ckNos({date:d,ck:[]},stops);if(ck.length){doc.ck=ck;doc.hist[0].a+=' · '+ck.length+' phiếu chuyển kho '+ck.map(c=>c.no).join(', ')}
  if(dr.ext)Object.assign(doc,{ext:1,nx:dr.nx.trim(),bsx:dr.bsx.trim(),tien:num(dr.tien)});
  await S.db.doc('dx/'+id).set(doc);for(const x of M)await put(x,{st:'cancel',why:'Gộp vào '+no,gone:0,merged:id},'Gộp vào lệnh '+no);toast('✓ Đã lập '+no);close()}}
function pasteForm(d,dr){sheet(`<div class="dx-shh"><b>Dán tin nhắn lệnh hàng</b><button class="btn sm" id="xC">✕</button></div>
 <div class="tiny muted">Dạng: "Lệnh từ nhà máy ra kho hà nội" rồi mỗi dòng "Tên hàng: số lượng đơn vị". Nhiều lệnh dán chung.</div>
 <textarea id="pT" rows="10" style="width:100%;font-size:16px;margin-top:6px" placeholder="Lệnh hàng từ nhà máy ra Ghl:&#10;Bơ 1kg: 600 gói&#10;Từ ghl ra kho hà nội&#10;Khoai sọ 300g: 1125"></textarea>
 <div id="pR"></div><div class="dx-btns"><button class="btn" id="pV">Xem trước</button><button class="btn pri" id="pOk">Dùng tuyến này</button></div>`);
 $('#xC').onclick=()=>openNew(d,dr);let P=null;
 const pv=()=>{P=parseMsg($('#pT').value);const st=routeOf(P.F);$('#pR').innerHTML=(P.F.length?`<div class="dx-box"><b>${P.F.length} luồng hàng → ${st.length} điểm</b><div class="tiny muted">${esc(st.map(x=>x.n).join(' → '))}</div>${P.F.map(f=>`<div class="dx-op"><b>${esc(locN(f.fr))} → ${esc(locN(f.to))}</b>${f.L.map(l=>`<div class="dx-ln"><span>${l.c?'':'⚠ '}${esc(l.n)}</span><span>${fm(l.q)} ${esc(l.u)}</span></div>`).join('')}</div>`).join('')}</div>`:'<div class="alert r" style="margin-top:8px">Chưa đọc được luồng hàng nào.</div>')+(P.bad.length?`<div class="alert" style="margin-top:8px">Bỏ qua: ${esc(P.bad.join(' · '))}</div>`:'')+(P.F.some(f=>f.L.some(l=>!l.c))?'<div class="tiny muted" style="margin-top:4px">⚠ = chưa khớp mã chuẩn kho, vẫn lưu theo tên.</div>':'');return st};
 $('#pV').onclick=pv;$('#pOk').onclick=()=>{const st=pv();if(!st.length)return toast('Chưa đọc được luồng hàng');dr.F=P.F;dr.stops=reroute(Object.assign({},dr,{stops:[]}));dr.tu=-1;dr.k='';openNew(d,dr)}}
/* Form điểm: {o,mg,i} sửa lệnh (quản lý) · {dr,d,mg,i} nháp lập lệnh · {drv:o} lái xe */
function stForm(F){const L=F.dr?F.dr.stops:stOf(F.o||F.drv),ed=F.i!=null,x0=ed?L[F.i]:{n:'',act:'giao',note:''},pcOn=!!F.mg;let act=x0.act||'giao';
 let ops=F.drv?null:JSON.parse(JSON.stringify(opsOf(x0).length?opsOf(x0):[{act:x0.act||'giao',ot:'',L:[]}]));
 const no=F.dr?'Lập lệnh':(F.o||F.drv).no;const dl=`<datalist id="dxItems">${[...new Set([...(S.I||new Map()).values()].map(it=>it.n).concat(thueK().flatMap(k=>((sdOf(k.k)||{}).lines||[]).filter(l=>!l.c).map(l=>l.n))))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
 sheet(`<div class="dx-shh"><b>${ed?'Sửa điểm':'Thêm điểm'} · ${esc(no)}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="lab">Chọn nhanh</div><div>${(F.drv?STQ:locs().map(x=>x.n).concat(STQ.filter(q=>!locOf(q)))).map(c=>`<span class="dx-cp${c===x0.n?' on':''}" data-q="${esc(c)}">${esc(c)}</span>`).join('')}</div>
 <label class="f"><span class="lab">Tên điểm (gõ nếu không có trong danh sách)</span><input id="sN" value="${esc(x0.n)}" maxlength="60"></label>
 ${F.drv?`<div class="lab">Việc</div><div class="dx-seg" id="sA"><button data-a="lay" class="${act==='lay'?'on':''}">Lấy</button><button data-a="giao" class="${act==='giao'?'on':''}">Giao</button></div>`:`<div class="lab">Việc tại điểm · hàng</div><div id="sOps"></div>${dl}`}
 <label class="f" style="margin-top:8px"><span class="lab">Ghi chú (địa chỉ, người nhận)</span><input id="sT" value="${esc(x0.note||'')}" maxlength="200"></label>
 ${pcOn?`<label class="f"><span class="lab">Phụ cấp điểm (đ) – tự điền${x0.add?'':' (để trống nếu không có)'}</span><input id="sP" inputmode="numeric" value="${x0.pc!=null&&x0.pc!==''?fm(x0.pc):''}" placeholder="${x0.add?'để trống = chưa điền':'không có'}"></label>`:''}
 ${F.drv?`<div class="alert" style="margin-top:8px">Phụ cấp điểm do quản lý điền khi xác nhận.</div>`:''}
 <div class="dx-btns">${ed&&!F.drv&&F.i>0?`<button class="btn" id="sUp">↑ Lên</button>`:''}${ed&&!F.drv&&F.i<L.length-1?`<button class="btn" id="sDn">↓ Xuống</button>`:''}${ed&&!F.drv?`<button class="btn" id="sDel">Xoá điểm</button>`:''}<button class="btn pri" id="sOk">Lưu điểm</button></div>`);
 const readOps=()=>$$('#sOps [data-oi]').map(b=>({act:b.querySelector('[data-oa].on').dataset.oa,ot:b.querySelector('[data-ot]').value,L:[...b.querySelectorAll('[data-li]')].map(r=>({n:r.querySelector('[data-ln]').value.trim(),q:r.querySelector('[data-lq]').value,u:r.querySelector('[data-lu]').value.trim()})).filter(l=>l.n||l.q).map(l=>mkLine(l.n,l.q,l.u))}));
 const drawOps=()=>{const h=$('#sOps');if(!h)return;h.innerHTML=ops.map((op,oi)=>`<div class="dx-box" data-oi="${oi}"><div class="dx-seg"><button data-oa="lay" class="${op.act==='lay'?'on':''}">Lấy</button><button data-oa="giao" class="${op.act!=='lay'?'on':''}">Giao</button></div>
  <label class="f"><span class="lab">${op.act==='lay'?'Chở đến':'Hàng từ'}</span><select data-ot>${['',...locs().map(x=>x.k)].map(k=>`<option value="${k}"${k===op.ot?' selected':''}>${k?esc(locN(k)):'– không ghi –'}</option>`).join('')}</select></label>
  ${(op.L||[]).map((l,li)=>`<div class="dx-lr" data-li="${li}"><input data-ln value="${esc(l.n)}" placeholder="Tên hàng" list="dxItems" style="flex:1;min-width:0"><input data-lq inputmode="decimal" value="${l.q!==''&&l.q!=null?fm(l.q):''}" placeholder="SL" style="width:76px;text-align:right"><input data-lu value="${esc(l.u||'')}" placeholder="ĐVT" style="width:56px"><button class="btn sm" data-lx="${li}">✕</button></div>`).join('')}
  <div class="dx-btns" style="margin-top:4px"><button class="btn sm" data-la>＋ Dòng hàng</button>${ops.length>1?`<button class="btn sm" data-ox>Xoá việc này</button>`:''}</div></div>`).join('')+`<button class="btn sm" id="sOa" style="width:100%">＋ Việc khác tại điểm này (vd vừa giao vừa lấy)</button>`;
  $$('#sOps [data-oi]').forEach(b=>{const oi=+b.dataset.oi;
   b.querySelectorAll('[data-oa]').forEach(x=>x.onclick=()=>{ops=readOps();ops[oi].act=x.dataset.oa;drawOps()});
   b.querySelector('[data-la]').onclick=()=>{ops=readOps();ops[oi].L.push({n:'',q:'',u:''});drawOps()};
   const ox=b.querySelector('[data-ox]');if(ox)ox.onclick=()=>{ops=readOps();ops.splice(oi,1);drawOps()};
   b.querySelectorAll('[data-lx]').forEach(x=>x.onclick=()=>{ops=readOps();ops[oi].L.splice(+x.dataset.lx,1);drawOps()})});
  $('#sOa').onclick=()=>{ops=readOps();ops.push({act:'lay',ot:'',L:[]});drawOps()}};
 drawOps();
 const back=()=>{if(F.dr)openNew(F.d,F.dr);else if(F.o){const o=S.dx.get(F.o.id);o?openLx(o):close()}else close()};
 $('#xC').onclick=back;
 $$('[data-q]').forEach(el=>el.onclick=()=>{$('#sN').value=el.dataset.q;$$('[data-q]').forEach(y=>y.classList.toggle('on',y===el));if(F.drv){if(/^Lấy/.test(el.dataset.q))act='lay';else if(/^Giao/.test(el.dataset.q))act='giao';$$('#sA [data-a]').forEach(b=>b.classList.toggle('on',b.dataset.a===act))}});
 $$('#sA [data-a]').forEach(b=>b.onclick=()=>{act=b.dataset.a;$$('#sA [data-a]').forEach(y=>y.classList.toggle('on',y===b))});
 const mv=async dlt=>{const j=F.i+dlt;if(F.dr){const a=F.dr.stops;[a[F.i],a[j]]=[a[j],a[F.i]];return back()}const o=S.dx.get(F.o.id)||F.o;if(!stEdit(o))return toast('Lệnh đã xác nhận – không sửa điểm');const st=stOf(o).slice();[st[F.i],st[j]]=[st[j],st[F.i]];await put(o,{stops:st},'Đổi thứ tự điểm: '+st[j].n+' ↔ '+st[F.i].n);back()};
 const up=$('#sUp');if(up)up.onclick=()=>mv(-1);const dn=$('#sDn');if(dn)dn.onclick=()=>mv(1);
 const del=$('#sDel');if(del)del.onclick=async()=>{if(F.dr){F.dr.stops.splice(F.i,1);F.dr.tu=-1;return back()}const o=S.dx.get(F.o.id)||F.o;if(!stEdit(o))return toast('Lệnh đã xác nhận – không sửa điểm');if(stOf(o)[F.i].done&&!confirm('Lái xe đã bấm xong điểm này. Vẫn xoá?'))return;const st=stOf(o).slice();const g=st.splice(F.i,1)[0];await put(o,{stops:st},'Xoá điểm: '+g.n);back()};
 $('#sOk').onclick=async()=>{const n=$('#sN').value.trim(),note=$('#sT').value.trim();if(n.length<2)return toast('Ghi tên điểm');
  if(F.drv){if(TEST)return toast('Chạy thử – không ghi');$('#sOk').disabled=true;try{await vibaSb.rpc('dx_api',{fn:'stop',a:{id:F.drv.id,n,act,note}});toast('✓ Đã thêm điểm');close();drvLoad()}catch(e){$('#sOk').disabled=false;toast(String(e.message||e).replace(/^.*invalid_argument:\s*/,''))}return}
  ops=readOps();if(ops.some(op=>op.L.some(l=>!(l.q>0))))return toast('Dòng hàng thiếu số lượng');const act2=ops[0]?ops[0].act:'giao';
  let pc=null;if(pcOn){const v=$('#sP').value.trim();if(v!==''){pc=num(v);if(pc<0||pc>5000000)return toast('Phụ cấp không hợp lệ')}}
  const y={n,loc:locOf(n),act:act2,ops,note};if(pc!=null)y.pc=pc;
  if(F.dr){const old=ed?F.dr.stops[F.i]:{};const z=Object.assign({},old,y);if(pc==null)delete z.pc;if(ed)F.dr.stops[F.i]=z;else F.dr.stops.push(Object.assign(z,{add:0}));F.dr.tu=-1;return back()}
  const o=S.dx.get(F.o.id)||F.o;if(!stEdit(o))return toast('Lệnh đã xác nhận – bấm Trả lại lái xe để thêm điểm');
  const st=stOf(o).slice();const nm=(S.st&&S.st.name)||'Quản lý';
  if(ed){const z=Object.assign({},st[F.i],y);if(pc==null){if(st[F.i].add)z.pc=null;else delete z.pc}st[F.i]=z;await put(o,{stops:st},'Sửa điểm: '+n+(pc!=null?' · phụ cấp '+fm(pc):''))}
  else{st.push(Object.assign(y,{add:1,pc,by:S.me.uid,at:Date.now()}));await put(o,{stops:st},'Thêm điểm: '+n+' ('+nm+')'+(pc!=null?' · phụ cấp '+fm(pc):''))}
  back()}}
/* Xe thuê ngoài: không có lái xe công ty – quản lý ghi hoàn thành */
function openExt(o){const ed=['new','run','back'].includes(o.st)&&!locked(o.date);
 sheet(`<div class="dx-shh"><b>${esc(o.no)} · Xe thuê ngoài</b><button class="btn sm" id="xC">✕</button></div>
 <div class="s" style="margin-bottom:8px">${dm(o.date)} · ${chip(o.st)} · ${extH(o)}</div>
 <div class="dx-box"><b>📍 Điểm đi / giao (${stOf(o).length})</b>${stOf(o).map((x,i)=>stRow(x,i,o,ed?1:0)).join('')}${ed?`<button class="dx-add" id="xSt">＋ Thêm điểm</button>`:''}</div>${legsH(o)}${ckH(o)}${bkH(o)}
 <div class="tiny muted">Không tính lương lái xe. Tiền thuê ${fm(o.tien||0)} đ sẽ chia vào giá thành hàng trên chuyến (bước sau).</div>
 <div class="dx-btns">${ed?`<button class="btn pri" id="xFin">✓ Chuyến đã xong (ghi xuất / nhập kho)</button><button class="btn" id="xCx">Không cần chuyến</button>`:''}${o.st==='cancel'&&!locked(o.date)?`<button class="btn" id="xRo">Mở lại</button>`:''}${delBtn(o)}<button class="btn" id="xPr">🖨 In lệnh A5</button></div>
 <details style="margin-top:8px"><summary class="tiny muted">Lịch sử</summary>${(o.hist||[]).map(h=>`<div class="tiny muted">${new Date(h.t+7*36e5).toISOString().slice(5,16).replace('T',' ')} · ${esc(h.a)}</div>`).join('')}</details>`);
 $('#xC').onclick=close;const xs=$('#xSt');if(xs)xs.onclick=()=>stForm({o,mg:1});if(ed)$$('[data-si]').forEach(el=>el.onclick=()=>stForm({o,mg:1,i:+el.dataset.si}));
 const fin=$('#xFin');if(fin)fin.onclick=async()=>{const t=Date.now();await put(o,{st:'ok',okBy:S.me.uid,okAt:t,stops:stOf(o).map(x=>x.done?x:Object.assign({},x,{done:{t,by:S.me.uid,mg:1}}))},'Chuyến xe thuê ngoài đã xong ('+((S.st&&S.st.name)||'Quản lý')+')');close()};
 const cx=$('#xCx');if(cx)cx.onclick=async()=>{const w=prompt('Lý do không cần chuyến:');if(!w||w.trim().length<3)return toast('Ghi lý do (ít nhất 3 ký tự)');await put(o,{st:'cancel',why:w.trim(),gone:0},'Không cần chuyến: '+w.trim());close()};
 const ro=$('#xRo');if(ro)ro.onclick=async()=>{await put(o,{st:'new',why:''},'Mở lại');close()};$('#xPr').onclick=()=>printLx(o);bindDel(o,close);$$('[data-fx]').forEach(el=>el.onclick=()=>fixForm(o,+el.dataset.fx));$$('[data-bk]').forEach(el=>el.onclick=()=>bkSend(o,el.dataset.bk));if(isMgr()&&!TEST&&!locked(o.date)&&ckList(o).some(x=>!x.no))put(o,{ck:ckNos(o,stOf(o))},'Đánh số phiếu chuyển kho')}
function printLx(o){const dv=drvOf(o.drv)||{};const w=window.open('','_blank');if(!w)return toast('Trình duyệt chặn cửa sổ in');
 w.document.write(`<html><head><meta charset="utf-8"><title>${esc(o.no)}</title><style>@page{size:A5;margin:10mm}body{font-family:Arial,sans-serif;font-size:13px}h2{text-align:center;margin:4px 0 10px}table{width:100%;border-collapse:collapse}td{border:1px solid #333;padding:6px;vertical-align:top}.sg td{border:0;text-align:center;height:70px}</style></head><body>
 <div style="font-weight:700">CÔNG TY TNHH NÔNG NGHIỆP VIBA</div><h2>LỆNH ĐIỀU XE</h2><div style="text-align:center;margin-bottom:8px">Số: ${esc(o.no)} · Ngày ${dm(o.date)}/${o.date.slice(0,4)}</div>
 <table><tr><td width="35%">Lái xe</td><td>${esc(o.drvName||dv.name||'')} ${dv.phone?'· '+esc(dv.phone):''}</td></tr><tr><td>Xe</td><td>${esc(xeName(o.xe||''))}</td></tr><tr><td>Tuyến / loại chuyến</td><td>${esc(o.kn||'')}</td></tr><tr><td>Giờ đi dự kiến · ghi chú</td><td>${esc(o.msg||'')}</td></tr><tr><td>Hàng chở / phiếu</td><td>${(o.src||[]).map(s=>esc(s.t||'')).join('<br>')||esc(o.why||'')}</td></tr>${stOf(o).length?`<tr><td>Điểm đi / giao</td><td>${stOf(o).map((x,i)=>'<b>'+(i+1)+'. '+esc(x.n)+'</b>'+(opsOf(x).length?opsOf(x).map(op=>'<br>&nbsp;'+actN(op.act)+(op.ot?(op.act==='lay'?' đi ':' từ ')+esc(locN(op.ot)):'')+': '+(op.L||[]).map(l=>esc(l.n)+' '+fm(l.q)+' '+esc(l.u||'')).join(', ')).join(''):' ('+actN(x.act)+(x.note?' – '+esc(x.note):'')+')')).join('<br>')}</td></tr>`:''}
 <tr><td>Giờ đi / giờ về thực tế</td><td>&nbsp;</td></tr><tr><td>Km đầu / km cuối</td><td>&nbsp;</td></tr><tr><td>Nơi nhận ký, ghi giờ nhận</td><td style="height:50px">&nbsp;</td></tr></table>
 <table class="sg"><tr><td><b>Người lập</b></td><td><b>Lái xe</b></td><td><b>Nơi nhận hàng</b></td></tr></table><script>print()<\/script></body></html>`);w.document.close()}
function viewMonth(v){const m=S.ui.m||today().slice(0,7);const O=[...S.dx.values()].filter(o=>o.type==='ldx'&&!o.ext&&String(o.date).startsWith(m)&&o.st!=='cancel');const lk=S.dx.get('lock-'+m);
 const by=new Map();for(const o of O){const k=digits(o.drv)||'?';const x=by.get(k)||{n:0,ok:0,tot:0,pend:0};x.n++;if(o.st==='ok'){x.ok++;x.tot+=amtOf(o)}else x.pend++;by.set(k,x)}
 const pend=O.filter(o=>o.st!=='ok');
 const lastD=(()=>{const x=new Date(m+'-01T00:00:00Z');x.setUTCMonth(x.getUTCMonth()+1);x.setUTCDate(0);return x.toISOString().slice(0,10)})(),early=today()<lastD,canLk=O.length>0&&!pend.length&&!early,why=!O.length?'Tháng chưa có lệnh nào – chưa chốt được.':pend.length?'Còn '+pend.length+' lệnh chưa xác nhận – chưa chốt được.':early?'Chỉ chốt từ ngày cuối tháng ('+dm(lastD)+').':'';
 v.innerHTML=`<div class="dx-nav"><input type="month" id="mM" value="${m}"></div>${lk?`<div class="alert g" style="margin:8px 0">🔒 Tháng ${m.slice(5)}/${m.slice(0,4)} đã chốt lương${lk.at?' lúc '+new Date(lk.at+7*36e5).toISOString().slice(0,16).replace('T',' '):''}.</div>`:''}
 <div class="sec">Lương lái xe theo chuyến – tháng ${m.slice(5)}/${m.slice(0,4)}</div><div class="dx-tb"><table><tr><th>Lái xe</th><th>Lệnh</th><th>Đã xác nhận</th><th>Chưa xong</th><th>Tiền (đã xác nhận)</th></tr>
 ${[...by].map(([ph,x])=>`<tr><td>${esc((drvOf(ph)||{}).name||(ph==='?'?'Chưa gán':ph))}</td><td>${x.n}</td><td>${x.ok}</td><td style="${x.pend?'color:var(--bad);font-weight:700':''}">${x.pend}</td><td><b>${fm(x.tot)}</b></td></tr>`).join('')||'<tr><td colspan="5">Chưa có lệnh.</td></tr>'}
 <tr><td><b>Tổng</b></td><td>${O.length}</td><td>${O.length-pend.length}</td><td>${pend.length}</td><td><b>${fm([...by.values()].reduce((s,x)=>s+x.tot,0))}</b></td></tr></table></div>
 <div class="tiny muted" style="margin:6px 2px">Tiền = đơn giá chuyến + phụ cấp + bốc 80.000 đ/tấn + tiền ăn 40.000 đ/lần (+ sọt, điểm Aeon). Chỉ lệnh đã xác nhận được tính.</div>
 <div class="dx-btns"><button class="btn" id="mCsv">⬇ Tải CSV</button>${!lk?`<button class="btn pri" id="mLk" ${canLk?'':'disabled'}>🔒 Chốt lương tháng</button>`:''}</div>${why&&!lk?`<div class="tiny" style="color:var(--bad);margin-top:6px">${why}</div>`:''}`;
 $('#mM').onchange=e=>{S.ui.m=e.target.value;render()};
 $('#mCsv').onclick=()=>{const rows=[['So lenh','Ngay','Loai chuyen','Hach toan','Xe','Lai xe','Trang thai','Gio di','Gio ve','Tan boc','Tien an (lan)','Tien']].concat([...S.dx.values()].filter(o=>o.type==='ldx'&&String(o.date).startsWith(m)).sort((a,b)=>a.date.localeCompare(b.date)).map(o=>[o.no,o.date,o.kn,o.acc,o.xe,o.drvName,(ST[o.st]||[o.st])[0],(o.done||{}).t1||'',(o.done||{}).t2||'',(o.done||{}).ton||'',(o.done||{}).an||'',o.st==='cancel'?0:amtOf(o)]));
  const csv='\ufeff'+rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='luong-lai-xe-'+m+'.csv';a.click()};
 const lb=$('#mLk');if(lb)lb.onclick=async()=>{if(TEST)return toast('Chạy thử – không ghi');if(!canLk)return toast(why||'Chưa chốt được');if(!confirm('Chốt lương lái xe tháng '+m+'? Sau khi chốt không sửa được lệnh của tháng.'))return;await S.db.doc('dx/lock-'+m).set({type:'lock',m,at:Date.now(),by:S.me.uid,tot:[...by.values()].reduce((s,x)=>s+x.tot,0)});toast('✓ Đã chốt')}}
function viewCfg(v){const c=cfg();setTimeout(()=>{const b=$('#ptB');if(b)b.onclick=ptForm;bindLeg()},0);v.innerHTML=`<button class="btn" id="ptB" style="width:100%;margin-bottom:8px">📦 Số gói / thùng (phiếu báo kho thuê)</button>${legSec()}<div class="sec">Đơn giá chuyến (file cơ chế 26/12)</div><div class="dx-tb"><table><tr><th>Loại chuyến</th><th>Đơn giá</th><th>Phụ cấp</th><th>Hạch toán</th></tr>${c.rates.map(r=>`<tr><td>${esc(r.n)}</td><td>${fm(r.p)}</td><td>${r.ht?fm(r.ht):''}${r.sa?'sọt '+fm(r.sot)+' · Aeon '+fm(r.aeon)+'/điểm':''}</td><td>${esc(r.acc||'')}</td></tr>`).join('')}</table></div>
 <div class="tiny muted" style="margin:6px 2px">Bốc ${fm(c.boc)} đ/tấn thành phẩm · tiền ăn ${fm(c.an)} đ/lần · lệnh tự lập từ ngày ${dm(c.from)}.</div>
 <div class="sec">NCC chuối ở Lào Cai (tính 1.200.000 xe to / 800.000 Innova)</div><textarea id="cLc" rows="3" style="width:100%;font-size:16px" placeholder="Mỗi dòng 1 tên hoặc mã NCC như trên phiếu nhập chuối xanh">${esc(c.lc.join('\n'))}</textarea>
 <div class="sec">Danh mục điểm (kho)</div><div class="dx-tb"><table><tr><th>Mã</th><th>Điểm</th><th>Phí kho thuê</th></tr>${locs().map(x=>`<tr><td>${esc(x.k)}</td><td>${esc(x.n)}</td><td>${x.t==='thue'?'lưu '+fm(x.luu)+' đ/tấn/ngày · bốc '+fm(x.boc)+' đ/tấn/lượt':'–'}</td></tr>`).join('')}</table></div>
 <div class="sec">Lái xe</div>${c.drv.map(d=>`<div class="s">${esc(d.name)} · ${esc(d.phone)}</div>`).join('')}
 <div class="sec">Xe</div>${c.xe.map(x=>`<div class="s">${esc(x.bs)} ${esc(x.n)}</div>`).join('')}
 <div class="dx-btns"><button class="btn pri" id="cSv">Lưu</button></div>`;
 $('#cSv').onclick=async()=>{if(TEST)return toast('Chạy thử – không ghi');const lc=$('#cLc').value.split('\n').map(s=>s.trim()).filter(Boolean);await S.db.doc('dx/cfg').set(Object.assign({},strip(S.cfg||{}),{rates:c.rates,an:c.an,boc:c.boc,xe:c.xe,drv:c.drv,from:c.from,lc,at:Date.now(),by:S.me.uid}));toast('✓ Đã lưu')}}
/* ---------- Lái xe ---------- */
function drvStep(o,x,i){const F=flatL(x);const gi=opsOf(x).some(op=>op.act==='giao'),la=opsOf(x).some(op=>op.act==='lay');
 return `<div class="dx-box" style="background:var(--card);border:1.5px solid var(--accent)"><div class="tiny muted">Số thực tế (lệch thì sửa trước khi bấm)</div>${F.map(([oi,li])=>{const l=opsOf(x)[oi].L[li];return `<div class="dx-lr"><span style="flex:1;font-size:14px">${actN(opsOf(x)[oi].act)} · ${esc(l.n)}</span><input data-dq="${esc(o.id)}|${i}" inputmode="decimal" value="${fm(l.q)}" style="width:90px;text-align:right"><span class="tiny muted" style="width:34px">${esc(l.u||'')}</span></div>`}).join('')}
 <button class="btn pri" data-sd="${esc(o.id)}" data-si="${i}" style="width:100%;margin-top:8px">✓ ${gi&&la?'Đã giao + lấy':gi?'Đã giao':'Đã lấy'} · ${esc(x.n)}</button></div>`}
async function drvLoad(){try{S.mine=await vibaSb.rpc('dx_api',{fn:'mine',a:{}})}catch(e){S.mineErr=String(e.message||e)}render()}
function viewDrv(v){if(S.mineErr)return v.innerHTML=`<div class="alert r">${esc(S.mineErr)}</div>`;if(!S.mine)return v.innerHTML='<div class="empty">Đang tải lệnh…</div>';
 const M=S.mine,R=(M.rows||[]).map(r=>Object.assign({id:r.p.replace(/^dx\//,'')},r.j)),c=M.cfg||{};const td=M.today;
 const LK=new Set((M.locks||[]).map(x=>String(x).replace(/^lock-/,''))),dEd=o=>['new','run','back','wait'].includes(o.st)&&!o.ps&&!LK.has(String(o.date).slice(0,7));
 const open=R.filter(o=>['new','run','back'].includes(o.st)),rest=R.filter(o=>!['new','run','back'].includes(o.st)).slice(0,30);
 const card=o=>`<div class="dx-it ${o.st==='back'?'w':''}"><div class="dx-h"><div style="flex:1"><div class="t">${esc(o.kn)} · ${dm(o.date)}</div><div class="s">${esc(o.xe||'')} · ${esc(o.no)}</div>${o.msg?`<div class="s2">📌 ${esc(o.msg)}</div>`:''}${(o.goods||[]).length?`<div class="dx-box" style="margin-top:6px"><b>📦 Hàng trên xe</b>${gTbl(o.goods)}</div>`:(o.src||[]).length?`<div class="s2">${o.src.map(s=>esc(s.t||'')).join(' · ')}</div>`:''}${o.st==='back'?`<div class="s2" style="color:var(--bad)">Trả lại: ${esc(o.backWhy||'')}</div>`:''}</div><div style="text-align:right">${chip(o.st)}${o.amt?`<div class="dx-m">${fm(amtOf(o))}</div>`:''}</div></div>
  ${stOf(o).length||dEd(o)?`<div class="dx-box"><b>📍 Điểm đi / giao (${stOf(o).length})</b>${stOf(o).map((x,i)=>stRow(x,i,o,0)+(['new','run','back'].includes(o.st)&&!LK.has(String(o.date).slice(0,7))&&i===nextSt(o)&&opsOf(x).length?drvStep(o,x,i):'')).join('')}${dEd(o)?`<button class="dx-add" data-ds="${esc(o.id)}">＋ Thêm điểm</button>`:''}</div>`:''}
  ${o.st==='new'?`<button class="btn pri" data-rv="${esc(o.id)}" style="width:100%;margin-top:8px">Nhận lệnh</button>`:''}${['run','back'].includes(o.st)?`<button class="btn pri" data-dn="${esc(o.id)}" style="width:100%;margin-top:8px">Báo hoàn thành</button>`:''}</div>`;
 v.innerHTML=`<h1 class="big" style="margin-bottom:6px">Lệnh của tôi</h1><div class="s" style="margin-bottom:10px">${esc((M.me||{}).name||'')} · hôm nay ${dm(td)}</div>
 <div class="sec">Cần làm (${open.length})</div>${open.map(card).join('')||'<div class="empty">Chưa có lệnh mới.</div>'}
 <button class="btn" id="psB" style="width:100%;margin:6px 0 12px">＋ Báo chuyến phát sinh (không có lệnh)</button>
 <div class="sec">Đã báo</div>${rest.map(card).join('')||'<div class="empty">—</div>'}`;
 $$('[data-rv]').forEach(b=>b.onclick=async()=>{b.disabled=true;try{await vibaSb.rpc('dx_api',{fn:'recv',a:{id:b.dataset.rv}});toast('✓ Đã nhận lệnh')}catch(e){toast(String(e.message||e).replace(/^.*invalid_argument:\s*/,''))}drvLoad()});
 $$('[data-dn]').forEach(b=>b.onclick=()=>doneForm(R.find(o=>o.id===b.dataset.dn),c));$$('[data-ds]').forEach(b=>b.onclick=()=>{const o=R.find(o=>o.id===b.dataset.ds);if(o)stForm({drv:o})});
 $$('[data-sd]').forEach(b=>b.onclick=async()=>{const id=b.dataset.sd,i=+b.dataset.si,q=$$(`[data-dq="${id}|${i}"]`).map(e=>num(e.value));if(q.some(v=>v<0))return toast('Số lượng không hợp lệ');if(TEST)return toast('Chạy thử – không ghi');b.disabled=true;try{await vibaSb.rpc('dx_api',{fn:'sdone',a:{id,i,q}});toast('✓ Đã ghi')}catch(e){b.disabled=false;toast(String(e.message||e).replace(/^.*invalid_argument:\s*/,''))}drvLoad()});$('#psB').onclick=()=>doneForm(null,c)}
function doneForm(o,c){const rates=c.rates||[],r=o?rates.find(x=>x.k===o.k)||{}:null,dn=(o&&o.done)||{};
 sheet(`<div class="dx-shh"><b>${o?'Báo hoàn thành · '+esc(o.kn):'Chuyến phát sinh'}</b><button class="btn sm" id="xC">✕</button></div>
 ${o?'':`<label class="f"><span class="lab">Loại chuyến</span><select id="fK">${rates.map(x=>`<option value="${esc(x.k)}">${esc(x.n)}</option>`).join('')}</select></label><label class="f"><span class="lab">Ngày</span><input type="date" id="fD" value="${S.mine.today}"></label><label class="f"><span class="lab">Xe</span><input id="fX" placeholder="biển số"></label><label class="f"><span class="lab">Lý do không có lệnh</span><input id="fW"></label>`}
 <div class="grid2"><label class="f"><span class="lab">Giờ đi</span><input type="time" id="f1" value="${esc(dn.t1||'')}"></label><label class="f"><span class="lab">Giờ về</span><input type="time" id="f2" value="${esc(dn.t2||'')}"></label></div>
 <div class="grid2"><label class="f"><span class="lab">Km đầu</span><input inputmode="numeric" id="fk1" value="${dn.km1??''}"></label><label class="f"><span class="lab">Km cuối</span><input inputmode="numeric" id="fk2" value="${dn.km2??''}"></label></div>
 <label class="f"><span class="lab">Số tấn thành phẩm bốc (80.000 đ/tấn)</span><input inputmode="decimal" id="fT" value="${dn.ton??''}" placeholder="0"></label>
 <div class="lab" style="margin-top:6px">Hỗ trợ tiền ăn (40.000 đ/lần)</div><div class="dx-seg" id="fA">${[0,1,2].map(n=>`<button data-a="${n}" class="${(dn.an||0)===n?'on':''}">${n} lần</button>`).join('')}</div>
 <div class="tiny muted">Tham khảo: đi trước 05:00, về sau 12:00.</div>
 <div id="fSa" ${!o||r.sa?'':'hidden'}><label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-size:15px"><input type="checkbox" id="fS" ${dn.sot?'checked':''} style="width:22px;height:22px"> Có lấy sọt (Giao Vin Bắc Ninh)</label><label class="f"><span class="lab">Số điểm Aeon đã giao</span><input inputmode="numeric" id="fE" value="${dn.aeon??''}" placeholder="0"></label></div>
 <label class="f"><span class="lab">Ghi chú</span><input id="fN" value="${esc(dn.note||'')}"></label>
 <div class="dx-btns"><button class="btn pri" id="fOk">Gửi chị Huyền xác nhận</button></div>`);
 let an=dn.an||0;$$('#fA [data-a]').forEach(b=>b.onclick=()=>{an=+b.dataset.a;$$('#fA [data-a]').forEach(x=>x.classList.toggle('on',x===b))});$('#xC').onclick=close;
 $('#fOk').onclick=async()=>{const a={t1:$('#f1').value,t2:$('#f2').value,km1:$('#fk1').value.replace(/\D/g,''),km2:$('#fk2').value.replace(/\D/g,''),ton:String(num($('#fT').value)),an,sot:$('#fS').checked,aeon:String(num($('#fE').value)),note:$('#fN').value};
  if(!o)Object.assign(a,{k:$('#fK').value,date:$('#fD').value,xe:$('#fX').value,why:$('#fW').value});else a.id=o.id;
  $('#fOk').disabled=true;try{await vibaSb.rpc('dx_api',{fn:o?'done':'add',a});toast('✓ Đã gửi');close();drvLoad()}catch(e){$('#fOk').disabled=false;toast(String(e.message||e).replace(/^.*invalid_argument:\s*/,''))}}}
/* ---------- Khung ---------- */
/* ---------- 🚚 Chuyển kho (bước 3) ---------- */
async function nkLoad(force){if(S.nkBusy||(!force&&S.nk&&Date.now()-S.nkAt<120000))return;S.nkBusy=1;try{const r=await vibaSb.rpc('ck_api',{fn:'nk',a:{from:addD(today(),-20),to:today()}});S.nk=(r&&r.rows)||[];S.nkErr='';S.nkAt=Date.now()}catch(e){S.nkErr=String(e.message||e)}S.nkBusy=0;render()}
const grpOf=c=>{const it=S.I.get(c);return it&&(it.grp==='tieu'||it.grp==='tay')?it.grp:''};
const kgOfQ=(c,q)=>{const it=S.I.get(c);return it&&it.su!=='kg'&&it.k?q*it.k:q};
/* v5 (29/12/2026, bước 5 – người dùng "duyệt bước 5"): phiếu "Xuất hàng cho chi nhánh khác" gửi MISA theo từng lệnh xe.
   Giai đoạn CHẠY THỬ 3 ngày (MSRUN): app chỉ lập phiếu dự kiến + so với phiếu kế toán nhập tay, CHƯA gửi MISA. Khớp 3 ngày liền → bật gửi. Phiếu nhập kho HN do MISA sinh từ phiếu xuất (kế toán bấm Lập phiếu nhập). */
const MSRUN={from:'2026-12-29',send:false};
function msPrev(o){const xc=o.k==='hn_diem',L={};
 for(const g of gOf(o)){const gr=grpOf(g.c);if(gr){const c=gr==='tieu'?'TP001':'TP003';L[c]=L[c]||{c,n:gr==='tieu'?'Chuối tiêu':'Chuối tây',u:'kg',q:0};L[c].q+=num(g.kg)}else{L[g.c]=L[g.c]||{c:g.c,n:g.n||'',u:g.u||'',q:0};L[g.c].q+=num(g.q)}}
 return{br:xc?'Xưởng chuối (DV04)':'Nhà máy (DV05)',fs:xc?'XUONG TP':o.k==='ghl_hn'?'Kho thuê (NM)':'NHAMAY TP',obj:xc?'XHB':'NMHB',lines:Object.values(L).map(x=>Object.assign(x,{q:Math.round(x.q*100)/100})).filter(x=>x.q>0)}}
function ckRows(){const from=addD(today(),-13),sub=new Map();for(const[c,it]of S.I)for(const x of it.subs||[])sub.set(String(x).toUpperCase(),c);
 const PV=[];for(let d=from>cfg().from?from:cfg().from;d<=today();d=addD(d,1)){if(locked(d))continue;for(const x of sugOf(d).S){const e=S.dx.get(x.id);if(CKK.includes(x.k)&&(!e||(e.st==='cancel'&&e.gone)))PV.push({id:x.id,type:'ldx',pv:1,no:'(chưa lập lệnh)',k:x.k,kn:rateOf(x.k).n,date:d,xe:x.xe,drv:'',src:x.src,st:'new'})}}
 const L=[...S.dx.values(),...PV].filter(o=>o.type==='ldx'&&CKK.includes(o.k)&&o.date>=from&&o.st!=='cancel'&&gOf(o).length).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.no).localeCompare(String(a.no)));
 const MI={},SE={},NO={};for(const v of S.nk||[]){const d=v.date;MI[d]=MI[d]||{c:{},g:{tieu:0,tay:0},any:0};NO[d]=NO[d]||[];NO[d].push(v.no||v.id);
  for(const l of v.lines||[]){let c=String(l.code||'').trim().toUpperCase();c=sub.get(c)||c;const q=num(l.qty);MI[d].any+=q;const g=grpOf(c);if(g)MI[d].g[g]+=kgOfQ(c,q);else MI[d].c[c]=(MI[d].c[c]||0)+q}}
 for(const o of L){const d=o.date;SE[d]=SE[d]||{c:{},g:{tieu:0,tay:0}};for(const g of gOf(o)){const gr=grpOf(g.c);if(gr)SE[d].g[gr]+=num(g.kg);else SE[d].c[g.c]=(SE[d].c[g.c]||0)+num(g.q)}}
 const R=L.map(o=>{const d=o.date,mi=MI[d],se=SE[d];let ms='chua',rows=[];const grs=new Set();
  for(const g of gOf(o)){const gr=grpOf(g.c);if(gr){grs.add(gr);continue}rows.push({c:g.c,n:g.n,u:g.u,s:num(g.q),m:mi?(mi.c[g.c]||0):null})}
  if(mi&&o.k!=='hn_diem'&&L.find(y=>y.date===d&&y.k!=='hn_diem')===o)for(const c in mi.c){const it=S.I.get(c);if(it&&(it.nm||[]).length&&!(se.c[c]>0))rows.push({c,n:it.n,u:it.su,s:0,m:mi.c[c],xtra:1})}
  for(const gr of grs)rows.push({c:gr==='tieu'?'Chuối tiêu':'Chuối tây',n:'cả nhóm, quy kg',u:'kg',s:Math.round(se.g[gr]),m:mi?Math.round(mi.g[gr]):null,grp:1});
  if(mi&&mi.any){const bad=rows.some(r=>r.grp?Math.abs(r.s-r.m)>Math.max(1,r.s*.02):Math.abs(r.s-r.m)>.5);ms=bad?'lech':'ok'}
  const ds=!o.drv?'xe':o.st==='new'?'giao':o.st==='run'?'cho':'xong';
  const st=ms==='ok'?'ok':ms==='lech'?'lech':ds==='xong'?'chua':ds;return{o,rows,ms,ds,st,nos:NO[d]||[]}});
 /* ngày MISA có nhập chuối nhưng app không có phiếu xuất chuối ra HN */
 const miss=[];for(const d of Object.keys(MI).sort())if(d>=from&&(MI[d].g.tieu||MI[d].g.tay)&&!(SE[d]&&(SE[d].g.tieu||SE[d].g.tay)))miss.push({d,t:Math.round(MI[d].g.tieu),y:Math.round(MI[d].g.tay),nos:(S.nk||[]).filter(v=>v.date===d&&(v.lines||[]).some(l=>grpOf(sub.get(String(l.code).toUpperCase())||String(l.code).toUpperCase()))).map(v=>v.no||v.id)});
 return{R,miss}}
const CKST={xe:['● Chờ xe','w'],giao:['● Đã giao lệnh','b'],cho:['● Đang chở','b'],chua:['● Chờ MISA nhập','w'],lech:['● Lệch MISA','r'],ok:['✓ Đã nhập HN','g']};
const ckChip=k=>{const s=CKST[k];const c={b:'var(--accent-soft);color:var(--accent)',w:'var(--warn-soft);color:var(--warn)',r:'var(--bad-soft);color:var(--bad)',g:'var(--good-soft);color:var(--good)'}[s[1]];return `<span class="dx-chip" style="background:${c}">${s[0]}</span>`};
function ckSteps(x){const o=x.o,dn=o.done||{},h=o.hist||[];const tAt=a=>{const e=h.find(e=>a.test(e.a||''));return e?new Date(e.t+7*36e5).toISOString().slice(11,16):''};
 const S5=[['Xuất kho',dm(o.date),'d'],['Có xe',o.drv?(o.drvName||'').split(' ').pop():'chưa giao',o.drv?'d':'a'],['Đang chở',o.st==='run'?'đang đi':['wait','ok','back'].includes(o.st)?(dn.t2?'về '+dn.t2:'xong'):'',o.st==='run'?'a':['wait','ok','back'].includes(o.st)?'d':''],
  ['Nhập kho HN',x.ms==='ok'?(x.nos[0]||'MISA'):x.ms==='lech'?'lệch số':'chờ MISA',x.ms==='ok'?'d':x.ms==='lech'?'r':['wait','ok','back'].includes(o.st)?'a':''],['Sang MISA',MSRUN.send?'tự gửi':x.ms==='ok'?'thử: khớp':x.ms==='lech'?'thử: lệch':'chạy thử',MSRUN.send?'':x.ms==='ok'?'d':x.ms==='lech'?'r':'a']];
 return `<div class="ck-steps">${S5.map(([n,t,c],i)=>`<div class="ck-stp ${c}"><div class="c">${c==='d'?'✓':c==='r'?'!':i+1}</div><div class="n">${n}</div><div class="t">${esc(t)}</div></div>`).join('')}</div>`}
async function ckSync(){if(S.ckSyncing||TEST||!isMgr())return;S.ckSyncing=1;const from=addD(today(),-13);for(let d=from>cfg().from?from:cfg().from;d<=today();d=addD(d,1)){try{await autoSync(d)}catch(e){}}S.ckSyncing=0;S.ckSynced=Date.now()}
function viewCk(v){nkLoad();if(!S.ckSynced||Date.now()-S.ckSynced>300000)ckSync();if(!S.I.size)return v.innerHTML='<div class="empty">Đang tải danh mục mã chuẩn kho…</div>';
 const {R,miss}=ckRows(),cnt=k=>R.filter(x=>k==='all'||x.st===k||(k==='cho'&&x.st==='giao')).length;
 const F=[['all','Tất cả'],['xe','🟡 Chờ xe'],['cho','🔵 Đang chở'],['lech','🔴 Lệch'],['chua','🟡 Chờ MISA'],['ok','🟢 Đã nhập']];
 const L=R.filter(x=>S.ckF==='all'||x.st===S.ckF||(S.ckF==='cho'&&x.st==='giao'));
 v.innerHTML=`<h1 class="big" style="margin-bottom:4px">Chuyển kho → Hà Nội</h1><div class="s" style="margin-bottom:8px">Tự lập theo phiếu "Xuất Hà Nội" của xưởng / nhà máy, 14 ngày gần nhất. Kho HN nhập theo phiếu MISA (kế toán nhập tay) – app đối chiếu.</div>
 ${(()=>{const T=R.filter(x=>x.o.date>=MSRUN.from&&!x.o.pv&&x.ms!=='chua'),ok=T.filter(x=>x.ms==='ok').length,ds=[...new Set(T.map(x=>x.o.date))].sort(),dOk=ds.filter(d=>T.filter(x=>x.o.date===d).every(x=>x.ms==='ok')).length;return MSRUN.send?'':`<div class="alert" style="background:var(--accent-soft);color:var(--accent);margin-bottom:10px">🧪 <b>Chạy thử gửi MISA</b> từ ${dm(MSRUN.from)}: app lập phiếu xuất chi nhánh dự kiến cho từng lệnh, <b>chưa gửi MISA</b> – kế toán vẫn nhập tay. Đã so ${T.length} phiếu: <b>${ok} khớp</b> · ${T.length-ok} lệch · ${dOk}/${ds.length} ngày khớp hết. Khớp đủ 3 ngày liền → bật tự gửi.</div>`})()}
 ${S.nkErr?`<div class="alert r">Chưa đọc được phiếu nhập MISA: ${esc(S.nkErr)}</div>`:''}
 <div class="dx-tabs">${F.map(([k,t])=>`<button data-cf="${k}" class="${S.ckF===k?'on':''}">${t} <b>${cnt(k)}</b></button>`).join('')}</div>
 ${miss.length&&S.ckF==='all'?`<div class="alert r" style="margin-bottom:10px">⚠ <b>${miss.length} ngày</b> (${dm(miss[0].d)}–${dm(miss[miss.length-1].d)}) xưởng chuối chưa lưu phiếu "Xuất Hà Nội" trên app, kho HN vẫn nhập qua MISA <b>${fm(miss.reduce((a,m)=>a+m.t,0))} kg tiêu, ${fm(miss.reduce((a,m)=>a+m.y,0))} kg tây</b>.<details style="margin-top:4px"><summary>Xem từng phiếu</summary>${miss.map(m=>`<div>${dm(m.d)} · ${esc(m.nos.join(', '))} · tiêu ${fm(m.t)}${m.y?' · tây '+fm(m.y):''} kg</div>`).join('')}</details></div>`:''}
 ${L.map(x=>{const o=x.o,c={xe:'w',giao:'',cho:'',chua:'w',lech:'r',ok:'g'}[x.st];return `<div class="dx-it ck ${c}" data-ck="${esc(o.id)}"><div class="dx-h"><div style="flex:1;min-width:0"><div class="t">${esc(o.no)} · ${esc(o.k==='hn_diem'?'Xưởng chuối':o.k==='ghl_hn'?'Kho thuê':'Nhà máy')}</div>
  <div class="s">${dm(o.date)} · ${o.xe?esc(xeName(o.xe)):'chưa có xe'} · ${o.drv?esc(o.drvName||''):'chưa giao lái xe'}</div><div class="s2">📦 ${esc(gSum(gOf(o)))}</div>
  ${x.ms==='lech'?`<div class="s2" style="color:var(--bad);font-weight:700">${x.rows.filter(r=>r.grp?Math.abs(r.s-r.m)>Math.max(1,r.s*.02):Math.abs(r.s-r.m)>.5).map(r=>esc(r.c)+': gửi '+fm(r.s)+', MISA '+fm(r.m)).join(' · ')}</div>`:x.ms==='ok'?`<div class="s2">khớp ${esc(x.nos.join(', '))}</div>`:''}</div><div>${ckChip(x.st)}</div></div>
  <div class="ck-dots">${[1,o.drv?1:0,['run','wait','ok','back'].includes(o.st)?1:0,x.ms==='ok'?1:x.ms==='lech'?2:0,x.ms==='ok'?1:0].map(k=>`<i class="${k===1?'g':k===2?'r':''}"></i>`).join('')}</div></div>`}).join('')||'<div class="empty">Không có phiếu.</div>'}`;
 $$('[data-cf]').forEach(b=>b.onclick=()=>{S.ckF=b.dataset.cf;render()});$$('[data-ck]').forEach(b=>b.onclick=()=>openCk(b.dataset.ck))}
function openCk(id){const x=ckRows().R.find(x=>x.o.id===id);if(!x)return;const o=x.o;
 sheet(`<div class="dx-shh"><b>${esc(o.no)} · ${esc(o.kn||'')}</b><button class="btn sm" id="xC">✕</button></div>
 <div class="s" style="margin-bottom:8px">${dm(o.date)} · ${ckChip(x.st)}</div>${ckSteps(x)}
 <div class="dx-box"><b>Gửi ↔ MISA nhập kho HN (${dm(o.date)})</b><table class="dx-t"><tr><td><b>Mã</b></td><td><b>Gửi</b></td><td><b>MISA</b></td><td><b>Lệch</b></td></tr>
 ${x.rows.map(r=>{const d=r.m==null?null:r.m-r.s,bad=r.m!=null&&(r.grp?Math.abs(d)>Math.max(1,r.s*.02):Math.abs(d)>.5);return `<tr><td><b>${esc(r.c)}</b> <span class="tiny muted">${esc(r.n)}</span></td><td>${fm(r.s)}</td><td>${r.m==null?'—':fm(r.m)}</td><td style="${bad?'color:var(--bad);font-weight:800':''}">${d==null?'—':(d>0?'+':'')+fm(d)}</td></tr>`}).join('')}</table>
 <div class="tiny muted" style="margin-top:6px">${x.nos.length?'Phiếu MISA cùng ngày: '+esc(x.nos.join(', '))+'. Nhiều phiếu chuyển cùng ngày thì so tổng cả ngày.':'MISA chưa có phiếu nhập kho nội bộ ngày này.'} Chuối so theo nhóm bằng kg, lệch ≤ 2% coi là khớp.</div></div>
 <div class="dx-box"><b>📦 Hàng trên xe</b>${gTbl(gOf(o))}</div>
 ${(()=>{const m=msPrev(o);return `<div class="dx-box"><b>📤 Phiếu xuất chi nhánh gửi MISA</b> <span class="dx-chip" style="background:${MSRUN.send?'var(--good-soft);color:var(--good)':'var(--accent-soft);color:var(--accent)'}">${MSRUN.send?'Tự gửi':'Chạy thử – chưa gửi'}</span>
 <div class="tiny muted" style="margin:4px 0 6px">Xuất hàng cho chi nhánh khác · ${esc(m.br)} · kho ${esc(m.fs)} → KHO HÀ NỘI · Nợ 1368 / Có 155 · đơn giá 0 · lệnh ${esc(o.no)}</div>
 <table class="dx-t"><tr><td><b>Mã MISA</b></td><td><b>Số lượng</b></td></tr>${m.lines.map(l=>`<tr><td><b>${esc(l.c)}</b> <span class="tiny muted">${esc(l.n)}</span></td><td>${fm(l.q)} ${esc(l.u)}</td></tr>`).join('')||'<tr><td colspan="2" class="muted">Chưa có hàng</td></tr>'}</table>
 <div class="tiny muted" style="margin-top:6px">📥 Phiếu nhập kho HN: MISA sinh từ phiếu xuất (Công ty → Lập phiếu nhập, đối tượng ${esc(m.obj)}, Nợ 155 / Có 3368). ${MSRUN.send?'':'Đang chạy thử: kế toán vẫn nhập tay như cũ.'}</div></div>`})()}
 <div class="dx-btns"><button class="btn pri" id="ckLx">Mở lệnh xe</button></div>`);
 $('#xC').onclick=close;$('#ckLx').onclick=()=>{if(o.pv)return toast('Lệnh chưa lập – mở tab Lệnh theo ngày ngày '+dm(o.date));openLx(o)}}
function render(){const v=$('#view');if(!S.ready)return;
 if(isDrv()){$('#tabs').innerHTML='';return viewDrv(v)}
 if(!isMgr())return v.innerHTML='<div class="alert r">Trang Lệnh điều xe dành cho Quản lý, kế toán và lái xe.</div>';
 const T=[['day','Lệnh theo ngày'],['ck','🚚 Chuyển kho'],['tx','📦 Hàng trên xe'],['tk','🏬 Tồn kho thuê'],['month','Lương tháng'],['cfg','Đơn giá · NCC']];
 $('#tabs').innerHTML=T.map(([k,l])=>`<button data-t="${k}" class="${S.tab===k?'on':''}">${l}</button>`).join('');$$('#tabs [data-t]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.t;render()});
 if($('#sheet').hidden===false&&document.activeElement&&$('#sheet').contains(document.activeElement))return;
 ({day:viewDay,ck:viewCk,tx:viewTx,tk:viewTk,month:viewMonth,cfg:viewCfg})[S.tab](v)}
async function init(){let c=window.claude;for(let i=0;i<80&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
 if(!(c&&c.use))return $('#view').innerHTML='<div class="alert r">Không kết nối được máy chủ.</div>';
 const db=S.db=await c.use('db');S.me=window.vibaErp&&vibaErp.me();if(!S.me)return $('#view').innerHTML='<div class="alert r">Chưa đăng nhập.</div>';
 try{S.st=(await db.doc('staff/'+S.me.uid).get()).data()||{}}catch(e){}
 try{if(role())localStorage.setItem('viba.role',role())}catch(e){}
 const R=()=>{clearTimeout(R.t);R.t=setTimeout(()=>{try{render()}catch(e){console.error(e)}},80)};
 if(isDrv()){S.ready=true;drvLoad();return}
 try{db.doc('mcfg/main').onSnapshot(g=>{S.mcfg=g&&g.exists?g.data():{};R()})}catch(e){}
 db.collection('mlog').onSnapshot(s=>{S.logs=s.docs.map(d=>Object.assign({id:d.id},d.data()));S.logsOk=true;R()});
 try{db.collection('itemstd').onSnapshot(s=>{S.I=new Map(s.docs.map(d=>[d.id,d.data()]));R()})}catch(e){}
 db.collection('dx').onSnapshot(s=>{S.dx=new Map(s.docs.map(d=>[d.id,Object.assign({id:d.id},d.data())]));S.cfg=(S.dx.get('cfg')||null);S.ready=true;R()});
 setTimeout(()=>{if(!S.ready){S.ready=true;R()}},6000)}
window.__dx={S,sugOf,cfg,goodsOf,ckRows:()=>ckRows()};
init()})();
