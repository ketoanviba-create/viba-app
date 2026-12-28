/* nxt.js v1 (28/12/2026) – Kho HN · Nhập – xuất – tồn theo mã chuẩn (bước 4 đồng bộ xưởng → kho HN)
   - Tồn lấy theo sổ MISA (products.misaQty lúc chép + phiếu app tạo sau đó), giống trang Tồn kho của app bán hàng.
   - Chuối theo nhóm tiêu / tây bằng kg (đơn vị bán × kg/đv của danh mục mã chuẩn itemstd); hàng Nhà máy theo gói.
   - Số xưởng gửi / giao thẳng lấy từ phiếu ④ Xuất hàng (ck_api 'xg', chỉ đọc). Không ghi gì vào kho.
   - Kiểm kê thứ Sáu: collection kkhn/KK<yyyy-mm-dd> (thủ kho, kế toán, KTT, admin, Quản lý ghi được). */
(function(){'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const s=String(v??'').trim();if(!s)return 0;const n=parseFloat(/,\d{1,3}$/.test(s)&&!/\.\d{3},/.test(s)?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,''));return isFinite(n)?n:0};
const pin=v=>{const s=String(v??'').trim().replace(/\s/g,'');if(!s)return null;const n=parseFloat(s.replace(/\./g,'').replace(',','.'));return isFinite(n)?n:null};
const fm=(x,d=0)=>x==null||!isFinite(x)?'–':(Math.round(x*10**d)/10**d).toLocaleString('vi-VN',{maximumFractionDigits:d});
const ALIAS={'TP 030':'TP0030','TP 050':'TP050','TP 099':'TP099'};/* mã MISA đổi 28/12 */
const U=s=>{const c=String(s||'').trim().toUpperCase();return ALIAS[c]||c};
const NOTGOOD=p=>!p||p.active===false||/^chi phí/i.test(p.name||'')||/^CPMH$/i.test(String(p.code||'').trim());
const vnNow=()=>new Date(Date.now()+7*36e5),today=()=>vnNow().toISOString().slice(0,10);
const addD=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const dm=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const GN={tieu:'🍌 Chuối tiêu',tay:'🍌 Chuối tây'};
const S={db:null,me:null,role:'',P:new Map(),V:[],I:new Map(),K:new Map(),xg:null,xgKey:'',xgErr:'',tab:'grp',per:'w',f:'',t:'',kk:{},open:null};
function toast(t){const e=$('#toast');if(!e)return;e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}
function range(){const t=today();if(S.per==='w'){/* từ thứ Bảy sau thứ Sáu kiểm kê gần nhất */const d=new Date(t+'T00:00:00Z'),wd=d.getUTCDay(),back=(wd+1)%7;return[addD(t,-back),t]}
 if(S.per==='pm'){const d=new Date(t.slice(0,7)+'-01T00:00:00Z');d.setUTCDate(0);const e=d.toISOString().slice(0,10);return[e.slice(0,8)+'01',e]}
 if(S.per==='c'&&S.f&&S.t)return[S.f,S.t];return[t.slice(0,8)+'01',t]}
/* ---- mã chuẩn ---- */
function maps(){const sub=new Map();for(const[c,it]of S.I)for(const x of it.subs||[])sub.set(U(x),c);return{sub}}
const kOf=c=>{const it=S.I.get(c);return it&&it.su!=='kg'&&num(it.k)>0?num(it.k):1};
const grpOf=c=>{const it=S.I.get(c);return it&&(it.grp==='tieu'||it.grp==='tay')?it.grp:''};
/* ---- tồn theo sổ (MISA + phiếu tạo trên app sau lần chép) ---- */
function pOf(c){let r=null;for(const p of S.P.values())if(U(p.code)===c){if(p.active!==false)return p;r=r||p}return r}
function curMap(){const m=new Map(),ms=new Map();for(const p of S.P.values()){if(NOTGOOD(p))continue;const c=U(p.code);if(!c)continue;if(p.misaAt&&p.misaQty!=null&&p.misaQty!==''){m.set(c,num(p.misaQty));ms.set(c,num(p.misaAt))}else m.set(c,num(p.openingQty))}
 for(const v of S.V){const s=v.type==='N'?1:-1;for(const l of v.lines||[]){const c=U(l.code);const at=ms.get(c);if(at!=null){if(!(num(v.createdAt)>at))continue}else if(false){}
   if(at==null)continue;m.set(c,(m.get(c)||0)+s*num(l.qty))}}
 /* mã không có số MISA: cộng toàn bộ phiếu */
 for(const v of S.V){const s=v.type==='N'?1:-1;for(const l of v.lines||[]){const c=U(l.code);if(ms.has(c))continue;m.set(c,(m.get(c)||0)+s*num(l.qty))}}
 return m}
function calc(){const[F,T]=range(),{sub}=maps(),cur=curMap();const R=new Map();
 const r=c=>{if(!R.has(c))R.set(c,{c,cur:0,after:0,dauAdj:0,nNB:0,nKhac:0,xBan:0,xHuy:0,mv:[]});return R.get(c)};
 for(const[c0,q]of cur){const c=sub.get(c0)||c0;r(c).cur+=q}
 for(const v of S.V){const s=v.type==='N'?1:-1,d=v.date||'';for(const l of v.lines||[]){const c0=U(l.code),c=sub.get(c0)||c0,q=num(l.qty),x=r(c);
   if(d>T)x.after+=s*q;else if(d>=F){x.mv.push({d,no:v.no||v.id,t:v.type,rs:v.reason||'',who:v.person||v.partner||'',q:s*q,c0});
    if(s>0){if(/nội bộ/i.test(v.reason||''))x.nNB+=q;else x.nKhac+=q}else{if(/bán/i.test(v.reason||''))x.xBan+=q;else x.xHuy+=q}}}}
 for(const x of R.values()){x.cuoi=x.cur-x.after;x.dau=x.cuoi-x.nNB-x.nKhac+x.xBan+x.xHuy}
 const C=covFrom(),okDau=!!C&&F>=C;
 /* xưởng gửi / giao thẳng */
 const XG=new Map(),xg=c=>{if(!XG.has(c))XG.set(c,{hn:0,gt:0,ph:[]});return XG.get(c)};const nmM=new Map(),xcM=new Map();
 for(const[c,it]of S.I){for(const[i,g]of it.nm||[])if(!nmM.has(i+'|'+num(g)))nmM.set(i+'|'+num(g),c);for(const p of it.xc||[])xcM.set(p,c)}
 const pk=(S.xg&&S.xg.pk)||{};
 for(const m of (S.xg&&S.xg.rows)||[]){if(m.date<F||m.date>T)continue;
  const pre=C&&m.date<C;
  if(m.kind==='xuat')for(const l of m.lines||[]){const c=nmM.get(l.item+'|'+num(l.g));if(!c)continue;const q=num(l.q);if(!q)continue;const e=xg(c);e.hn+=q;if(!pre)e.hnC=(e.hnC||0)+q;e.ph.push({d:m.date,q,k:'Nhà máy xuất HN'+(String(m.src||'').startsWith('t:')?' (từ kho thuê)':'')})}
  if(m.kind==='cxuat')for(const l of m.lines||[]){const c=xcM.get(l.p);if(!c)continue;const kg=num(l.kg)>0?num(l.kg):num(l.q)*(pk[l.p]!=null?num(pk[l.p]):1);if(!kg)continue;const e=xg(c);
   if(l.g==='hn'||l.g==='bep'){e.hn+=kg;if(!pre)e.hnC=(e.hnC||0)+kg;e.ph.push({d:m.date,q:kg,k:'Xưởng xuất HN (kg)'})}else if(l.g==='win'||l.g==='ck'||l.g==='go'){e.gt+=kg;e.ph.push({d:m.date,q:kg,k:'Xưởng giao thẳng '+({win:'Winmart',ck:'Circle K',go:'GO'}[l.g])+' (kg)'})}}}
 /* nhóm chuối (kg) */
 const G={tieu:null,tay:null};for(const g of['tieu','tay'])G[g]={dau:0,nNB:0,nKhac:0,xBan:0,xHuy:0,cuoi:0,hn:0,hnC:0,gt:0};
 for(const x of R.values()){const g=grpOf(x.c);if(!g)continue;const k=kOf(x.c),o=G[g];for(const f of['dau','nNB','nKhac','xBan','xHuy','cuoi'])o[f]+=x[f]*k}
 for(const[c,e]of XG){const g=grpOf(c);if(g){G[g].hn+=e.hn;G[g].hnC+=e.hnC||0;G[g].gt+=e.gt}}
 return{F,T,R,G,XG,C,okDau,F2:C&&F<C?C:F}}
/* app có phiếu nhập nội bộ MISA từ ngày nào (trước đó tồn đầu không tính ngược được) */
function covFrom(){let c='';for(const v of S.V)if(v.type==='N'&&/nội bộ/i.test(v.reason||'')&&/misa/i.test(v.src||'')&&(!c||v.date<c))c=v.date;return c}
/* ---- giao diện ---- */
const gBad=o=>{const d=o.hnC-o.nNB;return Math.abs(d)>Math.max(50,Math.max(o.hnC,o.nNB)*.02)?d:0};
const ckIssues=D=>{const I=[];if(!D.okDau)I.push(['w',`App chỉ có phiếu nhập nội bộ MISA từ ${dm(D.C)||'?'}`,`Trước ngày này chưa tính ngược được tồn đầu; so xưởng gửi – MISA nhập chỉ tính từ ${dm(D.F2)}. Chọn "Tuần này" hoặc ngày từ ${dm(D.C)} để có đủ số.`]);
 for(const g of['tieu','tay']){const o=D.G[g],d=gBad(o);if(d>0)I.push(['r',`${GN[g]}: từ ${dm(D.F2)} xưởng gửi ra HN ${fm(o.hnC)} kg, MISA nhập nội bộ ${fm(o.nNB)} kg`,`Kế toán chưa nhập ${fm(d)} kg. Bước 5: app tự lập phiếu nhập khi lái xe Hoàn thành.`]);
  if(d<0)I.push(['r',`${GN[g]}: từ ${dm(D.F2)} MISA nhập nội bộ ${fm(o.nNB)} kg, xưởng chỉ lưu phiếu xuất HN ${fm(o.hnC)} kg`,`Thiếu ${fm(-d)} kg phiếu ④ Xuất hàng ở xưởng (chọn nhóm 🏙️ Hà Nội / 🍳 Bếp trường). Xưởng cần lưu phiếu mỗi chuyến.`])}
 const bad=[];for(const[c,e]of D.XG){if(grpOf(c))continue;const x=D.R.get(c)||{nNB:0};if((e.hnC||0)-x.nNB>.5)bad.push(`${c} ${fm(e.hnC||0)} gửi / ${fm(x.nNB)} nhập`)}if(bad.length)I.push(['r','Nhà máy gửi nhiều hơn MISA nhập (từ '+dm(D.F2)+')',bad.join(' · ')]);
 const nox=[];for(const x of D.R.values()){const it=S.I.get(x.c);if(!it||it.grp!=='nm'||!x.nNB)continue;if(!D.XG.get(x.c))nox.push(`${x.c} ${fm(x.nNB)}`)}if(nox.length)I.push(['w','MISA có nhập nội bộ nhưng app không có phiếu xuất HN (hàng kho thuê?)',nox.join(' · ')+'. Nhà máy lưu phiếu ④ Xuất từ "❄️ Kho thuê" → "Kho HN".']);
 const gt=D.G.tieu.gt+D.G.tay.gt;if(gt)I.push(['w',`Xưởng giao thẳng ${fm(gt)} kg (Winmart, Circle K), đơn do kế toán HN lập`,'Số này nằm trong Xuất bán của kho HN. Khuyến nghị kiểm toán: trên MISA đổi ô Kho của dòng giao thẳng thành XUONG TP.']);
 const last=[...S.K.values()].map(k=>k.date).sort().pop();if(!last||last<addD(today(),-7))I.push(['w','Chưa có phiếu kiểm kê trong 7 ngày',last?'Lần gần nhất '+dm(last)+'.':'Thủ kho nhập số đếm ở tab Kiểm kê mỗi thứ Sáu.']);
 return I};
function header(D){const P=[['w','Tuần này'],['m','Tháng này'],['pm','Tháng trước'],['c','Chọn ngày']];
 return `<h1 class="nx-h1">Nhập – xuất – tồn kho HN</h1><div class="nx-lab">${dm(D.F)}–${dm(D.T)}/${D.T.slice(0,4)} · theo mã chuẩn · tồn theo sổ MISA</div>
 <div class="nx-per">${P.map(([k,t])=>`<button data-per="${k}" class="${S.per===k?'on':''}">${t}</button>`).join('')}</div>
 ${S.per==='c'?`<div class="nx-dt"><input type="date" id="nxF" value="${D.F}"><span>→</span><input type="date" id="nxT" value="${D.T}"></div>`:''}
 <div class="nx-tabs">${[['grp','Theo nhóm'],['ma','Theo mã'],['kk','Kiểm kê'],['iss','Cần xử lý']].map(([k,t])=>`<button data-tab="${k}" class="${S.tab===k?'on':''}">${t}${k==='iss'&&D.iss.length?` <b>${D.iss.length}</b>`:''}</button>`).join('')}</div>
 ${S.xgErr?`<div class="nx-wn">Chưa đọc được phiếu xuất của xưởng: ${esc(S.xgErr)}</div>`:''}`}
function vGrp(D){return['tieu','tay'].map(g=>{const o=D.G[g],d=gBad(o),ok=!d;
 const row=(a,v,m,c)=>`<tr class="${c||''}"><td>${a}${m?` <span class="m">${m}</span>`:''}</td><td class="n">${v}</td></tr>`;
 return `<div class="nx-c ${ok?'':'bad'}"><div class="nx-l1"><b>${GN[g]} (kg)</b><span class="nx-st ${ok?'g':'r'}">${ok?'✓ Khớp':'● Không khớp'}</span></div><table class="nx-wf">
 ${row('Tồn đầu '+dm(D.F),D.okDau?fm(o.dau):'–',D.okDau?'sổ MISA':'chưa tính được')}${row('+ Nhập nội bộ',fm(o.nNB),'MISA')}${row('+ Nhập khác',fm(o.nKhac),'NCC, trả lại')}
 ${row('− Xuất bán',fm(o.xBan),o.gt?'gồm giao thẳng '+fm(o.gt):'')}${row('− Xuất huỷ, khác',fm(o.xHuy))}${row('= Tồn cuối '+dm(D.T),fm(o.cuoi),'MISA','tot')}</table>
 <div class="nx-two"><div><span>Xưởng gửi ra HN${D.okDau?'':' từ '+dm(D.F2)}</span><b>${fm(D.okDau?o.hn:o.hnC)} kg</b></div><div><span>Xưởng giao thẳng</span><b>${fm(o.gt)} kg</b></div></div>
 ${d>0?`<div class="nx-wn">Xưởng gửi ${fm(o.hnC)} kg, MISA nhập ${fm(o.nNB)} kg → <b>kế toán chưa nhập ${fm(d)} kg</b>.</div>`:d<0?`<div class="nx-wn">MISA nhập ${fm(o.nNB)} kg, xưởng chỉ lưu phiếu ${fm(o.hnC)} kg → <b>xưởng thiếu phiếu ${fm(-d)} kg</b>.</div>`:''}
 ${!D.okDau?`<div class="nx-note">App có phiếu nhập nội bộ MISA từ ${dm(D.C)}; tồn đầu trước ngày này chưa tính được.</div>`:''}${o.cuoi<0?`<div class="nx-wn">Tồn cuối âm – kiểm phiếu xuất / mã bán.</div>`:''}</div>`}).join('')+`<div class="nx-note">Chuối: gói, quả quy ra kg theo kg/đv trong Danh mục mã chuẩn; mã hỗ trợ / khuyến mại / đổi trả cộng về mã gốc.</div>`}
function vMa(D){const L=[...D.R.values()].filter(x=>{const it=S.I.get(x.c);return it&&it.grp==='nm'&&(x.nNB||x.nKhac||x.xBan||x.xHuy||Math.abs(x.cuoi)>.001||D.XG.get(x.c))}).sort((a,b)=>(b.xBan+b.xHuy)-(a.xBan+a.xHuy));
 const O=[...D.R.values()].filter(x=>!S.I.get(x.c)&&!/^CPMH$/.test(x.c)&&(x.nNB||x.nKhac||x.xBan||x.xHuy)).sort((a,b)=>(b.xBan+b.xHuy)-(a.xBan+a.xHuy));
 const tr=x=>{const it=S.I.get(x.c)||{},e=D.XG.get(x.c),gui=e?(e.hnC||0):0,bad=gui-x.nNB>.5,w=!e&&x.nNB;const p=pOf(x.c);
  return `<tr data-card="${esc(x.c)}"><td><b>${esc(x.c)}</b><div class="m">${esc(it.n||(p&&p.name)||'')}</div></td><td class="${bad?'r':w?'w':''}">${e?fm(gui):'–'}</td><td>${fm(x.nNB+x.nKhac)}</td><td>${fm(x.xBan+x.xHuy)}</td><td>${fm(x.cuoi)}</td><td>${D.okDau?fm(x.dau):'–'}</td></tr>`};
 return `<div class="nx-c" style="padding:8px"><table class="nx-t"><tr><th>Mã</th><th>NM gửi</th><th>Nhập</th><th>Xuất</th><th>Tồn cuối</th><th>Tồn đầu</th></tr>${L.map(tr).join('')||'<tr><td colspan="6" class="m">Không có phát sinh.</td></tr>'}</table>
 <div class="nx-note">${D.okDau?'':'NM gửi tính từ '+dm(D.F2)+' (ngày app có phiếu nhập MISA). '}Nhập = nội bộ + khác · Xuất = bán + huỷ + khác. Đỏ: nhà máy gửi nhiều hơn MISA nhập. Vàng: MISA nhập nhưng app không có phiếu xuất (hàng kho thuê). Bấm một mã để xem thẻ kho.</div></div>
 ${O.length?`<div class="nx-gh">Hàng mua ngoài / mã chưa vào danh mục chuẩn (${O.length})</div><div class="nx-c" style="padding:8px"><table class="nx-t"><tr><th>Mã</th><th></th><th>Nhập</th><th>Xuất</th><th>Tồn cuối</th><th>Tồn đầu</th></tr>${O.map(tr).join('')}</table></div>`:''}`}
function vIss(D){return D.iss.map(([c,t,s],i)=>`<div class="nx-iss ${c}"><b>${i+1}. ${esc(t)}</b><div>${esc(s)}</div></div>`).join('')||'<div class="nx-c">✓ Không có điểm cần xử lý.</div>'}
/* ---- kiểm kê ---- */
const canKK=()=>S.me&&(S.me.owner||['kho','ketoan','ketoantt','admin'].includes(S.role)),canOk=()=>S.me&&(S.me.owner||['ketoan','ketoantt','admin'].includes(S.role));
function kkRows(){const{sub}=maps(),cur=curMap(),A=new Map();for(const[c0,q]of cur){const c=sub.get(c0)||c0;A.set(c,(A.get(c)||0)+q)}
 const rows=[];for(const g of['tieu','tay']){let s=0;for(const[c,q]of A)if(grpOf(c)===g)s+=q*kOf(c);rows.push({id:'G:'+g,c:GN[g].replace('🍌 ',''),n:'cả nhóm · kg cân',u:'kg',so:Math.round(s*10)/10})}
 const sold=new Set();const f30=addD(today(),-30);for(const v of S.V)if(v.date>=f30)for(const l of v.lines||[]){const c0=U(l.code);sold.add(sub.get(c0)||c0)}
 const other=[];for(const[c,q]of A){if(grpOf(c))continue;if(Math.abs(q)<.001&&!sold.has(c))continue;const it=S.I.get(c),p=pOf(c);if(!it&&!p)continue;if(p&&NOTGOOD(p))continue;if(p&&/chuy[eế]n/i.test(p.unit||''))continue;
  (it&&it.grp==='nm'?rows:other).push({id:c,c,n:(it&&it.n)||(p&&p.name)||'',u:(it&&it.su)||(p&&p.unit)||'',so:Math.round(q*100)/100})}
 return rows.concat(other.sort((a,b)=>a.c.localeCompare(b.c)).map(x=>Object.assign(x,{oth:1})))}
function vKK(){const d=today(),id='KK'+d,ex=S.K.get(id),rows=kkRows(),val=S.kk;if(ex&&!S.kkLoaded){for(const l of ex.lines||[])val[l.id]=String(l.dem).replace('.',',');S.kkLoaded=1}
 const tr=x=>{const v=val[x.id]??'',n=pin(v),lc=n==null?null:Math.round((n-x.so)*100)/100;return `<tr><td><b>${esc(x.c)}</b><div class="m">${esc(x.n)}</div></td><td>${fm(x.so,2)}</td><td><input class="nx-in ${lc?'bad':''}" data-kk="${esc(x.id)}" inputmode="decimal" placeholder="đếm…" value="${esc(v)}" ${canKK()?'':'disabled'}></td><td class="${lc?'r':''}" data-lc="${esc(x.id)}">${lc==null?'':(lc>0?'+':'')+fm(lc,2)}</td></tr>`};
 const main=rows.filter(x=>!x.oth),oth=rows.filter(x=>x.oth);
 const H=[...S.K.values()].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,8);
 return `<div class="nx-lab">Phiếu ${id} · ${dm(d)} · sổ sách = tồn MISA hiện tại${ex?` · đã lưu ${esc(ex.byName||'')} ${new Date(num(ex.at)+7*36e5).toISOString().slice(11,16)}`:''}</div>
 <div class="nx-c" style="padding:8px"><table class="nx-t kk"><tr><th>Mã</th><th>Sổ sách</th><th>Thực đếm</th><th>Lệch</th></tr>${main.map(tr).join('')}
 ${oth.length?`<tr><td colspan="4" class="nx-sub">Hàng khác (mua ngoài)</td></tr>${oth.map(tr).join('')}`:''}</table>
 <div class="nx-note">Chuối cân theo nhóm (kg), không đếm từng gói. Ô trống = chưa đếm, không lưu.</div></div>
 ${canKK()?`<button class="nx-btn" id="kkSave">${ex?'Lưu lại phiếu kiểm kê':'Lưu phiếu kiểm kê'}</button>`:''}
 <div class="nx-inf">Lưu xong, kế toán xem lệch và duyệt. Điều chỉnh tồn trên MISA vẫn do kế toán làm (app tự đẩy ở bước 5).</div>
 ${H.length?`<div class="nx-gh">Các lần kiểm kê</div>${H.map(k=>{const L=(k.lines||[]).filter(l=>Math.abs(num(l.dem)-num(l.so))>.001);return `<div class="nx-c"><div class="nx-l1"><b>${esc(k.id)} · ${dm(k.date)}</b><span class="nx-st ${k.st==='ok'?'g':L.length?'r':'g'}">${k.st==='ok'?'✓ Kế toán đã duyệt':L.length?'● Lệch '+L.length+' mã':'✓ Khớp'}</span></div>
  <div class="m">${esc(k.byName||'')} · ${(k.lines||[]).length} mã đã đếm${L.length?' · '+esc(L.slice(0,6).map(l=>l.c+' '+(num(l.dem)-num(l.so)>0?'+':'')+fm(num(l.dem)-num(l.so),2)).join(' · ')):''}</div>
  ${k.st!=='ok'&&canOk()?`<button class="nx-btn2" data-ok="${esc(k.id)}">Kế toán duyệt</button>`:''}</div>`}).join('')}`:''}`}
async function kkSave(){const d=today(),id='KK'+d,rows=kkRows(),lines=[];for(const x of rows){const n=pin(S.kk[x.id]);if(n==null)continue;if(n<0)return toast('Số đếm không được âm');lines.push({id:x.id,c:x.c,n:x.n,u:x.u,so:x.so,dem:n})}
 if(!lines.length)return toast('Chưa nhập số đếm nào');const ex=S.K.get(id)||{};
 const doc={type:'kkhn',date:d,lines,st:'saved',by:S.me.uid,byName:S.me.name||'',at:Date.now(),hist:(ex.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:(ex.date?'Lưu lại':'Lưu')+' '+lines.length+' mã'}])};
 try{await S.db.doc('kkhn/'+id).set(doc);S.K.set(id,Object.assign({id},doc));toast('✓ Đã lưu phiếu kiểm kê');render()}catch(e){toast('Chưa lưu được: '+(e.message||'lỗi mạng'))}}
async function kkOk(id){const k=S.K.get(id);if(!k)return;const d=Object.assign({},k);delete d.id;d.st='ok';d.okBy=S.me.uid;d.okName=S.me.name||'';d.okAt=Date.now();d.hist=(k.hist||[]).concat([{t:Date.now(),by:S.me.uid,a:'Kế toán duyệt'}]);
 try{await S.db.doc('kkhn/'+id).set(d);S.K.set(id,Object.assign({id},d));toast('✓ Đã duyệt');render()}catch(e){toast('Chưa lưu được: '+(e.message||'lỗi'))}}
/* ---- thẻ kho ---- */
function card(c,D){const x=D.R.get(c),e=D.XG.get(c),it=S.I.get(c)||{};if(!x)return;let bal=x.dau;
 const mv=x.mv.slice().sort((a,b)=>a.d.localeCompare(b.d)||(b.q-a.q));const xp=(e?e.ph:[]).slice().sort((a,b)=>a.d.localeCompare(b.d));
 const box=document.createElement('div');box.className='nx-sh';box.innerHTML=`<div class="nx-sb"><div class="nx-l1"><b style="font-size:17px">${esc(c)} · ${esc(it.n||'')}</b><button class="nx-x">✕</button></div>
 <div class="m" style="margin:2px 0 8px">Thẻ kho HN ${dm(D.F)}–${dm(D.T)} · tồn đầu ${D.okDau?fm(x.dau,2):'–'} → cuối ${fm(x.cuoi,2)}</div>
 <table class="nx-t"><tr><th>Ngày</th><th>Phiếu</th><th>+/−</th><th>Tồn</th></tr><tr><td colspan="3" class="m">Tồn đầu</td><td>${D.okDau?fm(bal,2):'–'}</td></tr>
 ${mv.map(m=>{bal+=m.q;return `<tr><td>${dm(m.d)}</td><td style="text-align:left"><b>${esc(m.no)}</b><div class="m">${esc(m.rs)}${m.who?' · '+esc(m.who):''}${m.c0!==c?' · '+esc(m.c0):''}</div></td><td class="${m.q<0?'':'g'}">${m.q>0?'+':''}${fm(m.q,2)}</td><td>${D.okDau?fm(bal,2):''}</td></tr>`}).join('')}</table>
 ${xp.length?`<div class="nx-gh">Phiếu xuất của xưởng / nhà máy (app)</div><table class="nx-t">${xp.map(p=>`<tr><td>${dm(p.d)}</td><td style="text-align:left">${esc(p.k)}</td><td>${fm(p.q,1)}</td></tr>`).join('')}</table>`:''}</div>`;
 document.body.appendChild(box);box.onclick=ev=>{if(ev.target===box||ev.target.closest('.nx-x'))box.remove()}}
function render(){const v=$('#nxv');if(!v)return;if(!(S.ok.p&&S.ok.v&&S.ok.i))return v.innerHTML='<div class="chip">Đang tải tồn kho, phiếu và danh mục…</div>';
 const[F,T]=range();const key=F+'|'+T;if(S.xgKey!==key){S.xgKey=key;S.xg=null;S.xgErr='';vibaSb.rpc('ck_api',{fn:'xg',a:{from:F,to:T}}).then(r=>{S.xg=r||{rows:[]};render()}).catch(e=>{S.xgErr=String(e.message||e);S.xg={rows:[]};render()})}
 const D=calc();D.iss=ckIssues(D);
 v.innerHTML=header(D)+(S.xg?'':'<div class="chip">Đang đọc phiếu xuất của xưởng…</div>')+({grp:vGrp,ma:vMa,kk:vKK,iss:vIss}[S.tab])(D);
 $$('[data-per]').forEach(b=>b.onclick=()=>{S.per=b.dataset.per;if(S.per==='c'&&!S.f){const[f,t]=range();S.f=f;S.t=t}render()});
 const f=$('#nxF'),t=$('#nxT');if(f)f.onchange=()=>{if(f.value&&f.value<=S.t&&(new Date(S.t)-new Date(f.value))/864e5<=62){S.f=f.value;render()}else toast('Khoảng ngày tối đa 62 ngày')};if(t)t.onchange=()=>{if(t.value&&t.value>=S.f&&(new Date(t.value)-new Date(S.f))/864e5<=62){S.t=t.value;render()}else toast('Khoảng ngày tối đa 62 ngày')};
 $$('[data-tab]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;try{history.replaceState(null,'','#'+S.tab)}catch(e){}render()});
 $$('[data-card]').forEach(b=>b.onclick=()=>card(b.dataset.card,D));
 $$('[data-kk]').forEach(i=>i.oninput=()=>{S.kk[i.dataset.kk]=i.value;const x=kkRows().find(r=>r.id===i.dataset.kk),n=pin(i.value),c=$(`[data-lc="${CSS.escape(i.dataset.kk)}"]`);const lc=n==null||!x?null:Math.round((n-x.so)*100)/100;if(c){c.textContent=lc==null?'':(lc>0?'+':'')+fm(lc,2);c.className=lc?'r':''}i.classList.toggle('bad',!!lc)});
 const sv=$('#kkSave');if(sv)sv.onclick=kkSave;$$('[data-ok]').forEach(b=>b.onclick=()=>kkOk(b.dataset.ok))}
async function init(){S.ok={};let c=window.claude;for(let i=0;i<100&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
 const v=$('#nxv');if(!(c&&c.use))return v.innerHTML='<div class="alert r">Không kết nối được máy chủ. Kiểm tra mạng rồi tải lại trang.</div>';
 S.db=await c.use('db');for(let i=0;i<300&&!(window.vibaErp&&vibaErp.me());i++)await new Promise(r=>setTimeout(r,100));S.me=window.vibaErp&&vibaErp.me();if(!S.me)return location.replace('index.html');
 if(!S.me.owner){try{const st=(await S.db.doc('staff/'+S.me.uid).get()).data()||{};S.role=st.active===false?'':st.role||'';S.me.name=S.me.name||st.name}catch(e){}}
 if(!S.me.owner&&!['admin','ketoan','ketoantt','kho'].includes(S.role))return v.innerHTML='<div class="alert r">Trang này dành cho Quản lý, kế toán và thủ kho Hà Nội.</div>';
 const h=(location.hash||'').slice(1);if(['grp','ma','kk','iss'].includes(h))S.tab=h;render();
 const on=(col,f,k)=>S.db.collection(col).onSnapshot(s=>{f(s.docs);S.ok[k]=1;render()});
 on('products',D=>{S.P=new Map(D.map(d=>[d.id,d.data()]))},'p');on('vouchers',D=>{S.V=D.map(d=>Object.assign({id:d.id},d.data()))},'v');
 on('itemstd',D=>{S.I=new Map(D.map(d=>[d.id,d.data()]))},'i');on('kkhn',D=>{S.K=new Map(D.map(d=>[d.id,Object.assign({id:d.id},d.data())]))},'k')}
window.vibaNXT={S,calc,kkRows,curMap};
init()})();
