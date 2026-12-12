(function(){
"use strict";
/* ================= TIỆN ÍCH ================= */
let ROOT=null;/* khi vẽ lại màn hình lúc đang gõ ô tìm kiếm: vẽ vào khung tạm rồi ghép, giữ nguyên ô đang gõ */
const $=s=>(ROOT&&ROOT.querySelector(s))||document.querySelector(s);
const $$=(s,r)=>{if(!r&&ROOT){const x=[...ROOT.querySelectorAll(s)];if(x.length)return x}return [...(r||document).querySelectorAll(s)]};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toNum=v=>{if(typeof v==='number')return isFinite(v)?v:0;v=String(v??'').trim().replace(/\s/g,'');if(!v)return 0;
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(v))v=v.replace(/\./g,'').replace(',','.');else if(/^-?\d+,\d+$/.test(v))v=v.replace(',','.');else v=v.replace(/,/g,'');
  const n=parseFloat(v);return isFinite(n)?n:0};
const r3=n=>Math.round((Number(n)||0)*1000)/1000;
const fmt=n=>(Number(n)||0).toLocaleString('vi-VN',{maximumFractionDigits:3});
const fmt0=n=>(Number(n)||0)===0?'':fmt(n);
const vnd=n=>Math.round(Number(n)||0).toLocaleString('vi-VN')+'đ';
const pct=(a,b)=>b?(Math.round(a/b*1000)/10).toLocaleString('vi-VN')+'%':'0%';
const pad=n=>String(n).padStart(2,'0');
const isoOf=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>isoOf(new Date());
const dmy=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'';
const dm=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'';
const noAcc=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim();
/* tìm theo nhiều từ (không dấu, không cần đúng thứ tự): "marie my dinh" khớp "Trường Marie Curie … Mỹ Đình" */
const qMatch=(text,nq)=>{if(!nq)return true;const t=noAcc(text);return nq.split(/\s+/).every(w=>t.includes(w))};
const custAddrs=c=>[c.address,c.billAddr,...String(c.alt||'').split('|')].map(x=>String(x||'').trim()).filter((x,i,a)=>x&&a.indexOf(x)===i);
const custText=c=>[c.code,c.name,c.phone,c.taxCode,...(c.groups||[]),...custAddrs(c)].join(' ');
/* chuỗi tìm kiếm không dấu của mỗi khách được tính sẵn 1 lần (3.000+ khách, gõ trên điện thoại không bị khựng) */
const _ctN=new WeakMap();const custNorm=c=>{let t=_ctN.get(c);if(t==null){t=noAcc(custText(c));_ctN.set(c,t)}return t};
/* chuỗi VM: gõ/nói vm, wm, winmart, vinmart, "vin mát", "uyn mát", "vê em", "đáp liu em"… (kể cả VM+/plus) đều quy về "vm" */
const VM_RE=/(^|\s)(vin ?mart|win ?mart|vin ?mat|win ?mat|uyn ?mat|quyn ?mat|vin ?mac|win ?mac|wm|ve em|vi em|ve mo|vi mo|dap ?(bo )?(liu|lu) ?em|dup ?(bo )?(liu|lu) ?em|double ?u ?em|w m|v m)(?=\s|$)/g;
const vmQ=nq=>(' '+nq+' ').replace(VM_RE,'$1vm').replace(VM_RE,'$1vm').replace(/(^|\s)vm\s*(\+|plus|cong|pl)(?=\s|$)/g,'$1vm').replace(/\s+/g,' ').trim();
const VM_ALT=['vm','winmart','vinmart','wm'];
const wMatch=(t,nq)=>!nq||vmQ(nq).split(/\s+/).every(w=>w==='vm'?VM_ALT.some(a=>t.includes(a)):t.includes(w));
/* v66: từ viết tắt hay gặp khi gõ tên điểm giao */
const W_ALIAS={tps:['tps','tp ','thuc pham sach','thuc pham'],tp:['tp','thuc pham'],tpsach:['tps','tp ','thuc pham sach'],sieuthi:['sieu thi','st '],st:['st','sieu thi'],ch:['ch','cua hang'],cuahang:['cua hang','ch '],cc:['cc','chung cu'],kdt:['kdt','khu do thi'],coop:['coop','co.op','co op'],ecomart:['ecomart','eco mart','em '],easymart:['easymart','easy mart']};
const tokHit=(t,w)=>{if(w==='vm')return VM_ALT.some(a=>t.includes(a));if(t.includes(w))return true;const al=W_ALIAS[w];if(al&&al.some(a=>t.includes(a)))return true;if(w.length>=3){const st=w.slice(0,-1);return (' '+t.replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+st+' ')}return false};
const wMatch2=(t,nq)=>!nq||vmQ(nq).split(/\s+/).every(w=>tokHit(t,w));
const wScore=(t,nq)=>{const ws=vmQ(nq).split(/\s+/).filter(Boolean);let n=0,long=0;for(const w of ws)if(tokHit(t,w)){n++;if(w.length>=3)long++}return ws.length>=2&&long&&n>=ws.length-1?n:0};
const idFor=code=>/^[A-Za-z0-9_\-.~:@+]{1,180}$/.test(code)&&code!=='.'&&code!=='..'?code:'x'+[...new TextEncoder().encode(code)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,190);
const uidShort=()=>Date.now().toString(36).toUpperCase()+Math.random().toString(36).slice(2,5).toUpperCase();
const ICON={
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  cart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20.5 8H6"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>',
  list:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/></svg>',
  chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  truck:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h11v10H2zM13 9h4.5l3.5 3.5V16h-8"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.7 2.7L16 9.8"/></svg>',
  box:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/></svg>',
  doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-1 .2"/><path d="M20 4v14h-7"/></svg>',
  gear:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  pin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
};

let toastT;
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2800)}

/* ================= TRẠNG THÁI ================= */
const R={db:null,user:null,dl:null,uid:null,isOwner:false,checked:false,
  staff:new Map(),requests:new Map(),products:new Map(),customers:new Map(),custByCode:new Map(),custPacks:new Map(),custInd:new Map(),prices:new Map(),orders:[],vouchers:[],settings:{},names:{},
  ready:{},mode:null,tab:null,odraft:null,vdraft:null,photoCache:new Map(),
  per:{p:'month',from:'',to:''},extra:{key:'',list:null},
  ui:{q:'',ordQ:'',ordStatus:'',catTab:'products',catQ:'',stockQ:'',vType:'',vQ:''}};
window.__R=R;
const ST=()=>Object.assign({company:'VIBA FOOD',address:'',taxCode:'',dept:'',whName:'Kho chính',whCode:'KHO',whPlace:'',keeper:'',chiefAcc:'',director:'',
  circular:'(Kèm theo Thông tư số 99/2025/TT-BTC ngày 27/10/2025 của Bộ trưởng Bộ Tài chính)',lockDate:'',salePct:2,shipFee:20000,shipFeeOut:30000,shipFeeFar:50000,shipFarCodes:'07.LB, 16.GL',saleBase:6000000,saleAllow:2500000,saleStd:26,saleComm:2.4,coLoc:'',shipCC:300000,shipCCOff:100000,shipKg:1350,shipPct:3.6,shipSwapStd:5.5,shipSwapPrice:18000,shipSupNeg:1,shipBepCodes:'KH0105145683, KH0107522785, KH0104567410, KHĐQ0111269334, KH0111269334, KH0102061812, KH0106490072-001, KH0108462391-001, Tư thục hạt giống, KH345, KH358, KH0110797613, KH0109048659, KH0107499688, TTL0107361087',vAlias:''},R.settings);
const ROLE_NAME={admin:'Quản lý',sale:'Bán hàng',ship:'Giao hàng',kho:'Thủ kho',view:'Chỉ xem',ketoan:'Kế toán',ketoantt:'Kế toán trưởng'};
function myRole(){if(R.isOwner)return'admin';const s=R.staff.get(R.uid);return s&&s.active!==false?s.role:null}
function staffName(id){if(!id)return'—';if(id==='co')return'Sale công ty';const s=R.staff.get(id);return (s&&s.name)||R.names[id]||(id===R.uid?'Bạn':'Nhân viên')}
function locked(date){const L=ST().lockDate;return !!(L&&date&&date<=L)}

/* ================= SẢN PHẨM / GIÁ / KHÁCH ================= */
function findProd(code){code=String(code||'').trim();if(!code)return null;for(const p of R.products.values())if(p.code===code)return p;const u=code.toUpperCase();for(const p of R.products.values())if(p.code.toUpperCase()===u)return p;return null}
/* v135: KHÁCH LẺ chung – 1 mã, ghi chú tên/SĐT/địa chỉ trên từng đơn */
const KL_CODE='TTL20260998';const isKL=c=>String((c&&c.code)||c||'')===KL_CODE;const klOld=c=>!isKL(c)&&/^khach le\b/.test(noAcc(c&&c.name));
const klCust=()=>findCust(KL_CODE)||{code:KL_CODE,name:'Khách lẻ',address:'',phone:''};
const klPhone=s=>{const m=String(s||'').match(/(?<![\d])(?:\+?84|0)[\s.-]?[235789](?:[\s.-]?\d){8}(?!\d)/);return m?m[0].replace(/[^\d]/g,'').replace(/^84/,'0'):''};
const klPhTxt=p=>p?'✓ Nhận SĐT: '+esc(p)+' – tìm lại đơn bằng tên hoặc SĐT':'';
function klBox(d){const ph=klPhone(d.klNote);const sh=R.mode==='ship'&&!d.id;const my=sh?(myRoutes()[0]||''):'';const rs=RT().filter(r=>(r.codes||[]).length);
  return `<div class="card stack" style="gap:8px;border:1.5px solid var(--accent)"><div style="font-weight:700;color:var(--accent)">👤 Khách lẻ</div>
  <label class="f">Ghi chú khách <b style="color:var(--bad)">*</b><input id="oKl" value="${esc(d.klNote||'')}" placeholder="VD: Chị Lan 0912345678 ngõ 45 Nguyễn Chánh" autocomplete="off"></label>
  <div class="tiny" id="oKlPh" style="color:var(--good)">${klPhTxt(ph)}</div><div class="tiny muted">Ghi 1 dòng: tên / SĐT / địa chỉ – có gì ghi nấy, không để trống. Không tạo mã khách mới.</div>
  ${sh?`<div class="tiny" style="background:var(--sunk);padding:8px 10px;border-radius:10px">🚚 Tuyến: <b>${esc(my?rtLabel(my):'tuyến của bạn')}</b><br><span class="muted">Tự gán theo tuyến của ship – không cần chọn</span></div>`
  :`<label class="f">Tuyến giao <b style="color:var(--bad)">*</b><select id="oKlRt"><option value="">— Chọn tuyến —</option>${rs.map(r=>`<option value="${esc(r.id)}" ${d.klRt===r.id?'selected':''}>${esc(r.name)}${r.ship?' – '+esc(staffName(r.ship)):''}</option>`).join('')}</select></label>`}
  ${sh&&!d.paid&&d.delivered!==false&&!ph?'<div class="alert w" style="font-size:13px">⚠️ Đơn chưa thu tiền: cần có <b>SĐT khách</b> trong dòng ghi chú để còn đòi nợ.</div>':''}</div>`}
function findCust(code){if(!code)return null;return R.custByCode.get(code)||null}
function custPL(c){return c&&Array.isArray(c.pl)?c.pl:[]}
function rebuildCustomers(){const m=new Map(),bc=new Map();const packs=[...R.custPacks.entries()].sort((a,b)=>a[0].localeCompare(b[0]));for(const [,arr] of packs)for(const c of arr||[])if(c&&c.code){m.set(idFor(c.code),c)}for(const [id,c] of R.custInd)m.set(id,c);for(const c of m.values())bc.set(c.code,c);R.customers=m;R.custByCode=bc}
/* ẩn mã hàng hỗ trợ / khuyến mại / đổi trả (tên có chữ dt, đt, đổi trả, km, khuyến mại, ht, hỗ trợ) */
const PROD_HIDE=/ (dt|doi tra|km|khuyen mai|ht|ho tro) /;
const pAlias=p=>((R.palias||{})[p.code])||[];/* tên gọi khác (config/prodAlias) */
const pHay=p=>noAcc(p.code+' '+p.name+' '+(p.group||'')+' '+pAlias(p).join(' '));
const wAll=(hay,nq)=>!nq||nq.split(/\s+/).filter(Boolean).every(w=>hay.includes(w));
/* ================= TUYẾN GIAO (config/routes) ================= */
const isoAdd=(iso,n)=>{const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const WD=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];const wdName=iso=>iso?WD[new Date(iso+'T00:00:00').getDay()]:'';
const rN=x=>noAcc(x).toUpperCase().replace(/[^A-Z0-9.]/g,'');
/* v61: mã vùng đầu địa chỉ – bỏ đuôi "-Cafe", "Cafe lẻ", ".SI"; nhận cả khi thiếu "(" hoặc gõ thừa số 9 ("903.BĐ") */
const addrCode=a=>{const s=String(a||'');if(!/^\s*\(|^[^)]{0,30}\)/.test(s))return '';const m=s.match(/^\s*\(?\s*9?(\d{1,2}\s*\.\s*[A-Za-z\u00C0-\u1EF9]+(?:\s[A-Za-z\u00C0-\u1EF9](?![A-Za-z\u00C0-\u1EF9]))*(?:\s*\d(?![\d.]))?)/);if(m)return rN(m[1]);const m0=s.match(/^\s*\(([^)]*)\)/);return m0?rN(m0[1].split(/\s*-\s/)[0]):''};
const shipByName=n=>{const k=noAcc(n||'');if(!k)return '';for(const [i,st] of R.staff.entries())if(st.role==='ship'&&st.active!==false&&noAcc(st.name||'')===k)return i;return ''};
const RT=()=>(((R.routes||{}).list)||[]).map(r=>r.ship||!r.shipHint?r:Object.assign({},r,{ship:shipByName(r.shipHint)}));const routeById=id=>RT().find(r=>r.id===id);
function routeOf(o){const a=(o&&o.address)||'';const m2=String(a).match(/^\s*\(\s*20[^)]*\)\s*\(([^)]*)\)/);if(m2){const c2=rN(m2[1]);const r2=RT().find(r=>(r.codes||[]).some(x=>rN(x)===c2));if(r2)return r2.id}const c=addrCode(a);if(c){const r=RT().find(r=>(r.codes||[]).some(x=>rN(x)===c));if(r)return r.id}
  return tinhMap()[tKey(a)]||''}
const tKey=a=>noAcc(a).replace(/\s+/g,' ').replace(/^\(\s*20[^)]*\)\s*/,'').slice(0,24);
function tinhMap(){const g=(R.routes||{}).tinhG;if(!g)return {};if(R._tm&&R._tmSrc===g)return R._tm;const m={};for(const k in g)for(const x of String(g[k]).split('|'))if(x)m[x]=k;R._tmSrc=g;return R._tm=m}
const rtLabel=id=>id==='none'||!id?'Chưa có tuyến':((routeById(id)||{}).name||id);
const myRoutes=()=>RT().filter(r=>r.ship===R.uid||(r.co||[]).includes(R.uid)).map(r=>r.id);/* v102: ship phụ (co) dùng chung tuyến */
function shipRtSel(){if(R.ui.rtSel)return R.ui.rtSel;if(!R.routes)return {mode:'all',ids:[]};const m=myRoutes();return R.ui.rtSel=m.length?{mode:'mine',ids:m}:{mode:'all',ids:[]}}
const inRt=o=>{const s=shipRtSel();return s.mode==='all'||s.ids.includes(routeOf(o)||'none')};
/* v81: đơn QUÁ HẠN (ngày giao đã qua, chưa ship nhận, chưa giao) vẫn hiện ở Đơn chờ người giao khi xem hôm nay/ngày sau, kèm nhãn Quá hạn */
const isLate=o=>!!o&&o.status==='new'&&!o.shipId&&!!(o.dlvDate||o.date)&&(o.dlvDate||o.date)<today();
function lateChip(o){return isLate(o)?'<span class="chip r">⚠ Quá hạn · giao '+dm(o.dlvDate||o.date)+'</span>':''}
const inDay=o=>!R.ui.shipDay||(o.dlvDate||o.date)===R.ui.shipDay||(isLate(o)&&R.ui.shipDay>=today());
const shipTodoCount=()=>R.orders.filter(o=>(o.status==='new'&&!o.shipId&&!offRoute(o)&&inRt(o)&&inDay(o))||(o.shipId===R.uid&&(o.status==='shipping'||o.status==='new'))).length;
function sortedProducts(){return [...R.products.values()].sort((a,b)=>(toNum(b.soldQty)-toNum(a.soldQty))||a.code.localeCompare(b.code,'vi'))}/* bán chạy nhất (SL bán 3 tháng gần nhất từ MISA, trừ trả lại) lên đầu */
function lastPrice(cust,code){let best=null;for(const o of R.orders){if(o.cust!==cust||o.status==='cancel')continue;for(const l of o.lines||[])if(l.code===code&&toNum(l.price)>0&&(!best||o.date>best.d))best={d:o.date,p:l.g?toNum(l.price):grossP(code,l.price)}}return best?best.p:null}
function defaultPrice(cust,code){const pr=R.prices.get(cust);if(pr&&pr.items&&pr.items[code]!=null)return {p:toNum(pr.items[code]),src:'Bảng giá khách'}/* v118: bảng giá MISA là giá SAU THUẾ – giữ nguyên, không cộng VAT */;
  {const cc=findCust(cust);const gs=[...new Set([...((cc&&cc.groups)||[]),...custPL(cc)])];for(const g of gs){const gp=R.prices.get('G:'+g);if(gp&&gp.items&&gp.items[code]!=null)return {p:toNum(gp.items[code]),src:'Giá nhóm '+g.replace(/^PL\s*/i,'')}}}
  const lp=lastPrice(cust,code);if(lp!=null)return {p:lp,src:'Giá bán lần trước'};const p=findProd(code);return {p:p?grossP(code,p.price):0,src:'Giá chung'}}

/* ================= ĐƠN HÀNG: TÍNH TOÁN ================= */
const unitNet=l=>{const p=toNum(l.price),d=Math.min(100,Math.max(0,toNum(l.disc)));return d?Math.round(p*(1-d/100)):p};
const lineAmt=l=>Math.round(Math.max(0,toNum(l.qty)-toNum(l.ret))*unitNet(l));
const lineDisc=l=>Math.round(Math.max(0,toNum(l.qty)-toNum(l.ret))*toNum(l.price))-lineAmt(l);
const giftQ=l=>toNum(l.promo)+toNum(l.gift);
const discBlock=(o,total)=>{const dc=(o.lines||[]).reduce((s,l)=>s+lineDisc(l),0);return dc?`<div style="margin-top:8px;border-top:1px solid var(--line,#e3e8ef);padding-top:8px;font-size:14px;line-height:1.8"><div style="display:flex;justify-content:space-between"><span class="muted">Khuyến mại đã trừ</span><span>${vnd(dc)}</span></div><div style="display:flex;justify-content:space-between"><b>Tổng thanh toán</b><b>${vnd(total)}</b></div></div>`:''};
/* v24: giá trên app là giá SAU THUẾ (như khách lẻ). Giá MISA số lẻ = chưa thuế → cộng thuế; giá tròn (bội 500) coi như đã gồm thuế. */
function vatHH(code){const pr=findProd(code);const nm=pr?pr.name:'';if(R.vat){const v=vatOf(nm,false);return typeof v==='number'?v:0}
  const n=noAcc(nm);return /^(san|nem|bo |xoai|mang cau|chanh leo|nuoc dua|dua dong lanh)/.test(n)?0.08:/^(chuoi|sau|khoai|doc mung|mia|dua tuoi|dau tay)/.test(n)?0.05:0}
function grossP(code,p){p=toNum(p);if(!p||p%500===0)return p;const r=vatHH(code);if(!r)return p;const c=p*(1+r),n=Math.round(c/100)*100;return Math.abs(c-n)<=3?n:Math.round(c)}
const orderTotal=o=>(o.lines||[]).reduce((s,l)=>s+lineAmt(l),0);
const sumL=(o,k)=>r3((o.lines||[]).reduce((s,l)=>s+toNum(l[k]),0));
const ST_NAME={new:'Chờ giao',shipping:'Đang giao',done:'Đã giao',cancel:'Đã hủy'};
const ST_CHIP={new:'w',shipping:'b',done:'g',cancel:'r'};
function stChip(o){return `<span class="chip ${ST_CHIP[o.status]||''}">${ST_NAME[o.status]||o.status}</span>`}
/* v79: khách mã đầu TTL = thu tiền luôn khi giao */
const isTTL=o=>/^TTL/i.test(String(o&&o.cust||'').trim());
function payChip(o){return o.status==='cancel'?'':o.paid?`<span class="chip g">Đã thanh toán${o.payMethod==='cash'?' · TM':o.payMethod==='transfer'?' · CK':''}</span>`:isTTL(o)?`<span class="chip" style="background:#d64545;color:#fff;font-weight:800">💵 Thu tiền luôn</span>`:`<span class="chip o">Chưa thanh toán</span>`}
function nextNo(prefix,date,list){const p=prefix+date.slice(2,4)+date.slice(5,7)+'-';let max=0;for(const v of list)if(v.no&&v.no.startsWith(p)){const k=parseInt(v.no.slice(p.length),10);if(k>max)max=k}return p+String(max+1).padStart(3,'0')}
/* v103: nhãn đồng bộ – đơn chưa lên máy chủ */
const syncChip=o=>{const P=window.vibaPending;const s=P&&o&&P.has('orders/'+o.id);return s==='queued'?'<span class="chip" style="background:#d64545;color:#fff;font-weight:700">⏳ Chưa đồng bộ</span>':s==='sending'?'<span class="chip" style="background:#fff3cd;color:#8a6d00">⏳ Đang gửi…</span>':''};
const bumpNo=no=>{const i=no.lastIndexOf('-');return no.slice(0,i+1)+String(parseInt(no.slice(i+1),10)+1).padStart(3,'0')};
function periodRange(){const P=R.per,d=new Date(),y=d.getFullYear(),m=d.getMonth();
  if(P.p==='today'||P.p==='ca')return[today(),today()];
  if(P.p==='day'){const x=P.day||today();return[x,x]}
  if(P.p==='week'){const wd=(d.getDay()+6)%7;const s=new Date(y,m,d.getDate()-wd);return[isoOf(s),isoOf(new Date(s.getFullYear(),s.getMonth(),s.getDate()+6))]}
  if(P.p==='last')return[isoOf(new Date(y,m-1,1)),isoOf(new Date(y,m,0))];
  if(P.p==='custom'&&P.from&&P.to)return[P.from,P.to];
  if(P.p==='month'&&P.mon){const yy=+P.mon.slice(0,4),mm=+P.mon.slice(5,7)-1;return[isoOf(new Date(yy,mm,1)),isoOf(new Date(yy,mm+1,0))]}
  return[isoOf(new Date(y,m,1)),isoOf(new Date(y,m+1,0))]}
const windowStart=()=>{const d=new Date();return isoOf(new Date(d.getFullYear(),d.getMonth()-2,1))};
/* đơn trong khoảng ngày: dữ liệu sống chỉ giữ 3 tháng gần nhất, kỳ cũ hơn tải riêng */
function ordersIn(from,to){if(from>=windowStart())return R.orders.filter(o=>o.date>=from&&o.date<=to);
  const key=from+'|'+to;if(R.extra.key===key)return R.extra.list;R.extra={key,list:null};
  R.db.collection('orders').where('date','>=',from).where('date','<=',to).get().then(s=>{if(R.extra.key!==key)return;R.extra.list=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));render()}).catch(()=>{toast('Không tải được dữ liệu kỳ cũ');});
  return null}
function periodBar(ca){const P=R.per;if(!ca&&P.p==='ca')P.p='today';const [f,t]=periodRange();
  return `<div class="stack" style="gap:8px"><div class="seg" id="perSeg">${[ca?['ca','Ca hôm nay']:['today','Hôm nay'],['day','Ngày'],['week','Tuần này'],['month','Tháng'],['custom','Tùy chọn']].map(([k,l])=>`<button data-per="${k}" class="${P.p===k?'on':''}">${l}</button>`).join('')}</div>
  ${P.p==='ca'?(()=>{const D=shCur(),cur=D===shNow();return `<div style="display:flex;gap:8px;align-items:center"><button class="btn sm" data-cnav="-1" aria-label="Ca trước">‹</button><div style="flex:1;text-align:center;font-weight:700">Ca ${shLbl(D)}${cur?' (hiện tại)':''}</div><button class="btn sm" data-cnav="1" aria-label="Ca sau" ${cur?'disabled':''}>›</button></div>`})():P.p==='day'?`<div style="display:flex;gap:8px;align-items:center"><button class="btn sm" data-pnav="-1" aria-label="Ngày trước">‹</button><input type="date" id="perDay" value="${f}" style="flex:1"><button class="btn sm" data-pnav="1" aria-label="Ngày sau">›</button></div><div class="tiny muted" style="padding-left:4px">${wdName(f)}, ${dmy(f)}</div>`:P.p==='month'?`<div style="display:flex;gap:8px;align-items:center"><button class="btn sm" data-pnav="-1" aria-label="Tháng trước">‹</button><div style="flex:1;text-align:center;font-weight:700">Tháng ${f.slice(5,7)}/${f.slice(0,4)}</div><button class="btn sm" data-pnav="1" aria-label="Tháng sau">›</button></div><div class="tiny muted" style="padding-left:4px">${dmy(f)} – ${dmy(t)}</div>`:P.p==='custom'?`<div class="hrow"><input type="date" id="perFrom" value="${f}" style="flex:1"><span class="muted">→</span><input type="date" id="perTo" value="${t}" style="flex:1"></div>`:`<div class="tiny muted" style="padding-left:4px">${dmy(f)} – ${dmy(t)}</div>`}</div>`}
function bindPeriod(){$$('[data-cnav]').forEach(b=>b.onclick=()=>{const s=+b.dataset.cnav;let D=shCur();for(let i=0;i<9;i++){D=isoAdd(D,s);if(!shOff(D))break}R.per.caD=D>=shNow()?'':D;render()});$$('[data-per]').forEach(b=>b.onclick=()=>{R.per.p=b.dataset.per;if(R.per.p==='day'&&!R.per.day)R.per.day=today();if(R.per.p==='month')R.per.mon='';if(R.per.p==='custom'&&!R.per.from){const [f,t]=[isoOf(new Date(new Date().getFullYear(),new Date().getMonth(),1)),today()];R.per.from=f;R.per.to=t}render()});
  {const pd=$('#perDay');if(pd)pd.onchange=()=>{if(pd.value){R.per.day=pd.value;render()}}}$$('[data-pnav]').forEach(b=>b.onclick=()=>{const s=+b.dataset.pnav;if(R.per.p==='day'){R.per.day=isoAdd(R.per.day||today(),s)}else{const [f0]=periodRange();R.per.mon=isoOf(new Date(+f0.slice(0,4),+f0.slice(5,7)-1+s,1)).slice(0,7)}render()});
  const f=$('#perFrom'),t=$('#perTo');if(f)f.onchange=()=>{R.per.from=f.value;render()};if(t)t.onchange=()=>{R.per.to=t.value;render()}}

/* thống kê một tập đơn */
function stats(list){const s={orders:0,qty:0,promo:0,swap:0,ret:0,revenue:0,paid:0,unpaid:0,done:0,doneQty:0,collected:0,outside:0,normal:0,cancel:0,edited:0};
  for(const o of list){if(o.status==='cancel'){s.cancel++;continue}s.orders++;const q=sumL(o,'qty');s.qty+=q;s.promo+=sumL(o,'promo')+sumL(o,'gift');s.swap+=sumL(o,'swap');s.ret+=sumL(o,'ret');
    const t=orderTotal(o);s.revenue+=t;const pa=o.paid?Math.min(t,toNum(o.paidAmount)||t):0;s.paid+=pa;s.unpaid+=Math.max(0,t-pa);
    if((o.lines||[]).some(l=>l.listPrice!=null&&toNum(l.price)!==toNum(l.listPrice)))s.edited++;
    if(o.status==='done'){s.done++;s.doneQty+=q+sumL(o,'promo')+sumL(o,'gift');if(o.paid&&o.paidBy==='ship')s.collected+=pa;if(o.outside)s.outside++;else s.normal++}}
  for(const k of['qty','promo','swap','ret','doneQty'])s[k]=r3(s[k]);return s}
const retRate=s=>pct(s.ret+s.swap,s.qty);

/* ================= ẢNH ================= */
/* v106: chọn nhiều ảnh trong thư viện, nén lần lượt */
function pickPhotos(max){return new Promise(res=>{const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.multiple=true;inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=async()=>{const fs=[...inp.files].slice(0,max||10);inp.remove();if(inp.files.length>(max||10))toast('Chỉ lấy '+(max||10)+' ảnh đầu');const out=[];for(const f of fs){try{out.push(await compress(f))}catch(e){toast('Bỏ qua 1 ảnh không đọc được')}}res(out)};inp.click()})}
function pickPhoto(){return new Promise(res=>{const inp=$('#fileCam');inp.value='';inp.onchange=async()=>{const f=inp.files[0];if(!f)return res(null);try{res(await compress(f))}catch(e){toast('Không đọc được ảnh này');res(null)}};inp.click()})}
async function compress(file){const url=URL.createObjectURL(file);try{const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});
  let max=1280,out='';for(let t=0;t<4;t++){const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));const w=Math.round(img.naturalWidth*k),h=Math.round(img.naturalHeight*k);
    const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);let q=.72;out=c.toDataURL('image/jpeg',q);while(out.length>170000&&q>.35){q-=.1;out=c.toDataURL('image/jpeg',q)}if(out.length<=170000)break;max=Math.round(max*.7)}
  return out}finally{URL.revokeObjectURL(url)}}
async function savePhotos(list,orderId,kind){/* tải ảnh song song */return Promise.all(list.map(async p=>{if(p.id)return p.id;const id=orderId+'-'+kind+'-'+uidShort();await R.db.doc('photos/'+id).set({data:p.data,orderId,kind,by:R.uid,at:Date.now()});R.photoCache.set(id,p.data);return id}))}
async function loadPhoto(id){if(R.photoCache.has(id))return R.photoCache.get(id);try{const s=await R.db.doc('photos/'+id).get();const d=s.exists?s.data().data:'';R.photoCache.set(id,d);return d}catch(e){return ''}}
function photoStrip(list,editable,key){return `<div class="photos">${list.map((p,i)=>`<div class="ph" data-ph="${esc(key)}:${i}" ${p.data?`style="background-image:url('${p.data}')"`:`data-pid="${esc(p.id)}"`} role="button" aria-label="Xem ảnh">${editable?`<button class="x" data-phx="${esc(key)}:${i}" aria-label="Xóa ảnh">×</button>`:''}</div>`).join('')}
  ${editable?`<button class="phadd" data-phadd="${esc(key)}">${ICON.cam}<span>Chụp ảnh</span></button><button class="phadd" data-phmulti="${esc(key)}" style="color:var(--accent,#1b6aa5)"><span style="font-size:20px;line-height:1">🖼️</span><span>Chọn nhiều ảnh</span></button>`:''}</div>`}
function hydratePhotos(root){$$('[data-pid]',root).forEach(async el=>{const d=await loadPhoto(el.dataset.pid);if(d){el.style.backgroundImage=`url('${d}')`;el.dataset.src='1'}})}
function bindPhotos(root,getList,onChange){$$('[data-phadd]',root).forEach(b=>b.onclick=async e=>{e.stopPropagation();const d=await pickPhoto();if(d){getList(b.dataset.phadd).push({data:d});onChange()}});
  /* v106: chọn nhiều ảnh từ thư viện (tối đa 10 ảnh/mục) */$$('[data-phmulti]',root).forEach(b=>b.onclick=async e=>{e.stopPropagation();const L=getList(b.dataset.phmulti);const room=Math.max(0,10-L.length);if(!room){toast('Mỗi mục tối đa 10 ảnh');return}const arr=await pickPhotos(room);if(arr.length){arr.forEach(d=>L.push({data:d}));onChange();toast('Đã thêm '+arr.length+' ảnh')}});
  $$('[data-phx]',root).forEach(b=>b.onclick=e=>{e.stopPropagation();const [k,i]=b.dataset.phx.split(':');getList(k).splice(+i,1);onChange()});
  $$('[data-ph]',root).forEach(el=>el.onclick=async()=>{const [k,i]=el.dataset.ph.split(':');const p=getList(k)[+i];const d=p.data||await loadPhoto(p.id);if(d)showImg(d)});hydratePhotos(root)}
function showImg(d){const v=$('#viewer');v.innerHTML=`<img src="${d}" alt="Ảnh chứng từ">`;v.hidden=false;v.onclick=()=>{v.hidden=true;v.innerHTML=''}}

/* ================= SHEET ================= */
let sheetClose=null;
function openSheet(title,html,bind,opts){const s=$('#sheet');opts=opts||{};
  s.innerHTML=`<div class="pane" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="bar"><button class="btn ghost" data-close>${opts.cancel||'Đóng'}</button><h3>${esc(title)}</h3>${opts.action?`<button class="btn ghost" data-act style="font-weight:700">${esc(opts.action)}</button>`:'<span style="width:64px"></span>'}</div><div class="body">${html}</div></div>`;
  s.hidden=false;document.body.style.overflow='hidden';sheetClose=opts.onClose||null;
  s.onclick=e=>{if(e.target===s&&!s.querySelector('input:not([type=checkbox]),textarea,select,[contenteditable]'))closeSheet()};s.querySelector('[data-close]').onclick=closeSheet;
  const a=s.querySelector('[data-act]');if(a&&opts.onAction)a.onclick=opts.onAction;bind&&bind(s.querySelector('.body'),s)}
function closeSheet(){const s=$('#sheet');s.hidden=true;s.innerHTML='';document.body.style.overflow='';const f=sheetClose;sheetClose=null;f&&f()}
function confirmSheet(title,text,ok,danger){return new Promise(res=>{openSheet(title,`<p style="margin:0">${text}</p><button class="btn block ${danger?'danger':'pri'}" data-ok>${esc(ok)}</button><button class="btn block" data-no>Thôi</button>`,b=>{
  b.querySelector('[data-ok]').onclick=()=>{sheetClose=null;closeSheet();res(true)};b.querySelector('[data-no]').onclick=()=>{sheetClose=null;closeSheet();res(false)}},{onClose:()=>res(false)})})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#viewer').hidden){$('#viewer').hidden=true;return}if(!$('#sheet').hidden)closeSheet()}});

/* chọn khách hàng */
/* Danh sách tìm kiếm = các ĐỊA ĐIỂM GIAO HÀNG (mỗi địa điểm 1 dòng, kèm tên khách bên dưới); tính sẵn 1 lần */
let _locIdx=null,_locSrc=null;
function locIndex(){if(_locSrc===R.customers&&_locIdx)return _locIdx;const out=[];
  for(const c of R.customers.values()){if(c.stopped)continue;const ls=[c.address,...String(c.alt||'').split('|')].map(x=>String(x||'').trim()).filter((x,i,a)=>x&&a.indexOf(x)===i);
    if(!ls.length)ls.push('');for(const l of ls)out.push({c,loc:l,n:vitN(noAcc(l||c.name))})}
  out.sort((x,y)=>(x.loc||x.c.name).localeCompare(y.loc||y.c.name,'vi'));_locSrc=R.customers;_locIdx=out;return out}
/* v44: app giao hàng – chọn khách đơn phát sinh mặc định chỉ hiện khách thuộc tuyến đang chọn ở mục Cần giao */
function rtOfLoc(loc){if(R._rlcSrc!==R.routes){R._rlc=new Map();R._rlcSrc=R.routes}let v=R._rlc.get(loc);if(v===undefined){v=routeOf({address:loc})||'none';R._rlc.set(loc,v)}return v}
function shipLocFilter(){const s=shipRtSel();if(s.mode==='all')return null;return loc=>s.ids.includes(rtOfLoc(loc||''))}
function pickCustomer(onPick){let q='';let shown=[];let allRt=false;const draw=b=>{const nq=vitN(noAcc(q));
  const rf=R.mode==='ship'&&!allRt?shipLocFilter():null;
  {const base=locIndex().filter(x=>!rf||rf(x.loc));/* v144: xếp kết quả – khớp nguyên chuỗi gõ / nguyên cụm lên đầu, rồi khớp nguyên từ, rồi khớp nguyên số; gõ dính "3hao" → tìm thêm "3 hao" */const q2=nq.replace(/(\d)([a-z])/g,'$1 $2').replace(/([a-z])(\d)/g,'$1 $2');const qj=nq.replace(/[^a-z0-9]+/g,'');let M=base.filter(x=>!isKL(x.c)&&(wMatch2(x.n,nq)||q2!==nq&&wMatch2(x.n,q2)||qj.length>=5&&x.n.replace(/[^a-z0-9]+/g,'').includes(qj)));if(nq){/* v145: tên điểm giao BẮT ĐẦU bằng chữ gõ lên đầu tiên; gõ dính "wellmart" khớp "well mart" */const sp=t=>' '+t.replace(/[^a-z0-9]+/g,' ').trim()+' ',qr=sp(q2),qs=vmQ(q2).split(/\s+/).filter(Boolean),raw=nq.length>=3?nq:null,rk=x=>{const t=sp(x.n),t0=sp(x.n.replace(/^\s*\([^)]*\)\s*/,''));return t0.startsWith(qr)||qj.length>=5&&t0.replace(/ /g,'').startsWith(qj)?5:raw&&x.n.includes(raw)&&/\d/.test(raw)?4:t.includes(qr)?3:qs.every(w=>t.includes(' '+w+' '))?2:qs.filter(w=>/^\d+$/.test(w)).every(w=>t.includes(' '+w+' '))?1:0};M=M.map((x,i)=>[x,rk(x),i]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).map(a=>a[0])}shown=M.slice(0,80);if(nq&&shown.length<5){const seen=new Set(shown);const near=base.filter(x=>!isKL(x.c)).map(x=>[x,seen.has(x)?0:wScore(x.n,nq)]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]).slice(0,30).map(a=>a[0]);shown=shown.concat(near)}}
  const rb=b.querySelector('#pcRt');if(rb){const s=shipRtSel();const nm=s.mode==='all'?'Tất cả tuyến':s.ids.map(rtLabel).join(' + ');rb.innerHTML=s.mode==='all'?`<div class="tiny muted">🛣️ Đang hiện khách tất cả tuyến (theo mục Cần giao)</div>`:`<div class="row" style="gap:8px;align-items:center"><div class="grow tiny" style="color:var(--accent)">🛣️ ${allRt?'Đang hiện khách tất cả tuyến':'Khách tuyến: <b>'+esc(nm)+'</b>'}<br><span class="muted">Chọn thêm tuyến ở mục Cần giao</span></div><button class="btn" id="pcAll" style="padding:6px 10px;font-size:13px">${allRt?'Chỉ khách tuyến':'Xem tất cả'}</button></div>`;const ab=rb.querySelector('#pcAll');if(ab)ab.onclick=()=>{allRt=!allRt;draw(b)}}
    const klOn=/khach ?le|^kl$/.test(nq);b.querySelector('#pcList').innerHTML=(klOn?`<div class="row tap" data-kl="1" style="background:var(--accent-soft);border-left:3px solid var(--accent)"><div class="grow"><div class="t" style="color:var(--accent)">👤 KHÁCH LẺ</div><div class="s">1 mã chung · ghi tên / SĐT / địa chỉ khách ở bước sau</div></div><span class="chev">›</span></div>`:'')+(shown.length?shown.map((x,i)=>`<div class="row tap" data-i="${i}"${klOld(x.c)?' style="opacity:.55"':''}><div class="grow"><div class="t ell">📍 ${esc(x.loc||'(chưa có địa điểm giao)')}${klOld(x.c)?' <span class="chip" style="font-size:11px">mã cũ</span>':''}</div><div class="s ell">${esc(x.c.name)}${x.c.phone?' · '+esc(x.c.phone):''}</div>${custPL(x.c).length?`<div class="tiny" style="color:var(--accent)">${esc(custPL(x.c).join(', '))}</div>`:''}</div><span class="chev">›</span></div>`).join(''):`<div class="empty">${R.customers.size?(rf?'Không có khách phù hợp trong tuyến đang chọn – bấm "Xem tất cả" để tìm ở tuyến khác.':'Không tìm thấy địa điểm giao phù hợp.'):'Chưa có khách hàng nào.'}</div>`);$$('[data-kl]',b).forEach(r=>r.onclick=()=>{closeSheet();onPick(klCust(),'')});
    $$('[data-i]',b).forEach(r=>r.onclick=()=>{const x=shown[+r.dataset.i];closeSheet();onPick(x.c,x.loc||'')})};
  openSheet('Chọn địa điểm giao',`<input id="pcQ" placeholder="Tìm địa điểm giao hàng (vd: vm ha dong)" autocomplete="off"><button class="btn" id="pcNew">${ICON.plus.replace('<svg','<svg width="18" height="18"')} Thêm khách mới</button>${R.mode==='ship'?'<div id="pcRt"></div>':''}<div class="group pick" id="pcList"></div>`,b=>{
    draw(b);const i=b.querySelector('#pcQ');let dT;i.oninput=()=>{clearTimeout(dT);dT=setTimeout(()=>{q=i.value;draw(b)},150)};setTimeout(()=>i.focus(),50);
    b.querySelector('#pcNew').onclick=()=>{closeSheet();editCustomer(null,c=>onPick(c),q)}})}
/* chọn sản phẩm */
function pickProduct(cust,onPick){let q='';const bal=stockMap();const draw=b=>{const nq=noAcc(q);const list=sortedProducts().filter(p=>p.active!==false&&wAll(pHay(p),nq)).slice(0,80);
    b.querySelector('#ppList').innerHTML=list.length?list.map(p=>{const dp=cust?defaultPrice(cust,p.code):{p:grossP(p.code,p.price)};const t=bal.get(p.code)||0;return `<div class="row tap" data-p="${esc(p.code)}"><div class="grow"><div class="t ell">${esc(p.name)}</div><div class="s">${esc(p.code)} · ${esc(p.unit)} · tồn ${fmt(t)}</div>${pAlias(p).length?`<div class="tiny" style="color:var(--accent)">${esc(pAlias(p).join(' · '))}</div>`:''}</div><div class="money">${dp.p?vnd(dp.p):''}</div></div>`}).join(''):`<div class="empty">${R.products.size?'Không tìm thấy sản phẩm.':'Chưa có sản phẩm. Quản lý cần thêm danh mục.'}</div>`;
    $$('[data-p]',b).forEach(r=>r.onclick=()=>{closeSheet();onPick(findProd(r.dataset.p))})};
  openSheet('Chọn sản phẩm',`<input id="ppQ" placeholder="Tìm tên hoặc mã sản phẩm" autocomplete="off"><div class="group pick" id="ppList"></div>`,b=>{draw(b);const i=b.querySelector('#ppQ');i.oninput=()=>{q=i.value;draw(b)};setTimeout(()=>i.focus(),50)})}

/* thêm / sửa khách */
/* ================= KHÁCH HÀNG MỚI – tạo mã theo quy tắc (file "TẠO MÃ KHÁCH MỚI") =================
   Đầu mã: Công nợ → KH ; Thanh toán luôn + khách tỉnh → NLT ; Thanh toán luôn Hà Nội → TTL
   Có hóa đơn: đầu mã + MST ; Không hóa đơn: đầu mã + năm + tháng + STT (2 số), Tên khách = địa điểm giao */
const KH_PL=['PL Nhóm CVS','PL Nhóm Horeca','PL Nhóm khách coffee','PL Nhóm khách lẻ','PL Nhóm khách sỉ','PL Nhóm khách tỉnh','PL Nhóm kho','PL Nhóm NPP','PL Nhóm siêu thị','PL Nhóm suất ăn','PL Nhóm xuất khẩu'];
const KH_RT=[['01.HK','Hoàn Kiếm'],['02.ĐĐ','Đống Đa'],['03.BĐ','Ba Đình'],['04.HBT','Hai Bà Trưng'],['05.HM','Hoàng Mai'],['06.TX','Thanh Xuân'],['07.LB','Long Biên'],['08.NTL','Nam Từ Liêm'],['09.BTL','Bắc Từ Liêm'],['10.TH','Tây Hồ'],['11.CG 2','Cầu Giấy 2'],['12.HĐ','Hà Đông'],['13.HĐ','Hoài Đức'],['14.TT','Thanh Trì'],['16.GL','Gia Lâm'],['19.Time','Times City'],['20.TỈNH','Khách tỉnh']];
const CG_GENERIC=new Set(['chi','cho','the','tam','khach','nhom','gia','cong','viba','mini','home','fresh','green','smart','food','mart','coffee','ho','hop','ky','nong']);
function autoGroup(text){const L=((R.cgroups||{}).list)||[];const t=' '+noAcc(text).replace(/[^a-z0-9+]+/g,' ')+' ';const tw=t.trim().split(/[^a-z0-9]+/).filter(Boolean);let best=null,amb=false;
  if(/ (vm|vinmart|winmart|wm|vm\+) /.test(t)||/ vm\+/.test(t)){const g=L.find(g=>noAcc(g.name)==='vinmart');if(g)return g}
  for(const g of L){const n=noAcc(g.name.replace(/^\d+\.\s*/,''));if(/^pl /.test(n)||/^(nhom|khach|gia|kh0|cong ty|ct )/.test(n))continue;const nc=n.replace(/[^a-z0-9]/g,'');const first=(n.split(/[^a-z0-9]+/).filter(Boolean)[0])||'';
    let sc=0;if(nc.length>=5&&tw.some((w,i)=>{if(w.length<2||(i>0&&tw[i-1].length<2))return false;let c='';for(let j=i;j<tw.length&&c.length<nc.length;j++)c+=tw[j];return c===nc}))sc=100+nc.length;else if(nc.length>=4&&t.includes(' '+n+' '))sc=90+nc.length;else if(first.length>=4&&!CG_GENERIC.has(first)&&t.includes(' '+first+' '))sc=first.length;
    if(!sc)continue;if(!best||sc>best.sc){amb=best&&best.sc===sc&&sc<90;best={g,sc}}else if(sc===best.sc&&sc<90)amb=true}
  return best&&!amb?best.g:null}
function nextCustNo(prefix,ym){const re=new RegExp('^'+prefix+ym+'(\\d{2,})$','i');let mx=0;for(const c of R.customers.values()){const m=String(c.code||'').match(re);if(m)mx=Math.max(mx,+m[1])}return prefix+ym+String(mx+1).padStart(2,'0')}
function newCustomer(after,preName){const S={pl:'',pay:'tt',rt:'',rt2:'',inv:false,mst:'',name:'',bill:'',email:'',loc:preName||'',phone:'',grp:undefined,mstMsg:'',busy:false};
  const prefix=()=>S.pay==='cn'?'KH':(S.rt==='20.TỈNH'?'NLT':'TTL');const ym=()=>{const d=today();return d.slice(0,4)+d.slice(5,7)};
  const locFull=()=>{const l=S.loc.trim();if(!l)return'';if(/^\s*\(\s*\d{2}\./.test(l)||!S.rt)return l;if(S.rt==='20.TỈNH')return '(20.TỈNH)'+(S.rt2?'('+S.rt2+')':'')+' '+l;return '('+S.rt+') '+l};
  /* v67: cùng tên, cùng MST nhưng điểm giao khác → mã MST đã có thì tạo mã mới đầu mã + năm + tháng + STT */
  const mstCode=()=>S.inv&&S.mst.trim()?prefix()+S.mst.trim().replace(/\s+/g,''):'';const mstDup=()=>{const m=mstCode();return m?findCust(m):null};
  const code=()=>S.inv?(S.mst.trim()?(mstDup()?nextCustNo(prefix(),ym()):mstCode()):''):nextCustNo(prefix(),ym());
  const auto=()=>S.grp===undefined?autoGroup((S.inv?S.name+' ':'')+S.loc):S.grp;
  const draw=b=>{const g=auto(),c=code(),ex=c&&findCust(c);
    b.innerHTML=`<div class="stack">
     <div class="sec" style="margin:0">1. Phân loại khách</div>
     <div class="card stack" style="gap:10px">
      <label class="f"><span>Nhóm khách hàng (nhóm giá MISA) <span style="color:var(--bad)">*</span></span><select id="nc_pl"><option value="">— Chọn nhóm —</option>${KH_PL.map(x=>`<option ${S.pl===x?'selected':''}>${x}</option>`).join('')}</select></label>
      <div><div class="tiny muted" style="margin-bottom:6px">Nhóm chuỗi (app tự nhận theo tên khách / địa điểm giao)</div>${g?`<span class="chip b" style="font-size:14px;padding:6px 12px">${esc(g.name)} <span id="nc_grpx" style="margin-left:6px;cursor:pointer">✕</span></span>`:`<span class="tiny muted">${S.grp===null?'Đã bỏ nhóm chuỗi':'Chưa nhận ra chuỗi nào'}</span>${S.grp===null?' <a href="#" id="nc_grpr" class="tiny">Tự nhận lại</a>':''}`}</div>
      <div><div class="tiny muted" style="margin-bottom:6px">Loại thanh toán <span style="color:var(--bad)">*</span></div><div class="seg"><button data-pay="tt" class="${S.pay==='tt'?'on':''}">Thanh toán luôn</button><button data-pay="cn" class="${S.pay==='cn'?'on':''}">Công nợ</button></div></div>
      <label class="f"><span>Tuyến / khu vực giao <span style="color:var(--bad)">*</span></span><select id="nc_rt"><option value="">— Chọn tuyến —</option>${KH_RT.map(([k,n])=>`<option value="${esc(k)}" ${S.rt===k?'selected':''}>${esc(k)} – ${esc(n)}</option>`).join('')}</select></label>
      ${S.rt==='20.TỈNH'?`<label class="f"><span>Tuyến giao trong Hà Nội (ship mang hàng đi) <span style="color:var(--bad)">*</span></span><select id="nc_rt2"><option value="">— Chọn tuyến —</option>${KH_RT.filter(([k])=>k!=='20.TỈNH').map(([k,n])=>`<option value="${esc(k)}" ${S.rt2===k?'selected':''}>${esc(k)} – ${esc(n)}</option>`).join('')}</select></label>`:''}
     </div>
     <div class="sec" style="margin:0">2. Thông tin xuất hóa đơn</div>
     <div class="card stack" style="gap:10px">
      <div class="toggle" style="padding:0"><div><div style="font-weight:600">Khách lấy hóa đơn</div><div class="tiny muted">${S.inv?'Gõ MST rồi bấm Lấy thông tin – app tự điền Tên, Địa chỉ':'Không xuất hóa đơn: Tên khách = Địa điểm giao hàng'}</div></div><input type="checkbox" class="sw" id="nc_inv" ${S.inv?'checked':''}></div>
      ${S.inv?`<label class="f"><span>Mã số thuế <span style="color:var(--bad)">*</span></span><div style="display:flex;gap:8px"><input id="nc_mst" value="${esc(S.mst)}" inputmode="numeric" style="flex:1" placeholder="VD: 0109801255"><button class="btn sm" id="nc_lookup" ${S.busy?'disabled':''}>${S.busy?'Đang lấy…':'Lấy thông tin'}</button></div></label>${S.mstMsg}
      <label class="f"><span>Tên khách hàng (theo hóa đơn) <span style="color:var(--bad)">*</span></span><input id="nc_name" value="${esc(S.name)}"></label>
      <label class="f"><span>Địa chỉ (theo hóa đơn) <span style="color:var(--bad)">*</span></span><textarea id="nc_bill" rows="2">${esc(S.bill)}</textarea></label>
      <label class="f">Email nhận hóa đơn<input id="nc_email" value="${esc(S.email)}" inputmode="email"></label>`:''}
     </div>
     <div class="sec" style="margin:0">3. Giao hàng</div>
     <div class="card stack" style="gap:10px">
      <label class="f"><span>Địa điểm giao hàng <span style="color:var(--bad)">*</span></span><textarea id="nc_loc" rows="2" placeholder="VD: Easy Mart tòa Diamond, Xuân La">${esc(S.loc)}</textarea></label>
      <div class="tiny muted" style="margin-top:-6px">${S.rt?'Lưu thành: <b>'+esc(locFull()||(S.rt==='20.TỈNH'?'(20.TỈNH)'+(S.rt2?'('+S.rt2+')':'(mã tuyến)'):'('+S.rt+')')+' …')+'</b>':'Chọn tuyến để app thêm mã tuyến ở đầu.'}</div>
      <label class="f">Số điện thoại<input id="nc_phone" value="${esc(S.phone)}" inputmode="tel"></label>
     </div>
     <div style="background:var(--blue-soft,#e7f0fa);border:1.5px solid #1b6aa5;border-radius:12px;padding:12px 14px"><div class="tiny muted">Mã khách hàng (app tự tạo)</div><div style="font-size:24px;font-weight:800;color:#1b6aa5;letter-spacing:.5px">${esc(c||'—')}</div>
      <div class="tiny" style="margin-top:4px">${S.pay==='cn'?'Khách công nợ → đầu mã <b>KH</b>':S.rt==='20.TỈNH'?'Khách tỉnh, thanh toán luôn → đầu mã <b>NLT</b>':'Khách Hà Nội, thanh toán luôn → đầu mã <b>TTL</b>'}${S.inv&&!mstDup()?' + MST':' + năm '+ym().slice(0,4)+' + tháng '+ym().slice(4)+' + STT'}</div>
      ${S.inv&&mstDup()?`<div class="alert w" style="margin-top:8px">MST này đã có mã <b>${esc(mstCode())}</b> – ${esc(mstDup().name)}${mstDup().address?' (giao: '+esc(mstDup().address)+')':''}. App tạo <b>mã mới ${esc(c)}</b> cho điểm giao khác (cùng tên, cùng MST, hóa đơn vẫn theo MST). Nếu giao đúng điểm cũ thì đóng lại và chọn khách có sẵn. Nhớ báo kế toán tạo mã ${esc(c)} trên MISA.</div>`:''}
      ${!S.inv&&locFull()?`<div class="tiny muted" style="margin-top:4px">Tên khách hàng: <b style="color:var(--fg)">${esc(locFull())}</b></div>`:''}
      ${ex?`<div class="alert r" style="margin-top:8px">Mã ${esc(c)} đã có: ${esc(ex.name)}. Khách này đã có trong danh mục – đóng lại và chọn khách có sẵn.</div>`:''}</div>
     <div id="nc_msg"></div><button class="btn block pri" id="nc_save">Lưu khách hàng</button></div>`;
    const v=id=>b.querySelector('#'+id);const keep=(id,k)=>{const x=v(id);if(x)x.oninput=()=>{S[k]=x.value;if(k==='loc'||k==='name'){clearTimeout(S._t);S._t=setTimeout(()=>{const p=document.activeElement&&document.activeElement.id,ss=document.activeElement&&document.activeElement.selectionStart;draw(b);const n=p&&v(p);if(n){n.focus();try{n.setSelectionRange(ss,ss)}catch(e){}}},500)}}};
    keep('nc_mst','mst');keep('nc_name','name');keep('nc_bill','bill');keep('nc_email','email');keep('nc_loc','loc');keep('nc_phone','phone');
    v('nc_pl').onchange=e=>{S.pl=e.target.value;draw(b)};v('nc_rt').onchange=e=>{S.rt=e.target.value;if(S.rt==='20.TỈNH'&&!S.pl)S.pl='PL Nhóm khách tỉnh';draw(b)};const r2=v('nc_rt2');if(r2)r2.onchange=e=>{S.rt2=e.target.value;draw(b)};
    $$('[data-pay]',b).forEach(x=>x.onclick=()=>{S.pay=x.dataset.pay;draw(b)});v('nc_inv').onchange=e=>{S.inv=e.target.checked;draw(b)};
    const gx=v('nc_grpx');if(gx)gx.onclick=()=>{S.grp=null;draw(b)};const gr=v('nc_grpr');if(gr)gr.onclick=e=>{e.preventDefault();S.grp=undefined;draw(b)};
    const lk=v('nc_lookup');if(lk)lk.onclick=async()=>{const m=S.mst.trim().replace(/\s+/g,'');if(!/^\d{10}(-\d{3})?$/.test(m)){S.mstMsg='<div class="alert r">MST phải có 10 số (chi nhánh: 10 số-3 số).</div>';return draw(b)}
      S.busy=true;draw(b);try{const r=await fetch('https://api.vietqr.io/v2/business/'+encodeURIComponent(m)).then(r=>r.json());
        if(r&&r.code==='00'&&r.data){S.name=r.data.name||'';S.bill=r.data.address||'';S.mst=m;S.mstMsg=`<div class="alert g" style="margin:0">✓ Đã tự điền từ dữ liệu Tổng cục Thuế · <b>${esc(r.data.status||'')}</b><br><a href="https://masothue.com/Search/?q=${encodeURIComponent(m)}&type=auto" target="_blank" rel="noopener">Xem trên masothue.com ↗</a></div>`;if(!/hoạt động/i.test(r.data.status||''))S.mstMsg=S.mstMsg.replace('alert g','alert w')}
        else S.mstMsg='<div class="alert w">Không tìm thấy MST này – kiểm tra lại hoặc nhập tay Tên, Địa chỉ.</div>'}catch(e){S.mstMsg='<div class="alert w">Chưa lấy được thông tin (mạng?) – nhập tay Tên, Địa chỉ.</div>'}
      S.busy=false;draw(b)};
    v('nc_save').onclick=async()=>{const err=t=>v('nc_msg').innerHTML='<div class="alert r">'+t+'</div>';
      if(!S.pl)return err('Chọn nhóm khách hàng.');if(!S.rt)return err('Chọn tuyến / khu vực giao.');if(S.rt==='20.TỈNH'&&!S.rt2&&!/^\s*\(\s*\d{2}\./.test(S.loc))return err('Khách tỉnh: chọn thêm tuyến giao trong Hà Nội.');if(!S.loc.trim())return err('Nhập địa điểm giao hàng.');
      if(S.inv&&(!/^\d{10}(-\d{3})?$/.test(S.mst.trim())||!S.name.trim()||!S.bill.trim()))return err('Khách lấy hóa đơn cần đủ MST (10 số), Tên và Địa chỉ.');
      const cd=code();if(findCust(cd))return err('Mã '+esc(cd)+' đã có trong danh mục.');const g=auto();
      const d={code:cd,name:S.inv?S.name.trim():locFull(),address:locFull(),billAddr:S.inv?S.bill.trim():'',taxCode:S.inv?S.mst.trim():'',email:S.inv?S.email.trim():'',phone:S.phone.trim(),area:S.rt,
        pl:[S.pl],groups:g?[g.name]:[],payType:S.pay==='cn'?'Công nợ':'Thanh toán luôn',isNew:true,createdAt:Date.now(),createdBy:R.uid,updatedAt:Date.now(),updatedBy:R.uid};
      v('nc_save').disabled=true;try{await R.db.doc('customers/'+idFor(cd)).set(d);R.custInd.set(idFor(cd),d);rebuildCustomers();toast('Đã tạo khách '+cd);closeSheet();after&&after(d);render()}catch(e){v('nc_save').disabled=false;err('Không lưu được ('+esc(e.code||'lỗi')+').')}}};
  openSheet('Khách hàng mới','',draw)}
function editCustomer(c,after,preName){if(!c)return newCustomer(after,preName);const isNew=!c;c=c||{code:'',name:preName||'',address:'',phone:'',area:''};
  openSheet(isNew?'Khách hàng mới':'Sửa khách hàng',`<label class="f">Tên khách hàng *<input id="ec_name" value="${esc(c.name)}"></label>
   <label class="f">Địa chỉ giao hàng<textarea id="ec_addr" rows="2">${esc(c.address||'')}</textarea></label>
   <div class="fgrid"><label class="f">Số điện thoại<input id="ec_phone" inputmode="tel" value="${esc(c.phone||'')}"></label><label class="f">Khu vực / tuyến<input id="ec_area" value="${esc(c.area||'')}"></label>
   <label class="f">Mã khách (MISA)<input id="ec_code" value="${esc(c.code)}" ${isNew?'placeholder="Để trống sẽ tự tạo"':'readonly'}></label></div>
   <div id="ec_msg"></div><button class="btn block pri" id="ec_save">Lưu khách hàng</button>`,b=>{
    b.querySelector('#ec_save').onclick=async()=>{const name=$('#ec_name').value.trim();if(!name){$('#ec_msg').innerHTML='<div class="alert r">Cần nhập tên khách hàng.</div>';return}
      let code=$('#ec_code').value.trim()||('KH'+uidShort());if(isNew&&findCust(code)){$('#ec_msg').innerHTML='<div class="alert r">Mã khách đã tồn tại.</div>';return}
      let d={code,name,address:$('#ec_addr').value.trim(),phone:$('#ec_phone').value.trim(),area:$('#ec_area').value.trim(),updatedAt:Date.now(),updatedBy:R.uid};
      const old=findCust(code)||{};const dd=Object.assign({},old,d);try{await R.db.doc('customers/'+idFor(code)).set(dd);R.custInd.set(idFor(code),dd);rebuildCustomers();d=dd;toast('Đã lưu khách '+name);closeSheet();after&&after(d);render()}catch(e){$('#ec_msg').innerHTML='<div class="alert r">Không lưu được ('+esc(e.code||'lỗi')+').</div>'}}})}

/* ================= SALE: LÊN ĐƠN ================= */
function newOrderDraft(){return {id:null,cust:'',custName:'',address:'',phone:'',lines:[],paid:false,paidAmount:'',payPhotos:[],note:'',date:today(),dlvDate:isoAdd(today(),1),showMore:{},delivered:true,shipMode:'co',bookVia:'Ahamove',bookCost:'',bookRef:'',pickupBy:''}}
/* v70: hình thức giao – co: ship công ty theo tuyến (mặc định) · book: book ship ngoài · kho: bán tại kho */
const offRoute=o=>o&&(o.shipMode==='book'||o.shipMode==='kho');const BOOK_VIA=['Ahamove','Grab','Lalamove','Xe khách / nhà xe','Khác'];
const smChip=o=>o.shipMode==='book'?'<span class="chip" style="background:#fff3e0;color:#b25e00">📦 Book ship'+(o.book&&o.book.via?' · '+esc(o.book.via):'')+'</span>':o.shipMode==='kho'?'<span class="chip" style="background:#efe7fa;color:#6b3fa0">🏬 Bán tại kho</span>':'';
/* ===== ĐỌC ĐƠN BẰNG GIỌNG NÓI =====
   Sale đọc 1 câu, vd: "Giao VM Hà Đông, chuối tiêu 170 gam 20 quả, nem bùi 10 gói khuyến mại 1 gói, đã chuyển khoản, ghi chú giao trước 9 giờ"
   → app tách địa điểm giao + mặt hàng + số lượng, cho xem lại, bấm "Điền vào đơn". KHÔNG tự gửi đơn. */
/* ---- bộ phân tích câu đọc đơn (v2): giữ DẤU để phân biệt bơ/bổ/bó, năm/nam; hiểu cả "10 gói bơ" lẫn "bơ 10 gói" ---- */
const vLow=s=>String(s??'').normalize('NFC').toLowerCase();
const vHasAcc=s=>/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/.test(vLow(s));
/* đơn vị (dạng có dấu) → mã đơn vị chuẩn */
const VU={kg:'kg',ký:'kg',kí:'kg',ki:'kg',ky:'kg',kilo:'kg',cân:'kg',gói:'goi',goi:'goi',hộp:'hop',hop:'hop',quả:'qua',qua:'qua',trái:'qua',khay:'khay',thùng:'thung',thung:'thung',túi:'tui',tui:'tui',bịch:'tui',chai:'chai',lọ:'lo',hũ:'hu',nải:'nai',buồng:'nai',bó:'bo',cái:'cai',chiếc:'cai',kiện:'kien',bao:'bao',củ:'cu',mẹt:'me',bát:'bat',cây:'cay',lon:'lon',set:'set',vỉ:'vi',hủ:'hu',miếng:'mieng',cốc:'coc',ly:'coc'};
const vUnit=u=>{const t=vLow(u).replace(/[^\p{L}\p{N}]/gu,'');return VU[t]||VU[noAcc(t)]||noAcc(t)};
const VNUM={không:0,linh:0,lẻ:0,một:1,mốt:1,hai:2,ba:3,bốn:4,tư:4,năm:5,lăm:5,nhăm:5,sáu:6,bảy:7,bẩy:7,tám:8,chín:9};
const VNUMX={mười:'m',mươi:'m',chục:'m',trăm:'t',nghìn:'n',ngàn:'n'};
function vWordsToNum(ws){let tot=0,h=0,p=null,aft=false;
  for(const w of ws){if(w in VNUM){if(aft){h+=VNUM[w];aft=false;p=null}else p=VNUM[w]}
    else if(VNUMX[w]==='m'){h+=(p==null?1:p)*10;p=null;aft=true}
    else if(VNUMX[w]==='t'){h+=(p==null?1:p)*100;p=null;aft=false}
    else if(VNUMX[w]==='n'){tot+=((h+(p||0))||1)*1000;h=0;p=null;aft=false}else return null}
  return tot+h+(p||0)}
const isNumW=w=>w in VNUM||w in VNUMX;
/* chữ → token; quy cách "170 gam" → "170g" */
/* v46: TÊN CHUỖI TIẾNG ANH – mọi cách đọc (tiếng Anh / phiên âm Việt) → 1 tên chuẩn, so với tên địa điểm đã chuẩn hoá cùng cách */
const VBR=[
 ['lecomart','leco ?mart|lecomart|lê cô ?mát|le co ?mát|lê cô ?mart|lê cô ?mác|lê kô ?mát|lê cô ?mạt|lê-cô ?mát'],
 ['ecopark','eco ?park|ecopark|ê cô ?pác|e cô ?pác|i cô ?pác|ê cô ?park|e co ?park|ê kô ?pác|ê cô ?pắc'],
 ['ecomart','eco ?mart|ecomart|eco ?mát|ê cô ?mát|e cô ?mát|i cô ?mát|ê kô ?mát|ê cô ?mác|e cô ?mác|ê cô ?mart|e cô ?mart|e co ?mart|ê cô ?mạt|ê-cô ?mát|ecomát'],
 ['coop food','(?:co\\.? ?op|co-op|coop|cốp|cóp|cộp|cúp|cụp|côp|cô ốp|cô óp|cô ộp|cô op|cô-óp|kô óp|ko op|cô úp|cô ốp) (?:food|phút|fút|phu|phúc|phút|phut|fu|phuốt|phút)'],
 ['coop','(?:co\\.? ?op|co-op|coop|cốp|cóp|cộp|cúp|cụp|côp|cô ốp|cô óp|cô ộp|cô op|cô-óp|kô óp|ko op|cô úp|co\\.? ?opmart|coopmart)(?: (?:mart|mát|mác|mạt))?'],
 ['pt mart','(?:pt|p t|pê tê|pi ti|bê tê|pê-tê|pi-ti|pê ti|bi ti|pi tê) ?(?:mart|mát|mác|mạt)|ptmart'],
 ['tmart','t-? ?mart|tmart|t mát|ti ?mart|tê ?mart|tê ?mát|ti ?mát|tí ?mát|tì ?mát|thi ?mát|tê ?mác|ti ?mác|tea ?mart|tee ?mart|tê-mát|ti-mát|tê ?mạt|ti ?mạt|tê mát'],
 ['aeon','(?:aeon|a ?eon|a-ê-on|eon|aon|ion|iôn|yon|ayon|aion|(?:a|e|ê|i|y|ai|ay|ơ)[ -]?(?:on|ôn|ồn|ốn|ổn|oăn|oan|un)|(?:e|ê)[ -]?ông)(?: (?:mall|mon|môn|mo|mol|moll|mau|mao))?'],
 ['mvl','mvl|em vê eo|em vê lờ|em vi eo|em vê en|em vê el|mắc va lu|mắc xơ va lu|mắc xi va lu|max ?valu|maxvalu|mắc va liu|mác va lu|mắc va lư'],
 ['brg','(?:brg|b r g|bê rê giê|bê e rờ giê|bê rờ giê|bi a gi|bi rờ gi|bê rờ gờ|bê ê rờ giê|bê rê gờ|bờ rờ gờ|bi a ri|bê a giê)(?: ?(?:mart|mát|mác|mạt))?'],
 ['hapro food','(?:hapro|ha prô|ha pờ rô|ha phờ rô|ha pro|ha bờ rô|hắc prô|ha prồ|ha-prô) ?(?:food|phút|fút|phu|phúc|phut|fu)|haprofood'],
 ['hapro','hapro|ha prô|ha pờ rô|ha phờ rô|ha pro|ha bờ rô|hắc prô|ha prồ|ha-prô'],
 ['mega mart','(?:mega|mê ga|mét ga|me ga|mê-ga) ?(?:mart|mát|mác|mạt)'],
 ['lotte','lotte|lốt tê|lô tê|lót tê|lốt te|lô te|lót te|lốt-tê'],
 ['bigc','big ?c|bích xi|bít xi|bic xi|big xi|bích xê|bít xê'],
 ['vm','uyn ?mát|quyn ?mát|vinh ?mát|wing ?mát|vin ?mạt|win ?mạt|vi mát|uyn ?mart|quyn ?mart|vinh ?mart|wing ?mart'],
 ['mart','mát|mác|mạt']];
const _VB=(a=>a.map(([k,p])=>[k,new RegExp('(^|[\\s,;!?|])(?:'+p+')(?=[\\s,.;!?|]|$)','g')]))(VBR);
let _vUA=null,_vUAk=null;
function vUserAlias(){const t=typeof ST==='function'?String(ST().vAlias||''):'';if(t===_vUAk)return _vUA;_vUAk=t;_vUA=[];
  for(const ln of t.split(/[;\n]+/)){const i=ln.indexOf('=');if(i<0)continue;const to=vLow(ln.slice(i+1)).trim();const fr=ln.slice(0,i).split(/[,|]+/).map(x=>vLow(x).trim().replace(/[.*+?^${}()[\]\\]/g,'\\$&')).filter(Boolean);
    if(to&&fr.length)_vUA.push([to,new RegExp('(^|[\\s,;!?|])(?:'+fr.join('|')+')(?=[\\s,.;!?|]|$)','g')])}return _vUA}
/* v50: so gần đúng theo âm (bỏ dấu, ghép 1–3 âm ngắn liền nhau) cho các cách Google ghi khác lạ */
const V_FZ=[['aeon',/^(a|e|i|y|ai|ay|ae|ea|ia|eo|ie|ye|ơ)(o|oa|u|ô)n(g)?$/],['coop',/^(co|ko|cu|ku|cô|qu)(o|ô)?(p|op|up|ốp)$/],['tmart',/^(t|ti|te|tê|thi|tee|tea|tim)(mat|mart|mac|mak|ma|mát)$/]];
function vFuzzyBrand(s){const W=s.split(' ');const k=w=>noAcc(w).replace(/[^a-z0-9]/g,'');
  for(let i=0;i<W.length;i++){for(let n=3;n>=1;n--){const g=W.slice(i,i+n);if(g.length<n||g.some(w=>!w||/\d/.test(w)||k(w).length>5||w==='|'))continue;const j=g.map(k).join('');if(!j)continue;
    const f=V_FZ.find(([b,re])=>re.test(j));if(f&&!(n===1&&/^(ong|on|un|ung|oan)$/.test(j))){W.splice(i,n,f[0]);break}}}return W.join(' ')}
function vBrandNorm(s){for(const [k,re] of vUserAlias())s=s.replace(re,(m,p)=>p+k);for(const [k,re] of _VB)s=s.replace(re,(m,p)=>p+k);return vFuzzyBrand(s)}
/* tên địa điểm (đã bỏ dấu) → cùng tên chuẩn: Co.op/Coopmart→coop, Tmart/T-Mart→tmart, Eco Mart→ecomart, BRG Mart→brg, HaproFood→hapro food, PTMart→pt mart, Winmart/VM+→vm, Big C→bigc, Maxvalu→mvl */
function locBN(n){let s=' '+n+' ';
  s=s.replace(/([^a-z0-9])co\s*[.\-]?\s*op(?:\s*mart)?(?=[^a-z0-9])/g,'$1coop ').replace(/([^a-z0-9&])t\s*-?\s*mart(?:stores?)?(?=[^a-z0-9])/g,'$1tmart ')
   .replace(/([^a-z0-9])leco\s*mart(?=[^a-z0-9])/g,'$1lecomart ').replace(/([^a-z0-9])eco\s*mart(?=[^a-z0-9])/g,'$1ecomart ').replace(/([^a-z0-9])eco\s*park(?=[^a-z0-9])/g,'$1ecopark ')
   .replace(/([^a-z0-9])brg\s*mart(?=[^a-z0-9])/g,'$1brg ').replace(/haprofood/g,'hapro food').replace(/([^a-z0-9])ptmart(?=[^a-z0-9])/g,'$1pt mart ')
   .replace(/([^a-z0-9])(?:win|vin)\s*mart\+?(?=[^a-z0-9])/g,'$1vm ').replace(/([^a-z0-9])big\s*c(?=[^a-z0-9])/g,'$1bigc ').replace(/max\s*valu/g,'mvl');
  return s.replace(/\s+/g,' ').trim()}
/* v133: Vital mart – các cách gõ Vital/Vitamart/Vitamarc/Vitalmart/Vi tal mart/Vita marc… = 1 tên 'vitalmart'; ship hay gõ MARC = MART (Tmarc, Easymarc…) */
/* v136: Kmart = Kmarket = Kmark (đuôi dính liền) */const vitN=s=>String(s||'').replace(/([a-z0-9])mar(?:ket|kt|k)(?=[^a-z0-9]|$)/g,'$1mart').replace(/marc(?=[^a-z0-9]|$)/g,'mart').replace(/(^|[^a-z0-9])vi\s?tal?\s?mar(?:t|c|k|ct|kt)?(?=[^a-z0-9]|$)/g,'$1vitalmart').replace(/(^|[^a-z0-9])vital(?=[^a-z0-9]|$)/g,'$1vitalmart');
function vTokens(text){let s=' '+vLow(text)+' ';s=s.replace(/marc(?=[\s|]|$)/g,'mart').replace(/(^|\s)v[iìí]\s?t[aàáạ]l?\s?m[aàáạ](?:rt|rc|rk|c|k|t)?(?=\s|$)/g,'$1vitalmart').replace(/(^|\s)vital(?=\s|$)/g,'$1vitalmart');s=vBrandNorm(s);
  s=s.replace(/[,;!?\n]+/g,' | ').replace(/\.(?!\d)/g,' | ');
  s=s.replace(/(\d+)\s*(gam|gram|gờ ram|gr|g)(?=[\s|])/g,'$1g').replace(/(\d+)\s*(mi li lít|mililít|ml)(?=[\s|])/g,'$1ml');
  s=s.replace(/\b(ki lô gam|ki lô|kilôgam|kilogram|kilô|kí lô|ký lô)\b/g,'kg');
  s=s.replace(/(^|\s)(vin ?mart|win ?mart|vin ?mát|win ?mát|uyn ?mát|quyn ?mát|vin ?mác|win ?mác|wm|vê em|vi em|vê mờ|vi mờ|đáp ?(bờ )?(liu|lu) ?em|đắp ?(bờ )?(liu|lu) ?em|đúp ?(bờ )?(liu|lu) ?em|double ?u ?em|w m|v m)(?=\s|$)/g,'$1vm').replace(/(^|\s)vm\s*(\+|plus|cộng)(?=\s|$)/g,'$1vm');
  s=vAliasNorm(s);
  return s.split(/\s+/).filter(Boolean).map(t=>t==='|'?t:t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.,]+$/gu,'')).filter(Boolean)}
/* cách đọc quy cách chuối: pack (péc/pắc…), plus (plớt…), mini, 1F (một ép…), pack 3 quả → 1 từ */
function vAliasNorm(s){const B='(?=\\s|\\|$)';const r=(a,b)=>{s=s.replace(new RegExp('(^|\\s)(?:'+a+')'+B,'g'),(m,p)=>p+b)};
  r('pack|páck|péc|pếch|pẹc|pắc|pặc|pác|pạc|pách|pẹt|bẹc','pack');r('plus|plớt|plút|plu|plợt|pờ lớt|pờ lút|pơ lớt|pơ lút|pờ lu','plus');r('mini|mi ni|mi-ni|min ni|mí ni','mini');
  r('1f|1 f|một f|1 ép|một ép|1 ép phờ|một ép phờ|wan ép|oan ép|uăn ép|one f|1 phờ|một phờ','1f');r('pack (?:3|ba) (?:quả|trái)|pack3 (?:quả|trái)','pack3qua');return s}
/* so khớp 1 từ nói với tên: đúng dấu = 1; khác dấu chỉ chấp nhận với từ ≥3 chữ hoặc khi câu gõ không dấu */
function vWordHit(w,acc,flat,flatStr,noAccMode){if(acc.includes(w))return 1;const f=noAcc(w);
  if(noAccMode||f.length>=3||/\d/.test(f)){if(flat.includes(f))return noAccMode?1:.8;if(f.length>=4&&flatStr.includes(f))return .5}return 0}
let _vP=null,_vPsrc=null,_vPa=null;
function vProdIdx(){if(_vPsrc===R.products&&_vPa===R.palias&&_vP)return _vP;_vP=[];const mk=(p,txt,al)=>{const src=vAliasNorm(' '+vLow(txt).replace(/(\d+)\s*(gam|gram|gr|g)\b/g,'$1g')+' ');const acc=src.split(/[^\p{L}\p{N}]+/u).filter(Boolean);const flat=acc.map(noAcc);_vP.push({p,acc,flat,str:flat.join(' '),u:vUnit(p.unit||''),al})};
  for(const p of R.products.values()){if(p.active===false)continue;mk(p,p.name+' '+p.code,0);for(const a of pAlias(p))mk(p,a,1)}_vPsrc=R.products;_vPa=R.palias;return _vP}
const V_FILL=/^(lấy|cho|thêm|sản|phẩm|mặt|hàng|loại|của|là|thì|nữa|với|và|em|anh|chị|ơi|nhé|nha|ạ|à|đặt|order|đơn|gồm|ship|giao)$/;
function vMatchProd(words,unit,noAccMode){const q0=words.filter(w=>!V_FILL.test(w));if(!q0.length)return {list:[],q:q0,sc:0};
  /* v48: bỏ từ không có trong tên hàng nào (vd “sắn times đặt”) để không làm tụt điểm */const qk=q0.filter(w=>vProdIdx().some(x=>vWordHit(w,x.acc,x.flat,x.str,noAccMode)>0));const q=qk.length?qk:q0;
  const L=vProdIdx().map(x=>{let m=0;for(const w of q)m+=vWordHit(w,x.acc,x.flat,x.str,noAccMode);let cov=0;for(const t of x.flat)if(q.some(w=>noAcc(w)===t))cov++;
    return {p:x.p,sc:m/q.length,ub:unit&&x.u===unit?1:0,cov:cov/Math.max(1,x.flat.length-1),sold:toNum(x.p.soldQty)}}).filter(x=>x.sc>=.5)
   .sort((a,b)=>b.sc-a.sc||b.ub-a.ub||(b.cov>=.99)-(a.cov>=.99)||b.sold-a.sold||b.cov-a.cov).filter((x,i,a)=>a.findIndex(y=>y.p===x.p)===i);
  const top=L[0],sec=L[1];const sure=!!top&&top.sc>=.99&&(!sec||sec.sc<top.sc-.01||sec.ub<top.ub||(top.cov>=.99&&sec.cov<top.cov));
  return {list:L.slice(0,6),q,sure,sc:top?top.sc:0}}
/* địa điểm giao: chỉ so với tên ĐỊA ĐIỂM (không so tên khách) */
const VSYN={vm:['vm','vinmart','winmart','wm','vmplus']};
const V_LFILL=/^(plus|cộng|giao|cho|đến|den|tới|toi|tại|tai|địa|dia|điểm|diem|khách|khach|ở|o|về|nhà|siêu|thị|cửa|hàng|chi|nhánh|đơn|bên|của|em|anh|chị|ơi|nhé|đặt|order|lên|mall|mon|trung|tâm)$/;
function vMatchLoc(words){const qa=words.filter(w=>!V_LFILL.test(w));const q=qa.map(noAcc);if(!q.length)return {list:[],sc:0};
  const L=[];for(const x of locIndex()){if(!x.loc)continue;const bn=x._bn||(x._bn=locBN(x.n));const lt=x._lt||(x._lt=bn.split(/[^a-z0-9]+/).filter(Boolean));let m=0;
    for(let i=0;i<q.length;i++){const w=q[i];if(qa[i]&&isNumW(qa[i])){const la=x._la||(x._la=vLow(x.loc).split(/[^\p{L}\p{N}]+/u));if(la.includes(qa[i]))m++;continue}const ws=VSYN[w]||[w];if(ws.some(y=>lt.includes(y)||(y.length>=4&&bn.includes(y))||(y.length>=5&&(x._ns||(x._ns=bn.replace(/[^a-z0-9]/g,''))).includes(y))))m++}
    if(m){let ph=0;for(let i=0;i+1<q.length;i++){const a=lt.indexOf(q[i]);if(a>=0&&lt[a+1]===q[i+1])ph++}const ps=lt.findIndex(t=>q.includes(t));L.push({x,sc:m/q.length,ph,ps:ps<0?99:ps,len:x.n.length})}}
  L.sort((a,b)=>b.sc-a.sc||b.ph-a.ph||a.ps-b.ps||a.len-b.len);const top=L[0],sec=L[1];
  return {list:L.slice(0,6),sc:top?top.sc:0,sure:!!top&&top.sc===1&&(!sec||sec.sc<1||top.ph>sec.ph||(top.ph===sec.ph&&top.ps<sec.ps-2))}}
const V_LK=['giao hàng cho','giao hàng đến','giao hàng tới','giao hàng tại','giao cho','giao đến','giao tới','giao tại','giao','địa điểm','điểm giao','khách hàng','khách','cửa hàng','siêu thị'];
const V_BRANDS=['tmart','vm','coop','aeon','ecomart','lecomart','brg','pt mart','bigc','lotte','mega mart','hapro','mvl'];
function vLev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let p=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
function vLocBrandSlot(T,starts){let out=null;const BR=new Set(V_BRANDS.map(b=>b.replace(/ /g,'')));
  for(const st of starts){let e=st.s;while(e<T.length&&T[e]!=='|'&&!/^\d+([.,]\d+)?$/.test(T[e])&&e<st.s+8)e++;const seg=T.slice(st.s,e);if(seg.length<2)continue;if(vMatchProd(seg,'',true).sc>=.5)continue;
    for(let k=1;k<=Math.min(3,seg.length-1);k++){const head=noAcc(seg.slice(0,k).join('')).replace(/[^a-z0-9]/g,'');if(!head||BR.has(head)||vMatchProd(seg.slice(0,k),'',true).sc>=.5)continue;const rest=seg.slice(k).filter(w=>!V_LFILL.test(w));if(!rest.length)continue;
      const cands=[];for(const b of V_BRANDS){const m=vMatchLoc(b.split(' ').concat(rest));if(m.sc<1||!m.list.length)continue;const bb=b.replace(/ /g,'');cands.push({b,m,sim:1-vLev(head,bb)/Math.max(head.length,bb.length)})}
      if(!cands.length)continue;cands.sort((x,y)=>y.sim-x.sim);const list=[];for(const c of cands)for(const y of c.m.list)if(list.length<8&&!list.includes(y))list.push(y);
      const cov=1+rest.length,sc=cov*10+cands[0].sim*5+(st.kw?3:0);
      if(!out||sc>out.sc)out={st,e,seg,cov,sc,m:{list,sc:1,sure:false}}}}
  return out}
function vParse(text){const out={loc:null,lines:[],unknown:[],note:'',paid:false};let t=String(text||'');
  const nm=t.match(/(ghi chú|ghi chu|lưu ý|luu y)\s*[:,]?\s*(.*)$/i);if(nm){out.note=nm[2].trim();t=t.slice(0,nm.index)}
  const PAID=/(^|[\s,.])(đã|da)\s+(thanh toán|thanh toan|chuyển khoản|chuyen khoan|ck|trả tiền|tra tien)(\s+rồi)?(?=$|[\s,.])|(^|[\s,.])(thanh toán|chuyển khoản) rồi(?=$|[\s,.])/i;
  if(/tiền mặt|tien mat/i.test(t)){out.paid=true;out.pm='cash';t=t.replace(/(đã\s+)?(thanh toán\s+|trả\s+|thu\s+)?(bằng\s+)?(tiền mặt|tien mat)/gi,' , ')}
  if(PAID.test(t)){out.paid=true;if(/chuyển khoản|chuyen khoan|\bck\b/i.test(t.match(PAID)[0]))out.pm='transfer';t=t.replace(new RegExp(PAID.source,'gi'),' , ')}
  const noAccMode=!vHasAcc(t);let T=vTokens(t);
  /* 1) ĐỊA ĐIỂM: sau từ khoá "giao/khách/…" hoặc ở đầu câu; lấy đoạn dài nhất khớp đủ mọi từ với 1 địa điểm */
  const starts=[];for(let i=0;i<T.length;i++){for(const k of V_LK){const kw=k.split(' ');if(kw.every((x,j)=>T[i+j]===x)){starts.push({s:i+kw.length,k:i,kw:true});break}}}
  if(!starts.some(x=>x.k===0))starts.push({s:0,k:0,kw:false});/* v50: cho phép tên khách bắt đầu sau vài từ đệm ở đầu câu */for(let i=1;i<Math.min(T.length,4);i++){if(T[i]==='|'||/^\d/.test(T[i]))break;if(V_LFILL.test(T[i-1])||V_FILL.test(T[i-1])){if(!starts.some(x=>x.s===i))starts.push({s:i,k:0,kw:false})}else break}
  let best=null;for(const st of starts){for(let e=st.s+1;e<=Math.min(T.length,st.s+8);e++){const seg=T.slice(st.s,e);const lw=seg[seg.length-1];if(lw==='|')break;if(/^\d+([.,]\d+)?$/.test(lw)){const nx=T[e]||'';if(e===st.s+1||!nx||nx==='|'||VU[nx]||/^\d/.test(nx)||isNumW(nx))break;continue}
      const m=vMatchLoc(seg);if(m.sc<1)continue;const words=seg.filter(w=>!V_LFILL.test(w)).length;const sc=words*10+(m.sure?5:0)+(st.kw?3:0)-m.list.length*.1;if(!best||sc>best.sc)best={st,e,m,sc,seg}}}
  {const fb=vLocBrandSlot(T,starts);const cov=best?best.seg.filter(w=>!V_LFILL.test(w)).length:0;if(fb&&fb.cov>cov)best=fb}
  if(best&&(best.st.kw||best.seg.filter(w=>!V_LFILL.test(w)).length>=2)){out.loc={said:best.seg.join(' '),...best.m};T=T.slice(0,best.st.k).concat(['|'],T.slice(best.e))}
  else{const k=starts.find(x=>x.kw);if(k){let e=k.s;while(e<T.length&&T[e]!=='|'&&!/^\d+([.,]\d+)?$/.test(T[e])&&!isNumW(T[e]))e++;const seg=T.slice(k.s,e);if(seg.length){const m=vMatchLoc(seg);out.loc={said:seg.join(' '),...m};T=T.slice(0,k.k).concat(['|'],T.slice(e))}}}
  /* 2) số đọc bằng chữ → số ("năm" ≠ "nam") */
  const T2=[];for(let i=0;i<T.length;){if(isNumW(T[i])){let j=i;while(j<T.length&&isNumW(T[j]))j++;const n=vWordsToNum(T.slice(i,j));if(n!=null){T2.push(String(n));i=j;continue}}T2.push(T[i]);i++}
  /* 3) khuyến mại / đổi / trả N → gắn vào dòng trước */
  const isN=w=>/^\d+([.,]\d+)?$/.test(w),num=w=>parseFloat(w.replace(',','.'));
  const KW=[['khuyến mại','promo'],['khuyến mãi','promo'],['tặng thêm','promo'],['tặng','promo'],['km','promo'],['biếu','promo'],['hỗ trợ','swap'],['hổ trợ','swap'],['ho tro','swap'],['ht','swap'],['đổi hàng','swap'],['đổi','swap'],['trả lại','ret'],['hàng trả','ret'],['trả','ret']];
  const items=[];let chunk=[];const chunks=[];for(const w of T2){if(w==='|'){chunks.push(chunk);chunk=[]}else chunk.push(w)}chunks.push(chunk);
  const kwAt=(C,i)=>{for(const [k,f] of KW){const kk=k.split(' ');if(kk.every((x,j)=>C[i+j]===x)&&isN(C[i+kk.length]||''))return {f,n:kk.length}}return null};
  for(const C of chunks){if(!C.length)continue;let mode=null,cur=null;const push=it=>{if(it)items.push(it)};
    for(let i=0;i<C.length;i++){const w=C[i];const kw=kwAt(C,i);
      if(kw){const j=i+kw.n;const tgt=(mode==='qf'&&cur&&cur.w.length)?cur:(items[items.length-1]||cur);if(tgt){tgt[kw.f]=num(C[j]);i=j;if(C[i+1]&&VU[C[i+1]])i++;continue}}
      if(isN(w)){let q=num(w),u='';if(C[i+1]&&VU[C[i+1]]){u=VU[C[i+1]];i++}if(C[i+1]==='rưỡi'||C[i+1]==='ruoi'){q+=.5;i++}
        if(mode!=='qf'&&cur&&cur.w.length&&cur.qty==null){cur.qty=q;cur.unit=u;push(cur);cur=null;mode='nf';
          /* sau 1 dòng "tên + số", nếu ngay sau lại là số → phần còn lại đọc kiểu "số + tên" */
          if(isN(C[i+1]||''))mode='qf';continue}
        if(mode==='qf'&&cur)push(cur);cur={w:[],qty:q,unit:u};mode='qf';continue}
      if(!cur)cur={w:[],qty:null,unit:''};cur.w.push(w)}
    if(cur)push(cur)}
  for(const it of items){if(it.qty==null||!it.w.length){if((it.w.length&&!it.w.every(w=>V_FILL.test(w)||V_LFILL.test(w)))||it.qty!=null)out.unknown.push((it.w.join(' ')+(it.qty!=null?' '+it.qty:'')).trim());continue}
    const m=vMatchProd(it.w,it.unit,noAccMode);if(!m.list.length){out.unknown.push((it.qty+' '+(it.unit||'')+' '+it.w.join(' ')).replace(/\s+/g,' ').trim());continue}
    out.lines.push({said:(it.qty+' '+(it.unit?it.unit+' ':'')+it.w.join(' ')),qty:it.qty,unit:it.unit,promo:it.promo||0,swap:it.swap||0,ret:it.ret||0,...m})}
  return out}

/* v47: LÊN ĐƠN BẰNG ĐOẠN TIN NHẮN (Zalo): dòng đầu = khách / địa điểm giao, mỗi dòng sau = 1 mặt hàng; dùng chung bộ phân tích vParse */
const V_MSG=`<style>.vcComp{background:var(--card,#fff);border:2px solid var(--accent,#1b6aa5);border-radius:16px;padding:8px 10px}
.vcEd{min-height:120px;max-height:45vh;overflow:auto;font-size:16px;line-height:1.45;outline:none;white-space:pre-wrap;word-break:break-word;-webkit-user-select:text;user-select:text;padding:2px}
.vcEd:empty:before{content:attr(data-ph);color:var(--faint,#97a3b1)}.vcEd img{max-width:80px;max-height:80px}
.vcTh{display:flex;gap:10px;align-items:center;background:var(--sunk,#e9eef4);border-radius:12px;padding:6px;margin-bottom:6px}.vcTh img{height:84px;max-width:70px;object-fit:cover;border-radius:8px;background:#fff;border:1px solid var(--line,#dbe3ec)}
.vcTh .alert{margin:0;flex:1;font-size:13px;padding:6px 8px}.vcX{border:0;background:none;font-size:18px;padding:4px 6px;color:var(--muted,#5f6d7d)}
.vcMenu{position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.35);display:flex;align-items:flex-end;justify-content:center}.vcMenu .m{background:var(--card,#fff);border-radius:16px;margin:12px;width:100%;max-width:480px;overflow:hidden}
.vcMenu button{display:block;width:100%;border:0;border-bottom:1px solid var(--line,#dbe3ec);background:none;padding:15px 16px;font-size:16px;text-align:left;color:var(--fg,#0f1b29)}.vcMenu button:last-child{border:0;text-align:center;color:var(--accent,#1b6aa5);font-weight:700}</style>
   <div class="tiny muted">Gõ, đọc bằng 🎤 bàn phím, hoặc <b>chạm giữ vào ô → Dán</b> (chữ hoặc ảnh copy từ Zalo, Facebook, Messenger…). Tên khách / địa điểm ở dòng đầu hoặc dòng cuối, mỗi dòng 1 mặt hàng; có thể viết “tặng 10”, “KM 2”, “đổi 1”, “trả 2”, “đã CK”, “ghi chú …”.</div>
   <div class="vcComp"><div id="vcImgBox"></div><div id="vcT" class="vcEd" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Nội dung tin nhắn đơn hàng" spellcheck="false" autocapitalize="sentences" data-ph="Gõ / dán tin nhắn hoặc ảnh đơn hàng…"></div></div>
   <div class="row" style="gap:8px;padding:0"><button class="btn grow" id="vcAtt" type="button">📎 Ảnh / Chụp / Tệp</button><button class="btn" id="vcClr" type="button">Xoá</button></div>
   <button class="btn block" id="vcGo">Phân tích</button><div id="vcR"></div>`;
/* v48: tên khách có thể ở DÒNG ĐẦU hoặc DÒNG CUỐI: dòng nào giống địa điểm hơn (ít giống tên hàng, không bắt đầu bằng số) thì là khách */
let _vMsgLine='';
function vMsgPrep(t){_vMsgLine='';const L=String(t||'').replace(/\r/g,'').split('\n').map(x=>x.replace(/^\s*[-•*+·]+\s*/,'').trim()).filter(Boolean);if(!L.length)return '';
  const isKw=s=>V_LK.some(k=>s===k||s.startsWith(k+' ')||s.startsWith(k+':'));
  const words=s=>vTokens(s).filter(w=>w!=='|'&&!/^\d+([.,]\d+)?$/.test(w)&&!VU[w]);
  const sc=s=>{const v=vLow(s);if(isKw(v))return 99;if(/^\d/.test(v))return -99;const W=words(s);if(!W.length)return -99;
    const lw=W.filter(w=>!V_LFILL.test(w));const lm=lw.length?vMatchLoc(lw):{sc:0};const pm=vMatchProd(W,'',!vHasAcc(s));return lm.sc+(lm.sure?.5:0)-(pm.sc||0)-(/\d/.test(v)&&!lm.sure?.3:0)};
  let k=0;if(L.length>1){const a=sc(L[0]),b=sc(L[L.length-1]);if(b>a)k=L.length-1}
  const v=vLow(L[k]);/* v146: dòng bắt đầu bằng số nhưng là TÊN CỬA HÀNG (vd "3 hào", "3 hào mễ trì"): không khớp mặt hàng và 2 chữ đầu khớp nguyên cụm trong tên điểm giao → coi là địa điểm (xét cả dòng đầu và dòng cuối) */const isLN=s=>{const W=words(s);if(!W.length)return false;const pm=vMatchProd(W,'',!vHasAcc(s));if(pm&&pm.sc>=.6)return false;const t=vitN(noAcc(s)).replace(/[^a-z0-9]+/g,' ').trim().split(' ');if(t.length<2)return false;const p2=' '+t.slice(0,2).join(' ')+' ';return locIndex().some(x=>(' '+x.n.replace(/[^a-z0-9]+/g,' ')+' ').includes(p2))};if(/^\d/.test(v)&&!isKw(v)){if(!isLN(L[k])){const j=k===0?L.length-1:0;if(L.length>1&&/^\d/.test(vLow(L[j]))&&isLN(L[j]))k=j;else return L.join('\n')}}
  const loc=L.splice(k,1)[0];_vMsgLine=loc;return [(isKw(v)?'':'giao ')+loc,...L].join('\n')}
/* v59: TÌM ĐỊA ĐIỂM THEO CẢ DÒNG TÊN KHÁCH trong tin nhắn (tính cả số nhà, tên khách hàng/chuỗi, bỏ mã vùng "(09.BTL)").
   Mỗi từ có trọng số theo độ hiếm (từ càng ít địa điểm có càng quan trọng); từ khớp TÊN KHÁCH (Easymart, Tmart…) được nhân 1,5.
   VD "Easy 136 hồ tùng mậu" → Easymart (09.BTL) E04. Diamond 136 Hồ Tùng Mậu, không nhầm sang PT mart Goldmark. */
const V_LSTOP=new Set(['giao','cho','tai','den','toi','khach','hang','dia','diem','so','duong','pho','phuong','quan','tp','ha','noi','hn','viet','nam','sdt','dt','lh']);
let _lliSrc=null,_lli=null;
function vLocLineIdx(){const idx=locIndex();if(_lliSrc===idx&&_lli)return _lli;const df=new Map();const ent=[];const nk=new Map(),nn=new Set();
  const tk=t=>{const a=vitN(noAcc(String(t||'').replace(/^\s*\(\s*\d{1,2}\s*\.[^)]*\)\s*/,''))).split(/[^a-z0-9]+/).filter(Boolean);const s=new Set(a);for(let i=0;i+1<a.length;i++)s.add(a[i]+a[i+1]);return s};
  /* v140: phần TÊN CỬA HÀNG của địa chỉ (trước số nhà / dấu - , ( / chữ ngõ, đường, tầng…) – khớp ở đây được cộng điểm như tên */const SP=t=>{const s=vitN(noAcc(String(t||'').replace(/^\s*\(\s*\d{1,2}\s*\.[^)]*\)\s*/,'')));const s2=s.replace(/^[^a-z0-9]+/,'');const m=s2.slice(1).search(/[-,(\/]|\d|\b(so|ngo|ngach|hem|kiet|duong|pho|tang|toa|kdt|thon|xom|kiot|cho|khu|phuong|quan|huyen)\b/);return tk(m<0?s2:s2.slice(0,m+1))};
  for(const x of idx){if(!x.loc)continue;const L=tk(x.loc);const S=SP(x.loc);let N=tk(x.c.name);if([...N].every(w=>L.has(w)))N=new Set();/* khách lẻ: tên = địa chỉ → không cộng điểm tên */const u=new Set([...L,...N]);for(const w of u)df.set(w,(df.get(w)||0)+1);const ck=x.c.code||x.c.name;for(const w of u){if(!nk.has(w))nk.set(w,new Set());nk.get(w).add(ck)}for(const w of N)nn.add(w);ent.push({x,L,N,S})}
  /* v60: từ ĐẶC TRƯNG của tên khách (chỉ 1-2 khách có, vd "easymart", "tmart") */const nd=new Set();for(const [w,S] of nk)if(nn.has(w)&&S.size<=2&&w.length>=3&&!/^\d+$/.test(w))nd.add(w);
  _lliSrc=idx;_lli={df,ent,n:ent.length,nd};return _lli}
function vLocLineMatch(line){const raw=String(line||'').replace(/^\s*\(\s*\d{1,2}\s*\.[^)]*\)\s*/,'');const a=vitN(noAcc(raw)).split(/[^a-z0-9]+/).filter(w=>w&&!V_LSTOP.has(w));if(!a.length)return null;
  const I=vLocLineIdx();const idf=w=>Math.log((I.n+1)/((I.df.get(w)||0)+1));const q=[...new Set(a)];for(let i=0;i+1<a.length;i++){const b=a[i]+a[i+1];if(I.df.has(b)&&!q.includes(b))q.push(b)}
  const qw=q.map(w=>[w,idf(w)]);const qmax=a.filter((w,i,s)=>s.indexOf(w)===i).reduce((t,w)=>t+idf(w),0)||1;
  const pre=(set,w)=>{if(w.length<4||/^\d+$/.test(w))return false;for(const y of set)if((y.length>=4&&y.startsWith(w))||(y.length>=5&&w.startsWith(y)))return true;return false};
  const R=[];for(const e of I.ent){let sc=0,nm=0;for(const [w,f] of qw){if(e.N.has(w)){sc+=f*1.5;if(I.nd.has(w))nm+=f}else if(e.L.has(w)){const sb=e.S.has(w)&&(I.df.get(w)||0)<=3;sc+=sb?f*2:f;/* v145: khách lẻ (tên = địa chỉ) – chữ tên cửa hàng hiếm cũng được ưu tiên như tên khách */if(sb&&!e.N.size&&(I.df.get(w)||0)<=2)nm+=f}else if(pre(e.N,w)){sc+=f*1.2;if([...e.N].some(y=>I.nd.has(y)&&(y.startsWith(w)||w.startsWith(y))))nm+=f*.8}else if(pre(e.L,w))sc+=f*.8}if(sc>0)R.push({x:e.x,e,sc,nm,len:e.x.loc.length})}
  /* v60: có tên khách đặc trưng (Easymart…) → ưu tiên các điểm giao của đúng khách đó, rồi mới xét địa chỉ */
  R.sort((p,r)=>(r.nm>0)-(p.nm>0)||r.sc-p.sc||p.len-r.len);if(!R.length)return null;const top=R[0];const sec=R.find(y=>y.x.loc!==top.x.loc);const rel=top.sc/qmax;
  /* v136: tên cửa hàng trong tin nhắn KHÔNG có ở gợi ý đầu (vd "kmart" ≠ "tmart") → không chọn sẵn */const G=new Set(['sieu','thi','cua','hang','shop','store','mart','chung','toa','nha','ngo','ngach','kiot','quay','khu','dothi','kdt']);const ed1=(x,y)=>{if(x===y||Math.abs(x.length-y.length)>1)return false;let i=0,j=0,dd=0;while(i<x.length&&j<y.length){if(x[i]===y[j]){i++;j++;continue}if(++dd>1)return false;if(x.length>y.length)i++;else if(y.length>x.length)j++;else{i++;j++}}return dd+(x.length-i)+(y.length-j)<=1};
  const tw=[...top.e.N,...top.e.L];const hit=w=>top.e.N.has(w)||top.e.L.has(w)||pre(top.e.N,w)||pre(top.e.L,w);const miss=[...new Set(a.filter((w,i)=>w.length>=4&&!/\d/.test(w)&&!G.has(w)&&!hit(w)&&(i===0||tw.some(y=>y.length>=4&&ed1(w,y)))))];
  /* v140: gợi ý đầu THIẾU chữ của tin nhắn mà gợi ý khác có (vd tên cửa hàng khớp 1 khách, tên đường khớp khách khác) → không chọn sẵn */const hitE=(e,w)=>e.N.has(w)||e.L.has(w)||pre(e.N,w)||pre(e.L,w);const lack=[...new Set(a)].filter(w=>w.length>=3&&!/^\d+$/.test(w)&&!G.has(w)&&!hitE(top.e,w));const conf=lack.length&&R.slice(1,8).some(y=>y.x.loc!==top.x.loc&&lack.some(w=>hitE(y.e,w)));
  return {said:raw.trim(),list:R.slice(0,6).map(y=>({x:y.x,sc:y.sc})),sc:rel>=.5?1:rel,rel,miss,conf,sure:!miss.length&&!conf&&rel>=.9&&(!sec||top.sc>sec.sc*1.15)}}
const V_UN={kg:'ký',goi:'gói',hop:'hộp',qua:'quả',khay:'khay',thung:'thùng',tui:'túi',chai:'chai',lo:'lọ',hu:'hũ',nai:'nải',bo:'bó',cai:'cái',kien:'kiện',bao:'bao',cu:'củ',me:'mẹt',bat:'bát',cay:'cây',lon:'lon',set:'set',vi:'vỉ',mieng:'miếng',coc:'cốc'};
/* v51: ĐỌC ẢNH ĐƠN HÀNG ở mục Dán tin nhắn (ảnh chụp tin nhắn Zalo, giấy viết tay): AI máy chủ (Gemini, chung hạn mức chi phí với đọc phiếu) đọc ra khách + dòng hàng → đổi thành chữ → bộ phân tích tin nhắn */
function pickGallery(acc,cap){return new Promise(res=>{const inp=document.createElement('input');inp.type='file';inp.accept=acc==null?'image/*':acc;if(cap)inp.setAttribute('capture',cap);inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=()=>{const f=inp.files[0];inp.remove();res(f||null)};inp.click()})}
async function clipImage(){try{if(!navigator.clipboard||!navigator.clipboard.read)return null;const it=await navigator.clipboard.read();for(const x of it){const t=x.types.find(y=>/^image\//.test(y));if(t)return await x.getType(t)}}catch(e){}return null}
async function msgImgText(blob,box){let ph;try{ph=await compress(blob)}catch(e){box.innerHTML='<div class="alert r">Không đọc được ảnh này.</div>';return null}
  box.innerHTML=`<div class="vcTh"><img src="${ph}" alt="Ảnh đơn hàng"><div class="alert" id="vcImgSt">🤖 Đang đọc ảnh… (khoảng 5–15 giây)</div><button class="vcX" type="button" aria-label="Bỏ ảnh" onclick="this.closest('.vcTh').remove()">✕</button></div>`;const st=box.querySelector('#vcImgSt');
  if(!window.vibaAI){st.className='alert w';st.textContent='Máy chủ chưa bật đọc ảnh.';return null}
  const prods=sortedProducts().filter(p=>/^(HH|TP)/i.test(p.code)&&!PROD_HIDE.test(' '+noAcc(p.name)+' ')).slice(0,90).map(p=>p.code+'|'+p.name).join('\n');
  let r;try{r=await Promise.race([window.vibaAI.slipRead({image:ph,products:prods,kind:'msg'}),new Promise(res=>setTimeout(()=>res({skip:'timeout'}),40000))])}catch(e){r={skip:'conn'}}
  if(!r||!r.ok||!r.data){const why={nokey:'chưa cài mã AI',budget:'đã dùng hết hạn mức chi phí tháng',daily:'đã dùng hết hạn mức hôm nay',quota:'Google báo hết lượt',timeout:'mạng chậm',error:'AI báo lỗi',conn:'lỗi kết nối'}[r&&r.skip]||'AI không đọc được';
    st.className='alert w';st.textContent='Không đọc được ảnh ('+why+'). Gõ hoặc dán chữ vào ô.';return null}
  const a=r.data,L=[];if(a.customer)L.push(String(a.customer).replace(/\s+/g,' ').trim());
  for(const x of a.lines||[]){const q=toNum(x.qty);if(!(q>0))continue;const p=x.code&&findProd(String(x.code).trim());const nm=p?p.name:String(x.name||'').trim();if(!nm)continue;
    L.push(q+' '+(x.unit?String(x.unit).trim()+' ':'')+nm+(toNum(x.gift)>0?' tặng '+toNum(x.gift):''))}
  if(a.paid==='paid')L.push('đã thanh toán');
  st.className='alert g';st.innerHTML='✓ Đã đọc ảnh'+(a.unsure?' · <span class="tiny">chưa chắc: '+esc(a.unsure)+'</span>':'')+' – kiểm tra chữ trong ô rồi xem kết quả.';
  return L.join('\n')}
/* v53: Android (Chrome) gửi lại câu cộng dồn nhiều lần -> chỉ giữ bản dài nhất của mỗi đoạn */
function vDedup(a){const out=[];const k=t=>noAcc(t).replace(/[^a-z0-9]+/g,' ').trim();
  for(let t of a){t=String(t||'').trim();if(!t)continue;const last=out[out.length-1];if(last!=null){const kl=k(last),kt=k(t);if(kt.startsWith(kl)){out[out.length-1]=t;continue}if(kl.startsWith(kt)||kl.endsWith(kt))continue}out.push(t)}
  return out.join(' ')}
/* v54: ĐỌC ĐƠN BẰNG GIỌNG NÓI QUA AI – ghi âm ngay trên app (WAV 16kHz, chạy được cả iPhone và Android), gửi máy chủ cho Gemini chép lời.
   Gemini được dặn sẵn cách đọc kiểu Việt của tên chuỗi tiếng Anh (vin mát → Winmart, cốp → Co.op, ti mát → Tmart, e on → Aeon…) + danh sách khách/hàng hay gặp,
   nên không phụ thuộc bộ nghe của từng điện thoại. Lỗi / hết hạn mức AI → báo và cho dùng 🎤 bàn phím. */
let _vAR=null;
function vAiRecOK(){const s=ST();return !!(window.vibaAI&&navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&(window.AudioContext||window.webkitAudioContext))&&String(s.voiceAI??'1')!=='0'&&!(window._vAiOff&&Date.now()-window._vAiOff<6e5)}
function vAiStop(){if(_vAR){try{_vAR.cancel()}catch(e){}_vAR=null}}
/* v57: iPhone (Safari) – sau khi cấp micro, bộ xử lý âm thanh có lúc KHÔNG nhận được mẫu nào → app báo "Chưa nghe thấy gì".
   Ghi song song bằng MediaRecorder (audio/webm hoặc audio/mp4 tuỳ máy – đã thử Gemini nghe được cả 2) làm dự phòng; còn PCM thì gửi WAV như cũ. */
function vRecStart(){const AC=window.AudioContext||window.webkitAudioContext;const ac=new AC();try{if(ac.state!=='running')ac.resume()}catch(e){}
  return navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(st=>{
    try{if(ac.state!=='running')ac.resume()}catch(e){}
    const src=ac.createMediaStreamSource(st);const pr=ac.createScriptProcessor(4096,1,1);const buf=[];let n=0;const sr=ac.sampleRate;
    pr.onaudioprocess=e=>{const d=e.inputBuffer.getChannelData(0);buf.push(new Float32Array(d));n+=d.length};src.connect(pr);pr.connect(ac.destination);
    let mr=null;const ch=[];const t0=Date.now();
    try{if(window.MediaRecorder){const opt=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(t));
      mr=new MediaRecorder(st,opt?{mimeType:opt,audioBitsPerSecond:32000}:undefined);mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};mr.start(1000)}}catch(e){mr=null}
    let ended=false;const end=()=>{if(ended)return;ended=true;try{pr.disconnect();src.disconnect()}catch(e){}st.getTracks().forEach(t=>t.stop());try{ac.close()}catch(e){}};
    const pcmOK=()=>n>=sr*0.7;
    return {secs:()=>pcmOK()?n/sr:(mr?(Date.now()-t0)/1000:n/sr),
      cancel:()=>{try{if(mr&&mr.state!=='inactive')mr.stop()}catch(e){}end()},
      stop:()=>new Promise(res=>{const fin=()=>{end();if(pcmOK())return res(vWav16(buf,n,sr));if(!ch.length)return res('');
          const mt=String((mr&&mr.mimeType)||ch[0].type||'audio/mp4').split(';')[0]||'audio/mp4';const fr=new FileReader();
          fr.onload=()=>res(String(fr.result).replace(/^data:[^,]*?;base64,/,'data:'+mt+';base64,'));fr.onerror=()=>res('');fr.readAsDataURL(new Blob(ch,{type:mt}))};
        if(mr&&mr.state!=='inactive'){let done=false;const f1=()=>{if(!done){done=true;fin()}};mr.onstop=f1;setTimeout(f1,1500);try{mr.stop()}catch(e){f1()}}else fin()})}},e=>{try{ac.close()}catch(x){}throw e})}
function vWav16(buf,n,sr){const R2=16000,ratio=sr/R2,m=Math.floor(n/ratio);const all=new Float32Array(n);let o=0;for(const b of buf){all.set(b,o);o+=b.length}
  const pcm=new Int16Array(m);for(let i=0;i<m;i++){const a=Math.floor(i*ratio),b=Math.min(n,Math.max(a+1,Math.floor((i+1)*ratio)));let s=0;for(let j=a;j<b;j++)s+=all[j];pcm[i]=Math.max(-1,Math.min(1,s/(b-a)))*0x7fff}
  const bytes=new Uint8Array(44+m*2),dv=new DataView(bytes.buffer);const w=(p,t)=>{for(let i=0;i<t.length;i++)dv.setUint8(p+i,t.charCodeAt(i))};
  w(0,'RIFF');dv.setUint32(4,36+m*2,true);w(8,'WAVE');w(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,R2,true);dv.setUint32(28,R2*2,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);w(36,'data');dv.setUint32(40,m*2,true);
  bytes.set(new Uint8Array(pcm.buffer),44);let s='';for(let i=0;i<bytes.length;i+=0x8000)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));return 'data:audio/wav;base64,'+btoa(s)}
function vAiHints(){const h=[...new Set((R.orders||[]).slice(0,400).map(o=>String(o.address||o.custName||'').replace(/^\s*\([^)]*\)\s*/,'').split(/\s[-–]\s|,|\./)[0].trim()).filter(x=>x&&x.length<=40))].slice(0,150).join('; ');
  const p=sortedProducts().filter(p=>/^(HH|TP)/i.test(p.code)&&!PROD_HIDE.test(' '+noAcc(p.name)+' ')).slice(0,60).map(p=>p.name).join('; ');return {hints:h,products:p}}
function vAiMic(mic,T,Rb,show,fb){let on=false,timer=null,busy=false;const idle=t=>{mic.textContent=t||'🎤 Nói lại'};
  const go=()=>{if(busy)return;
    if(on){on=false;clearInterval(timer);const r=_vAR;_vAR=null;if(!r){idle();return}const secs=r.secs();
      if(secs<0.7){r.cancel();idle();Rb.innerHTML='<div class="alert w">Chưa nghe thấy gì, bấm 🎤 và nói lại.</div>';return}
      busy=true;mic.textContent='🤖 AI đang chép lời…';Rb.innerHTML='<div class="alert">🤖 AI đang chép lời (khoảng 2–4 giây)…</div>';
      Promise.race([r.stop().then(au=>au?window.vibaAI.slipRead(Object.assign({kind:'voice',audio:au},vAiHints())):{skip:'noaudio'}),new Promise(z=>setTimeout(()=>z({skip:'timeout'}),45000))]).catch(()=>({skip:'conn'})).then(res=>{busy=false;idle();
        if(res&&res.ok&&res.data&&String(res.data.text||'').trim()){const t=String(res.data.text).trim();T.value=(T.value.trim()?T.value.trim()+' ':'')+t;show()}
        else if(res&&res.ok){Rb.innerHTML='<div class="alert w">AI không nghe rõ lời, bấm 🎤 và nói lại to, rõ hơn.</div>'}
        else{const why={nokey:'chưa cài mã AI',budget:'hết hạn mức chi phí AI tháng',daily:'hết hạn mức AI hôm nay',quota:'Google báo hết lượt',timeout:'mạng chậm',error:'AI báo lỗi',conn:'lỗi kết nối',noaudio:'máy chưa ghi được âm thanh'}[res&&res.skip]||'AI không nghe được';
          if(fb){window._vAiOff=Date.now();fb();mic.textContent='🎤 Nói lại';Rb.innerHTML='<div class="alert w">AI tạm thời không chép được lời ('+esc(why)+'). Đã chuyển sang giọng nói của điện thoại: bấm 🎤 Nói lại để đọc lại đơn.</div>';return}
          Rb.innerHTML='<div class="alert w">Không chép được lời ('+esc(why)+'). Bấm 🎤 nói lại, hoặc bấm vào ô trên rồi dùng 🎤 của bàn phím điện thoại.</div>'}});return}
    Rb.innerHTML='';idle('⏳ Đang bật micro…');vRecStart().then(r=>{_vAR=r;on=true;const t0=Date.now();const tick=()=>{if(!on)return;const s=Math.floor((Date.now()-t0)/1000);mic.textContent='🔴 Đang ghi âm '+s+'s – nói xong bấm vào đây';if(s>=45)go()};tick();timer=setInterval(tick,500)},
      e=>{idle('🎤 Thử lại');Rb.innerHTML=permHTML('mic')+'<div class="tiny muted" style="margin-top:6px">Trong lúc chưa bật được micro: bấm vào ô trên rồi dùng 🎤 của bàn phím điện thoại.</div>'})};
  mic.onclick=go;go()}
function vUnitWarn(l,msg){const p=l.list&&l.list[0]&&l.list[0].p;if(!l.unit||!p||!p.unit)return '';if(vUnit(p.unit)===l.unit)return '';return '⚠️ '+(msg?'Tin nhắn':'Câu đọc')+' ghi “'+esc(V_UN[l.unit]||l.unit)+'”, hàng tính theo '+esc(p.unit)+' · '}
function voiceOrder(mode){const MSG=mode==='msg';const d=R.odraft||(R.odraft=newOrderDraft());const SR=MSG?null:(window.SpeechRecognition||window.webkitSpeechRecognition);let rec=null,on=false,P=null,base='',locC=[];const locOpts=()=>locC.map((x,i)=>`<option value="${i}">📍 ${esc(x.loc||'(chưa có địa điểm)')} — ${esc(x.c.name)}</option>`).join('')+'<option value="-1">— Không đổi khách —</option>';
  openSheet(MSG?'💬 Dán tin nhắn':'🎤 Đọc đơn',MSG?V_MSG:`<div class="tiny muted">Đọc <b>địa điểm giao</b> trước, rồi từng mặt hàng, ví dụ: “Giao VM Hà Đông, 10 gói bơ, 5 gói xoài, 20 quả chuối tiêu 170 gam, nem bùi 10 gói khuyến mại 1 gói, đã chuyển khoản, ghi chú giao trước 9 giờ”. Đọc “số + đơn vị + tên” hay “tên + số + đơn vị” đều được; nói rõ quy cách (300 gam, 1 ký…) nếu cùng loại có nhiều gói.</div>
   ${(SR||vAiRecOK())?'<button class="btn block" id="vcMic" style="font-size:16px;padding:14px">🔴 Đang nghe… (bấm để dừng)</button>':'<div class="alert w">Trình duyệt này chưa cho nhận giọng nói trực tiếp. Bấm vào ô dưới rồi bấm 🎤 trên bàn phím điện thoại để đọc.</div>'}
   <textarea id="vcT" rows="3" placeholder="Nội dung đọc sẽ hiện ở đây (có thể sửa hoặc gõ tay)"></textarea>
   <button class="btn block" id="vcGo">Phân tích</button><div id="vcR"></div>`,b=>{
    const T=b.querySelector('#vcT'),Rb=b.querySelector('#vcR'),mic=b.querySelector('#vcMic');
    /* v56: ô soạn tin kiểu ô chat (contenteditable) – chạm giữ → Dán được cả CHỮ và ẢNH (Zalo, Facebook…), 🎤 bàn phím đọc vào được */
    if(MSG){const box=b.querySelector('#vcImgBox');
      Object.defineProperty(T,'value',{get:()=>String(T.innerText||'').replace(/ /g,' ').replace(/\n{3,}/g,'\n\n').trim(),set:v=>{T.textContent=String(v||'');if(!T.textContent)T.innerHTML=''}});
      const run=async f=>{if(!f)return;if(!/^image\//.test(f.type||'')&&!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name||'')){box.innerHTML='<div class="alert w">Chỉ đọc được tệp ảnh (chụp màn hình, ảnh đơn, ảnh phiếu).</div>';return}
        const t=await msgImgText(f,box);if(t){T.value=(T.value?T.value+'\n':'')+t;show()}};
      const ins=t=>{T.focus();if(!document.execCommand||!document.execCommand('insertText',false,t)){T.textContent+=t}};
      T.addEventListener('paste',e=>{const cd=e.clipboardData;if(!cd)return;const f=[...(cd.items||[])].find(x=>x.kind==='file'&&/^image\//.test(x.type))||null;
        if(f){e.preventDefault();run(f.getAsFile());return}const t=cd.getData('text/plain');if(t){e.preventDefault();ins(t);setTimeout(()=>{if(T.value)show()},30)}});
      T.addEventListener('drop',e=>{const f=e.dataTransfer&&[...e.dataTransfer.files].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();run(f)}});
      /* bàn phím Android (Gboard, Samsung) chèn ảnh trực tiếp: lấy ảnh ra để AI đọc */
      T.addEventListener('beforeinput',e=>{const dt=e.dataTransfer;const f=dt&&[...(dt.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();run(f)}});
      new MutationObserver(()=>{T.querySelectorAll('img').forEach(im=>{const src=im.src;im.remove();if(src)fetch(src).then(r=>r.blob()).then(bl=>run(new File([bl],'anh.png',{type:bl.type||'image/png'}))).catch(()=>{box.innerHTML='<div class="alert w">Không lấy được ảnh vừa dán – bấm 📎 để chọn ảnh.</div>'})});if(!T.textContent.trim()&&!T.querySelector('img')&&T.innerHTML!=='')T.innerHTML=''}).observe(T,{childList:true,subtree:true});
      const att=b.querySelector('#vcAtt');att.onclick=()=>{const m=document.createElement('div');m.className='vcMenu';m.innerHTML='<div class="m"><button data-k="g">🖼️ Thư viện ảnh</button><button data-k="c">📷 Chụp ảnh</button><button data-k="f">📁 Chọn tệp</button><button data-k="x">Huỷ</button></div>';document.body.appendChild(m);
        m.onclick=e=>{const k=(e.target.closest('[data-k]')||{}).dataset?.k;if(!k&&e.target!==m)return;m.remove();
          if(k==='g')pickGallery('image/*').then(run);else if(k==='c')pickGallery('image/*','environment').then(run);else if(k==='f')pickGallery('').then(run)}};
      b.querySelector('#vcClr').onclick=()=>{T.value='';box.innerHTML='';Rb.innerHTML='';T.focus()};
      /* bật bàn phím ngay trong lượt bấm mở khung (iPhone chỉ cho bật bàn phím khi focus trong lượt chạm) */
      try{T.focus();const r=document.createRange();r.selectNodeContents(T);r.collapse(false);const sl=getSelection();sl.removeAllRanges();sl.addRange(r)}catch(e){}}
    const show=()=>{P=vParse(MSG?vMsgPrep(T.value):T.value);
      if(MSG&&_vMsgLine){const M=vLocLineMatch(_vMsgLine);if(M&&M.rel>=.5){P.loc=M;const lt=new Set(noAcc(_vMsgLine).split(/[^a-z0-9]+/).filter(Boolean));P.unknown=P.unknown.filter(u=>!noAcc(u).split(/[^a-z0-9]+/).filter(Boolean).every(w=>lt.has(w)||V_LSTOP.has(w)))}}
      const L=P.loc;
      locC=L?L.list.map(y=>y.x):[];const lMiss=L&&L.miss&&L.miss.length&&L.list.length?L.miss:null;const lConf=!lMiss&&L&&L.conf&&L.list.length>1;const locSel=`<select id="vcLoc">${lConf?'<option value="-1" selected>⚠️ Chọn đúng điểm giao – tin nhắn khớp nhiều nơi</option>':''}${lMiss?'<option value="-1" selected>⚠️ Chọn đúng điểm giao – không thấy “'+esc(lMiss.join(' '))+'”</option>':''}${locOpts()}</select><input id="vcLocQ" placeholder="🔍 Gõ tìm địa điểm giao khác…" autocomplete="off" style="margin-top:6px">`;
      Rb.innerHTML=`<div class="sec">Kết quả – kiểm tra trước khi điền</div><div class="stack">
       <label class="f">${L?(L.sure?'':'⚠️ ')+'Địa điểm giao <span class="tiny muted">('+(MSG?'tin nhắn':'nghe')+': “'+esc(L.said)+'”)</span>':'Địa điểm giao <span class="tiny muted">(không nghe thấy – giữ khách đang chọn, hoặc gõ tìm)</span>'}${locSel}</label>${lConf?'<div class="alert w">Tin nhắn có tên cửa hàng khớp một khách nhưng tên đường/địa chỉ khớp điểm giao khác – kiểm tra, <b>chọn đúng ở danh sách</b> (gợi ý đầu là cửa hàng khớp tên).</div>':''}${lMiss?'<div class="alert w">Tin nhắn ghi “<b>'+esc(lMiss.join(', '))+'</b>” nhưng không có điểm giao nào khớp tên này – kiểm tra lại tên cửa hàng, chọn đúng ở danh sách hoặc gõ tìm.</div>':''}${L&&!L.list.length?'<div class="alert w">Không tìm thấy địa điểm “'+esc(L.said)+'” – gõ tìm ở ô trên.</div>':''}
       ${P.lines.map((l,i)=>`<div class="card stack" style="gap:6px"><div class="tiny muted">${l.sure?'':'⚠️ Chưa chắc – kiểm tra · '}${vUnitWarn(l,MSG)}${MSG?'tin nhắn':'nghe'}: “${esc(l.said)}”${l.ret||(l.swap&&R.mode!=='ship')?' · <b>'+(l.swap&&R.mode!=='ship'?'hỗ trợ '+l.swap+' ':'')+(l.ret?'trả '+l.ret:'')+'</b>':''}</div>
         <select data-vp="${i}">${l.list.map(y=>`<option value="${esc(y.p.code)}">${esc(y.p.name)} (${esc(y.p.code)} · ${esc(y.p.unit||'')})</option>`).join('')}<option value="">— Bỏ dòng này —</option></select>
         <div class="row" style="gap:8px;padding:0"><label class="f grow">SL<input data-vq="${i}" inputmode="decimal" class="num" value="${l.qty}"></label>${R.mode==='ship'?`<label class="f grow">Hỗ trợ<input data-vs="${i}" inputmode="decimal" class="num" value="${toNum(l.swap)+toNum(l.promo)||0}"></label>`:`<label class="f grow">Tặng<input data-vk="${i}" inputmode="decimal" class="num" value="${l.promo||0}"></label>`}</div></div>`).join('')}
       ${P.unknown.length?`<div class="alert w">Chưa hiểu: ${P.unknown.map(x=>'“'+esc(x)+'”').join(', ')} – thêm tay nếu cần.</div>`:''}
       ${P.paid?'<div class="tiny">✓ Đánh dấu khách <b>đã thanh toán</b>'+(P.pm?' – '+PM_NAME[P.pm]:' (chọn hình thức ở đơn)')+'</div>':''}${P.note?`<div class="tiny">Ghi chú: ${esc(P.note)}</div>`:''}
       <button class="btn block pri" id="vcOk" ${L||P.lines.length?'':'disabled'}>Điền vào đơn</button><div class="tiny muted" style="text-align:center">Điền xong vẫn phải xem lại và bấm Gửi đơn hàng.</div></div>`;
      const lq=Rb.querySelector('#vcLoc'),lqi=Rb.querySelector('#vcLocQ');let lT;if(lqi)lqi.oninput=()=>{clearTimeout(lT);lT=setTimeout(()=>{const nq=noAcc(lqi.value);if(!nq)return;locC=locIndex().filter(x=>x.loc&&wMatch(x.n+' '+(x._cn||(x._cn=noAcc(x.c.name))),nq)).slice(0,30);lq.innerHTML=locOpts();const okb=Rb.querySelector('#vcOk');if(okb)okb.disabled=false},200)};
      const ok=Rb.querySelector('#vcOk');if(ok)ok.onclick=apply};
    const apply=()=>{const ls=Rb.querySelector('#vcLoc');if(ls&&+ls.value>=0&&locC[+ls.value]){const y=locC[+ls.value];d.cust=y.c.code;d.custName=y.c.name;d.address=y.loc||y.c.address||'';d.phone=y.c.phone||'';
        d.lines.forEach(l=>{const dp=defaultPrice(d.cust,l.code);l.listPrice=dp.p;l.price=dp.p;l.src=dp.src;l.g=1})}
      let n=0;P.lines.forEach((l,i)=>{const code=Rb.querySelector(`[data-vp="${i}"]`).value;if(!code)return;const p=findProd(code);if(!p)return;const vk=Rb.querySelector(`[data-vk="${i}"]`),vs=Rb.querySelector(`[data-vs="${i}"]`);const q=toNum(Rb.querySelector(`[data-vq="${i}"]`).value),k=vk?toNum(vk.value):0,sw=vs?toNum(vs.value):toNum(l.swap);if(!q&&!k&&!sw)return;
        const ex=d.lines.find(x=>x.code===p.code);if(ex){ex.qty=r3(toNum(ex.qty)+q);ex.gift=r3(toNum(ex.gift)+k);ex.swap=r3(toNum(ex.swap)+sw);ex.ret=r3(toNum(ex.ret)+toNum(l.ret))}
        else{const dp=defaultPrice(d.cust,p.code);d.lines.push({code:p.code,name:p.name,unit:p.unit,qty:q,promo:0,gift:k,swap:sw,ret:toNum(l.ret),price:dp.p,listPrice:dp.p,src:dp.src,g:1})}n++});
      if(P.paid){d.paid=true;if(P.pm)d.payMethod=P.pm}if(P.note)d.note=(d.note?d.note+'; ':'')+P.note;
      if(rec&&on)try{rec.abort()}catch(e){}closeSheet();render();toast('Đã điền '+n+' mặt hàng – kiểm tra rồi bấm Gửi đơn')};
    b.querySelector('#vcGo').onclick=show;const vp=b.querySelector('#vcPaste');if(vp)vp.onclick=async()=>{const im=await clipImage();if(im){const t=await msgImgText(im,b.querySelector('#vcImgBox'));if(t){T.value=t;show()}return}try{const t=await navigator.clipboard.readText();if(t&&t.trim()){T.value=t.trim();show();return}}catch(e){}T.focus();toast('Bấm giữ vào ô trống rồi chọn Dán')};
    const vi=b.querySelector('#vcImg');if(vi){const run=async f=>{if(!f)return;const t=await msgImgText(f,b.querySelector('#vcImgBox'));if(t){T.value=t;show()}};/* v52: mở thư viện ảnh NGAY trong lượt bấm (trước đây chờ đọc bộ nhớ tạm làm mất lượt bấm → phải bấm 2 lần) */vi.onclick=()=>{pickGallery().then(run)};
      T.addEventListener('paste',e=>{const f=[...((e.clipboardData&&e.clipboardData.items)||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();run(f.getAsFile())}})}
    const srOn=auto=>{rec=new SR();rec.lang='vi-VN';rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;try{if('phrases' in rec&&window.SpeechRecognitionPhrase)rec.phrases=['Aeon','Aeon Mall','MaxValu','Coopmart','Co.op Food','Tmart','Winmart','VM+','Ecomart','Leco Mart','BRG Mart','Hapro','PT Mart','Big C','Lotte','Mega Mart'].map(p=>new SpeechRecognitionPhrase(p,5))}catch(e){}
      rec.onresult=e=>{const a=[];for(let i=0;i<e.results.length;i++)a.push(e.results[i][0].transcript);T.value=(base+' '+vDedup(a)).trim()};
      rec.onend=()=>{on=false;mic.textContent='🎤 Nói lại';if(T.value.trim())show()};
      rec.onerror=e=>{on=false;mic.textContent='🎤 Nói lại';if(e.error==='not-allowed'||e.error==='service-not-allowed'||e.error==='audio-capture'){Rb.innerHTML=permHTML('mic')+'<button class="btn block pri" id="vcRetry" style="margin-top:8px">Thử lại</button><div class="tiny muted" style="margin-top:6px">Trong lúc chưa bật được: bấm vào ô trên rồi dùng 🎤 của bàn phím điện thoại.</div>';const r=Rb.querySelector('#vcRetry');if(r)r.onclick=()=>mic.onclick();return}
        Rb.innerHTML=`<div class="alert r">${e.error==='no-speech'?'Không nghe thấy tiếng nói, thử lại.':'Lỗi nhận giọng nói ('+esc(e.error)+'). Có thể dùng 🎤 của bàn phím.'}</div>`};
      permState('microphone').then(st=>{if(st==='denied'&&!on){Rb.innerHTML=permHTML('mic')+'<button class="btn block pri" id="vcRetry" style="margin-top:8px">Thử lại</button>';const r=Rb.querySelector('#vcRetry');if(r)r.onclick=()=>mic.onclick()}});
      mic.onclick=()=>{if(on){try{rec.stop()}catch(e){}return}base=T.value.trim();Rb.innerHTML='';try{rec.start();on=true;mic.textContent='🔴 Đang nghe… (bấm để dừng)'}catch(e){Rb.innerHTML='<div class="alert r">Không bật được micro.</div>'}};
      if(auto)mic.onclick()/* tự bật micro ngay khi mở khung (vẫn trong lượt bấm của người dùng) */};
    /* v54: AI quá tải/lỗi → tự chuyển sang giọng nói của điện thoại (10 phút) */
    if(mic&&vAiRecOK())vAiMic(mic,T,Rb,show,SR?()=>srOn(false):null);
    else if(mic)srOn(true);
    else setTimeout(()=>T.focus(),50)},{onClose:()=>{vAiStop();if(rec&&on)try{rec.abort()}catch(e){}}})}

/* v40: phí ship thu của khách = dòng hàng VT00003 "Phí Ship" (1 chuyến), không tính hoa hồng sale / lương ship */
const FEE_CODE='VT00003';const isFee=l=>!!l&&(l.fee||l.code===FEE_CODE||l.code==='CPVC 01');const feeOf=d=>Math.max(0,Math.round(toNum(d.shipFee)));
const supQ=d=>(d.lines||[]).reduce((s,l)=>s+toNum(l.swap)+toNum(l.bad)+toNum(l.ret),0);
/* v104: tách ảnh hỗ trợ / đổi lỗi / trả hàng – mỗi loại 1 mục ảnh riêng, bắt buộc khi có số lượng */
const PHK=[['sup','swap','Ảnh hàng hỗ trợ','#e67e22','#b35400','#fff5ea','Chụp rõ hàng hỗ trợ tại quầy/kệ của khách, thấy được số lượng.'],['bad','bad','Ảnh lỗi hàng hoá','#e74c3c','#c0392b','#fdecea','Chụp hàng lỗi thu về, thấy được số lượng.'],['tra','ret','Ảnh hàng trả','#8e44ad','#7d3c98','#f4ecf7','Chụp hàng khách trả lại, thấy được số lượng.']];
const phList=(d,k)=>d[k+'Photos']||(d[k+'Photos']=[]);
const phNeed=lines=>PHK.filter(x=>(lines||[]).some(l=>toNum(l[x[1]])>0));
const phMiss=(lines,d)=>phNeed(lines).filter(x=>!phList(d,x[0]).length).map(x=>x[2].toLowerCase());
function phCard(d,lines,id){return phNeed(lines).map(([k,f,t,c1,c2,bg,hint])=>{const P=phList(d,k),ok=P.length>0;let ps=photoStrip(P,true,k);if(P.length>=10)ps=ps.replace(/<button class="phadd"[\s\S]*?<\/button>/g,'');const ls=(lines||[]).filter(l=>toNum(l[f])>0);
  return `<div class="card stack" id="${id}-${k}" style="gap:8px;border:2px solid ${ok?'#27ae60':c1}"><div style="font-weight:800;color:${ok?'#1e8449':c2}">📸 ${t} (bắt buộc)${ok?' ✓':''}</div><div class="tiny" style="background:${bg};border-radius:10px;padding:7px 10px">${ls.map(l=>'• '+esc(l.name)+': <b>'+fmt(toNum(l[f]))+' '+esc(l.unit||'')+'</b>').join('<br>')}</div><div class="tiny muted">${hint}</div>${ps}${ok?`<div class="tiny" style="color:#1e8449;font-weight:600">✓ Đã có ${P.length} ảnh</div>`:`<div class="alert r" style="margin:0">Chưa có ${t.toLowerCase()} — chưa lưu được.</div>`}</div>`}).join('')}
function supCard(d){return phCard(d,d.lines,'oSup')}
/* v114: TẠO ĐƠN GIỐNG ĐƠN CŨ – chép khách, địa chỉ giao, mặt hàng, số lượng; giá theo bảng giá hiện hành; bỏ mặt hàng ngừng bán; không chép trả/hỗ trợ/đổi lỗi/tặng/ảnh/tiền thu */
const reoLines=o=>(o.lines||[]).filter(l=>!isFee(l)&&toNum(l.qty)>0);
function reoList(d){if(!d.cust||d.id)return[];const a=String(d.address||'').trim();const eq=o=>String(o.address||'').trim()===a?1:0;
  return R.orders.filter(o=>o.cust===d.cust&&o.status!=='cancel'&&reoLines(o).length).sort((x,y)=>(eq(y)-eq(x))||String(y.date||'').localeCompare(String(x.date||''))||(toNum(y.createdAt)||0)-(toNum(x.createdAt)||0)).slice(0,3)}
function reoFill(d,o,prevDraft){const prev=(d.lines||[]).map(l=>Object.assign({},l));d.cust=o.cust;d.custName=o.custName;if(o.address)d.address=o.address;if(o.phone)d.phone=o.phone;
  const L=[],skip=[],diff=[];for(const l of reoLines(o)){const q=toNum(l.qty);const p=findProd(l.code);if(!p||p.active===false){skip.push(l.name);continue}
    const ex=L.find(x=>x.code===p.code);if(ex){ex.qty=r3(toNum(ex.qty)+q);continue}
    const dp=defaultPrice(d.cust,p.code);const np=Math.round(toNum(dp.p)),old=Math.round(l.g?toNum(l.price):toNum(grossP(p.code,l.price)));if(old&&np!==old&&!diff.some(x=>x.n===p.name))diff.push({n:p.name,p:np,o:old});
    L.push({code:p.code,name:p.name,unit:p.unit,qty:r3(q),promo:0,swap:0,ret:0,price:dp.p,listPrice:dp.p,src:dp.src,g:1})}
  d.lines=L;d.reFrom={no:o.no,date:o.date,skip,diff,prev,prevDraft:prevDraft||null};return L.length}
function reoHtml(d){if(d.id)return'';const r=d.reFrom;
  if(r)return `<div class="alert b" style="font-size:14px">🔁 Đã chép mặt hàng theo đơn <b>${esc(r.no)} (${dm(r.date)})</b>. Giá theo bảng giá hiện hành. Kiểm tra số lượng rồi bấm Lưu. <a href="#" id="reoX" style="font-weight:700">Bỏ</a>${r.skip.length?`<div style="color:#b35400;margin-top:4px">⚠ Bỏ ${r.skip.length} mặt hàng ngừng bán: ${esc(r.skip.join(', '))}</div>`:''}${r.diff.length?`<div style="color:#b35400;margin-top:4px">Giá khác đơn cũ: ${r.diff.map(x=>esc(x.n)+' <b>'+fmt0(x.p)+'</b> (cũ '+fmt0(x.o)+')').join('; ')}</div>`:''}</div>`;
  const L=reoList(d);if(!L.length)return'';const a=String(d.address||'').trim();
  return `<div class="card" style="padding:12px 14px"><div style="font-weight:700">🔁 Đơn gần nhất của khách</div>${L.map((o,i)=>`<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-top:8px;${i?'border-top:1px solid var(--line);padding-top:8px':''}"><div class="tiny" style="min-width:0;flex:1"><b>${esc(o.no)} · ${dm(o.date)}</b> · ${vnd(orderTotal(o))}${o.address&&String(o.address).trim()!==a?'<br><span class="muted">📍 '+esc(o.address)+'</span>':''}<br><span class="muted">${esc(reoLines(o).map(l=>l.name+' ×'+fmt(l.qty)).join(', '))}</span></div><button class="btn sm ${i?'':'pri'}" data-reo="${esc(o.id)}" style="flex:none">Chép đơn này</button></div>`).join('')}</div>`}
function bindReo(d){$$('#view [data-reo]').forEach(b=>b.onclick=()=>{const o=R.orders.find(x=>x.id===b.dataset.reo);if(!o)return;if(!reoFill(d,o)){toast('Đơn này không còn mặt hàng nào đang bán.');return}render()});
  const x=$('#reoX');if(x)x.onclick=e=>{e.preventDefault();const r=d.reFrom;if(!r)return;if(r.prevDraft){R.odraft=r.prevDraft}else{d.lines=r.prev;delete d.reFrom}render()}}
function viewSaleNew(v){if(!R.odraft)R.odraft=newOrderDraft();const d=R.odraft;const c=d.cust?findCust(d.cust):null;
  const fee=feeOf(d);const total=orderTotal(d)+fee;const bal=stockMap();
  v.innerHTML=`<h1 class="big">${d.id?'Sửa đơn '+esc(d.no):R.mode==='ship'?'Đơn phát sinh':'Lên đơn'}</h1>${R.mode==='ship'&&!d.id?'<div class="alert" style="margin-bottom:10px">Đơn khách đặt thêm khi đang giao. Đơn ghi tên bạn là người tạo và người giao, đánh dấu <b>Phát sinh</b>.</div>':''}
  <div class="stack">
  ${R.mode==='ship'&&!d.id?`${d.slipPhotos&&d.slipPhotos.length?`<div><img id="oSlipImg" src="${d.slipPhotos[0].data}" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px;background:#fff;border:1px solid var(--line,#e3e8ef)"><div class="tiny muted" style="margin-top:4px">Ảnh phiếu lưu kèm đơn · bấm để xem to · <a href="#" id="oSlipX">bỏ ảnh</a></div><div class="tiny" style="margin-top:4px">🚚 Ship: <b>${esc(staffName(R.uid))}</b> · Ngày giao: <b>${dmy(d.slipDate||today())}</b> (ngày chụp phiếu)</div></div>${slipReadHtml(d)}`:''}`:''}
  <button class="btn block" id="oVoice" style="font-size:16px">🎤 Đọc đơn bằng giọng nói</button>
  <button class="btn block" id="oPaste" style="font-size:16px;border:2px solid var(--accent,#1b6aa5);color:var(--accent,#1b6aa5);font-weight:700">💬 Dán tin nhắn đơn hàng</button>
  <div class="group"><div class="row tap" id="oCust"><div class="grow">${c||d.custName?`<div class="t">${esc(c?c.name:d.custName)}</div><div class="s">${esc(d.address||'Chưa có địa chỉ giao')}${d.phone?' · '+esc(d.phone):''}</div>`:'<div class="t" style="color:var(--accent)">Chọn khách hàng</div><div class="s">Bấm để tìm hoặc thêm khách mới</div>'}</div><span class="chev">›</span></div></div>
  ${!d.id&&(R.mode==='sale'||R.mode==='admin')?shChip():''}${reoHtml(d)}
  ${isKL(d.cust)?klBox(d):d.cust?`<label class="f">Địa chỉ giao hàng${(c&&c.alt)?' <span class="tiny">(bấm để chọn điểm giao khác)</span>':''}<input id="oAddr" list="dlAddr" value="${esc(d.address)}" placeholder="Địa chỉ giao"></label><datalist id="dlAddr">${[c&&c.address,c&&c.billAddr,...String((c&&c.alt)||'').split('|')].map(x=>String(x||'').trim()).filter((x,i,a)=>x&&a.indexOf(x)===i).map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>`:''}
  ${d.cust&&!isKL(d.cust)&&RT().length?(()=>{const rid=routeOf(d),r=routeById(rid);return `<div class="tiny" style="color:var(--accent);margin-top:-4px">🛣️ ${r?'Tuyến: '+esc(r.name)+(r.ship?' — Ship '+esc(staffName(r.ship)):''):'Chưa xác định tuyến giao cho địa điểm này'}</div>`})():''}
  ${R.mode==='ship'?'':(()=>{const m=d.shipMode||'co';const sg=(k,t)=>`<button data-sm="${k}" class="${m===k?'on':''}">${t}</button>`;const rid=d.cust?routeOf(d):null,r=rid?routeById(rid):null;
    return `<div class="card stack" style="gap:10px" id="oShipMode"><div style="font-weight:700">🚚 Hình thức giao</div><div class="seg">${sg('co','Ship công ty')}${sg('book','Book ship')}${sg('kho','Bán tại kho')}</div>
    ${m==='co'?`<div class="tiny muted">Đơn vào <b>Cần giao</b> của ship tuyến${r?': <b>'+esc(r.name)+(r.ship?' – '+esc(staffName(r.ship)):'')+'</b>':''}.</div>`:''}
    ${m==='book'?`<div class="grid"><label class="f">Đơn vị ship<select id="oBkVia">${BOOK_VIA.map(x=>`<option ${d.bookVia===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label class="f">Cước công ty trả<input id="oBkCost" inputmode="numeric" class="num" value="${esc(d.bookCost)}" placeholder="0"></label></div>
      <label class="f">Mã vận đơn / SĐT tài xế<input id="oBkRef" value="${esc(d.bookRef)}" placeholder="Có thể nhập sau"></label><div class="tiny muted">Khách trả phí ship → nhập ở ô <b>Phí ship</b> bên dưới. Đơn không vào app ship tuyến; <b>thủ kho</b> xuất hàng cho đơn vị ship và bấm <b>Đã giao</b>.</div>`:''}
    ${m==='kho'?`<label class="f">Người đến lấy<input id="oPick" value="${esc(d.pickupBy)}" placeholder="Tên / SĐT (không bắt buộc)"></label><div class="tiny muted">Khách lấy hàng tại kho. Đơn hiện ở app <b>Thủ kho › Vận đơn</b>; thủ kho giao hàng, thu tiền và bấm <b>Đã giao</b>.</div>`:''}</div>`})()}
  ${R.mode==='ship'&&!d.id?'':(()=>{const t0=today(),t1=isoAdd(t0,1),dv=d.dlvDate||t1,cu=d._dlvPick||(dv!==t0&&dv!==t1);return `<div class="card stack" style="gap:10px"><div style="font-weight:700">📅 Ngày giao hàng</div><div class="seg"><button data-dd="0" class="${!cu&&dv===t0?'on':''}">Hôm nay</button><button data-dd="1" class="${!cu&&dv===t1?'on':''}">Ngày mai</button><button data-dd="x" class="${cu?'on':''}">Chọn ngày</button></div>${cu?`<input type="date" id="oDlv" value="${esc(dv)}">`:''}<div class="tiny muted">Giao <b style="color:var(--fg)">${wdName(dv)}, ${dmy(dv)}</b></div></div>`})()}
  <div class="sec" style="margin-bottom:0">Sản phẩm</div>
  <div class="list" id="oLines">${d.lines.map((l,i)=>lineCard(l,i,bal,{sup:R.mode==='ship'})).join('')}</div>
  <button class="btn" id="oAdd" ${d.cust?'':'disabled'}>${ICON.plus.replace('<svg','<svg width="18" height="18"')} Thêm sản phẩm</button>
  ${R.mode==='ship'&&!d.id&&supQ(d)>0?supCard(d):''}
  ${d.cust?'':'<div class="tiny muted" style="text-align:center">Chọn khách hàng trước để lấy đúng giá.</div>'}
  <div class="group"><div class="row" style="flex-direction:column;align-items:stretch;gap:8px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div><div style="font-weight:600">🚚 Phí ship</div><div class="tiny muted">Thu thêm của khách, cộng vào tổng đơn</div></div><input id="oFee" inputmode="numeric" class="num" style="width:120px;text-align:right" value="${fee?fee:''}" placeholder="0"></div><div class="seg">${[0,20000,30000,50000].map(x=>`<button data-fee="${x}" class="${fee===x?'on':''}">${x?fmt(x/1000)+'k':'Không'}</button>`).join('')}</div></div></div>
  <div class="sec" style="margin-bottom:0">Thanh toán</div>
  <div class="group"><div class="toggle"><div><div style="font-weight:600">Khách đã thanh toán</div><div class="tiny muted">${d.paid?'Đã thu tiền':'Chưa thu, ship sẽ thu khi giao'}</div></div><input type="checkbox" class="sw" id="oPaid" ${d.paid?'checked':''} aria-label="Đã thanh toán"></div>
   ${d.paid?`<div class="row" style="flex-direction:column;align-items:stretch;gap:10px"><label class="f">Số tiền đã thu<input id="oPaidAmt" inputmode="numeric" class="num" value="${esc(d.paidAmount===''?total:d.paidAmount)}"></label>${pmSeg(d.payMethod)}${pmPhotos(d.payMethod,d.payPhotos,'pay')}</div>`:''}</div>
  <label class="f">Ghi chú cho đơn<textarea id="oNote" rows="2" placeholder="VD: giao trước 9h">${esc(d.note)}</textarea></label>
  <div class="card"><div class="totalbar"><span class="muted">${d.lines.length} sản phẩm · ${fmt(sumL(d,'qty'))} SL${sumL(d,'gift')+sumL(d,'promo')?' · Tặng '+fmt(sumL(d,'gift')+sumL(d,'promo')):''}</span><span class="money">${vnd(total)}</span></div>${discBlock(d,total)}</div>
  <div id="oMsg">${d._err||''}</div>
  ${R.mode==='ship'&&!d.id?`<div class="group"><div class="toggle"><div><div style="font-weight:600">Đã giao cho khách luôn</div><div class="tiny muted">${d.delivered!==false?'Đơn lưu ở trạng thái Đã giao':'Đơn vào mục Cần giao của bạn để giao sau'}</div></div><input type="checkbox" class="sw" id="oDeliv" ${d.delivered!==false?'checked':''} aria-label="Đã giao luôn"></div></div>`:''}
  <button class="btn block pri" id="oSave" ${R.mode==='ship'&&!d.id&&supQ(d)>0&&phMiss(d.lines,d).length?'style="opacity:.45"':''}>${d.id?'Lưu thay đổi':R.mode==='ship'?'Lưu đơn phát sinh':'Gửi đơn hàng'}</button>
  ${d.id||d.lines.length||d.cust?'<button class="btn block" id="oReset">'+(d.id?'Hủy sửa':'Làm lại từ đầu')+'</button>':''}
  </div>`;
  $('#oVoice').onclick=()=>voiceOrder();const opb=$('#oPaste');if(opb)opb.onclick=()=>voiceOrder('msg');const slb=$('#oSlip');if(slb)slb.onclick=()=>slipFlow(d);const sli=$('#oSlipImg');if(sli)sli.onclick=()=>openSheet('Ảnh phiếu',`<img src="${sli.src}" style="width:100%">`);const slx=$('#oSlipX');if(slx)slx.onclick=e=>{e.preventDefault();d.slipPhotos=[];d._slipGeo=null;d.slipRead=null;d.slipDate=null;render()};$$('#view [data-sro]').forEach(el=>el.onchange=()=>{d.slipRead.rows[+el.dataset.sro].on=el.checked});$$('#view [data-srq]').forEach(el=>el.oninput=()=>{d.slipRead.rows[+el.dataset.srq].qty=el.value});const sla=$('#oSlipAdd');if(sla)sla.onclick=()=>slipAdd(d);
  $$('#view [data-dd]').forEach(x=>x.onclick=()=>{const t0=today();if(x.dataset.dd==='x'){d._dlvPick=true}else{d._dlvPick=false;d.dlvDate=isoAdd(t0,+x.dataset.dd)}render()});
  const dlv0=$('#oDlv');if(dlv0)dlv0.onchange=()=>{if(dlv0.value){d.dlvDate=dlv0.value;render()}};
  $('#oCust').onclick=()=>pickCustomer((cu,addr)=>{if(!cu)return;delete d.reFrom;d.cust=cu.code;d.custName=cu.name;d.address=addr||cu.address||'';d.phone=cu.phone||'';d.lines.forEach(l=>{const dp=defaultPrice(cu.code,l.code);l.listPrice=dp.p;l.price=dp.p;l.src=dp.src;l.g=1});render()});
  const a=$('#oAddr');if(a)a.oninput=()=>d.address=a.value;{const kl=$('#oKl');if(kl)kl.oninput=()=>{d.klNote=kl.value;const e=$('#oKlPh');if(e)e.innerHTML=klPhTxt(klPhone(kl.value))};const kr=$('#oKlRt');if(kr)kr.onchange=()=>{d.klRt=kr.value}}
  $$('#view [data-sm]').forEach(x=>x.onclick=()=>{d.shipMode=x.dataset.sm;render()});{const a1=$('#oBkVia');if(a1)a1.onchange=()=>d.bookVia=a1.value;const a2=$('#oBkCost');if(a2)a2.oninput=()=>d.bookCost=a2.value;const a3=$('#oBkRef');if(a3)a3.oninput=()=>d.bookRef=a3.value;const a4=$('#oPick');if(a4)a4.oninput=()=>d.pickupBy=a4.value}
  $('#oAdd').onclick=()=>pickProduct(d.cust,p=>{if(!p)return;const ex=d.lines.find(l=>l.code===p.code);if(ex){ex.qty=r3(toNum(ex.qty)+1)}else{const dp=defaultPrice(d.cust,p.code);d.lines.push({code:p.code,name:p.name,unit:p.unit,qty:1,promo:0,swap:0,ret:0,price:dp.p,listPrice:dp.p,src:dp.src,g:1})}render()});
  bindLineCards(v,d,()=>render());
  $('#oPaid').onchange=e=>{d.paid=e.target.checked;render()};$$('#view [data-fee]').forEach(x=>x.onclick=()=>{d.shipFee=+x.dataset.fee;render()});const fe=$('#oFee');if(fe){fe.oninput=()=>{d.shipFee=fe.value};fe.onchange=()=>{d.shipFee=feeOf(d);render()}}$$('#view [data-pm]').forEach(x=>x.onclick=()=>{d.payMethod=x.dataset.pm;render()});
  const pa=$('#oPaidAmt');if(pa)pa.oninput=()=>d.paidAmount=pa.value;
  $('#oNote').oninput=e=>d.note=e.target.value;
  bindPhotos(v,k=>['sup','bad','tra'].includes(k)?phList(d,k):d.payPhotos,()=>render());
  const dlv=$('#oDeliv');if(dlv)dlv.onchange=e=>{d.delivered=e.target.checked;render()};
  bindReo(d);$('#oSave').onclick=saveOrder;const rs=$('#oReset');if(rs)rs.onclick=()=>{R.odraft=newOrderDraft();render()}}
function lineCard(l,i,bal,opt){opt=opt||{};const edited=l.listPrice!=null&&toNum(l.price)!==toNum(l.listPrice);const more=opt.sup||opt.more||l._more||(toNum(l.promo)||(!opt.sup&&toNum(l.swap))||toNum(l.ret)||toNum(l.disc)||toNum(l.gift)||(!opt.sup&&toNum(l.bad)));const dsc=toNum(l.disc),gf=toNum(l.gift),nq=Math.max(0,toNum(l.qty)-toNum(l.ret));const t=bal?bal.get(l.code):null;
  return `<div class="line" data-li="${i}"><div class="top"><div class="nm">${esc(l.name)}${l.extra?' <span class="chip g" style="font-size:11px">THÊM KHI GIAO</span>':''}<div class="tiny muted" style="font-weight:500">${esc(l.code)} · ${esc(l.unit)}${l.extra?' · không có trên đơn':''}${t!=null?' · tồn kho '+fmt(t):''}</div></div><button class="btn sm danger" data-ldel="${i}" aria-label="Bỏ sản phẩm">Bỏ</button></div>
   <div class="grid"><label class="f">${opt.qtyLabel||'Số lượng'}<div class="step"><button data-lstep="${i}:-1" aria-label="Giảm">−</button><input id="l${i}_qty" inputmode="decimal" value="${esc(l.qty)}"><button data-lstep="${i}:1" aria-label="Tăng">+</button></div></label>
   ${opt.sup?`<label class="f">Hỗ trợ<input id="l${i}_swap" inputmode="decimal" class="num" value="${esc(fmt0(l.swap))}" placeholder="0"></label></div><div class="grid">`:''}<label class="f"><span>Đơn giá ${edited?'<span class="edited">· đã sửa</span>':''}</span><input id="l${i}_price" inputmode="numeric" class="num" value="${esc(l.price)}"></label></div>
   ${l.listPrice!=null?`<div class="pricehint">${esc(l.src||'Giá mặc định')}: ${vnd(l.listPrice)}${edited?` · <a href="#" data-lreset="${i}" style="color:var(--accent)">Về giá mặc định</a>`:''}</div>`:''}
   ${more?`<div class="grid"><label class="f">Khuyến mại (%)<input id="l${i}_disc" inputmode="decimal" class="num" value="${esc(fmt0(l.disc))}" placeholder="0"></label><label class="f">Hàng tặng<input id="l${i}_gift" inputmode="decimal" class="num" value="${esc(fmt0(l.gift))}" placeholder="0"></label></div>
   ${toNum(l.promo)?`<label class="f">Khuyến mại theo số lượng (đơn cũ)<input id="l${i}_promo" inputmode="decimal" class="num" value="${esc(fmt0(l.promo))}"></label>`:''}
   <div class="grid">${opt.sup?'':`<label class="f">Hỗ trợ<input id="l${i}_swap" inputmode="decimal" class="num" value="${esc(fmt0(l.swap))}" placeholder="0"></label>`}<label class="f">Trả hàng<input id="l${i}_ret" inputmode="decimal" class="num" value="${esc(fmt0(l.ret))}" placeholder="0"></label><label class="f">Lỗi hàng hoá<input id="l${i}_bad" inputmode="decimal" class="num" value="${esc(fmt0(l.bad))}" placeholder="0"></label></div>
   ${dsc||gf?`<div class="pricehint" style="background:rgba(47,134,200,.10);padding:8px 10px;border-radius:10px;line-height:1.5">${dsc?`Giá sau khuyến mại: ${fmt(toNum(l.price))} × (1 − ${fmt(dsc)}%) = <b>${vnd(unitNet(l))}</b>`:''}${dsc&&gf?'<br>':''}${gf?`Hàng tặng ${fmt(gf)} ${esc(l.unit||'')}: giá 0đ, không tính tiền`:''}</div>`:''}`
   :`<button class="btn sm" data-lmore="${i}" style="align-self:flex-start">+ Khuyến mại % / Hàng tặng / ${opt.sup?'Trả hàng':'Hỗ trợ / Trả'}</button>`}
   <div class="hrow"><span class="tiny muted">Thành tiền${dsc&&nq?' · '+fmt(nq)+' × '+fmt(unitNet(l)):''}</span><span class="money right">${vnd(lineAmt(l))}</span></div></div>`}
function slipReadHtml(d){const S=d.slipRead;if(!S||S.st==='added')return '';
  if(S.st==='run')return S.ai?'<div class="alert">🤖 AI đang đọc phiếu…</div>':'<div class="alert">🔎 Đang đọc số lượng trên phiếu…</div>';
  if(S.st==='fail')return `<div class="alert w">Chưa đọc được số trên phiếu${S.msg?' ('+esc(S.msg)+')':''}. Chụp lại thẳng, đủ sáng, thấy hết bảng – hoặc nhập tay.</div>`;
  const skipN=S.aiSkip?`<div class="tiny muted">AI tạm không dùng (${esc(S.aiSkip)}) – app tự đọc số lượng, dễ sai: so từng số với ảnh, sửa rồi tick chọn dòng đúng.</div>`:'';
  if(!S.rows.length)return skipN+'<div class="alert w">Không thấy số lượng nào trên phiếu. Kiểm tra lại ảnh hoặc nhập tay.</div>';
  const pay=S.pay?`<div class="row"><div class="grow"><div class="s">Thanh toán trên phiếu</div><div class="t" style="font-size:15px">${S.pay.paid==='paid'?'✅ Đã thanh toán'+(S.pay.amount?' · '+vnd(S.pay.amount):''):S.pay.paid==='unpaid'?'Chưa thanh toán':'Không rõ'}${S.pay.total?' · Tổng phiếu '+vnd(S.pay.total):''}</div></div></div>`:'';
  return skipN+`<div class="group"><div class="row"><div class="grow"><div class="t">${S.ai?'🤖 AI đọc từ phiếu':'Số lượng đọc từ phiếu'}</div><div class="s">So với ảnh, sửa nếu sai · ô vàng = chưa chắc${S.slipNo?' · Phiếu '+esc(S.slipNo):''}</div></div></div>${S.unsure?`<div class="row"><div class="grow s" style="color:#8a5a00">⚠ Chưa chắc: ${esc(S.unsure)}</div></div>`:''}
  ${S.rows.map((x,i)=>`<div class="row" style="gap:8px"><input type="checkbox" data-sro="${i}" ${x.on?'checked':''} style="width:22px;height:22px">${x.img?`<img src="${x.img}" style="height:44px;max-width:110px;border-radius:6px;border:1px solid var(--line,#e3e8ef)">`:''}<div class="grow"><div class="t" style="font-size:14px">${esc(x.name)}</div><div class="s">Phiếu: ${esc(x.form)}${x.code?'':' · chưa gắn mã hàng'}${x.price&&x.code?(()=>{const dp=defaultPrice(d.cust,x.code).p;return ' · giá phiếu '+vnd(x.price)+(dp&&Math.abs(dp-x.price)>=500?' ≠ app '+vnd(dp):'')})():''}</div></div><input inputmode="decimal" data-srq="${i}" value="${esc(String(x.qty))}" style="width:64px;font-size:17px;font-weight:700;text-align:center;border-radius:10px;padding:6px;border:1.5px solid ${x.conf<0.8?'#e0a100;background:#fff8e1':'var(--line,#cfd8e3)'}"></div>`).join('')}
  ${pay}<div class="row"><button class="btn block pri" id="oSlipAdd" style="margin:0">➕ Thêm vào đơn</button></div></div>`}
function bindLineCards(root,d,rerender,moreKey){
  $$('[data-ldel]',root).forEach(b=>b.onclick=()=>{d.lines.splice(+b.dataset.ldel,1);rerender()});
  $$('[data-lstep]',root).forEach(b=>b.onclick=()=>{const [i,s]=b.dataset.lstep.split(':');const l=d.lines[+i];l.qty=Math.max(0,r3(toNum(l.qty)+(+s)));rerender()});
  $$('[data-lmore]',root).forEach(b=>b.onclick=()=>{d.lines[+b.dataset.lmore]._more=1;rerender()});
  $$('[data-lreset]',root).forEach(b=>b.onclick=e=>{e.preventDefault();const l=d.lines[+b.dataset.lreset];l.price=l.listPrice;rerender()});
  d.lines.forEach((l,i)=>{['qty','price','promo','swap','ret','disc','gift','bad'].forEach(k=>{const e=root.querySelector(`#l${i}_${k}`);if(!e)return;e.oninput=()=>{l[k]=k==='price'?Math.round(toNum(e.value)):e.value;};e.onchange=()=>{l[k]=k==='price'?Math.round(toNum(e.value)):r3(toNum(e.value));rerender()}})});
}
async function saveOrder(){const d=R.odraft,msg=$('#oMsg');d._err='';const err=t=>msg.innerHTML='<div class="alert r">'+t+'</div>';msg.innerHTML='';
  if(!d.cust)return err('Chưa chọn khách hàng.');
  if(isKL(d.cust)){const t=String(d.klNote||'').trim().replace(/\s+/g,' ');if(!t)return err('Khách lẻ: ghi 1 dòng tên / SĐT / địa chỉ khách.');const ph=klPhone(t);let rc='';if(R.mode==='ship'&&!d.id){const r=routeById(myRoutes()[0]);rc=r&&(r.codes||[])[0]||''}else{const r=routeById(d.klRt);if(!r)return err('Khách lẻ: chọn tuyến giao.');rc=(r.codes||[])[0]||''}
    if(R.mode==='ship'&&!d.id&&d.delivered!==false&&!d.paid&&!ph)return err('Đơn khách lẻ chưa thu tiền: ghi SĐT khách vào dòng ghi chú để còn đòi nợ.');d.custName='Khách lẻ – '+t;d.phone=ph;d.address=(rc?'('+rc+') ':'')+t}
  const lines=d.lines.map(l=>({code:l.code,name:l.name,unit:l.unit,qty:r3(toNum(l.qty)),promo:r3(toNum(l.promo)),gift:r3(toNum(l.gift)),disc:Math.min(100,Math.max(0,r3(toNum(l.disc)))),g:l.g?1:0,swap:r3(toNum(l.swap)),bad:r3(toNum(l.bad)),ret:r3(toNum(l.ret)),price:Math.round(toNum(l.price)),listPrice:l.listPrice==null?null:Math.round(toNum(l.listPrice))})).filter(l=>l.qty>0||l.promo>0||l.gift>0||l.swap>0||l.bad>0||l.ret>0);
  if(!lines.length)return err('Đơn chưa có sản phẩm nào có số lượng.');
  {const fee=feeOf(d);if(fee>0){const fp=findProd(FEE_CODE);lines.push({code:FEE_CODE,name:fp?fp.name:'Phí Ship',unit:fp?fp.unit:'chuyến',qty:1,promo:0,gift:0,disc:0,g:1,swap:0,ret:0,price:fee,listPrice:fee,fee:1})}}
  /* v105: cho phép trả nhiều hơn số bán (hàng trả lô cũ) */
  const zero=lines.find(l=>l.qty>0&&!l.price);if(zero&&!d._zeroOk){d._zeroOk=true;return msg.innerHTML=`<div class="alert w">${esc(zero.name)} đang có đơn giá 0đ. Bấm Gửi lần nữa nếu đúng là hàng không tính tiền.</div>`}
  if(d.paid){const e2=pmCheck(d.payMethod,d.payPhotos);if(e2)return err(e2)}
  if(R.mode==='ship'&&!d.id&&phMiss(lines,d).length){const sc=$('[id^="oSup-"]');if(sc)sc.scrollIntoView({block:'center'});return err('Bắt buộc chụp: '+phMiss(lines,d).join(', ')+'.')}
  if(!d.id&&R.mode!=='ship'&&(d.dlvDate||'')<today())return err('Ngày giao không được trước hôm nay.');
  const btn=$('#oSave');btn.disabled=true;
  const total=lines.reduce((s,l)=>s+lineAmt(l),0);const base={cust:d.cust,custName:d.custName,address:d.address.trim(),phone:d.phone,lines,note:d.note.trim(),total,
      paid:!!d.paid,paidAmount:d.paid?Math.round(d.paidAmount===''?total:toNum(d.paidAmount)):0,paidBy:d.paid?(R.mode==='ship'?'ship':'sale'):null,payMethod:d.paid?d.payMethod:null,dlvDate:(R.mode==='ship'&&!d.id)?(d.slipDate||today()):(d.dlvDate||isoAdd(today(),1))};
  if(isKL(d.cust))base.kl=String(d.klNote||'').trim();if(R.mode!=='ship'||d.id){const sm=d.shipMode||'co';base.shipMode=sm;base.book=sm==='book'?{via:d.bookVia||'',cost:Math.round(toNum(d.bookCost))||0,ref:String(d.bookRef||'').trim()}:null;base.pickupBy=sm==='kho'?String(d.pickupBy||'').trim():''}
  if(d.id){const o=R.orders.find(x=>x.id===d.id);if(!o||o.status!=='new'){btn.disabled=false;return err('Đơn đã được nhận giao, không sửa được nữa.')}}
  /* GỬI NỀN: màn hình chuyển ngay, đơn hiện ngay trong danh sách; máy chủ ghi phía sau. Lỗi mạng → trả lại đơn nháp để bấm Gửi lại. */
  const mode=R.mode,wasShip=mode==='ship',arise=wasShip&&!d.id,dv=arise&&d.delivered!==false;const offD=!arise&&offRoute(base),offAt=(()=>{const dd=base.dlvDate||d.date;return !dd||dd===today()?Date.now():new Date(dd+'T12:00:00').getTime()})();
  let __n0=null,__fno=null;const jobs=[];const pre=(list,oid,kd)=>list.map(p=>{if(p.id)return p.id;kd=kd||'pay';const id=oid+'-'+kd+'-'+uidShort();jobs.push(()=>R.db.doc('photos/'+id).set({data:p.data,orderId:(__fno&&oid===__n0)?__fno:oid,kind:kd,by:R.uid,at:Date.now()}).then(()=>R.photoCache.set(id,p.data)));return id});
  R.odraft=newOrderDraft();R.tab=wasShip?(dv||d.id?'done':'todo'):'orders';render();toast(d.id?'Đang lưu đơn…':'Đang gửi đơn…');
  (async()=>{try{
    if(d.id){base.payPhotos=pre(d.payPhotos,d.id);await Promise.all(jobs.map(f=>f()));await R.db.doc('orders/'+d.id).update(Object.assign(base,{updatedAt:Date.now(),updatedBy:R.uid},offD?{status:'done',doneAt:offAt}:{}));toast('✓ Đã lưu đơn '+(d.no||''))}
    else{let no=nextNo('DH',d.date,R.orders);__n0=no;base.payPhotos=pre(d.payPhotos,no);if(d.slipPhotos&&d.slipPhotos.length)base.slipPhotos=pre(d.slipPhotos,no,'slip');if(arise){['sup','bad','tra'].forEach(k=>{const L=d[k+'Photos'];if(L&&L.length)base[k+'Photos']=pre(L,no,k)})}const now=Date.now();
      const mk=async()=>{for(let k=0;k<40;k++){while(R.orders.some(o=>o.id===no))no=bumpNo(no);
          try{await R.db.doc('orders/'+no).create(Object.assign({},base,{no,date:d.date,saleId:R.uid,status:arise?(dv?'done':'shipping'):(offD?'done':'new'),shipId:arise?R.uid:null,outside:false,retPhotos:[],createdAt:now},base.paid?{paidAt:now}:{},arise?Object.assign({arising:true,saleLines:lines,shipAt:now},(w=>w?{ownerSale:w}:{})(pickOwner(csOf(d.cust,base.address)))):{},dv?{doneAt:now}:{},offD?{doneAt:offAt}:{}));return}
          catch(e){if(e.code==='queued')throw e;if(e.code==='exists'){const g0=await R.db.doc('orders/'+no).get().catch(()=>null);const y0=g0&&g0.data();if(y0&&y0.createdAt===now&&y0.saleId===R.uid)return;no=bumpNo(no);continue}
            /* v66: mất phản hồi nhưng máy chủ có thể đã ghi xong → kiểm tra trước khi báo lỗi (tránh ship bấm gửi lại thành đơn trùng) */
            for(let t=0;t<3;t++){try{const g=await R.db.doc('orders/'+no).get();const y=g.data();if(y&&y.createdAt===now&&y.saleId===R.uid)return;if(!y)break}catch(_){await new Promise(r=>setTimeout(r,1500))}}throw e}}throw{message:'không cấp được số đơn'}};
      /* v104: gửi ảnh SAU khi đơn đã lưu (máy chủ đọc được tên khách, đúng số đơn) */let mkErr=null;try{await mk()}catch(e0){mkErr=e0}__fno=no;const pj=Promise.all(jobs.map(f=>f().then(()=>0,()=>1)));if(mkErr)throw mkErr;const pf=(await pj).reduce((a,b)=>a+b,0);if(pf)setTimeout(()=>toast('⚠ Đơn '+no+' đã gửi nhưng '+pf+' ảnh chưa gửi được – mở đơn để thêm lại ảnh'),2600);if(dv){(d._slipGeo?Promise.resolve(d._slipGeo):geoSoft()).then(c=>learnLoc(base,c)).catch(()=>{})}toast((arise?'✓ Đã lưu đơn phát sinh ':'✓ Đã gửi đơn ')+no);if(!arise&&!base.paid&&qrCust(base))qrAfter(no)}
  }catch(e){if(e.code==='queued'){render();toast('⏳ Mạng yếu: đơn '+String(e.path||'').replace('orders/','')+' CHƯA ĐỒNG BỘ – đã giữ trên máy, app tự gửi lại');return}R.odraft=d;R.mode=mode;R.tab='new';render();d._err='<div class="alert r">'+(e.code==='invalid_argument'?'Bạn không có quyền ghi dữ liệu.':e.code==='quota_exceeded'?'Kho dữ liệu đầy, báo quản lý.':'Chưa gửi được (mạng yếu?): '+esc(e.message||e.code||'lỗi')+'. Đơn vẫn còn đây – bấm Gửi lại.')+'</div>';render();toast('⚠ Chưa gửi được đơn')}})()}

/* ================= DANH SÁCH ĐƠN (dùng chung) ================= */
/* v74: sale phụ trách khách (config/custSale, máy chủ cập nhật 6h sáng từ sheet "Danh sách khách hàng") */
/* v76: khách chuỗi (1 mã công ty, nhiều cửa hàng, mỗi cửa hàng 1 sale) → ghép theo địa điểm giao */
const csNorm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/\s+/g,' ').trim().replace(/^\([^)]*\)\s*/,'').slice(0,120);
const csTok=s=>s.split(/[^a-z0-9]+/).filter(x=>x.length>1);
function csPt(P,addr){const a=csNorm(addr);if(!a)return null;const f=P.find(x=>x[0]===a);if(f)return f[1]||null;
  const pre=P.filter(x=>Math.min(x[0].length,a.length)>=12&&(x[0].startsWith(a)||a.startsWith(x[0])));if(pre.length)return pre.every(x=>x[1]===pre[0][1])?(pre[0][1]||null):null;
  const ta=new Set(csTok(a));if(!ta.size)return null;const sc=new Map();
  for(const x of P){const sb=new Set(csTok(x[0]));if(!sb.size)continue;let i=0;sb.forEach(t=>{if(ta.has(t))i++});const v=i/(ta.size+sb.size-i);if(v>(sc.get(x[1])||0))sc.set(x[1],v)}
  const r=[...sc.entries()].sort((p,q)=>q[1]-p[1]);return r.length&&r[0][1]>=0.6&&(r.length<2||r[0][1]-r[1][1]>=0.15)?(r[0][0]||null):null}
const csOf=(code,addr)=>{if(!code)return null;const c=String(code).trim();if(R.csPts&&R.csPts.has(c)){const k=csPt(R.csPts.get(c),addr);return k?k.split(','):null}return R.custSale?R.custSale.get(c)||null:null};
/* 1 sale có thể có nhiều tài khoản cùng tên → danh sách uid */
const sameAs=u=>(R.csGroup&&R.csGroup.get(u))||[u];
const ownerSaleOf=o=>{if(o.ownerSale)return sameAs(o.ownerSale);if(o.arising)return csOf(o.cust,o.address);const w=saleOf(o);return w&&w!==o.saleId&&w!==CO_SALE?sameAs(w):null};
/* ship tạo đơn phát sinh: chọn tài khoản sale đang dùng nhiều nhất (nhiều đơn nhất) */
const pickOwner=L=>{if(!L||!L.length||L.includes(R.uid))return null;if(L.length===1)return L[0];const n=u=>R.orders.reduce((a,o)=>a+(o.saleId===u?1:0),0);return L.slice().sort((a,b)=>n(b)-n(a))[0]};
/* doanh số: đơn phát sinh có ghi sale phụ trách (từ v74) tính cho sale đó, còn lại theo người lên đơn */
/* v129: đơn do Quản lý / Kế toán / Hải Yến (tài khoản quản lý) / AI / ship lên từ 01/11/2026 → tính cho sale phụ trách khách (theo danh mục khách – địa chỉ giao); khách chưa gán sale → 'co' = Sale công ty */
const CO_SALE='co',SO_FROM='2026-11-01';const _soC=new WeakMap();
const saleOf=o=>{if(!o)return null;if(o.ownerSale)return o.ownerSale;const u=o.saleId;const s=R.staff.get(u);if(s&&s.role==='sale')return u;if(String(o.date||'')<SO_FROM)return u;if(_soC.has(o))return _soC.get(o);const L=((typeof csOf==='function'&&csOf(o.cust,o.address))||[]).filter(x=>{const y=R.staff.get(x);return y&&y.active!==false});const r=L.includes(u)?u:(L[0]||CO_SALE);if(R.custSale&&R.custSale.size&&R.staff.size)_soC.set(o,r);return r};
const psList=()=>R.orders.filter(o=>o.saleId!==R.uid&&(o.arising||o.ownerSale||saleOf(o)!==o.saleId)&&(ownerSaleOf(o)||[]).includes(R.uid));
const psDay=o=>o.doneAt?isoOf(new Date(toNum(o.doneAt))):o.date;
function psSeenGet(){let v=null;try{v=localStorage.getItem('viba.psSeen.'+R.uid)}catch(e){}if(v==null){const d=new Date();d.setHours(0,0,0,0);v=String(d.getTime());try{localStorage.setItem('viba.psSeen.'+R.uid,v)}catch(e){}}return +v||0}
function psUnseen(){if(R.mode!=='sale')return 0;const L=psList();const seen=psSeenGet();
  if(R.tab==='orders'&&R.ui.ordTab==='ps'){const mx=Math.max(seen,...L.map(o=>toNum(o.createdAt)||0));if(mx>seen)try{localStorage.setItem('viba.psSeen.'+R.uid,String(mx))}catch(e){}return 0}
  return L.filter(o=>(toNum(o.createdAt)||0)>seen&&o.status!=='cancel').length}
function viewSaleOrders(v){if(R.ui.slX)return vdFailView(v,true);const tab=R.ui.ordTab==='ps'?'ps':'mine';const un=psUnseen();const fxN=fxList().filter(o=>fxSale(o)===R.uid).length;
  const top=`${fxN?`<button id="slX" class="btn block" style="display:flex;justify-content:space-between;align-items:center;gap:8px;white-space:normal;text-align:left;line-height:1.35;color:#b06f00;border:1.5px solid #f0d9a8;background:#fff8e6;font-weight:700;margin-bottom:8px"><span>⚠️ ${fxN} đơn ship không giao được – chờ bạn duyệt</span><span>›</span></button>`:''}<div class="seg" id="oTab" style="margin-bottom:2px">${[['mine','Đơn tôi lên'],['ps','Khách của tôi – người khác lên']].map(([k,l])=>`<button data-otab="${k}" class="${tab===k?'on':''}">${l}${k==='ps'&&un?' <span style="display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:#d64545;color:#fff;font-size:11px;font-weight:800;vertical-align:1px">'+un+'</span>':''}</button>`).join('')}</div>`;
  if(tab==='mine')orderListView(v,R.orders.filter(o=>o.saleId===R.uid),{title:'Đơn của tôi',emptyHint:'Đơn bạn lên sẽ hiện ở đây.',top});
  else{const per=R.ui.psPer||'today',td=today();const f=per==='month'?td.slice(0,8)+'01':per==='week'?isoAdd(td,-((new Date(td+'T00:00:00').getDay()+6)%7)):td;
    const L=psList().filter(o=>{const d=psDay(o);return d>=f&&d<=td});const live=L.filter(o=>o.status!=='cancel');
    const extra=`<div class="seg">${[['today','Hôm nay'],['week','Tuần'],['month','Tháng']].map(([k,l])=>`<button data-psper="${k}" class="${per===k?'on':''}">${l}</button>`).join('')}</div>
     <div class="tiny muted">Đơn của khách bạn phụ trách do ship (phát sinh), Quản lý, Kế toán, Hải Yến hoặc AI lên hộ. Tính vào doanh số của bạn. Chỉ xem, không sửa. <b style="color:var(--fg)">${live.length} đơn · ${vnd(live.reduce((x,o)=>x+orderTotal(o),0))}</b></div>`;
    orderListView(v,L,{title:'Đơn của tôi',top,extra,ps:true,emptyHint:'<div class="tiny muted">Chưa có đơn nào của khách bạn phụ trách do người khác lên trong kỳ này.</div>'})}
  $$('[data-otab]').forEach(b=>b.onclick=()=>{R.ui.ordTab=b.dataset.otab;R.ui.ordStatus='';render()});{const x=$('#slX');if(x)x.onclick=()=>{R.ui.slX=true;render()}}
  $$('[data-psper]').forEach(b=>b.onclick=()=>{R.ui.psPer=b.dataset.psper;render()})}
function orderCard(o,opt){opt=opt||{};const items=(o.lines||[]).map(l=>esc(l.name)+' ×'+fmt(l.qty)+(l.extra?' (thêm khi giao)':'')).join(', ');
  return `<div class="oc" data-oid="${esc(o.id)}"><div class="h1"><span class="cn ell">${esc(o.custName)}</span><span class="money">${vnd(orderTotal(o))}</span></div>
   <div class="addr">${ICON.pin}<span>${esc(o.address||'Chưa có địa chỉ')}</span></div>
   <div class="tiny muted ell">${items}</div>${cxHtml(o)}${opt.ps?(o.arising?'<div class="tiny" style="color:#1b6aa5;font-weight:600">🚚 Ship tạo: '+esc(staffName(o.shipId||o.saleId))+'</div>':'<div class="tiny" style="color:#7c6cf0;font-weight:700">✍️ '+esc(staffName(o.saleId))+' lên hộ</div>'):''}
   <div class="hrow">${stChip(o)}${payChip(o)}${o.dlvDate&&o.status!=='done'&&o.status!=='cancel'?'<span class="chip" style="background:#e7f0fa;color:#1b6aa5">🚚 Giao '+dm(o.dlvDate)+'</span>':''}${o.arising?'<span class="chip b">Phát sinh</span>':''}${((o.supPhotos||[]).length+(o.badPhotos||[]).length+(o.traPhotos||[]).length)?'<span class="chip" style="background:#fff5ea;color:#b35400">📸 ĐT/HT '+fmt(sumL(o,'swap')+sumL(o,'bad')+sumL(o,'ret'))+'</span>':''}${syncChip(o)}${smChip(o)}${boChip(o)}${lateChip(o)}${o.outside?'<span class="chip b">Ship ngoài</span>':''}<span class="tiny muted right">${esc(o.no)} · ${dm(o.date)}${opt.who?' · '+esc(staffName(o[opt.who])):''}</span></div>${opt.actions||''}</div>`}
/* v68: thứ tự đơn trên app sale, ship: mới nhất → cũ nhất (ngày lên đơn, giờ tạo, số đơn) */
function newFirst(a,b){return String(b.date||'').localeCompare(String(a.date||''))||(toNum(b.createdAt)||0)-(toNum(a.createdAt)||0)||String(b.no||'').localeCompare(String(a.no||''),undefined,{numeric:true})}
function orderListView(v,list,opt){const q=noAcc(R.ui.ordQ);const st=R.ui.ordStatus;const cnt={'':list.length,new:0,shipping:0,done:0,cancel:0};list.forEach(o=>{if(o.status in cnt)cnt[o.status]++});
  let L=list.filter(o=>(!st||o.status===st)&&qMatch(o.no+' '+o.custName+' '+o.address+' '+(o.lines||[]).map(l=>l.name).join(' '),q));
  L.sort(newFirst);
  v.innerHTML=`<h1 class="big">${opt.title}</h1><div class="stack">${opt.top||''}<input id="olQ" placeholder="Tìm khách, mã đơn, sản phẩm" value="${esc(R.ui.ordQ)}">
   <div class="seg">${[['','Tất cả'],['new','Chờ giao'],['shipping','Đang giao'],['done','Đã giao'],['cancel','Đã hủy']].map(([k,l])=>`<button data-ost="${k}" class="${st===k?'on':''}" style="display:flex;flex-direction:column;align-items:center;gap:1px;font-size:13px;padding:5px 3px;line-height:1.2"><span>${l}</span><b style="font-size:12px;font-weight:800;color:${cnt[k]?'#1b6aa5':'#9aa5b1'}">${fmt(cnt[k])}</b></button>`).join('')}</div>
   ${opt.extra||''}<div class="list">${L.slice(0,150).map(o=>orderCard(o,R.mode==='sale'&&o.status!=='cancel'?Object.assign({},opt,{actions:'<button class="btn sm" data-oimg="'+esc(o.id)+'" style="color:var(--accent,#1b6aa5);font-weight:700">🖼️ Ảnh đơn gửi khách</button>'}):opt)).join('')||'<div class="empty"><b>Chưa có đơn nào</b>'+(opt.emptyHint||'')+'</div>'}</div>
   ${L.length>150?'<div class="tiny muted">Đang hiện 150/'+L.length+' đơn mới nhất. Dùng ô tìm để lọc.</div>':''}</div>`;
  const qi=$('#olQ');qi.oninput=e=>{R.ui.ordQ=e.target.value;render()};
  $$('[data-ost]').forEach(b=>b.onclick=()=>{R.ui.ordStatus=b.dataset.ost;render()});
  $$('[data-oid]').forEach(c=>c.onclick=e=>{if(e.target.closest('[data-oimg]'))return;const o=R.orders.find(o=>o.id===c.dataset.oid);R.mode==='view'?vdDetail(o):orderDetail(o)});$$('[data-oimg]').forEach(b=>b.onclick=e=>{e.stopPropagation();shareOrderImage(R.orders.find(o=>o.id===b.dataset.oimg))})}
/* v72: xuất ảnh đơn đặt hàng (PNG) để sale gửi khách qua Zalo */
async function orderImage(o,qr){const W=1080,P=56,F='system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  const cv=document.createElement('canvas'),g=cv.getContext('2d');const font=(w,s)=>g.font=`${w} ${s}px ${F}`;
  const wrap=(t,maxW)=>{const ws=String(t||'').split(/\s+/),out=[];let cur='';for(const w of ws){const n=cur?cur+' '+w:w;if(g.measureText(n).width>maxW&&cur){out.push(cur);cur=w}else cur=n}if(cur)out.push(cur);return out.length?out:['']};
  const logo=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src='logo2.png'});
  const L=(o.lines||[]).filter(l=>toNum(l.qty)||toNum(l.gift)),cols=[[P,50],[P+50,420],[P+470,80],[P+550,110],[P+660,150],[P+810,W-2*P-810]];
  /* đo trước chiều cao */const ops=[];let y=0;const add=(h,fn)=>{const y0=y;ops.push(()=>fn(y0));y+=h};
  add(150,y0=>{if(logo){const h=110,w=logo.width*h/logo.height;g.drawImage(logo,P,y0+20,w,h)}g.fillStyle='#1b6aa5';font('800',46);g.textAlign='right';g.fillText('ĐƠN ĐẶT HÀNG',W-P,y0+72);g.fillStyle='#555';font('600',28);g.fillText('Số '+(o.no||'')+' · Ngày '+dmy(o.date),W-P,y0+116);g.textAlign='left'});
  add(16,y0=>{g.fillStyle='#1b6aa5';g.fillRect(P,y0+4,W-2*P,4)});
  font('700',34);const nm=wrap(o.custName,W-2*P);font('400',28);const ad=wrap((o.address||'')+(o.phone?' · ĐT: '+o.phone:''),W-2*P);
  add(30+nm.length*44+ad.length*38+50,y0=>{let yy=y0+52;g.fillStyle='#111';font('700',34);nm.forEach(t=>{g.fillText(t,P,yy);yy+=44});g.fillStyle='#555';font('400',28);ad.forEach(t=>{g.fillText(t,P,yy);yy+=38});g.fillStyle='#1b6aa5';font('600',28);g.fillText('Ngày giao: '+dmy(o.dlvDate||o.date),P,yy+4)});
  add(64,y0=>{g.fillStyle='#e8f1fa';g.fillRect(P,y0+10,W-2*P,54);g.fillStyle='#1b6aa5';font('700',26);['#','Sản phẩm','SL','ĐVT','Đơn giá','Thành tiền'].forEach((t,i)=>{const [x,w]=cols[i];g.textAlign=i>=2?'right':'left';g.fillText(t,i>=2?x+w-10:x+10,y0+46)});g.textAlign='left'});
  L.forEach((l,k)=>{font('600',28);const nl=wrap(l.name+(toNum(l.gift)?' (tặng '+fmt(l.gift)+')':'')+(toNum(l.disc)?' (KM '+fmt(l.disc)+'%)':''),cols[1][1]-20);const h=Math.max(1,nl.length)*36+28;
    add(h,y0=>{if(k%2){g.fillStyle='#f7f9fc';g.fillRect(P,y0,W-2*P,h)}g.fillStyle='#111';font('400',28);g.fillText(String(k+1),cols[0][0]+10,y0+44);font('600',28);nl.forEach((t,i)=>g.fillText(t,cols[1][0]+10,y0+44+i*36));font('400',28);g.textAlign='right';
      g.fillText(fmt(l.qty),cols[2][0]+cols[2][1]-10,y0+44);g.fillText(String(l.unit||''),cols[3][0]+cols[3][1]-10,y0+44);g.fillText(fmt(Math.round(isFee(l)?toNum(l.price):unitNet(l))),cols[4][0]+cols[4][1]-10,y0+44);font('700',28);g.fillText(fmt(lineAmt(l)),cols[5][0]+cols[5][1]-10,y0+44);g.textAlign='left';g.strokeStyle='#e3e8ef';g.beginPath();g.moveTo(P,y0+h);g.lineTo(W-P,y0+h);g.stroke()})});
  add(90,y0=>{g.fillStyle='#111';font('800',38);g.fillText('TỔNG CỘNG',P+10,y0+62);g.textAlign='right';g.fillStyle='#c0392b';g.fillText(vnd(orderTotal(o)),W-P-10,y0+62);g.textAlign='left'});
  add(56,y0=>{font('600',28);g.fillStyle=o.paid?'#1e9a5c':'#b25e00';g.fillText(o.paid?'Đã thanh toán '+vnd(o.paidAmount)+(o.payMethod?' ('+(PM_NAME[o.payMethod]||'')+')':''):(qr?'Chuyển khoản theo mã QR bên dưới':'Thanh toán khi nhận hàng'),P+10,y0+36)});
  if(o.note){font('400',26);const nt=wrap('Ghi chú: '+o.note,W-2*P-20);add(nt.length*34+16,y0=>{g.fillStyle='#555';font('400',26);nt.forEach((t,i)=>g.fillText(t,P+10,y0+30+i*34))})}
  if(qr){const q=QRE.make(qrPayload(qr.amt,qr.nd)),qn=q.size,cs=Math.floor(440/(qn+8)),sz=cs*(qn+8);add(sz+300,y0=>{g.fillStyle='#e8f1fa';g.fillRect(P,y0+10,W-2*P,sz+280);g.textAlign='center';g.fillStyle='#1b6aa5';font('800',34);g.fillText('QUÉT MÃ ĐỂ CHUYỂN KHOẢN',W/2,y0+62);g.fillStyle='#c0392b';font('800',44);g.fillText(vnd(qr.amt),W/2,y0+114);const qx=(W-sz)/2,qy=y0+136;g.fillStyle='#fff';g.fillRect(qx,qy,sz,sz);g.fillStyle='#000';for(let r=0;r<qn;r++)for(let c=0;c<qn;c++)if(q.isDark(r,c))g.fillRect(qx+(c+4)*cs,qy+(r+4)*cs,cs,cs);
    let yy=qy+sz+44;g.fillStyle='#222';font('600',28);g.fillText(QR_BANK.bank+' · '+QR_BANK.acc,W/2,yy);yy+=38;font('400',26);g.fillText(QR_BANK.name,W/2,yy);yy+=40;font('700',28);g.fillText('Nội dung: '+qr.nd,W/2,yy);yy+=36;g.fillStyle='#b25e00';font('italic 400',24);g.fillText('Quý khách vui lòng giữ nguyên nội dung chuyển khoản.',W/2,yy);g.textAlign='left'})}
  add(130,y0=>{g.fillStyle='#e3e8ef';g.fillRect(P,y0+20,W-2*P,2);g.fillStyle='#555';font('400',26);g.fillText('Nhân viên kinh doanh: '+staffName(saleOf(o)),P,y0+66);g.fillStyle='#1b6aa5';font('700',26);g.fillText('VIBA FOOD – Cảm ơn quý khách!',P,y0+106)});
  cv.width=W;cv.height=y+30;g.fillStyle='#fff';g.fillRect(0,0,W,cv.height);g.textBaseline='alphabetic';ops.forEach(f=>f());return cv.toDataURL('image/png')}
async function shareOrderImage(o){if(qrOk(o)&&qrSync(o))return qrShare(o,orderTotal(o));toast('Đang tạo ảnh đơn…');let url;try{url=await orderImage(o)}catch(e){toast('Không tạo được ảnh');return}
  const name='Don_'+(o.no||'')+'_'+String(o.custName||'').replace(/[^\p{L}\p{N}]+/gu,'_').slice(0,40)+'.png';
  openSheet('Ảnh đơn '+o.no,`<img src="${url}" style="width:100%;border-radius:12px;border:1px solid var(--line,#e3e8ef);background:#fff"><button class="btn block pri" id="oiShare">📤 Gửi ảnh (Zalo, Messenger…)</button><a class="btn block" id="oiDl" href="${url}" download="${esc(name)}">⬇️ Tải ảnh về máy</a><div class="tiny muted">Trên điện thoại: bấm Gửi ảnh → chọn Zalo → chọn khách. Hoặc nhấn giữ vào ảnh để lưu.</div>`,b=>{
    const sb=b.querySelector('#oiShare');sb.onclick=async()=>{try{const blob=await (await fetch(url)).blob();const f=new File([blob],name,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Đơn hàng '+o.no})}else{b.querySelector('#oiDl').click()}}catch(e){if(e&&e.name!=='AbortError')b.querySelector('#oiDl').click()}}})}

/* v91: PHIẾU GỬI HÀNG khách tỉnh (A4 ngang) – tự điền từ đơn: người nhận, sale phụ trách + SĐT, ngày in, nhà xe, hàng hoá; nhập số kiện → in N tờ 1/N…N/N; sửa được trên bản xem trước */
const isProv=o=>/^\s*\(\s*20\s*\./.test(String(o&&(o.address||o.custName)||''))||/^\s*\([^)]*t[iỉ]nh/i.test(String(o&&(o.address||o.custName)||''));
const PG_PH=[/(?<!\d)0\d{9}(?!\d)/,/(?<!\d)(?:\+?84)\d{9}(?!\d)/,/(?<!\d)0\d{10}(?!\d)/,/(?<!\d)0\d{2,3}(?:[\s.]\d{3,4}){2}(?![\s.]?\d)/];const pgPhM=s=>{s=String(s||'');for(const re of PG_PH){const m=s.match(re);if(m)return m}const rg=/(?<!\d)(?:\+?84|0)\d[\d .]{7,13}\d(?!\d)/g;let x;while((x=rg.exec(s))){const d=x[0].replace(/\D/g,'').replace(/^84/,'0');if(d.length===10)return x}return null};
/* v95: nhớ SĐT / địa chỉ / nhà xe đã sửa trên phiếu theo khách + điểm giao (collection pgmemo) */
const pgKey=o=>{const k=String(o.cust||'')+'|'+noAcc(String(o.address||o.custName||'').split('\n')[0].replace(/^(\s*\([^)]*\)\s*)+/,'').replace(/(?:\+?84|0)\d[\d .]{7,13}\d/g,'')).replace(/[^a-z0-9]+/g,' ').trim().slice(0,80);return 'm'+[...new TextEncoder().encode(k)].reduce((h,c)=>(h*31+c)>>>0,7).toString(36)+k.length.toString(36)};
const pgPhone=s=>{const m=pgPhM(s);return m?m[0].replace(/\D/g,'').replace(/^84/,'0'):''};
const pgFmtPh=p=>{p=String(p||'').replace(/\D/g,'');return p.length===10?p.replace(/(\d{4})(\d{3})(\d{3})/,'$1 $2 $3'):p.length===11?p.replace(/(\d{4})(\d{3})(\d{4})/,'$1 $2 $3'):p};
function pgParse(o){const c=findCust(o.cust)||{};let t=String(o.address||o.custName||c.name||'').split('\n')[0].replace(/^(\s*\([^)]*\)\s*)+/,'').trim();let nx='',nxp='';
  let g=t.search(/g[ửưu]i\s*(h[àa]ng|(nh[àa]\s*)?xe)\b/i);if(g<0){const m2=t.match(/[.;,]\s*((nh[àa]\s*)?xe)\s+\S/i);if(m2)g=m2.index+m2[0].search(/\S/,1)+ (m2[0].slice(1).search(/\S/))}if(g>=0){let s=t.slice(g).replace(/^g[ửưu]i\s*(h[àa]ng|xe)\s*[:\-]?\s*/i,'').replace(/^g[ửưu]i\s*/i,'');nxp=pgPhone(s);if(nxp){const m=pgPhM(s);s=s.slice(0,m.index)+s.slice(m.index+m[0].length)}nx=s.replace(/[\s:.,\-]+$/,'').replace(/^[\s:.,\-]+/,'').trim();t=t.slice(0,g)}
  const pm=pgPhM(t);let ph=pm?pm[0].replace(/\D/g,'').replace(/^84/,'0'):(pgPhone(o.phone)||pgPhone(c.phone));let name='',addr='',pre=pm?t.slice(0,pm.index).replace(/\b(sđt|sdt|đt|dt)\s*[:.]?\s*$/i,'').trim():'',post=pm?t.slice(pm.index+pm[0].length):'';
  if(pm){let x;while((x=pgPhM(post))){post=post.slice(0,x.index)+' '+post.slice(x.index+x[0].length)}t=(pre+' '+post).trim()}const k=t.indexOf(' - ');
  if(pm&&pre&&pre.length<=35&&!/ - /.test(pre)&&post.replace(/[\s.,:\-]/g,'').length>5){name=pre;addr=post}else if(k>0){name=t.slice(0,k);addr=t.slice(k+3)}else{const q=t.indexOf(',');if(q>0){name=t.slice(0,q);addr=t.slice(q+1)}else name=t}
  const cl=x=>String(x||'').replace(/\s+/g,' ').replace(/^[\s:.,\-]+|[\s:.,\-]+$/g,'').trim();
  /* sale phụ trách khách → tên + SĐT (nick có SĐT ưu tiên); không có thì sale lên đơn */
  let us=(typeof csOf==='function'&&csOf(o.cust,o.address))||[];if(!us.length&&o.saleId)us=[o.saleId];const st=u=>R.staff.get(u)||{};let su=us.find(u=>pgPhone(st(u).phone))||us[0]||'';
  if(su&&!pgPhone(st(su).phone)){const nm=noAcc(staffName(su));for(const [u,s] of R.staff)if(noAcc(s.name||'')===nm&&pgPhone(s.phone)){su=u;break}}
  const it=(o.lines||[]).filter(l=>!isFee(l)&&(toNum(l.qty)||giftQ(l))).map(l=>[l.name,fmt(r3(toNum(l.qty)+giftQ(l)))+' '+(l.unit||'')]);
  if(!cl(addr)){addr=name;const cn=String(c.name||'').replace(/^(\s*\([^)]*\)\s*)+/,'').trim();if(cn&&cn.length<=40&&noAcc(cn)!==noAcc(cl(name)))name=cn}
  /* SĐT: điểm giao → đơn → danh mục khách → đơn cũ cùng khách + điểm giao */
  if(!ph){const kk=pgKey(o);for(const x of R.orders||[]){if(x===o||x.cust!==o.cust||pgKey(x)!==kk)continue;const p2=pgPhone(x.phone);if(p2){ph=p2;break}}}
  /* v135: thêm nguồn SĐT khách – tên đơn, ghi chú, danh mục khách; khách 1 điểm giao → đơn cũ */const one=!String(c.alt||'').trim()||noAcc(o.address)===noAcc(c.address);if(!ph){for(const s of [o.custName,o.note].concat(one?[c.name,c.address,c.billAddr]:[])){const p=pgPhone(s);if(p){ph=p;break}}}if(!ph&&one){for(const x of R.orders||[]){if(x===o||x.cust!==o.cust)continue;const p2=pgPhone(x.phone)||pgPhone(x.address);if(p2){ph=p2;break}}}const mm=(R.pgmemo||{})[pgKey(o)];if(mm){if(mm.ph&&!ph)ph=mm.ph;if(mm.addr&&(!cl(addr)||addr===name))addr=mm.addr;if(mm.nx&&!nx)nx=mm.nx;if(mm.nxp&&!nxp)nxp=mm.nxp;if(mm.name)name=mm.name}
  return {name:cl(name),ph:pgFmtPh(ph),addr:cl(addr),nx:(x=>x.charAt(0).toUpperCase()+x.slice(1))(cl(nx)),nxp:pgFmtPh(nxp),sale:su?staffName(su):'',sph:su?pgFmtPh(st(su).phone):'',no:o.no||'',it}}
function printPG(o){const d=pgParse(o),E=x=>esc(x||''),today=dmy(isoOf(new Date()));
  const css=`#pgArea{position:fixed;inset:0;z-index:10000;background:#e9eef3;overflow:auto;color:#12304a}#pgArea .pbar{position:sticky;top:0;z-index:3;background:#1b69a3;color:#fff;padding:8px 10px;font:600 15px system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}#pgArea .pbar button{border:0;border-radius:10px;padding:9px 14px;font-weight:700;font-size:15px}#pgArea .kn{display:flex;align-items:center;gap:6px;background:#fff;color:#1b69a3;border-radius:10px;padding:3px 6px}#pgArea .kn button{background:#e3eef8;color:#1b69a3;padding:4px 12px;font-size:18px}#pgArea .kn input{width:52px!important;min-width:0!important;height:38px!important;min-height:0!important;padding:0!important;margin:0!important;text-align:center;font:700 20px system-ui!important;border:0!important;box-shadow:none!important;color:#000;background:#fff!important;-moz-appearance:textfield;appearance:textfield}#pgArea .kn input::-webkit-inner-spin-button,#pgArea .kn input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
#pgArea .pinfo{font:600 13px system-ui,sans-serif;background:#fff3cd;padding:7px 12px}
#pgArea .pgw{width:1123px;margin:10px auto}#pgArea .pg{width:1123px;height:794px;background:#fff;padding:30px 34px;position:relative;overflow:hidden;font-family:'Times New Roman',Times,serif;margin-bottom:12px;box-sizing:border-box}
#pgArea [contenteditable]{outline:none;border-radius:3px}#pgArea [contenteditable]:focus{background:#fff8d6}
#pgArea .top{display:flex;gap:22px;align-items:center;justify-content:space-between;border-bottom:3px solid #1b69a3;padding-bottom:10px}#pgArea .brand{display:flex;align-items:center;gap:18px}#pgArea .lg{display:block;width:150px;height:83px;overflow:hidden;flex:none}#pgArea .lg img{display:block;height:140px;margin:-30px 0 0 -43px;max-width:none}#pgArea .co{font-size:14px;line-height:1.35;white-space:nowrap}#pgArea .co .cn{font-size:16px;color:#1b69a3;font-weight:bold}#pgArea .sl{display:flex;gap:7px;align-items:flex-end;width:300px;margin-top:3px}#pgArea .sl b{color:#1b69a3;font-size:14.5px}#pgArea .sl span{flex:1;border-bottom:1.5px dotted #6b8aa5;font:bold 16.5px Arial,sans-serif;color:#000;min-height:20px}
#pgArea .ttl{text-align:center}#pgArea .ttl h1{margin:0;font-size:33px;letter-spacing:2px;color:#1b69a3;white-space:nowrap}#pgArea .ttl div{font-size:14.5px;font-style:italic;color:#4a6a85}
#pgArea .kien{border:3px solid #1b69a3;border-radius:15px;padding:6px 18px;text-align:center;min-width:190px}#pgArea .kien .l{font-size:14.5px;font-weight:bold;color:#1b69a3;letter-spacing:1px}#pgArea .kien .v{font:bold 45px 'Times New Roman',serif;color:#000;white-space:nowrap}
#pgArea .body{display:flex;gap:19px;margin-top:15px;height:495px}#pgArea .rcv{flex:1.75;border:3px solid #1b69a3;border-radius:15px;overflow:hidden;display:flex;flex-direction:column}#pgArea .hd{background:#1b69a3;color:#fff;font-weight:bold;font-size:20px;padding:7px 19px;letter-spacing:1px;-webkit-print-color-adjust:exact;print-color-adjust:exact}#pgArea .hd small{font-weight:normal;font-size:13px;letter-spacing:0}
#pgArea .rin{flex:1;display:flex;flex-direction:column;padding:6px 22px}#pgArea .r{flex:1;border-bottom:1.5px dotted #9db4c8;display:flex;flex-direction:column;justify-content:center;padding:4px 0;min-height:0;overflow:hidden}#pgArea .r:last-child{border-bottom:0;flex:1.6}#pgArea .r .k{font-size:16px;font-weight:bold;color:#1b69a3;letter-spacing:.5px;text-transform:uppercase}#pgArea .val{color:#000;font-weight:bold;font-family:Arial,Helvetica,sans-serif;line-height:1.15;font-size:48px;word-break:break-word}#pgArea .val.addr{font-size:37px}
#pgArea .side{flex:1;display:flex;flex-direction:column;gap:13px}#pgArea .box{border:2px solid #1b69a3;border-radius:15px;overflow:hidden}#pgArea .box:last-child{flex:1}#pgArea .box .hd{font-size:16px;padding:5px 15px}#pgArea .bin{padding:7px 15px;font-size:16px}#pgArea .f{display:flex;align-items:flex-end;gap:8px;margin:3px 0}#pgArea .f .k{font-weight:bold;white-space:nowrap;color:#1b69a3}#pgArea .f .ln{flex:1;border-bottom:1.5px dotted #6b8aa5;font:bold 16.5px Arial,sans-serif;color:#000;min-height:24px}
#pgArea .chk{display:flex;gap:14px;font-size:16px;margin-top:4px}#pgArea .chk span:before{content:"";display:inline-block;width:14px;height:14px;border:1.5px solid #12304a;margin-right:6px;vertical-align:-2px}
#pgArea .hh{width:100%;border-collapse:collapse;font:bold 16px Arial,sans-serif;color:#000}#pgArea .hh td{border-bottom:1px solid #dbe6f0;padding:3px 0}#pgArea .hh td.q{text-align:right;white-space:nowrap;padding-left:8px}
#pgArea .sig{display:flex;justify-content:space-around;text-align:center;font-weight:bold;color:#1b69a3;font-size:15px;padding-top:6px}#pgArea .sig span{display:block;font-weight:normal;font-size:12.5px;color:#4a6a85}
#pgArea .warn{display:flex;gap:11px;margin-top:15px;height:58px}#pgArea .w{flex:1;background:#eaf2f9;border:1.5px solid #1b69a3;border-radius:11px;padding:6px 8px;display:flex;align-items:center;gap:9px;-webkit-print-color-adjust:exact;print-color-adjust:exact}#pgArea .w svg{width:36px;height:36px;flex:none}#pgArea .w b{display:block;font-size:14.5px;color:#1b69a3;white-space:nowrap}#pgArea .w span{font-size:12px;color:#35546e}#pgArea .w.red{background:#fdecea;border-color:#c0392b}#pgArea .w.red b{color:#c0392b}
#pgArea .foot{position:absolute;left:34px;right:34px;bottom:16px;display:flex;justify-content:space-between;font-size:12.5px;color:#4a6a85;border-top:1px solid #c9dbea;padding-top:5px}#pgArea .foot i{color:#1b69a3;font-weight:bold;font-size:14.5px}
@media print{@page{size:A4 landscape;margin:8mm}html,body{height:auto!important;min-height:0!important;margin:0!important;padding:0!important;overflow:visible!important;background:#fff!important}body>*:not(#pgArea){display:none!important}#pgArea{position:static;overflow:visible;background:#fff}#pgArea .pbar,#pgArea .pinfo{display:none}#pgArea .pgw{margin:0 auto;width:1123px;zoom:.85!important}#pgArea .pg{margin:0;width:1123px;height:794px;page-break-after:always;break-after:page;page-break-inside:avoid}#pgArea .pg:last-child{page-break-after:auto;break-after:auto}#pgArea [contenteditable]:focus{background:none}}`;
  const W=`<div class="warn"><div class="w red"><svg viewBox="0 0 24 24"><path d="M12 2 1 21h22L12 2z" fill="#c0392b"/><rect x="11" y="8" width="2" height="7" fill="#fff"/><rect x="11" y="16.5" width="2" height="2" fill="#fff"/></svg><div><b>THỰC PHẨM TƯƠI</b><span>Giao ngay khi xe đến</span></div></div><div class="w"><svg viewBox="0 0 24 24"><path d="M7 21V9H4l5-6 5 6h-3v12z M17 21V9h-3l5-6 5 6h-3v12z" fill="#1B69A3"/></svg><div><b>HƯỚNG LÊN TRÊN</b><span>Đặt thùng đúng chiều</span></div></div><div class="w"><svg viewBox="0 0 24 24"><path d="M5 9h14l-1.5 12h-11z" fill="none" stroke="#1B69A3" stroke-width="2"/><path d="M8 9V6a4 4 0 0 1 8 0v3" fill="none" stroke="#1B69A3" stroke-width="2"/><path d="M2 3l20 18" stroke="#c0392b" stroke-width="2.2"/></svg><div><b>NHẸ TAY</b><span>Không quăng, ném</span></div></div><div class="w"><svg viewBox="0 0 24 24"><rect x="5" y="12" width="14" height="9" fill="none" stroke="#1B69A3" stroke-width="2"/><rect x="7" y="3" width="10" height="7" fill="#1B69A3"/><path d="M3 2l18 20" stroke="#c0392b" stroke-width="2.2"/></svg><div><b>KHÔNG ĐÈ NẶNG</b><span>Không đè hàng lên trên</span></div></div><div class="w"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="#1B69A3" stroke-width="2"/><path d="M12 6v6l4 2" stroke="#1B69A3" stroke-width="2" fill="none"/></svg><div><b>ĐỂ NƠI THOÁNG MÁT</b><span>Tránh mưa, nắng</span></div></div></div>`;
  const page=`<div class="pg"><div class="top"><div class="brand"><span class="lg"><img src="logo2.png" alt="VIBA FOOD"></span><div class="co"><div class="cn">CÔNG TY TNHH NÔNG NGHIỆP VIBA</div>Kho VIBA – Định Công, Hoàng Mai, Hà Nội<div class="sl"><b>Người gửi (Sale):</b><span contenteditable data-f="sale">${E(d.sale)}</span></div><div class="sl"><b>SĐT người gửi:</b><span contenteditable data-f="sph">${E(d.sph)}</span></div></div></div>
   <div class="ttl"><h1>PHIẾU GỬI HÀNG</h1><div>Dán trên thùng hàng khi gửi hàng</div></div><div class="kien"><div class="l">SỐ KIỆN</div><div class="v">§K</div></div></div>
   <div class="body"><div class="rcv"><div class="hd">NGƯỜI NHẬN <small>(khách hàng)</small></div><div class="rin"><div class="r"><div class="k">Tên khách / Cửa hàng</div><div class="val fit" contenteditable data-f="name">${E(d.name)}</div></div><div class="r"><div class="k">Số điện thoại</div><div class="val fit" contenteditable data-f="ph">${E(d.ph)}</div></div><div class="r"><div class="k">Địa chỉ nhận</div><div class="val addr fit" contenteditable data-f="addr">${E(d.addr)}</div></div></div></div>
   <div class="side"><div class="box"><div class="hd">THÔNG TIN GỬI XE</div><div class="bin"><div class="f"><span class="k">Nhà xe / Biển số:</span><span class="ln" contenteditable data-f="nx">${E(d.nx)}</span></div><div class="f"><span class="k">SĐT nhà xe / tài xế:</span><span class="ln" contenteditable data-f="nxp">${E(d.nxp)}</span></div><div class="f"><span class="k">Ngày gửi:</span><span class="ln" contenteditable data-f="day">${E(today)}</span><span class="k">Giờ xe chạy:</span><span class="ln" contenteditable data-f="gio" style="flex:.7"></span></div><div class="chk"><b style="color:#1b69a3">Cước xe:</b><span>Bên gửi trả</span><span>Bên nhận trả</span></div></div></div>
    <div class="box"><div class="hd">HÀNG HÓA <small>– Đơn ${E(d.no)}</small></div><div class="bin"><table class="hh">${d.it.slice(0,5).map((x,i)=>`<tr><td contenteditable data-f="i${i}">${E(x[0])}</td><td class="q" contenteditable data-f="q${i}">${E(x[1])}</td></tr>`).join('')}${d.it.length>5?`<tr><td colspan="2" style="font-weight:normal">… và ${d.it.length-5} mặt hàng khác</td></tr>`:''}</table><div class="f"><span class="k">Thu hộ:</span><span class="ln" contenteditable data-f="cod"></span></div></div></div>
    <div class="box"><div class="hd">XÁC NHẬN</div><div class="sig"><div>Người gửi<span>(ký, ghi rõ họ tên)</span></div><div>Nhà xe nhận<span>(ký, ghi rõ họ tên)</span></div></div></div></div></div>
   ${W}<div class="foot"><i>VIBA FOOD – Chắp cánh nông sản Tây Bắc</i><span>Khi nhận hàng, vui lòng kiểm tra số kiện và báo ngay cho sale phụ trách nếu có sai sót.</span></div></div>`;
  let el=document.getElementById('pgArea');if(el)el.remove();el=document.createElement('div');el.id='pgArea';
  el.innerHTML=`<style>${css}</style><div class="pbar"><span>📦 Phiếu gửi hàng · ${E(d.no)}</span><span class="kn">Số kiện <button id="pgM">−</button><input id="pgN" type="number" min="1" max="50" value="1" inputmode="numeric"><button id="pgP">+</button></span><span><button id="pgGo" style="background:#fff;color:#1b69a3">🖨️ In</button> <button id="pgX" style="background:#0e4a75;color:#fff">Đóng</button></span></div><div class="pinfo">Chạm vào chữ trên phiếu để sửa trước khi in · Mỗi kiện 1 tờ (1/N … N/N).<br>🖨️ Ở hộp in chọn: <b>Hướng: Ngang</b> · <b>Hai mặt: Tắt</b> · Khổ A4 (iPhone: lưu vào <b>Đặt trước</b> để lần sau chọn nhanh).${d.ph?'':' <b style="color:#c0392b">⚠️ Chưa có SĐT khách – bấm vào ô Số điện thoại trên phiếu để điền (app nhớ cho lần sau).</b>'}${d.sph?'':' <b style="color:#c0392b">Chưa có SĐT sale phụ trách – điền tay vào phiếu.</b>'}</div><div class="pgw"></div>`;document.body.appendChild(el);
  const wrap=el.querySelector('.pgw'),val={};const keep=()=>wrap.querySelectorAll('[data-f]').forEach(x=>{val[x.dataset.f]=x.innerText});
  const fit=pg=>pg.querySelectorAll('.fit').forEach(v=>{let fs=parseFloat(getComputedStyle(v).fontSize);const box=v.parentNode;for(let i=0;i<40&&(v.scrollHeight>box.clientHeight-box.querySelector('.k').offsetHeight-6||v.scrollWidth>v.clientWidth)&&fs>16;i++){fs-=2;v.style.fontSize=fs+'px'}});
  const draw=()=>{keep();let n=Math.max(1,Math.min(50,Math.round(toNum(el.querySelector('#pgN').value)||1)));el.querySelector('#pgN').value=n;wrap.innerHTML=Array.from({length:n},(_,i)=>page.replace('§K',(i+1)+' / '+n)).join('');
    wrap.querySelectorAll('[data-f]').forEach(x=>{if(x.dataset.f in val)x.innerText=val[x.dataset.f];x.oninput=()=>{wrap.querySelectorAll(`[data-f="${x.dataset.f}"]`).forEach(y=>{if(y!==x)y.innerText=x.innerText})}});wrap.querySelectorAll('.pg').forEach(fit);zm()};
  const zm=()=>{const w=el.clientWidth-16;wrap.style.zoom=w<1123?(w/1123).toFixed(3):''};
  el.querySelector('#pgM').onclick=()=>{el.querySelector('#pgN').value=toNum(el.querySelector('#pgN').value)-1;draw()};el.querySelector('#pgP').onclick=()=>{el.querySelector('#pgN').value=toNum(el.querySelector('#pgN').value)+1;draw()};el.querySelector('#pgN').onchange=draw;
  el.querySelector('#pgX').onclick=()=>el.remove();el.querySelector('#pgGo').onclick=()=>{try{document.activeElement&&document.activeElement.blur();keep();const ch={};for(const f of ['name','ph','addr','nx','nxp']){const v=String(val[f]||'').trim();if(v&&v!==String(d[f]||'').trim())ch[f]=f==='ph'||f==='nxp'?pgPhone(v)||v:v}if(Object.keys(ch).length){const id=pgKey(o),old=(R.pgmemo||{})[id]||{};const nd=Object.assign({},old,ch,{cust:o.cust||'',loc:String(o.address||'').slice(0,120),at:Date.now(),by:R.uid});R.pgmemo=Object.assign({},R.pgmemo||{},{[id]:nd});R.db.doc('pgmemo/'+id).set(nd).catch(()=>{})}if(noPrintMsg())return;window.print()}catch(e){toast('Máy không hỗ trợ in')}};
  draw()}
function orderDetail(o){if(!o)return;const role=R.mode;const mine=o.saleId===R.uid;const ro=role==='sale'&&!mine;
  const canEdit=(role==='sale'&&mine||role==='admin')&&o.status==='new';/* v138: sale phụ trách khách huỷ được đơn Chờ giao do người khác lên hộ */const canCx=role==='admin'?canEdit:role==='sale'&&o.status==='new'&&fxSale(o)===R.uid;
  const canDeliver=(role==='ship'&&(o.shipId===R.uid||!o.shipId)||role==='admin')&&(o.status==='new'||o.status==='shipping');
  const lines=(o.lines||[]).map(l=>`<div class="row"><div class="grow"><div class="t">${esc(l.name)}</div><div class="s">${fmt(l.qty)} ${esc(l.unit)} × ${vnd(l.price)}${l.listPrice!=null&&l.price!==l.listPrice?' <span class="edited">(giá gốc '+vnd(l.listPrice)+')</span>':''}${toNum(l.disc)?' · <b>KM '+fmt(l.disc)+'% → '+vnd(unitNet(l))+'</b>':''}${toNum(l.gift)?' · <b>Tặng '+fmt(l.gift)+'</b>':''}${l.promo?' · KM '+fmt(l.promo):''}${l.swap?' · Hỗ trợ '+fmt(l.swap):''}${toNum(l.bad)?' · Đổi lỗi '+fmt(l.bad):''}${l.ret?' · Trả '+fmt(l.ret):''}</div></div><div class="money">${vnd(lineAmt(l))}</div></div>`).join('');
  const pay=(o.payPhotos||[]).map(id=>({id})),rp=(o.retPhotos||[]).map(id=>({id})),hp=(o.supPhotos||[]).map(id=>({id})),lp=(o.badPhotos||[]).map(id=>({id})),tp=(o.traPhotos||[]).map(id=>({id})),slp=(o.slipPhotos||[]).map(id=>({id}));
  openSheet('Đơn '+o.no,`${cxHtml(o)}${isTTL(o)&&!o.paid&&o.status!=='cancel'?`<div class="alert r" style="margin:0 0 8px;font-weight:700">💵 Khách thu tiền luôn – thu ${vnd(orderTotal(o))} khi giao</div>`:''}<div class="hrow">${stChip(o)}${payChip(o)}${o.arising?'<span class="chip b">Phát sinh</span>':''}${((o.supPhotos||[]).length+(o.badPhotos||[]).length+(o.traPhotos||[]).length)?'<span class="chip" style="background:#fff5ea;color:#b35400">📸 ĐT/HT '+fmt(sumL(o,'swap')+sumL(o,'bad')+sumL(o,'ret'))+'</span>':''}${syncChip(o)}${smChip(o)}${boChip(o)}${lateChip(o)}${o.outside?'<span class="chip b">Ship ngoài</span>':''}${o.px?'<span class="chip">Đã xuất kho '+esc(o.px)+'</span>':''}</div>
   <div class="group"><div class="row"><div class="grow"><div class="t">${esc(o.custName)}</div><div class="s">${esc(o.address||'')}${o.phone?' · '+esc(o.phone):''}</div></div>${o.address?`<a class="mapl" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}" target="_blank" rel="noopener">Bản đồ</a>`:''}</div>
   <div class="row"><div class="grow s">Ngày ${dmy(o.date)} · Sale: ${esc(staffName(o.ownerSale||(o.arising&&ownerSaleOf(o)?ownerSaleOf(o)[0]:o.saleId)))}${o.shipId?' · Ship: '+esc(staffName(o.shipId)):''}${o.arising?' (ship tạo phát sinh)':''}</div></div></div>${ro?'<div class="tiny muted" style="text-align:center">Đơn ship tạo phát sinh – bạn chỉ xem, không sửa.</div>':''}
   <div class="group">${lines}${(o.lines||[]).some(l=>lineDisc(l))?`<div class="row"><div class="grow s">Khuyến mại đã trừ</div><div>${vnd((o.lines||[]).reduce((s,l)=>s+lineDisc(l),0))}</div></div>`:''}<div class="row"><div class="grow t">Tổng cộng</div><div class="money" style="font-size:18px">${vnd(orderTotal(o))}</div></div>
   ${o.paid?`<div class="row"><div class="grow s">Đã thu ${vnd(o.paidAmount)} (${o.paidBy==='ship'?'ship thu':'sale thu'}${o.payMethod?' · '+PM_NAME[o.payMethod]:''})</div></div>`:''}</div>
   ${o.note?`<div class="card small">${esc(o.note)}</div>`:''}
   ${pay.length?'<div><div class="sec" style="margin-top:0">Ảnh thanh toán</div>'+photoStrip(pay,false,'p')+'</div>':''}
   ${hp.length?'<div><div class="sec" style="margin-top:0">Ảnh hàng hỗ trợ</div>'+photoStrip(hp,false,'h')+'</div>':''}${lp.length?'<div><div class="sec" style="margin-top:0">Ảnh hàng đổi lỗi</div>'+photoStrip(lp,false,'l')+'</div>':''}${tp.length?'<div><div class="sec" style="margin-top:0">Ảnh hàng trả</div>'+photoStrip(tp,false,'t')+'</div>':''}${rp.length?'<div><div class="sec" style="margin-top:0">Ảnh hàng hỗ trợ / trả (cũ)</div>'+photoStrip(rp,false,'r')+'</div>':''}${slp.length?'<div><div class="sec" style="margin-top:0">Ảnh phiếu giao hàng</div>'+photoStrip(slp,false,'s')+'</div>':''}
   ${canDeliver&&o.status==='new'&&role==='ship'?'<button class="btn block blue" data-a="take">Nhận giao đơn này</button>':''}
   ${canDeliver?'<button class="btn block pri" data-a="deliver">Xác nhận đã giao</button>':''}
   ${(role==='sale'||role==='admin')&&!ro&&qrOk(o)?qrBox(o,orderTotal(o),{title:'Mã QR thanh toán đơn này',zalo:1}):''}${!ro&&!o.paid&&o.status!=='cancel'?(qrOk(o)?'<button class="btn block" data-a="pay" style="border:2px solid #27ae60;color:#1e8449;font-weight:800">✓ Cập nhật đã thanh toán</button>':'<button class="btn block" data-a="pay">Cập nhật đã thanh toán</button>'):''}
   ${(role==='sale'||role==='admin')&&o.status!=='cancel'&&!(!ro&&qrOk(o)&&qrSync(o))?'<button class="btn block" data-a="img" style="border:2px solid var(--accent,#1b6aa5);color:var(--accent,#1b6aa5);font-weight:700">🖼️ Xuất ảnh đơn đặt hàng (gửi khách)</button>':''}
   ${o.status!=='cancel'?'<button class="btn block" data-a="pg" style="border:2px solid #1b69a3;color:#1b69a3;font-weight:700">📦 In phiếu gửi hàng</button>':''}
   ${role==='ship'&&o.status==='shipping'&&o.shipId===R.uid?'<button class="btn block" data-a="unclaim">↩ Trả về chờ giao (nhận nhầm)</button>':''}
   ${(role==='sale'||role==='admin')&&reoLines(o).length?'<button class="btn block pri" data-a="reo">🔁 Tạo đơn giống đơn này</button>':''}${canEdit?'<button class="btn block" data-a="edit">Sửa đơn</button>':''}${canCx?(mine?'':'<div class="tiny" style="color:#7c6cf0;font-weight:700">✍️ Đơn do '+esc(staffName(o.saleId))+' lên hộ – bạn là sale phụ trách khách nên được huỷ (không sửa được).</div>')+'<button class="btn block danger" data-a="cancel">Hủy đơn</button>':''}
   ${role==='admin'&&o.status==='done'&&!o.px?'<button class="btn block" data-a="reopen">Mở lại đơn (chưa giao)</button>':''}`,b=>{
    bindPhotos(b,k=>k==='p'?pay:k==='s'?slp:k==='h'?hp:k==='l'?lp:k==='t'?tp:rp,()=>{});bindQr(b,o,()=>orderTotal(o));
    const act=(k,f)=>{const x=b.querySelector(`[data-a="${k}"]`);if(x)x.onclick=f};
    act('take',async()=>{try{const s=await R.db.doc('orders/'+o.id).get();const cur=s.data();if(cur.shipId&&cur.shipId!==R.uid){toast('Đơn đã có người khác nhận.');return}
      await R.db.doc('orders/'+o.id).update({status:'shipping',shipId:R.uid,shipAt:Date.now()});toast('Đã nhận đơn '+o.no);closeSheet()}catch(e){toast('Lỗi: '+(e.code||''))}});
    act('deliver',()=>{closeSheet();deliverSheet(o)});act('pg',()=>{closeSheet();printPG(o)});act('img',()=>{closeSheet();shareOrderImage(o)});act('unclaim',()=>{closeSheet();shipUnclaim(o)});
    act('pay',()=>{closeSheet();paySheet(o)});act('reo',()=>{closeSheet();if(R.mode==='admin')R.mode='sale';const old=R.odraft&&((R.odraft.lines||[]).length||R.odraft.cust)?R.odraft:null;const d=newOrderDraft();if(!reoFill(d,o,old)){toast('Đơn này không còn mặt hàng nào đang bán.');return}R.odraft=d;go('new')});
    act('edit',()=>{R.odraft={id:o.id,no:o.no,cust:o.cust,custName:o.custName,address:o.address||'',phone:o.phone||'',lines:o.lines.filter(l=>!isFee(l)).map(l=>Object.assign({},l,{src:'Giá mặc định'})),shipFee:(o.lines||[]).filter(isFee).reduce((a,l)=>a+lineAmt(l),0)||'',paid:o.paid,payMethod:o.payMethod||'',paidAmount:o.paidAmount||'',payPhotos:(o.payPhotos||[]).map(id=>({id})),note:o.note||'',date:o.date,dlvDate:o.dlvDate||o.date,shipMode:o.shipMode||'co',bookVia:(o.book&&o.book.via)||'Ahamove',bookCost:(o.book&&o.book.cost)||'',bookRef:(o.book&&o.book.ref)||'',pickupBy:o.pickupBy||'',klNote:o.kl||'',klRt:routeOf(o)||''};closeSheet();if(R.mode==='admin')R.mode='sale';R.tab='new';render()});
    act('cancel',async()=>{closeSheet();if(await confirmSheet('Hủy đơn '+o.no+'?','Đơn của '+esc(o.custName)+' sẽ chuyển sang trạng thái Đã hủy và không tính vào doanh số.','Hủy đơn',true)){await R.db.doc('orders/'+o.id).update({status:'cancel',prevStatus:o.status,cancelBy:R.uid,cancelAt:Date.now(),updatedAt:Date.now(),updatedBy:R.uid});toast('Đã hủy đơn')}});
    act('reopen',async()=>{closeSheet();if(await confirmSheet('Mở lại đơn?','Đơn sẽ về trạng thái Đang giao để ship xác nhận lại.','Mở lại')){await R.db.doc('orders/'+o.id).update({status:'shipping',updatedAt:Date.now(),updatedBy:R.uid});toast('Đã mở lại')}});
  })}
/* v107: bộ tạo mã QR (byte, mức sửa lỗi M, phiên bản 1–10) – viết riêng, không cần thư viện ngoài */
const QRE=(()=>{const EXP=new Array(512),LOG=new Array(256);for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}for(let i=255;i<512;i++)EXP[i]=EXP[i-255];
  const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
  const gen=n=>{let g=[1];for(let i=0;i<n;i++){const r=new Array(g.length+1).fill(0);for(let j=0;j<g.length;j++){r[j]^=g[j];r[j+1]^=mul(g[j],EXP[i])}g=r}return g};
  const rs=(d,n)=>{const g=gen(n),r=d.concat(new Array(n).fill(0));for(let i=0;i<d.length;i++){const c=r[i];if(c)for(let j=0;j<g.length;j++)r[i+j]^=mul(g[j],c)}return r.slice(d.length)};
  const BL=[0,[10,1,16],[16,1,28],[26,1,44],[18,2,32],[24,2,43],[16,4,27],[18,4,31],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44]];
  const AL=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  const blen=x=>x.toString(2).length;const bch=(d,p)=>{const s=blen(p)-1;let r=d<<s;while(blen(r)>s)r^=p<<(blen(r)-s-1);return (d<<s)|r};
  const MK=[(x,y)=>(x+y)%2==0,(x,y)=>y%2==0,(x,y)=>x%3==0,(x,y)=>(x+y)%3==0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2==0,(x,y)=>x*y%2+x*y%3==0,(x,y)=>(x*y%2+x*y%3)%2==0,(x,y)=>((x+y)%2+x*y%3)%2==0];
  function make(text,forceMask){const by=[...new TextEncoder().encode(String(text))];let v=1,cap=0;
    for(;v<=10;v++){const b=BL[v];cap=b[1]*b[2]+(b[3]?b[3]*b[4]:0);if(4+(v<10?8:16)+by.length*8<=cap*8)break}if(v>10)throw new Error('Nội dung QR quá dài');
    const b=BL[v],bits=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>>i)&1)};put(4,4);put(by.length,v<10?8:16);by.forEach(c=>put(c,8));
    put(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);const dw=[];for(let i=0;i<bits.length;i+=8)dw.push(parseInt(bits.slice(i,i+8).join(''),2));for(let k=0;dw.length<cap;k++)dw.push(k%2?0x11:0xEC);
    const blocks=[];let p=0;for(let i=0;i<b[1];i++){blocks.push(dw.slice(p,p+b[2]));p+=b[2]}for(let i=0;i<(b[3]||0);i++){blocks.push(dw.slice(p,p+b[4]));p+=b[4]}
    const ecs=blocks.map(x=>rs(x,b[0])),all=[];const mx=Math.max(...blocks.map(x=>x.length));for(let i=0;i<mx;i++)blocks.forEach(x=>{if(i<x.length)all.push(x[i])});for(let i=0;i<b[0];i++)ecs.forEach(x=>all.push(x[i]));
    const n=17+4*v,M=[],F=[];for(let y=0;y<n;y++){M.push(new Array(n).fill(false));F.push(new Array(n).fill(false))}
    const set=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
    const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=n||y>=n)continue;const d=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,d!==2&&d!==4)}};
    for(let i=0;i<n;i++){set(6,i,i%2==0);set(i,6,i%2==0)}finder(3,3);finder(n-4,3);finder(3,n-4);
    const al=AL[v];al.forEach((a,i)=>al.forEach((c,j)=>{if((i==0&&j==0)||(i==0&&j==al.length-1)||(i==al.length-1&&j==0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,c+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}));
    const fmt=m=>{const f=bch(m,0x537)^0x5412,g=i=>((f>>>i)&1)==1;for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(8,n-8,true)};
    fmt(0);if(v>=7){const vb=bch(v,0x1F25);for(let i=0;i<18;i++){const d=((vb>>>i)&1)==1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,d);set(c,a,d)}}
    let k=0;for(let r=n-1;r>=1;r-=2){if(r==6)r=5;for(let vt=0;vt<n;vt++)for(let j=0;j<2;j++){const x=r-j,up=((r+1)&2)==0,y=up?n-1-vt:vt;if(!F[y][x]&&k<all.length*8){M[y][x]=((all[k>>>3]>>>(7-(k&7)))&1)==1;k++}}}
    const pen=()=>{let s=0;const run=get=>{for(let a=0;a<n;a++){let c=get(a,0),l=1;for(let i=1;i<=n;i++){const d=i<n?get(a,i):!c;if(d===c)l++;else{if(l>=5)s+=3+l-5;c=d;l=1}}}};run((a,i)=>M[a][i]);run((a,i)=>M[i][a]);
      for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])s+=3}
      const pt=[[1,0,1,1,1,0,1,0,0,0,0],[0,0,0,0,1,0,1,1,1,0,1]];for(let a=0;a<n;a++)for(let i=0;i+11<=n;i++)pt.forEach(q=>{let r1=true,r2=true;for(let t=0;t<11;t++){if(M[a][i+t]!==!!q[t])r1=false;if(M[i+t][a]!==!!q[t])r2=false}if(r1)s+=40;if(r2)s+=40});
      let dk=0;M.forEach(r=>r.forEach(c=>{if(c)dk++}));s+=10*Math.floor(Math.abs(dk*20-n*n*10)/(n*n));return s};
    const flip=m=>{for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!F[y][x]&&MK[m](x,y))M[y][x]=!M[y][x]};
    let best=forceMask,bs=1e9;if(best==null){for(let m=0;m<8;m++){flip(m);fmt(m);const s=pen();if(s<bs){bs=s;best=m}flip(m)}}
    flip(best);fmt(best);return {size:n,version:v,mask:best,isDark:(y,x)=>M[y][x],rows:M}}
  return {make}})();

/* v107: mã QR thanh toán VietQR (Agribank) – chỉ khách thu tiền luôn TTL/NLT, đơn chưa thanh toán; chỉ trên app, không in phiếu */
const QR_BANK={bin:'970422',acc:'3375599999',bank:'MB Bank',name:'Công ty TNHH Nông nghiệp VIBA'};/* v149: đổi tài khoản nhận QR Agribank 3001999926666 → MB 3375599999 (người dùng duyệt 04/12) */
const qrCust=o=>/^(TTL|NLT)/i.test(String(o&&o.cust||'').trim());
const qrOk=o=>!!(o&&qrCust(o)&&!o.paid&&o.status!=='cancel'&&o.no);
const qrSync=o=>{const P=window.vibaPending;return !(P&&o&&P.has('orders/'+o.id))};
const qrNd=o=>{const n=String(o.no||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase(),c=String(o.cust||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();const ok=t=>t.length<=25?t:'';return ok('VIBA '+n+' '+c)||ok('VIBA '+n.replace(/^DH/,'')+' '+c)||(n+' '+c).slice(0,25)};
const qrTlv=(i,v)=>i+String(v.length).padStart(2,'0')+v;
const qrCrc=s=>{let c=0xFFFF;for(const ch of s){c^=ch.charCodeAt(0)<<8;for(let i=0;i<8;i++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')};
const qrPayload=(amt,nd)=>{const p=qrTlv('00','01')+qrTlv('01','12')+qrTlv('38',qrTlv('00','A000000727')+qrTlv('01',qrTlv('00',QR_BANK.bin)+qrTlv('01',QR_BANK.acc))+qrTlv('02','QRIBFTTA'))+qrTlv('53','704')+qrTlv('54',String(Math.round(amt)))+qrTlv('58','VN')+qrTlv('62',qrTlv('08',nd))+'6304';return p+qrCrc(p)};
const QRC=new Map();
const qrUrl=(amt,nd)=>{const k=Math.round(amt)+'|'+nd;if(QRC.has(k))return QRC.get(k);const q=QRE.make(qrPayload(amt,nd)),n=q.size,cs=6,m=4,c=document.createElement('canvas');c.width=c.height=(n+2*m)*cs;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))g.fillRect((x+m)*cs,(y+m)*cs,cs,cs);const u=c.toDataURL('image/png');QRC.set(k,u);return u};
const qrSentGet=no=>{try{const v=JSON.parse(localStorage.getItem('vibaQrSent')||'{}')[no];return v==null?null:v}catch(_){return null}};
const qrMark=(o,amt)=>{try{const m=JSON.parse(localStorage.getItem('vibaQrSent')||'{}');m[o.no]=Math.round(amt);const k=Object.keys(m);if(k.length>300)k.slice(0,k.length-300).forEach(x=>delete m[x]);localStorage.setItem('vibaQrSent',JSON.stringify(m))}catch(_){}};
function qrBox(o,amt,opt){opt=opt||{};amt=Math.round(toNum(amt));if(!qrSync(o))return '<div class="card" style="border:2px dashed #1b6aa5;text-align:center;color:#1b4f7a;font-weight:600">⏳ Đơn chưa đồng bộ – mã QR sẽ hiện khi đơn đã lên máy chủ.</div>';if(!(amt>0))return '';
  const nd=qrNd(o),sent=opt.zalo?qrSentGet(o.no):null;const warn=sent!=null&&sent!==amt?'<div class="alert w" style="margin:8px 0 0;font-size:13px;text-align:left">⚠ Số tiền đã đổi (mã QR đã gửi khách: '+vnd(sent)+'). Bấm <b>Gửi ảnh đơn + mã QR qua Zalo</b> để gửi lại.</div>':'';
  return `<div data-qrbox style="border:2px solid #1b6aa5;border-radius:16px;padding:12px;background:#fff;text-align:center"><div style="font-weight:800;color:#1b6aa5;font-size:15px">💳 ${esc(opt.title||'Mã QR chuyển khoản')}</div>
   <div data-qrfull role="button" aria-label="Phóng to mã QR" style="position:relative;width:180px;height:180px;margin:8px auto 4px;cursor:pointer"><img data-qrimg src="${qrUrl(amt,nd)}" alt="Mã QR chuyển khoản" style="width:180px;height:180px;display:block"><span style="position:absolute;right:-10px;bottom:-6px;background:#1b6aa5;color:#fff;border-radius:10px;padding:2px 7px;font-size:12px;font-weight:700">🔍 Phóng to</span></div>
   <div data-qramt style="font-size:26px;font-weight:900;color:#c0392b">${vnd(amt)}</div><div style="font-size:13px;line-height:1.55;color:#33475b">${QR_BANK.bank} · <b>${QR_BANK.acc}</b><br>${QR_BANK.name}<br>ND: <b style="font-family:monospace;background:#f1f5f9;padding:1px 5px;border-radius:5px">${esc(nd)}</b></div>
   ${opt.zalo?'<button type="button" class="btn block" data-qrzalo style="margin-top:10px;background:#1b6aa5;color:#fff;font-weight:800">📤 Gửi ảnh đơn + mã QR qua Zalo</button>':''}${warn}</div>`}
function qrUpd(b,o,amt){const x=b.querySelector('[data-qrbox]');if(!x)return;amt=Math.round(toNum(amt));if(!(amt>0)){x.style.display='none';return}x.style.display='';x.querySelector('[data-qrimg]').src=qrUrl(amt,qrNd(o));x.querySelector('[data-qramt]').textContent=vnd(amt)}
function bindQr(b,o,get){const f=b.querySelector('[data-qrfull]');if(f)f.onclick=()=>qrFull(o,get());const z=b.querySelector('[data-qrzalo]');if(z)z.onclick=()=>qrShare(o,get())}
function qrFull(o,amt){amt=Math.round(toNum(amt));if(!(amt>0))return;const nd=qrNd(o),w=Math.min(innerWidth-48,360);const x=document.createElement('div');x.style.cssText='position:fixed;inset:0;z-index:10000;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;overflow:auto';
  x.innerHTML=`<div class="tiny muted">Quét bằng app ngân hàng bất kỳ</div><div style="font-weight:800;color:#1b6aa5;font-size:17px;margin-top:4px">Đơn ${esc(o.no)} · ${esc(o.custName||'')}</div><div style="font-size:34px;font-weight:900;color:#c0392b;margin:6px 0">${vnd(amt)}</div><img src="${qrUrl(amt,nd)}" alt="Mã QR chuyển khoản" style="width:${w}px;height:${w}px"><div style="font-size:14px;line-height:1.7;margin-top:8px">${QR_BANK.bank} · <b>${QR_BANK.acc}</b><br>${QR_BANK.name}<br>Nội dung: <b style="font-family:monospace">${esc(nd)}</b></div><div class="tiny muted" style="margin:10px 0">Bấm vào bất kỳ đâu để thu nhỏ</div><button type="button" class="btn block pri" style="max-width:360px;width:100%">Thu nhỏ</button>`;
  x.onclick=()=>x.remove();document.body.appendChild(x)}
async function qrShare(o,amt){amt=Math.round(toNum(amt));if(!(amt>0))return;const nd=qrNd(o);toast('Đang tạo ảnh QR…');let url;try{url=await orderImage(o,{amt,nd})}catch(e){toast('Không tạo được ảnh QR');return}qrMark(o,amt);
  const name='QR_'+String(o.no||'')+'_'+String(o.custName||'').replace(/[^\p{L}\p{N}]+/gu,'_').slice(0,40)+'.png';const share=async()=>{const blob=await (await fetch(url)).blob();const f=new File([blob],name,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Thanh toán đơn '+o.no});return true}return false};
  try{if(await share())return}catch(e){if(e&&e.name==='AbortError')return}
  openSheet('Ảnh QR đơn '+o.no,`<img src="${url}" style="width:100%;border-radius:12px;border:1px solid var(--line,#e3e8ef);background:#fff"><button class="btn block pri" id="qsShare">📤 Gửi ảnh (Zalo, Messenger…)</button><a class="btn block" id="qsDl" href="${url}" download="${esc(name)}">⬇️ Tải ảnh về máy</a><div class="tiny muted">Bấm Gửi ảnh → chọn Zalo → chọn khách. Hoặc nhấn giữ vào ảnh để lưu rồi gửi.</div>`,b=>{b.querySelector('#qsShare').onclick=async()=>{try{if(!(await share()))b.querySelector('#qsDl').click()}catch(e){if(e&&e.name!=='AbortError')b.querySelector('#qsDl').click()}}})}
async function qrAfter(no){for(let i=0;i<24;i++){const o=R.orders.find(x=>x.id===no);if(o&&qrSync(o)){if(qrOk(o))orderDetail(o);return}await new Promise(r=>setTimeout(r,250))}}
/* hình thức thanh toán: tiền mặt / chuyển khoản (CK bắt buộc ảnh giao dịch) */
const PM_NAME={cash:'Tiền mặt',transfer:'Chuyển khoản'};
function pmSeg(m){return `<div><div class="tiny muted" style="margin-bottom:6px;font-weight:600">Hình thức thanh toán</div><div class="seg">${['cash','transfer'].map(k=>`<button type="button" data-pm="${k}" class="${m===k?'on':''}">${k==='cash'?'💵 Tiền mặt':'🏦 Chuyển khoản'}</button>`).join('')}</div></div>`}
function pmPhotos(m,list,key,lab){return m==='transfer'?`<div><div class="tiny muted" style="margin-bottom:6px;font-weight:600">${lab||'Ảnh giao dịch chuyển khoản'} <span style="color:#d33">(bắt buộc)</span></div>${photoStrip(list,true,key)}</div>`:''}
function pmCheck(m,photos){if(m!=='cash'&&m!=='transfer')return 'Chọn hình thức thanh toán: Tiền mặt hoặc Chuyển khoản.';if(m==='transfer'&&!(photos||[]).length)return 'Thanh toán chuyển khoản bắt buộc chụp ảnh giao dịch.';return ''}
function paySheet(o){const st={amt:orderTotal(o),photos:[],pm:''};const draw=b=>{b.innerHTML=`<div class="card"><div class="totalbar"><span class="muted">Tiền hàng</span><span class="money">${vnd(orderTotal(o))}</span></div></div>
   <label class="f">Số tiền đã thu<input id="pyAmt" inputmode="numeric" class="num" value="${esc(st.amt)}"></label>
   ${pmSeg(st.pm)}${pmPhotos(st.pm,st.photos,'p')}<div id="pyMsg"></div>
   <button class="btn block pri" id="pySave">Lưu đã thanh toán</button>`;b.querySelectorAll('[data-pm]').forEach(x=>x.onclick=()=>{st.pm=x.dataset.pm;draw(b)});
   bindPhotos(b,()=>st.photos,()=>draw(b));b.querySelector('#pyAmt').oninput=e=>st.amt=e.target.value;
   b.querySelector('#pySave').onclick=async e=>{const e2=pmCheck(st.pm,st.photos);if(e2){b.querySelector('#pyMsg').innerHTML='<div class="alert r">'+e2+'</div>';return}e.target.disabled=true;try{const ids=await savePhotos(st.photos,o.id,'pay');await R.db.doc('orders/'+o.id).update({paid:true,paidAt:Date.now(),paidAmount:Math.round(toNum(st.amt)),paidBy:R.mode==='ship'?'ship':'sale',payMethod:st.pm,payPhotos:(o.payPhotos||[]).concat(ids),updatedAt:Date.now(),updatedBy:R.uid});toast('Đã cập nhật thanh toán');closeSheet()}catch(x){e.target.disabled=false;toast('Không lưu được ('+(x.code||'lỗi')+')')}}};
  openSheet('Thanh toán '+o.no,'',draw)}

/* ================= SHIP: GIAO HÀNG ================= */
/* v73: giao thiếu → phần còn lại thành đơn giao bù (đơn mới, ở mục chờ giao cho ship tuyến nhận) */
const boShort=(o,lines)=>{const out=[];for(const ol of (o.lines||[])){if(isFee(ol)||ol.extra)continue;const dl=lines.find(x=>x.code===ol.code&&!x.extra);const miss=r3(toNum(ol.qty)-(dl?toNum(dl.qty):0));if(miss>1e-9)out.push(Object.assign({},ol,{qty:miss,gift:0,promo:0,swap:0,ret:0}))}return out};
const boChip=o=>o.backorder?'<span class="chip" style="background:#fff3e0;color:#b25e00">↪ Giao bù đơn '+esc(o.parentNo||'')+'</span>':o.boNo?'<span class="chip" style="background:#fdeede;color:#b25e00">Giao thiếu → đơn bù '+esc(o.boNo)+'</span>':'';
function deliverSheet(o,pre,preMsg){const d=pre||{lines:o.lines.map(l=>Object.assign({},l,{src:'Giá trên đơn',listPrice:l.listPrice!=null?l.listPrice:l.price})),paid:!!o.paid,paidAmount:'',payPhotos:[],retPhotos:[],supPhotos:[],badPhotos:[],traPhotos:[],outside:!!o.outside,note:''};
  const draw=b=>{const total=orderTotal(d);const hasRet=d.lines.some(l=>toNum(l.ret)||toNum(l.swap)||toNum(l.bad));
    b.innerHTML=`<div class="group"><div class="row"><div class="grow"><div class="t">${esc(o.custName)}</div><div class="s">${esc(o.address||'')}</div></div></div></div>
    <div class="tiny muted">Sửa lại số lượng thực giao, đổi/trả hoặc giá nếu khác đơn.</div>
    <div class="list">${d.lines.map((l,i)=>lineCard(l,i,null,{qtyLabel:'SL thực giao',sup:1})).join('')}</div>
    <button class="btn block" id="dvAdd" style="border:2px dashed var(--accent,#1b6aa5);color:var(--accent,#1b6aa5);font-weight:700">＋ Thêm sản phẩm khác (ngoài đơn)</button>
    <div class="group"><div class="toggle"><div><div style="font-weight:600">Khách đã thanh toán</div><div class="tiny muted">${o.paid?'Sale đã ghi nhận thu '+vnd(o.paidAmount):'Bật nếu bạn thu tiền khi giao'}</div></div><input type="checkbox" class="sw" id="dvPaid" ${d.paid?'checked':''} ${o.paid?'disabled':''} aria-label="Đã thanh toán"></div>
     ${d.paid&&!o.paid?`<div class="row" style="flex-direction:column;align-items:stretch;gap:10px"><label class="f">Số tiền đã thu<input id="dvAmt" inputmode="numeric" class="num" value="${esc(d.paidAmount===''?total:d.paidAmount)}"></label>${pmSeg(d.payMethod)}${d.payMethod==='transfer'&&qrOk(o)?qrBox(o,Math.round(d.paidAmount===''?total:toNum(d.paidAmount)),{title:'Khách quét mã để chuyển khoản'}):''}${pmPhotos(d.payMethod,d.payPhotos,'pay',d.payMethod==='transfer'&&qrOk(o)?'Khách chuyển xong → <b>chụp màn hình giao dịch</b> trên máy khách':'')}</div>`:''}
     ${hasRet?`<div class="row" style="flex-direction:column;align-items:stretch;gap:6px">${phCard(d,d.lines,'dvPh')}</div>`:''}
     <div class="toggle"><div><div style="font-weight:600">Đơn ship ngoài</div><div class="tiny muted">Tính công riêng, trả ngay (${vnd(ST().shipFeeOut)}/đơn)</div></div><input type="checkbox" class="sw" id="dvOut" ${d.outside?'checked':''} aria-label="Đơn ship ngoài"></div></div>
    <label class="f">Ghi chú giao hàng<input id="dvNote" value="${esc(d.note)}" placeholder="VD: khách hẹn chuyển khoản tối"></label>
    <div class="card"><div class="totalbar"><span class="muted">Tổng tiền hàng</span><span class="money">${vnd(total)}</span></div></div>
    ${d._bo==='ask'?(()=>{const t1=isoAdd(today(),1),t2=isoAdd(today(),2);return `<div class="card stack" id="dvBo" style="gap:10px;border:2px solid #e8a33d;background:#fffaf0"><div style="font-weight:800;font-size:17px">⚠️ Giao thiếu so với đơn</div>
      <div class="group">${d._boList.map((x,i)=>`<label class="row" style="gap:10px;cursor:pointer"><input type="checkbox" data-boi="${i}" ${x.on?'checked':''} style="width:22px;height:22px"><div class="grow"><div class="t">${esc(x.name)}</div><div class="s">Đặt ${fmt(x.qty+(toNum((d.lines.find(l=>l.code===x.code&&!l.extra)||{}).qty)||0))} · giao ${fmt(toNum((d.lines.find(l=>l.code===x.code&&!l.extra)||{}).qty)||0)} → <b style="color:#b25e00">còn thiếu ${fmt(x.qty)} ${esc(x.unit||'')}</b></div></div></label>`).join('')}</div>
      <button class="btn block pri" id="dvBoNo">✅ Xác nhận đã giao (không giao bù)</button>
      <div style="border-top:1px dashed #e8a33d;padding-top:10px" class="stack"><div class="tiny muted">Nếu khách vẫn lấy phần còn thiếu: tích sản phẩm cần giao bù, chọn ngày rồi bấm nút dưới – app tạo <b>đơn giao bù</b> (cùng khách, cùng giá) ở mục <b>Đơn chờ người giao</b> cho ship tuyến nhận.</div>
      <div class="seg"><button data-bod="${t1}" class="${d._boDate===t1?'on':''}">Ngày mai ${dm(t1)}</button><button data-bod="${t2}" class="${d._boDate===t2?'on':''}">${wdName(t2)} ${dm(t2)}</button><button data-bod="${today()}" class="${d._boDate===today()?'on':''}">Hôm nay</button></div>
      <button class="btn block" id="dvBoYes" ${d._boList.some(x=>x.on)?'':'disabled'} style="border:2px solid #e8a33d;color:#b25e00;font-weight:700">＋ Xác nhận đã giao + tạo đơn giao bù</button></div><a href="#" id="dvBoBack" class="tiny" style="text-align:center;color:var(--accent)">← Sửa lại số lượng</a></div>`})():''}
    <div id="dvMsg"></div>${d._bo==='ask'?'':'<button class="btn block pri" id="dvSave">Xác nhận đã giao</button>'}`;
    bindLineCards(b,d,()=>draw(b));{const ad=b.querySelector('#dvAdd');if(ad)ad.onclick=()=>{pickProduct(o.cust,p=>{if(!p)return;const ex=d.lines.find(l=>l.code===p.code&&l.extra);if(ex)ex.qty=r3(toNum(ex.qty)+1);else{const dp=defaultPrice(o.cust,p.code);d.lines.push({code:p.code,name:p.name,unit:p.unit,qty:1,promo:0,swap:0,ret:0,price:dp.p,listPrice:dp.p,src:dp.src||'Giá bán khách',g:1,extra:1})}});/* đóng hoặc chọn xong → mở lại màn Giao đơn, giữ nguyên số đã nhập */sheetClose=()=>setTimeout(()=>deliverSheet(o,d),0)}}bindPhotos(b,k=>k==='pay'?d.payPhotos:['sup','bad','tra'].includes(k)?phList(d,k):d.retPhotos,()=>draw(b));
    const p=b.querySelector('#dvPaid');p.onchange=()=>{d.paid=p.checked;draw(b)};b.querySelectorAll('[data-pm]').forEach(x=>x.onclick=()=>{d.payMethod=x.dataset.pm;draw(b)});const dvA=()=>Math.round(d.paidAmount===''?orderTotal(d):toNum(d.paidAmount));const a=b.querySelector('#dvAmt');if(a)a.oninput=()=>{d.paidAmount=a.value;qrUpd(b,o,dvA())};bindQr(b,o,dvA);
    b.querySelector('#dvOut').onchange=e=>d.outside=e.target.checked;b.querySelector('#dvNote').oninput=e=>d.note=e.target.value;
    {$$('[data-boi]',b).forEach(x=>x.onchange=()=>{d._boList[+x.dataset.boi].on=x.checked;draw(b)});$$('[data-bod]',b).forEach(x=>x.onclick=()=>{d._boDate=x.dataset.bod;draw(b)});const by=b.querySelector('#dvBoYes');if(by)by.onclick=()=>{d._bo='yes';draw(b);b.querySelector('#dvSave').click()};const bn=b.querySelector('#dvBoNo');if(bn)bn.onclick=()=>{d._bo='no';draw(b);b.querySelector('#dvSave').click()};const bk=b.querySelector('#dvBoBack');if(bk)bk.onclick=ev=>{ev.preventDefault();d._bo=undefined;draw(b)}}
    if(b.querySelector('#dvSave'))b.querySelector('#dvSave').onclick=async e=>{const m=b.querySelector('#dvMsg');const lines=d.lines.map(l=>({code:l.code,name:l.name,unit:l.unit,qty:r3(toNum(l.qty)),promo:r3(toNum(l.promo)),gift:r3(toNum(l.gift)),disc:Math.min(100,Math.max(0,r3(toNum(l.disc)))),g:l.g?1:0,swap:r3(toNum(l.swap)),bad:r3(toNum(l.bad)),ret:r3(toNum(l.ret)),price:Math.round(toNum(l.price)),listPrice:l.listPrice==null?null:Math.round(toNum(l.listPrice)),...(l.extra?{extra:1}:{})}));
      /* v105: cho phép trả nhiều hơn số giao (hàng trả lô cũ) */
      if(d._bo===undefined||d._bo==='ask'){const sh=boShort(o,lines);if(sh.length){const prev=d._boList||[];d._boList=sh.map(x=>Object.assign(x,{on:(prev.find(y=>y.code===x.code)||{on:true}).on}));d._bo='ask';d._boDate=d._boDate||isoAdd(today(),1);draw(b);const bx=b.querySelector('#dvBo');if(bx)bx.scrollIntoView({block:'center'});return}d._bo=null}
      {const mt=phMiss(lines,d);if(mt.length){m.innerHTML='<div class="alert r">Bắt buộc chụp: '+mt.join(', ')+'.</div>';const sc=b.querySelector('[id^="dvPh-"]');if(sc)sc.scrollIntoView({block:'center'});return}}
      if(false){d._noPhotoOk=1;m.innerHTML='<div class="alert w">Có hàng hỗ trợ / trả nhưng chưa chụp ảnh. Bấm xác nhận lần nữa nếu vẫn muốn lưu.</div>';return}
      if(!o.paid&&d.paid){const e2=pmCheck(d.payMethod,d.payPhotos);if(e2){m.innerHTML='<div class="alert r">'+e2+'</div>';return}}
      e.target.disabled=true;const gpL=geoSoft();gpL.catch(()=>{});try{const jobs=[];const pid=(list,kd)=>list.map(p=>{if(p.id)return p.id;const id=o.id+'-'+kd+'-'+uidShort();jobs.push(()=>R.db.doc('photos/'+id).set({data:p.data,orderId:o.id,kind:kd,by:R.uid,at:Date.now()}).then(()=>{R.photoCache.set(id,p.data);p.id=id}));return id});const pay=pid(d.payPhotos,'pay'),ret=pid(d.retPhotos,'ret'),sp=pid(d.supPhotos||[],'sup'),bd=pid(d.badPhotos||[],'bad'),trp=pid(d.traPhotos||[],'tra');const total=lines.reduce((s,l)=>s+lineAmt(l),0);
        const up={lines,total,status:'done',...(lines.some(l=>l.extra)?{extraBy:R.uid}:{}),shipId:o.shipId||R.uid,doneAt:Date.now(),outside:!!d.outside,retPhotos:(o.retPhotos||[]).concat(ret),supPhotos:(o.supPhotos||[]).concat(sp),badPhotos:(o.badPhotos||[]).concat(bd),traPhotos:(o.traPhotos||[]).concat(trp),updatedAt:Date.now(),updatedBy:R.uid};
        if(!o.saleLines)up.saleLines=o.lines;
        const boL=d._bo==='yes'?boShort(o,lines).filter(x=>(d._boList||[]).some(y=>y.code===x.code&&y.on)):[];let boNo=null;if(boL.length){boNo=o.no+'-B';for(let k=2;R.orders.some(x=>x.id===boNo)&&k<20;k++)boNo=o.no+'-B'+k;up.boNo=boNo}else if(d._bo==='no'&&boShort(o,lines).length)up.shortNoBo=1;
        const mkBO=async()=>{if(!boNo)return;const L=boL.map(x=>({code:x.code,name:x.name,unit:x.unit,qty:x.qty,promo:0,gift:0,disc:toNum(x.disc)||0,g:x.g?1:0,swap:0,ret:0,price:Math.round(toNum(x.price)),listPrice:x.listPrice==null?null:Math.round(toNum(x.listPrice))}));
          await R.db.doc('orders/'+boNo).set({no:boNo,date:today(),dlvDate:d._boDate||isoAdd(today(),1),status:'new',shipId:null,saleId:o.saleId,ownerSale:o.ownerSale||null,cust:o.cust,custName:o.custName,address:o.address||'',phone:o.phone||'',lines:L,total:L.reduce((t,l)=>t+lineAmt(l),0),note:'Giao bù đơn '+o.no+(o.note?' | '+o.note:''),paid:false,paidAmount:0,backorder:1,parentNo:o.no,shipMode:o.shipMode||'co',createdAt:Date.now(),createdBy:R.uid});toast('✓ Đã tạo đơn giao bù '+boNo)};if(d.note)up.note=(o.note?o.note+' | ':'')+'Giao: '+d.note;
        if(!o.paid&&d.paid){up.paid=true;up.paidAmount=Math.round(d.paidAmount===''?total:toNum(d.paidAmount));up.paidBy='ship';up.payMethod=d.payMethod;up.paidAt=Date.now();up.payPhotos=(o.payPhotos||[]).concat(pay)}
        /* v66: đóng màn hình ngay – đơn chuyển sang Đã giao tức thì; ảnh và đơn gửi song song phía sau */closeSheet();toast('Đang lưu đơn '+o.no+'…');const ref=R.db.doc('orders/'+o.id);
        (async()=>{try{await Promise.all([ref.update(up),...jobs.map(f=>f())]);toast('✓ Đã giao đơn '+o.no);mkBO().catch(()=>toast('⚠ Chưa tạo được đơn giao bù '+boNo+' – báo sale lên đơn'));gpL.then(c=>learnLoc(o,c)).catch(()=>{})}
          catch(x){try{const g=await ref.get();const y=g.data()||{};if(y.status==='done'&&y.doneAt===up.doneAt){await Promise.all(jobs.map(f=>f())).catch(()=>{});toast('✓ Đã giao đơn '+o.no);mkBO().catch(()=>{});return}}catch(_){}
            toast('⚠ Chưa lưu được đơn '+o.no+' (mạng yếu)');d._noPhotoOk=1;deliverSheet(R.orders.find(z=>z.id===o.id)||o,d,'<div class="alert r">Chưa lưu được (mạng yếu?). Bấm Xác nhận đã giao lần nữa.</div>')}})()}catch(x){e.target.disabled=false;m.innerHTML='<div class="alert r">Không lưu được ('+esc(x.code||'lỗi')+').</div>'}}};
  openSheet('Giao đơn '+o.no,'',b=>{draw(b);if(preMsg){const m=b.querySelector('#dvMsg');if(m)m.innerHTML=preMsg}})}
/* v71: ship huỷ đơn đã nhận – bắt buộc chọn lý do + ghi chi tiết; ảnh không bắt buộc */
const CX_REASONS=['Khách không nhận hàng','Khách báo huỷ','Cửa hàng đóng cửa','Không liên lạc được','Sai địa chỉ','Hàng không đạt','Lý do khác'];
/* v72: ship bấm nhầm "Nhận giao" → trả đơn về Chờ giao (đơn chưa giao, chưa thu tiền) */
async function shipUnclaim(o){if(!o)return;const cur=R.orders.find(x=>x.id===o.id)||o;if(cur.status!=='shipping'||cur.shipId!==R.uid){toast('Đơn không còn ở trạng thái bạn đang giao.');return}
  if(!await confirmSheet('Trả đơn '+o.no+' về chờ giao?','Đơn của <b>'+esc(o.custName)+'</b> sẽ về mục <b>Đơn chờ người giao</b> để bạn hoặc ship khác nhận lại. Dùng khi bấm nhầm Nhận giao.','↩ Trả về chờ giao'))return;
  try{await R.db.doc('orders/'+o.id).update({status:'new',shipId:null,shipAt:null,unclaimBy:R.uid,unclaimAt:Date.now(),fail:null,updatedAt:Date.now(),updatedBy:R.uid});toast('Đã trả đơn '+o.no+' về chờ giao')}catch(e){toast('Không lưu được ('+(e.code||'lỗi')+')')}}
function shipCancel(o,pre){if(!o)return;const d=pre||{r:'',t:'',photos:[]};
  const draw=b=>{const okR=d.r&&String(d.t).trim().length>=5;
    b.innerHTML=`<div class="group"><div class="row"><div class="grow"><div class="t">${esc(o.custName)}</div><div class="s">${esc(o.address||'')} · ${vnd(orderTotal(o))}</div></div></div></div>
    <div style="font-weight:700">Lý do huỷ <span style="color:var(--bad,#d64545)">*</span></div>
    <div style="display:flex;flex-wrap:wrap;gap:8px">${CX_REASONS.map(x=>`<button type="button" class="chip" data-cxr="${esc(x)}" style="padding:8px 12px;font-size:14px;font-weight:600;cursor:pointer;${d.r===x?'background:#1b6aa5;color:#fff':'background:#fff;border:1px solid #cfd8e3;color:var(--fg)'}">${esc(x)}</button>`).join('')}</div>
    <label class="f">Ghi rõ chi tiết <span style="color:var(--bad,#d64545)">*</span><textarea id="cxT" rows="3" placeholder="VD: quản lý cửa hàng báo đủ hàng, hẹn giao lại thứ 6">${esc(d.t)}</textarea></label>
    <div class="tiny muted">Bắt buộc chọn lý do và ghi chi tiết (ít nhất 5 ký tự). Sale lên đơn và quản lý sẽ thấy lý do này. Hàng trên đơn mang về kho hoặc giao đơn khác.</div>
    <div class="group"><div class="row" style="flex-direction:column;align-items:stretch;gap:6px"><div class="tiny muted" style="font-weight:600">📷 Ảnh (không bắt buộc) – cửa hàng đóng cửa / phiếu từ chối nhận</div>${photoStrip(d.photos,true,'cx')}</div></div>
    <div id="cxMsg"></div><button class="btn block danger" id="cxGo" ${okR?'':'disabled'} style="${okR?'background:#d64545;color:#fff':''}">Xác nhận huỷ đơn</button>`;
    $$('[data-cxr]',b).forEach(x=>x.onclick=()=>{d.r=x.dataset.cxr;draw(b)});
    const t=b.querySelector('#cxT');t.oninput=()=>{const was=d.r&&String(d.t).trim().length>=5;d.t=t.value;const now=d.r&&String(d.t).trim().length>=5;if(was!==now){const g=b.querySelector('#cxGo');g.disabled=!now;g.style.cssText=now?'background:#d64545;color:#fff':''}};
    bindPhotos(b,()=>d.photos,()=>draw(b));
    b.querySelector('#cxGo').onclick=async e=>{const m=b.querySelector('#cxMsg');if(!d.r)return m.innerHTML='<div class="alert r">Chọn lý do huỷ.</div>';if(String(d.t).trim().length<5)return m.innerHTML='<div class="alert r">Ghi rõ chi tiết lý do (ít nhất 5 ký tự).</div>';
      const cur=R.orders.find(x=>x.id===o.id)||o;if(cur.status!=='shipping'||cur.shipId!==R.uid)return m.innerHTML='<div class="alert r">Đơn không còn ở trạng thái bạn đang giao.</div>';
      e.target.disabled=true;try{const ids=[],jobs=[];for(const p of d.photos){if(p.id){ids.push(p.id);continue}const id=o.id+'-cx-'+uidShort();ids.push(id);jobs.push(R.db.doc('photos/'+id).set({data:p.data,orderId:o.id,kind:'cancel',by:R.uid,at:Date.now()}))}
        await Promise.all(jobs);await R.db.doc('orders/'+o.id).update({status:'cancel',prevStatus:cur.status,cancelBy:R.uid,cancelAt:Date.now(),cancelReason:d.r,cancelNote:String(d.t).trim(),cancelPhotos:ids,updatedAt:Date.now(),updatedBy:R.uid});
        closeSheet();toast('Đã huỷ đơn '+o.no)}catch(x){e.target.disabled=false;m.innerHTML='<div class="alert r">Không lưu được ('+esc(x.code||'lỗi')+'). Thử lại.</div>'}}};
  openSheet('Huỷ đơn '+o.no,'',draw)}
const cxHtml0=o=>o.status==='cancel'&&o.cancelReason?`<div style="margin-top:6px;background:#fff6f6;border-left:3px solid #d64545;padding:6px 10px;border-radius:8px;font-size:14px"><b>Lý do huỷ:</b> ${esc(o.cancelReason)}${o.cancelNote?' – '+esc(o.cancelNote):''}<div class="tiny muted">${esc(staffName(o.cancelBy))}${o.cancelAt?' · '+new Date(toNum(o.cancelAt)).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}):''}</div></div>`:'';
/* v137: ship báo KHÔNG GIAO ĐƯỢC → Vận đơn quyết định (giao lại / chuyển tuyến / huỷ) → thủ kho xác nhận nhận lại hàng */
const FX_R=['Khách huỷ / không nhận','Cửa hàng đóng cửa','Sai địa chỉ','Không liên lạc được','Hàng không đạt','Nhầm tuyến giao','Trùng đơn khác'],FX_S=['Giao lại ngày mai','Giao ngày khác','Đề nghị huỷ'],FX_DUP='Trùng đơn khác';
const fxOn=o=>!!(o&&o.fail&&o.status==='shipping');
/* v138: sale phụ trách khách xét duyệt; khách chưa có sale (Sale công ty) → Quản lý duyệt */const csAct=o=>((csOf(o.cust,o.address))||[]).filter(x=>{const y=R.staff.get(x);return y&&y.role==='sale'&&y.active!==false});/* sale phụ trách = sale được gán cho khách (điểm giao); khách chưa gán → theo saleOf nếu là sale */const fxSale=o=>{const L=csAct(o),so=saleOf(o);if(L.length)return L.includes(so)?so:L[0];const st=so&&R.staff.get(so);return st&&st.role==='sale'&&st.active!==false?so:''};const fxWho=o=>{const s=fxSale(o);return s?'sale '+staffName(s):'Quản lý'};const fxCan=o=>{const s=fxSale(o);return R.mode==='sale'?s===R.uid:R.mode==='admin'&&!s};
const retQ=l=>r3(toNum(l.qty)+giftQ(l)+toNum(l.swap)+toNum(l.bad));
const retNeed=o=>false;/* v148: bỏ bước thủ kho nhận lại hàng đơn huỷ (người dùng duyệt 04/12) */
const fxTime=t=>t?new Date(toNum(t)).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}):'';
const fxHtml=o=>{if(fxOn(o)){const f=o.fail,old=Date.now()-toNum(f.at)>864e5;return `<div style="margin-top:6px;background:#fff8e6;border-left:3px solid #e0a100;padding:6px 10px;border-radius:8px;font-size:14px"><b>⚠️ Không giao được:</b> ${esc(f.reason)}${f.note?' – '+esc(f.note):''}${f.sug?'<div class="tiny">Đề xuất: <b>'+esc(f.sug)+'</b></div>':''}<div class="tiny muted">${esc(staffName(f.by))} · ${fxTime(f.at)}${(f.photos||[]).length?' · 📷 '+f.photos.length+' ảnh':''} · <b style="color:${old?'#d64545':'#b06f00'}">${old?'⏰ quá 24 giờ – chờ '+esc(fxWho(o))+' duyệt':'⏳ chờ '+esc(fxWho(o))+' duyệt'}</b></div></div>`}
  if(o.status==='cancel'&&o.ret&&o.ret.need&&o.ret.done)return o.ret.done?`<div class="tiny" style="margin-top:4px;color:#1e8a4c;font-weight:600">📦 Kho đã nhận lại hàng · ${esc(staffName(o.ret.by))} ${fxTime(o.ret.at)}${o.ret.pn?' · '+esc(o.ret.pn):''}${(o.ret.short||[]).length?' · <span style="color:#d64545">thiếu '+o.ret.short.map(s=>esc(s.name)+' '+fmt(s.q)).join(', ')+' – ghi nợ ship</span>':''}</div>`:'<div class="tiny" style="margin-top:4px;color:#b35400;font-weight:600">📦 Hàng chờ thủ kho nhận lại</div>';return ''};
const cxHtml=o=>cxHtml0(o)+fxHtml(o);
function shipFail(o){if(!o)return;const f=o.fail||{};const d={r:f.reason||'',t:f.note||'',s:f.sug||'',photos:(f.photos||[]).map(id=>({id}))};
  const ok=()=>!!d.r&&(d.r!==FX_DUP||String(d.t).trim().length>=4);
  const chips=(L,cur,k)=>L.map(x=>`<button type="button" class="chip" data-${k}="${esc(x)}" style="padding:8px 12px;font-size:14px;font-weight:600;cursor:pointer;${cur===x?'background:#1b6aa5;color:#fff':'background:#fff;border:1px solid #cfd8e3;color:var(--fg)'}">${esc(x)}</button>`).join('');
  const draw=b=>{b.innerHTML=`<div class="group"><div class="row"><div class="grow"><div class="t">${esc(o.custName)}</div><div class="s">${esc(o.address||'')} · ${vnd(orderTotal(o))}</div></div></div></div>
    <div style="font-weight:700">Lý do <span style="color:#d64545">*</span></div><div style="display:flex;flex-wrap:wrap;gap:8px">${chips(FX_R,d.r,'fxr')}</div>
    <div class="group"><div class="row" style="flex-direction:column;align-items:stretch;gap:6px"><div class="tiny muted" style="font-weight:600">📷 Ảnh (không bắt buộc) – cửa hàng đóng cửa / phiếu từ chối nhận</div>${photoStrip(d.photos,true,'fx')}</div></div>
    <label class="f">Ghi chú ${d.r===FX_DUP?'<span style="color:#d64545">* ghi số đơn bị trùng</span>':'(không bắt buộc)'}<textarea id="fxT" rows="2" placeholder="${d.r===FX_DUP?'VD: trùng đơn 0007 Hằng lên':'VD: quản lý cửa hàng hẹn thứ 6 nhận'}">${esc(d.t)}</textarea></label>
    <div style="font-weight:700">Đề xuất</div><div style="display:flex;flex-wrap:wrap;gap:8px">${chips(FX_S,d.s,'fxs')}</div>
    <div style="color:#d64545;font-weight:600;font-size:14px;line-height:1.45">Đơn chuyển cho <b>${esc(fxWho(o))}</b> xét duyệt giao lại hoặc huỷ – ship không tự huỷ đơn. Hàng vẫn tính trên xe cho tới khi thủ kho xác nhận nhận lại.</div>
    <div id="fxMsg"></div><button class="btn block pri" id="fxGo" ${ok()?'':'disabled'}>Gửi ${esc(fxWho(o))} duyệt</button>`;
    $$('[data-fxr]',b).forEach(x=>x.onclick=()=>{d.r=x.dataset.fxr;draw(b)});$$('[data-fxs]',b).forEach(x=>x.onclick=()=>{d.s=d.s===x.dataset.fxs?'':x.dataset.fxs;draw(b)});
    const t=b.querySelector('#fxT');t.oninput=()=>{d.t=t.value;b.querySelector('#fxGo').disabled=!ok()};
    bindPhotos(b,()=>d.photos,()=>draw(b));
    b.querySelector('#fxGo').onclick=async e=>{const m=b.querySelector('#fxMsg');if(!ok())return m.innerHTML='<div class="alert r">'+(d.r?'Ghi số đơn bị trùng.':'Chọn lý do.')+'</div>';
      const cur=R.orders.find(x=>x.id===o.id)||o;if(cur.status!=='shipping'||cur.shipId!==R.uid)return m.innerHTML='<div class="alert r">Đơn không còn ở trạng thái bạn đang giao.</div>';
      e.target.disabled=true;try{const ids=await savePhotos(d.photos,o.id,'fail');await R.db.doc('orders/'+o.id).update({fail:{reason:d.r,note:String(d.t).trim(),sug:d.s||'',photos:ids,by:R.uid,at:Date.now()},updatedAt:Date.now(),updatedBy:R.uid});closeSheet();toast('Đã gửi '+fxWho(o)+' duyệt – đơn '+o.no)}catch(x){e.target.disabled=false;m.innerHTML='<div class="alert r">Không lưu được ('+esc(x.code||'lỗi')+'). Thử lại.</div>'}}};
  openSheet('Không giao được – đơn '+o.no,'',draw)}
function fxList(){return R.orders.filter(fxOn).sort((a,b)=>toNum(a.fail.at)-toNum(b.fail.at))}
const fxLog=(o,act,x)=>(o.failLog||[]).concat([Object.assign({},o.fail,{act,actBy:R.uid,actAt:Date.now()},x||{})]);
const fxBar=()=>{const n=fxList().length;return n?`<button id="vdX" class="btn block" style="display:flex;justify-content:space-between;align-items:center;gap:8px;white-space:normal;text-align:left;line-height:1.35;color:#b06f00;border:1.5px solid #f0d9a8;background:#fff8e6;font-weight:700"><span>⚠️ Không giao được: ${n} đơn chờ sale duyệt</span><span>›</span></button>`:''};
function vdFailView(v,mine){const L=mine?fxList().filter(o=>fxSale(o)===R.uid):fxList();
  v.innerHTML=`<h1 class="big">${mine?'Duyệt đơn không giao được':'Vận đơn'}</h1><div class="stack"><div class="seg"><button data-fxb="1">‹ ${mine?'Đơn của tôi':'Vận đơn'}</button><button class="on" style="font-weight:700">⚠️ Không giao được ${L.length}</button></div>
   <div class="tiny muted" style="padding-left:4px">${mine?'Ship báo không giao được đơn của khách bạn phụ trách. Bạn chọn giao lại, chuyển tuyến hoặc huỷ – chỉ sale phụ trách được huỷ đơn đã nhận giao.':'Sale phụ trách khách xét duyệt. Khách chưa có sale (Sale công ty) do Quản lý duyệt. '+(R.mode==='admin'?'':'Tài khoản chỉ xem.')}</div>
   ${L.map(o=>{const can=fxCan(o),f=o.fail,dup=f.reason===FX_DUP,old=Date.now()-toNum(f.at)>864e5;const mm=dup&&String(f.note||'').match(/\d{3,}/g);const twin=mm&&R.orders.find(x=>x.id!==o.id&&x.status!=='cancel'&&mm.some(n=>String(x.no).endsWith(n)));
     const xb=lab=>`<button class="btn sm" data-fxa="cancel" data-id="${esc(o.id)}" style="color:#d64545;border:1.5px solid #f2c4c4;background:#fff">${lab}</button>`;
     return `<div class="card stack" style="gap:6px;border-left:4px solid ${old?'#d64545':'#e0a100'}"><div class="hrow" style="justify-content:space-between;flex-wrap:nowrap"><b class="ell">${esc(o.custName)}</b><span class="tiny muted" style="white-space:nowrap">${vnd(orderTotal(o))}</span></div>
      <div class="tiny muted ell">${esc(o.no)} · 🚚 ${esc(staffName(o.shipId))} · hẹn ${dm(o.dlvDate||o.date)}</div>${mine?'':`<div class="tiny" style="font-weight:700;color:#7c6cf0">👤 Người duyệt: ${esc(fxWho(o))}</div>`}
      <div class="hrow"><span class="chip" style="background:#fff4dc;color:#b06f00">${esc(f.reason)}</span>${(f.photos||[]).length?`<button class="chip" data-fxp="${esc(o.id)}" style="border:0;cursor:pointer">📷 ${f.photos.length} ảnh</button>`:''}${f.sug?`<span class="chip b">${esc(f.sug)}</span>`:''}<span class="tiny" style="margin-left:auto;font-weight:700;color:${old?'#d64545':'var(--muted)'}">${old?'⏰ ':''}${fxTime(f.at)}</span></div>
      ${f.note?`<div class="small">📝 ${esc(f.note)}</div>`:''}
      ${can?`<div class="hrow">${dup?(twin?`<button class="btn sm" data-fxo="${esc(twin.id)}">Mở đơn ${esc(twin.no)}</button>`:'')+xb('✕ Huỷ – trùng'):(f.reason==='Nhầm tuyến giao'?`<button class="btn sm pri" data-fxa="route" data-id="${esc(o.id)}">🛣️ Chuyển tuyến</button><button class="btn sm" data-fxa="redo" data-id="${esc(o.id)}">📅 Giao lại</button>`:`<button class="btn sm pri" data-fxa="redo" data-id="${esc(o.id)}">📅 Giao lại</button><button class="btn sm" data-fxa="route" data-id="${esc(o.id)}">🛣️ Chuyển tuyến</button>`)+xb('✕ Huỷ')}</div>`:''}</div>`}).join('')||'<div class="empty"><b>Không có đơn ship báo không giao được</b></div>'}</div>`;
  $$('[data-fxb]').forEach(b=>b.onclick=()=>{R.ui.vdX=false;R.ui.slX=false;render()});
  $$('[data-fxp]').forEach(b=>b.onclick=()=>{const o=R.orders.find(x=>x.id===b.dataset.fxp);const P=(o.fail.photos||[]).map(id=>({id}));openSheet('Ảnh – đơn '+o.no,photoStrip(P,false,'fp'),bb=>bindPhotos(bb,()=>P,()=>{}))});
  $$('[data-fxo]').forEach(b=>b.onclick=()=>{const o=R.orders.find(x=>x.id===b.dataset.fxo);R.mode==='admin'||R.mode==='sale'?orderDetail(o):vdDetail(o)});
  $$('[data-fxa]').forEach(b=>b.onclick=()=>fxAct(R.orders.find(x=>x.id===b.dataset.id),b.dataset.fxa))}
function fxAct(o,a){if(!fxOn(o)){toast('Đơn đã được xử lý.');return}if(!fxCan(o)){toast('Chỉ '+fxWho(o)+' được duyệt đơn này.');return}const f=o.fail,tm=isoAdd(today(),1);
  const save=async(patch,msg)=>{try{await R.db.doc('orders/'+o.id).update(Object.assign(patch,{updatedAt:Date.now(),updatedBy:R.uid}));closeSheet();toast(msg)}catch(e){toast('Không lưu được ('+(e.code||'lỗi')+')')}};
  if(a==='redo'||a==='route'){const R1=a==='redo';openSheet((R1?'Giao lại':'Chuyển tuyến')+' – đơn '+o.no,`<div class="small">${esc(o.custName)} · ${R1?'giữ ship <b>'+esc(staffName(o.shipId))+'</b>':'đơn về mục <b>Chờ nhận</b> để ship tuyến khác nhận'}</div><label class="f">Ngày giao<input type="date" id="fxD" value="${tm}" min="${today()}"></label><button class="btn block pri" id="fxOk">${R1?'📅 Giao lại':'🛣️ Chuyển tuyến'}</button>`,b=>{b.querySelector('#fxOk').onclick=async e=>{const dd=b.querySelector('#fxD').value;if(!dd)return toast('Chọn ngày giao');e.target.disabled=true;await save(R1?{dlvDate:dd,fail:null,failLog:fxLog(o,'redo',{to:dd})}:{status:'new',shipId:null,shipAt:null,dlvDate:dd,fail:null,failLog:fxLog(o,'route',{to:dd})},(R1?'Đã hẹn giao lại ':'Đã chuyển tuyến – giao ')+dm(dd))}});return}
  if(a==='cancel'){const dup=f.reason===FX_DUP;confirmSheet('Huỷ đơn '+o.no+'?','Đơn của <b>'+esc(o.custName)+'</b> ('+vnd(orderTotal(o))+') chuyển sang <b>Đã huỷ</b>, không tính doanh số. Lý do: <b>'+esc(f.reason)+'</b>.'+(dup?' Đơn trùng – không có hàng nhận lại.':' Hàng trên đơn chuyển sang thủ kho xác nhận nhận lại.'),'✕ Huỷ đơn',true).then(ok=>{if(ok)save({status:'cancel',prevStatus:o.status,cancelBy:R.uid,cancelAt:Date.now(),cancelReason:f.reason,cancelNote:f.note||'',cancelPhotos:f.photos||[],cancelShip:o.shipId||null,ret:dup?null:{need:true,ship:o.shipId||null},fail:null,failLog:fxLog(o,'cancel')},'Đã huỷ đơn '+o.no)})}}
const rbCan=()=>R.mode==='kho'||R.mode==='admin';
function rbList(){return R.orders.filter(retNeed).sort((a,b)=>toNum(a.cancelAt)-toNum(b.cancelAt))}
function rbHtml(){if(!rbCan())return '';const L=rbList();if(!L.length)return '';return `<div class="card stack" style="gap:4px;border-left:4px solid #b35400"><b>📦 Hàng đơn huỷ chờ nhận lại (${L.length})</b>${L.map(o=>`<div class="row tap" data-rbo="${esc(o.id)}" style="padding:6px 0;min-height:0;border-top:1px solid var(--line,#eef2f6);cursor:pointer"><div class="grow"><div style="font-size:14px">${esc(o.custName)}</div><div class="tiny muted ell">${esc(o.no)} · 🚚 ${esc(staffName(o.cancelShip||o.shipId))} · ${esc(o.cancelReason||'')}</div></div><span class="btn sm">Nhận lại ›</span></div>`).join('')}</div>`}
function rbSheet(o){if(!retNeed(o))return;const lines=(o.lines||[]).filter(l=>!isFee(l)).map(l=>({code:l.code,name:l.name,unit:l.unit,q:retQ(l),got:retQ(l)})).filter(l=>l.q>0);const msg=(b,t)=>b.querySelector('#rbMsg').innerHTML='<div class="alert r">'+t+'</div>';
  openSheet('Nhận lại hàng – đơn '+o.no,`<div class="small">${esc(o.custName)} · ship <b>${esc(staffName(o.cancelShip||o.shipId))}</b> · huỷ: ${esc(o.cancelReason||'')}</div>
   <table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="color:var(--muted);font-size:12px"><th style="text-align:left;padding:4px">Mặt hàng</th><th>Đơn</th><th style="width:88px">Nhận về</th></tr>${lines.map((l,i)=>`<tr style="border-top:1px solid var(--line,#eef2f6)"><td style="padding:6px 4px">${esc(l.name)}</td><td style="text-align:center">${fmt(l.q)}</td><td><input type="number" inputmode="decimal" min="0" step="any" data-rbq="${i}" value="${l.got}" style="width:84px;text-align:center"></td></tr>`).join('')}</table>
   <div style="color:#d64545;font-weight:600;font-size:14px;line-height:1.45">Nhận về ít hơn số trên đơn → phần thiếu ghi nợ hàng của ship. ${o.px?'App tự lập <b>phiếu nhập lại kho</b> theo số nhận về (đơn đã xuất kho phiếu '+esc(o.px)+').':'Đơn chưa lập phiếu xuất kho nên không cần phiếu nhập lại.'}</div>
   <div id="rbMsg"></div><button class="btn block pri" id="rbOk">✓ Xác nhận nhận lại</button>`,b=>{
    $$('[data-rbq]',b).forEach(x=>x.oninput=()=>{lines[+x.dataset.rbq].got=Math.max(0,toNum(x.value))});
    b.querySelector('#rbOk').onclick=async e=>{const cur=R.orders.find(x=>x.id===o.id)||o;if(!retNeed(cur))return msg(b,'Đơn đã được nhận lại.');
      const dt=today();if(o.px&&locked(dt))return msg(b,'Hôm nay nằm trong kỳ đã khoá sổ.');if(lines.some(l=>l.got>l.q))return msg(b,'Số nhận về không được lớn hơn số trên đơn.');
      e.target.disabled=true;try{let pn=null;const vl=lines.filter(l=>l.got>0).map(l=>({code:l.code,name:l.name,unit:l.unit,qtyDoc:l.q,qty:r3(l.got),note:''}));
        if(o.px&&vl.length){let no=nextNo('PN',dt,R.vouchers),ref;for(let k=0;k<40;k++){ref=R.db.doc('vouchers/'+no);const s=await ref.get();if(!s.exists)break;no=bumpNo(no)}
          const saved={type:'N',date:dt,person:staffName(o.cancelShip||o.shipId),partner:o.custName,partnerCode:'',dept:'',reason:'Nhập lại hàng đơn huỷ '+o.no+(o.cancelReason?' ('+o.cancelReason+')':''),refDoc:o.no,refCount:'',warehouse:ST().whName,lines:vl,orderIds:[o.id],kind:'cancelret',no,createdBy:R.uid,createdAt:Date.now()};
          await ref.set(saved);saved.id=no;if(!R.vouchers.find(x=>x.id===no))R.vouchers.push(saved);pn=no}
        const short=lines.filter(l=>l.got<l.q).map(l=>({code:l.code,name:l.name,q:r3(l.q-l.got)}));
        await R.db.doc('orders/'+o.id).update(Object.assign({ret:Object.assign({},o.ret,{done:true,by:R.uid,at:Date.now(),lines:lines.map(l=>({code:l.code,q:l.q,got:l.got})),short,pn})},pn?{pn}:{},{updatedAt:Date.now(),updatedBy:R.uid}));
        closeSheet();toast(pn?'Đã nhận lại · phiếu '+pn:'Đã xác nhận nhận lại hàng')}catch(x){e.target.disabled=false;msg(b,'Không lưu được ('+esc(x.code||x.message||'lỗi')+').')}}})}
/* v83: THỬ LỘ TRÌNH (chỉ bật cho tài khoản trong config/custGeo.beta) – sắp "Đơn của tôi" theo đường đi gần nhất từ kho / vị trí của ship */
const geoKey=a=>String(a||'').toLowerCase().replace(/\s+/g,' ').trim().slice(0,200);
const rtBeta=()=>!!(R.custGeo&&(R.custGeo.beta||[]).includes(R.uid));
const geoOf=o=>{const it=R.custGeo&&R.custGeo.items;if(!it)return null;const g=it[geoKey(o.address||o.custName)]||it[geoKey(o.custName)];return g&&isFinite(g[0])?g:null};
const kmD=(a,b)=>{const la=(a[0]+b[0])/2*Math.PI/180;return Math.hypot((a[0]-b[0])*111.32,(a[1]-b[1])*111.32*Math.cos(la))};
const rtManKey=()=>'viba.rtMan.'+R.uid+'.'+today();
function rtPlan(mine){const G=R.custGeo||{},K=(R.ui.rtFrom==='me'&&R.ui.myPos)?R.ui.myPos:(G.kho||[20.984005,105.820027]);
  /* gom đơn cùng địa chỉ thành 1 điểm dừng; điểm chưa chắc chắn (warn) / chưa có tọa độ để cuối */
  const stops=new Map(),rest=[];for(const o of mine){const g=geoOf(o);if(!g||g[2]==='warn'){rest.push(o);continue}const k=geoKey(o.address||o.custName);if(!stops.has(k))stops.set(k,{p:[g[0],g[1]],q:g[2],L:[]});stops.get(k).L.push(o)}
  let S=[...stops.values()];
  /* gần nhất trước rồi đảo đoạn (2-opt) cho đến khi không ngắn hơn */
  const seq=[];let cur=K,left=S.slice();while(left.length){let bi=0,bd=1e9;left.forEach((s,i)=>{const d=kmD(cur,s.p);if(d<bd){bd=d;bi=i}});cur=left[bi].p;seq.push(left.splice(bi,1)[0])}
  const len=a=>a.reduce((t,s,i)=>t+kmD(i?a[i-1].p:K,s.p),0);let best=seq,imp=true,n=0;while(imp&&n++<50){imp=false;for(let i=0;i<best.length-1;i++)for(let k=i+1;k<best.length;k++){const c=best.slice(0,i).concat(best.slice(i,k+1).reverse(),best.slice(k+1));if(len(c)<len(best)-1e-9){best=c;imp=true}}}
  let L=[];best.forEach(s=>s.L.forEach(o=>L.push(o)));rest.sort(newFirst).forEach(o=>L.push(o));
  /* ship tự đổi thứ tự (▲▼) – giữ trong ngày */let man=null;try{man=JSON.parse(localStorage.getItem(rtManKey())||'null')}catch(e){}
  if(Array.isArray(man)&&man.length){const pos=new Map(man.map((id,i)=>[id,i]));const a=L.filter(o=>pos.has(o.id)).sort((x,y)=>pos.get(x.id)-pos.get(y.id)),b=L.filter(o=>!pos.has(o.id));L=a.concat(b)}
  /* đánh số điểm dừng + khoảng cách từ điểm trước */
  const rows=[];let prev=K,no=0,lastKey=null,tot=0;for(const o of L){const g=geoOf(o),ok=g&&g[2]!=='warn',k=geoKey(o.address||o.custName);let km=null;if(k!==lastKey){no++;if(ok){km=kmD(prev,[g[0],g[1]]);tot+=km;prev=[g[0],g[1]]}}rows.push({o,no,km,q:g?g[2]:'none',p:ok?[g[0],g[1]]:null,same:k===lastKey});lastKey=k}
  return {K,rows,tot,n:no,manual:!!(man&&man.length)}}
function rtLegs(plan){const P=[];let last=null;plan.rows.forEach(r=>{if(r.p&&!r.same&&(!last||r.p!==last)){P.push({p:r.p,no:r.no});last=r.p}});const legs=[];let from=plan.K,i=0;while(i<P.length){const ch=P.slice(i,i+9);legs.push({from,pts:ch});from=ch[ch.length-1].p;i+=9}return legs}
const gmUrl=leg=>{const f=x=>x[0]+','+x[1];const d=leg.pts[leg.pts.length-1].p,w=leg.pts.slice(0,-1).map(x=>f(x.p)).join('|');return 'https://www.google.com/maps/dir/?api=1&origin='+f(leg.from)+'&destination='+f(d)+(w?'&waypoints='+encodeURIComponent(w):'')+'&travelmode=driving'};
const rtCol=q=>q==='ok'?'#1b6aa5':q==='approx'?'#e0a800':'#d64545';
function rtBar(plan){const G=R.custGeo||{},me=R.ui.rtFrom==='me'&&R.ui.myPos;return `<div class="card stack" style="gap:8px"><div class="seg"><button data-rtm="route" class="${R.ui.rtMode!=='old'?'on':''}">🗺️ Theo lộ trình</button><button data-rtm="old" class="${R.ui.rtMode==='old'?'on':''}">Đơn cũ trước</button></div>
  ${R.ui.rtMode==='old'?'':`<div class="hrow" style="justify-content:space-between;flex-wrap:nowrap"><span class="small">📍 Xuất phát: <b>${me?'Vị trí của tôi':esc(G.khoName||'Kho VIBA')}</b><br><span class="tiny muted">${plan.n} điểm · khoảng <b>${String(Math.round(plan.tot*10)/10).replace('.',',')} km</b>${plan.manual?' · đã tự sắp':''}</span></span><button class="btn sm" id="rtRe">↻ Sắp lại</button></div>
  <div class="hrow"><span class="chip ${me?'':'b'}" data-rtf="kho" role="button" style="cursor:pointer;${me?'':'background:#1b6aa5;color:#fff'}">🏬 Từ kho</span><span class="chip ${me?'b':''}" data-rtf="me" role="button" style="cursor:pointer;${me?'background:#1b6aa5;color:#fff':''}">📍 Từ vị trí của tôi</span></div>
  <div style="display:flex;gap:8px"><button class="btn" id="rtMap" style="flex:1;min-width:0">🗺️ Bản đồ</button><button class="btn pri" id="rtGo" style="flex:1.3;min-width:0">🧭 Chỉ đường</button></div>`}</div>`}
function rtCards(plan,card){return plan.rows.map((r,i)=>{const n=r.same?'':`<div style="width:28px;height:28px;border-radius:50%;background:${r.p?rtCol(r.q):'#9aa6b2'};color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;font-size:14px;flex:none">${r.no}</div>`;
  const info=r.same?'<span class="tiny muted">cùng điểm giao</span>':r.p?`<span class="tiny muted">cách ${String(Math.round(r.km*10)/10).replace('.',',')} km</span>${r.q==='approx'?' <span class="tiny" style="color:#8a6500">· vị trí gần đúng</span>':''}`:`<span class="chip" style="background:#fff4d6;color:#8a6500;font-size:12px">⚠️ ${r.q==='none'?'Chưa có vị trí':'Vị trí chưa chắc chắn'} – xếp cuối</span>`;
  return `<div style="display:flex;gap:8px"><div style="width:30px;display:flex;flex-direction:column;align-items:center">${n}<div style="flex:1;width:3px;background:#b8cde0;min-height:10px"></div></div><div style="flex:1;min-width:0"><div class="hrow" style="justify-content:space-between;flex-wrap:nowrap;margin:2px 0 4px">${info}<span style="display:flex;gap:6px"><button class="btn sm" data-rtu="${i}" style="min-height:0;padding:2px 10px" ${i?'':'disabled'}>▲</button><button class="btn sm" data-rtd="${i}" style="min-height:0;padding:2px 10px" ${i<plan.rows.length-1?'':'disabled'}>▼</button></span></div>${card(r.o)}</div></div>`}).join('')}
function rtMapSheet(plan){const legs=rtLegs(plan),P=[plan.K].concat(plan.rows.filter(r=>r.p&&!r.same).map(r=>r.p));
  const la=P.map(p=>p[0]),lo=P.map(p=>p[1]),W=340,H=340,pad=22,c=Math.cos(21*Math.PI/180);let x0=Math.min(...lo),x1=Math.max(...lo),y0=Math.min(...la),y1=Math.max(...la);const sp=Math.max((x1-x0)*c,(y1-y0),0.01);
  const X=p=>pad+((p[1]-x0)*c)/sp*(W-2*pad),Y=p=>H-pad-((p[0]-y0))/sp*(H-2*pad);
  const pts=plan.rows.filter(r=>r.p&&!r.same);const line=[plan.K].concat(pts.map(r=>r.p)).map(p=>X(p).toFixed(1)+','+Y(p).toFixed(1)).join(' ');
  const svg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;background:#f6f9fc;border-radius:12px"><polyline points="${line}" fill="none" stroke="#1b6aa5" stroke-width="2.5" stroke-linejoin="round"/><rect x="${X(plan.K)-8}" y="${Y(plan.K)-8}" width="16" height="16" rx="3" fill="#1e9a5c"/><text x="${X(plan.K)+11}" y="${Y(plan.K)+4}" font-size="11" font-weight="700" fill="#1e9a5c">${R.ui.rtFrom==='me'&&R.ui.myPos?'BẠN':'KHO'}</text>${pts.map(r=>`<circle cx="${X(r.p)}" cy="${Y(r.p)}" r="11" fill="${rtCol(r.q)}" stroke="#fff" stroke-width="2"/><text x="${X(r.p)}" y="${Y(r.p)+4}" font-size="11" font-weight="800" fill="#fff" text-anchor="middle">${r.no}</text>`).join('')}</svg>`;
  const nw=plan.rows.filter(r=>!r.p&&!r.same).length;
  openSheet('Bản đồ lộ trình',`${svg}<div class="tiny muted" style="margin:6px 0">🔵 Vị trí chuẩn · 🟡 Gần đúng · ⬜ ${nw} điểm chưa có vị trí chắc chắn (xếp cuối, không có trên sơ đồ). Sơ đồ không có nền đường phố – đường đi thực tế xem trên Google Maps.</div>${legs.map((g,i)=>`<a class="btn block ${i?'':'pri'}" style="margin-top:6px;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="${gmUrl(g)}">🧭 Chặng ${i+1}: ${i?'điểm '+legs[i-1].pts[legs[i-1].pts.length-1].no:(R.ui.rtFrom==='me'&&R.ui.myPos?'Vị trí của tôi':'Kho')} → điểm ${g.pts[g.pts.length-1].no}</a>`).join('')||'<div class="empty">Chưa có điểm nào có vị trí.</div>'}`)}
function rtBind(plan){$$('[data-rtm]').forEach(b=>b.onclick=()=>{R.ui.rtMode=b.dataset.rtm;render()});
  const re=$('#rtRe');if(re)re.onclick=()=>{try{localStorage.removeItem(rtManKey())}catch(e){}if(R.ui.rtFrom==='me')return rtLocate();render();toast('Đã sắp lại lộ trình')};
  $$('[data-rtf]').forEach(b=>b.onclick=()=>{if(b.dataset.rtf==='me')return rtLocate();R.ui.rtFrom='kho';render()});
  const mp=$('#rtMap');if(mp)mp.onclick=()=>rtMapSheet(plan);
  const go=$('#rtGo');if(go)go.onclick=()=>{const L=rtLegs(plan);if(!L.length)return toast('Chưa có điểm nào có vị trí');if(L.length>1)return rtMapSheet(plan);window.open(gmUrl(L[0]),'_blank')};
  const mv=(i,d)=>{const ids=plan.rows.map(r=>r.o.id);const j=i+d;if(j<0||j>=ids.length)return;[ids[i],ids[j]]=[ids[j],ids[i]];try{localStorage.setItem(rtManKey(),JSON.stringify(ids))}catch(e){}render()};
  $$('[data-rtu]').forEach(b=>b.onclick=e=>{e.stopPropagation();mv(+b.dataset.rtu,-1)});$$('[data-rtd]').forEach(b=>b.onclick=e=>{e.stopPropagation();mv(+b.dataset.rtd,1)})}
function rtLocate(){if(!navigator.geolocation){toast('Máy không hỗ trợ định vị – dùng kho');return}toast('Đang lấy vị trí…');navigator.geolocation.getCurrentPosition(p=>{R.ui.myPos=[p.coords.latitude,p.coords.longitude];R.ui.rtFrom='me';render()},()=>{toast('Không lấy được vị trí (chưa cho phép định vị) – dùng kho');R.ui.rtFrom='kho';render()},{enableHighAccuracy:true,timeout:10000,maximumAge:60000})}
function viewShipTodo(v){const L=R.orders.filter(o=>(o.status==='new'&&!o.shipId&&!offRoute(o))||(o.status==='shipping'&&o.shipId===R.uid)||(o.status==='new'&&o.shipId===R.uid));
  const mine=L.filter(o=>o.shipId===R.uid),free0=L.filter(o=>!o.shipId),free=free0.filter(o=>inRt(o)&&inDay(o));/* v68: đơn MỚI NHẤT lên trước – theo ngày lên đơn, rồi giờ tạo, rồi số đơn (giảm dần) */const sortF=newFirst;
  const sel=shipRtSel(),mr=myRoutes(),fd=free0.filter(inDay),nMine=fd.filter(o=>mr.includes(routeOf(o)||'none')).length;
  const rtNames=sel.mode==='all'?'Tất cả tuyến':sel.ids.map(rtLabel).join(' + '),rtCodes=sel.mode==='all'?'':sel.ids.map(id=>((routeById(id)||{}).codes||[]).join(' · ')).filter(Boolean).join(' · ');
  const dayTxt=!R.ui.shipDay?'Tất cả ngày':(R.ui.shipDay===today()?'Hôm nay · ':R.ui.shipDay===isoAdd(today(),1)?'Ngày mai · ':'')+wdName(R.ui.shipDay)+' '+dmy(R.ui.shipDay);
  /* v134: thanh tìm đơn + bố cục gọn (tuyến / ngày / bộ lọc trên 1 thẻ nhỏ) */
  const sq=R.ui.shipQ||'',nq=vitN(noAcc(sq)).replace(/\s+/g,' ').trim();const qHay=o=>vitN(noAcc([o.no,o.custName,o.address,o.phone,(o.lines||[]).map(l=>l.name).join(' '),staffName(o.saleId),o.note].join(' ')));const qHit=o=>!nq||nq.split(' ').every(w=>qHay(o).includes(w));
  const SQ_CSS='<style id="sqCss">.sq{display:flex;align-items:center;gap:8px;background:var(--card);border:1.5px solid var(--line);border-radius:12px;padding:0 10px}.sq:focus-within{border-color:var(--accent)}.sq input{flex:1;border:0!important;background:none!important;box-shadow:none!important;padding:11px 0!important;min-height:0!important;font-size:15px;color:var(--fg);outline:0}.sq button{background:none;border:0;color:var(--muted);font-size:17px;min-height:0;padding:4px;cursor:pointer}.sf{display:flex;gap:8px}.sf .ch2{flex:1;min-width:0;display:flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:8px 10px;cursor:pointer}.sf .ch2 b{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf .ch2 i{font-style:normal;color:var(--muted);margin-left:auto}.sseg{display:flex;background:var(--sunk);border-radius:10px;padding:2px;gap:2px}.sseg button{flex:1;font:inherit;font-size:12.5px;font-weight:600;padding:7px 4px;border-radius:8px;border:0;background:none;color:var(--muted);min-height:0;cursor:pointer}.sseg button.on{background:var(--card);color:var(--accent)}.sseg button:disabled{opacity:.4}.skt{display:flex;gap:6px}.skt>div{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;background:var(--card);border-radius:10px;padding:7px 4px;cursor:pointer}.skt b{font-size:18px;font-weight:800}.skt span{font-size:12px;font-weight:600}</style>';
  const rtBox=RT().length&&!nq?`<div class="sf"><div class="ch2" id="rtPick"><span>🛣️</span><b>${esc(sel.mode==='mine'?'Tuyến của tôi':rtNames)}</b><i>▾</i></div><div class="ch2" id="dayPick"><span>📅</span><b>${esc(dayTxt)}</b><i>▾</i></div></div>
   <div class="sseg"><button data-rs="mine" class="${sel.mode==='mine'?'on':''}" ${mr.length?'':'disabled'}>Của tôi (${nMine})</button><button data-rs="pick" class="${sel.mode==='custom'?'on':''}">Tuyến khác</button><button data-rs="all" class="${sel.mode==='all'?'on':''}">Tất cả (${fd.length})</button></div>`:'';
  /* v78: 3 ô tình trạng gọn (Chờ nhận · Đang giao · Đã giao hôm nay), bấm để xem; bỏ thanh tóm tắt cũ */const kd=today(),dOf=o=>o.doneAt?isoOf(new Date(toNum(o.doneAt))):(o.dlvDate||o.date);
  const kDone=R.orders.filter(o=>o.status==='done'&&o.shipId===R.uid&&dOf(o)===kd);
  const skF=R.ui.skF||'';const kp=(k,l,n,col)=>`<div data-skp="${k}" role="button" style="border:${skF===k?'2px solid '+col:'1px solid var(--line,#e3e8ef)'}"><b style="color:${col}">${n}</b><span>${l}</span></div>`;
  const kBox=`<i class="ux-sum" style="display:none"></i><div class="skt">${kp('wait','Chờ nhận',free.length,'#e0a800')}${kp('ing','Đang giao',mine.length,'#1b6aa5')}${kp('done','Đã giao',kDone.length,'#1e9a5c')}</div>${skF?`<div class="hrow" style="justify-content:space-between"><span class="small">Đang xem: <b>${{wait:'Chờ nhận',ing:'Đang giao',done:'Đã giao hôm nay'}[skF]}</b></span><button class="btn sm" id="skFx">✕ Xem tất cả</button></div>`:''}`;
  const doneBox=skF==='done'?`<div class="sec" style="margin-top:0">Đã giao hôm nay (${kDone.length})</div><div class="list">${kDone.sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).map(o=>orderCard(o)).join('')||'<div class="empty">Hôm nay bạn chưa giao xong đơn nào.</div>'}</div>`:'';
  const rtP=rtBeta()&&R.ui.rtMode!=='old'?rtPlan(mine):(rtBeta()?{K:[0,0],rows:[],tot:0,n:0}:null);
  if(nq){mine.splice(0,mine.length,...mine.filter(qHit));free.splice(0,free.length,...free0.filter(qHit))}
  v.innerHTML=SQ_CSS+`<h1 class="big">Cần giao</h1><div class="stack" style="gap:10px"><div class="sq"><span>🔍</span><input id="shipQ" value="${esc(sq)}" placeholder="Tìm khách, địa chỉ, số đơn, SĐT, mặt hàng…" autocomplete="off" enterkeyhint="search">${sq?'<button id="shipQx" aria-label="Xoá tìm">✕</button>':''}</div>${nq?`<div class="tiny muted" style="margin-top:-4px">Tìm trong tất cả tuyến, tất cả ngày · <b style="color:var(--accent)">${mine.length+free.length} đơn khớp</b></div>`:''}${nq?'':kBox}${skF&&skF!=='wait'?'':rtBox}${nq?'':doneBox}
   <div style="display:${skF&&skF!=='ing'?'none':'block'}"><div class="sec" id="secMine" style="margin-top:0">Đơn của tôi (${mine.length})</div><div class="list">${(()=>{const mc=o=>orderCard(o,{actions:`<button class="btn pri" data-dv="${esc(o.id)}">Giao xong</button><button class="btn sm" data-sfx="${esc(o.id)}" style="color:#b06f00;border:1.5px solid #f0d9a8;background:#fff">${o.fail?'✎ Sửa báo không giao được':'⚠️ Không giao được'}</button><button class="btn sm" data-sun="${esc(o.id)}" style="background:none;color:var(--muted,#6b7785);min-height:0;font-weight:600">↩ Nhận nhầm – trả về chờ giao</button>`});return rtP&&mine.length?rtBar(rtP)+(R.ui.rtMode==='old'?mine.sort(sortF).map(mc).join(''):rtCards(rtP,mc)):mine.sort(sortF).map(mc).join('')})()||'<div class="empty">Bạn chưa nhận đơn nào. Chọn đơn ở dưới để nhận giao.</div>'}</div>
   </div><div style="display:${skF&&skF!=='wait'?'none':'block'}"><div class="sec" id="secFree">Đơn chờ người giao (${free.length})</div><div class="list">${free.sort((x,y)=>(isLate(y)-isLate(x))||sortF(x,y)).map(o=>orderCard(o,{who:'saleId',actions:`<button class="btn blue" data-take="${esc(o.id)}">Nhận giao</button>`})).join('')||'<div class="empty">Không còn đơn chờ.</div>'}</div></div></div>`;
  $$('[data-oid]').forEach(c=>c.onclick=e=>{if(e.target.closest('button'))return;orderDetail(R.orders.find(o=>o.id===c.dataset.oid))});
  $$('[data-dv]').forEach(b=>b.onclick=()=>deliverSheet(R.orders.find(o=>o.id===b.dataset.dv)));$$('[data-sfx]').forEach(b=>b.onclick=()=>shipFail(R.orders.find(o=>o.id===b.dataset.sfx)));$$('[data-sun]').forEach(b=>b.onclick=()=>shipUnclaim(R.orders.find(o=>o.id===b.dataset.sun)));
  if(rtP)rtBind(rtP);
  $$('[data-skp]').forEach(b=>b.onclick=()=>{R.ui.skF=R.ui.skF===b.dataset.skp?'':b.dataset.skp;render()});{const qi=$('#shipQ');if(qi){let qt;qi.oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{R.ui.shipQ=qi.value;R.ui._sqF=1;render()},250)};if(R.ui._sqF){R.ui._sqF=0;qi.focus();const n=qi.value.length;try{qi.setSelectionRange(n,n)}catch(e){}}}const qx=$('#shipQx');if(qx)qx.onclick=()=>{R.ui.shipQ='';render()}}{const x=$('#skFx');if(x)x.onclick=()=>{R.ui.skF='';render()}}
  $$('[data-rs]').forEach(b=>b.onclick=()=>{const k=b.dataset.rs;if(k==='pick')return pickRoutes(free0.filter(inDay));R.ui.rtSel=k==='mine'?{mode:'mine',ids:mr}:{mode:'all',ids:[]};render()});
  const rp=$('#rtPick');if(rp)rp.onclick=()=>pickRoutes(free0.filter(inDay));const dp=$('#dayPick');if(dp)dp.onclick=()=>pickShipDay();
  $$('[data-take]').forEach(b=>b.onclick=()=>{b.disabled=true;const id=b.dataset.take;const cur=R.orders.find(o=>o.id===id);if(cur&&cur.shipId&&cur.shipId!==R.uid){toast('Đơn đã có người nhận.');return}
    /* v66: nhận ngay trên máy (đơn chuyển lên "Đơn của tôi" tức thì), máy chủ ghi phía sau */const ref=R.db.doc('orders/'+id);const at=Date.now();toast('✓ Đã nhận đơn '+(cur?cur.no:''));
    ref.update({status:'shipping',shipId:R.uid,shipAt:at}).catch(async e=>{try{const g=await ref.get();const x=g.data()||{};if(x.shipId===R.uid)return;if(x.shipId){toast('Đơn '+(cur?cur.no:'')+' đã có người khác nhận trước.');return}}catch(_){}toast('⚠ Chưa nhận được đơn (mạng yếu) – bấm Nhận giao lại')})})}

/* ================= BÁO CÁO SALE / SHIP ================= */
/* v117: BÁO CÁO SALE – mặc định Hôm nay; thêm Số đơn hàng, Thu trong ngày (theo ngày thu tiền, tách đơn trong kỳ / nợ đơn cũ), Sản lượng sản phẩm (tổng SL); Thu nhập hiện cả trong kỳ và cả tháng */
function salePayRange(uid,f,t){const S=ST();const std=toNum(S.saleStd)||26;const L=doneIn(f,t);if(!L)return null;let rev=0;
  for(const o of L){if(saleOf(o)!==uid)continue;const ck=custKind(o);for(const l of o.lines||[]){if(isFee(l))continue;const a=lineAmt(l);if(!a)continue;const v=l.g?vatOf(l.name,ck.co):0;rev+=typeof v==='number'?a/(1+v):a}}
  const yms=new Set([f.slice(0,7),t.slice(0,7)]);for(let d=f;d<t;d=isoAdd(d,28))yms.add(d.slice(0,7));let cong=0;for(const ym of yms)cong+=attOf(uid,ym).filter(a=>!a.void&&a.date>=f&&a.date<=t).length;
  const base=Math.round(toNum(S.saleBase)*cong/std),allow=Math.round(toNum(S.saleAllow)*cong/std),comm=Math.round(rev*toNum(S.saleComm)/100);return{cong,rev:Math.round(rev),base,allow,comm,total:base+allow+comm}}
function viewSaleReport(v,uid){const [f,t]=periodRange();const all=ordersIn(f,t);
  if(!all){v.innerHTML='<h1 class="big">Báo cáo</h1>'+periodBar()+'<div class="empty">Đang tải dữ liệu…</div>';bindPeriod();return}
  const L=(R.per.p==='ca'?shOrders(shCur()):all).filter(o=>saleOf(o)===uid);const s=stats(L);const prod=prodAgg(L);const one=f===t,isT=one&&f===today();const kyTxt=isT?'hôm nay':one?'ngày '+dm(f):'trong kỳ';
  const ym=payYm(),PL=saleOrdersDone(ym),pay=PL?salePay(uid,ym,PL):null;const pr=salePayRange(uid,f,t);
  const debt=R.orders.filter(o=>saleOf(o)===uid&&owedOf(o)>0);const dSum=debt.reduce((x,o)=>x+owedOf(o),0);const dCust=new Set(debt.map(o=>o.cust||o.custName)).size;
  /* số đơn */
  const LV=L.filter(o=>o.status!=='cancel');const nC=L.length-LV.length,nOwn=LV.filter(o=>o.saleId===uid).length,nPs=LV.length-nOwn;const cnt=k=>LV.filter(o=>o.status===k).length;
  const donBody=()=>`<div class="tw"><table><tbody><tr><td>Sale lên đơn</td><td class="n"><b>${nOwn}</b></td></tr><tr><td>Ship tạo phát sinh (khách của bạn)</td><td class="n"><b>${nPs}</b></td></tr>
    <tr style="background:#EAF2F9"><td>✅ Đã giao</td><td class="n">${cnt('done')}</td></tr><tr><td>🚚 Đang giao</td><td class="n">${cnt('shipping')}</td></tr><tr><td>⏳ Chờ giao</td><td class="n">${cnt('new')}</td></tr>${nC?`<tr><td style="color:var(--bad)">✕ Đã huỷ (không tính)</td><td class="n" style="color:var(--bad)">${nC}</td></tr>`:''}</tbody></table></div>
    ${LV.length?`<div class="tw"><table><thead><tr><th>Đơn · khách</th><th class="n">Tiền hàng</th></tr></thead><tbody>${LV.slice().sort((a,b)=>String(b.date+b.no).localeCompare(String(a.date+a.no))).slice(0,100).map(o=>`<tr data-oid="${esc(o.id)}" style="cursor:pointer"><td><b style="color:var(--accent)">${esc(o.no)}</b> · ${esc(o.custName)}<div class="tiny muted">${o.status==='done'?'Đã giao':o.status==='shipping'?'Đang giao':'Chờ giao'}${o.saleId!==uid?' · Phát sinh ('+esc(staffName(o.saleId))+')':''}${one?'':' · '+dm(o.date)}</div></td><td class="n">${fmt0(orderTotal(o))}</td></tr>`).join('')}</tbody></table></div>`:''}`;
  /* thu tiền theo ngày thu */
  const amt=o=>Math.min(orderTotal(o),toNum(o.paidAmount)||orderTotal(o));
  const PA=R.orders.filter(o=>saleOf(o)===uid&&o.status!=='cancel'&&o.paid&&(d=>d>=f&&d<=t)(payDay(o))).sort((a,b)=>(toNum(a.paidAt)||0)-(toNum(b.paidAt)||0));
  const sumA=X=>X.reduce((x,o)=>x+amt(o),0);const PC=PA.filter(o=>o.payMethod==='cash'),PK=PA.filter(o=>o.payMethod!=='cash');const inK=PA.filter(o=>o.date>=f&&o.date<=t),old=PA.filter(o=>!(o.date>=f&&o.date<=t));
  const thuLab=isT?'Thu trong ngày':one?'Thu ngày '+dm(f):'Đã thu trong kỳ';
  const thuBody=()=>`<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="card" style="padding:10px 12px"><div class="tiny muted">💵 Tiền mặt</div><b style="font-size:18px;color:${C_G}">${vnd(sumA(PC))}</b><div class="tiny muted">${PC.length} đơn</div></div><div class="card" style="padding:10px 12px"><div class="tiny muted">🏦 Chuyển khoản</div><b style="font-size:18px;color:${C_G}">${vnd(sumA(PK))}</b><div class="tiny muted">${PK.length} đơn</div></div></div>
    <div class="tw"><table><tbody><tr><td>Thu tiền đơn ${kyTxt}<div class="tiny muted">khách trả ngay khi nhận</div></td><td class="n">${inK.length} đơn</td><td class="n"><b>${fmt0(sumA(inK))}</b></td></tr><tr><td>Thu nợ đơn cũ</td><td class="n">${old.length} đơn</td><td class="n"><b>${fmt0(sumA(old))}</b></td></tr></tbody></table></div>
    ${PA.length?`<div class="tw"><table><thead><tr><th>Đơn · khách</th><th class="n">Đã thu</th></tr></thead><tbody>${PA.map(o=>`<tr data-oid="${esc(o.id)}" style="cursor:pointer"><td><b style="color:var(--accent)">${esc(o.no)}</b> · ${esc(o.custName)}<div class="tiny muted">${o.paidBy==='ship'?esc(staffName(o.shipId))+' (ship)':'Sale'} thu · ${o.payMethod==='cash'?'TM':'CK'}${o.date>=f&&o.date<=t?'':' · nợ đơn '+dm(o.date)}${one?'':' · thu '+dm(payDay(o))}</div></td><td class="n">${fmt0(amt(o))}</td></tr>`).join('')}<tr style="background:#DCEAF5;font-weight:700"><td>Tổng ${PA.length} đơn</td><td class="n">${fmt0(sumA(PA))}</td></tr></tbody></table></div>`:'<div class="empty">Chưa thu tiền đơn nào.</div>'}
    <div class="tiny muted">Tính theo ngày thu tiền (sale thu hoặc ship thu khi giao), gồm cả tiền khách trả nợ đơn cũ – để đối chiếu với tiền nộp quỹ.</div>`;
  /* sản lượng */
  const PR=[...prod.entries()].filter(([c,r])=>!isFee({code:c})&&(r.qty||r.promo||r.swap)).sort((a,b)=>b[1].qty-a[1].qty);const tQ=PR.reduce((x,[,r])=>x+r.qty,0);
  const byU=new Map();PR.forEach(([,r])=>{const u=r.unit||'';byU.set(u,(byU.get(u)||0)+r.qty)});const uTxt=[...byU.entries()].filter(e=>e[1]).sort((a,b)=>b[1]-a[1]).map(([u,q])=>fmt(q)+' '+u).join(' · ');
  const slBody=()=>PR.length?`<div class="tw"><table><thead><tr><th>Sản phẩm</th><th class="n">SL bán</th><th class="n">Tặng</th><th class="n">Hỗ trợ</th></tr></thead><tbody>${PR.map(([c,r])=>`<tr><td>${esc(r.name)}<div class="tiny muted">${esc(c)} · ${esc(r.unit)}</div></td><td class="n"><b>${fmt(r.qty)}</b></td><td class="n">${fmt0(r.promo)}</td><td class="n">${fmt0(r.swap)}</td></tr>`).join('')}<tr style="background:#DCEAF5;font-weight:700"><td>Tổng số lượng bán</td><td class="n">${fmt(tQ)}</td><td class="n">${fmt0(PR.reduce((x,[,r])=>x+r.promo,0))}</td><td class="n">${fmt0(PR.reduce((x,[,r])=>x+r.swap,0))}</td></tr></tbody></table></div><div class="tiny muted">Theo đơn có ngày trong kỳ, không tính đơn huỷ. Theo đơn vị: ${esc(uTxt)}.</div>`:'<div class="empty">Chưa có đơn trong kỳ này.</div>';
  const top3=PR.slice(0,3).map(([,r])=>r.name.replace(/ đông lạnh| tươi cắt khúc| tươi bổ miếng/g,'')+' '+fmt(r.qty)+' '+r.unit).join(' · ');
  const payLab=P=>P.p==='month'?'Thu nhập tháng '+ym.slice(5)+'/'+ym.slice(0,4):'Thu nhập '+kyTxt;
  v.innerHTML=`<h1 class="big">Báo cáo</h1><div class="stack">${periodBar(1)}${R.per.p==='ca'?shSaleCards(uid):''}${dtSaleCard(uid)}
   ${R.per.p==='ca'?shHH(uid):R.per.p==='month'?accCard('ai','Tổng thu nhập tháng '+ym.slice(5)+'/'+ym.slice(0,4),pay?vnd(pay.total):'…',pay?pay.cong+' công · bấm để xem chi tiết':'',C_G,()=>salePayBlock(uid)):accCard('ai',payLab(R.per),pr?vnd(pr.total):'…',(pr?'hoa hồng '+fmt0(pr.comm)+(pr.cong?' · '+pr.cong+' công':'')+' · ':'')+'tháng '+ym.slice(5)+'/'+ym.slice(0,4)+': <b>'+(pay?vnd(pay.total):'…')+'</b>',C_G,()=>salePayBlock(uid))}
   ${accCard('ao','Số đơn hàng',s.orders+' đơn',`✅ ${cnt('done')} đã giao · 🚚 ${cnt('shipping')} đang giao · ⏳ ${cnt('new')} chờ giao${nPs?' · '+nPs+' phát sinh':''}`,'#4F46E5',donBody)}
   ${R.per.p==='ca'?'':accCard('ar','Tổng doanh số',vnd(s.revenue),`${s.orders} đơn · ${fmt(s.qty)} SL · đã trừ hàng trả`,C_B,()=>prodTable(prod))}
   ${accCard('ac',thuLab,vnd(sumA(PA)),`💵 TM ${fmt0(sumA(PC))} · 🏦 CK ${fmt0(sumA(PK))} · ${PA.length} đơn${old.length?' · nợ cũ '+fmt0(sumA(old)):''}`,C_G,thuBody)}
   ${accCard('as','Sản lượng sản phẩm',fmt(tQ),PR.length?`tổng SL bán · ${PR.length} sản phẩm · ${esc(top3)}`:'chưa có đơn','#0891B2',slBody)}
   ${accCard('ad','Tổng nợ phải thu',vnd(dSum),`${debt.length} đơn · ${dCust} khách`,C_R,()=>debtBlock(debt))}
   ${accCard('ax','Tỷ lệ đổi trả',retRate(s),`đổi ${fmt(s.swap)} · trả ${fmt(s.ret)}`,C_O,()=>retTable(prod))}
   </div>`;bindPeriod();bindAcc();bindPayMonth();bindOids(R.orders)}
function prodTable(prod){const rows=[...prod.entries()].sort((a,b)=>b[1].amt-a[1].amt);
  return rows.length?`<div class="tw"><table><thead><tr><th>Sản phẩm</th><th class="n">SL</th><th class="n">Tặng</th><th class="n">Hỗ trợ</th><th class="n">Trả</th><th class="n">Doanh số</th></tr></thead><tbody>${rows.map(([c,r])=>`<tr><td>${esc(r.name)}<div class="tiny muted">${esc(c)} · ${esc(r.unit)}</div></td><td class="n">${fmt(r.qty)}</td><td class="n">${fmt0(r.promo)}</td><td class="n">${fmt0(r.swap)}</td><td class="n">${fmt0(r.ret)}</td><td class="n">${vnd(r.amt)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Chưa có đơn trong kỳ này.</div>'}
/* v66: đơn đã giao lọc theo NGÀY GIAO THỰC TẾ (doneAt), không theo ngày lên đơn */
const doneDay=o=>o.doneAt?isoOf(new Date(toNum(o.doneAt))):(o.dlvDate||o.date);
function doneIn(f,t){const all=f>=windowStart()?R.orders:ordersIn(isoAdd(f,-45),t);if(!all)return null;return all.filter(o=>o.status==='done'&&(d=>d>=f&&d<=t)(doneDay(o)))}
const payDay=o=>o.paidAt?isoOf(new Date(toNum(o.paidAt))):o.paidBy==='ship'&&o.doneAt?doneDay(o):(o.createdAt?isoOf(new Date(toNum(o.createdAt))):o.date);
/* v88–v89: IN BẢNG KÊ ĐƠN ĐÃ GIAO CỦA SHIP (A4) – xem trước toàn màn hình, bấm In → hộp thoại in của điện thoại (máy in wifi / Lưu PDF) */
/* v96: trình duyệt trong Zalo/Facebook/Messenger chặn lệnh In → báo rõ cách mở bằng Chrome/Safari */
const inAppBr=()=>/Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\//i.test(navigator.userAgent||'');
function noPrintMsg(){if(!inAppBr())return false;alert('Máy đang mở app trong Zalo/Facebook nên không in được.\n\nHãy mở app bằng Chrome (Android) hoặc Safari (iPhone), hoặc bằng biểu tượng app trên màn hình chính, rồi bấm In lại.');return true}
function printBK(uid,L,dayTxt,rng){const f0=x=>fmt(Math.round(x));const rows=[],agg=new Map();let tot=0,cash=0,ck=0,paidO=0,nArise=0;
  const ord=L.filter(o=>o.status==='done').slice().sort((a,b)=>(a.doneAt||0)-(b.doneAt||0));
  for(const o of ord){const T=orderTotal(o);tot+=T;if(o.arising)nArise++;
    if(o.paid){const p=Math.min(T,toNum(o.paidAmount)||T);if(o.payMethod==='cash')cash+=p;else if(o.payMethod)ck+=p;else paidO+=p}
    const pay=o.paid?(o.payMethod==='cash'?'Đã thu TM':o.payMethod==='transfer'?'Đã thu CK':'Đã thu'):'Nợ';
    const ad=String(o.address||o.custName||'').split('\n')[0],m=ad.match(/^\s*\(([^)]*)\)/),rt=m?m[1]:'';
    const ls=(o.lines||[]).filter(l=>toNum(l.qty)||giftQ(l)||toNum(l.swap)||toNum(l.bad)||toNum(l.ret));
    ls.forEach((l,j)=>{const g=giftQ(l),sw=toNum(l.swap),rr=toNum(l.ret);const note=[];if(g)note.push('Tặng '+fmt(g));if(sw)note.push('Hỗ trợ '+fmt(sw));if(toNum(l.bad))note.push('Đổi lỗi '+fmt(toNum(l.bad)));if(rr)note.push('Trả '+fmt(rr));
      if(!isFee(l)){const a=agg.get(l.code)||{code:l.code,name:l.name,unit:l.unit||'',q:0,g:0,w:0,r:0};a.q+=toNum(l.qty);a.g+=g;a.w+=sw;a.r+=rr;agg.set(l.code,a)}
      rows.push('<tr>'+(j===0?`<td rowspan="${ls.length}" class="c">${dm(o.date)}${o.arising?'<div class="ps">Phát sinh</div>':''}</td><td rowspan="${ls.length}">${esc(ad)} <span class="sm">· ${esc(o.no||'')}</span></td><td rowspan="${ls.length}" class="c">${esc(rt)}</td><td rowspan="${ls.length}" class="c">${pay}</td>`:'')+`<td>${esc(l.name)}</td><td class="n">${fmt(toNum(l.qty))}</td><td class="n">${f0(toNum(l.price))}</td><td class="n">${f0(lineAmt(l))}</td><td>${note.join(' · ')}</td></tr>`)})}
  const owe=Math.max(0,tot-cash-ck-paidO);
  /* v90: Tổng xuất lấy theo PHIẾU XUẤT KHO (Xuất bán) ghi tên ship trong ngày giao; chênh lệch = phiếu xuất − (bán + tặng + hỗ trợ) */
  const ds=ord.map(o=>o.dlvDate||o.date).filter(Boolean).sort(),vf=(rng&&rng[0])||ds[0]||'',vt=(rng&&rng[1])||ds[ds.length-1]||'',meN=noAcc(staffName(uid)).trim();
  const PX=(R.vouchers||[]).filter(v=>v.type==='X'&&v.reason==='Xuất bán'&&v.date>=vf&&v.date<=vt&&noAcc(v.person||'').trim()===meN).sort((a,b)=>String(a.no).localeCompare(String(b.no)));
  for(const v of PX)for(const l of v.lines||[]){const a=agg.get(l.code)||{code:l.code,name:l.name,unit:l.unit||'',q:0,g:0,w:0,r:0};a.px=r3((a.px||0)+toNum(l.qty));if(!a.unit)a.unit=l.unit||'';agg.set(l.code,a)}
  const A=[...agg.values()].sort((a,b)=>((b.px||0)+b.q+b.g+b.w)-((a.px||0)+a.q+a.g+a.w));
  /* v96: chuối gói quy ra kg (bảng tiêu chuẩn pack) và gộp vào dòng chuối mã kg để so với phiếu xuất */
  const bkKind=a=>{const nm=noAcc(a.name||'').replace(/^(ho tro|khuyen mai)\s+/,'');if(!/^chuoi (tieu|tay)/.test(nm)||noAcc(a.unit||'')==='kg')return null;const pk=payKg({code:a.code,name:a.name,unit:a.unit});if(!pk||!pk.k)return null;return{par:/^chuoi tieu/.test(nm)?'TP001':'TP003',k:pk.k}};
  const grp=new Map(),BK=[];for(const a of A){const kd=bkKind(a);if(kd){a.k=kd.k;let g=grp.get(kd.par);if(!g){const p0=agg.get(kd.par)||(()=>{const pp=findProd(kd.par)||{};return{code:kd.par,name:pp.name||(kd.par==='TP001'?'Chuối tiêu':'Chuối tây'),unit:'kg',q:0,g:0,w:0,r:0,px:0,syn:1}})();g={p:p0,ch:[]};grp.set(kd.par,g);BK.push(g)}g.ch.push(a)}else if(grp.has(a.code)||(a.code==='TP001'||a.code==='TP003')&&A.some(x=>{const k=bkKind(x);return k&&k.par===a.code})){if(!grp.has(a.code)){const g={p:a,ch:[]};grp.set(a.code,g);BK.push(g)}}else BK.push({p:a,ch:null})}
  const kgS=x=>String(r3(x)).replace('.',',');const tdN=(v,b)=>`<td class="n">${v?(b?'<b>'+fmt(r3(v))+'</b>':fmt(r3(v))):''}</td>`;
  const bkRows=BK.map(G=>{const a=G.p,own=r3(a.q+a.g+a.w);if(!G.ch){const cl=PX.length?r3((a.px||0)-own):0;return `<tr><td>${esc(a.name)}</td><td class="c">${esc(a.unit)}</td>${tdN(a.q)}${tdN(a.g)}${tdN(a.w)}${tdN(a.r)}<td></td><td class="n"><b>${PX.length?fmt(r3(a.px||0)):''}</b></td><td class="n"${cl?' style="color:#c0392b;font-weight:bold"':''}>${cl?(cl>0?'+':'')+fmt(cl):''}</td></tr>`}
    const ck=r3(G.ch.reduce((x,c)=>x+(c.q+c.g+c.w)*c.k,0)),tot=r3(own+ck),cl=PX.length?r3((a.px||0)-tot):0;
    return `<tr><td><b>${esc(a.name)}</b> <span class="sm">(mã kg)</span></td><td class="c">kg</td>${tdN(a.q)}${tdN(a.g)}${tdN(a.w)}${tdN(a.r)}<td class="n" style="background:#fff8e1"><b>${own?kgS(own)+' + '+kgS(ck)+' = ':''}${kgS(tot)}</b></td><td class="n"><b>${PX.length?fmt(r3(a.px||0)):''}</b></td><td class="n"${cl?' style="color:#c0392b;font-weight:bold"':''}>${cl?(cl>0?'+':'')+fmt(cl):''}</td></tr>`+G.ch.map(c=>`<tr style="color:#36506a"><td style="padding-left:12px">↳ ${esc(c.name)}</td><td class="c">${esc(c.unit)}</td>${tdN(c.q)}${tdN(c.g)}${tdN(c.w)}${tdN(c.r)}<td class="n" style="background:#fff8e1">${kgS(c.q+c.g+c.w)} × ${kgS(c.k)} = ${kgS((c.q+c.g+c.w)*c.k)}</td><td class="n">${c.px?fmt(r3(c.px)):'—'}</td><td></td></tr>`).join('')}).join('');const rtN=RT().filter(r=>r.ship===uid).map(r=>'T'+r.id).join(', ');
  const css=`#printArea{position:fixed;inset:0;z-index:10000;background:#e9eef3;overflow:auto;color:#000}#printArea .pbar{position:sticky;top:0;z-index:2;display:flex;gap:8px;justify-content:space-between;align-items:center;background:#1b69a3;color:#fff;padding:10px 12px;font:600 15px system-ui,sans-serif}#printArea .pbar button{border:0;border-radius:10px;padding:9px 16px;font-weight:700;font-size:15px}#printArea .pinfo{font:600 13px system-ui,sans-serif;color:#1c2b3a;background:#fff3cd;padding:8px 12px}
#printArea .pg{box-sizing:border-box;width:718px;background:#fff;margin:10px auto;padding:0;font-family:Arial,sans-serif;font-size:11px;line-height:1.25;transform-origin:top left}
#printArea .hd{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1b69a3;padding-bottom:4px;gap:10px}#printArea h1{font-size:1.5em;margin:0;color:#1b69a3}#printArea .sm{font-size:.85em;color:#444}#printArea table{width:100%;border-collapse:collapse;margin-top:6px;font-size:1em!important}#printArea th,#printArea td{border:1px solid #555;padding:2px 3px;vertical-align:top;font-size:1em!important;line-height:1.2!important;white-space:normal;min-width:0!important;height:auto!important}#printArea .tbO{table-layout:fixed}#printArea th{background:#1b69a3;color:#fff;font-size:.9em!important;text-transform:none!important;letter-spacing:0!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}#printArea .n{text-align:right;white-space:nowrap!important}#printArea .c{text-align:center}#printArea h2{font-size:1.1em;margin:8px 0 0;color:#1b69a3}#printArea .grid{display:flex;gap:10px}#printArea .grid>div{flex:1}#printArea .sig{display:flex;justify-content:space-around;margin-top:12px;text-align:center;font-weight:bold}#printArea .sig div{width:30%;height:60px}#printArea .hl td{background:#fff3cd;-webkit-print-color-adjust:exact;print-color-adjust:exact}#printArea .brk{break-before:page;page-break-before:always;padding-top:4px}#printArea .brk .bh{display:block}#printArea .ps{color:#c0392b;font-weight:bold;font-size:.82em;margin-top:2px;white-space:nowrap}#printArea .bh{display:none;font-weight:bold;border-bottom:2px solid #1b69a3;padding-bottom:3px}
@media print{@page{size:A4 portrait;margin:10mm}html,body{height:auto!important;min-height:0!important;margin:0!important;padding:0!important;overflow:visible!important;background:#fff!important}body>*:not(#printArea){display:none!important}#printArea{position:static;overflow:visible;background:#fff}#printArea .pbar,#printArea .pinfo{display:none}#printArea .pg{margin:0;zoom:1!important;transform:none!important}#printArea tr{page-break-inside:avoid}}`;
  const now=new Date();const html=`<style>${css}</style><div class="pbar"><span>🖨️ Bảng kê đơn đã giao</span><span><button id="pbGo" style="background:#fff;color:#1b69a3">In / Lưu PDF</button> <button id="pbX" style="background:#0e4a75;color:#fff">Đóng</button></span></div><div class="pinfo" id="pbInfo"></div>
  <div class="pg"><div class="hd"><div><h1>BẢNG KÊ ĐƠN ĐÃ GIAO</h1><div class="sm">${esc((R.settings&&R.settings.company)||'VIBA FOOD')}</div></div><div style="text-align:right"><b style="font-size:15px">Ship: ${esc(staffName(uid))}</b><div class="sm">Ngày giao: ${esc(dayTxt)}${rtN?' · Tuyến '+esc(rtN):''}<br>In lúc ${now.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})} ${dmy(isoOf(now))}</div></div></div>
  ${ord.length?`<table class="tbO"><colgroup><col style="width:7%"><col style="width:30%"><col style="width:7%"><col style="width:8%"><col style="width:17%"><col style="width:4.5%"><col style="width:8%"><col style="width:10%"><col style="width:8.5%"></colgroup><thead><tr><th>Ngày tạo</th><th>Khách hàng</th><th>Tuyến</th><th>Thanh toán</th><th>Diễn giải</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th><th>Ghi chú</th></tr></thead><tbody>${rows.join('')}<tr><td colspan="7" style="text-align:right"><b>Tổng tiền hàng (${ord.length} đơn)</b></td><td class="n"><b>${f0(tot)}</b></td><td></td></tr></tbody></table>
  <div class="sumBlk"><div class="bh">BÁO CÁO TỔNG HỢP – Ship: ${esc(staffName(uid))} · Ngày giao: ${esc(dayTxt)}</div><div class="grid"><div><h2>TỔNG HỢP SỐ LƯỢNG SẢN PHẨM</h2><table><thead><tr><th>Sản phẩm</th><th>ĐVT</th><th>SL bán</th><th>Tặng</th><th>Hỗ trợ</th><th>Trả</th><th>Quy đổi kg</th><th>Tổng xuất (phiếu xuất)</th><th>Chênh lệch</th></tr></thead><tbody>${bkRows}</tbody></table><div class="sm">${PX.length?'Tổng xuất theo phiếu xuất kho: '+esc(PX.map(v=>v.no).join(', '))+'. Chuối gói quy ra kg theo bảng tiêu chuẩn pack và cộng vào dòng chuối mã kg. Chênh lệch = Tổng xuất − (SL bán + tặng + hỗ trợ, chuối tính theo kg): số dương là hàng phải mang về kho/giải trình. Cột Trả là hàng khách trả lại.':'<b style="color:#c0392b">Chưa có phiếu xuất kho ghi tên ship này trong ngày giao</b> – cột Tổng xuất để trống.'}</div></div>
  <div style="flex:.7"><h2>TIỀN THU CỦA SHIP</h2><table><tbody><tr><td>Tiền mặt đã thu</td><td class="n"><b>${f0(cash)}</b></td></tr><tr><td>Chuyển khoản</td><td class="n">${f0(ck)}</td></tr>${paidO?`<tr><td>Đã thu (khác)</td><td class="n">${f0(paidO)}</td></tr>`:''}<tr><td>Chưa thu (nợ)</td><td class="n">${f0(owe)}</td></tr><tr><td><b>Tổng tiền hàng</b></td><td class="n"><b>${f0(tot)}</b></td></tr><tr class="hl"><td><b>Ship nộp tiền mặt</b></td><td class="n"><b>${f0(cash)}</b></td></tr></tbody></table>
  <h2>SỐ ĐƠN</h2><table><tbody><tr><td>Tổng số đơn giao</td><td class="n">${ord.length}</td></tr><tr><td>Trong đó đơn phát sinh</td><td class="n">${nArise}</td></tr></tbody></table></div></div>`:'<p style="margin-top:20px">Không có đơn đã giao trong ngày này.</p>'}
  <div class="sig"><div>Người giao hàng<br><span class="sm" style="font-weight:normal">(ký, ghi rõ họ tên)</span></div><div>Thủ kho</div><div>Kế toán</div></div>${ord.length?'</div>':''}</div>`;
  let el=document.getElementById('printArea');if(el)el.remove();el=document.createElement('div');el.id='printArea';el.innerHTML=html;document.body.appendChild(el);
  /* v89: bảng đơn vừa 1 mặt A4 dọc (co chữ nếu cần); báo cáo tổng hợp in cùng mặt nếu còn chỗ, không thì sang mặt sau */
  const pg=el.querySelector('.pg'),tb=el.querySelector('.tbO'),sb=el.querySelector('.sumBlk'),hd=el.querySelector('.hd'),info=el.querySelector('#pbInfo');const PH=1030;let fs=11;
  if(tb){for(;;){pg.style.fontSize=fs+'px';if(hd.offsetHeight+tb.offsetHeight+10<=PH||fs<=7)break;fs-=0.5}
    const fit1=hd.offsetHeight+tb.offsetHeight+10<=PH;if(sb&&pg.offsetHeight>PH)sb.classList.add('brk');
    info.textContent=(fit1?'✓ Bảng đơn vừa 1 mặt A4 dọc'+(fs<11?' (đã thu nhỏ chữ)':''):'⚠️ Nhiều đơn quá, bảng đơn sang trang 2 dù đã thu nhỏ chữ')+' · '+(sb&&sb.classList.contains('brk')?'Báo cáo tổng hợp in ở mặt sau – chọn "Hai mặt: Bật" nếu máy in hỗ trợ':'Báo cáo tổng hợp in cùng mặt giấy')+' · 🖨️ Ở hộp in chọn Hướng: Dọc, khổ A4'}else info.remove();
  const fitW=()=>{const w=el.clientWidth-16;pg.style.zoom=w<718?(w/718).toFixed(3):''};fitW();
  el.querySelector('#pbX').onclick=()=>el.remove();el.querySelector('#pbGo').onclick=()=>{if(noPrintMsg())return;try{window.print()}catch(e){toast('Máy không hỗ trợ in')}}}
function viewShipDone(v){if(!R.ui.doneInit){R.ui.doneInit=1;R.per.p='today'}const [f,t]=periodRange();const all=doneIn(f,t);
  const L=(all||[]).filter(o=>o.shipId===R.uid&&o.status==='done').sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  v.innerHTML=`<h1 class="big">Đã giao</h1><div class="stack">${periodBar()}${all&&L.length?'<button class="btn block" id="shipPrint">🖨️ In bảng kê đơn đã giao</button>':''}<div class="list">${all?L.map(o=>orderCard(o)).join('')||'<div class="empty">Chưa giao đơn nào trong kỳ.</div>':'<div class="empty">Đang tải…</div>'}</div></div>`;bindPeriod();
  {const pb=$('#shipPrint');if(pb)pb.onclick=()=>printBK(R.uid,L,f===t?dmy(f):dmy(f)+' – '+dmy(t),[f,t])}
  $$('[data-oid]').forEach(c=>c.onclick=()=>orderDetail(L.find(o=>o.id===c.dataset.oid)))}

/* ================= LƯƠNG SHIP (v26) =================
   Ngày công = ngày có ≥1 đơn ship xác nhận Đã giao (theo doneAt). Chuyên cần = max(0, shipCC − ngày nghỉ × shipCCOff), ngày nghỉ tính trên mọi ngày trong tháng (tháng đang chạy: tới hôm nay).
   Hoa hồng chuối + dứa quả: kg bán (SL − trả) × shipKg; gói/quả quy kg theo trọng lượng trên tên; dứa quả tính SL như kg.
   Hoa hồng SP khác: shipPct% × tiền hàng trước thuế (giá sau KM, trừ hàng trả; dòng giá sau thuế g=1 tách thuế theo bảng thuế suất).
   Thưởng đổi chuối: nếu tỷ lệ đổi (kg đổi ÷ kg chuối giao) < shipSwapStd% → (chuẩn − thực tế) × kg chuối giao × shipSwapPrice. */
/* v96: quy đổi kg – chuối gói theo "Bảng tiêu chuẩn chùm (Pack) chuối VIBA" (cột Trọng lượng trung bình Pack), dứa chín quả 0,85 kg/quả (800–900g) */
const PACK_KG={HH103:.842,TP0061:.842,HH102:.64,TP0060:.64,TP0067:.38,TP0064:.16,HH101:.762,TP0059:.762,HH100:.593,TP0058:.593,TP0068:.28};const DUA_QUA_KG=.85;
function payKg(l){const p=findProd(l.code);const nm=noAcc(l.name||(p&&p.name)||''),un=noAcc(l.unit||(p&&p.unit)||'');const nm2=nm.replace(/^(ho tro|khuyen mai)\s+/,'');
  const ch=/^chuoi/.test(nm2),du=/^dua/.test(nm2)&&!/dong lanh|bo mieng|nuoc|^dua.*\d+\s*g\b/.test(nm2)&&(un==='kg'||/^dua (chin|tuoi vip)/.test(nm2));
  if(!ch&&!du)return null;const pk=PACK_KG[String(l.code||'').trim().toUpperCase()];if(pk)return{k:pk,ch};if(un==='kg')return{k:1,ch};if(du)return{k:un==='qua'||/qua/.test(un)?DUA_QUA_KG:1,ch};
  const m=nm.match(/(\d+(?:[.,]\d+)?)\s*(kg|g)\b/);if(!m)return{k:0,ch};const v=parseFloat(m[1].replace(',','.'));return{k:m[2]==='kg'?v:v/1000,ch}}
function ymRange(ym){const [y,m]=ym.split('-').map(Number);const n=new Date(y,m,0).getDate();return[isoOf(new Date(y,m-1,1)),isoOf(new Date(y,m-1,n)),n]}
const payYm=()=>R.ui.payYm||today().slice(0,7);
function payOrders(ym){const [f,t]=ymRange(ym);const pf=isoOf(new Date(+f.slice(0,4),+f.slice(5,7)-1,-30));const all=ordersIn(pf<windowStart()&&f>=windowStart()?windowStart():pf,t);if(!all)return null;
  return all.filter(o=>o.status==='done'&&o.shipId&&o.doneAt&&(d=>d>=f&&d<=t)(isoOf(new Date(o.doneAt))))}
/* v45: TỶ LỆ HỖ TRỢ CHUỐI TIÊU + TIỀN CHÊNH TỶ LỆ – theo sheet "Chấm công giao hàng chuối tiêu" (Sổ nhật ký chung).
   Mỗi ship, mỗi ngày (ngày xác nhận đã giao):
   Xuất = kg chuối tiêu phiếu kho "Xuất bán" cho ship − phiếu "Nhập hàng trả lại" của ship (cùng ngày)
   KM = kg chuối tiêu khuyến mại/tặng; Tỉnh, kho, bếp = kg bán cho khách trong danh sách shipBepCodes hoặc tuyến (20.…);
   Lỗi hỏng = kg đổi chuối lỗi; Thực giao = kg bán (trừ hàng trả) + KM
   Kg tính tỉ lệ F = Xuất − KM − Tỉnh/kho/bếp − Lỗi hỏng;  Hỗ trợ J = Xuất − Thực giao − Lỗi hỏng
   Tỉ lệ hỗ trợ = J ÷ F;  Tiền chênh = (shipSwapStd% × F − J) × shipSwapPrice  (âm = trừ tiền, trừ khi shipSupNeg = 0)
   Ngày có giao chuối tiêu nhưng chưa có phiếu xuất kho → không tính, báo thiếu phiếu. */
function isCT(l){const p=findProd(l.code);return /^chuoi tieu/.test(noAcc(l.name||(p&&p.name)||''))}
function bepSet(){return new Set(String(ST().shipBepCodes||'').split(/[,;\n]+/).map(x=>noAcc(x).trim()).filter(Boolean))}
function isBep(o,B){const c=noAcc(o.cust||'').trim();if(c&&B.has(c))return true;return /^\(\s*20\s*\./.test(noAcc(o.address||''))}
function banSup(uid,f,t,L){const S=ST(),B=bepSet(),std=toNum(S.shipSwapStd)/100,pr=toNum(S.shipSwapPrice),days=new Map();
  const g=d=>{let r=days.get(d);if(!r){r={d,x:0,km:0,bep:0,loi:0,giao:0};days.set(d,r)}return r};const me=noAcc(staffName(uid)).trim();
  for(const v of R.vouchers||[]){if(!v.date||v.date<f||v.date>t)continue;if(noAcc(v.person||'').trim()!==me)continue;
    const sg=v.type==='X'&&v.reason==='Xuất bán'?1:v.type==='N'&&v.reason==='Nhập hàng trả lại'?-1:0;if(!sg)continue;
    for(const l of v.lines||[]){if(!isCT(l))continue;const pk=payKg(l);if(!pk||!pk.k)continue;g(v.date).x+=sg*toNum(l.qty)*pk.k}}
  for(const o of L){if(o.shipId!==uid||!o.doneAt)continue;const d=isoOf(new Date(o.doneAt));if(d<f||d>t)continue;const bp=isBep(o,B);
    for(const l of o.lines||[]){if(isFee(l)||!isCT(l))continue;const pk=payKg(l);if(!pk||!pk.k)continue;const k=pk.k,net=Math.max(0,toNum(l.qty)-toNum(l.ret)),gq=giftQ(l),sw=toNum(l.swap);
      const r=g(d);r.km+=gq*k;r.loi+=sw*k;r.giao+=(net+gq)*k;if(bp)r.bep+=net*k}}
  const rows=[...days.values()].sort((a,b)=>a.d<b.d?-1:1);let F=0,J=0,M=0;const miss=[];
  for(const r of rows){['x','km','bep','loi','giao'].forEach(k=>r[k]=r3(r[k]));if(r.x<=0){r.ok=false;if(r.giao>0)miss.push(r.d);continue}
    r.ok=true;r.f=r3(r.x-r.km-r.bep-r.loi);r.j=r3(r.x-r.giao-r.loi);r.k=r.f?r.j/r.f:0;r.m=Math.round((std*r.f-r.j)*pr);F+=r.f;J+=r.j;M+=r.m}
  const money=!toNum(S.shipSupNeg)&&M<0?0:M;return{rows,F:r3(F),J:r3(J),rate:F?J/F:0,money,raw:M,miss}}
/* v96: LƯƠNG SHIP theo file "Cách tính lương" (02/11/2026)
   Ship khoán: công chuối + dứa quả kg × 1.350 + doanh số mát/đông trước thuế × 3,6% + hỗ trợ ĐT/lên đơn phát sinh 300k + chuyên cần 300k − 100k/ngày nghỉ (≥0) + phụ cấp riêng
   Ship công ty: lương cơ bản 11tr ÷ số ngày tháng × ngày công (tính cả CN) + kg × 600 + doanh số × 1%;  Phùng Văn Tùng: 20tr ÷ số ngày tháng × ngày công
   kg chuối + dứa quả: CHỈ theo phiếu xuất kho (Xuất bán) ghi tên ship − phiếu nhập hàng trả lại; ngày chưa có phiếu → chưa tính (báo thiếu phiếu)
   Doanh số mát + đông: đơn đã giao (không tính ship ngoài), bỏ chuối, dứa quả, hàng cafe (bơ, chanh leo, mãng cầu, xoài, dâu tây); hàng tặng/hỗ trợ/đổi tính theo đơn giá (trống → giá mặc định); trước thuế GTGT */
/* v97: hỗ trợ xăng 500k, điện thoại 300k, chăm sóc KH 1tr (Hiểu, Khánh) tính theo ngày đi làm thực tế = mức tháng ÷ số ngày tháng × ngày công; thâm niên, đội trưởng giữ nguyên mức tháng */
const PAY_KH=[['Hỗ trợ xăng',500000,1],['Hỗ trợ điện thoại, lên đơn phát sinh',300000,1]],PAY_CS=['Hỗ trợ chăm sóc khách hàng (tuyến chưa có sale)',1000000,1];
const PAY_PLAN={'bach quoc hieu':{t:'k',pc:[['Phụ cấp thâm niên',500000],['Phụ cấp đội trưởng đội giao hàng',500000],PAY_CS]},'nguyen ngoc khanh':{t:'k',pc:[PAY_CS]},'le van minh':{t:'k'},'dang quoc cuong':{t:'k'},'dinh quang huy':{t:'k'},
  'nguyen van truong':{t:'c',base:11000000},'mac thanh binh':{t:'c',base:11000000},'le danh hai':{t:'c',base:11000000},'nguyen minh quang':{t:'c',base:11000000},'phung van tung':{t:'f',base:20000000}};
const PAY_T={k:{lab:'Ship khoán',kg:1350,pct:3.6},c:{lab:'Ship công ty',kg:600,pct:1},f:{lab:'Lương cố định',kg:0,pct:0}};
function payPlan(uid){const nm=noAcc(staffName(uid)).replace(/\s+/g,' ').trim();const cfg=(ST().payPlan||{})[nm];return Object.assign({t:'k'},PAY_PLAN[nm]||{},cfg||{})}
const isCafe=l=>/^(bơ|chanh leo|mãng cầu|xoài|dâu tây)(\s|$)/i.test(String(l.name||'').trim().replace(/^(hỗ trợ|khuyến mại)\s+/i,''));
/* tính cho 1 ship trong khoảng ngày [f,t] (đơn L = đơn đã giao của mọi ship trong khoảng) */
function payCalc(uid,f,t,L){const meN=noAcc(staffName(uid)).trim();
  const VS=(R.vouchers||[]).filter(v=>v.date&&v.date>=f&&v.date<=t&&noAcc(v.person||'').trim()===meN&&((v.type==='X'&&v.reason==='Xuất bán')||(v.type==='N'&&v.reason==='Nhập hàng trả lại')));const vD=new Set(VS.map(v=>v.date));
  const days=new Set(),kgRows=new Map(),noKg=[],pxNo=[],preRows=new Map(),exRows=new Map(),missD=new Set();let kgX=0,kgN=0,kgO=0,pre=0,preS=0,preW=0,preG=0,outN=0,outF=0,nDone=0,nOut=0;
  const far=String(ST().shipFarCodes||'').split(/[,;\s]+/).map(x=>noAcc(x)).filter(Boolean);
  const addKg=(l,q)=>{const pk=payKg(l);if(!pk)return false;if(!pk.k){noKg.push(l.name);return true}const r=kgRows.get(l.code)||{name:l.name,qty:0,kg:0,k:pk.k};r.qty+=q;r.kg+=q*pk.k;kgRows.set(l.code,r);return q*pk.k};
  for(const o of L){if(o.shipId!==uid||!o.doneAt)continue;const d=isoOf(new Date(o.doneAt));if(d<f||d>t)continue;days.add(d);nDone++;const ck=custKind(o);
    if(o.outside){nOut++;const m=noAcc(o.address||'').match(/^\(([^)]*)\)/);const code=m?m[1].replace(/\s*-.*$/,'').trim():'';if(far.some(x=>code===x))outF++;else outN++;continue}
    for(const l of o.lines||[]){if(isFee(l))continue;const q0=toNum(l.qty),sw0=toNum(l.swap),gq=giftQ(l);const base=q0+sw0+gq+toNum(l.bad);if(!base)continue;
      if(payKg(l)){if(!vD.has(d))missD.add(d);continue}
      if(isCafe(l)){const e=exRows.get(l.name)||{name:l.name,unit:l.unit||'',q:0};e.q+=base;exRows.set(l.name,e);continue}let up,gross;if(toNum(l.price)){up=toNum(l.price);gross=!!l.g}else{up=toNum(defaultPrice(o.cust,l.code).p);gross=true}if(!up)continue;
      const v=gross?vatOf(l.name,ck.co):0;const u=typeof v==='number'?up/(1+v):up;pre+=base*u;preS+=q0*u;preW+=sw0*u;preG+=gq*u;const pr=preRows.get(l.code)||{name:l.name,unit:l.unit||'',q:0,s:0,g:0,w:0,amt:0};pr.q+=base;pr.s+=q0;pr.g+=gq;pr.w+=sw0;pr.amt+=base*u;preRows.set(l.code,pr)}}
  for(const v of VS){const sg=v.type==='X'?1:-1;let any=false;for(const l of v.lines||[]){if(isFee(l))continue;const q=toNum(l.qty);if(!q)continue;const k=addKg(l,sg*q);if(typeof k==='number'){any=true;if(sg>0)kgX+=k;else kgN-=k}}if(any&&sg>0)pxNo.push(v.no)}
  const kg=Math.max(0,kgX-kgN+kgO);return{days,kg:r3(kg),kgX:r3(kgX),kgN:r3(kgN),kgO:r3(kgO),vDays:vD.size,pxNo,pre:Math.round(Math.max(0,pre)),preS:Math.round(preS),preW:Math.round(preW),preG:Math.round(preG),kgRows,preRows,exRows,miss:[...missD].sort(),noKg:[...new Set(noKg)],outN,outF,nDone,nOut}}
function shipPay(uid,ym,L){const S=ST(),[f,t,n]=ymRange(ym);const td=today();const upto=t<td?n:(f>td?0:+td.slice(8,10));const P=payPlan(uid),T=PAY_T[P.t]||PAY_T.k;
  const c=payCalc(uid,f,t,L);const worked=[...c.days].length;const off=Math.max(0,upto-[...c.days].filter(d=>+d.slice(8,10)<=upto).length);
  const items=[];const add=(lab,v,note)=>items.push({lab,v:Math.round(v),note});
  if(P.t==='c'||P.t==='f')add('Lương cơ bản',P.base/n*worked,`${fmt(P.base)} ÷ ${n} ngày × ${worked} ngày công`);
  if(P.t==='k'){(P.pc||[]).concat(PAY_KH).forEach(([a,b,pr])=>pr?add(a,b/n*worked,`${fmt(b)} ÷ ${n} ngày × ${worked} ngày công`):add(a,b));add('Thưởng chuyên cần',Math.max(0,300000-off*100000),`300.000 − nghỉ ${off} ngày × 100.000`)}
  const hhKg=Math.round(c.kg*T.kg),hhPct=Math.round(c.pre*T.pct/100);
  if(T.kg){add('Công giao chuối + dứa quả',hhKg,`${fmt(c.kg)} kg × ${fmt(T.kg)}đ`+(c.vDays?` · phiếu xuất ${fmt(c.kgX)}${c.kgN?' − nhập trả '+fmt(c.kgN):''} kg`:'')+(c.miss.length?` · ⚠️ chưa có phiếu xuất ngày ${c.miss.map(x=>dmy(x).slice(0,5)).join(', ')} – chưa tính`:''));
    add('Công giao hàng mát + đông',hhPct,`Doanh số trước thuế ${fmt(c.pre)} × ${String(T.pct).replace('.',',')}%`)}
  const total=items.reduce((a,x)=>a+x.v,0);const outFee=c.outN*toNum(S.shipFeeOut)+c.outF*toNum(S.shipFeeFar);
  const cc=(items.find(x=>x.lab==='Thưởng chuyên cần')||{v:0}).v,pcs=items.filter(x=>!/^(Thưởng chuyên cần|Công giao|Lương cơ bản)/.test(x.lab)).reduce((a,x)=>a+x.v,0),lcb=(items.find(x=>x.lab==='Lương cơ bản')||{v:0}).v;
  return Object.assign(c,{uid,ym,n,upto,worked,off,plan:P,T,items,total,outFee,hhKg,hhPct,cc,pcs,lcb})}
/* thu nhập 1 ngày (phụ cấp/chuyên cần chỉ tính ở tháng) */
function shipPayDay(uid,d,L){const P=payPlan(uid),T=PAY_T[P.t]||PAY_T.k;const c=payCalc(uid,d,d,L);const [,,n]=ymRange(d.slice(0,7));const items=[];const add=(lab,v,note)=>items.push({lab,v:Math.round(v),note});
  if((P.t==='c'||P.t==='f')&&c.days.size)add('Lương cơ bản ngày',P.base/n,`${fmt(P.base)} ÷ ${n} ngày`);
  if(P.t==='k'&&c.days.size)(P.pc||[]).concat(PAY_KH).filter(x=>x[2]).forEach(([a,b])=>add(a,b/n,`${fmt(b)} ÷ ${n} ngày`));
  if(T.kg){add('Công giao chuối + dứa quả',c.kg*T.kg,`${c.pxNo.length?'Phiếu xuất '+c.pxNo.join(', ')+': ':''}${fmt(c.kg)} kg × ${fmt(T.kg)}đ${c.kgN?' (đã trừ nhập trả '+fmt(c.kgN)+' kg)':''}${c.miss.length?' · ⚠️ chưa có phiếu xuất – chưa tính':''}`);
    add('Công giao hàng mát + đông',c.pre*T.pct/100,`Doanh số trước thuế ${fmt(c.pre)} × ${String(T.pct).replace('.',',')}%`)}
  return Object.assign(c,{items,total:items.reduce((a,x)=>a+x.v,0),plan:P,T})}
const pctS=x=>(Math.round(x*10000)/100).toLocaleString('vi-VN')+'%';
function payMonthBar(){const ym=payYm(),d=new Date(),c=isoOf(d).slice(0,7),p=isoOf(new Date(d.getFullYear(),d.getMonth()-1,1)).slice(0,7);
  return `<div class="seg"><button data-pym="${c}" class="${ym===c?'on':''}">Tháng này</button><button data-pym="${p}" class="${ym===p?'on':''}">Tháng trước</button></div><input type="month" id="pymIn" value="${ym}" max="${c}">`}
function bindPayMonth(){$$('[data-pym]').forEach(b=>b.onclick=()=>{R.ui.payYm=b.dataset.pym;render()});const i=$('#pymIn');if(i)i.onchange=()=>{if(i.value){R.ui.payYm=i.value;render()}}}
/* tổng hợp giao trong ngày của 1 ship (theo ngày xác nhận đã giao) */
function dayBlock(uid){const d=R.ui.dayRep||today();const L=R.orders.filter(o=>o.status==='done'&&o.shipId===uid&&o.doneAt&&isoOf(new Date(o.doneAt))===d);
  const m=new Map();L.forEach(o=>(o.lines||[]).forEach(l=>{const r=m.get(l.code)||{name:l.name,unit:l.unit,q:0,g:0,w:0,r:0};r.q+=toNum(l.qty);r.g+=giftQ(l);r.w+=toNum(l.swap);r.b=(r.b||0)+toNum(l.bad);r.r+=toNum(l.ret);m.set(l.code,r)}));
  const rows=[...m.values()].sort((a,b)=>(b.q+b.g+b.w)-(a.q+a.g+a.w));const dd=new Date(d+'T00:00:00');
  return `<div class="sec">Tổng hợp giao trong ngày</div><div style="display:flex;gap:8px;align-items:center"><button class="btn sm" data-dstep="-1" aria-label="Ngày trước">‹</button><input type="date" id="dayIn" value="${d}" max="${today()}" style="flex:1"><button class="btn sm" data-dstep="1" aria-label="Ngày sau" ${d>=today()?'disabled':''}>›</button></div>
   <div class="tiny muted">${wdName(d)}, ${dmy(d)} · ${L.length} đơn đã giao${L.filter(o=>o.outside).length?' · '+L.filter(o=>o.outside).length+' đơn ship ngoài':''}</div>
   ${rows.length?`<div class="tw"><table><thead><tr><th>Sản phẩm</th><th class="n">SL bán</th><th class="n">Tặng</th><th class="n">Hỗ trợ</th><th class="n">Đổi lỗi</th><th class="n">Trả</th><th class="n">Tổng xuất</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}<div class="tiny muted">${esc(r.unit||'')}</div></td><td class="n">${fmt(r3(r.q))}</td><td class="n">${fmt0(r3(r.g))}</td><td class="n">${fmt0(r3(r.w))}</td><td class="n">${fmt0(r3(r.b||0))}</td><td class="n">${fmt0(r3(r.r))}</td><td class="n"><b>${fmt(r3(r.q+r.g+r.w+(r.b||0)))}</b></td></tr>`).join('')}</tbody></table></div>
   <div class="tiny muted">Tổng xuất = SL bán + tặng + hỗ trợ + đổi lỗi (hàng khách trả lại ghi riêng ở cột Trả).</div>`:'<div class="empty">Không có đơn giao trong ngày này.</div>'}`}
function bindDay(uid){const i=$('#dayIn');if(!i)return;i.onchange=()=>{if(i.value){R.ui.dayRep=i.value;render()}};
  $$('[data-dstep]').forEach(b=>b.onclick=()=>{const d=R.ui.dayRep||today();const nd=isoAdd(d,+b.dataset.dstep);if(nd<=today()){R.ui.dayRep=nd;render()}});
  const x=$('#dayXls');if(x)x.onclick=()=>{const d=R.ui.dayRep||today();const L=R.orders.filter(o=>o.status==='done'&&o.shipId===uid&&o.doneAt&&isoOf(new Date(o.doneAt))===d);const m=new Map();
    L.forEach(o=>(o.lines||[]).forEach(l=>{const r=m.get(l.code)||[l.code,l.name,l.unit,0,0,0,0];r[3]+=toNum(l.qty);r[4]+=giftQ(l);r[5]+=toNum(l.swap);r[6]+=toNum(l.ret);m.set(l.code,r)}));
    const rows=[['Mã','Sản phẩm','ĐVT','SL bán','Tặng','Đổi','Trả','Tổng xuất']].concat([...m.values()].map(r=>r.concat([r[3]+r[4]+r[5]])));
    xlsxFile('Tong_hop_giao_'+staffName(uid).replace(/\s+/g,'_')+'_'+d+'.xlsx',[{name:'Tong hop ngay',rows,cols:[10,34,7,10,8,8,8,10]}])}}
function payBlock(uid){const md=R.ui.payMode||'m';const seg=`<div class="seg"><button data-pmode="d" class="${md==='d'?'on':''}">Theo ngày</button><button data-pmode="m" class="${md==='m'?'on':''}">Theo tháng</button></div>`;
  const row=(a,b,x)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)"><div><div style="font-weight:600">${a}</div>${x?`<div class="tiny muted" style="margin-top:2px">${x}</div>`:''}</div><div style="font-weight:700;white-space:nowrap">${b}</div></div>`;
  const tag=p=>`<span style="display:inline-block;background:rgba(27,106,165,.12);color:var(--accent);border-radius:8px;padding:1px 8px;font-size:12px;font-weight:700">${esc((PAY_T[p.t]||PAY_T.k).lab)}</span>`;
  if(md==='d'){const d=R.ui.payDay||today();const L=payOrders(d.slice(0,7));if(!L)return seg+'<div class="empty">Đang tải…</div>';const s=shipPayDay(uid,d,L);
    return seg+`<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><button class="btn sm" data-pdstep="-1">‹</button><input type="date" id="payDayIn" value="${d}" max="${today()}" style="flex:1"><button class="btn sm" data-pdstep="1" ${d>=today()?'disabled':''}>›</button></div>
     <div class="card"><div class="totalbar"><span class="muted">Thu nhập ngày ${dmy(d)} ${tag(s.plan)}</span><span class="money">${vnd(s.total)}</span></div></div>
     <div class="card">${s.items.map(x=>row(x.lab,fmt(x.v),x.note)).join('')||'<div class="empty">Không có khoản tính trong ngày.</div>'}${row('Đơn giao trong ngày',fmt(s.nDone),s.nOut?s.nOut+' đơn ship ngoài (không tính)':'')}</div>
     ${s.plan.t==='k'?'<div class="tiny muted">Phụ cấp thâm niên, đội trưởng và thưởng chuyên cần tính theo tháng – xem mục Theo tháng.</div>':''}${payDetail(s,s.T,true)}`}
  const ym=payYm();const L=payOrders(ym);const head=seg+payMonthBar();if(!L)return head+'<div class="empty">Đang tải…</div>';const s=shipPay(uid,ym,L);const [f]=ymRange(ym);
  const w0=(new Date(+f.slice(0,4),+f.slice(5,7)-1,1).getDay()+6)%7;let cal='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:12px;margin-top:8px">'+['T2','T3','T4','T5','T6','T7','CN'].map(d=>`<div class="muted">${d}</div>`).join('')+'<div></div>'.repeat(w0);
  for(let d=1;d<=s.n;d++){const iso=f.slice(0,8)+pad(d);const w=s.days.has(iso),fut=d>s.upto;cal+=`<div style="padding:6px 0;border-radius:8px;${w?'background:rgba(30,150,90,.15);color:#1e9a5c':fut?'opacity:.4':'background:rgba(220,60,60,.15);color:#d64545;font-weight:700'}">${d}</div>`}cal+='</div>';
  const rows=[...s.kgRows.values()].sort((a,b)=>b.kg-a.kg);
  return head+`<div class="card"><div class="totalbar"><span class="muted">Tổng thu nhập tháng${s.upto<s.n?' (tạm tính)':''} ${tag(s.plan)}</span><span class="money">${vnd(s.total)}</span></div></div>
   <div class="card">${s.items.map(x=>row(x.lab,fmt(x.v),x.note)).join('')}<div style="display:flex;justify-content:space-between;padding:12px 0 2px;border-top:2px solid var(--line)"><b>Tổng lương tháng</b><b>${vnd(s.total)}</b></div></div>
   <div class="card">${row('Công đơn ship ngoài (trả ngay)',vnd(s.outFee),s.outN+s.outF?`${s.outN} đơn nội thành × ${fmt(toNum(ST().shipFeeOut))}${s.outF?` + ${s.outF} đơn ngoại thành × ${fmt(toNum(ST().shipFeeFar))}`:''}`:'Chưa có đơn ship ngoài')}<div class="tiny muted">Đã trả ngay khi giao, không cộng vào lương tháng.</div></div>
   <div class="card"><div style="font-weight:700">📅 Ngày công: ${s.worked}/${s.n} ngày${s.off?` (nghỉ ${s.off})`:''}</div><div class="tiny muted">Xanh = có đơn giao · Đỏ = nghỉ${s.upto<s.n?' · mờ = chưa tới':''}</div>${cal}</div>
   ${s.noKg.length?`<div class="alert w">Chưa quy được kg: ${s.noKg.map(esc).join(', ')}</div>`:''}
   ${payDays(uid,ym,L,s.T)}${payDetail(s,s.T,true)}`}
/* v96: chi tiết các mục tính công giao (dạng danh sách, vừa màn hình điện thoại) */
const pdLine=(a,sub,v)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line)"><div style="min-width:0"><div style="font-weight:600">${a}</div>${sub?`<div class="tiny muted">${sub}</div>`:''}</div><div style="font-weight:700;white-space:nowrap;text-align:right">${v}</div></div>`;
function payDetail(s,T,withKg){const t1=[...s.kgRows.values()].filter(r=>r.qty).sort((a,b)=>b.kg-a.kg),t2=[...s.preRows.values()].sort((a,b)=>b.amt-a.amt),ex=[...s.exRows.values()];const kk=x=>String(x).replace('.',',');
  const k1=withKg&&(t1.length||s.miss.length)&&T.kg?`<div class="card"><div style="font-weight:700;margin-bottom:4px">🍌 Chi tiết công giao chuối + dứa quả</div>${t1.map(r=>pdLine(esc(r.name),`${fmt(r3(r.qty))} × ${kk(r.k)} kg = ${fmt(r3(r.kg))} kg × ${fmt(T.kg)}đ`,fmt(Math.round(r.kg*T.kg)))).join('')}
   <div style="display:flex;justify-content:space-between;padding:10px 0 2px;border-top:2px solid var(--line)"><b>Cộng ${fmt(s.kg)} kg</b><b>${fmt(Math.round(s.kg*T.kg))}</b></div>
   <div class="tiny muted" style="margin-top:6px">${s.pxNo.length?'Phiếu xuất: '+esc(s.pxNo.join(', '))+(s.kgN?' · đã trừ nhập trả '+fmt(s.kgN)+' kg':'')+'. ':''}${s.miss.length?'⚠️ Chưa có phiếu xuất ngày '+s.miss.map(x=>dmy(x).slice(0,5)).join(', ')+' – chuối, dứa ngày đó chưa được tính công. ':''}Chuối gói quy kg theo bảng tiêu chuẩn pack; dứa chín quả 0,85 kg/quả.</div></div>`:'';
  const k2=t2.length&&T.pct?`<div class="card"><div style="font-weight:700;margin-bottom:4px">❄️ Chi tiết công giao hàng mát + đông</div>${t2.map(r=>pdLine(esc(r.name),`${fmt(r3(r.q))} ${esc(r.unit)}${r.g||r.w?` (bán ${fmt(r3(r.s))}${r.g?' + tặng '+fmt(r3(r.g)):''}${r.w?' + đổi '+fmt(r3(r.w)):''})`:''} × ${fmt(Math.round(r.amt/(r.q||1)))}đ = ${fmt(Math.round(r.amt))}`,fmt(Math.round(r.amt*T.pct/100)))).join('')}
   <div style="display:flex;justify-content:space-between;padding:10px 0 2px;border-top:2px solid var(--line)"><b>Doanh số ${fmt(s.pre)} × ${kk(T.pct)}%</b><b>${fmt(Math.round(s.pre*T.pct/100))}</b></div>
   <div class="tiny muted" style="margin-top:6px">Giá đã bỏ thuế GTGT; hàng tặng/đổi tính theo đơn giá dòng (trống → giá mặc định).${ex.length?' Không tính hàng cafe: '+ex.map(e=>esc(e.name)+' '+fmt(r3(e.q))).join(', ')+'.':''}${s.nOut?' Không tính '+s.nOut+' đơn ship ngoài.':''}</div></div>`:'';
  return k1+k2}
function payDays(uid,ym,L,T){if(!T.kg)return '';const [f,t]=ymRange(ym);const ds=[];for(let d=f;d<=t&&d<=today();d=isoAdd(d,1))ds.push(d);const rows=ds.map(d=>{const c=payCalc(uid,d,d,L);return{d,c,kg:c.kg,a:Math.round(c.kg*T.kg),pre:c.pre,b:Math.round(c.pre*T.pct/100)}}).filter(r=>r.c.nDone||r.kg);
  if(!rows.length)return '';const sm=k=>rows.reduce((x,r)=>x+r[k],0);
  return `<div class="card"><div style="font-weight:700;margin-bottom:4px">📆 Công giao theo ngày</div>${rows.map(r=>`<div data-pday="${r.d}" style="cursor:pointer">${pdLine(`${wdName(r.d)} ${dmy(r.d).slice(0,5)} · ${r.c.nDone} đơn${r.c.miss.length?' <span class="tiny" style="color:var(--bad,#d64545)">⚠️ chưa có phiếu xuất</span>':''}`,`Chuối, dứa ${fmt(r3(r.kg))} kg → ${fmt(r.a)} · Mát, đông ${fmt(r.pre)} → ${fmt(r.b)}`,fmt(r.a+r.b)+' ›')}</div>`).join('')}
   <div style="display:flex;justify-content:space-between;padding:10px 0 2px;border-top:2px solid var(--line)"><b>Cộng ${rows.reduce((x,r)=>x+r.c.nDone,0)} đơn · ${fmt(r3(sm('kg')))} kg</b><b>${fmt(sm('a')+sm('b'))}</b></div><div class="tiny muted" style="margin-top:4px">Bấm 1 ngày để xem chi tiết ngày đó.</div></div>`}
function bindPayMode(){$$('[data-pday]').forEach(r=>r.onclick=()=>{R.ui.payMode='d';R.ui.payDay=r.dataset.pday;render()});$$('[data-pmode]').forEach(b=>b.onclick=()=>{R.ui.payMode=b.dataset.pmode;render()});const i=$('#payDayIn');if(i)i.onchange=()=>{if(i.value){R.ui.payDay=i.value;render()}};
  $$('[data-pdstep]').forEach(b=>b.onclick=()=>{const d=R.ui.payDay||today();const nd=isoAdd(d,+b.dataset.pdstep);if(nd<=today()){R.ui.payDay=nd;render()}})}
function supTable(u){const R2=u.rows.filter(r=>r.ok);if(!R2.length)return '';const pc2=x=>pctS(x);const sm=k=>r3(R2.reduce((a,r)=>a+r[k],0));
  return `<div class="card"><div style="font-weight:700;margin-bottom:6px">Hỗ trợ chuối tiêu theo ngày</div><div class="tw"><table><thead><tr><th>Ngày</th><th class="n">Xuất</th><th class="n">KM</th><th class="n">Tỉnh/kho/bếp</th><th class="n">Lỗi hỏng</th><th class="n">Kg tính TL</th><th class="n">Thực giao</th><th class="n">Hỗ trợ</th><th class="n">Tỷ lệ</th><th class="n">Tiền</th></tr></thead><tbody>${R2.map(r=>`<tr><td>${dmy(r.d).slice(0,5)}</td><td class="n">${fmt(r.x)}</td><td class="n">${fmt0(r.km)}</td><td class="n">${fmt0(r.bep)}</td><td class="n">${fmt0(r.loi)}</td><td class="n">${fmt(r.f)}</td><td class="n">${fmt(r.giao)}</td><td class="n">${fmt(r.j)}</td><td class="n">${pc2(r.k)}</td><td class="n">${fmt0(r.m)}</td></tr>`).join('')}<tr><td><b>Cộng</b></td><td class="n"><b>${fmt(sm('x'))}</b></td><td class="n"><b>${fmt0(sm('km'))}</b></td><td class="n"><b>${fmt0(sm('bep'))}</b></td><td class="n"><b>${fmt0(sm('loi'))}</b></td><td class="n"><b>${fmt(u.F)}</b></td><td class="n"><b>${fmt(sm('giao'))}</b></td><td class="n"><b>${fmt(u.J)}</b></td><td class="n"><b>${pc2(u.rate)}</b></td><td class="n"><b>${fmt0(u.raw)}</b></td></tr></tbody></table></div><div class="tiny muted" style="margin-top:6px">Kg tính TL = Xuất − KM − Tỉnh/kho/bếp − Lỗi hỏng · Hỗ trợ = Xuất − Thực giao − Lỗi hỏng · Tiền = (chuẩn × Kg tính TL − Hỗ trợ) × đơn giá. Xuất lấy từ phiếu kho "Xuất bán" ghi tên ship (trừ phiếu "Nhập hàng trả lại" của ship).</div></div>`}
function shipIds(L){const ids=new Set([...R.staff.entries()].filter(([u,x])=>x&&x.role==='ship'&&x.active!==false).map(([u])=>u));L.forEach(o=>ids.add(o.shipId));return [...ids]}
function payDayRow(uid,d,L){const x=shipPayDay(uid,d,L);const g=lab=>(x.items.find(i=>i.lab===lab)||{}).v||0;x.uid=uid;x.vKg=g('Công giao chuối + dứa quả');x.vMd=g('Công giao hàng mát + đông');x.vO=x.total-x.vKg-x.vMd;x.cnt=L.filter(o=>o.shipId===uid&&!o.outside&&isoOf(new Date(o.doneAt))===d).length;return x}
function payDayAdmin(){const d=R.ui.payDay||today();const L=payOrders(d.slice(0,7));
  const bar=`<div style="display:flex;gap:8px;align-items:center"><button class="btn sm" data-payd="-1" aria-label="Ngày trước">‹</button><input type="date" id="payDayIn" value="${d}" max="${today()}" style="flex:1"><button class="btn sm" data-payd="1" aria-label="Ngày sau" ${d>=today()?'disabled':''}>›</button></div><div class="tiny muted">${wdName(d)}, ${dmy(d)}</div>`;
  if(!L)return bar+'<div class="empty">Đang tải…</div>';
  const P=shipIds(L).map(u=>payDayRow(u,d,L)).filter(p=>p.total>0||p.cnt||p.kg).sort((a,b)=>b.total-a.total);
  if(!P.length)return bar+'<div class="empty">Chưa có ship giao hàng ngày này.</div>';const sm=k=>P.reduce((s,p)=>s+(p[k]||0),0);
  return bar+`<div class="tw"><table><thead><tr><th>Ship</th><th class="n">Đơn</th><th class="n">Kg chuối, dứa</th><th class="n">Công chuối, dứa</th><th class="n">DS mát, đông</th><th class="n">Công mát, đông</th><th class="n">Lương CB, phụ cấp</th><th class="n">Thu nhập ngày</th></tr></thead><tbody>${P.map(p=>`<tr data-paydd="${esc(p.uid)}" style="cursor:pointer"><td>${esc(staffName(p.uid))} ›${p.miss&&p.miss.length?' <span style="color:#d33">⚠️</span>':''}</td><td class="n">${p.cnt}</td><td class="n">${fmt(r3(p.kg))}</td><td class="n">${fmt0(p.vKg)}</td><td class="n">${fmt0(p.pre)}</td><td class="n">${fmt0(p.vMd)}</td><td class="n">${fmt0(p.vO)}</td><td class="n"><b>${fmt0(p.total)}</b></td></tr>`).join('')}<tr style="font-weight:700"><td>Tổng</td><td class="n">${sm('cnt')}</td><td class="n">${fmt(r3(sm('kg')))}</td><td class="n">${fmt0(sm('vKg'))}</td><td class="n">${fmt0(sm('pre'))}</td><td class="n">${fmt0(sm('vMd'))}</td><td class="n">${fmt0(sm('vO'))}</td><td class="n">${fmt0(sm('total'))}</td></tr></tbody></table></div><div class="tiny muted">Bấm tên ship để xem chi tiết. Chuyên cần, thâm niên, đội trưởng tính theo tháng (xem Theo tháng). ⚠️ = ngày chưa có phiếu xuất, chưa tính công chuối, dứa.</div>`}
function payDaySheet(uid,d,L){const x=payDayRow(uid,d,L);openSheet(staffName(uid)+' · '+dmy(d),`<div class="tw"><table><tbody>${x.items.map(i=>`<tr><td><div>${esc(i.lab)}</div><div class="tiny muted">${esc(i.note||'')}</div></td><td class="n">${fmt0(i.v)}</td></tr>`).join('')}<tr style="font-weight:700"><td>Thu nhập ngày</td><td class="n">${fmt0(x.total)}</td></tr></tbody></table></div><div class="tiny muted">${x.cnt} đơn đã giao</div>`)}
function payMonthSheet(uid,ym,L){const [f,t]=ymRange(ym);const rows=[];for(let d=f;d<=t&&d<=today();d=isoAdd(d,1)){const x=payDayRow(uid,d,L);if(x.total||x.cnt)rows.push([d,x])}
  openSheet(staffName(uid)+' · tháng '+ym.slice(5)+'/'+ym.slice(0,4),rows.length?`<div class="tw"><table><thead><tr><th>Ngày</th><th class="n">Đơn</th><th class="n">Kg</th><th class="n">Công chuối, dứa</th><th class="n">Công mát, đông</th><th class="n">LCB, phụ cấp</th><th class="n">Tổng</th></tr></thead><tbody>${rows.map(([d,x])=>`<tr><td>${dm(d)}${x.miss&&x.miss.length?' ⚠️':''}</td><td class="n">${x.cnt}</td><td class="n">${fmt(r3(x.kg))}</td><td class="n">${fmt0(x.vKg)}</td><td class="n">${fmt0(x.vMd)}</td><td class="n">${fmt0(x.vO)}</td><td class="n"><b>${fmt0(x.total)}</b></td></tr>`).join('')}</tbody></table></div><div class="tiny muted">Chưa gồm chuyên cần và phụ cấp cố định tháng.</div>`:'<div class="empty">Chưa có ngày giao.</div>')}
function payAdmin(){const pm=R.ui.payMode||'day';const sw=`<div class="sec">Thu nhập ship</div><div class="seg"><button data-paym="day" class="${pm==='day'?'on':''}">Theo ngày</button><button data-paym="month" class="${pm==='month'?'on':''}">Theo tháng</button></div>`;
  if(pm==='day')return sw+payDayAdmin();
  const ym=payYm();const L=payOrders(ym);const head=sw+`<div class="sec">Lương ship tháng ${ym.slice(5)}/${ym.slice(0,4)}</div>${payMonthBar()}<div class="tiny muted">Bấm tên ship để xem từng ngày.</div>`;
  if(!L)return head+'<div class="empty">Đang tải…</div>';const P=shipIds(L).map(u=>shipPay(u,ym,L)).sort((a,b)=>b.total-a.total);
  if(!P.length)return head+'<div class="empty">Chưa có tài khoản ship.</div>';
  return head+`<div class="tw"><table><thead><tr><th>Ship</th><th>Loại</th><th class="n">Công</th><th class="n">Lương CB</th><th class="n">Phụ cấp, hỗ trợ</th><th class="n">Chuyên cần</th><th class="n">Công chuối, dứa</th><th class="n">Công mát, đông</th><th class="n">Tổng lương</th><th class="n">Ship ngoài (trả ngay)</th></tr></thead><tbody>${P.map(p=>`<tr data-paydu="${esc(p.uid)}" style="cursor:pointer"><td>${esc(staffName(p.uid))} ›</td><td>${esc(p.T.lab)}</td><td class="n">${p.worked}/${p.n}</td><td class="n">${fmt0(p.lcb)}</td><td class="n">${fmt0(p.pcs)}</td><td class="n">${fmt0(p.cc)}</td><td class="n">${fmt0(p.hhKg)}</td><td class="n">${fmt0(p.hhPct)}</td><td class="n"><b>${fmt0(p.total)}</b></td><td class="n">${fmt0(p.outFee)}</td></tr>`).join('')}</tbody></table></div>
   <button class="btn" id="payXls">Xuất Excel bảng lương ship</button>`}
function bindPayAdmin(){$$('[data-paym]').forEach(b=>b.onclick=()=>{R.ui.payMode=b.dataset.paym;render()});
  {const i=$('#payDayIn');if(i)i.onchange=()=>{if(i.value){R.ui.payDay=i.value>today()?today():i.value;render()}}}
  $$('[data-payd]').forEach(b=>b.onclick=()=>{let x=isoAdd(R.ui.payDay||today(),+b.dataset.payd);if(x>today())x=today();R.ui.payDay=x;render()});
  $$('[data-paydd]').forEach(r=>r.onclick=()=>{const d=R.ui.payDay||today();payDaySheet(r.dataset.paydd,d,payOrders(d.slice(0,7))||[])});
  $$('[data-paydu]').forEach(r=>r.onclick=()=>{const ym=payYm();payMonthSheet(r.dataset.paydu,ym,payOrders(ym)||[])});
  bindPayMonth();const b=$('#payXls');if(!b)return;b.onclick=()=>{const ym=payYm();const L=payOrders(ym)||[];const S=ST();const P=shipIds(L).map(u=>shipPay(u,ym,L));
  const rows=[['Ship','Loại','Ngày công','Số ngày tháng','Ngày nghỉ','Lương cơ bản','Phụ cấp, hỗ trợ','Thưởng chuyên cần','Kg chuối + dứa quả','Đơn giá kg','Công chuối, dứa (đ)','Doanh số mát + đông trước thuế','Tỷ lệ %','Công mát, đông (đ)','Tổng lương tháng (đ)','Đơn ship ngoài nội thành','Đơn ship ngoài ngoại thành','Công ship ngoài – trả ngay (đ)']];
  P.forEach(p=>rows.push([staffName(p.uid),p.T.lab,p.worked,p.n,p.off,p.lcb,p.pcs,p.cc,p.kg,p.T.kg,p.hhKg,p.pre,p.T.pct,p.hhPct,p.total,p.outN,p.outF,p.outFee]));
  rows.push([],['Cách tính (02/11/2026): ship khoán kg × 1.350 + doanh số mát/đông trước thuế × 3,6% + hỗ trợ xăng 500.000 + điện thoại 300.000 (theo ngày công: mức tháng ÷ số ngày tháng × ngày công) + chuyên cần 300.000 − 100.000/ngày nghỉ + phụ cấp riêng (Hiểu: thâm niên 500.000, đội trưởng 500.000 cố định; Hiểu, Khánh: chăm sóc KH 1.000.000 theo ngày công); ship công ty 11.000.000 ÷ số ngày tháng × ngày công + kg × 600 + doanh số × 1%; Phùng Văn Tùng 20.000.000 ÷ số ngày tháng × ngày công. Kg chỉ theo phiếu xuất − nhập trả (ngày chưa có phiếu xuất: chưa tính), chuối gói quy kg theo bảng pack, dứa chín quả 0,85 kg. Không tính ship ngoài, hàng cafe (bơ, chanh leo, mãng cầu, xoài, dâu tây), không tính chênh lệch hỗ trợ chuối.']);
  xlsxFile('Luong_ship_'+ym+'.xlsx',[{name:'Luong ship',rows,cols:[22,13,9,9,9,13,13,13,12,9,13,16,8,13,15,10,10,13]}])}}

/* ================= CHẤM CÔNG + LƯƠNG SALE (v29) =================
   Mỗi ngày 1 ảnh chụp từ camera + vị trí GPS bắt buộc → 1 công (attend/{uid}_{ngày}). Quản lý có thể bỏ công (void).
   Lương cứng = saleBase × công / saleStd; phụ cấp = saleAllow × công / saleStd (vượt chuẩn trả thêm).
   Hoa hồng = saleComm% × doanh số đơn sale lên đã giao trong tháng (theo ngày giao), giá sau KM, trước thuế, trừ hàng trả. */

/* ===== v30: hướng dẫn bật lại quyền micro / vị trí khi lỡ bấm "Không cho phép" =====
   Trang web không tự bật lại được quyền đã bị chặn; app phát hiện, chỉ đúng chỗ bật theo loại máy và cho "Thử lại". */
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||!!navigator.standalone}catch(e){return false}};
function permSteps(kind,off){const n=kind==='mic'?'Micro':'Vị trí',site=location.host;const S=[];
  if(isIOS){if(off&&kind==='geo')S.push('Bật định vị: <b>Cài đặt</b> › <b>Quyền riêng tư & Bảo mật</b> › <b>Dịch vụ định vị</b> › Bật; kéo xuống <b>Trang web Safari</b> › chọn <b>Khi dùng ứng dụng</b>.');
    if(!isStandalone())S.push(`Trên Safari: bấm <b>aA</b> (hoặc biểu tượng ☰) ở thanh địa chỉ › <b>Cài đặt trang web</b> › <b>${n}</b> › chọn <b>Cho phép</b>.`);
    S.push(`Hoặc: <b>Cài đặt</b> iPhone › <b>Safari</b> (hoặc <b>Ứng dụng › Safari</b>) › mục <b>${n}</b> › chọn <b>Cho phép</b> (không chọn "Hỏi" để lần sau tự bật).`);
    if(kind==='geo'&&!off)S.push('Nếu vẫn lỗi: Cài đặt › Quyền riêng tư & Bảo mật › Dịch vụ định vị › <b>Trang web Safari</b> › <b>Khi dùng ứng dụng</b>.')}
  else{if(off&&kind==='geo')S.push('Bật <b>Vị trí / GPS</b>: vuốt thanh thông báo từ trên xuống › bấm biểu tượng <b>Vị trí</b>.');
    S.push(`Trên Chrome: bấm biểu tượng <b>ổ khóa / ⓘ / ⚙</b> bên trái địa chỉ trang › <b>Quyền</b> › <b>${n}</b> › <b>Cho phép</b>.`);
    S.push(`Hoặc: Chrome › <b>⋮</b> › <b>Cài đặt</b> › <b>Cài đặt trang web</b> › <b>${n}</b> › tìm <b>${esc(site)}</b> (mục Bị chặn) › <b>Cho phép</b>.`);
    S.push(`Nếu vẫn không được: <b>Cài đặt</b> điện thoại › <b>Ứng dụng</b> › <b>Chrome</b> › <b>Quyền</b> › <b>${n}</b> › <b>Cho phép</b>.`)}
  S.push('Quay lại app, <b>tải lại trang</b> rồi bấm <b>Thử lại</b>.');return S}
function permHTML(kind,off){const n=kind==='mic'?'micro':'vị trí';
  return `<div class="alert w">${off?'Điện thoại đang tắt định vị (GPS).':'Điện thoại đang <b>chặn '+n+'</b> cho app (lần trước đã bấm “Không cho phép”).'} App không tự bật lại được, bạn làm 1 lần theo các bước dưới, chọn <b>Cho phép</b> để các lần sau app tự dùng ${n}.</div>
   <ol style="margin:4px 0 0;padding-left:20px;line-height:1.55">${permSteps(kind,off).map(x=>`<li style="margin-bottom:6px">${x}</li>`).join('')}</ol>`}
function permSheet(kind,retry,off){openSheet(kind==='mic'?'Bật micro cho app':off?'Bật định vị (GPS)':'Bật vị trí cho app',`${permHTML(kind,off)}<button class="btn block pri" id="permRetry">Thử lại</button><button class="btn block" id="permReload">Tải lại trang</button>`,b=>{
  b.querySelector('#permRetry').onclick=()=>{closeSheet();retry&&retry()};b.querySelector('#permReload').onclick=()=>location.reload()})}
async function permState(name){try{if(!navigator.permissions)return '';return (await navigator.permissions.query({name})).state}catch(e){return ''}}
const attOf=(uid,ym)=>(R.attend||[]).filter(a=>a.uid===uid&&String(a.date||'').slice(0,7)===ym);
function geoTry(o){return new Promise((ok,no)=>{if(!navigator.geolocation)return no({code:'nogeo'});navigator.geolocation.getCurrentPosition(p=>ok(p.coords),e=>no(e),o)})}
function geoNow(){return geoTry({enableHighAccuracy:true,timeout:15000,maximumAge:60000}).catch(e=>{if(e&&e.code===1)throw e;return geoTry({enableHighAccuracy:false,timeout:20000,maximumAge:300000})})}
const inApp=()=>/Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|Messenger/i.test(navigator.userAgent||'');
function camPhoto(){return new Promise(res=>{const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.setAttribute('capture','environment');inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=async()=>{const f=inp.files[0];inp.remove();if(!f)return res(null);try{res(await compress(f))}catch(e){toast('Không đọc được ảnh này');res(null)}};inp.click()})}
function kmDist(a,b){const R6=6371,r=x=>x*Math.PI/180;const dl=r(b[0]-a[0]),dn=r(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dn/2)**2;return 2*R6*Math.asin(Math.sqrt(h))}
const coLoc=()=>{const m=String(ST().coLoc||'').match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/);return m?[+m[1],+m[2]]:null};
const hash36=s=>{let a=7,b=13;for(const c of new TextEncoder().encode(String(s))){a=(Math.imul(a,31)+c)>>>0;b=(Math.imul(b,37)+c)>>>0}return a.toString(36)+b.toString(36)};
const locKey=(cust,addr)=>'L_'+hash36(String(cust)+'|'+noAcc(addr||'').replace(/\s+/g,' '));
const geoSoft=()=>(R._geoSt&&R._geoSt.state==='denied')?Promise.reject({code:1}):geoNow();
/* v38: học vị trí khách mỗi lần ship giao xong (trung bình tối đa 10 lần, bỏ điểm lệch > 400 m khi đã chắc) */
async function learnLoc(o,c){try{if(!c||!o||!o.cust||!R.db||!(c.accuracy<=150))return;const id=locKey(o.cust,o.address);const old=(R.custLoc||[]).find(x=>x._id===id);
  const p=[c.latitude,c.longitude];let n=0,lat=p[0],lng=p[1];
  if(old){const dk=kmDist([old.lat,old.lng],p);const on=Math.min(old.n||1,9);if(dk>0.4){if(on>=3)return}else{n=on;lat=(old.lat*n+p[0])/(n+1);lng=(old.lng*n+p[1])/(n+1)}}
  await R.db.doc('custLoc/'+id).set({cust:o.cust,custName:o.custName||'',address:o.address||'',lat:+lat.toFixed(6),lng:+lng.toFixed(6),n:n+1,acc:Math.round(c.accuracy),at:Date.now(),by:R.uid})}catch(e){}}
const SLIP_STOP=new Set(['cua','hang','sieu','thi','cong','ty','tnhh','co','phan','tp','so','ngo','ngach','duong','pho','phuong','quan','huyen','toa','kdt','khu','do','chung','cu','va','ha','noi','viet','nam','sdt','dt']);
const slipToks=t=>noAcc(t).split(/[^a-z0-9]+/).filter(w=>w.length>=2&&!SLIP_STOP.has(w));
function slipNameScore(qt,target){if(!qt.length)return 0;const T=slipToks(target);if(!T.length)return 0;let s=0;for(const w of qt){if(T.includes(w))s+=1;else if(w.length>=3&&T.some(x=>x.startsWith(w)||w.startsWith(x)&&x.length>=3))s+=0.7}return s/qt.length}
function slipCands(c,txt){const p=c?[c.latitude,c.longitude]:null;const m=new Map();const qt=txt?slipToks(txt):[];
  const add=(cust,address,name,dist,why,o)=>{const k=cust+'|'+noAcc(address||'');const x=m.get(k);if(x){if(dist!=null&&(x.dist==null||dist<x.dist))x.dist=dist;if(why&&!x.why.includes(why))x.why.push(why);if(o&&!x.o)x.o=o}else m.set(k,{cust,address:address||'',name:name||'',dist,why:why?[why]:[],o:o||null})};
  const dOf=(cust,address)=>{if(!p)return null;const L=(R.custLoc||[]).find(x=>x._id===locKey(cust,address));return L?kmDist([L.lat,L.lng],p):null};
  if(p)for(const L of R.custLoc||[]){const dk=kmDist([L.lat,L.lng],p);if(dk<=0.5)add(L.cust,L.address,L.custName,dk,'')}
  for(const o of R.orders)if((o.status==='new'||o.status==='shipping')&&(o.shipId===R.uid||(!o.shipId&&inRt(o)&&inDay(o))))add(o.cust,o.address,o.custName,dOf(o.cust,o.address),'Đơn '+o.no+' chờ giao',o);
  if(qt.length){const top=[];for(const cu of R.customers.values()){if(!cu||cu.stopped)continue;for(const loc of [cu.address,...String(cu.alt||'').split(' | ')]){if(!loc)continue;const sc=slipNameScore(qt,loc+' '+(cu.name||''));if(sc>=0.5)top.push([sc,cu,loc])}}
    top.sort((a,b)=>b[0]-a[0]);for(const [sc,cu,loc] of top.slice(0,6))add(cu.code,loc,cu.name,dOf(cu.code,loc),'Phiếu ghi “'+txt+'”')}
  const L=[...m.values()];for(const x of L){x.sc=qt.length?slipNameScore(qt,x.address+' '+x.name):0;x.rank=x.sc*2+(x.dist!=null?Math.max(0,1-x.dist/0.3):0)+(x.o?0.3:0)}
  return L.sort((a,b)=>(b.rank-a.rank)||((a.dist==null?99:a.dist)-(b.dist==null?99:b.dist))||String(a.address).localeCompare(String(b.address),'vi'))}
function setDraftCust(d,cu,addr){d.cust=cu.code;d.custName=cu.name;d.address=addr||cu.address||'';d.phone=cu.phone||'';d.lines.forEach(l=>{const dp=defaultPrice(cu.code,l.code);l.listPrice=dp.p;l.price=dp.p;l.src=dp.src;l.g=1})}
/* v38: chụp phiếu giao hàng → nhận khách theo vị trí */
const SLIP_MAP=['TP001','TP003','TP005','TP0065','TP0051','TP898','TP019','TP0035','TP014','TP069','TP087','TP088'];/* 12 dòng in sẵn trên phiếu → mã hàng */
const slipProd=i=>{const m=((R.settings||{}).slipMap||'').split(/[,;\s]+/).filter(Boolean);return findProd(m[i]||SLIP_MAP[i])};
const loadJS=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('load '+src));document.head.appendChild(s)});
let _ocrP=null;const ocrLib=()=>_ocrP||(_ocrP=(window.VibaOCR?Promise.resolve():loadJS('ocr.js?v=39')).catch(e=>{_ocrP=null;throw e}));
/* v39: đọc cột "Số lượng" trên ảnh phiếu (chạy trên điện thoại, không gửi ảnh đi đâu) */
async function slipRead(d,ph){const S=d.slipRead={st:'run',rows:[]};render();
  try{await ocrLib();const img=new Image();await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=ph});
    const W=1000,H=Math.round(img.naturalHeight*W/img.naturalWidth),cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d');cx.drawImage(img,0,0,W,H);
    const px=cx.getImageData(0,0,W,H).data,g=new Float32Array(W*H);for(let i=0;i<W*H;i++)g[i]=0.299*px[4*i]+0.587*px[4*i+1]+0.114*px[4*i+2];
    await new Promise(r=>setTimeout(r,30));const r=VibaOCR.readSlip(g,W,H,null,{cols:[4]});if(d.slipRead!==S)return;
    if(!r.ok){S.st='fail';S.msg=r.msg;render();return}
    const crop=b=>{const x0=Math.max(0,b.cx0-2),x1=Math.min(W,b.cx1+2),y0=Math.max(0,Math.min(b.y0,b.cy0)-2),y1=Math.min(H,Math.max(b.y1,b.cy1)+2),cw=x1-x0,ch=y1-y0;
      const c=document.createElement('canvas');c.width=cw;c.height=ch;const id=c.getContext('2d').createImageData(cw,ch);for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const v=r.gray[(y+y0)*W+x+x0],k=4*(y*cw+x);id.data[k]=id.data[k+1]=id.data[k+2]=v;id.data[k+3]=255}
      c.getContext('2d').putImageData(id,0,0);return c.toDataURL('image/jpeg',.7)};
    S.rows=r.rows.filter(x=>x.qty>0).map(x=>{const p=slipProd(x.row);return {row:x.row,form:x.name,code:p?p.code:'',name:p?p.name:x.name,unit:p?p.unit:'',read:x.text,qty:x.qty,conf:Math.min(x.conf,0.5),img:crop(x.box),on:false}});
    S.st='done';render()}catch(e){if(d.slipRead===S){S.st='fail';S.msg='Không đọc được ảnh ('+(e.message||e)+')';render()}}}
const SLIP_FORM=['chuoi tieu','chuoi tay','chuoi ngu','dua qua tuoi','dua hop','mia','nem bui','san','sau','khoai so','khoai mon','doc mung'];
function slipProdByName(name){const n=noAcc(name||'');if(!n)return null;for(let i=0;i<SLIP_FORM.length;i++)if(n.startsWith(SLIP_FORM[i]))return slipProd(i);
  const qt=slipToks(name);let best=null;for(const p of R.products.values()){if(!/^(HH|TP)/i.test(p.code)||PROD_HIDE.test(' '+noAcc(p.name)+' '))continue;const sc=slipNameScore(qt,p.name);if(sc>=0.6&&(!best||sc>best[0]))best=[sc,p]}return best&&best[1]}
async function slipAI(d,ph){if(!window.vibaAI)return null;const S=d.slipRead={st:'run',rows:[],ai:1};
  try{const prods=sortedProducts().filter(p=>/^(HH|TP)/i.test(p.code)&&!PROD_HIDE.test(' '+noAcc(p.name)+' ')).slice(0,90).map(p=>p.code+'|'+p.name).join('\n');
    const cs=[...new Set(R.orders.filter(o=>(o.status==='new'||o.status==='shipping')&&(o.shipId===R.uid||!o.shipId)).map(o=>o.address||o.custName))].slice(0,30).join('; ');
    const r=await Promise.race([window.vibaAI.slipRead({image:ph,products:prods,customers:cs}),new Promise(res=>setTimeout(()=>res({skip:'timeout'}),35000))]);
    if(d.slipRead!==S)return null;
    if(!r||!r.ok||!r.data){const why={nokey:'chưa cài mã AI',budget:'đã dùng hết hạn mức chi phí tháng',daily:'đã dùng hết hạn mức hôm nay',quota:'Google báo hết lượt',timeout:'mạng chậm',error:'AI báo lỗi'}[r&&r.skip]||'AI không đọc được';slipRead(d,ph);if(d.slipRead)d.slipRead.aiSkip=why;return null}
    const a=r.data;S.rows=(a.lines||[]).filter(x=>toNum(x.qty)>0).map(x=>{let p=x.code&&findProd(String(x.code).trim());if(!p)p=slipProdByName(x.name);return {row:-1,form:x.name,code:p?p.code:'',name:p?p.name:x.name,unit:p?p.unit:(x.unit||''),read:String(x.qty),qty:toNum(x.qty),price:Math.round(toNum(x.price)),conf:p?0.9:0.4,img:null,on:!!p}});
    S.pay={paid:a.paid||'unknown',amount:Math.round(toNum(a.paidAmount)),total:Math.round(toNum(a.total))};S.cust=a.customer||'';S.unsure=a.unsure||'';S.slipNo=a.slipNo||'';S.cost=r.vnd||0;S.st='done';render();return a}
  catch(e){if(d.slipRead===S){slipRead(d,ph);if(d.slipRead)d.slipRead.aiSkip='lỗi kết nối'}return null}}
function slipAdd(d){const S=d.slipRead;if(!S)return;let n=0;const train=[];
  for(const x of S.rows){const q=r3(toNum(x.qty));train.push({row:x.row,read:x.read,qty:q,conf:x.conf,img:x.img,on:!!x.on});if(!x.on||!(q>0)||!x.code)continue;const p=findProd(x.code);if(!p)continue;
    const ex=d.lines.find(l=>l.code===p.code);if(ex)ex.qty=q;else{const dp=defaultPrice(d.cust,p.code);d.lines.push({code:p.code,name:p.name,unit:p.unit,qty:q,promo:0,swap:0,ret:0,price:dp.p,listPrice:dp.p,src:dp.src,g:1})}n++}
  /* lưu mẫu đã duyệt để cải thiện việc đọc số sau này */
  if(R.db&&train.length)R.db.doc('slipTrain/'+uidShort()).set({at:Date.now(),by:R.uid,items:train}).catch(()=>{});
  if(S.pay&&S.pay.paid==='paid'){d.paid=true;d.paidAmount=S.pay.amount||'';if(!d.payMethod)d.payMethod='cash'}else if(S.pay&&S.pay.paid==='unpaid')d.paid=false;
  S.st='added';toast(n?'Đã thêm '+n+' sản phẩm từ phiếu':'Không có dòng nào được chọn');render()}
async function slipFlow(d){const gp=geoSoft();gp.catch(()=>{});const ph=await camPhoto();if(!ph)return;d.slipPhotos=[{data:ph}];d.slipDate=today();d.date=d.slipDate;const aiP=slipAI(d,ph);render();
  openSheet('Khách của phiếu này',`<div class="stack"><img src="${ph}" style="width:100%;max-height:190px;object-fit:contain;border-radius:12px;background:#fff;border:1px solid var(--line,#e3e8ef)"><div id="slR"><div class="alert">📍 Đang lấy vị trí và đọc phiếu…</div></div></div>`,b=>{
    const box=b.querySelector('#slR');
    const show=(c,err,ai)=>{d._slipGeo=c||null;const txt=ai&&ai.customer||'';const L=slipCands(c,txt);const L0=L[0],L1=L[1];const byLoc=L0&&L0.dist!=null&&L0.dist<=0.15,byName=L0&&L0.sc>=0.75&&(!L1||L1.sc<=L0.sc-0.2);const best=byLoc||byName?L0:null;
      const nm=x=>{const cu=findCust(x.cust);return esc(x.address||(cu&&cu.name)||x.name||x.cust)};
      const ds=x=>x.dist==null?'':(x.dist<1?Math.round(x.dist*1000)+' m':x.dist.toFixed(1)+' km');
      const row=(x,i)=>`<div class="row tap" data-sl="${i}"><div class="grow"><div class="t">${nm(x)}</div><div class="s">${esc(x.cust)}${x.why.length?' · '+esc(x.why.join(' · ')):''}</div></div>${ds(x)?`<b style="white-space:nowrap">${ds(x)}</b>`:''}<span class="chev">›</span></div>`;
      const head=(txt?`<div class="tiny" style="margin-bottom:6px">🤖 Phiếu ghi: <b>${esc(txt)}</b></div>`:'')+(best?`<div class="alert g">✓ Nhận khách ${byLoc&&byName?'theo tên trên phiếu và vị trí':byLoc?'theo vị trí (cách '+ds(best)+')':'theo tên trên phiếu'}. Bấm khách để xác nhận.</div>`:!c?`<div class="alert w">Chưa lấy được vị trí${err&&err.code===1?' (điện thoại đang chặn vị trí)':''}. Chọn khách trong danh sách dưới.</div>`:L.some(x=>x.dist!=null)?'<div class="alert w">Có khách ở gần nhưng chưa chắc chắn. Chọn đúng khách.</div>':'<div class="alert w">Vị trí này chưa có khách nào được ghi nhận (app sẽ tự học sau các lần giao). Chọn khách dưới hoặc tìm khách.</div>');
      box.innerHTML=head+(L.length?`<div class="group">${L.slice(0,8).map(row).join('')}</div>`:'')+'<button class="btn block" id="slFind">🔍 Tìm khách khác</button>';
      box.querySelectorAll('[data-sl]').forEach(el=>el.onclick=()=>{const x=L[+el.dataset.sl];const cu=findCust(x.cust)||{code:x.cust,name:x.name,address:x.address};
        const pick=()=>{setDraftCust(d,cu,x.address);closeSheet();render()};
        if(x.o){box.innerHTML=`<div class="alert w">Khách này đang có đơn <b>${esc(x.o.no)}</b> chờ giao (${esc((x.o.lines||[]).map(l=>l.name+' ×'+fmt(l.qty)).join(', '))}). Nếu phiếu này là đơn đó, giao đơn đó để không tạo trùng.</div><button class="btn block pri" id="slDv">Giao đơn ${esc(x.o.no)}</button><button class="btn block" id="slNew">Không, tạo đơn phát sinh mới</button>`;
          box.querySelector('#slDv').onclick=()=>{closeSheet();d.slipPhotos=[];d.slipRead=null;d.slipDate=null;render();deliverSheet(x.o)};box.querySelector('#slNew').onclick=pick}else pick()});
      box.querySelector('#slFind').onclick=()=>{closeSheet();pickCustomer((cu,addr)=>{if(!cu)return;setDraftCust(d,cu,addr);render()})}};
    Promise.all([gp.then(c=>[c,null],e=>[null,e]),aiP]).then(([[c,e],ai])=>show(c,e,ai))})}
async function doAttend(){const place=R.ui.attPlace||'cty';
  if(!navigator.geolocation){permSheet('geo',doAttend,true);return}
  if(R._geoSt&&R._geoSt.state==='denied'){permSheet('geo',doAttend);return}/* đã chặn vị trí: hướng dẫn bật trước khi chụp */
  const gp=geoNow();gp.catch(()=>{});/* lấy vị trí song song, không chặn camera */
  const d=await camPhoto();if(!d)return;R._attPend={d,place,gp};render();return attFinish()}
async function attFinish(){const P=R._attPend;if(!P)return;let c;toast('Đang lấy vị trí…');
  try{c=await (P.gp||geoNow())}catch(e){P.gp=null;render();if(e&&e.code===1)permSheet('geo',attFinish);else if(e&&e.code===3)permSheet('geo',attFinish,true);else permSheet('geo',attFinish,true);return}
  P.gp=null;const d=P.d,place=P.place;const day=today(),id=R.uid+'_'+day,pid='att-'+id+'-'+uidShort();
  try{toast('Đang gửi chấm công…');await R.db.doc('photos/'+pid).set({data:d,kind:'attend',by:R.uid,at:Date.now()});R.photoCache.set(pid,d);
    await R.db.doc('attend/'+id).set({uid:R.uid,date:day,at:Date.now(),place,lat:+c.latitude.toFixed(6),lng:+c.longitude.toFixed(6),acc:Math.round(c.accuracy||0),photo:pid,void:false});R._attPend=null;toast('✓ Đã chấm công');render()}
  catch(e){toast('Chưa gửi được chấm công ('+(e.code||'lỗi mạng')+'), thử lại.')}}
function attendBlock(uid){const day=today();const a=(R.attend||[]).find(x=>x.uid===uid&&x.date===day);const pl=R.ui.attPlace||'cty';
  return `<div class="sec" style="margin-top:0">Chấm công hôm nay</div>${inApp()?'<div class="alert w">Bạn đang mở app trong Zalo/Facebook nên camera và vị trí có thể không chạy. Bấm <b>⋯</b> (góc trên) › <b>Mở bằng trình duyệt</b> (Safari/Chrome) rồi chấm công.</div>':''}${R._attPend&&uid===R.uid?`<div class="alert b">Đã chụp ảnh, đang chờ vị trí… <button class="btn sm" id="attLoc" style="margin-left:6px">Lấy lại vị trí</button></div>`:''}<div class="card stack" style="gap:10px"><div style="font-weight:700">${wdName(day)}, ${dmy(day)}</div>
   ${a&&!a.void?`<div style="display:flex;gap:12px;align-items:center"><div class="ph" data-attph="${esc(a.photo)}" data-pid="${esc(a.photo)}" style="width:76px;height:76px;border-radius:12px;flex:none;background-size:cover;background-position:center" role="button" aria-label="Xem ảnh"></div><div><div style="font-weight:700;color:#1e9a5c">✓ Đã chấm công</div><div class="tiny muted" style="margin-top:4px">${new Date(a.at).toTimeString().slice(0,5)} · ${a.place==='tuyen'?'Trên tuyến':'Tại công ty'}<br>📍 ${a.lat}, ${a.lng} (±${a.acc} m) · <a href="https://www.google.com/maps/search/?api=1&query=${a.lat},${a.lng}" target="_blank" rel="noopener" style="color:var(--accent)">Bản đồ</a></div></div></div>
    <button class="btn sm" id="attRe" style="align-self:flex-start">Chụp lại</button>`:
   `${a&&a.void?'<div class="alert w">Ảnh chấm công hôm nay đã bị quản lý bỏ công'+(a.voidNote?': '+esc(a.voidNote):'')+'. Chụp lại nếu cần.</div>':''}<div class="seg"><button data-attpl="cty" class="${pl==='cty'?'on':''}">🏢 Tại công ty</button><button data-attpl="tuyen" class="${pl==='tuyen'?'on':''}">🛣️ Trên tuyến</button></div>
    <button class="btn block pri" id="attGo" style="font-size:17px">📷 Chụp ảnh chấm công</button>
    <div class="tiny muted">Bắt buộc bật vị trí (GPS). App mở camera để chụp ảnh mới, tự ghi giờ chụp và vị trí.</div>`}</div>`}
function bindAttend(){$$('[data-attpl]').forEach(b=>b.onclick=()=>{R.ui.attPlace=b.dataset.attpl;render()});const g=$('#attGo');if(g)g.onclick=doAttend;const r=$('#attRe');if(r)r.onclick=doAttend;const lc=$('#attLoc');if(lc)lc.onclick=attFinish;if(!R._geoSt&&navigator.permissions&&navigator.permissions.query)navigator.permissions.query({name:'geolocation'}).then(st=>{R._geoSt=st}).catch(()=>{});
  $$('[data-attph]').forEach(el=>el.onclick=async()=>{const d=await loadPhoto(el.dataset.attph);if(d)showImg(d)});hydratePhotos(document)}
function saleOrdersDone(ym){const [f,t]=ymRange(ym);const pf=isoOf(new Date(+f.slice(0,4),+f.slice(5,7)-1,-30));const all=ordersIn(pf<windowStart()&&f>=windowStart()?windowStart():pf,t);if(!all)return null;
  return all.filter(o=>o.status==='done'&&(d=>d>=f&&d<=t)(o.doneAt?isoOf(new Date(o.doneAt)):o.date))}
function salePay(uid,ym,L){const S=ST();const A=attOf(uid,ym);const cong=A.filter(a=>!a.void).length;const std=toNum(S.saleStd)||26;
  let rev=0;for(const o of L){if(saleOf(o)!==uid)continue;const ck=custKind(o);for(const l of o.lines||[]){if(isFee(l))continue;const a=lineAmt(l);if(!a)continue;const v=l.g?vatOf(l.name,ck.co):0;rev+=typeof v==='number'?a/(1+v):a}}
  const base=Math.round(toNum(S.saleBase)*cong/std),allow=Math.round(toNum(S.saleAllow)*cong/std),comm=Math.round(rev*toNum(S.saleComm)/100);
  return{uid,ym,cong,std,A,rev:Math.round(rev),base,allow,comm,total:base+allow+comm}}
function salePayBlock(uid){const ym=payYm();const L=saleOrdersDone(ym);const head=`<div class="sec">Lương tháng ${ym.slice(5)}/${ym.slice(0,4)}</div>${payMonthBar()}`;
  if(!L)return head+'<div class="empty">Đang tải…</div>';const s=salePay(uid,ym,L),S=ST();const [f,,n]=ymRange(ym);const pc=x=>String(x).replace('.',',');
  const row=(a,b,x)=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)"><div><div style="font-weight:600">${a}</div>${x?`<div class="tiny muted" style="margin-top:2px">${x}</div>`:''}</div><div style="font-weight:700;white-space:nowrap">${b}</div></div>`;
  const by=new Map(s.A.map(a=>[a.date,a]));const w0=(new Date(+f.slice(0,4),+f.slice(5,7)-1,1).getDay()+6)%7;let cal='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:12px;margin-top:8px">'+['T2','T3','T4','T5','T6','T7','CN'].map(d=>`<div class="muted">${d}</div>`).join('')+'<div></div>'.repeat(w0);
  for(let d=1;d<=n;d++){const a=by.get(f.slice(0,8)+pad(d));cal+=`<div style="padding:6px 0;border-radius:8px;${a?(a.void?'background:rgba(230,150,30,.18);color:#b36b00;font-weight:700;text-decoration:line-through':'background:rgba(30,150,90,.15);color:#1e9a5c'):'opacity:.45'}">${d}</div>`}cal+='</div>';
  const voids=s.A.filter(a=>a.void);
  return head+`<div class="card"><div class="totalbar"><span class="muted">Tổng thu nhập tháng</span><span class="money">${vnd(s.total)}</span></div></div>
   <div class="card"><div style="font-weight:700">📷 Ngày công: ${s.cong} công (chuẩn ${s.std})</div><div class="tiny muted">Xanh = có ảnh chấm công · Cam gạch = quản lý bỏ công · Mờ = không chấm</div>${cal}</div>
   <div class="card">${row('Lương cứng',vnd(s.base),`${fmt(toNum(S.saleBase))} × ${s.cong} / ${s.std} công`)}${row('Phụ cấp',vnd(s.allow),`${fmt(toNum(S.saleAllow))} × ${s.cong} / ${s.std} công`)}
    ${row('Hoa hồng',vnd(s.comm),`${pc(S.saleComm)}% × doanh số ${vnd(s.rev)}<br>(đơn đã giao trong tháng, giá sau khuyến mại, trước thuế, trừ hàng khách trả)`)}
    <div style="display:flex;justify-content:space-between;padding:12px 0 2px;border-top:2px solid var(--line)"><b>Tổng</b><b>${vnd(s.total)}</b></div></div>
   ${voids.length?`<div class="tiny muted">${voids.map(a=>`Ngày ${dmy(a.date).slice(0,5)}: quản lý bỏ công${a.voidNote?' – “'+esc(a.voidNote)+'”':''}.`).join('<br>')}</div>`:''}`}
function saleIds(){const ids=new Set([...R.staff.entries()].filter(([u,x])=>x&&x.role==='sale'&&x.active!==false).map(([u])=>u));(R.attend||[]).forEach(a=>ids.add(a.uid));return [...ids]}
function attAdmin(){const ym=payYm();const sales=saleIds();if(!sales.length)return '';const u=R.ui.attSale&&sales.includes(R.ui.attSale)?R.ui.attSale:sales[0];
  const A=attOf(u,ym).sort((a,b)=>a.date<b.date?-1:1);const co=coLoc();const sel=A.find(a=>a.id===R.ui.attSel);
  return `<div class="sec">Chấm công sale</div><div style="display:flex;gap:8px"><select id="attSaleSel" style="flex:1">${sales.map(x=>`<option value="${esc(x)}" ${x===u?'selected':''}>${esc(staffName(x))}</option>`).join('')}</select></div>
   <div class="tiny muted">${A.filter(a=>!a.void).length} công tháng ${ym.slice(5)}/${ym.slice(0,4)} · bấm ảnh để xem chi tiết, bỏ công</div>
   ${A.length?`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">${A.map(a=>`<div style="text-align:center" data-attsel="${esc(a.id)}" role="button"><div class="ph" data-pid="${esc(a.photo)}" style="width:100%;aspect-ratio:1;border-radius:10px;background-size:cover;background-position:center;${a.void?'opacity:.35':''}"></div><div class="tiny" style="font-weight:600;margin-top:3px;${a.void?'text-decoration:line-through':''}">${dmy(a.date).slice(0,5)}</div><div class="tiny muted">${new Date(a.at).toTimeString().slice(0,5)} · ${a.place==='tuyen'?'Tuyến':'CT'}</div></div>`).join('')}</div>`:'<div class="empty">Chưa có ảnh chấm công trong tháng.</div>'}
   ${sel?`<div class="card"><div style="display:flex;gap:12px"><div class="ph" data-pid="${esc(sel.photo)}" data-attph="${esc(sel.photo)}" role="button" style="width:110px;height:110px;flex:none;border-radius:12px;background-size:cover;background-position:center"></div><div class="stack" style="gap:6px"><div style="font-weight:700">${dmy(sel.date)} · ${new Date(sel.at).toTimeString().slice(0,5)}</div><div class="tiny muted">Khai: ${sel.place==='tuyen'?'Trên tuyến':'Tại công ty'}<br>📍 ${sel.lat}, ${sel.lng} (±${sel.acc} m)${co?' · cách công ty '+fmt(Math.round(kmDist(co,[sel.lat,sel.lng])*10)/10)+' km':''} · <a href="https://www.google.com/maps/search/?api=1&query=${sel.lat},${sel.lng}" target="_blank" rel="noopener" style="color:var(--accent)">Bản đồ</a>${sel.void?'<br><b style="color:#b36b00">Đã bỏ công'+(sel.voidNote?': '+esc(sel.voidNote):'')+'</b>':''}</div>
    ${sel.void?'<button class="btn sm" id="attUnvoid">Tính lại công ngày này</button>':'<input id="attNote" placeholder="Lý do bỏ công (nếu có)"><button class="btn sm danger" id="attVoid">Bỏ công ngày này</button>'}</div></div></div>`:''}`}
function salePayAdmin(){const ym=payYm();const L=saleOrdersDone(ym);const head=`<div class="sec">Lương sale tháng ${ym.slice(5)}/${ym.slice(0,4)}</div>`;if(!L)return head+'<div class="empty">Đang tải…</div>';
  const P=saleIds().map(u=>salePay(u,ym,L)).sort((a,b)=>b.total-a.total);if(!P.length)return head+'<div class="empty">Chưa có tài khoản sale.</div>';
  return head+`<div class="tw"><table><thead><tr><th>Sale</th><th class="n">Công</th><th class="n">Lương cứng</th><th class="n">Phụ cấp</th><th class="n">Doanh số</th><th class="n">Hoa hồng</th><th class="n">Tổng</th></tr></thead><tbody>${P.map(p=>`<tr><td>${esc(staffName(p.uid))}</td><td class="n">${p.cong}</td><td class="n">${fmt0(p.base)}</td><td class="n">${fmt0(p.allow)}</td><td class="n">${fmt0(p.rev)}</td><td class="n">${fmt0(p.comm)}</td><td class="n"><b>${fmt0(p.total)}</b></td></tr>`).join('')}</tbody></table></div>
   <button class="btn" id="salePayXls">Xuất Excel bảng lương sale</button>`}
function bindSaleAdmin(){const s=$('#attSaleSel');if(s)s.onchange=()=>{R.ui.attSale=s.value;R.ui.attSel=null;render()};
  $$('[data-attsel]').forEach(el=>el.onclick=()=>{R.ui.attSel=R.ui.attSel===el.dataset.attsel?null:el.dataset.attsel;render()});
  $$('[data-attph]').forEach(el=>el.onclick=async e=>{e.stopPropagation();const d=await loadPhoto(el.dataset.attph);if(d)showImg(d)});
  const v=$('#attVoid');if(v)v.onclick=async()=>{const n=($('#attNote')||{}).value||'';try{await R.db.doc('attend/'+R.ui.attSel).update({void:true,voidBy:R.uid,voidAt:Date.now(),voidNote:n.trim()});toast('Đã bỏ công')}catch(e){toast('Không lưu được')}};
  const uv=$('#attUnvoid');if(uv)uv.onclick=async()=>{try{await R.db.doc('attend/'+R.ui.attSel).update({void:false,voidNote:''});toast('Đã tính lại công')}catch(e){toast('Không lưu được')}};
  const x=$('#salePayXls');if(x)x.onclick=()=>{const ym=payYm();const L=saleOrdersDone(ym)||[];const S=ST();const P=saleIds().map(u=>salePay(u,ym,L));
    const rows=[['Sale','Công','Công chuẩn','Lương cứng','Phụ cấp','Doanh số (sau KM, trước thuế)','Hoa hồng','Tổng']];P.forEach(p=>rows.push([staffName(p.uid),p.cong,p.std,p.base,p.allow,p.rev,p.comm,p.total]));
    rows.push([],['Thông số: lương cứng '+S.saleBase+'đ, phụ cấp '+S.saleAllow+'đ / '+S.saleStd+' công; hoa hồng '+S.saleComm+'% doanh số đơn đã giao (sau KM, trước thuế, trừ hàng trả)']);
    const det=[['Sale','Ngày','Giờ','Nơi','Vĩ độ','Kinh độ','Sai số (m)','Bỏ công','Lý do']];saleIds().forEach(u=>attOf(u,ym).sort((a,b)=>a.date<b.date?-1:1).forEach(a=>det.push([staffName(u),a.date,new Date(a.at).toTimeString().slice(0,5),a.place==='tuyen'?'Trên tuyến':'Tại công ty',a.lat,a.lng,a.acc,a.void?'Có':'',a.voidNote||''])));
    xlsxFile('Luong_sale_'+ym+'.xlsx',[{name:'Luong sale',rows,cols:[24,8,10,14,14,18,14,14]},{name:'Cham cong',rows:det,cols:[24,12,8,12,11,11,10,8,30]}])}}
function shipStats(L){const s=stats(L);const S=ST();s.income=s.normal*toNum(S.shipFee)+s.outside*toNum(S.shipFeeOut);s.incomeOut=s.outside*toNum(S.shipFeeOut);s.incomeMonth=s.normal*toNum(S.shipFee);return s}

/* ================= v32: BÁO CÁO DẠNG THẺ (bấm để xem chi tiết) ================= */
const accOpen=k=>!!(R.ui.acc&&R.ui.acc[k]);
function accCard(k,lab,val,sub,color,body){const o=accOpen(k);return `<div class="card" style="padding:0;overflow:hidden"><div data-acc="${k}" role="button" aria-expanded="${o}" style="display:flex;align-items:center;gap:10px;padding:14px 16px;cursor:pointer"><div style="flex:1;min-width:0"><div class="muted" style="font-size:13px;font-weight:600">${lab}</div><div style="font-size:24px;font-weight:800;color:${color||'var(--fg)'};overflow-wrap:anywhere">${val}</div>${sub?`<div class="tiny muted">${sub}</div>`:''}</div><div style="font-size:22px;color:var(--muted);transition:transform .15s;transform:rotate(${o?90:0}deg)">›</div></div>${o?`<div class="stack" style="border-top:1px solid var(--line);padding:12px 16px;gap:10px">${typeof body==='function'?body():body}</div>`:''}</div>`}
function bindAcc(){$$('[data-acc]').forEach(b=>b.onclick=()=>{R.ui.acc=R.ui.acc||{};R.ui.acc[b.dataset.acc]=!R.ui.acc[b.dataset.acc];render()})}
const C_G='#1e9a5c',C_B='var(--accent)',C_O='#c27a00',C_R='#d64545';
function owedOf(o){if(o.status==='cancel')return 0;const t=orderTotal(o);const pa=o.paid?Math.min(t,toNum(o.paidAmount)||t):0;return Math.max(0,t-pa)}
function debtBlock(list){const by=new Map();list.forEach(o=>{const d=owedOf(o);if(!d)return;const k=o.cust||o.custName;if(!by.has(k))by.set(k,{name:o.custName||k,addr:o.address||'',L:[]});by.get(k).L.push(o)});
  const G=[...by.values()].map(g=>{g.L.sort((a,b)=>(a.date+a.no).localeCompare(b.date+b.no));g.sum=g.L.reduce((s,o)=>s+owedOf(o),0);g.first=g.L[0].date;return g}).sort((a,b)=>a.first.localeCompare(b.first)||b.sum-a.sum);
  if(!G.length)return '<div class="empty">Không có đơn nợ.</div>';
  return G.map(g=>`<div><div style="display:flex;justify-content:space-between;gap:8px;font-weight:700"><span>${esc(g.name)}</span><span style="color:${C_R};white-space:nowrap">${vnd(g.sum)}</span></div><div class="tiny muted">${g.L.length} đơn nợ${g.addr&&g.addr!==g.name?' · '+esc(g.addr):''}</div>
   <div class="tw"><table><thead><tr><th>Ngày</th><th>Số đơn</th><th class="n">Còn nợ</th></tr></thead><tbody>${g.L.map(o=>`<tr data-oid="${esc(o.id)}" style="cursor:pointer"><td>${dmy(o.date).slice(0,5)}</td><td style="color:var(--accent)">${esc(o.no)}</td><td class="n">${fmt(owedOf(o))}</td></tr>`).join('')}</tbody></table></div></div>`).join('')+'<div class="tiny muted">Khách xếp theo đơn nợ cũ nhất trước; trong mỗi khách, đơn từ cũ đến mới. Bấm dòng để mở đơn. Tính trên đơn trong 3 tháng gần nhất, không gồm đơn đã hủy.</div>'}
function prodAgg(list,doneOnly){const m=new Map();list.filter(o=>o.status!=='cancel'&&(!doneOnly||o.status==='done')).forEach(o=>(o.lines||[]).forEach(l=>{const r=m.get(l.code)||{name:l.name,unit:l.unit,qty:0,promo:0,ret:0,swap:0,amt:0};r.qty+=toNum(l.qty);r.promo+=giftQ(l);r.ret+=toNum(l.ret);r.swap+=toNum(l.swap);r.bad=(r.bad||0)+toNum(l.bad);r.amt+=lineAmt(l);m.set(l.code,r)}));return m}
function retTable(m){const rows=[...m.values()].filter(r=>r.ret||r.swap).sort((a,b)=>(b.ret+b.swap)/(b.qty||1)-(a.ret+a.swap)/(a.qty||1));
  return rows.length?`<div class="tw"><table><thead><tr><th>Sản phẩm</th><th class="n">SL</th><th class="n">Hỗ trợ</th><th class="n">Trả</th><th class="n">Tỷ lệ</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}<div class="tiny muted">${esc(r.unit||'')}</div></td><td class="n">${fmt(r3(r.qty))}</td><td class="n">${fmt0(r3(r.swap))}</td><td class="n">${fmt0(r3(r.ret))}</td><td class="n">${pct(r.ret+r.swap,r.qty)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Không có hàng đổi trả trong kỳ.</div>'}
function goTable(m){const rows=[...m.values()].sort((a,b)=>(b.qty+b.promo+b.swap)-(a.qty+a.promo+a.swap));
  return rows.length?`<div class="tw"><table><thead><tr><th>Sản phẩm</th><th class="n">Bán</th><th class="n">Tặng</th><th class="n">Hỗ trợ</th><th class="n">Đổi lỗi</th><th class="n">Trả</th><th class="n">Tổng xuất</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}<div class="tiny muted">${esc(r.unit||'')}</div></td><td class="n">${fmt(r3(r.qty))}</td><td class="n">${fmt0(r3(r.promo))}</td><td class="n">${fmt0(r3(r.swap))}</td><td class="n">${fmt0(r3(r.bad||0))}</td><td class="n">${fmt0(r3(r.ret))}</td><td class="n"><b>${fmt(r3(r.qty+r.promo+r.swap+(r.bad||0)))}</b></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Chưa có hàng giao trong kỳ.</div>'}
function bindOids(list){$$('[data-oid]').forEach(c=>c.onclick=e=>{e.stopPropagation();const o=list.find(x=>x.id===c.dataset.oid)||R.orders.find(x=>x.id===c.dataset.oid);if(o)orderDetail(o)})}
function attCal(uid){const ym=today().slice(0,7);const [f,,n]=ymRange(ym);const A=attOf(uid,ym);const by=new Map(A.map(a=>[a.date,a]));const w0=(new Date(+f.slice(0,4),+f.slice(5,7)-1,1).getDay()+6)%7;
  let cal='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:12px;margin-top:8px">'+['T2','T3','T4','T5','T6','T7','CN'].map(d=>`<div class="muted">${d}</div>`).join('')+'<div></div>'.repeat(w0);
  for(let d=1;d<=n;d++){const a=by.get(f.slice(0,8)+pad(d));cal+=`<div style="padding:6px 0;border-radius:8px;${a?(a.void?'background:rgba(230,150,30,.18);color:#b36b00;font-weight:700;text-decoration:line-through':'background:rgba(30,150,90,.15);color:#1e9a5c'):'opacity:.45'}">${d}</div>`}
  return `<div class="card"><div style="font-weight:700">📅 Tháng ${ym.slice(5)}/${ym.slice(0,4)}: ${A.filter(a=>!a.void).length} công</div><div class="tiny muted">Xanh = có ảnh chấm công · Cam gạch = quản lý bỏ công</div>${cal}</div>`}
function viewAttend(v){v.innerHTML=`<h1 class="big">Chấm công</h1><div class="stack">${attendBlock(R.uid)}${attCal(R.uid)}</div>`;bindAttend()}
function viewShipReport(v,uid){const [f,t]=periodRange();const all=doneIn(f,t);
  if(!all){v.innerHTML='<h1 class="big">Báo cáo</h1>'+periodBar()+'<div class="empty">Đang tải…</div>';bindPeriod();return}
  const L=all.filter(o=>o.shipId===uid&&o.status==='done');const s=shipStats(L);
  const ym=payYm(),PL=payOrders(ym),pay=PL?shipPay(uid,ym,PL):null;const m=prodAgg(L,true);
  const cash=L.filter(o=>o.paid&&o.paidBy==='ship'&&o.payMethod==='cash').sort((a,b)=>(a.doneAt||0)-(b.doneAt||0));const cashSum=cash.reduce((x,o)=>x+Math.min(orderTotal(o),toNum(o.paidAmount)||orderTotal(o)),0);
  const gq=[...m.values()].reduce((a,r)=>({q:a.q+r.qty,g:a.g+r.promo,w:a.w+r.swap}),{q:0,g:0,w:0});
  v.innerHTML=`<h1 class="big">Báo cáo</h1><div class="stack">${periodBar()}
   ${accCard('si','Tổng thu nhập tháng '+ym.slice(5)+'/'+ym.slice(0,4),pay?vnd(pay.total):'…',pay&&pay.upto<pay.n?'tạm tính · bấm để xem chi tiết':'bấm để xem chi tiết',C_G,()=>payBlock(uid))}
   ${accCard('sq','Tổng số lượng giao',fmt(r3(gq.q+gq.g+gq.w)),`bán ${fmt(r3(gq.q))} · tặng ${fmt(r3(gq.g))} · đổi ${fmt(r3(gq.w))}`,C_B,()=>goTable(m)+dayBlock(uid))}
   ${accCard('so','Tổng đơn giao',fmt(s.done),s.outside?s.outside+' đơn ship ngoài':'',null,()=>`<div class="list">${L.slice().sort((a,b)=>(b.doneAt||0)-(a.doneAt||0)).map(o=>orderCard(o)).join('')||'<div class="empty">Chưa giao đơn nào trong kỳ.</div>'}</div>`)}
   ${accCard('sc','Tổng tiền mặt đã thu',vnd(cashSum),cash.length+' đơn thu tiền mặt',C_G,()=>cash.length?`<div class="tw"><table><thead><tr><th>Ngày</th><th>Đơn · khách</th><th class="n">Tiền</th></tr></thead><tbody>${cash.map(o=>`<tr data-oid="${esc(o.id)}" style="cursor:pointer"><td>${dmy(isoOf(new Date(o.doneAt||Date.parse(o.date)))).slice(0,5)}</td><td>${esc(o.no)} · ${esc(o.custName)}</td><td class="n">${fmt(Math.min(orderTotal(o),toNum(o.paidAmount)||orderTotal(o)))}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Chưa thu tiền mặt đơn nào trong kỳ.</div>')}
   ${accCard('sr','Tỷ lệ đổi trả',retRate(s),`đổi ${fmt(s.swap)} · trả ${fmt(s.ret)}`,C_O,()=>retTable(m))}
   </div>`;bindPeriod();bindAcc();bindPayMonth();bindPayMode();bindDay(uid);bindOids(L)}

/* ================= KHO ================= */
function misaOn(p){return !!(p&&p.misaAt&&p.misaQty!=null&&p.misaQty!=='')}
function misaAfter(at,excludeId){const m=new Map();for(const v of R.vouchers){if(v.id===excludeId||!(toNum(v.createdAt)>at))continue;const s=v.type==='N'?1:-1;for(const l of v.lines||[]){const r=m.get(l.code)||{n:0,x:0};if(s>0)r.n=r3(r.n+toNum(l.qty));else r.x=r3(r.x+toNum(l.qty));m.set(l.code,r)}}return m}
function misaLast(){let t=0;for(const p of R.products.values())if(misaOn(p))t=Math.max(t,toNum(p.misaAt));return t}
function stockMap(asOf,excludeId){const m=new Map();for(const p of R.products.values())m.set(p.code,toNum(p.openingQty));
  for(const v of R.vouchers){if(v.id===excludeId||(asOf&&v.date>asOf))continue;const s=v.type==='N'?1:-1;for(const l of v.lines||[])m.set(l.code,r3((m.get(l.code)||0)+s*toNum(l.qty)))}
  if(!asOf||asOf>=today()){const cache=new Map();for(const p of R.products.values()){if(!misaOn(p))continue;const at=toNum(p.misaAt);if(!cache.has(at))cache.set(at,misaAfter(at,excludeId));const a=cache.get(at).get(p.code)||{n:0,x:0};m.set(p.code,r3(toNum(p.misaQty)+a.n-a.x))}}
  return m}
function nxt(from,to){const rows=new Map();
  for(const p of R.products.values())rows.set(p.code,{code:p.code,name:p.name,unit:p.unit,group:p.group||'',min:toNum(p.minQty),dau:toNum(p.openingQty),n:0,x:0,known:true});
  for(const v of R.vouchers)for(const l of v.lines||[]){let r=rows.get(l.code);if(!r){r={code:l.code,name:l.name||'(không có trong danh mục)',unit:l.unit||'',group:'',min:0,dau:0,n:0,x:0,known:false};rows.set(l.code,r)}
    const q=toNum(l.qty),s=v.type==='N'?1:-1;if(v.date<from)r.dau+=s*q;else if(v.date<=to){if(s>0)r.n+=q;else r.x+=q}}
  for(const r of rows.values()){r.dau=r3(r.dau);r.n=r3(r.n);r.x=r3(r.x);r.cuoi=r3(r.dau+r.n-r.x)}
  return [...rows.values()].sort((a,b)=>a.code.localeCompare(b.code,'vi'))}
function stStatus(r){if(!r.known)return['r','Mã lạ'];if(r.cuoi<0)return['r','Tồn âm'];const sd=soldOf(r.code)>0;if(r.cuoi<=0&&sd)return['r','Hết hàng'];const thr=r.min>0?r.min:(sd?LOW_STOCK():0);if(thr>0&&r.cuoi<thr)return['w','Sắp hết'];if(r.cuoi===0)return['','Hết hàng'];return['','']}
const V_REASON={N:['Nhập hàng NCC','Nhập hàng trả lại'],X:['Xuất bán','Xuất huỷ']};
function shipNames(){const S=new Set();preList().forEach(x=>{if(x&&x.role==='ship'&&x.active!==false&&x.name)S.add(String(x.name).trim())});for(const [i,st] of R.staff.entries())if(st.role==='ship'&&st.active!==false)S.add(staffName(i));return [...S].filter(Boolean)}
function newVoucher(type){type=type||'N';return {id:null,type,date:today(),no:'',person:'',partner:'',partnerCode:'',dept:'',reason:V_REASON[type][0],refDoc:'',refCount:'',warehouse:ST().whName,lines:[],orderIds:[],kind:'',allowNeg:false}}
function viewKhoNew(v){if(!R.vdraft)R.vdraft=newVoucher('N');const d=R.vdraft,N=d.type==='N';const lk=locked(d.date);const bal=stockMap(d.date,d.id);
  v.innerHTML=`<h1 class="big">${d.id?'Sửa phiếu '+esc(d.no):'Lập phiếu kho'}</h1><div class="stack">
   <div class="seg"><button data-vt="N" class="${N?'on':''}" ${d.id?'disabled':''}>Phiếu nhập</button><button data-vt="X" class="${!N?'on':''}" ${d.id?'disabled':''}>Phiếu xuất</button></div>
   ${d.orderIds.length?`<div class="alert b">${N?'Nhập hàng đổi trả':'Xuất kho'} theo ${d.orderIds.length} đơn: ${esc(d.orderIds.join(', '))}</div>`:''}
   ${lk?`<div class="alert r">Kỳ đến ${dmy(ST().lockDate)} đã khóa sổ.</div>`:''}
   <button class="btn block" id="vVoice" style="font-size:16px">🎤 Đọc phiếu bằng giọng nói</button>
   <button class="btn block" id="vPaste" style="font-size:16px;border:2px solid var(--accent,#1b6aa5);color:var(--accent,#1b6aa5);font-weight:700">💬 Dán tin nhắn phiếu</button>
   <div class="card stack" style="gap:12px">
    <div><div class="tiny muted" style="font-weight:700;margin-bottom:6px">${N?'Lý do nhập':'Lý do xuất'}</div><div class="seg">${V_REASON[d.type].map(t=>`<button data-vr="${esc(t)}" class="${d.reason===t?'on':''}">${t}</button>`).join('')}</div>${d.reason&&!V_REASON[d.type].includes(d.reason)?`<div class="tiny muted" style="margin-top:4px">Lý do cũ: ${esc(d.reason)}</div>`:''}</div>
    <label class="f">${N?'Người giao hàng':'Nhân viên giao hàng / người nhận'}<input id="vd_person" list="dlShip" value="${esc(d.person)}" placeholder="Chọn hoặc gõ tên" autocomplete="off"></label>
    ${(d.reason==='Xuất bán'||d.reason==='Nhập hàng trả lại')&&shipNames().length?`<div class="hrow" style="gap:6px;flex-wrap:wrap;margin-top:-4px">${shipNames().map(n=>`<button class="chip ${d.person===n?'b':''}" data-vp="${esc(n)}" style="font-size:13px;padding:6px 12px;border:0;cursor:pointer">${esc(n.split(/\s+/).slice(-2).join(' '))}</button>`).join('')}</div>`:''}
    <label class="f">${N?(d.reason==='Nhập hàng trả lại'?'Khách trả hàng':'Nhà cung cấp'):(d.reason==='Xuất huỷ'?'Ghi chú huỷ':'Khách hàng / bộ phận')}<input id="vd_partner" value="${esc(d.partner)}" placeholder="${N?(d.reason==='Nhập hàng trả lại'?'Tên khách':'Tên nhà cung cấp'):(d.reason==='Xuất huỷ'?'VD: hàng hỏng, hết hạn':'Tên khách / bộ phận')}"></label>
   </div>
   <div class="sec" style="margin-bottom:0">Hàng hóa</div>
   <div class="list">${d.lines.map((l,i)=>{const t=bal.get(l.code)||0;const over=!N&&toNum(l.qty)>t;return `<div class="line"><div class="top"><div class="nm">${esc(l.name)}<div class="tiny muted" style="font-weight:500">${esc(l.code)} · ${esc(l.unit)} · tồn <span class="${over||t<0?'neg':''}">${fmt(t)}</span></div></div><button class="btn sm danger" data-vdel="${i}">Bỏ</button></div>
     <div class="grid"><label class="f">${N?'SL chứng từ':'SL yêu cầu'}<input id="vl${i}_qtyDoc" inputmode="decimal" class="num" value="${esc(l.qtyDoc)}"></label><label class="f">${N?'SL thực nhập':'SL thực xuất'} *<div class="step"><button data-vstep="${i}:-1">−</button><input id="vl${i}_qty" inputmode="decimal" value="${esc(l.qty)}"><button data-vstep="${i}:1">+</button></div></label></div></div>`}).join('')}</div>
   <button class="btn" id="vAdd">${ICON.plus.replace('<svg','<svg width="18" height="18"')} Thêm hàng</button>
   <div id="vMsg"></div>
   <button class="btn block pri" id="vSave" ${lk?'disabled':''}>Lưu phiếu</button><button class="btn block" id="vSaveP" ${lk?'disabled':''}>Lưu và tải bản in</button>
   ${d.id||d.lines.length?'<button class="btn block" id="vReset">'+(d.id?'Hủy sửa':'Làm lại')+'</button>':''}</div>`;
  $$('[data-vt]').forEach(b=>b.onclick=()=>{if(d.id)return;if(d.type!==b.dataset.vt){d.type=b.dataset.vt;d.reason=V_REASON[d.type][0]}render()});
  $$('[data-vr]').forEach(b=>b.onclick=()=>{d.reason=b.dataset.vr;render()});
  $$('[data-vp]').forEach(b=>b.onclick=()=>{d.person=b.dataset.vp;render()});
  $('#vVoice').onclick=()=>voiceVoucher();$('#vPaste').onclick=()=>voiceVoucher('msg');
  [['vd_person','person'],['vd_partner','partner']].forEach(([id,k])=>{const e=$('#'+id);e.oninput=()=>d[k]=e.value;if(id==='vd_person')e.onchange=()=>{d.person=e.value;render()}});
  $$('[data-vdel]').forEach(b=>b.onclick=()=>{d.lines.splice(+b.dataset.vdel,1);render()});
  $$('[data-vstep]').forEach(b=>b.onclick=()=>{const [i,s]=b.dataset.vstep.split(':');const l=d.lines[+i];l.qty=Math.max(0,r3(toNum(l.qty)+(+s)));render()});
  d.lines.forEach((l,i)=>['qty','qtyDoc'].forEach(k=>{const e=$(`#vl${i}_${k}`);e.oninput=()=>l[k]=e.value;e.onchange=()=>{l[k]=e.value===''?'':r3(toNum(e.value));render()}}));
  $('#vAdd').onclick=()=>pickProduct(null,p=>{if(!p)return;const ex=d.lines.find(l=>l.code===p.code);if(ex)ex.qty=r3(toNum(ex.qty)+1);else d.lines.push({code:p.code,name:p.name,unit:p.unit,qtyDoc:'',qty:1,note:''});render()});
  $('#vSave').onclick=()=>saveVoucher(false);$('#vSaveP').onclick=()=>saveVoucher(true);const rs=$('#vReset');if(rs)rs.onclick=()=>{R.vdraft=newVoucher(d.type);render()}}
function vvParse(text){let t=' '+String(text||'')+' ';const out={type:null,reason:null,person:'',lines:[],unknown:[],partner:''};const lo=t.toLowerCase(),na=noAcc(lo);
  if(/(^|\s)(nhập|nhap)(\s|$)/.test(lo))out.type='N';if(/(^|\s)(xuất|xuat)(\s|$)/.test(lo))out.type='X';
  if(/(^|\s)(hủy|huỷ)(\s|$)/.test(lo)){out.type='X';out.reason='Xuất huỷ'}
  else if(/trả lại|trả về|hàng trả|khách trả|tra lai/.test(lo)){out.type=out.type||'N';out.reason='Nhập hàng trả lại'}
  else if(/nhà cung cấp|ncc|nha cung cap/.test(lo)){out.type='N';out.reason='Nhập hàng NCC'}
  else if(/(^|\s)(bán|ban)(\s|$)/.test(lo)){out.type='X';out.reason='Xuất bán'}
  if(out.type&&!out.reason)out.reason=V_REASON[out.type][0];
  /* người nhận / người giao: khớp tên ship (2 chữ cuối, rồi tên) */
  const words=na.split(/[^a-z0-9]+/).filter(Boolean);const huyIdx=new Set();{let k=0;for(const w0 of lo.split(/\s+/)){const a0=noAcc(w0).replace(/[^a-z0-9]/g,'');if(!a0)continue;for(const q of noAcc(w0).split(/[^a-z0-9]+/).filter(Boolean)){if(/^(hủy|huỷ)$/.test(w0.normalize('NFC').replace(/[^\p{L}]/gu,'')))huyIdx.add(k);k++}}}let best=null;
  for(const n of shipNames()){const w=noAcc(n.toLowerCase()).split(/\s+/).filter(Boolean);for(const k of [3,2,1]){if(w.length<k)continue;const tail=w.slice(-k);for(let i=0;i+k<=words.length;i++)if(tail.every((x,j)=>words[i+j]===x&&!huyIdx.has(i+j))){if(!best||k>best.k)best={n,k,i};break}}}
  let rest=lo;if(best){out.person=best.n;const ws=lo.split(/\s+/);const idx=[];let c=0;for(let i=0;i<ws.length;i++){const a=noAcc(ws[i]).replace(/[^a-z0-9]/g,'');if(a)idx.push(i)}
    const s0=idx[best.i],s1=idx[best.i+best.k-1];if(s0!=null&&s1!=null){ws.splice(s0,s1-s0+1,',');rest=ws.join(' ')}}
  rest=rest.replace(/phiếu\s+(nhập|xuất)|(^|\s)(nhập|xuất)(\s+kho)?(?=\s)|xuất\s+(hủy|huỷ)|(hủy|huỷ)\s+hàng|hàng\s+(hủy|huỷ)|(^|\s)(hủy|huỷ)(?=\s)|trả lại|trả về|hàng trả|khách trả|nhà cung cấp|(^|\s)ncc(?=\s)|(^|\s)bán(?=\s)|người nhận|người giao|giao cho|(^|\s)cho(?=\s)|(^|\s)(anh|chị|em)(?=\s)/g,' , ');
  const P=vParse(', '+rest);out.lines=P.lines;out.unknown=P.unknown;if(P.loc&&P.loc.list&&P.loc.list[0]&&P.loc.sure)out.partner=P.loc.list[0].x.c.name;return out}
/* v58: ô soạn tin kiểu ô chat dùng chung (Dán tin nhắn đơn hàng + Dán tin nhắn phiếu kho) */
function msgComposer(b,T,Rb,show){const box=b.querySelector('#vcImgBox');
  Object.defineProperty(T,'value',{get:()=>String(T.innerText||'').replace(/ /g,' ').replace(/\n{3,}/g,'\n\n').trim(),set:v=>{T.textContent=String(v||'');if(!T.textContent)T.innerHTML=''}});
  const run=async f=>{if(!f)return;if(!/^image\//.test(f.type||'')&&!/\.(jpe?g|png|heic|heif|webp|gif|bmp)$/i.test(f.name||'')){box.innerHTML='<div class="alert w">Chỉ đọc được tệp ảnh (chụp màn hình, ảnh đơn, ảnh phiếu).</div>';return}
    const t=await msgImgText(f,box);if(t){T.value=(T.value?T.value+'\n':'')+t;show()}};
  const ins=t=>{T.focus();if(!document.execCommand||!document.execCommand('insertText',false,t)){T.textContent+=t}};
  T.addEventListener('paste',e=>{const cd=e.clipboardData;if(!cd)return;const f=[...(cd.items||[])].find(x=>x.kind==='file'&&/^image\//.test(x.type))||null;
    if(f){e.preventDefault();run(f.getAsFile());return}const t=cd.getData('text/plain');if(t){e.preventDefault();ins(t);setTimeout(()=>{if(T.value)show()},30)}});
  T.addEventListener('drop',e=>{const f=e.dataTransfer&&[...e.dataTransfer.files].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();run(f)}});
  /* bàn phím Android (Gboard, Samsung) chèn ảnh trực tiếp: lấy ảnh ra để AI đọc */
  T.addEventListener('beforeinput',e=>{const dt=e.dataTransfer;const f=dt&&[...(dt.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();run(f)}});
  new MutationObserver(()=>{T.querySelectorAll('img').forEach(im=>{const src=im.src;im.remove();if(src)fetch(src).then(r=>r.blob()).then(bl=>run(new File([bl],'anh.png',{type:bl.type||'image/png'}))).catch(()=>{box.innerHTML='<div class="alert w">Không lấy được ảnh vừa dán – bấm 📎 để chọn ảnh.</div>'})});if(!T.textContent.trim()&&!T.querySelector('img')&&T.innerHTML!=='')T.innerHTML=''}).observe(T,{childList:true,subtree:true});
  const att=b.querySelector('#vcAtt');att.onclick=()=>{const m=document.createElement('div');m.className='vcMenu';m.innerHTML='<div class="m"><button data-k="g">🖼️ Thư viện ảnh</button><button data-k="c">📷 Chụp ảnh</button><button data-k="f">📁 Chọn tệp</button><button data-k="x">Huỷ</button></div>';document.body.appendChild(m);
    m.onclick=e=>{const k=(e.target.closest('[data-k]')||{}).dataset?.k;if(!k&&e.target!==m)return;m.remove();
      if(k==='g')pickGallery('image/*').then(run);else if(k==='c')pickGallery('image/*','environment').then(run);else if(k==='f')pickGallery('').then(run)}};
  b.querySelector('#vcClr').onclick=()=>{T.value='';box.innerHTML='';Rb.innerHTML='';T.focus()};
  /* bật bàn phím ngay trong lượt bấm mở khung (iPhone chỉ cho bật bàn phím khi focus trong lượt chạm) */
  try{T.focus();const r=document.createRange();r.selectNodeContents(T);r.collapse(false);const sl=getSelection();sl.removeAllRanges();sl.addRange(r)}catch(e){}}
/* v58: thủ kho dán tin nhắn (chữ hoặc ảnh) để lập phiếu – mỗi dòng 1 mặt hàng */
function vvMsgPrep(t){return String(t||'').replace(/\r/g,'').split('\n').map(x=>x.replace(/^\s*[-•*+·]+\s*/,'').trim()).filter(Boolean).join(', ')}
const V_VMSG=()=>V_MSG.split('</style>')[0]+`</style>
   <div class="tiny muted">Gõ, đọc bằng 🎤 bàn phím, hoặc <b>chạm giữ vào ô → Dán</b> (chữ hoặc ảnh copy từ Zalo…). Dòng đầu có thể ghi loại phiếu / người nhận, ví dụ “Xuất bán cho Huy”, “Nhập hàng nhà cung cấp”, “Xuất huỷ”; các dòng sau mỗi dòng 1 mặt hàng: “Chuối tiêu 20 ký”, “Nem bùi 10 gói”.</div>
   <div class="vcComp"><div id="vcImgBox"></div><div id="vvT" class="vcEd" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Nội dung tin nhắn phiếu kho" spellcheck="false" autocapitalize="sentences" data-ph="Gõ / dán tin nhắn hoặc ảnh phiếu…"></div></div>
   <div class="row" style="gap:8px;padding:0"><button class="btn grow" id="vcAtt" type="button">📎 Ảnh / Chụp / Tệp</button><button class="btn" id="vcClr" type="button">Xoá</button></div>
   <button class="btn block" id="vvGo">Phân tích</button><div id="vvR"></div>`;
function voiceVoucher(mode){const MSG=mode==='msg';const d=R.vdraft||(R.vdraft=newVoucher('N'));const SR=MSG?null:(window.SpeechRecognition||window.webkitSpeechRecognition);let rec=null,on=false,P=null,base='';
  openSheet(MSG?'💬 Dán tin nhắn phiếu':'🎤 Đọc phiếu',MSG?V_VMSG():`<div class="tiny muted">Ví dụ: “Xuất bán cho Huy, chuối tiêu 20 ký, nem bùi 10 gói” · “Nhập hàng nhà cung cấp, chuối tiêu 300 ký” · “Xuất huỷ chuối tiêu 5 ký”.</div>
   ${SR?'<button class="btn block" id="vvMic" style="font-size:16px;padding:14px">🔴 Đang nghe… (bấm để dừng)</button>':'<div class="alert w">Trình duyệt này chưa cho nhận giọng nói trực tiếp. Bấm vào ô dưới rồi bấm 🎤 trên bàn phím điện thoại để đọc.</div>'}
   <textarea id="vvT" rows="3" placeholder="Nội dung đọc sẽ hiện ở đây (có thể sửa hoặc gõ tay)"></textarea>
   <button class="btn block" id="vvGo">Phân tích</button><div id="vvR"></div>`,b=>{
    const T=b.querySelector('#vvT'),Rb=b.querySelector('#vvR'),mic=b.querySelector('#vvMic');
    if(MSG)msgComposer(b,T,Rb,()=>show());
    const show=()=>{P=vvParse(MSG?vvMsgPrep(T.value):T.value);const ty=d.id?d.type:(P.type||d.type);const rs=V_REASON[ty];const rsn=P.reason&&rs.includes(P.reason)?P.reason:(rs.includes(d.reason)?d.reason:rs[0]);
      Rb.innerHTML=`<div class="stack" style="margin-top:8px">
       <div class="group"><div class="row"><div class="grow"><div class="t">${ty==='N'?'Phiếu nhập':'Phiếu xuất'} · <select id="vvRs" style="width:auto;min-height:0;padding:4px 8px;display:inline-block">${rs.map(x=>`<option ${x===rsn?'selected':''}>${x}</option>`).join('')}</select></div>
        <div class="s">${ty==='N'?'Người giao':'Người nhận'}: <input id="vvPs" list="dlShip" value="${esc(P.person||d.person||'')}" style="min-height:0;padding:4px 8px;margin-top:4px"></div></div></div></div>
       ${P.lines.map((l,i)=>`<div class="card stack" style="gap:6px"><div class="tiny muted">${l.sure?'':'⚠️ Chưa chắc – kiểm tra · '}nghe: “${esc(l.said)}”</div>
         <select data-vvp="${i}">${l.list.map(y=>`<option value="${esc(y.p.code)}">${esc(y.p.name)} (${esc(y.p.code)} · ${esc(y.p.unit||'')})</option>`).join('')}<option value="">— Bỏ dòng này —</option></select>
         <label class="f">Số lượng<input data-vvq="${i}" inputmode="decimal" class="num" value="${l.qty}"></label></div>`).join('')}
       ${P.unknown.length?`<div class="alert w">Chưa hiểu: ${P.unknown.map(x=>'“'+esc(x)+'”').join(', ')} – thêm tay nếu cần.</div>`:''}
       <button class="btn block pri" id="vvOk" ${P.lines.length||P.person||P.type?'':'disabled'}>Điền vào phiếu</button></div>`;
      const ok=Rb.querySelector('#vvOk');ok.onclick=()=>{if(!d.id&&ty!==d.type){d.type=ty}d.reason=Rb.querySelector('#vvRs').value;const ps=Rb.querySelector('#vvPs').value.trim();if(ps)d.person=ps;if(P.partner&&!d.partner&&d.reason==='Xuất bán')d.partner=P.partner;
        let n=0;P.lines.forEach((l,i)=>{const code=Rb.querySelector(`[data-vvp="${i}"]`).value;if(!code)return;const p=findProd(code);if(!p)return;const q=toNum(Rb.querySelector(`[data-vvq="${i}"]`).value);if(!q)return;
          const ex=d.lines.find(x=>x.code===p.code);if(ex)ex.qty=r3(toNum(ex.qty)+q);else d.lines.push({code:p.code,name:p.name,unit:p.unit,qtyDoc:'',qty:q,note:''});n++});
        if(rec&&on)try{rec.abort()}catch(e){}closeSheet();render();toast('Đã điền '+n+' mặt hàng – kiểm tra rồi bấm Lưu phiếu')}};
    b.querySelector('#vvGo').onclick=show;
    if(mic){rec=new SR();rec.lang='vi-VN';rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;try{if('phrases' in rec&&window.SpeechRecognitionPhrase)rec.phrases=['Aeon','Aeon Mall','MaxValu','Coopmart','Co.op Food','Tmart','Winmart','VM+','Ecomart','Leco Mart','BRG Mart','Hapro','PT Mart','Big C','Lotte','Mega Mart'].map(p=>new SpeechRecognitionPhrase(p,5))}catch(e){}
      rec.onresult=e=>{const a=[];for(let i=0;i<e.results.length;i++)a.push(e.results[i][0].transcript);T.value=(base+' '+vDedup(a)).trim()};
      rec.onend=()=>{on=false;mic.textContent='🎤 Nói lại';if(T.value.trim())show()};
      rec.onerror=e=>{on=false;mic.textContent='🎤 Nói lại';if(e.error==='not-allowed'||e.error==='service-not-allowed'||e.error==='audio-capture'){Rb.innerHTML=permHTML('mic')+'<button class="btn block pri" id="vvRetry" style="margin-top:8px">Thử lại</button>';const r=Rb.querySelector('#vvRetry');if(r)r.onclick=()=>mic.onclick();return}
        Rb.innerHTML=`<div class="alert r">${e.error==='no-speech'?'Không nghe thấy tiếng nói, thử lại.':'Lỗi nhận giọng nói ('+esc(e.error)+'). Có thể dùng 🎤 của bàn phím.'}</div>`};
      permState('microphone').then(st=>{if(st==='denied'&&!on){Rb.innerHTML=permHTML('mic')+'<button class="btn block pri" id="vvRetry" style="margin-top:8px">Thử lại</button>';const r=Rb.querySelector('#vvRetry');if(r)r.onclick=()=>mic.onclick()}});
      mic.onclick=()=>{if(on){try{rec.stop()}catch(e){}return}base=T.value.trim();Rb.innerHTML='';try{rec.start();on=true;mic.textContent='🔴 Đang nghe… (bấm để dừng)'}catch(e){Rb.innerHTML='<div class="alert r">Không bật được micro.</div>'}};
      mic.onclick()}
    else setTimeout(()=>T.focus(),50)},{onClose:()=>{vAiStop();if(rec&&on)try{rec.abort()}catch(e){}}})}
async function saveVoucher(andPrint){const d=R.vdraft,N=d.type==='N',m=$('#vMsg');const err=t=>m.innerHTML='<div class="alert r">'+t+'</div>';m.innerHTML='';if(!d.id)d.date=today();
  if(!d.date)return err('Chưa chọn ngày.');if(locked(d.date))return err('Hôm nay nằm trong kỳ đã khóa sổ.');
  const lines=d.lines.map(l=>({code:l.code,name:l.name,unit:l.unit,qtyDoc:l.qtyDoc===''||l.qtyDoc==null?null:r3(toNum(l.qtyDoc)),qty:r3(toNum(l.qty)),note:l.note||''})).filter(l=>l.qty>0);
  if(!lines.length)return err('Phiếu chưa có hàng nào có số lượng.');
  if(!N&&!d.allowNeg){const need=new Map();lines.forEach(l=>need.set(l.code,(need.get(l.code)||0)+l.qty));const bal=stockMap(d.date,d.id);const short=[];
    for(const [c,q] of need){const b=bal.get(c)||0;if(q>b+1e-9)short.push(`${esc(c)}: xuất ${fmt(q)}, tồn chỉ còn ${fmt(b)}`)}
    if(short.length){m.innerHTML=`<div class="alert w"><b>Xuất vượt tồn kho</b><br>${short.join('<br>')}<label style="display:flex;gap:8px;align-items:center;margin-top:8px;font-weight:600"><input type="checkbox" id="vNeg" style="width:22px;min-height:0"> Đã kiểm tra, vẫn lưu</label></div>`;$('#vNeg').onchange=e=>d.allowNeg=e.target.checked;return}}
  const base={type:d.type,date:d.date,person:d.person.trim(),partner:d.partner.trim(),partnerCode:d.partnerCode||'',dept:d.dept||'',reason:d.reason.trim(),refDoc:d.refDoc.trim(),refCount:d.refCount||'',warehouse:d.warehouse||ST().whName,lines,orderIds:d.orderIds||[],kind:d.kind||''};
  $('#vSave').disabled=$('#vSaveP').disabled=true;
  try{let saved;if(d.id){const o=R.vouchers.find(x=>x.id===d.id)||{};if(locked(o.date))throw{message:'Phiếu gốc thuộc kỳ đã khóa.'};saved=Object.assign({},base,{no:d.no,createdBy:o.createdBy||null,createdAt:o.createdAt||Date.now(),updatedBy:R.uid,updatedAt:Date.now()});await R.db.doc('vouchers/'+d.id).set(saved);saved.id=d.id}
    else{let no=nextNo(N?'PN':'PX',d.date,R.vouchers),ref;for(let k=0;k<40;k++){ref=R.db.doc('vouchers/'+no);const s=await ref.get();if(!s.exists)break;no=bumpNo(no)}
      saved=Object.assign({},base,{no,createdBy:R.uid,createdAt:Date.now()});await ref.set(saved);saved.id=no;
      for(const oid of base.orderIds){try{await R.db.doc('orders/'+oid).update(N?{pn:no}:{px:no})}catch(e){}}}
    toast('Đã lưu phiếu '+saved.no);R.vdraft=newVoucher(d.type);if(!R.vouchers.find(x=>x.id===saved.id))R.vouchers.push(saved);R.tab='vlist';render();if(andPrint)printVouchers([saved])}
  catch(e){$('#vSave').disabled=$('#vSaveP').disabled=false;err('Không lưu được: '+esc(e.message||e.code||'lỗi'))}}
function viewKhoList(v){const [f,t]=periodRange();const q=noAcc(R.ui.vQ),ty=R.ui.vType;
  const L=R.vouchers.filter(x=>x.date>=f&&x.date<=t&&(!ty||x.type===ty)&&(!q||noAcc([x.no,x.person,x.partner,x.reason,...(x.lines||[]).map(l=>l.code+' '+l.name)].join(' ')).includes(q))).sort((a,b)=>(b.date+b.no).localeCompare(a.date+a.no));
  v.innerHTML=`<h1 class="big">Phiếu kho</h1><div class="stack">${periodBar()}
   <div class="seg">${[['','Tất cả'],['N','Phiếu nhập'],['X','Phiếu xuất']].map(([k,l])=>`<button data-vty="${k}" class="${ty===k?'on':''}">${l}</button>`).join('')}</div>
   <input id="vlQ" placeholder="Tìm số phiếu, người giao, mặt hàng" value="${esc(R.ui.vQ)}">
   <div class="hrow"><button class="btn sm" id="vlPrint" ${L.length?'':'disabled'}>Tải bản in ${L.length} phiếu</button><button class="btn sm" id="vlMisa" ${L.length?'':'disabled'}>Xuất Excel cho MISA</button></div>
   <div class="group">${L.map(x=>`<div class="row tap" data-vid="${esc(x.id)}"><div class="grow"><div class="t">${esc(x.no)} <span class="chip ${x.type==='N'?'g':'o'}">${x.type==='N'?'Nhập':'Xuất'}</span>${x.orderIds&&x.orderIds.length?' <span class="chip b">'+x.orderIds.length+' đơn</span>':''}</div><div class="s ell">${dmy(x.date)} · ${esc(x.person||x.partner||'')} · ${(x.lines||[]).length} mặt hàng</div></div><span class="chev">›</span></div>`).join('')||'<div class="empty">Không có phiếu trong kỳ.</div>'}</div></div>`;
  bindPeriod();$$('[data-vty]').forEach(b=>b.onclick=()=>{R.ui.vType=b.dataset.vty;render()});$('#vlQ').oninput=e=>{R.ui.vQ=e.target.value;render()};
  $('#vlPrint').onclick=()=>printVouchers(L.slice().reverse());$('#vlMisa').onclick=()=>exportMisa(L.slice().reverse(),f,t);
  $$('[data-vid]').forEach(r=>r.onclick=()=>voucherDetail(R.vouchers.find(x=>x.id===r.dataset.vid)))}
function voucherDetail(x){if(!x)return;const lk=locked(x.date);
  openSheet((x.type==='N'?'Phiếu nhập ':'Phiếu xuất ')+x.no,`<div class="group"><div class="row"><div class="grow s">Ngày ${dmy(x.date)}${x.person?' · '+esc(x.person):''}${x.partner?' · '+esc(x.partner):''}<br>${esc(x.reason||'')}<br>Người lập: ${esc(staffName(x.createdBy))}</div></div>
   ${(x.lines||[]).map(l=>`<div class="row"><div class="grow"><div class="t">${esc(l.name)}</div><div class="s">${esc(l.code)} · ${esc(l.unit)}</div></div><div class="money">${fmt(l.qty)}</div></div>`).join('')}</div>
   <button class="btn block pri" data-a="print">Tải bản in (mẫu ${x.type==='N'?'01':'02'}-VT)</button>
   ${lk?'<div class="alert w">Kỳ đã khóa sổ, không sửa/xóa được.</div>':'<button class="btn block" data-a="edit">Sửa phiếu</button><button class="btn block danger" data-a="del">Xóa phiếu</button>'}`,b=>{
    b.querySelector('[data-a="print"]').onclick=()=>printVouchers([x]);
    const e=b.querySelector('[data-a="edit"]');if(e)e.onclick=()=>{R.vdraft={id:x.id,no:x.no,type:x.type,date:x.date,person:x.person||'',partner:x.partner||'',partnerCode:x.partnerCode||'',dept:x.dept||'',reason:x.reason||'',refDoc:x.refDoc||'',refCount:x.refCount||'',warehouse:x.warehouse||'',lines:x.lines.map(l=>Object.assign({},l,{qtyDoc:l.qtyDoc==null?'':l.qtyDoc})),orderIds:x.orderIds||[],kind:x.kind||'',allowNeg:false};closeSheet();R.tab='vnew';render()};
    const dl=b.querySelector('[data-a="del"]');if(dl)dl.onclick=async()=>{closeSheet();if(!await confirmSheet('Xóa phiếu '+x.no+'?','Tồn kho sẽ được tính lại.','Xóa phiếu',true))return;
      try{await R.db.doc('vouchers/'+x.id).delete();for(const oid of x.orderIds||[]){try{await R.db.doc('orders/'+oid).update(x.type==='N'?{pn:null}:{px:null})}catch(e){}}toast('Đã xóa phiếu')}catch(e){toast('Không xóa được')}}})}
function viewStock(v){const ML=misaLast();if(ML)return viewStockMisa(v,ML);const [f,t]=periodRange();let rows=stSortRows(nxt(f,t));const q=noAcc(R.ui.stockQ);if(q)rows=rows.filter(r=>noAcc(r.code+' '+r.name).includes(q));
  const neg=rows.filter(r=>r.cuoi<0||!r.known).length,low=lowList().length;
  v.innerHTML=`<h1 class="big">Tồn kho</h1><div class="stack">${periodBar()}
   <div class="kpis"><div class="kpi"><div class="l">Mặt hàng</div><div class="v">${R.products.size}</div></div><div class="kpi ${neg?'r':''}"><div class="l">Tồn âm / mã lạ</div><div class="v">${neg}</div></div><div class="kpi ${low?'w':''}"><div class="l">Sắp hết</div><div class="v">${low}</div></div></div>
   ${stLowBanner()}<div class="hrow"><input id="stQ" class="grow" placeholder="Tìm mặt hàng" value="${esc(R.ui.stockQ)}" style="flex:1"><button class="btn sm" id="stXls">Xuất Excel</button></div>${stSortBar()}
   ${R.products.size?`<div class="tw"><table><thead><tr><th>Mặt hàng</th><th class="n">Đã bán</th><th class="n">Đầu kỳ</th><th class="n">Nhập</th><th class="n">Xuất</th><th class="n">Cuối kỳ</th></tr></thead><tbody>
   ${rows.map((r,i)=>{const [c,l]=stStatus(r);return `<tr class="tap" data-card="${esc(r.code)}"><td>${(R.ui.stSort||'sold')==='sold'&&soldOf(r.code)?'<span class="chip b">'+(i+1)+'</span> ':''}${esc(r.name)}<div class="tiny muted">${esc(r.code)} · ${esc(r.unit)} ${l?`<span class="chip ${c}">${l}</span>`:''}</div></td><td class="n">${soldCell(r.code)}</td><td class="n ${r.dau<0?'neg':''}">${fmt(r.dau)}</td><td class="n">${fmt0(r.n)}</td><td class="n">${fmt0(r.x)}</td><td class="n ${r.cuoi<0?'neg':''}"><b>${fmt(r.cuoi)}</b></td></tr>`}).join('')}</tbody></table></div>
   <div class="tiny muted">Bấm vào mặt hàng để xem thẻ kho. Không cộng tổng vì khác đơn vị tính.</div>`:'<div class="empty"><b>Chưa có danh mục hàng</b>Quản lý thêm sản phẩm ở mục Danh mục.</div>'}</div>`;
  bindPeriod();bindStockExtras();$('#stQ').oninput=e=>{R.ui.stockQ=e.target.value;render()};
  $$('[data-card]').forEach(r=>r.onclick=()=>stockCard(r.dataset.card,f,t));
  $('#stXls').onclick=()=>{const S=ST();xlsxFile(`NXT_${f}_${t}.xlsx`,[{name:'NXT',rows:[[S.company],['BÁO CÁO NHẬP – XUẤT – TỒN (SỐ LƯỢNG)'],['Từ '+dmy(f)+' đến '+dmy(t)],[],['Mã hàng','Tên hàng','Nhóm','ĐVT','Tồn đầu','Nhập','Xuất','Tồn cuối','Tồn tối thiểu','Ghi chú'],...nxt(f,t).map(r=>[r.code,r.name,r.group,r.unit,r.dau,r.n,r.x,r.cuoi,r.min||'',stStatus(r)[1]])],cols:[12,36,14,8,10,10,10,10,10,14]}])}}
function misaRows(){const rows=[];const cache=new Map();for(const p of R.products.values()){const on=misaOn(p);const at=on?toNum(p.misaAt):0;let a={n:0,x:0};if(on){if(!cache.has(at))cache.set(at,misaAfter(at));a=cache.get(at).get(p.code)||a}
    const base=on?toNum(p.misaQty):null;const cur=on?r3(base+a.n-a.x):(stockMap().get(p.code)||0);rows.push({code:p.code,name:p.name,unit:p.unit,group:p.group||'',min:toNum(p.minQty),misa:base,at,n:a.n,x:a.x,cuoi:cur,known:true,on})}
  return rows.sort((a,b)=>a.code.localeCompare(b.code,'vi'))}
function viewStockMisa(v,ML){let rows=stSortRows(misaRows());const q=noAcc(R.ui.stockQ);if(q)rows=rows.filter(r=>noAcc(r.code+' '+r.name).includes(q));
  const dt=new Date(ML);const hm=String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0')+' '+dmy(isoOf(dt)).slice(0,5);const old=Date.now()-ML>24*3600e3;
  const neg=rows.filter(r=>r.cuoi<0).length,low=lowList().length;
  v.innerHTML=`<h1 class="big">Tồn kho</h1><div class="stack">
   <div class="alert ${old?'w':'b'}">Tồn MISA lúc <b>${hm}</b>${old?' – đã quá 24 giờ chưa đồng bộ lại':''}. Tồn hiện tại = tồn MISA + nhập − xuất trên app sau giờ đó. App tự lấy lại tồn MISA lúc 6h, 12h, 18h.</div>
   <div class="kpis"><div class="kpi"><div class="l">Mặt hàng</div><div class="v">${R.products.size}</div></div><div class="kpi ${neg?'r':''}"><div class="l">Tồn âm</div><div class="v">${neg}</div></div><div class="kpi ${low?'w':''}"><div class="l">Sắp hết</div><div class="v">${low}</div></div></div>
   ${stLowBanner()}<div class="hrow"><input id="stQ" class="grow" placeholder="Tìm mặt hàng" value="${esc(R.ui.stockQ)}" style="flex:1"><button class="btn sm" id="stXls">Xuất Excel</button></div>${stSortBar()}
   <div class="tw"><table><thead><tr><th>Mặt hàng</th><th class="n">Đã bán${soldPeriod()?' ('+soldPeriod()+')':''}</th><th class="n">Tồn MISA</th><th class="n">Nhập</th><th class="n">Xuất</th><th class="n">Hiện tại</th></tr></thead><tbody>
   ${rows.map((r,i)=>{const [c,l]=stStatus(r);return `<tr><td>${(R.ui.stSort||'sold')==='sold'&&soldOf(r.code)?'<span class="chip b">'+(i+1)+'</span> ':''}${esc(r.name)}<div class="tiny muted">${esc(r.code)} · ${esc(r.unit)} ${l?`<span class="chip ${c}">${l}</span>`:''}${r.on?'':' <span class="chip">chưa có tồn MISA</span>'}</div></td><td class="n">${soldCell(r.code)}</td><td class="n">${r.on?fmt(r.misa):''}</td><td class="n">${fmt0(r.n)}</td><td class="n">${fmt0(r.x)}</td><td class="n ${r.cuoi<0?'neg':''}"><b>${fmt(r.cuoi)}</b></td></tr>`}).join('')}</tbody></table></div></div>`;
  bindStockExtras();$('#stQ').oninput=e=>{R.ui.stockQ=e.target.value;render()};
  $('#stXls').onclick=()=>{const S=ST();xlsxFile(`TonKho_${isoOf(new Date())}.xlsx`,[{name:'Tồn kho',rows:[[S.company],['TỒN KHO HIỆN TẠI (TỒN MISA + PHIẾU APP SAU ĐỒNG BỘ)'],['Tồn MISA lúc '+hm],[],['Mã hàng','Tên hàng','Nhóm','ĐVT','Tồn MISA','Nhập app','Xuất app','Tồn hiện tại','Tồn tối thiểu','Ghi chú'],...misaRows().map(r=>[r.code,r.name,r.group,r.unit,r.on?r.misa:'',r.n,r.x,r.cuoi,r.min||'',stStatus(r)[1]])],cols:[12,36,14,8,10,10,10,12,10,14]}])}}
function stockCard(code,f,t){const p=findProd(code);let bal=p?toNum(p.openingQty):0;const rows=[];
  for(const v of R.vouchers.slice().sort((a,b)=>(a.date+a.type+a.no).localeCompare(b.date+b.type+b.no)))for(const l of v.lines||[]){if(l.code!==code)continue;const q=toNum(l.qty),s=v.type==='N'?1:-1;if(v.date<f){bal+=s*q;continue}if(v.date>t)continue;rows.push({v,q,s})}
  let run=r3(bal);const dau=run;
  openSheet('Thẻ kho '+code,`<div class="tiny muted">${esc(p?p.name:'')} · ${esc(p?p.unit:'')} · ${dmy(f)} – ${dmy(t)}</div><div class="tw"><table><thead><tr><th>Ngày</th><th>Phiếu</th><th class="n">Nhập</th><th class="n">Xuất</th><th class="n">Tồn</th></tr></thead><tbody>
   <tr class="sum"><td colspan="4">Tồn đầu kỳ</td><td class="n">${fmt(dau)}</td></tr>${rows.map(r=>{run=r3(run+r.s*r.q);return `<tr><td>${dm(r.v.date)}</td><td>${esc(r.v.no)}<div class="tiny muted">${esc(r.v.person||r.v.reason||'')}</div></td><td class="n">${r.s>0?fmt(r.q):''}</td><td class="n">${r.s<0?fmt(r.q):''}</td><td class="n ${run<0?'neg':''}">${fmt(run)}</td></tr>`}).join('')}
   <tr class="sum"><td colspan="4">Tồn cuối kỳ</td><td class="n">${fmt(run)}</td></tr></tbody></table></div>`)}
function viewKhoByOrder(v){const S=R.ui;S.sel=S.sel||new Set();S.selR=S.selR||new Set();
  const out=R.orders.filter(o=>o.status!=='cancel'&&!o.px).sort((a,b)=>(a.date+a.no).localeCompare(b.date+b.no));
  const back=R.orders.filter(o=>o.status==='done'&&!o.pn&&(sumL(o,'ret')+sumL(o,'swap'))>0);
  const row=(o,set,k)=>`<label class="row tap" style="cursor:pointer"><input type="checkbox" data-${k}="${esc(o.id)}" ${set.has(o.id)?'checked':''} style="width:22px;min-height:0;flex:none"><div class="grow"><div class="t ell">${esc(o.custName)}</div><div class="s ell">${esc(o.no)} · ${dm(o.date)} · ${ST_NAME[o.status]}${o.shipId?' · '+esc(staffName(o.shipId)):''}</div><div class="s ell">${(o.lines||[]).map(l=>esc(l.name)+' '+fmt(k==='so'?toNum(l.qty)+giftQ(l)+toNum(l.swap)+toNum(l.bad):toNum(l.ret)+toNum(l.swap))).join(', ')}</div></div></label>`;
  v.innerHTML=`<h1 class="big">Theo đơn hàng</h1><div class="stack">
   <div class="sec" style="margin-top:0">Đơn chưa xuất kho (${out.length})</div>
   <div class="group">${out.map(o=>row(o,S.sel,'so')).join('')||'<div class="empty">Không có đơn chờ xuất.</div>'}</div>
   ${out.length?`<div class="hrow"><button class="btn sm" id="soAll">Chọn tất cả</button><button class="btn pri grow" id="soMake" ${S.sel.size?'':'disabled'}>Lập phiếu xuất cho ${S.sel.size} đơn</button></div>`:''}
   <div class="sec">Hàng đổi trả chưa nhập kho (${back.length})</div>
   <div class="group">${back.map(o=>row(o,S.selR,'sr')).join('')||'<div class="empty">Không có hàng trả về chờ nhập.</div>'}</div>
   ${back.length?`<button class="btn pri" id="srMake" ${S.selR.size?'':'disabled'}>Lập phiếu nhập hàng trả lại (${S.selR.size} đơn)</button>`:''}
   <div class="tiny muted">Phiếu xuất lấy SL bán + khuyến mại + hàng đổi. Phiếu nhập trả lại lấy SL trả + hàng đổi thu về.</div></div>`;
  $$('[data-so]').forEach(c=>c.onchange=()=>{c.checked?S.sel.add(c.dataset.so):S.sel.delete(c.dataset.so);render()});
  $$('[data-sr]').forEach(c=>c.onchange=()=>{c.checked?S.selR.add(c.dataset.sr):S.selR.delete(c.dataset.sr);render()});
  const a=$('#soAll');if(a)a.onclick=()=>{out.forEach(o=>S.sel.add(o.id));render()};
  const mk=(ids,type)=>{const os=R.orders.filter(o=>ids.has(o.id));const m=new Map();
    os.forEach(o=>o.lines.forEach(l=>{const q=type==='X'?toNum(l.qty)+giftQ(l)+toNum(l.swap)+toNum(l.bad):toNum(l.ret)+toNum(l.swap);if(!q)return;const r=m.get(l.code)||{code:l.code,name:l.name,unit:l.unit,qtyDoc:0,qty:0,note:''};r.qtyDoc=r3(r.qtyDoc+q);r.qty=r3(r.qty+q);m.set(l.code,r)}));
    const ships=[...new Set(os.map(o=>o.shipId).filter(Boolean).map(staffName))].join(', ');
    R.vdraft=Object.assign(newVoucher(type),{lines:[...m.values()],orderIds:os.map(o=>o.id),kind:type==='N'?'return':'order',person:ships,partner:os.length===1?os[0].custName:'Nhiều khách hàng',
      reason:(type==='X'?'Xuất bán theo đơn ':'Nhập hàng đổi trả theo đơn ')+os.map(o=>o.no).join(', ')});ids.clear();R.tab='vnew';render()};
  const b=$('#soMake');if(b)b.onclick=()=>mk(S.sel,'X');const c=$('#srMake');if(c)c.onclick=()=>mk(S.selR,'N')}

/* ================= IN PHIẾU & EXCEL ================= */
async function saveFile(filename,data){if(!R.dl){toast('Chế độ xem này không tải được file.');return}
  try{await R.dl.save({filename,data});toast('Đã tải '+filename)}catch(e){if(e&&e.code==='declined')return;toast('Không tải được ('+(e&&e.code||'lỗi')+')')}}
function xlsxFile(filename,sheets){if(!window.XLSX){toast('Thư viện Excel đang tải, thử lại sau.');return}const wb=XLSX.utils.book_new();
  for(const s of sheets){const ws=XLSX.utils.aoa_to_sheet(s.rows,{cellDates:true});if(s.cols)ws['!cols']=s.cols.map(w=>({wch:w}));XLSX.utils.book_append_sheet(wb,ws,s.name.slice(0,31))}
  saveFile(filename,new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array',cellDates:true})]))}
const xDate=iso=>{const [y,m,d]=iso.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))};
function voucherHtml(x){const st=ST(),N=x.type==='N';const d=x.date.split('-');const lines=x.lines||[];
  const sumDoc=r3(lines.reduce((s,l)=>s+(l.qtyDoc==null?0:toNum(l.qtyDoc)),0)),sumQ=r3(lines.reduce((s,l)=>s+toNum(l.qty),0));const one=new Set(lines.map(l=>l.unit)).size===1;
  const rows=lines.map((l,i)=>`<tr><td class="c">${i+1}</td><td>${esc(l.name)}</td><td class="c">${esc(l.code)}</td><td class="c">${esc(l.unit)}</td><td class="r">${l.qtyDoc==null?'':fmt(l.qtyDoc)}</td><td class="r">${fmt(l.qty)}</td><td></td><td></td></tr>`).join('')+'<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>'.repeat(Math.max(0,5-lines.length));
  const maker=staffName(x.createdBy);const mk=maker==='Bạn'||maker==='Nhân viên'||maker==='—'?'':maker;
  const sig=N?[['Người lập phiếu',mk],['Người giao hàng',x.person],['Thủ kho',st.keeper],['Kế toán trưởng<br>(Hoặc bộ phận có nhu cầu nhập)',st.chiefAcc]]:[['Người lập phiếu',mk],['Người nhận hàng',x.person],['Thủ kho',st.keeper],['Kế toán trưởng<br>(Hoặc bộ phận có nhu cầu nhập)',st.chiefAcc],['Giám đốc',st.director]];
  return `<section class="page"><table class="hd"><tr><td><b>Đơn vị:</b> ${esc(st.company)}<br><b>Bộ phận:</b> ${esc(st.dept)}${st.address?'<br><b>Địa chỉ:</b> '+esc(st.address):''}</td><td class="c" style="width:46%"><b>Mẫu số ${N?'01 - VT':'02 - VT'}</b><br><i>${esc(st.circular)}</i></td></tr></table>
  <h1>${N?'PHIẾU NHẬP KHO':'PHIẾU XUẤT KHO'}</h1><table class="hd"><tr><td style="width:25%"></td><td class="c"><i>Ngày ${d[2]} tháng ${d[1]} năm ${d[0]}</i><br>Số: <b>${esc(x.no)}</b></td><td style="width:25%">Nợ: ...............<br>Có: ...............</td></tr></table>
  <div class="info">${N?`<p>- Họ và tên người giao: <b>${esc(x.person)}</b>${x.partner?' — Đơn vị: '+esc(x.partner):''}</p><p>- Theo ${esc(x.refDoc||'..........................')} ngày ..... tháng ..... năm ...... của ${esc(x.partner||'..........................')}</p>${x.reason?'<p>- Diễn giải: '+esc(x.reason)+'</p>':''}<p>Nhập tại kho: <b>${esc(x.warehouse||st.whName)}</b> &nbsp; địa điểm: ${esc(st.whPlace||'..........................')}</p>`
   :`<p>- Họ và tên người nhận hàng: <b>${esc(x.person)}</b> &nbsp; Địa chỉ (bộ phận): ${esc(x.dept||x.partner||'..........................')}</p><p>- Lý do xuất kho: ${esc(x.reason||'....................................................')}</p><p>- Xuất tại kho (ngăn lô): <b>${esc(x.warehouse||st.whName)}</b> &nbsp; Địa điểm: ${esc(st.whPlace||'..........................')}</p>`}</div>
  <table class="bd"><thead><tr><th rowspan="2" style="width:6%">STT</th><th rowspan="2">Tên, nhãn hiệu, quy cách, phẩm chất vật tư, dụng cụ, sản phẩm, hàng hóa</th><th rowspan="2" style="width:11%">Mã số</th><th rowspan="2" style="width:8%">Đơn vị tính</th><th colspan="2">Số lượng</th><th rowspan="2" style="width:10%">Đơn giá</th><th rowspan="2" style="width:12%">Thành tiền</th></tr>
  <tr><th style="width:10%">${N?'Theo chứng từ':'Yêu cầu'}</th><th style="width:10%">${N?'Thực nhập':'Thực xuất'}</th></tr><tr class="lt"><th>A</th><th>B</th><th>C</th><th>D</th><th>1</th><th>2</th><th>3</th><th>4</th></tr></thead>
  <tbody>${rows}<tr><td></td><td class="c"><b>Cộng</b></td><td class="c">x</td><td class="c">x</td><td class="r"><b>${one&&sumDoc?fmt(sumDoc):'x'}</b></td><td class="r"><b>${one?fmt(sumQ):'x'}</b></td><td class="c">x</td><td></td></tr></tbody></table>
  <div class="info"><p>- Tổng số tiền (viết bằng chữ): ............................................................................................</p><p>- Số chứng từ gốc kèm theo: ${esc(x.refCount||'....................')}</p></div>
  <p class="r" style="margin:8px 0 2px"><i>Ngày ${d[2]} tháng ${d[1]} năm ${d[0]}</i></p><table class="sg"><tr>${sig.map(([a,b])=>`<td style="width:${100/sig.length}%"><b>${a}</b><br><i>(Ký, họ tên)</i><div class="sp"></div>${esc(b||'')}</td>`).join('')}</tr></table></section>`}
function printVouchers(list){list=(list||[]).filter(Boolean);if(!list.length)return;
  const html=`<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${list.length===1?esc(list[0].no):'Phieu kho'}</title><style>@page{size:A4;margin:12mm 14mm}body{font-family:"Times New Roman",Times,serif;font-size:13px;color:#000;margin:0}.page{page-break-after:always;padding:8px}.page:last-child{page-break-after:auto}h1{text-align:center;font-size:20px;margin:10px 0 2px}table{border-collapse:collapse;width:100%}.hd td{vertical-align:top;padding:2px}.c{text-align:center}.r{text-align:right}.info p{margin:4px 0}.bd th,.bd td{border:1px solid #000;padding:4px 5px}.bd th{text-align:center}.bd .lt th{font-weight:normal;font-style:italic}.sg td{text-align:center;vertical-align:top;padding:4px}.sp{height:70px}.tip{font-family:Arial,sans-serif;background:#fff6d6;border:1px solid #e0c060;padding:8px 12px;margin:8px}@media print{.tip{display:none}}</style></head><body><div class="tip">Nhấn Ctrl+P (Cmd+P trên Mac) để in, khổ A4.</div>${list.map(voucherHtml).join('')}<script>setTimeout(function(){try{window.print()}catch(e){}},400)<\/script></body></html>`;
  saveFile(list.length===1?list[0].no+'.html':'Phieu_kho_'+list.length+'_phieu.html',html)}
function exportMisa(list,f,t){const S=ST();const head=['Ngày hạch toán','Ngày chứng từ','Số chứng từ','Loại','Mã đối tượng','Tên đối tượng','Người giao/nhận','Diễn giải','Mã hàng','Tên hàng','Mã kho','ĐVT','Số lượng','Đơn giá','Thành tiền'];
  const mk=ty=>[head,...list.filter(v=>v.type===ty).flatMap(v=>(v.lines||[]).map(l=>[xDate(v.date),xDate(v.date),v.no,ty==='N'?'Nhập kho':'Xuất kho',v.partnerCode||'',v.partner||'',v.person||'',v.reason||'',l.code,l.name,S.whCode||'',l.unit,toNum(l.qty),'','']))];
  const sh=[];if(list.some(v=>v.type==='N'))sh.push({name:'Nhap kho',rows:mk('N')});if(list.some(v=>v.type==='X'))sh.push({name:'Xuat kho',rows:mk('X')});xlsxFile(`MISA_phieu_kho_${f}_${t}.xlsx`,sh)}

/* ================= QUẢN LÝ: TỔNG QUAN ================= */
/* v41: chi phí AI đọc phiếu trên Tổng quan (chỉ quản lý) */
function viewDash(v){viewDash0(v);try{if(window.vibaAI&&(!R._aiUseAt||Date.now()-R._aiUseAt>300000)){R._aiUseAt=Date.now();window.vibaAI.slipUsage().then(u=>{R._aiUse=u;soon()}).catch(()=>{})}
  const u=R._aiUse;if(!u)return;const ym=today().slice(0,7).replace('-',''),m=(u.months||[]).find(x=>x.month===ym)||{n:0,vnd:0};const pc=Math.min(100,Math.round((m.vnd||0)*100/u.cap));
  const h=v.querySelector('h1');const html=`<div class="card small" id="aiUse" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:8px"><b>🤖 AI đọc phiếu tháng ${ym.slice(4)}/${ym.slice(0,4)}</b><span>${m.n||0} phiếu · <b>${vnd(m.vnd||0)}</b> / ${vnd(u.cap)}</span></div><div style="height:6px;background:var(--line,#e3e8ef);border-radius:4px;margin-top:6px"><div style="height:6px;width:${pc}%;background:${pc>=90?'#d64545':'#1b6aa5'};border-radius:4px"></div></div><div class="tiny muted" style="margin-top:4px">${u.hasKey?'Model '+esc(u.model||'tự chọn')+' · tự dừng khi đạt '+vnd(u.stop)+' (ước tính theo tỷ giá '+fmt(u.fx)+'đ/USD)':'Chưa cài mã Gemini – app đang tự đọc phiếu'}</div></div>`;
  if(h)h.insertAdjacentHTML('afterend',html);else v.insertAdjacentHTML('afterbegin',html)}catch(e){}}
/* v111: Tổng quan – tổng lương ship + sale và % trên doanh thu trước thuế (tháng của kỳ đang xem, tạm tính đến hôm nay) */
function payDash(f,t){const ym=t.slice(0,7);const LS=saleOrdersDone(ym),LP=payOrders(ym);const head='Lương ship + sale tháng '+ym.slice(5)+'/'+ym.slice(0,4);
  if(!LS||!LP)return accCard('ml',head,'Đang tải…','',C_O,'').replace('<div class="card" style="','<div class="card" style="grid-column:1/-1;');
  const preOf=o=>{const ck=custKind(o);let s=0;for(const l of o.lines||[]){if(isFee(l))continue;const a=lineAmt(l);if(!a)continue;const v=l.g?vatOf(l.name,ck.co):0;s+=typeof v==='number'?a/(1+v):a}return s};
  const pre=Math.round(LS.reduce((a,o)=>a+preOf(o),0));
  const SP=shipIds(LP).map(u=>{const p=shipPay(u,ym,LP);p.rv=Math.round(LS.filter(o=>o.shipId===u).reduce((a,o)=>a+preOf(o),0));return p}).filter(p=>p.total||p.worked).sort((a,b)=>b.total-a.total);
  const SA=saleIds().map(u=>salePay(u,ym,LS)).filter(p=>p.total||p.cong).sort((a,b)=>b.total-a.total);
  const tS=SP.reduce((a,p)=>a+p.total,0),tA=SA.reduce((a,p)=>a+p.total,0);const pc=(x,b)=>b?(Math.round(x*1000/b)/10).toLocaleString('vi-VN')+'%':'–';
  const [mf,mt]=ymRange(ym);const upto=mt<today()?mt:today();
  const row=(n,l,r)=>'<div style="display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-top:1px solid var(--line)"><div style="min-width:0"><div style="font-weight:600">'+esc(n)+'</div><div class="tiny muted">Doanh thu '+vnd(r)+'</div></div><div style="text-align:right;white-space:nowrap"><div style="font-weight:700">'+vnd(l)+'</div><div class="tiny" style="font-weight:700;color:'+C_O+'">'+pc(l,r)+'</div></div></div>';const sec=(t,v,p)=>'<div style="display:flex;justify-content:space-between;font-weight:800;margin-top:6px"><span>'+t+'</span><span>'+vnd(v)+' · '+p+'</span></div>';
  return accCard('ml',head,vnd(tS+tA)+'<div style="font-size:13px;font-weight:600;color:var(--muted);margin-top:2px">= '+pc(tS+tA,pre)+' doanh thu trước thuế '+vnd(pre)+'</div><div style="display:flex;flex-wrap:wrap;gap:4px 16px;font-size:14px;font-weight:700;color:var(--fg);margin-top:4px"><span>🚚 Ship '+vnd(tS)+' · '+pc(tS,pre)+'</span><span>🧑‍💼 Sale '+vnd(tA)+' · '+pc(tA,pre)+'</span></div>','trên doanh thu trước thuế '+vnd(pre)+' · 🚚 Ship '+vnd(tS)+' ('+pc(tS,pre)+') · 🧑‍💼 Sale '+vnd(tA)+' ('+pc(tA,pre)+')',C_O,()=>'<div class="tiny muted">Tạm tính '+dm(mf)+'–'+dm(upto)+'. Doanh thu = đơn đã giao trong tháng, đã trừ hàng trả, chưa VAT. Lương ship chưa gồm phí ship ngoài trả ngay. Doanh thu dưới tên = đơn người đó giao (ship) / bán (sale).</div>'+sec('🚚 Ship',tS,pc(tS,pre))+SP.map(p=>row(staffName(p.uid),p.total,p.rv)).join('')+sec('🧑‍💼 Sale',tA,pc(tA,pre))+SA.map(p=>row(staffName(p.uid),p.total,p.rev)).join('')+'<div style="display:flex;justify-content:space-between;font-weight:800;padding-top:8px;border-top:2px solid var(--fg)"><span>Tổng lương</span><span>'+vnd(tS+tA)+' · '+pc(tS+tA,pre)+'</span></div><div class="tiny muted">Chi tiết từng khoản xem ở bảng Lương ship / Lương sale.</div>').replace('<div class="card" style="','<div class="card" style="grid-column:1/-1;')}
/* v120: mục BÁO CÁO BÁN HÀNG riêng cho Quản lý (thanh dưới) – thẻ theo sale dễ nhìn, theo màu sáng/tối; bấm tên sale mở báo cáo đầy đủ */
const SD_CSS='<style id="sdCss">.sd{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;grid-column:1/-1}.sd-hd{padding:14px 16px 12px}.sd-lb{font-size:13px;font-weight:600;color:var(--muted)}.sd-big{font-size:26px;font-weight:800;color:var(--accent);margin-top:2px}.sd-sub{font-size:13px;color:var(--muted)}.sd-cols{display:flex;justify-content:space-between;padding:6px 16px;background:var(--sunk);font-size:11.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.3px}.sd-row{padding:12px 16px;border-top:1px solid var(--line)}.sd-row[data-su]{cursor:pointer}.sd-top{display:flex;align-items:baseline;gap:8px}.sd-nm{flex:1;min-width:0;font-weight:700;font-size:16px;color:var(--fg)}.sd-row .sd-nm{color:var(--accent)}.sd-rv{font-weight:800;font-size:17px;color:var(--fg);white-space:nowrap}.sd-rv i{font-style:normal;font-weight:600;font-size:12px;color:var(--muted);margin-left:6px}.sd-chev{color:var(--muted);font-size:18px}.sd-bar{height:5px;border-radius:3px;background:var(--sunk);margin:7px 0 6px}.sd-bar span{display:block;height:100%;border-radius:3px;background:var(--accent)}.sd-meta{font-size:12.5px;color:var(--muted)}.sd-sts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}.sd-st{background:var(--sunk);border-radius:10px;padding:6px 10px;min-width:0}.sd-st span{display:block;font-size:11.5px;color:var(--muted)}.sd-st b{font-size:15px;color:var(--fg)}.sd-st b.g{color:var(--good)}.sd-st small{display:block;font-size:11px;color:var(--muted)}.sd-un .sd-nm{color:var(--orange)!important}.sd-un .sd-bar span{background:var(--orange)}.sd-tot{padding:12px 16px;border-top:2px solid var(--accent);background:var(--accent-soft)}.sd-tot .sd-st{background:var(--card)}.sd-tot .sd-meta{margin-top:8px}.sd-note{font-size:12px;color:var(--muted);padding:10px 16px 14px}</style>';
function saleDash(f,t){const all=ordersIn(f,t);if(!all)return'<div class="empty">Đang tải dữ liệu…</div>';const LV=all.filter(o=>o.status!=='cancel');if(!LV.length)return'<div class="empty">Chưa có đơn hàng trong kỳ.</div>';
  const isS=u=>{if(!u)return false;const s=R.staff.get(u);return !!s&&(s.role==='sale'||s.role==='admin')};const key=o=>{const u=saleOf(o);return isS(u)?u:''};
  const amt=o=>Math.min(orderTotal(o),toNum(o.paidAmount)||orderTotal(o));const inP=d=>d>=f&&d<=t;
  const PA=R.orders.filter(o=>o.status!=='cancel'&&o.paid&&inP(payDay(o)));const M=new Map();
  const get=u=>{let r=M.get(u);if(!r){r={u,n:0,own:0,ps:0,done:0,rev:0,qty:0,pay:0,old:0,cash:0,ck:0};M.set(u,r)}return r};
  LV.forEach(o=>{const r=get(key(o));r.n++;if(r.u&&o.saleId===r.u)r.own++;else r.ps++;if(o.status==='done')r.done++;r.rev+=orderTotal(o);r.qty+=(o.lines||[]).filter(l=>!isFee(l)).reduce((x,l)=>x+toNum(l.qty),0)});
  PA.forEach(o=>{const r=get(key(o));const m=amt(o);r.pay+=m;if(!inP(o.date))r.old+=m;if(o.payMethod==='cash')r.cash+=m;else r.ck+=m});
  const rows=[...M.values()].filter(r=>r.u).sort((x,y)=>y.rev-x.rev||y.n-x.n),un=M.get('');const T={n:0,rev:0,qty:0,pay:0,cash:0,ck:0};[...M.values()].forEach(r=>{for(const k in T)T[k]+=r[k]});
  const num=n=>Math.round(n).toLocaleString('vi-VN');const mx=Math.max(1,...[...M.values()].map(r=>r.rev));const pc=v=>T.rev>0?Math.round(v/T.rev*100)+'%':'';
  const st=(l,v,c,sm)=>`<div class="sd-st"><span>${l}</span><b${c?' class="'+c+'"':''}>${v}</b>${sm?'<small>'+sm+'</small>':''}</div>`;
  const sts=r=>`<div class="sd-sts">${st('Đơn',r.n)}${st('Đã thu',r.pay?num(r.pay):'–',r.pay?'g':'',r.old?'nợ cũ '+num(r.old):'')}${st('SL bán',fmt(r3(r.qty)))}</div>`;
  const row=r=>`<div class="sd-row${r.u?'':' sd-un'}"${r.u?` data-su="${esc(r.u)}"`:''}><div class="sd-top"><div class="sd-nm">${r.u?esc(staffName(r.u)):'Sale công ty'}</div><div class="sd-rv">${num(r.rev)}<i>${pc(r.rev)}</i></div>${r.u?'<span class="sd-chev">›</span>':''}</div><div class="sd-bar"><span style="width:${Math.max(0,Math.round(r.rev/mx*100))}%"></span></div><div class="sd-meta">${r.u?r.own+' sale lên · '+r.ps+' phát sinh':'khách chưa gán sale'} · ${r.done}/${r.n} đã giao</div>${sts(r)}</div>`;
  const list=rows.concat(un?[un]:[]);
  return SD_CSS+`<div class="sd"><div class="sd-hd"><div class="sd-lb">Doanh số theo sale · ${f===t?(f===today()?'Hôm nay':dm(f)):dm(f)+' – '+dm(t)}</div><div class="sd-big">${vnd(T.rev)}</div><div class="sd-sub">${rows.length} sale · ${T.n} đơn · Thu ${num(T.pay)} · SL ${fmt(r3(T.qty))}</div></div>
  <div class="sd-cols"><span>Sale</span><span>Doanh số · tỷ trọng</span></div>${list.map(row).join('')}
  <div class="sd-tot"><div class="sd-top"><div class="sd-nm">Tổng cộng</div><div class="sd-rv">${num(T.rev)}</div></div>${sts(T)}<div class="sd-meta">Tiền mặt ${num(T.cash)} · Chuyển khoản ${num(T.ck)}</div></div>
  <div class="sd-note">Bấm tên sale để mở báo cáo đầy đủ. % là tỷ trọng doanh số của sale trên tổng doanh số kỳ. Đơn phát sinh do ship tạo tính cho sale phụ trách khách. Đã thu tính theo ngày thu tiền (gồm thu nợ đơn cũ).</div></div>`}
/* v121: CHỐT CA BÁN HÀNG – ca ngày D = đơn lên từ giờ chốt (mặc định 17:00) ngày làm việc trước → giờ chốt ngày D; ngày nghỉ gộp vào ca sau; chỉ tính doanh số đơn lên (trừ đơn huỷ). config/shift {cut,off:[thứ 0=CN..6],kpi:{uid:số}} */
const SHC=()=>{const c=R.shiftCfg||{};return{cut:/^\d\d:\d\d$/.test(c.cut||'')?c.cut:'17:00',off:Array.isArray(c.off)?c.off.map(Number):[],kpi:c.kpi||{},kpiM:c.kpiM||{}}};
function shWork(ym){const y=+ym.slice(0,4),m=+ym.slice(5,7);const n=new Date(Date.UTC(y,m,0)).getUTCDate();let c=0;for(let d=1;d<=n;d++)if(!shOff(ym+'-'+String(d).padStart(2,'0')))c++;return c||1}
const shKpi=(u,D)=>{const S=SHC();const m=toNum(S.kpiM[u]);return m?Math.round(m/shDim(D.slice(0,7))):toNum(S.kpi[u])};const shDim=ym=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7),0)).getUTCDate();const shDummy=()=>{};
function shMonth(ym){const M=new Map();R.orders.forEach(o=>{if(o.status==='cancel')return;const D=shDayOf(shT(o));if(D.slice(0,7)!==ym)return;const u0=saleOf(o),u=shIsS(u0)?u0:'';M.set(u,(M.get(u)||0)+orderTotal(o))});return M}
function shMonHtml(u,D){const S=SHC();const km=toNum(S.kpiM[u]);if(!km)return'';const ym=D.slice(0,7);const v=shMonth(ym).get(u)||0;const p=Math.round(v/km*100);return `<div class="sh-kp" style="margin-top:8px"><span>Tháng ${ym.slice(5)}: lũy kế <b>${shNum(v)}</b> / ${shNum(km)}</span><span><b style="color:${p>=100?'var(--good)':'var(--fg)'}">${p}%</b></span></div><div class="sh-pg" style="height:6px;margin-top:4px"><span style="width:${Math.min(100,p)}%"></span></div>`}
const shWd=iso=>new Date(iso+'T00:00:00Z').getUTCDay();const shOff=iso=>{const o=SHC().off;return o.length<7&&o.includes(shWd(iso))};
const shAt=(iso,hm)=>Date.parse(iso+'T'+hm+':00+07:00');
function shDayOf(ms){const S=SHC();const d=new Date(ms+7*36e5).toISOString();let iso=d.slice(0,10);if(d.slice(11,16)>=S.cut)iso=isoAdd(iso,1);for(let i=0;i<8&&shOff(iso);i++)iso=isoAdd(iso,1);return iso}
function shPrevDay(D){let p=isoAdd(D,-1);for(let i=0;i<8&&shOff(p);i++)p=isoAdd(p,-1);return p}
const shStart=D=>shAt(shPrevDay(D),SHC().cut),shEnd=D=>shAt(D,SHC().cut);
const shNow=()=>shDayOf(Date.now());const shCur=()=>R.per&&R.per.caD&&R.per.caD<shNow()?R.per.caD:shNow();
const shT=o=>toNum(o.createdAt)||shAt(o.date||today(),'12:00');
function shOrders(D){return R.orders.filter(o=>o.status!=='cancel'&&shDayOf(shT(o))===D)}
const shIsS=u=>{if(!u)return false;const s=R.staff.get(u);return !!s&&(s.role==='sale'||s.role==='admin')};
function shAgg(D,until){const M=new Map();const e7=shAt(D,'07:00');shOrders(D).forEach(o=>{const t=shT(o);if(until&&t>until)return;const u0=saleOf(o),u=shIsS(u0)?u0:'';let r=M.get(u);if(!r){r={u,n:0,rev:0,e:0,er:0,d:0,dr:0};M.set(u,r)}const v=orderTotal(o);r.n++;r.rev+=v;if(t<e7){r.e++;r.er+=v}else{r.d++;r.dr+=v}});return M}
const shNum=n=>Math.round(n).toLocaleString('vi-VN');const shLbl=D=>wdName(D)+' '+dm(D);
const shHm=(D,pre)=>SHC().cut+' '+(pre?wdName(D).toLowerCase()+' ':'')+dm(D);
function shLeft(D){const ms=shEnd(D)-Date.now();if(ms<=0)return'';const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h>=12?'':(h?h+' giờ ':'')+m+' phút'}
const SH_CSS='<style id="shCss">.sh{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;grid-column:1/-1}.sh-cur{background:linear-gradient(135deg,var(--accent-soft),var(--card));border-color:var(--accent)}.sh-ok{background:var(--good-soft);border-color:var(--good)}.sh-h{display:flex;justify-content:space-between;align-items:center;gap:8px}.sh-lb{font-size:13px;font-weight:700;color:var(--muted)}.sh-ok .sh-lb{color:var(--good)}.sh-pill{font-size:12px;font-weight:700;padding:3px 9px;border-radius:20px;background:var(--warn-soft);color:var(--warn);white-space:nowrap}.sh-pill.g{background:var(--good-soft);color:var(--good)}.sh-tm{font-size:12.5px;color:var(--muted);margin-top:2px}.sh-big{font-size:26px;font-weight:800;color:var(--accent);margin-top:8px}.sh-ok .sh-big{font-size:20px;color:var(--fg);margin-top:4px}.sh-sub{font-size:12.5px;color:var(--muted)}.sh-pg{height:10px;border-radius:6px;background:var(--sunk);margin:10px 0 4px;overflow:hidden}.sh-pg span{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--good))}.sh-kp{display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted)}.sh-kp b{color:var(--fg)}.sh-sp{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.sh-bx{background:var(--sunk);border-radius:12px;padding:8px 10px;min-width:0}.sh-bx span{display:block;font-size:11.5px;color:var(--muted)}.sh-bx b{font-size:16px;color:var(--fg)}.sh-bx small{display:block;font-size:11.5px;color:var(--muted)}.sh-row{padding:11px 0;border-top:1px solid var(--line)}.sh-row[data-su]{cursor:pointer}.sh-rt{display:flex;align-items:baseline;gap:6px}.sh-rn{flex:1;min-width:0;font-weight:700;color:var(--accent);font-size:15px}.sh-un .sh-rn{color:var(--orange)}.sh-rv{font-weight:800;font-size:16px;color:var(--fg);white-space:nowrap}.sh-rv i{font-style:normal;font-size:11.5px;color:var(--muted);margin-left:5px;font-weight:600}.sh-rm{font-size:12px;color:var(--muted);margin-top:3px}.sh-b2{display:flex;height:6px;border-radius:3px;overflow:hidden;background:var(--sunk);margin-top:6px}.sh-b2 .e{background:#8b7cf6}.sh-b2 .d{background:var(--accent)}.sh-lg{display:flex;gap:12px;font-size:11.5px;color:var(--muted);margin:10px 0 2px}.sh-lg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:4px;vertical-align:-1px}.sh-note{font-size:12px;color:var(--muted);margin-top:8px}</style>';
function shKpiHtml(rev,k){if(!k)return'<div class="sh-kp" style="margin-top:8px"><span>Chưa đặt KPI</span><span>Quản lý đặt trong Cài đặt</span></div>';const p=Math.round(rev/k*100);return `<div class="sh-pg"><span style="width:${Math.min(100,p)}%"></span></div><div class="sh-kp"><span>KPI ca <b>${shNum(k)}</b></span><span><b style="color:${p>=100?'var(--good)':'var(--fg)'}">${p}%</b>${p>=100?' · vượt '+shNum(rev-k):' · còn '+shNum(k-rev)}</span></div>`}
function shRank(M,uid){const L=[...M.values()].filter(r=>r.u).sort((x,y)=>y.rev-x.rev);const i=L.findIndex(r=>r.u===uid);return i<0?'':'thứ hạng '+(i+1)+'/'+L.length+' sale'}
/* v130: THẺ HOA HỒNG (chế độ Ca) – đã giao (chắc chắn) + chờ giao (tạm tính) = tổng đơn đã lên; nút Ca này / Tháng */
window.vibaHH=k=>{R.ui.hh=k;render()};
const HH_CSS='<style id="hhCss">.hh{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;grid-column:1/-1}.hh-hd{display:flex;justify-content:space-between;align-items:center;gap:8px}.hh-tt{font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase}.hh-tg{display:flex;background:var(--sunk);border-radius:10px;padding:2px;flex:none}.hh-tg button{font:inherit;font-size:12px;padding:5px 10px;border-radius:8px;color:var(--muted);font-weight:600;background:none;border:0;min-height:0;cursor:pointer}.hh-tg button.on{background:var(--card);color:var(--accent)}.hh-am{display:flex;align-items:baseline;gap:8px;margin-top:10px;flex-wrap:wrap}.hh-g{font-size:28px;font-weight:800;color:var(--good)}.hh-p{font-size:15px;font-weight:700;color:var(--warn)}.hh-c{font-size:12px;color:var(--muted);margin-top:2px}.hh-sb{display:flex;height:10px;border-radius:6px;overflow:hidden;background:var(--sunk);margin:12px 0 6px}.hh-sb .x{background:var(--good)}.hh-sb .y{background:var(--warn);opacity:.85}.hh-lg{display:flex;justify-content:space-between;font-size:11.5px;color:var(--muted)}.hh-lg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}.hh-t{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px}.hh-t th{font-size:11.5px;color:var(--muted);font-weight:600;text-align:right;padding:6px 0;border-bottom:1px solid var(--line);background:none}.hh-t th:first-child,.hh-t td:first-child{text-align:left}.hh-t td{text-align:right;padding:8px 0;border-bottom:1px solid var(--line);font-variant-numeric:tabular-nums;color:var(--fg)}.hh-t tr:last-child td{border-bottom:0;font-weight:800}.hh-f{font-size:11.5px;color:var(--muted);margin-top:10px;line-height:1.5}</style>';
function shHH(uid){const D=shCur(),ym=D.slice(0,7),isM=R.ui.hh==='m';const mine=L=>L.filter(o=>saleOf(o)===uid);let d,p,lbl,foot,tl;
  if(!isM){const L=mine(shOrders(D));d=L.filter(o=>o.status==='done');p=L.filter(o=>o.status!=='done');lbl='Ca '+dm(D);tl='Tổng đơn đã lên';foot='Tính trên '+L.length+' đơn lên trong ca này. Đơn huỷ/trả sẽ bị trừ.'}
  else{const LD=saleOrdersDone(ym);if(!LD)return HH_CSS+'<div class="hh"><div class="hh-tt">💰 Hoa hồng</div><div class="empty">Đang tải…</div></div>';d=mine(LD);p=mine(R.orders.filter(o=>o.status!=='cancel'&&o.status!=='done'&&String(o.date||'').slice(0,7)===ym));lbl='Tháng '+ym.slice(5);tl='Tổng cộng';foot='Đã giao = hoa hồng thật tính lương tháng. Chờ giao = đơn đã lên trong tháng chưa giao xong.'}
  const A=salePay(uid,ym,d),B=salePay(uid,ym,p);const dc=A.comm,pc=B.comm,pct=dc+pc>0?Math.round(dc/(dc+pc)*100):0;const n0=x=>Math.round(x).toLocaleString('vi-VN');const rate=String(toNum(ST().saleComm)).replace('.',',');
  return HH_CSS+`<div class="hh"><div class="hh-hd"><span class="hh-tt">💰 Hoa hồng · ${lbl}</span><div class="hh-tg"><button class="${isM?'':'on'}" onclick="vibaHH('ca')">Ca này</button><button class="${isM?'on':''}" onclick="vibaHH('m')">Tháng ${ym.slice(5)}</button></div></div>
   <div class="hh-am"><span class="hh-g">${n0(dc)}đ</span><span class="hh-p">+ ${n0(pc)}đ chờ giao</span></div><div class="hh-c">Đã chắc chắn (đơn đã giao) · phần vàng cộng thêm khi ship giao xong</div>
   <div class="hh-sb"><span class="x" style="width:${pct}%"></span><span class="y" style="width:${dc+pc>0?100-pct:0}%"></span></div><div class="hh-lg"><span><i style="background:var(--good)"></i>Đã giao ${d.length} đơn</span><span><i style="background:var(--warn)"></i>Chờ giao ${p.length} đơn</span></div>
   <table class="hh-t"><tr><th></th><th>Doanh số trước thuế</th><th>Hoa hồng ${rate}%</th></tr><tr><td>✅ Đã giao</td><td>${n0(A.rev)}</td><td style="color:var(--good)">${n0(dc)}</td></tr><tr><td>⏳ Chờ giao</td><td>${n0(B.rev)}</td><td style="color:var(--warn)">${n0(pc)}</td></tr><tr><td>${tl}</td><td>${n0(A.rev+B.rev)}</td><td>${n0(dc+pc)}</td></tr></table>
   <div class="hh-f">${foot}</div></div>`}
function shSaleCards(uid){const D=shCur(),now=shNow(),isNow=D===now;const M=shAgg(D);const r=M.get(uid)||{n:0,rev:0,e:0,er:0,d:0,dr:0};const k=shKpi(uid,D);let h=SH_CSS;
  if(isNow){const P=shPrevDay(D);if(Date.now()-shEnd(P)<15*36e5){const MP=shAgg(P);const rp=MP.get(uid)||{n:0,rev:0};h+=`<div class="sh sh-ok"><div class="sh-lb">✅ Đã chốt ca ${shLbl(P)} lúc ${SHC().cut}</div><div class="sh-big">${vnd(rp.rev)} · ${rp.n} đơn</div><div class="sh-sub">${k?'Đạt <b style="color:var(--good)">'+Math.round(rp.rev/k*100)+'% KPI</b> · ':''}${shRank(MP,uid)}</div></div>`}}
  let cmp='';if(isNow){const P=shPrevDay(D);const el=Date.now()-shStart(D);const pv=(shAgg(P,shStart(P)+el).get(uid)||{rev:0}).rev;if(pv>0){const d=Math.round((r.rev-pv)/pv*100);cmp=' · so với ca trước cùng giờ '+(d>=0?'▲ ':'▼ ')+Math.abs(d)+'%'}}
  const left=isNow?shLeft(D):'';
  h+=`<div class="sh sh-cur"><div class="sh-h"><div class="sh-lb">🕔 Ca bán hàng ${shLbl(D)}</div>${isNow?(left?`<span class="sh-pill">⏳ còn ${left}</span>`:'<span class="sh-pill g">● đang mở</span>'):'<span class="sh-pill g">✅ đã chốt</span>'}</div>
   <div class="sh-tm">Từ ${shHm(shPrevDay(D),1)} → chốt ${shHm(D,1)}</div><div class="sh-big">${vnd(r.rev)}</div><div class="sh-sub">${r.n} đơn${(()=>{const dd=shOrders(D).filter(o=>saleOf(o)===uid&&o.status==='done').length;return ' · '+dd+' đã giao · '+(r.n-dd)+' chờ giao'})()}${cmp}${isNow?'':' · '+shRank(M,uid)}</div>${shKpiHtml(r.rev,k)}${shMonHtml(uid,D)}
   <div class="sh-note">Doanh số ca = tổng tiền các đơn lên trong ca (không chờ giao xong), đã trừ đơn huỷ. ${isNow?'Đơn lên sau '+SHC().cut+' tính cho ca ngày làm việc kế tiếp.':''}</div></div>`;return h}
function shDash(){const D=shCur(),isNow=D===shNow();const M=shAgg(D);const rows=[...M.values()].filter(r=>r.u).sort((x,y)=>y.rev-x.rev||y.n-x.n),un=M.get('');const list=rows.concat(un?[un]:[]);
  if(!list.length)return SH_CSS+`<div class="sh"><div class="sh-lb">🕔 Ca ${shLbl(D)} · ${shHm(shPrevDay(D))} → ${shHm(D)}</div><div class="empty">Chưa có đơn nào trong ca.</div></div>`;
  const T=list.reduce((s,r)=>({n:s.n+r.n,rev:s.rev+r.rev,e:s.e+r.e,er:s.er+r.er}),{n:0,rev:0,e:0,er:0});const mx=Math.max(1,...list.map(r=>r.rev));const K=SHC().kpi;const left=isNow?shLeft(D):'';
  const row=r=>{const k=r.u?shKpi(r.u,D):0;return `<div class="sh-row${r.u?'':' sh-un'}"${r.u?` data-su="${esc(r.u)}"`:''}><div class="sh-rt"><div class="sh-rn">${r.u?esc(staffName(r.u)):'Sale công ty'}</div><div class="sh-rv">${shNum(r.rev)}<i>${T.rev>0?Math.round(r.rev/T.rev*100)+'%':''}</i></div>${r.u?'<span style="color:var(--muted)">›</span>':''}</div><div class="sh-b2"><span class="d" style="width:${(r.rev/mx*100).toFixed(1)}%"></span></div><div class="sh-rm">${r.n} đơn${k?' · <b style="color:'+(r.rev>=k?'var(--good)':'var(--fg)')+'">KPI '+Math.round(r.rev/k*100)+'%</b>':''}</div></div>`};
  return SH_CSS+`<div class="sh"><div class="sh-lb">🕔 Ca ${shLbl(D)} · ${shHm(shPrevDay(D))} → ${shHm(D)}</div><div class="sh-big" style="margin-top:4px">${vnd(T.rev)}</div><div class="sh-sub">${rows.length} sale · ${T.n} đơn · ${isNow?(left?'còn '+left+' chốt ca':'đang mở'):'đã chốt'}</div>
${list.map(row).join('')}
   <div class="sh-note">Doanh số ca = đơn lên trong ca, đã trừ đơn huỷ. Bấm tên sale để xem báo cáo của sale. Giờ chốt, ngày nghỉ, KPI tháng: Cài đặt › Ca bán hàng.</div></div>`}
function shChip(){const D=shNow();return `<div style="margin:2px 0 8px"><span style="display:inline-block;font-size:12.5px;font-weight:700;padding:5px 11px;border-radius:20px;background:var(--accent-soft);color:var(--accent)">🕔 Đơn này tính vào ca ${shLbl(D)}</span></div>`}
function shEditor(box,ro){if(!box)return;const S=SHC();const WDL=['CN','T2','T3','T4','T5','T6','T7'];const sales=[...R.staff.entries()].filter(([u,s])=>s&&s.role==='sale'&&s.active!==false).sort((x,y)=>String(x[1].name).localeCompare(String(y[1].name),'vi'));
  box.innerHTML=`<div class="card"><div class="tiny muted">Ca ngày D gồm các đơn lên từ giờ chốt ngày làm việc trước đến giờ chốt ngày D. Đơn lên vào ngày nghỉ tính cho ca ngày làm việc kế tiếp. Chỉ tính doanh số đơn lên (trừ đơn huỷ).</div>
   <label class="f" style="margin-top:10px">Giờ chốt ca hằng ngày<input type="time" id="shCut" value="${S.cut}" ${ro?'disabled':''}></label>
   <div class="tiny muted" style="margin-top:10px">Ngày nghỉ (gộp vào ca sau)</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${[1,2,3,4,5,6,0].map(i=>`<label style="display:flex;align-items:center;gap:4px;padding:6px 10px;border:1px solid var(--line);border-radius:10px;font-size:14px"><input type="checkbox" data-shoff="${i}" ${S.off.includes(i)?'checked':''} ${ro?'disabled':''}>${WDL[i]}</label>`).join('')}</div>
   <div class="tiny muted" style="margin-top:12px">KPI doanh số tháng (để trống = chưa đặt). KPI mỗi ca = KPI tháng ÷ số ngày của tháng (tháng này ${shDim(shNow().slice(0,7))} ngày).</div>${sales.map(([u,s])=>`<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px"><span style="min-width:0">${esc(s.name||staffName(u))}${R.orders.some(o=>saleOf(o)===u)?'':' <span class="tiny muted">(tài khoản chưa có đơn)</span>'}${S.kpiM[u]?'<div class="tiny muted">≈ '+shNum(shKpi(u,shNow()))+' / ca</div>':''}</span><input data-shk="${esc(u)}" inputmode="numeric" value="${S.kpiM[u]?shNum(S.kpiM[u]):''}" placeholder="vd 700.000.000" style="width:160px;min-height:38px;text-align:right" ${ro?'readonly':''}></div>`).join('')||'<div class="tiny muted">Chưa có tài khoản sale.</div>'}
   <div id="shEm"></div>${ro?'':'<button class="btn block pri" id="shSave" style="margin-top:10px">Lưu ca bán hàng</button>'}</div>`;
  const b=box.querySelector('#shSave');if(b)b.onclick=async()=>{const cut=box.querySelector('#shCut').value||'17:00';const off=[...box.querySelectorAll('[data-shoff]')].filter(x=>x.checked).map(x=>+x.dataset.shoff);if(off.length>=7){box.querySelector('#shEm').innerHTML='<div class="alert r">Phải có ít nhất 1 ngày làm việc.</div>';return}
    const kpiM={};box.querySelectorAll('[data-shk]').forEach(x=>{const v=Math.round(Number(String(x.value).replace(/[^0-9]/g,''))||0);if(v>0)kpiM[x.dataset.shk]=v});
    try{await R.db.doc('config/shift').set({cut,off,kpi:{},kpiM,updatedAt:Date.now(),by:R.uid});R.shiftCfg={cut,off,kpi:{},kpiM};toast('Đã lưu ca bán hàng');shEditor(box,ro)}catch(e){box.querySelector('#shEm').innerHTML='<div class="alert r">Không lưu được: '+esc(e.message||e.code||'')+'</div>'}}}
/* v141: DOANH THU THEO NGÀY GIAO (dồn tích, quyết định 20/11/2026) – chỉ đơn Đã giao, theo ngày giao thực tế (doneAt); đã trừ hàng trả (lineAmt); Hỗ trợ/Đổi lỗi/Tặng 0đ; đơn huỷ không tính. Ca 17h/KPI giữ nguyên theo giờ lên đơn. */
const dtPaid=o=>o.paid?Math.min(orderTotal(o),toNum(o.paidAmount)||orderTotal(o)):0;
function dtPre(o){const ck=custKind(o);let s=0;for(const l of o.lines||[]){const a=lineAmt(l);if(!a)continue;if(isFee(l)){s+=a;continue}const v=l.g?vatOf(l.name,ck.co):0;s+=typeof v==='number'?a/(1+v):a}return s}
const dtRet=o=>(o.lines||[]).reduce((s,l)=>s+Math.round(Math.min(toNum(l.ret),toNum(l.qty))*unitNet(l)),0);
function dtAgg(L){const T={n:0,gross:0,pre:0,ret:0,paid:0,cash:0,ck:0};for(const o of L){T.n++;const g=orderTotal(o);T.gross+=g;T.pre+=dtPre(o);T.ret+=dtRet(o);const p=dtPaid(o);T.paid+=p;if(p){if(o.payMethod==='cash')T.cash+=p;else T.ck+=p}}T.pre=Math.round(T.pre);return T}
const DT_CSS='<style id="dtCss">.dt-hero{background:linear-gradient(135deg,#1f8a52,#2aa866);color:#fff;border-radius:16px;padding:14px 16px;grid-column:1/-1}.dt-hero .l{font-size:13px;font-weight:600;opacity:.92}.dt-hero .v{font-size:28px;font-weight:800;margin:2px 0}.dt-hero .s{font-size:13px;opacity:.95}.dt-g{display:grid;grid-template-columns:1fr 1fr;gap:8px;grid-column:1/-1}.dt-k{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 12px;min-width:0}.dt-k span{display:block;font-size:12.5px;color:var(--muted);font-weight:600}.dt-k b{display:block;font-size:20px;color:var(--fg);margin:2px 0}.dt-k small{display:block;font-size:11.5px;color:var(--muted)}.dt-pend{grid-column:1/-1;border:1.5px dashed var(--line);background:var(--sunk);border-radius:14px;padding:11px 14px}.dt-pend .r{display:flex;justify-content:space-between;gap:8px;font-size:14px;margin-top:3px}.dt-bars{display:flex;align-items:flex-end;gap:2px;height:100px;margin-top:6px}.dt-bars i{flex:1;background:#9fd3b5;border-radius:3px 3px 0 0;min-height:2px}.dt-bars i.t{background:#2aa866}.dt-note{grid-column:1/-1;background:var(--accent-soft);color:var(--fg);border-radius:12px;padding:10px 12px;font-size:12.5px;line-height:1.45}</style>';
function dtSales(L){const isS=u=>{if(!u)return false;const s=R.staff.get(u);return !!s&&(s.role==='sale'||s.role==='admin')};const M=new Map();
  for(const o of L){const u0=saleOf(o),u=isS(u0)?u0:'';let r=M.get(u);if(!r){r={u,L:[]};M.set(u,r)}r.L.push(o)}
  return [...M.values()].map(r=>Object.assign(r,dtAgg(r.L)))}
function dtDash(f,t){try{return dtDash0(f,t)}catch(e){console.error(e);return'<div class="alert r">Lỗi báo cáo doanh thu: '+esc(e.message||String(e))+'</div>'}}
function dtDash0(f,t){const L=doneIn(f,t);if(!L)return'<div class="empty">Đang tải dữ liệu…</div>';
  const one=f===t,isT=one&&f===today();const upto=t>today()?today():t;const kyL=isT?'Hôm nay '+dm(f):one?wdName(f)+' '+dm(f):dm(f)+' – '+dm(upto);
  const T=dtAgg(L),num=n=>Math.round(n).toLocaleString('vi-VN'),inP=d=>d>=f&&d<=t;
  const nCan=f>=windowStart()?R.orders.filter(o=>o.status==='cancel'&&o.cancelAt&&inP(isoOf(new Date(toNum(o.cancelAt))))).length:0;
  const LO=ordersIn(f,t);const PD=LO?LO.filter(o=>o.status!=='cancel'&&o.status!=='done'):null;const pdSum=PD?PD.reduce((a,o)=>a+orderTotal(o),0):0;
  let h=DT_CSS+`<div class="dt-hero"><div class="l">Doanh thu đã giao (gồm thuế) · ${kyL}</div><div class="v">${vnd(T.gross)}</div><div class="s">Chưa thuế: <b>${vnd(T.pre)}</b> · Thuế GTGT: ${vnd(T.gross-T.pre)}</div></div>`;
  if(R.per.p==='month'&&!one){const n=+upto.slice(8,10),pf=isoOf(new Date(+f.slice(0,4),+f.slice(5,7)-2,1));const [,pl]=ymRange(pf.slice(0,7));const pt=isoAdd(pf,n-1)>pl?pl:isoAdd(pf,n-1);const PL=doneIn(pf,pt);
    if(PL&&PL.length&&new Set(PL.map(doneDay)).size>=Math.ceil(n*0.7)){const pv=dtAgg(PL).gross;const d=pv?Math.round((T.gross-pv)/pv*1000)/10:0;h=h.replace('</div></div>',`</div><div class="s" style="margin-top:2px">Cùng kỳ tháng ${pf.slice(5,7)} (${dm(pf)}–${dm(pt)}): ${vnd(pv)} · <b>${d>=0?'▲ +':'▼ '}${String(d).replace('.',',')}%</b></div></div>`)}}
  h+=`<div class="dt-g"><div class="dt-k"><span>Đơn đã giao</span><b>${T.n}</b><small>${nCan?'không tính '+nCan+' đơn huỷ':'không tính đơn huỷ'}</small></div><div class="dt-k"><span>Hàng khách trả</span><b style="color:${T.ret?C_R:'var(--fg)'}">${T.ret?'−'+num(T.ret):'0'}</b><small>đã trừ vào doanh thu</small></div><div class="dt-k"><span>Đã thu tiền</span><b style="color:${C_G}">${num(T.paid)}</b><small>TM ${num(T.cash)} · CK ${num(T.ck)}</small></div><div class="dt-k"><span>Bán chịu (công nợ)</span><b style="color:${C_O}">${num(T.gross-T.paid)}</b><small>khách trả sau</small></div></div>`;
  if(PD)h+=`<div class="dt-pend"><b style="font-size:14px">📦 Đơn lên ${isT?'hôm nay':one?'ngày '+dm(f):'trong kỳ'} – chưa giao</b><div class="r"><span>${PD.length} đơn chờ / đang giao</span><b>${vnd(pdSum)}</b></div><div class="tiny muted" style="margin-top:3px">Chưa tính doanh thu · sẽ vào doanh thu ngày giao thực tế</div></div>`;
  if(!one){const D=new Map();for(const o of L){const d=doneDay(o);const r=D.get(d)||{n:0,g:0};r.n++;r.g+=orderTotal(o);D.set(d,r)}const days=[...D.keys()].sort();const mx=Math.max(1,...days.map(d=>D.get(d).g));let lk=0;const cum=new Map();days.forEach(d=>{lk+=D.get(d).g;cum.set(d,lk)});
    h+=`<div class="sd"><div class="sd-hd"><div class="sd-lb">Doanh thu từng ngày giao · ${days.length} ngày</div><div class="dt-bars">${days.map(d=>`<i class="${d===today()?'t':''}" style="height:${Math.round(D.get(d).g/mx*100)}%" title="${dm(d)}"></i>`).join('')}</div>${days.length?`<div style="display:flex;justify-content:space-between" class="tiny muted"><span>${dm(days[0])}</span><span>${dm(days[days.length-1])}</span></div>`:''}</div>
     <div class="tw" style="margin:0"><table><thead><tr><th>Ngày giao</th><th class="n">Đơn</th><th class="n">Doanh thu</th><th class="n">Lũy kế</th></tr></thead><tbody>${days.slice().reverse().map(d=>`<tr><td>${wdName(d).replace('Thứ ','T').replace('Chủ nhật','CN')} ${dm(d)}</td><td class="n">${D.get(d).n}</td><td class="n">${num(D.get(d).g)}</td><td class="n muted">${num(cum.get(d))}</td></tr>`).join('')}</tbody></table></div></div>`}
  const S=dtSales(L).sort((a,b)=>(a.u?0:1)-(b.u?0:1)||b.gross-a.gross);const mx2=Math.max(1,...S.map(r=>r.gross));
  h+=`<div class="sd"><div class="sd-cols"><span>Theo sale</span><span>Doanh thu đã giao · tỷ trọng</span></div>${S.map(r=>`<div class="sd-row${r.u?'':' sd-un'}"${r.u?` data-su="${esc(r.u)}"`:''}><div class="sd-top"><div class="sd-nm">${r.u?esc(staffName(r.u)):'Sale công ty'}</div><div class="sd-rv">${num(r.gross)}<i>${T.gross>0?Math.round(r.gross/T.gross*100)+'%':''}</i></div>${r.u?'<span class="sd-chev">›</span>':''}</div><div class="sd-bar"><span style="width:${Math.round(r.gross/mx2*100)}%"></span></div><div class="sd-meta">${r.n} đơn đã giao · chưa thuế ${num(r.pre)} · đã thu ${num(r.paid)}${r.u?'':' · khách chưa gán sale'}</div></div>`).join('')||'<div class="empty">Chưa có đơn nào giao xong trong kỳ.</div>'}
   <div class="sd-tot"><div class="sd-top"><div class="sd-nm">Tổng cộng</div><div class="sd-rv">${num(T.gross)}</div></div><div class="sd-meta">${T.n} đơn · TM ${num(T.cash)} · CK ${num(T.ck)} · bán chịu ${num(T.gross-T.paid)}</div></div></div>`;
  h+=`<button class="btn block" id="dtXls" style="grid-column:1/-1">⬇ Tải Excel doanh thu (đối chiếu MISA)</button><div class="dt-note"><b>Cách tính:</b> đơn có trạng thái <b>Đã giao</b>, theo <b>ngày giao thực tế</b>. Đã trừ hàng khách trả. Không tính đơn huỷ. Hàng Hỗ trợ / Đổi lỗi / Tặng = 0đ. Sale tính theo người phụ trách khách (như báo cáo ca). Đã thu = tiền đã thu của chính các đơn này.</div>`;
  return h}
function dtXls(f,t){const L=doneIn(f,t);if(!L)return toast('Đang tải dữ liệu, thử lại sau.');if(!L.length)return toast('Không có đơn Đã giao trong kỳ.');const dmy4=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
  const D=new Map();L.forEach(o=>{const d=doneDay(o);if(!D.has(d))D.set(d,[]);D.get(d).push(o)});const days=[...D.keys()].sort();
  const r1=[['Ngày giao','Số đơn','Doanh thu gồm thuế','Chưa thuế','Thuế GTGT','Hàng trả đã trừ','Đã thu','Bán chịu']];days.forEach(d=>{const a=dtAgg(D.get(d));r1.push([dmy4(d),a.n,a.gross,a.pre,a.gross-a.pre,a.ret,a.paid,a.gross-a.paid])});const T=dtAgg(L);r1.push(['Tổng',T.n,T.gross,T.pre,T.gross-T.pre,T.ret,T.paid,T.gross-T.paid]);
  const r2=[['Sale','Số đơn','Doanh thu gồm thuế','Chưa thuế','Đã thu','Bán chịu']];dtSales(L).sort((a,b)=>b.gross-a.gross).forEach(r=>r2.push([r.u?staffName(r.u):'Sale công ty (chưa gán)',r.n,r.gross,r.pre,r.paid,r.gross-r.paid]));
  const r3x=[['Ngày giao','Số đơn','Mã khách','Khách','Sale','Ship','Gồm thuế','Chưa thuế','Đã thu','Hình thức']];L.slice().sort((a,b)=>(toNum(a.doneAt)||0)-(toNum(b.doneAt)||0)).forEach(o=>{const s=saleOf(o);r3x.push([dmy4(doneDay(o)),o.no||'',o.cust||'',o.custName||'',s&&R.staff.get(s)?staffName(s):'Sale công ty',o.shipId?staffName(o.shipId):'',orderTotal(o),Math.round(dtPre(o)),dtPaid(o),o.paid?(o.payMethod==='cash'?'Tiền mặt':'Chuyển khoản'):'Bán chịu'])});
  xlsxFile('Doanh thu theo ngay giao '+f+(f===t?'':'_'+t)+'.xlsx',[{name:'Theo ngày',rows:r1,cols:[12,8,18,16,14,14,16,14]},{name:'Theo sale',rows:r2,cols:[28,8,18,16,16,14]},{name:'Chi tiết đơn',rows:r3x,cols:[12,14,14,34,22,22,14,14,14,14]}])}
/* v141: thẻ DOANH THU ĐÃ GIAO cho sale (hôm nay / hôm qua / tháng này, hoa hồng) – không phụ thuộc kỳ đang chọn */
function dtSaleCard(uid){try{return dtSaleCard0(uid)}catch(e){console.error(e);return''}}
function dtSaleCard0(uid){const td=today(),yd=isoAdd(td,-1),mf=td.slice(0,8)+'01';const LM=doneIn(mf<yd?mf:yd,td);if(!LM)return'';const mine=LM.filter(o=>saleOf(o)===uid);const at=d=>dtAgg(mine.filter(o=>doneDay(o)===d));const A=at(td),B=at(yd),M=dtAgg(mine.filter(o=>doneDay(o)>=mf));
  const rate=toNum(ST().saleComm);const tr=n=>(Math.round(n/1e5)/10).toLocaleString('vi-VN')+' tr';const P=R.orders.filter(o=>saleOf(o)===uid&&o.status!=='cancel'&&o.status!=='done');const pS=P.reduce((a,o)=>a+orderTotal(o),0);
  return DT_CSS+`<div class="card" style="padding:14px 16px"><div class="muted" style="font-size:13px;font-weight:700">💰 DOANH THU ĐÃ GIAO <span style="font-weight:600">· theo ngày giao</span></div>
   <div class="dt-g" style="margin-top:8px"><div class="dt-k" style="border:2px solid var(--good)"><span>Hôm nay ${dm(td)}</span><b style="color:var(--good)">${tr(A.gross)}</b><small>${A.n} đơn đã giao</small></div><div class="dt-k"><span>Hôm qua ${dm(yd)}</span><b>${tr(B.gross)}</b><small>${B.n} đơn</small></div></div>
   <div style="margin-top:10px"><div class="tiny muted" style="font-weight:600">Tháng ${td.slice(5,7)} đến hôm nay (đã giao)</div><div style="font-size:24px;font-weight:800">${vnd(M.gross)}</div><div class="tiny muted">${M.n} đơn · chưa thuế ${vnd(M.pre)}${rate?' · hoa hồng '+String(rate).replace('.',',')+'%: <b style="color:var(--fg)">'+vnd(Math.round(mine.filter(o=>doneDay(o)>=mf).reduce((a,o)=>a+dtPre(o)-(o.lines||[]).filter(isFee).reduce((x,l)=>x+lineAmt(l),0),0)*rate/100))+'</b>':''}</div></div>
   <div class="dt-pend" style="margin-top:10px"><div class="r" style="margin-top:0"><b style="font-size:14px">📦 Đơn khách của bạn – chưa giao</b><b>${P.length} đơn · ${tr(pS)}</b></div><div class="tiny muted" style="margin-top:3px">Giao xong mới cộng vào doanh thu. KPI ca 17h vẫn tính theo đơn lên trong ca.</div></div></div>`}
function viewSalesRep(v){if(!R._salIn){R._salIn=1;R.ui.repM=R.ui.repM||'dt';R.per=R.ui.repM==='ca'?{p:'ca',from:'',to:''}:{p:'today',from:'',to:''}}const dtM=R.ui.repM!=='ca';if(dtM&&R.per.p==='ca')R.per.p='today';const [f,t]=periodRange();
  v.innerHTML=`<h1 class="big">Báo cáo bán hàng</h1><div class="seg" id="repM" style="margin-bottom:8px"><button data-repm="dt" class="${dtM?'on':''}">💰 Doanh thu (ngày giao)</button><button data-repm="ca" class="${dtM?'':'on'}">🕔 Ca 17h (đơn lên)</button></div><div class="stack">${dtM?periodBar()+dtDash(f,t):periodBar(1)+(R.per.p==='ca'?shDash():saleDash(f,t))}</div>`;bindPeriod();
  $$('[data-repm]').forEach(b=>b.onclick=()=>{const m=b.dataset.repm;if(m===(R.ui.repM||'dt'))return;R.ui.repM=m;R.per=m==='ca'?{p:'ca',from:'',to:''}:{p:'today',from:'',to:''};render()});
  {const x=$('#dtXls');if(x)x.onclick=()=>dtXls(f,t)}
  $$('#view [data-su]').forEach(el=>el.onclick=()=>vibaSaleRep(el.dataset.su))}
window.__vibaApp=()=>({R,stats,orderTotal,owedOf,payDay,ordersIn});/* v134: cho vh.js tính 8 chỉ số */
window.vibaSaleRep=uid=>{if(myRole()!=='admin')return;R.repUid=uid;R._repIn=1;R.mode='sale';R.tab='report';render();window.scrollTo(0,0)};
function viewDash0(v){if(!R.ui.dashInit){R.ui.dashInit=1;R.per.p='today'}const [f,t]=periodRange();const all=ordersIn(f,t);
  if(!all){v.innerHTML='<h1 class="big">Tổng quan</h1>'+periodBar()+'<div class="empty">Đang tải dữ liệu…</div>';bindPeriod();return}
  const s=stats(all);const S=ST();const waiting=R.orders.filter(o=>o.status==='new'||o.status==='shipping').length;
  const sales=new Map(),ships=new Map();all.forEach(o=>{const su=saleOf(o);if(su){if(!sales.has(su))sales.set(su,[]);sales.get(su).push(o)}});(doneIn(f,t)||[]).forEach(o=>{if(o.shipId){if(!ships.has(o.shipId))ships.set(o.shipId,[]);ships.get(o.shipId).push(o)}});
  for(const [id,st] of R.staff){if(st.role==='sale'&&!sales.has(id))sales.set(id,[]);if(st.role==='ship'&&!ships.has(id))ships.set(id,[])}
  const saleRows=[...sales.entries()].map(([id,L])=>{const x=stats(L);const st=R.staff.get(id);const p=st&&st.pct!=null&&st.pct!==''?toNum(st.pct):toNum(S.salePct);return {id,x,inc:x.revenue*p/100,p}}).sort((a,b)=>b.x.revenue-a.x.revenue);
  const shipRows=[...ships.entries()].map(([id,L])=>({id,x:shipStats(L)})).sort((a,b)=>b.x.done-a.x.done);
  /* đối chiếu kho */
  const rec=new Map();const get=(c,n,u)=>{if(!rec.has(c))rec.set(c,{name:n,unit:u,go:0,px:0,back:0,pn:0});return rec.get(c)};
  all.filter(o=>o.status==='done').forEach(o=>o.lines.forEach(l=>{const r=get(l.code,l.name,l.unit);r.go+=toNum(l.qty)+giftQ(l)+toNum(l.swap)+toNum(l.bad);r.back+=toNum(l.ret)+toNum(l.swap)}));
  R.vouchers.filter(x=>x.date>=f&&x.date<=t).forEach(x=>x.lines.forEach(l=>{const r=get(l.code,l.name,l.unit);if(x.type==='X')r.px+=toNum(l.qty);else if(x.kind==='return')r.pn+=toNum(l.qty)}));
  const recRows=[...rec.entries()].filter(([c,r])=>r.go||r.px||r.back||r.pn).sort((a,b)=>Math.abs(r3(b[1].go-b[1].px))-Math.abs(r3(a[1].go-a[1].px)));
  const noPx=R.orders.filter(o=>o.status==='done'&&!o.px).length,noPn=R.orders.filter(o=>o.status==='done'&&!o.pn&&(sumL(o,'ret')+sumL(o,'swap'))>0).length;
  const negStock=[...stockMap().values()].filter(x=>x<0).length;
  v.innerHTML=`<h1 class="big">Tổng quan</h1><div class="stack">${periodBar()}
   ${(()=>{const prod=prodAgg(all);const debt=R.orders.filter(o=>owedOf(o)>0);const dSum=debt.reduce((x,o)=>x+owedOf(o),0);const st={};all.forEach(o=>st[o.status]=(st[o.status]||0)+1);
    return accCard('mr','Tổng doanh số',vnd(s.revenue),`đã trừ hàng trả · ${s.orders} đơn`,C_B,()=>`<div class="tiny muted">Theo nhân viên bán hàng</div><div class="tw"><table><thead><tr><th>Sale</th><th class="n">Đơn</th><th class="n">SL</th><th class="n">Doanh số</th><th class="n">Đổi trả</th><th class="n">Còn nợ</th></tr></thead><tbody>${saleRows.map(r=>`<tr><td>${esc(staffName(r.id))}</td><td class="n">${r.x.orders}</td><td class="n">${fmt(r.x.qty)}</td><td class="n">${vnd(r.x.revenue)}</td><td class="n">${retRate(r.x)}</td><td class="n">${vnd(r.x.unpaid)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">Chưa có dữ liệu.</td></tr>'}</tbody></table></div><div class="tiny muted">Theo sản phẩm</div>${prodTable(prod)}`)
     +bdDash()+payDash(f,t)+(()=>{const P=R.orders.filter(o=>o.status!=='cancel'&&o.paid&&(d=>d>=f&&d<=t)(payDay(o)));const amt=o=>Math.min(orderTotal(o),toNum(o.paidAmount)||orderTotal(o));const C=P.filter(o=>o.payMethod==='cash'),K=P.filter(o=>o.payMethod!=='cash');const sC=C.reduce((x,o)=>x+amt(o),0),sK=K.reduce((x,o)=>x+amt(o),0);
       const tb=(X,lab)=>`<div class="tiny muted" style="font-weight:600">${lab} · ${X.length} đơn · ${vnd(X.reduce((x,o)=>x+amt(o),0))}</div>${X.length?`<div class="tw"><table><thead><tr><th>Ngày</th><th>Đơn · khách · người thu</th><th class="n">Tiền</th></tr></thead><tbody>${X.slice().sort((a,b)=>payDay(a).localeCompare(payDay(b))).map(o=>`<tr data-oid="${esc(o.id)}" style="cursor:pointer"><td>${dm(payDay(o))}</td><td>${esc(o.no)} · ${esc(o.custName)}<div class="tiny muted">${esc(staffName(o.paidBy==='ship'?o.shipId:o.saleId))}</div></td><td class="n">${fmt(amt(o))}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">Chưa có.</div>'}`;
       return accCard('mt',R.per.p==='today'?'Tiền hàng thu trong ngày':'Tiền hàng đã thu',vnd(sC+sK),`💵 Tiền mặt ${vnd(sC)} · 🏦 Chuyển khoản ${vnd(sK)}`,C_G,()=>tb(C,'💵 Tiền mặt')+tb(K,'🏦 Chuyển khoản'))})()
     +accCard('md','Tổng nợ phải thu',vnd(dSum),`${debt.length} đơn · ${new Set(debt.map(o=>o.cust||o.custName)).size} khách · đã thu trong kỳ ${vnd(s.paid)}`,C_R,()=>debtBlock(debt))
     +accCard('mx','Tỷ lệ đổi trả',retRate(s),`đổi ${fmt(s.swap)} · trả ${fmt(s.ret)}`,C_O,()=>retTable(prod))
     +accCard('mo','Tổng số đơn hàng',fmt(s.orders+s.cancel),`${st.done||0} đã giao · ${(st.new||0)+(st.shipping||0)} chờ/đang giao · ${s.cancel} hủy · chưa giao (mọi lúc) ${waiting}`,null,()=>`<div class="tw"><table><thead><tr><th>Trạng thái</th><th class="n">Số đơn</th></tr></thead><tbody>${['new','shipping','done','cancel'].map(k=>`<tr><td>${ST_NAME[k]}</td><td class="n">${st[k]||0}</td></tr>`).join('')}</tbody></table></div>`)
     +accCard('mq','Tổng số lượng sản phẩm',fmt(s.qty),`tặng ${fmt(s.promo)}`,null,()=>goTable(prod))})()}
   ${negStock||s.edited?`<div class="stack" style="gap:8px">${negStock?`<div class="alert r">${negStock} mặt hàng đang tồn âm.</div>`:''}${s.edited?`<div class="alert b">${s.edited} đơn trong kỳ có sửa giá so với giá mặc định.</div>`:''}</div>`:''}
   <div class="sec">Theo nhân viên giao hàng</div>
   <div class="tw"><table><thead><tr><th>Ship</th><th class="n">Đơn giao</th><th class="n">SL giao</th><th class="n">Đổi trả</th><th class="n">Tiền đã thu</th><th class="n">Ship ngoài</th></tr></thead><tbody>
   ${shipRows.map(r=>`<tr><td>${esc(staffName(r.id))}</td><td class="n">${r.x.done}</td><td class="n">${fmt(r.x.doneQty)}</td><td class="n">${retRate(r.x)}</td><td class="n">${vnd(r.x.collected)}</td><td class="n">${r.x.outside}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">Chưa có dữ liệu.</td></tr>'}</tbody></table></div>
   <div class="sec">Đối chiếu bán hàng với kho</div>
   <div class="tw"><table><thead><tr><th>Mặt hàng</th><th class="n">Giao theo đơn</th><th class="n">Xuất kho</th><th class="n">Lệch</th><th class="n">Trả về theo đơn</th><th class="n">Nhập trả kho</th><th class="n">Lệch</th></tr></thead><tbody>
   ${recRows.map(([c,r])=>{const d1=r3(r.go-r.px),d2=r3(r.back-r.pn);return `<tr><td>${esc(r.name)}<div class="tiny muted">${esc(c)} · ${esc(r.unit)}</div></td><td class="n">${fmt(r.go)}</td><td class="n">${fmt(r.px)}</td><td class="n ${d1?'neg':''}">${d1?fmt(d1):'✓'}</td><td class="n">${fmt0(r.back)}</td><td class="n">${fmt0(r.pn)}</td><td class="n ${d2?'neg':''}">${d2?fmt(d2):r.back||r.pn?'✓':''}</td></tr>`}).join('')||'<tr><td colspan="7" class="empty">Chưa có phát sinh.</td></tr>'}</tbody></table></div>
   <div class="tiny muted">Giao theo đơn = SL bán + khuyến mại + hàng đổi của các đơn đã giao trong kỳ. Lệch khác 0 nghĩa là chưa lập phiếu xuất, hoặc phiếu xuất khác với số thực giao.</div>
   <button class="btn" id="dXls">Xuất Excel chi tiết đơn hàng trong kỳ</button>
   <button class="btn" id="dMisa">Xuất file nhập MISA (đơn đã giao trong kỳ)</button>
   ${payAdmin()}${attAdmin()}${salePayAdmin()}</div>`;
  bindPeriod();$('#dXls').onclick=()=>exportOrders(all,f,t);$('#dMisa').onclick=()=>exportMisaSale(all,f,t);bindPayAdmin();bindSaleAdmin();hydratePhotos(document);bindAcc();bindOids(R.orders)}
/* ===== XUẤT FILE NHẬP MISA (đơn Đã giao) – mẫu "Nhập bán hàng hóa từ Excel" của MISA AMIS, tiêu đề dòng 1 =====
   Số CT: chưa thu → bh… ; tiền mặt → ct… ; chuyển khoản → ntn… (+ số đơn app, VD DH2610-004 → bh2610004)
   KM (tặng thêm hàng) trừ thẳng vào đơn giá; hàng đổi (xuất bù hỏng) → dòng mã hỗ trợ/đổi trả 0đ, TK 5112
   Thuế GTGT theo bảng thuế suất (config/vatRates): khách công ty/HTX ↔ khách cá nhân/hộ kinh doanh */
const MISA_H=["Phương thức thanh toán","Kiêm phiếu xuất kho","Lập kèm hóa đơn","Đã lập hóa đơn","Ngày hạch toán (*)","Ngày chứng từ (*)","Số chứng từ (*)","Số phiếu xuất","Mẫu số HĐ","Ký hiệu HĐ","Số hóa đơn","Ngày hóa đơn","Khách hàng","Địa chỉ","Mã số thuế","Nộp vào TK","Diễn giải/Lý do nộp","Lý do xuất","Loại tiền","Tỷ giá","Mã hàng (*)","Tên hàng","Hàng khuyến mại","Chiết khấu thương mại","TK Tiền/Chi phí/Nợ (*)","TK Doanh thu/Có (*)","ĐVT","Số lượng","Đơn giá","Thành tiền","Thành tiền quy đổi","Tỷ lệ CK (%)","Tiền chiết khấu","Tiền chiết khấu quy đổi","TK chiết khấu","% thuế GTGT","Tiền thuế GTGT","Tiền thuế GTGT quy đổi","TK thuế GTGT","Mã kho","TK giá vốn","TK Kho","Đơn giá vốn","Tiền vốn"];
const vN=s=>noAcc(String(s||'').replace(/\n/g,' ')).replace(/[.\s]+$/,'').replace(/\s+/g,' ');
function custKind(o){const c=findCust(o.cust)||{};const nm=noAcc((c.name||'')+' '+(o.custName||''));const tax=String(c.taxCode||'').replace(/\s/g,'');
  if(/(^| )(cong ty|cty|hop tac xa|htx|chi nhanh|doanh nghiep|tong cong ty)( |$)/.test(nm)||/^\d{10}(-\d{3})?$/.test(tax))return {co:true,why:''};
  if(/ho kinh doanh|hkd/.test(nm)||/^\d{12}$/.test(tax))return {co:false,why:''};return {co:false,why:'chưa rõ loại khách (không MST) – đang tính như cá nhân/hộ KD'}}
function vatOf(name,co){const L=((R.vat||{}).items)||[];const n=vN(name);const it=L.find(x=>x.names.some(y=>vN(y)===n))||L.find(x=>x.names.some(y=>n.startsWith(vN(y))||vN(y).startsWith(n)));if(!it)return null;const v=co?it.co:it.hh;return v}
function swapCode(code,name){const n=vN(name);let best=null;const all=R.allProducts||[];for(const p of all){const pn=vN(p.name);if(p.code===code||!pn.includes(n.replace(/ \d.*$/,'')))continue;const sc=/ho tro|dt|doi tra/.test(pn)&&pn.includes(n)?3:/ho tro|dt|doi tra/.test(pn)?2:/km|khuyen mai/.test(pn)&&pn.includes(n)?1:0;if(sc&&(!best||sc>best.sc))best={p,sc}}return best&&best.p}
function exportMisaSale(list,f,t){const done=list.filter(o=>o.status==='done').sort((a,b)=>((a.doneAt||0)-(b.doneAt||0))||a.no.localeCompare(b.no));if(!done.length)return toast('Không có đơn Đã giao trong kỳ.');
  const rows=[MISA_H],chk=[['Số đơn app','Số CT MISA','Ngày giao','Mã KH','Khách hàng','Loại khách (thuế)','Thanh toán','Tiền hàng','Thuế GTGT','Tổng thanh toán','Đã thu trên app','Ghi chú kiểm tra']];
  for(const o of done){const dd=new Date(o.doneAt||Date.parse(o.date));const day=xDate(dd.getFullYear()+'-'+String(dd.getMonth()+1).padStart(2,'0')+'-'+String(dd.getDate()).padStart(2,'0'));
    const pm=o.paid?(o.payMethod==='transfer'?'ck':'tm'):'no';const num=String(o.no||o.id).replace(/\D/g,'');const ref=(pm==='no'?'bh':pm==='tm'?'ct':'ntn')+num;
    const tkNo=pm==='no'?'131':pm==='tm'?'1111':'1121';const ck=custKind(o);const c=findCust(o.cust)||{};const nm=c.name||o.custName||'';
    const memo=(pm==='no'?'Bán hàng ':'Thu tiền bán hàng ')+nm;const notes=[];if(ck.why)notes.push(ck.why);if(pm==='ck')notes.push('Chuyển khoản: điền "Nộp vào TK" (tài khoản ngân hàng nhận).');
    let first=true,sum=0,vsum=0;const put=(code,name,unit,qty,price,amt,km,tkCo,vat,vx)=>{const vamt=vx!=null?vx:(typeof vat==='number'?Math.round(amt*vat):0);sum+=amt;vsum+=vamt;
      rows.push([first?(pm==='no'?'Chưa thu tiền':'Thu tiền ngay'):'',first?'Không':'',first?'Không':'',first?'Chưa lập':'',day,day,ref,'','','','','',first?o.cust:'','','','',first?memo:'','',first?'VND':'','',code,name,km?'Có':'Không','',tkNo,tkCo,unit,qty,price,amt,'','','','','',vat==null?'':(typeof vat==='number'?vat*100:vat),vamt||'',
        '',vat==null?'':'33311','','','','','']);first=false};
    for(const l of o.lines||[]){const q=toNum(l.qty),km=toNum(l.promo),sw=toNum(l.swap),rt=toNum(l.ret),pr=toNum(l.price);const net=Math.max(0,q-rt);const amt=Math.round(net*pr);
      const vat=vatOf(l.name,ck.co);if(vat==null)notes.push('Chưa có thuế suất cho '+l.name+'.');
      if(l.g){const G=lineAmt(l),dc=toNum(l.disc),gf=toNum(l.gift);const am=typeof vat==='number'?Math.round(G/(1+vat)):G;const up2=net?Math.round(am/net*100)/100:0;
        if(dc)notes.push(l.name+': khuyến mại '+dc+'% → giá sau KM '+unitNet(l)+' (đã gồm thuế), trừ thẳng vào giá.');if(gf)notes.push(l.name+': tặng '+gf+' '+(l.unit||'')+' → dòng hàng khuyến mại 0đ, TK 5112.');
        if(net)put(l.code,l.name,l.unit||'',net,up2,am,false,'5111',vat,G-am);if(gf)put(l.code,l.name,l.unit||'',gf,0,0,true,'5112',vat)}
      else{const tq=net+km;const up=km&&tq?Math.round(amt/tq*100)/100:pr;if(km)notes.push(l.name+': tặng '+km+' '+(l.unit||'')+' → gộp vào số lượng ('+tq+'), đơn giá '+up+' (trừ thẳng vào giá).');
      if(rt)notes.push(l.name+': khách trả lại '+rt+' khi giao → số lượng bán '+net+'.');if(!pr&&q)notes.push(l.name+': đơn giá 0đ.');
      if(tq)put(l.code,l.name,l.unit||'',tq,up,amt,false,'5111',vat)}
      {const bd=toNum(l.bad);if(bd){const sp=swapCode(l.code,l.name);notes.push(l.name+': đổi hàng lỗi '+bd+' '+(l.unit||'')+' → dòng 0đ như hàng hỗ trợ, TK 5112.');put(sp?sp.code:l.code,sp?sp.name:l.name,(sp&&sp.unit)||l.unit||'',bd,0,0,true,'5112',vatOf(l.name,ck.co))}}
      if(sw){const sp=swapCode(l.code,l.name);notes.push(l.name+': đổi '+sw+' '+(l.unit||'')+' → '+(sp?sp.code+' '+sp.name:'(chưa có mã đổi riêng, dùng mã '+l.code+')')+', TK 5112, 0đ.');put(sp?sp.code:l.code,sp?sp.name:l.name,(sp&&sp.unit)||l.unit||'',sw,0,0,true,'5112',vatOf(l.name,ck.co))}}
    chk.push([o.no,ref,day,o.cust,nm,ck.co?'Công ty/HTX':'Cá nhân/Hộ KD',pm==='no'?'Chưa thu':pm==='tm'?'Tiền mặt':'Chuyển khoản',sum,vsum,sum+vsum,o.paid?toNum(o.paidAmount||sum):0,notes.join(' ')])}
  xlsxFile(`Nhap_MISA_ban_hang_${f}_${t}.xlsx`,[{name:'Ban hang trong nuoc',rows,cols:MISA_H.map((h,i)=>[16,10,10,10,12,12,13].concat([8,8,8,8,10,20,10,10,10,40,10,6,6,11,30,9,8,9,9,7,9,12,13])[i]||9)},{name:'Kiem tra',rows:chk,cols:[13,13,11,18,40,16,13,12,11,13,13,80]}])}
function exportOrders(list,f,t){const rows=[['Ngày','Số đơn','Trạng thái','Sale','Ship','Mã KH','Khách hàng','Địa chỉ','Mã SP','Tên SP','ĐVT','SL','KM','Đổi','Trả','Đơn giá','Giá mặc định','Thành tiền','Tình trạng thanh toán','Số tiền đã thu','Người thu','Còn phải thu','Ship ngoài','Phiếu xuất','Phiếu nhập trả','Nguồn đơn','Hình thức TT','Ngày giao','Tuyến giao','KM %','Hàng tặng','Giá sau KM','Đổi lỗi']];
  const oTot=o=>(o.lines||[]).reduce((s,l)=>s+lineAmt(l),0),oPaid=o=>o.paid?toNum(o.paidAmount||oTot(o)):0,oPay=o=>{const t=oTot(o),p=oPaid(o);return p>=t&&p>0?'Đã thanh toán đủ':p>0?'Thanh toán một phần':'Chưa thanh toán'};
  list.slice().sort((a,b)=>(a.date+a.no).localeCompare(b.date+b.no)).forEach(o=>o.lines.forEach((l,i)=>rows.push([xDate(o.date),o.no,ST_NAME[o.status],staffName(saleOf(o)),o.shipId?staffName(o.shipId):'',o.cust,o.custName,o.address,l.code,l.name,l.unit,toNum(l.qty),toNum(l.promo),toNum(l.swap),toNum(l.ret),toNum(l.price),l.listPrice==null?'':toNum(l.listPrice),lineAmt(l),oPay(o),i===0&&o.paid?oPaid(o):'',o.paid?(o.paidBy==='ship'?'Ship':'Sale'):'',i===0?Math.max(0,oTot(o)-oPaid(o)):'',o.outside?'Có':'',o.px||'',o.pn||'',o.arising?'Ship phát sinh':'Sale',o.paid?(PM_NAME[o.payMethod]||''):'',xDate(o.dlvDate||o.date),RT().length?rtLabel(routeOf(o)):'',toNum(l.disc),toNum(l.gift),unitNet(l),toNum(l.bad)]))); 
  xlsxFile(`Don_hang_${f}_${t}.xlsx`,[{name:'Don hang',rows,cols:[11,13,10,16,16,10,28,30,10,28,7,7,6,6,6,11,11,12,18,12,8,12,8,12,12,14,13,11,30,8,8,10,8]}])}
function viewAllOrders(v){orderListView(v,R.orders,{title:'Tất cả đơn hàng',who:'saleId',extra:'<div class="tiny muted">Hiển thị đơn 3 tháng gần nhất. Kỳ cũ hơn xem ở Tổng quan → Xuất Excel.</div>'})}

/* ================= QUẢN LÝ: DANH MỤC ================= */
function viewCatalog(v){const T=R.ui.catTab,q=noAcc(R.ui.catQ);
  let body='';
  if(T==='products'){const L=sortedProducts().filter(p=>wAll(pHay(p),q));
    body=`<div class="hrow"><button class="btn sm pri" id="cNew">+ Thêm sản phẩm</button><button class="btn sm" id="cImp">Nhập Excel</button><button class="btn sm" id="cTpl">File mẫu</button><button class="btn sm" id="cExp">Xuất Excel</button></div>
     <div class="group">${L.slice(0,300).map(p=>`<div class="row tap" data-ep="${esc(p.code)}"><div class="grow"><div class="t ell">${esc(p.name)}${p.active===false?' <span class="chip">Ngừng bán</span>':''}</div><div class="s">${esc(p.code)} · ${esc(p.unit)}${p.group?' · '+esc(p.group):''}</div></div><div class="money">${p.price?vnd(p.price):'<span class="chip w">Chưa có giá</span>'}</div></div>`).join('')||'<div class="empty">Chưa có sản phẩm.</div>'}</div>`}
  else if(T==='customers'){const L=[...R.customers.values()].filter(c=>wMatch(custNorm(c),q)).sort((a,b)=>a.name.localeCompare(b.name,'vi'));
    body=`<div class="hrow"><button class="btn sm pri" id="cNew">+ Thêm khách</button><button class="btn sm" id="cImp">Nhập Excel (MISA)</button><button class="btn sm" id="cTpl">File mẫu</button></div>
     <div class="group">${L.slice(0,300).map(c=>`<div class="row tap" data-ec="${esc(c.code)}"><div class="grow"><div class="t ell">${esc(c.name)}</div><div class="s ell">${esc(c.code)} · ${esc(c.address||'Chưa có địa chỉ')}</div></div>${R.prices.has(c.code)?'<span class="chip g">Giá riêng</span>':custPL(c).length?`<span class="chip">${esc(custPL(c)[0].replace(/^PL\s*/i,''))}</span>`:''}</div>`).join('')||'<div class="empty">Chưa có khách hàng.</div>'}</div>${L.length>300?'<div class="tiny muted">Hiện 300/'+L.length+'. Dùng ô tìm.</div>':''}`}
  else if(T==='prices'){const L=[...R.prices.values()].filter(p=>!String(p.cust).startsWith('G:')).map(p=>({p,c:findCust(p.cust)})).filter(x=>!q||noAcc(x.p.cust+' '+(x.c?x.c.name:'')).includes(q));
    const gc=new Map();const priced=new Set([...R.prices.values()].filter(p=>String(p.cust).startsWith('G:')).map(p=>p.cust.slice(2)));for(const c of R.customers.values())for(const g of new Set([...(c.groups||[]),...custPL(c)]))if(priced.has(g)||/^PL\b/i.test(g))gc.set(g,(gc.get(g)||0)+1);for(const p of R.prices.values())if(String(p.cust).startsWith('G:')&&!gc.has(p.cust.slice(2)))gc.set(p.cust.slice(2),0);
    const groups=[...gc.entries()].sort((a,b)=>b[1]-a[1]);
    body=`<div class="alert b">Thứ tự lấy giá khi lên đơn: giá riêng của khách → giá theo nhóm khách hàng (chính sách giá MISA) → giá bán lần trước → giá chung của sản phẩm. Danh mục và giá được đồng bộ từ MISA mỗi sáng.</div>
     <div class="hrow"><button class="btn sm pri" id="cImp">Nhập bảng giá Excel</button><button class="btn sm" id="cTpl">File mẫu</button></div>
     <div class="sec" style="margin-top:4px">Bảng giá theo nhóm khách (${groups.length})</div>
     <div class="group">${groups.map(([g,n])=>{const P=R.prices.get('G:'+g);const k=P?Object.keys(P.items||{}).length:0;return `<div class="row tap" data-epr="${esc('G:'+g)}"><div class="grow"><div class="t ell">${esc(g)}</div><div class="s">${n} khách · ${k} sản phẩm có giá</div></div>${k?'<span class="chip g">Có giá</span>':'<span class="chip w">Chưa có giá</span>'}</div>`}).join('')||'<div class="empty">Chưa có nhóm giá.</div>'}</div>
     <div class="sec">Bảng giá riêng từng khách (${L.length})</div>
     <div class="group">${L.map(x=>`<div class="row tap" data-epr="${esc(x.p.cust)}"><div class="grow"><div class="t ell">${esc(x.c?x.c.name:x.p.cust)}</div><div class="s">${esc(x.p.cust)} · ${Object.keys(x.p.items||{}).length} sản phẩm</div></div><span class="chev">›</span></div>`).join('')||'<div class="empty">Chưa có giá riêng cho khách nào.</div>'}</div>`}
  else if(T==='staff'){const reqs=[...R.requests.keys()].filter(id=>!R.staff.has(id));const L=[...R.staff.entries()];
    body=`${R.isOwner?'':'<div class="alert w">Chỉ chủ tài khoản mới phân quyền được.</div>'}
     ${reqs.length?`<div class="sec" style="margin-top:0">Chờ phân quyền (${reqs.length})</div><div class="group">${reqs.map(id=>`<div class="row tap" data-es="${esc(id)}"><div class="grow"><div class="t">${esc(R.names[id]||'Người dùng mới')}</div><div class="s">Bấm để giao vai trò</div></div><span class="badge">Mới</span></div>`).join('')}</div>`:''}
     <div class="sec">Nhân viên (${L.length})</div><div class="group">${L.map(([id,s])=>`<div class="row tap" data-es="${esc(id)}"><div class="grow"><div class="t">${esc(staffName(id))}${s.active===false?' <span class="chip">Đã khóa</span>':''}</div><div class="s">${ROLE_NAME[s.role]||s.role}${s.role==='sale'?' · hoa hồng '+fmt(s.pct!=null&&s.pct!==''?s.pct:ST().salePct)+'%':''}</div></div><span class="chev">›</span></div>`).join('')||'<div class="empty">Chưa có nhân viên. Gửi link app cho nhân viên, họ tự tạo tài khoản và sẽ hiện ở mục Chờ phân quyền.</div>'}</div>`}
  v.innerHTML=`<h1 class="big">Danh mục</h1><div class="stack"><div class="seg">${[['products','Sản phẩm'],['customers','Khách hàng'],['prices','Bảng giá'],['staff','Nhân viên']].map(([k,l])=>`<button data-ct="${k}" class="${T===k?'on':''}">${l}${k==='staff'&&[...R.requests.keys()].some(id=>!R.staff.has(id))?' •':''}</button>`).join('')}</div>
   ${T!=='staff'?`<input id="cQ" placeholder="Tìm kiếm" value="${esc(R.ui.catQ)}">`:''}${body}</div>`;
  $$('[data-ct]').forEach(b=>b.onclick=()=>{R.ui.catTab=b.dataset.ct;R.ui.catQ='';render()});const qi=$('#cQ');if(qi)qi.oninput=e=>{R.ui.catQ=e.target.value;render()};
  const on=(id,f)=>{const e=$('#'+id);if(e)e.onclick=f};
  on('cNew',()=>T==='products'?editProduct(null):editCustomer(null));
  on('cImp',()=>importXls(T));on('cTpl',()=>templateXls(T));
  on('cExp',()=>xlsxFile('San_pham.xlsx',[{name:'San pham',rows:[['Mã hàng','Tên hàng','ĐVT','Nhóm','Đơn giá','Tồn đầu kỳ','Tồn tối thiểu','Tồn hiện tại'],...sortedProducts().map(p=>[p.code,p.name,p.unit,p.group||'',toNum(p.price),toNum(p.openingQty),toNum(p.minQty)||'',stockMap().get(p.code)||0])]}]));
  $$('[data-ep]').forEach(r=>r.onclick=()=>editProduct(findProd(r.dataset.ep)));
  $$('[data-ec]').forEach(r=>r.onclick=()=>editCustomer(findCust(r.dataset.ec)));
  $$('[data-epr]').forEach(r=>r.onclick=()=>editPrices(r.dataset.epr));
  $$('[data-es]').forEach(r=>r.onclick=()=>editStaff(r.dataset.es))}
function editProduct(p){const isNew=!p;p=p||{code:'',name:'',unit:'',group:'',price:'',openingQty:0,minQty:0,active:true};
  openSheet(isNew?'Sản phẩm mới':'Sửa sản phẩm',`<label class="f">Mã hàng *<input id="ep_code" value="${esc(p.code)}" ${isNew?'':'readonly'}></label><label class="f">Tên hàng *<input id="ep_name" value="${esc(p.name)}"></label>
   <div class="fgrid"><label class="f">Đơn vị tính *<input id="ep_unit" value="${esc(p.unit)}"></label><label class="f">Nhóm<input id="ep_group" value="${esc(p.group||'')}"></label><label class="f">Giá bán chung<input id="ep_price" inputmode="numeric" class="num" value="${esc(p.price||'')}"></label>
   <label class="f">Tồn đầu kỳ<input id="ep_open" inputmode="decimal" class="num" value="${esc(p.openingQty||0)}"></label><label class="f">Tồn tối thiểu<input id="ep_min" inputmode="decimal" class="num" value="${esc(p.minQty||'')}"></label></div>
   <div class="group"><div class="toggle"><span style="font-weight:600">Đang bán</span><input type="checkbox" class="sw" id="ep_act" ${p.active!==false?'checked':''}></div></div><div id="ep_msg"></div><button class="btn block pri" id="ep_save">Lưu sản phẩm</button>`,b=>{
    b.querySelector('#ep_save').onclick=async()=>{const code=$('#ep_code').value.trim(),name=$('#ep_name').value.trim(),unit=$('#ep_unit').value.trim();const m=$('#ep_msg');
      if(!code||!name||!unit){m.innerHTML='<div class="alert r">Cần đủ mã, tên, đơn vị tính.</div>';return}if(isNew&&findProd(code)){m.innerHTML='<div class="alert r">Mã đã tồn tại.</div>';return}
      const d={code,name,unit,group:$('#ep_group').value.trim(),price:Math.round(toNum($('#ep_price').value)),openingQty:r3(toNum($('#ep_open').value)),minQty:r3(toNum($('#ep_min').value)),active:$('#ep_act').checked,updatedAt:Date.now(),updatedBy:R.uid};
      try{await R.db.doc('products/'+idFor(code)).set(d);toast('Đã lưu '+code);closeSheet()}catch(e){m.innerHTML='<div class="alert r">Không lưu được ('+esc(e.code||'')+').</div>'}}})}
function editPrices(cust){const P=R.prices.get(cust)||{cust,items:{}};const c=findCust(cust)||(String(cust).startsWith('G:')?{name:'Nhóm '+cust.slice(2)}:null);const items=Object.assign({},P.items);let q='';
  const draw=b=>{const nq=noAcc(q);const codes=Object.keys(items).sort();
    b.innerHTML=`<div class="tiny muted">${esc(c?c.name:cust)} · ${codes.length} sản phẩm có giá riêng</div><button class="btn" id="prAdd">+ Thêm sản phẩm vào bảng giá</button>
     <div class="group">${codes.filter(k=>{const p=findProd(k);return !nq||noAcc(k+' '+(p?p.name:'')).includes(nq)}).map(k=>{const p=findProd(k);return `<div class="row"><div class="grow"><div class="t ell">${esc(p?p.name:k)}</div><div class="s">${esc(k)}${p&&p.price?' · giá chung '+vnd(p.price):''}</div></div><input data-pr="${esc(k)}" inputmode="numeric" class="num" value="${esc(items[k])}" style="width:120px"><button class="btn sm danger" data-prx="${esc(k)}">×</button></div>`}).join('')||'<div class="empty">Chưa có giá riêng.</div>'}</div>
     <button class="btn block pri" id="prSave">Lưu bảng giá</button>`;
    $$('[data-pr]',b).forEach(i=>i.oninput=()=>items[i.dataset.pr]=Math.round(toNum(i.value)));$$('[data-prx]',b).forEach(x=>x.onclick=()=>{delete items[x.dataset.prx];draw(b)});
    b.querySelector('#prAdd').onclick=()=>{const keep=items;pickProduct(null,p=>{if(p){keep[p.code]=keep[p.code]??toNum(p.price)}editPricesReopen(cust,keep)})};
    b.querySelector('#prSave').onclick=async()=>{try{await R.db.doc('prices/'+idFor(cust)).set({cust,items,updatedAt:Date.now(),updatedBy:R.uid});toast('Đã lưu bảng giá');closeSheet()}catch(e){toast('Không lưu được')}}};
  openSheet('Bảng giá khách','',draw)}
function editPricesReopen(cust,items){R.prices.set(cust,Object.assign({},R.prices.get(cust)||{cust},{items,_dirty:1}));editPrices(cust)}
function editStaff(id){const s=R.staff.get(id)||{role:'sale',name:'',pct:'',active:true};const ro=!R.isOwner;
  openSheet('Phân quyền',`<div class="tiny muted">Tài khoản: ${esc(R.names[id]||id)}</div>
   <label class="f">Vai trò<select id="es_role" ${ro?'disabled':''}>${Object.entries(ROLE_NAME).map(([k,l])=>`<option value="${k}" ${s.role===k?'selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f">Tên hiển thị<input id="es_name" value="${esc(s.name||R.names[id]||'')}" ${ro?'readonly':''}></label>
   <label class="f">% hoa hồng (cho sale, để trống dùng mức chung ${fmt(ST().salePct)}%)<input id="es_pct" inputmode="decimal" class="num" value="${esc(s.pct??'')}" ${ro?'readonly':''}></label>
   <div class="group"><div class="toggle"><span style="font-weight:600">Cho phép sử dụng</span><input type="checkbox" class="sw" id="es_act" ${s.active!==false?'checked':''} ${ro?'disabled':''}></div></div>
   ${ro?'':'<button class="btn block pri" id="es_save">Lưu</button>'}
   ${!ro&&window.vibaAdmin&&id!==R.uid?'<div class="sec">Mật khẩu</div><div id="es_pwBox" class="stack"><button class="btn block" id="es_reset">Cấp lại mật khẩu</button><div class="tiny muted">Dùng khi nhân viên quên mật khẩu. App tạo mật khẩu tạm 6 số, tài khoản và dữ liệu cũ giữ nguyên.</div></div>':''}`,b=>{const sv=b.querySelector('#es_save');
    const rs=b.querySelector('#es_reset');if(rs)rs.onclick=()=>{const box=b.querySelector('#es_pwBox');
      box.innerHTML=`<div class="alert w">Mật khẩu cũ của ${esc(staffName(id))} sẽ không dùng được nữa.</div><button class="btn block pri" id="es_resetOk">Xác nhận cấp mật khẩu mới</button>`;
      box.querySelector('#es_resetOk').onclick=async()=>{box.innerHTML='<div class="empty">Đang tạo mật khẩu…</div>';
        try{const r=await window.vibaAdmin.resetPassword(id);box.innerHTML=`<div class="card stack"><div class="tiny muted">Gửi cho nhân viên để đăng nhập:</div><div>${loginLabel(r.email)}</div><div>Mật khẩu mới: <b style="font-size:22px;letter-spacing:2px" class="num">${esc(r.password)}</b></div><button class="btn sm" id="es_copy">Sao chép</button><div class="tiny muted">Nhân viên nên tự đổi mật khẩu sau khi đăng nhập (nút Đổi MK cạnh Đăng xuất).</div></div>`;
          const cp=box.querySelector('#es_copy');cp.onclick=()=>{const t=(/@sdt\.viba$/.test(r.email)?'Số điện thoại: '+r.email.split('@')[0]:'Email: '+r.email)+'\nMật khẩu: '+r.password;try{navigator.clipboard.writeText(t).then(()=>toast('Đã sao chép'),()=>{})}catch(e){}}}
        catch(e){box.innerHTML=`<div class="alert r">Không cấp được: ${esc(e.message||'')}</div>`}}};
    if(sv)sv.onclick=async()=>{
    const d={role:$('#es_role').value,name:$('#es_name').value.trim(),pct:$('#es_pct').value===''?null:toNum($('#es_pct').value),active:$('#es_act').checked,updatedAt:Date.now()};
    try{await R.db.doc('staff/'+id).set(d);toast('Đã phân quyền');closeSheet()}catch(e){toast('Không lưu được ('+(e.code||'')+')')}}})}

/* ===== nhập Excel ===== */
async function readRows(file){const wb=XLSX.read(await file.arrayBuffer());return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''})}
function findHeader(rows,test){for(let i=0;i<Math.min(20,rows.length);i++){const n=rows[i].map(noAcc);if(test(n))return i}return -1}
async function writeMany(coll,docs,label){let ok=0,fail=0,i=0;const prog=t=>toast(label+': '+t);
  const worker=async()=>{while(i<docs.length){const d=docs[i++];for(let a=0;a<4;a++){try{await R.db.doc(coll+'/'+d.id).set(d.data);ok++;break}catch(e){if((e.code==='resource_exhausted'||e.code==='unavailable')&&a<3){await new Promise(r=>setTimeout(r,800*(a+1)));continue}fail++;break}}if((ok+fail)%25===0)prog(`${ok+fail}/${docs.length}`)}};
  await Promise.all([1,2,3,4,5].map(worker));toast(`${label}: đã ghi ${ok}${fail?', lỗi '+fail:''}`);return ok}
function importXls(T){const inp=$('#fileXls');inp.value='';inp.onchange=async()=>{const f=inp.files[0];if(!f)return;if(!window.XLSX)return toast('Thư viện Excel đang tải');let rows;try{rows=await readRows(f)}catch(e){return toast('Không đọc được file')}
  if(T==='products'){const h=findHeader(rows,n=>n.some(c=>c.startsWith('ma'))&&n.some(c=>c.startsWith('ten')));if(h<0)return toast('Không thấy cột Mã và Tên');const H=rows[h].map(noAcc);const col=fn=>H.findIndex(fn);
    const c={code:col(x=>x.startsWith('ma')&&!x.includes('nhom')&&!x.includes('kho')),name:col(x=>x.startsWith('ten')),unit:col(x=>x==='dvt'||x.startsWith('don vi')),group:col(x=>x.includes('nhom')),price:col(x=>x.includes('gia')),open:col(x=>x.includes('ton dau')),min:col(x=>x.includes('toi thieu'))};
    const docs=[];for(let i=h+1;i<rows.length;i++){const r=rows[i];const code=String(r[c.code]??'').trim(),name=String(r[c.name]??'').trim();if(!code||!name)continue;const ex=findProd(code)||{};
      docs.push({id:idFor(code),data:{code,name,unit:c.unit>=0?String(r[c.unit]).trim():(ex.unit||''),group:c.group>=0?String(r[c.group]).trim():(ex.group||''),price:c.price>=0?Math.round(toNum(r[c.price])):toNum(ex.price),openingQty:c.open>=0?r3(toNum(r[c.open])):toNum(ex.openingQty),minQty:c.min>=0?r3(toNum(r[c.min])):toNum(ex.minQty),active:ex.active!==false,updatedAt:Date.now(),updatedBy:R.uid}})}
    if(await confirmSheet('Nhập '+docs.length+' sản phẩm?',`Từ file ${esc(f.name)}. Mã đã có sẽ được cập nhật.${c.price<0?' File không có cột giá.':''}`,'Nhập'))writeMany('products',docs,'Sản phẩm')}
  else if(T==='customers'){const list=parseCustomers(rows);if(!list)return toast('Không thấy cột Mã và Tên khách');
    if(!await confirmSheet('Nhập '+list.length+' khách hàng?','Từ file '+esc(f.name)+'. Khách trùng mã sẽ được cập nhật theo file.','Nhập'))return;
    if(list.length>150){const ts=Date.now().toString(36);const docs=[];for(let i=0;i<list.length;i+=200)docs.push({id:'imp-'+ts+'-'+String(i/200).padStart(3,'0'),data:{items:list.slice(i,i+200),at:Date.now(),by:R.uid}});await writeMany('custpack',docs,'Khách hàng')}
    else writeMany('customers',list.map(c=>({id:idFor(c.code),data:Object.assign(c,{updatedAt:Date.now(),updatedBy:R.uid})})),'Khách hàng')}
  else if(T==='prices'){importPrices(rows,f.name)}};inp.click()}
function parseCustomers(rows){const h=findHeader(rows,n=>n.some(c=>c.startsWith('ma'))&&n.some(c=>c.startsWith('ten')));if(h<0)return null;const H=rows[h].map(noAcc);const col=fn=>H.findIndex(fn);
  const c={code:col(x=>x==='ma khach hang'||x==='ma doi tuong'),name:col(x=>x==='ten khach hang'||x==='ten doi tuong'||x.startsWith('ten')),addr:col(x=>x==='dia chi'),ship:col(x=>x==='dia diem giao hang'),alt:col(x=>x.includes('dia diem giao hang khac')),
    tel:col(x=>x==='dien thoai'),mob:col(x=>x==='di dong'||x==='sdt'),prov:col(x=>x.startsWith('tinh')),grp:col(x=>x.includes('nhom khach')),tax:col(x=>x==='ma so thue'),stop:col(x=>x.includes('ngung theo doi'))};
  if(c.code<0)c.code=col(x=>x.startsWith('ma'));const S=(r,i)=>i>=0?String(r[i]??'').trim():'';const out=[];
  for(let i=h+1;i<rows.length;i++){const r=rows[i];const code=S(r,c.code),name=S(r,c.name);if(!code||!name)continue;const groups=S(r,c.grp).split(';').map(x=>x.trim()).filter(Boolean);
    out.push({code,name,address:S(r,c.ship)||S(r,c.addr),billAddr:S(r,c.addr),alt:S(r,c.alt),phone:S(r,c.tel)||S(r,c.mob),area:S(r,c.prov),taxCode:S(r,c.tax),groups,pl:groups.filter(g=>/^PL\b/i.test(g)),stopped:/^c/i.test(S(r,c.stop))})}
  return out}
async function importPrices(rows,fname){
  const allG=new Set();for(const c of R.customers.values())for(const g of (c.groups||[]).concat(custPL(c)))allG.add(g);
  const custOf=v=>{v=String(v??'').trim();if(!v)return null;const nv=noAcc(v);for(const g of allG)if(noAcc(g)===nv||noAcc(g.replace(/^PL\s*/i,''))===nv)return 'G:'+g;const c=findCust(v);if(c)return c.code;const n=noAcc(v);for(const x of R.customers.values())if(noAcc(x.name)===n)return x.code;return null};
  const prodOf=v=>{v=String(v??'').trim();if(!v)return null;const p=findProd(v);if(p)return p.code;const n=noAcc(v);for(const x of R.products.values())if(noAcc(x.name)===n)return x.code;return null};
  const map=new Map();let skipped=0;
  let h=findHeader(rows,n=>n.some(c=>c.includes('khach')||c.includes('doi tuong')||c.includes('nhom'))&&n.some(c=>c.startsWith('ma hang')||c.startsWith('ma sp')||c.startsWith('ma vt')||c.includes('san pham')||c.startsWith('ten hang'))&&n.some(c=>c.includes('gia')));
  if(h>=0){const H=rows[h].map(noAcc);const ci=H.findIndex(x=>x.includes('khach')||x.includes('doi tuong')||x.includes('nhom'));const pi=H.findIndex(x=>x.startsWith('ma hang')||x.startsWith('ma sp')||x.startsWith('ma vt'))>=0?H.findIndex(x=>x.startsWith('ma hang')||x.startsWith('ma sp')||x.startsWith('ma vt')):H.findIndex(x=>x.includes('san pham')||x.startsWith('ten hang'));const gi=H.findIndex(x=>x.includes('gia'));
    for(let i=h+1;i<rows.length;i++){const r=rows[i];const c=custOf(r[ci]),p=prodOf(r[pi]),g=toNum(r[gi]);if(!r[ci]&&!r[pi])continue;if(!c||!p||!g){skipped++;continue}if(!map.has(c))map.set(c,{});map.get(c)[p]=Math.round(g)}}
  else{/* dạng ma trận: cột đầu là khách, các cột sau là mã/tên sản phẩm */h=findHeader(rows,n=>n.filter(Boolean).length>=2);if(h<0)return toast('Không nhận ra cấu trúc bảng giá');const H=rows[h];const pc=H.map((x,j)=>j===0?null:prodOf(x));
    for(let i=h+1;i<rows.length;i++){const r=rows[i];if(!r[0])continue;const c=custOf(r[0]);if(!c){skipped++;continue}for(let j=1;j<r.length;j++){if(!pc[j])continue;const g=toNum(r[j]);if(g>0){if(!map.has(c))map.set(c,{});map.get(c)[pc[j]]=Math.round(g)}}}}
  const n=[...map.values()].reduce((s,x)=>s+Object.keys(x).length,0);
  if(!map.size)return toast('Không khớp được khách/sản phẩm nào. Kiểm tra mã trong file.');
  if(!await confirmSheet('Nhập bảng giá?',`${fname}: ${[...map.keys()].filter(k=>k.startsWith('G:')).length} nhóm giá + ${[...map.keys()].filter(k=>!k.startsWith('G:')).length} khách, ${n} mức giá.${skipped?' '+skipped+' dòng không khớp mã khách hoặc sản phẩm bị bỏ qua.':''} Giá mới sẽ ghi đè giá cũ cùng sản phẩm.`,'Nhập bảng giá'))return;
  const docs=[...map.entries()].map(([c,items])=>({id:idFor(c),data:{cust:c,items:Object.assign({},(R.prices.get(c)||{}).items||{},items),updatedAt:Date.now(),updatedBy:R.uid}}));writeMany('prices',docs,'Bảng giá')}
function templateXls(T){if(T==='products')xlsxFile('Mau_san_pham.xlsx',[{name:'San pham',rows:[['Mã hàng','Tên hàng','ĐVT','Nhóm','Đơn giá','Tồn đầu kỳ','Tồn tối thiểu'],['VD-01','Ví dụ: Cam Cao Phong','kg','Trái cây',45000,100,10]]}]);
  else if(T==='customers')xlsxFile('Mau_khach_hang.xlsx',[{name:'Khach hang',rows:[['Mã khách hàng','Tên khách hàng','Địa chỉ','Điện thoại','Khu vực'],['KH-VD','Ví dụ: Cửa hàng Minh An','12 Lê Lợi, Q.1','0900000000','Tuyến 1']]}]);
  else xlsxFile('Mau_bang_gia.xlsx',[{name:'Bang gia',rows:[['Mã khách hàng hoặc Nhóm khách','Mã hàng','Đơn giá'],['PL Nhóm khách sỉ','VD-01',42000],['KH-VD','VD-01',41000]]}])}

/* ================= CÀI ĐẶT ================= */

/* ================= v31: NHÂN VIÊN DÙNG APP (đăng nhập bằng SĐT) =================
   config/staffPre = {list:[{name,phone,role:'sale'|'ship'|'kho',email,active}]}. Máy chủ chỉ cho tạo tài khoản <sđt>@sdt.viba nếu SĐT có trong danh sách và tự gán staff/{uid}. */
const PRE_ROLE={ship:'Giao hàng',sale:'Bán hàng',kho:'Thủ kho',admin:'Quản lý',view:'Chỉ xem (thực tập)',sx:'Sản xuất (nhà máy)',ketoan:'Kế toán',ketoantt:'Kế toán trưởng'};
const normPhone=v=>{let d=String(v||'').replace(/\D/g,'');if(d.startsWith('84')&&d.length===11)d='0'+d.slice(2);return d};
const fmtPhone=p=>String(p||'').replace(/^(\d{4})(\d{3})(\d+)$/,'$1 $2 $3');
const loginLabel=e=>{const m=String(e||'').match(/^(\d+)@sdt\.viba$/);return m?'Số điện thoại: <b>'+esc(fmtPhone(m[1]))+'</b>':'Email: <b>'+esc(e)+'</b>'};
function preList(){return ((R.staffPre&&R.staffPre.list)||[]).slice()}
function preActive(p){const f=[...R.staff.entries()].find(([u,s])=>s&&normPhone(s.phone)===normPhone(p));return f?f[0]:null}
function staffPreEditor(box,ro){const draw=()=>{const L=preList();
  box.innerHTML=`<div class="tiny muted">Danh sách số điện thoại được phép dùng app. Nhân viên đăng nhập lần đầu bằng số điện thoại → tự tạo mật khẩu → app tự gán đúng quyền.</div>
   ${L.length?`<div class="tw"><table><thead><tr><th>Họ tên</th><th>SĐT</th><th>App</th><th>Trạng thái</th></tr></thead><tbody>${L.map((x,i)=>{const u=preActive(x.phone);return `<tr data-sp="${i}" style="cursor:pointer"><td>${esc(x.name)}</td><td class="num">${esc(fmtPhone(x.phone))}</td><td>${esc(PRE_ROLE[x.role]||x.role)}</td><td>${x.active===false?'<span class="chip r">Đã khóa</span>':u?'<span class="chip g">Đã kích hoạt</span>':'<span class="chip">Chưa đăng nhập</span>'}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Chưa có nhân viên nào.</div>'}
   ${ro?'':'<button class="btn" id="spAdd">+ Thêm nhân viên</button><div class="tiny muted">Bấm một dòng để sửa tên, SĐT, quyền app, khóa hoặc cấp mật khẩu tạm.</div>'}`;
  if(ro)return;box.querySelector('#spAdd').onclick=()=>edit(-1);box.querySelectorAll('[data-sp]').forEach(r=>r.onclick=()=>edit(+r.dataset.sp))};
 const save=async L=>{await R.db.doc('config/staffPre').set({list:L,updatedAt:Date.now()});R.staffPre={list:L}};
 const edit=i=>{const L=preList();const x=i>=0?Object.assign({},L[i]):{name:'',phone:'',role:'sale',active:true};const uid=i>=0?preActive(x.phone):null;
  openSheet(i>=0?'Sửa nhân viên':'Thêm nhân viên',`<div class="stack"><label class="f">Họ và tên<input id="sp_n" value="${esc(x.name)}"></label>
   <label class="f">Số điện thoại<input id="sp_p" type="tel" inputmode="tel" value="${esc(x.phone)}" ${uid?'readonly':''}></label>${uid?'<div class="tiny muted">Đã kích hoạt nên không đổi được số. Muốn đổi số: khóa dòng này và thêm dòng mới.</div>':''}
   <label class="f">Dùng app<select id="sp_r">${Object.entries(PRE_ROLE).map(([k,l])=>`<option value="${k}" ${x.role===k?'selected':''}>${l}</option>`).join('')}</select></label>
   <label class="f">Gmail (không bắt buộc)<input id="sp_e" value="${esc(x.email||'')}"></label>
   <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sp_a" ${x.active!==false?'checked':''} style="width:20px;height:20px;min-height:0"> Cho phép dùng app</label>
   <div id="sp_m"></div><button class="btn block pri" id="sp_s">Lưu</button>
   ${uid?'<button class="btn block" id="sp_pw">Cấp mật khẩu tạm</button><div id="sp_pwb"></div>':''}${i>=0&&!uid?'<button class="btn block danger" id="sp_d">Xóa khỏi danh sách</button>':''}</div>`,b=>{
   const m=t=>b.querySelector('#sp_m').innerHTML=t?`<div class="alert r">${esc(t)}</div>`:'';
   b.querySelector('#sp_s').onclick=async()=>{const n=b.querySelector('#sp_n').value.trim().replace(/\s+/g,' '),p=normPhone(b.querySelector('#sp_p').value);
     if(!n)return m('Nhập họ và tên.');if(!/^0\d{9}$/.test(p))return m('Số điện thoại phải có 10 số, bắt đầu bằng 0.');
     if(L.some((y,j)=>j!==i&&normPhone(y.phone)===p))return m('Số '+fmtPhone(p)+' đã có trong danh sách.');
     const nx={name:n,phone:p,role:b.querySelector('#sp_r').value,email:b.querySelector('#sp_e').value.trim(),active:b.querySelector('#sp_a').checked};if(i>=0)L[i]=nx;else L.push(nx);
     try{await save(L);if(uid){const st=R.staff.get(uid)||{};await R.db.doc('staff/'+uid).set(Object.assign({},st,{name:n,role:nx.role,phone:p,active:nx.active}))}closeSheet();toast('Đã lưu');draw()}catch(e){m('Không lưu được: '+(e.message||e.code||''))}};
   const d=b.querySelector('#sp_d');if(d)d.onclick=async()=>{L.splice(i,1);try{await save(L);closeSheet();draw()}catch(e){m('Không xóa được')}};
   const pw=b.querySelector('#sp_pw');if(pw)pw.onclick=async()=>{const pb=b.querySelector('#sp_pwb');pb.innerHTML='<div class="empty">Đang tạo mật khẩu…</div>';
     try{const r=await window.vibaAdmin.resetPassword(uid);pb.innerHTML=`<div class="card stack"><div class="tiny muted">Gửi cho nhân viên để đăng nhập:</div><div>${loginLabel(r.email)}</div><div>Mật khẩu tạm: <b style="font-size:22px;letter-spacing:2px" class="num">${esc(r.password)}</b></div><div class="tiny muted">Nhân viên nên tự đổi mật khẩu sau khi đăng nhập (nút Đổi MK).</div></div>`}catch(e){pb.innerHTML=`<div class="alert r">Không cấp được: ${esc(e.message||'')}</div>`}}})};
 draw()}
function viewSettings(v){const s=ST(),ro=!R.isOwner;const F=(k,l,t)=>`<label class="f">${l}<input id="s_${k}" ${t?'type="'+t+'"':''} value="${esc(s[k]??'')}" ${ro?'readonly':''} ${t==='number'?'class="num"':''}></label>`;
  v.innerHTML=`<h1 class="big">Cài đặt</h1><div class="stack">${ro?'<div class="alert w">Chỉ chủ tài khoản sửa được cài đặt.</div>':''}
   <div class="sec" style="margin-top:0">Nhân viên dùng app</div><div id="spEd" class="stack"></div>
   <div class="sec">🎂 Ngày sinh nhân viên</div><div id="bdEd" class="stack"></div>
   <div class="sec">🕔 Ca bán hàng</div><div id="shEd" class="stack"></div>
   <div class="sec">Tuyến giao</div><div id="rtEd" class="stack"></div>
   <div class="sec">Lương & hoa hồng</div><div class="card"><div class="fgrid">${F('saleBase','Lương cứng sale (đ/tháng)','number')}${F('saleAllow','Phụ cấp sale (đ/tháng)','number')}${F('saleStd','Công chuẩn (công/tháng)','number')}${F('saleComm','Hoa hồng sale (% doanh số)','number')}${F('coLoc','Vị trí công ty (vĩ độ, kinh độ)')}</div><div class="tiny muted" style="margin-top:8px">Mỗi ngày sale chụp 1 ảnh chấm công kèm vị trí = 1 công. Đi quá công chuẩn trả theo công thực tế. Hoa hồng tính trên đơn đã giao, giá sau khuyến mại, trước thuế, trừ hàng khách trả.</div></div>
   <div class="sec">Lương ship</div><div class="card"><div class="fgrid">${F('shipCC','Thưởng chuyên cần (đ/tháng)','number')}${F('shipCCOff','Trừ mỗi ngày nghỉ (đ)','number')}${F('shipKg','Hoa hồng chuối, dứa quả (đ/kg)','number')}${F('shipPct','Hoa hồng SP khác (% doanh số trước thuế)','number')}${F('shipSwapStd','Tỷ lệ hỗ trợ chuối tiêu chuẩn (%)','number')}${F('shipSwapPrice','Đơn giá chênh tỷ lệ hỗ trợ (đ/kg)','number')}${F('shipSupNeg','Vượt chuẩn bị trừ tiền (1 = có, 0 = không)','number')}${F('shipBepCodes','Khách tỉnh, kho, bếp – không tính tỷ lệ hỗ trợ (mã khách, cách nhau dấu phẩy)')}${F('shipFeeOut','Công đơn ship ngoài nội thành (đ/đơn, trả ngay)','number')}${F('shipFeeFar','Công đơn ship ngoài ngoại thành (đ/đơn, trả ngay)','number')}${F('shipFarCodes','Mã khu vực ngoại thành')}</div><div class="tiny muted" style="margin-top:8px">Ngày công = ngày có đơn giao thành công. Hoa hồng tính trên hàng bán (gồm hàng khách trả) + đổi + tặng, theo giá trước khuyến mại, trước thuế. Chuối gói/quả quy kg theo trọng lượng trên tên (gói 600g = 0,6 kg); dứa quả tính theo kg. Ngoại thành nhận theo mã đầu địa chỉ giao, VD (07.LB) Long Biên, (16.GL) Gia Lâm.</div></div>
   <div class="sec">Đọc đơn bằng giọng nói</div><div class="card">${F('vAlias','Tên gọi khác của khách (cách đọc = tên chuẩn; mỗi nhóm cách nhau dấu chấm phẩy)')}<div class="tiny muted" style="margin-top:6px">App đã tự hiểu cách đọc: Coop (cốp, cúp, cô óp…), Tmart (ti mát, tê mát…), Winmart/VM (vin mát, win mát, vê em…), Aeon (a on, ê on, e oăn…), Ecomart, Leco Mart, BRG, Hapro, PT Mart, Big C, Lotte, Mega Mart. Thêm tên khác nếu cần, ví dụ: <b>háp pi mát, hép pi mát = happy mart; gờ rin mát = green mart</b></div></div>
   <div class="sec">Thông tin in phiếu</div><div class="card"><div class="fgrid">${F('company','Tên công ty')}${F('address','Địa chỉ')}${F('taxCode','Mã số thuế')}${F('dept','Bộ phận')}${F('whName','Tên kho')}${F('whCode','Mã kho (MISA)')}${F('whPlace','Địa điểm kho')}${F('keeper','Thủ kho')}${F('chiefAcc','Kế toán trưởng')}${F('director','Giám đốc')}</div>
   <div style="margin-top:12px">${F('circular','Dòng ghi chú mẫu chứng từ')}</div></div>
   <div class="sec">Khóa sổ</div><div class="card">${F('lockDate','Khóa sổ đến hết ngày','date')}<div class="tiny muted" style="margin-top:6px">Phiếu kho có ngày trong kỳ khóa không lập, sửa, xóa được.</div></div>
   ${ro?'':'<button class="btn block pri" id="sSave">Lưu cài đặt</button>'}
   <div class="tiny muted">Dữ liệu: ${R.products.size} sản phẩm · ${R.customers.size} khách · ${R.orders.length} đơn (3 tháng) · ${R.vouchers.length} phiếu kho.</div></div>`;
  staffPreEditor($('#spEd'),ro);bdEditor($('#bdEd'),ro);shEditor($('#shEd'),ro);routeEditor($('#rtEd'),ro);
  const b=$('#sSave');if(b)b.onclick=async()=>{const NUMK=['saleBase','saleAllow','saleStd','saleComm','salePct','shipFee','shipFeeOut','shipFeeFar','shipCC','shipCCOff','shipKg','shipPct','shipSwapStd','shipSwapPrice','shipSupNeg'];const keys=['saleBase','saleAllow','saleStd','saleComm','coLoc','salePct','shipFee','shipFeeOut','shipFeeFar','shipFarCodes','shipCC','shipCCOff','shipKg','shipPct','shipSwapStd','shipSwapPrice','shipSupNeg','shipBepCodes','vAlias','company','address','taxCode','dept','whName','whCode','whPlace','keeper','chiefAcc','director','circular','lockDate'];const d={};
    keys.forEach(k=>{const el=$('#s_'+k);const v=el?el.value.trim():String(s[k]??'');d[k]=NUMK.includes(k)?toNum(v):v});try{await R.db.doc('config/main').set(d);R.settings=d;toast('Đã lưu cài đặt')}catch(e){toast('Không lưu được')}}}

function routeEditor(box,ro){const L=R.ui.rtEdit||(R.ui.rtEdit=JSON.parse(JSON.stringify(RT())));const ships=[...R.staff.entries()].filter(([i,s])=>s.role==='ship'&&s.active!==false);
  L.forEach(r=>{if(!r.ship&&r.shipHint){const f=ships.find(([i,s])=>noAcc(s.name||staffName(i))===noAcc(r.shipHint));if(f)r.ship=f[0]}});
  const draw=()=>{box.innerHTML=`<div class="tiny muted">App tự xếp đơn vào tuyến theo mã đầu địa điểm giao, ví dụ “(09.BTL)…”. Khách tỉnh “(20.TỈNH)” xếp theo cột Tuyến giao của danh mục khách (${Object.keys(tinhMap()).length} địa điểm đã gán).</div>
   ${L.map((r,i)=>`<div class="card stack" style="gap:8px"><label class="f">Tên tuyến<input data-rn="${i}" value="${esc(r.name||'')}" ${ro?'readonly':''}></label>
    <label class="f">Mã tuyến (cách nhau bởi dấu phẩy)<input data-rc="${i}" value="${esc((r.codes||[]).join(', '))}" placeholder="VD: 09.BTL, 10.TH" ${ro?'readonly':''}></label>
    <label class="f">Tài khoản ship<select data-rsh="${i}" ${ro?'disabled':''}><option value="">— Chưa gán —</option>${ships.map(([id,s])=>`<option value="${esc(id)}" ${r.ship===id?'selected':''}>${esc(s.name||staffName(id))}</option>`).join('')}</select></label>
    ${r.shipHint&&!r.ship?`<div class="tiny" style="color:var(--warn)">Theo bảng tuyến: <b>${esc(r.shipHint)}</b> – chưa có tài khoản ship này. Ship tạo tài khoản, Quản lý duyệt vai trò Giao hàng rồi chọn ở đây.</div>`:''}
    ${ro?'':`<button class="btn sm" data-rdel="${i}" style="align-self:flex-start">Xóa tuyến</button>`}</div>`).join('')||'<div class="empty">Chưa có tuyến giao.</div>'}
   ${ro?'':'<button class="btn block" id="rtAdd">+ Thêm tuyến</button><button class="btn block pri" id="rtSave">Lưu tuyến giao</button>'}`;
   const sync=()=>{$$('[data-rn]',box).forEach(x=>L[+x.dataset.rn].name=x.value.trim());$$('[data-rc]',box).forEach(x=>L[+x.dataset.rc].codes=x.value.split(/[,;·]+/).map(y=>y.trim()).filter(Boolean));$$('[data-rsh]',box).forEach(x=>L[+x.dataset.rsh].ship=x.value)};
   $$('[data-rdel]',box).forEach(x=>x.onclick=()=>{sync();L.splice(+x.dataset.rdel,1);draw()});
   const a=$('#rtAdd');if(a)a.onclick=()=>{sync();L.push({id:'r'+Date.now().toString(36),name:'',codes:[],ship:''});draw()};
   const sv=$('#rtSave');if(sv)sv.onclick=async()=>{sync();if(L.some(r=>!r.name))return toast('Tuyến nào cũng cần có tên');sv.disabled=true;
     try{await R.db.doc('config/routes').set(Object.assign({},R.routes||{},{list:L,updatedAt:Date.now()}));R.ui.rtEdit=null;toast('Đã lưu tuyến giao')}catch(e){sv.disabled=false;toast('Không lưu được ('+(e.code||'lỗi')+')')}}};
  draw()}
function pickRoutes(list){const sel=shipRtSel();const on=new Set(sel.mode==='all'?[...RT().map(r=>r.id),'none']:sel.ids);const mr=myRoutes();
  const items=[...mr,...RT().map(r=>r.id).filter(id=>!mr.includes(id)),'none'];const cnt=id=>list.filter(o=>(routeOf(o)||'none')===id).length;
  const draw=b=>{b.innerHTML=`<div class="tiny muted">Tích thêm tuyến để xem đơn của tuyến khác (giao hộ / tăng cường).</div><div class="group">${items.map(id=>{const r=routeById(id);return `<div class="row tap" data-ri="${esc(id)}"><span style="width:22px;height:22px;border-radius:6px;border:2px solid ${on.has(id)?'var(--accent)':'var(--line)'};background:${on.has(id)?'var(--accent)':'transparent'};color:#fff;display:inline-grid;place-items:center;font-weight:800;flex:none">${on.has(id)?'✓':''}</span><div class="grow"><div class="t">${mr.includes(id)?'Tuyến của tôi <span class="chip g">mặc định</span>':esc(rtLabel(id))}</div>${mr.includes(id)?`<div class="tiny muted ell">${esc(rtLabel(id))}</div>`:''}<div class="tiny" style="color:var(--accent)">${r?'Ship: '+esc(r.ship?staffName(r.ship):'—'):'Khách chưa gán tuyến'}</div></div><span class="tiny muted" style="font-weight:700">${cnt(id)} đơn</span></div>`}).join('')}</div>`;
    $$('[data-ri]',b).forEach(x=>x.onclick=()=>{const id=x.dataset.ri;on.has(id)?on.delete(id):on.add(id);draw(b)})};
  openSheet('Chọn tuyến giao','',draw,{action:'Xem',onAction:()=>{const ids=[...on];R.ui.rtSel=ids.length>=items.length?{mode:'all',ids:[]}:(ids.length===mr.length&&ids.every(x=>mr.includes(x)))?{mode:'mine',ids:mr}:{mode:'custom',ids};closeSheet();render()}})}
function pickShipDay(){const t0=today(),t1=isoAdd(t0,1);const opt=[['','Tất cả ngày'],[t0,'Hôm nay · '+dmy(t0)],[t1,'Ngày mai · '+dmy(t1)]];
  openSheet('Ngày giao',`<div class="group">${opt.map(([k,l])=>`<div class="row tap" data-dy="${k}"><div class="grow t">${l}</div>${(R.ui.shipDay||'')===k?'<span style="color:var(--accent);font-weight:800">✓</span>':''}</div>`).join('')}</div><label class="f">Hoặc chọn ngày<input type="date" id="dyPick" value="${esc(R.ui.shipDay||'')}"></label>`,b=>{
    $$('[data-dy]',b).forEach(x=>x.onclick=()=>{R.ui.shipDay=x.dataset.dy;closeSheet();render()});const i=b.querySelector('#dyPick');i.onchange=()=>{if(i.value){R.ui.shipDay=i.value;closeSheet();render()}}})}

/* ================= ĐIỀU HƯỚNG ================= */
/* ================= v62: THỦ KHO – VẬN ĐƠN, TỒN THEO HÀNG BÁN CHẠY, CẢNH BÁO TỒN THẤP ================= */
const LOW_STOCK=()=>{const v=toNum((R.settings||{}).lowStock);return v>0?v:100};
const soldOf=code=>{const p=findProd(code);return p?toNum(p.soldQty):0};
function stockNow(){if(misaLast())return misaRows();const d=today();return nxt(d,d)}
/* v66: mặt hàng có đặt mức tồn tối thiểu riêng luôn được cảnh báo (kể cả chưa có số bán MISA) */function lowList(){return stockNow().filter(r=>r.known!==false&&(soldOf(r.code)>0||r.min>0)&&r.cuoi<(r.min>0?r.min:LOW_STOCK())).sort((a,b)=>a.cuoi-b.cuoi)}
function stSortRows(rows){const k=R.ui.stSort||'sold';const by=k==='code'?(a,b)=>a.code.localeCompare(b.code,'vi'):k==='low'?(a,b)=>((stStatus(b)[0]?1:0)-(stStatus(a)[0]?1:0))||(a.cuoi-b.cuoi):(a,b)=>(soldOf(b.code)-soldOf(a.code))||a.code.localeCompare(b.code,'vi');return rows.slice().sort(by)}
function stSortBar(){const k=R.ui.stSort||'sold';return `<div class="seg">${[['sold','Bán chạy nhất ↓'],['low','Sắp hết trước'],['code','Theo mã']].map(([x,l])=>`<button data-sts="${x}" class="${k===x?'on':''}">${l}</button>`).join('')}</div>`}
function stLowBanner(){const L=lowList();return L.length?`<div class="alert w tap" id="stLowB">⚠️ <b>${L.length} mặt hàng tồn dưới ${fmt(LOW_STOCK())}</b> – cần đặt thêm hàng. <u>Xem danh sách</u></div>`:''}
function bindStockExtras(){$$('[data-sts]').forEach(b=>b.onclick=()=>{R.ui.stSort=b.dataset.sts;render()});const lb=$('#stLowB');if(lb)lb.onclick=()=>lowSheet(true)}
const soldCell=code=>{const s=soldOf(code);return s?fmt(s):'<span class="muted">–</span>'};
function soldPeriod(){let f='',t='';for(const p of R.products.values())if(p.soldFrom){f=p.soldFrom;t=p.soldTo;break}return f?dm(f)+' – '+dm(t):''}
/* cảnh báo: bảng hiện khi mở app thủ kho, nhắc lại sau 2 giờ; thông báo hệ thống nếu máy cho phép */
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
function lowNotify(L){try{if(!('Notification' in window)||Notification.permission!=='granted'||!L.length)return;const body=L.length+' mặt hàng tồn dưới '+fmt(LOW_STOCK())+': '+L.slice(0,3).map(r=>r.name+' ('+fmt(r.cuoi)+')').join(', ')+(L.length>3?'…':'');const o={body,icon:'icon.png',tag:'viba-low'};
  if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)navigator.serviceWorker.getRegistration().then(g=>g?g.showNotification('VIBA Thủ kho – Cảnh báo hết hàng',o):new Notification('VIBA Thủ kho – Cảnh báo hết hàng',o)).catch(()=>{try{new Notification('VIBA Thủ kho – Cảnh báo hết hàng',o)}catch(e){}});else new Notification('VIBA Thủ kho – Cảnh báo hết hàng',o)}catch(e){}}
function lowAlertMaybe(){if(R.mode!=='kho'||!R.products||!R.products.size||!R.vouchers||R._lowShown)return;if(!$('#sheet').hidden)return;const sn=+LS.get('viba.lowSnooze')||0;if(Date.now()<sn)return;const L=lowList();R._lowShown=true;if(!L.length)return;lowNotify(L);setTimeout(()=>{if($('#sheet').hidden)lowSheet(false)},300)}
function lowSheet(manual){const L=lowList();const thr=LOW_STOCK();
  openSheet('⚠️ Cảnh báo hết hàng',`<div class="tiny muted">Mặt hàng đang bán có tồn hiện tại dưới ${fmt(thr)} (hoặc dưới tồn tối thiểu riêng) – cần đặt thêm hàng.</div>
   ${L.length?`<div class="tw"><table><thead><tr><th>Mặt hàng</th><th class="n">Đã bán${soldPeriod()?' ('+soldPeriod()+')':''}</th><th class="n">Tồn</th></tr></thead><tbody>${L.map(r=>`<tr><td>${esc(r.name)}<div class="tiny muted">${esc(r.code)} · ${esc(r.unit)}</div></td><td class="n">${fmt(soldOf(r.code))}</td><td class="n ${r.cuoi<=0?'neg':''}"><b style="color:${r.cuoi<=0?'#d33':'#c27c00'}">${fmt(r.cuoi)}</b></td></tr>`).join('')}</tbody></table></div>`:'<div class="alert g">Không có mặt hàng nào dưới mức cảnh báo.</div>'}
   ${L.length&&R.mode!=='view'?'<button class="btn block pri" id="lwNew">📝 Lập phiếu nhập hàng</button><button class="btn block" id="lwXls">📋 Xuất danh sách cần đặt (Excel)</button>':''}
   ${'Notification' in window&&Notification.permission==='default'?'<button class="btn block" id="lwNoti">🔔 Bật thông báo trên máy này</button>':''}
   <button class="btn block" id="lwLater">${manual?'Đóng':'Đã biết, nhắc lại sau 2 giờ'}</button>`,b=>{
    const x=(id,f)=>{const e=b.querySelector('#'+id);if(e)e.onclick=f};
    x('lwNew',()=>{const d=newVoucher('N');d.lines=L.map(r=>({code:r.code,name:r.name,unit:r.unit,qtyDoc:'',qty:'',note:'Tồn '+fmt(r.cuoi)}));R.vdraft=d;LS.set('viba.lowSnooze',String(Date.now()+2*3600e3));closeSheet();go('vnew');toast('Đã thêm '+L.length+' mặt hàng – nhập số lượng đặt rồi lưu phiếu')});
    x('lwXls',()=>{const S=ST();xlsxFile('Hang_can_dat_'+today()+'.xlsx',[{name:'Can dat',rows:[[S.company],['DANH SÁCH HÀNG CẦN ĐẶT THÊM (TỒN DƯỚI '+fmt(thr)+')'],['Ngày '+dmy(today())],[],['Mã hàng','Tên hàng','ĐVT','Đã bán '+soldPeriod(),'Tồn hiện tại','Mức cảnh báo','SL cần đặt'],...L.map(r=>[r.code,r.name,r.unit,soldOf(r.code),r.cuoi,r.min>0?r.min:thr,''])],cols:[12,36,8,14,12,12,12]}])});
    x('lwNoti',async()=>{try{const p=await Notification.requestPermission();toast(p==='granted'?'Đã bật thông báo':'Máy chưa cho phép thông báo');if(p==='granted')lowNotify(L)}catch(e){toast('Máy này không hỗ trợ thông báo')}closeSheet()});
    x('lwLater',()=>{if(!manual)LS.set('viba.lowSnooze',String(Date.now()+2*3600e3));closeSheet()})})}
setInterval(()=>{if(R.mode==='kho'&&Date.now()>(+LS.get('viba.lowSnooze')||0)){R._lowShown=false;lowAlertMaybe()}},10*60e3);
/* VẬN ĐƠN: tình trạng đơn theo ship */
function vdDay(){return R.ui.vdDay||today()}
function vdStat(o){if(o.status==='done')return o.paid?['g','Đã giao · '+(o.payMethod==='transfer'?'CK':o.payMethod==='cash'?'TM':'đã thu')]:['r','Đã giao · Nợ'];if(o.status==='shipping'||o.shipId)return['b','Đang giao'];return['w','Chờ nhận']}
/* v77: "Chưa thu" chỉ tính khách nợ lẻ thanh toán luôn (mã đầu TTL – Hà Nội, NLT – tỉnh); khách công nợ (KH…) không tính */
const isLe=o=>/^(TTL|NLT)/i.test(String(o.cust||'').trim());
function viewVanDon(v){if(R.ui.vdX)return vdFailView(v);const day=vdDay();/* v110: nút "Chưa xong" – đơn chờ nhận + đang giao của mọi ngày */const ALL=R.ui.vdAll!==false,dOf=o=>String(o.dlvDate||o.date||''),doneD=o=>o.doneAt&&!isNaN(+o.doneAt)?isoOf(new Date(+o.doneAt)):dOf(o),LA=R.orders.filter(o=>o.status!=='cancel'&&o.status!=='done');const L=ALL?LA.slice().sort((a,b)=>dOf(a).localeCompare(dOf(b))):(day>windowStart()?R.orders:(ordersIn(isoAdd(day,-10),day)||[])).filter(o=>o.status!=='cancel'&&(o.status==='done'?doneD(o)===day:dOf(o)===day));/* v111: Đã giao tính theo ngày giao thực tế */const lateL=L.filter(o=>o.status!=='done'&&dOf(o)<today());
  const wait=L.filter(o=>o.status==='new'&&!o.shipId),ing=L.filter(o=>o.status!=='done'&&o.status!=='new'||o.status==='new'&&o.shipId),done=L.filter(o=>o.status==='done'),owe=done.filter(o=>!o.paid&&isLe(o));
  /* v66: thu tiền theo hình thức (đơn giao ngày này đã thanh toán) */const paidAmt=o=>Math.min(orderTotal(o),toNum(o.paidAmount)||orderTotal(o));const cashL=L.filter(o=>o.paid&&o.payMethod==='cash'),ckL=L.filter(o=>o.paid&&o.payMethod&&o.payMethod!=='cash');const sumP=X=>X.reduce((s,o)=>s+paidAmt(o),0);
  const vf=R.ui.vdF||'',FL={late:['Quá hạn',lateL],wait:['Chờ nhận',wait],ing:['Đang giao',ing],done:['Đã giao',done],owe:['Chưa thu',owe],cash:['Thu tiền mặt',cashL],ck:['Thu chuyển khoản',ckL]},LF=vf&&FL[vf]?FL[vf][1]:L;
  const groups=new Map();/* v77: mục Chờ nhận gom theo ship phụ trách tuyến */const rtShip=o=>{const id=routeOf(o);const r=id&&RT().find(x=>x.id===id);return (r&&r.ship)||''};for(const o of LF){/* v70: đơn book ship / bán tại kho gom nhóm riêng */const k=offRoute(o)?'#'+o.shipMode:o.status==='new'&&!o.shipId?(vf==='wait'||ALL?rtShip(o):''):o.shipId||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
  const keys=[...groups.keys()].sort((a,b)=>(a===''?1:0)-(b===''?1:0)||staffName(a).localeCompare(staffName(b),'vi'));
  const rtOf=sid=>RT().filter(r=>r.ship===sid).map(r=>'T'+r.id).join(', ');
  const tm=isoAdd(today(),1);
  v.innerHTML=`<h1 class="big">Vận đơn</h1><div class="stack">${rbHtml()}
   <div class="seg"><button data-vda="1" class="${ALL?'on':''}" style="${ALL?'':'color:var(--bad);'}font-weight:700">Chưa xong ${LA.length}</button><button data-vdd="${isoAdd(today(),-1)}" class="${!ALL&&day===isoAdd(today(),-1)?'on':''}">Hôm qua</button><button data-vdd="${today()}" class="${!ALL&&day===today()?'on':''}">Hôm nay</button><button data-vdd="${tm}" class="${!ALL&&day===tm?'on':''}">Ngày mai</button></div>${fxBar()}
   ${ALL?`<div class="tiny muted" style="padding-left:4px">Tất cả đơn chưa giao xong · mọi ngày giao · ${L.length} đơn · ${vnd(L.reduce((s,o)=>s+orderTotal(o),0))}</div>`:`<div style="display:flex;gap:8px;align-items:center"><button class="btn sm" data-vdn="-1" aria-label="Ngày trước">‹</button><input type="date" id="vdDate" value="${day}" style="flex:1"><button class="btn sm" data-vdn="1" aria-label="Ngày sau">›</button></div><div class="tiny muted" style="padding-left:4px;margin-top:-4px">${wdName(day)}, ${dmy(day)}</div>`}
   <div class="kpis">${(ALL?[['wait','w'],['ing',''],['late',lateL.length?'r':'']]:[['wait','w'],['ing',''],['done','g'],['owe',owe.length?'r':'']]).map(([k,c])=>`<div class="kpi ${c} tap" data-vdf="${k}" role="button" style="cursor:pointer;${vf===k?'outline:2px solid var(--pri,#2b7de9);outline-offset:-2px':''}"><div class="l">${FL[k][0]}${vf===k?' ✓':''}</div><div class="v">${FL[k][1].length}</div></div>`).join('')}${(ALL?[]:[['cash','g','💵'],['ck','b','🏦']]).map(([k,c,ic])=>`<div class="kpi ${c} tap" data-vdf="${k}" role="button" style="cursor:pointer;${vf===k?'outline:2px solid var(--pri,#2b7de9);outline-offset:-2px':''}"><div class="l">${ic} ${FL[k][0]}${vf===k?' ✓':''}</div><div class="v" style="font-size:20px">${vnd(sumP(FL[k][1]))}</div><div class="tiny muted">${FL[k][1].length} đơn</div></div>`).join('')}</div>
   ${vf&&FL[vf]?`<div class="hrow" style="justify-content:space-between"><span class="small">Đang lọc: <b>${FL[vf][0]}</b> · ${LF.length} đơn · ${vnd(vf==='cash'||vf==='ck'?sumP(LF):LF.reduce((s,o)=>s+orderTotal(o),0))}</span><button class="btn sm" id="vdFx">✕ Xem tất cả</button></div>`:''}
   ${keys.length?keys.map(k=>{const G=groups.get(k).sort((a,b)=>(a.status==='done')-(b.status==='done')||(ALL?dOf(a).localeCompare(dOf(b)):0)||String(a.custName).localeCompare(String(b.custName),'vi'));const nI=G.filter(o=>o.status!=='done').length,nD=G.filter(o=>o.status==='done').length,nO=G.filter(o=>o.status==='done'&&!o.paid).length;const sum=G.reduce((s,o)=>s+orderTotal(o),0);
     const op=R.ui.vdOpen&&R.ui.vdOpen.has(vf+'|'+k);const GA=k?L.filter(o=>!offRoute(o)&&o.shipId===k):G;const aW=k&&k[0]!=='#'?L.filter(o=>!offRoute(o)&&o.status==='new'&&!o.shipId&&rtShip(o)===k).length:0;const aT=k&&k[0]!=='#'?GA.length+aW:G.length;const aI=GA.filter(o=>o.status!=='done').length,aD=GA.filter(o=>o.status==='done').length,aO=GA.filter(o=>o.status==='done'&&!o.paid&&isLe(o)).length;const aL=G.filter(o=>o.status!=='done'&&dOf(o)<today()).length;
     return `<div class="card stack" style="gap:6px"><div class="tap" data-vdg="${esc(k)}" role="button" style="cursor:pointer"><div class="hrow" style="justify-content:space-between;flex-wrap:nowrap"><b>${k==='#book'?'📦 Book ship':k==='#kho'?'🏬 Bán tại kho':k?'🚚 '+esc(staffName(k))+(rtOf(k)?' · '+rtOf(k):'')+' <span style="font-weight:600;color:var(--muted);white-space:nowrap">('+aT+' đơn)</span>':'⏳ Chưa có ship nhận'}</b><span style="display:flex;align-items:center;gap:8px;white-space:nowrap"><span class="tiny muted">${G.length} đơn · ${vnd(sum)}</span><span style="font-size:18px;color:var(--muted)">${op?'▾':'▸'}</span></span></div>
      ${k&&k[0]!=='#'?`<div class="hrow" style="margin-top:6px">${vf==='wait'||ALL?`<span class="chip" style="background:#3a3216;color:#f2c94c">Chờ nhận ${aW}</span>`:''}<span class="chip b"${aI?'':' style="opacity:.55"'}>Đang giao ${aI}</span>${ALL?(aL?`<span class="chip r">Quá hạn ${aL}</span>`:''):`<span class="chip g"${aD?'':' style="opacity:.55"'}>Đã giao ${aD}</span>`}${aO?`<span class="chip r">Chưa thu ${aO}</span>`:''}${aD?`<button class="btn sm" data-vdp="${esc(k)}" style="min-height:0;padding:3px 10px;margin-left:auto">🖨️ In</button>`:''}</div>`:''}</div>
      ${op?G.map(o=>{const [c,l]=vdStat(o);const rt=routeOf(o);return `<div class="row tap" data-vdo="${esc(o.id)}" style="padding:6px 0;min-height:0;border-top:1px solid var(--line,#eef2f6)"><div class="grow"><div style="font-size:14px">${esc(o.custName)}</div><div class="tiny muted ell">${esc(o.address||'')}${!k&&rt?' · T'+esc(rt):''} · ${esc(o.no)}${o.shipMode==='book'&&o.book&&o.book.via?' · '+esc(o.book.via):''}</div><div class="tiny" style="margin-top:3px;color:var(--fg);font-weight:600">📝 Đặt <b style="color:var(--fg)">${dm(o.date)}</b> · 🚚 Hẹn giao <b style="color:${(o.dlvDate||o.date)<today()&&o.status!=='done'?'var(--bad)':'var(--blue)'}">${dm(o.dlvDate||o.date)}</b>${o.status==='done'&&doneD(o)>dOf(o)?` · ✅ Giao xong <b style="color:var(--bad)">${dm(doneD(o))} · trễ ${Math.round((Date.parse(doneD(o))-Date.parse(dOf(o)))/864e5)} ngày</b>`:''}</div></div><div style="text-align:right"><span class="chip ${c}">${l}</span><div class="tiny">${vnd(orderTotal(o))}</div></div></div>`}).join(''):''}</div>`}).join(''):'<div class="empty"><b>'+(ALL?(vf&&FL[vf]?'Không có đơn "'+FL[vf][0]+'" chưa giao xong':'Không còn đơn chưa giao xong'):(vf&&FL[vf]?'Không có đơn "'+FL[vf][0]+'" ngày ':'Không có đơn giao ngày ')+dmy(day))+'</b></div>'}
   ${R.mode==='admin'?'<button class="btn block" id="vdAll">📋 Tất cả đơn hàng (tìm, sửa, huỷ đơn)</button>':'<div class="tiny muted">Bấm vào đơn để xem mặt hàng, số lượng. '+(R.mode==='view'?'Tài khoản chỉ xem.':'Thủ kho chỉ xem, không sửa đơn.')+'</div>'}</div>`;{const a=$('#vdAll');if(a)a.onclick=()=>go('orders')}
  $$('[data-vdd]').forEach(b=>b.onclick=()=>{R.ui.vdDay=b.dataset.vdd;if(R.ui.vdAll&&R.ui.vdF==='late')R.ui.vdF='';R.ui.vdAll=false;render()});$$('[data-vda]').forEach(b=>b.onclick=()=>{R.ui.vdAll=true;if(!['wait','ing','late'].includes(R.ui.vdF||'x'))R.ui.vdF='';render()});
  $$('[data-vdf]').forEach(b=>b.onclick=()=>{R.ui.vdF=R.ui.vdF===b.dataset.vdf?'':b.dataset.vdf;render()});
  /* v77: bấm tên ship → mở/đóng danh sách đơn của ship đó */$$('[data-vdg]').forEach(b=>b.onclick=()=>{R.ui.vdOpen=R.ui.vdOpen||new Set();const key=(R.ui.vdF||'')+'|'+b.dataset.vdg;R.ui.vdOpen.has(key)?R.ui.vdOpen.delete(key):R.ui.vdOpen.add(key);render()});{const x=$('#vdFx');if(x)x.onclick=()=>{R.ui.vdF='';render()}}
  {const vi=$('#vdDate');if(vi)vi.onchange=()=>{if(vi.value){R.ui.vdDay=vi.value;render()}}}$$('[data-vdn]').forEach(b=>b.onclick=()=>{R.ui.vdDay=isoAdd(vdDay(),+b.dataset.vdn);render()});
  $$('[data-vdp]').forEach(b=>b.onclick=e=>{e.stopPropagation();const k=b.dataset.vdp;printBK(k,L.filter(o=>o.shipId===k&&o.status==='done'),dmy(day),[day,day])});
  $$('[data-vdo]').forEach(r=>r.onclick=()=>{const o=L.find(o=>o.id===r.dataset.vdo);R.mode==='admin'?orderDetail(o):vdDetail(o)});$$('[data-rbo]').forEach(r=>r.onclick=()=>rbSheet(R.orders.find(o=>o.id===r.dataset.rbo)));{const x=$('#vdX');if(x)x.onclick=()=>{R.ui.vdX=true;render()}}}
function vdDetail(o){if(!o)return;const [c,l]=vdStat(o);
  openSheet('Đơn '+o.no,`<div class="hrow"><span class="chip ${c}">${l}</span>${o.arising?'<span class="chip b">Phát sinh</span>':''}${((o.supPhotos||[]).length+(o.badPhotos||[]).length+(o.traPhotos||[]).length)?'<span class="chip" style="background:#fff5ea;color:#b35400">📸 ĐT/HT '+fmt(sumL(o,'swap')+sumL(o,'bad')+sumL(o,'ret'))+'</span>':''}${smChip(o)}</div>${cxHtml(o)}${o.shipMode==='book'&&o.book?`<div class="tiny" style="margin-top:6px">📦 ${esc(o.book.via||'')}${o.book.cost?' · cước công ty trả '+vnd(o.book.cost):''}${o.book.ref?' · '+esc(o.book.ref):''}</div>`:''}${o.shipMode==='kho'&&o.pickupBy?`<div class="tiny" style="margin-top:6px">🏬 Người lấy: ${esc(o.pickupBy)}</div>`:''}
   <div class="group"><div class="row"><div class="grow"><div class="t">${esc(o.custName)}</div><div class="s">${esc(o.address||'')}</div></div></div>
   <div class="row"><div class="grow s">📝 Ngày đặt <b>${dmy(o.date)}</b> · 🚚 Ngày giao <b>${dmy(o.dlvDate||o.date)}</b></div></div>
   <div class="row"><div class="grow s">Sale: ${esc(staffName(o.saleId))}${o.shipId?' · Ship: '+esc(staffName(o.shipId)):''}</div></div></div>
   <div class="tw"><table><thead><tr><th>Mặt hàng</th><th class="n">SL</th><th class="n">Tặng</th><th class="n">Hỗ trợ</th><th class="n">Trả</th></tr></thead><tbody>${(o.lines||[]).filter(x=>!isFee(x)).map(x=>`<tr><td>${esc(x.name)}${x.extra?' <span class="chip g" style="font-size:11px">Thêm khi giao</span>':''}<div class="tiny muted">${esc(x.code)} · ${esc(x.unit||'')}</div></td><td class="n">${fmt(x.qty)}</td><td class="n">${fmt0(x.gift)}</td><td class="n">${fmt0(x.swap)}</td><td class="n">${fmt0(x.ret)}</td></tr>`).join('')}</tbody></table></div>
   <div class="card"><div class="totalbar"><span class="muted">Tổng tiền hàng</span><span class="money">${vnd(orderTotal(o))}</span></div>${o.paid?`<div class="tiny">Đã thu ${vnd(o.paidAmount)} – ${PM_NAME[o.payMethod]||''}</div>`:''}</div>${o.note?`<div class="card small">${esc(o.note)}</div>`:''}${offRoute(o)&&o.status!=='done'&&o.status!=='cancel'&&(R.mode==='kho'||R.mode==='admin')?'<button class="btn block pri" id="vdDone">✅ Xác nhận đã giao / thu tiền</button>':''}${offRoute(o)&&o.status==='done'&&!o.paid&&(R.mode==='kho'||R.mode==='admin')?'<button class="btn block pri" id="vdPay">💵 Cập nhật đã thanh toán</button>':''}`,b=>{const x=b.querySelector('#vdDone');if(x)x.onclick=()=>{closeSheet();deliverSheet(o)};const y=b.querySelector('#vdPay');if(y)y.onclick=()=>{closeSheet();paySheet(o)}})}

const TABS={
  sale:[['new','Lên đơn','cart'],['orders','Đơn của tôi','list'],['att','Chấm công','cam'],['report','Báo cáo','chart']],
  ship:[['todo','Cần giao','truck'],['new','Phát sinh','cart'],['done','Đã giao','check'],['report','Báo cáo','chart']],
  kho:[['vnew','Lập phiếu','doc'],['vlist','Phiếu','list'],['vdon','Vận đơn','truck'],['stock','Tồn kho','box']],
  view:[['orders','Đơn hàng','list'],['vdon','Vận đơn','truck'],['stock','Tồn kho','box']], ketoan:[['dash','Công việc','check'],['vdon','Vận đơn','truck'],['stock','Kho','box']], ketoantt:[['dash','Công việc','check'],['sales','Báo cáo','chart'],['stock','Kho','box']],
  admin:[['dash','Tổng quan','home'],['sales','Báo cáo','chart'],['vdon','Vận đơn','truck'],['stock','Kho','box'],['catalog','Danh mục','book'],['settings','Cài đặt','gear']]};
function views(){return{
  sale:{new:viewSaleNew,orders:viewSaleOrders,att:viewAttend,report:v=>{if(!R._repIn){R._repIn=1;R.per={p:'ca',from:'',to:''}}const ru=R.repUid&&myRole()==='admin'?R.repUid:null;viewSaleReport(v,ru||R.uid);if(ru){v.insertAdjacentHTML('afterbegin',`<div class="alert b" style="font-size:14px;margin-bottom:10px">👁 Đang xem báo cáo của <b>${esc(staffName(ru))}</b> (Quản lý chỉ xem) · <a href="#" id="repBack" style="font-weight:700">‹ Về Báo cáo bán hàng</a></div>`);const b=$('#repBack');if(b)b.onclick=e=>{e.preventDefault();R.repUid=null;R.mode='admin';go('sales')}}}},
  ship:{todo:viewShipTodo,new:viewSaleNew,done:viewShipDone,report:v=>viewShipReport(v,R.uid)},
  kho:{vnew:viewKhoNew,vlist:viewKhoList,vdon:viewVanDon,stock:viewStock,byorder:viewKhoByOrder},
  view:{orders:v=>{orderListView(v,R.orders,{title:'Đơn hàng',who:'saleId'});viewBanner(v)},vdon:v=>{viewVanDon(v);viewBanner(v)},stock:v=>{viewStock(v);viewBanner(v)}},
  admin:{dash:viewDash,sales:viewSalesRep,vdon:viewVanDon,orders:viewAllOrders,stock:viewStock,catalog:viewCatalog,settings:viewSettings}, ketoan:{dash:v=>{v.innerHTML='<div class="muted" style="padding:24px;text-align:center">Đang tải công việc…</div>'},vdon:viewVanDon,stock:viewStock}, ketoantt:{dash:v=>{v.innerHTML='<div class="muted" style="padding:24px;text-align:center">Đang tải công việc…</div>'},sales:viewSalesRep,stock:viewStock}}}
/* v113: tài khoản Chỉ xem (thực tập) – máy chủ chặn mọi thao tác ghi, chỉ đồng bộ đơn hàng, sản phẩm, phiếu kho */
function viewBanner(v){v.insertAdjacentHTML('afterbegin','<div class="alert" style="margin-bottom:10px">👁 Tài khoản thực tập – <b>chỉ xem</b>, không nhập/sửa được dữ liệu.</div>')}
function go(tab){if(tab!=='report'){R._repIn=0;R.repUid=null}if(tab!=='sales'&&tab!=='report')R._salIn=0;R.tab=tab;try{localStorage.setItem('viba.tab',R.mode+':'+tab)}catch(e){}render();window.scrollTo({top:0})}
/* ghép cây mới (nf) vào cây cũ (oldP) mà KHÔNG gỡ ô đang gõ (focus) khỏi trang: iPhone không đóng bàn phím, gõ tiếng Việt không bị mất chữ */
function graft(oldP,newP,focus){const nf=newP.querySelector('#'+CSS.escape(focus.id));if(!nf)return false;
  const step=(op,np)=>{if(op!==focus&&op!==oldP){for(const at of [...op.attributes])if(!np.hasAttribute(at.name))op.removeAttribute(at.name);for(const at of [...np.attributes])if(op.getAttribute(at.name)!==at.value)op.setAttribute(at.name,at.value)}
    if(op===focus){for(const k of ['oninput','onkeydown','onkeyup','onchange','onfocus','onblur','onclick'])op[k]=np[k];return}
    const oc=[...op.children].find(c=>c===focus||c.contains(focus)),nc=[...np.childNodes].find(c=>c===nf||(c.contains&&c.contains(nf)));if(!oc||!nc)return;
    for(const c of [...op.childNodes])if(c!==oc)c.remove();let before=true;for(const c of [...np.childNodes]){if(c===nc){before=false;continue}if(before)op.insertBefore(c,oc);else op.appendChild(c)}
    step(oc,nc)};
  step(oldP,newP);return true}
function render(){const role=myRole();const who=$('#who');
  if(!R.db){who.innerHTML=R.checked?'<span class="chip r">Chưa kết nối</span>':'<span class="chip">Đang kết nối…</span>';
    $('#view').innerHTML=R.checked?'<h1 class="big">VIBA FOOD</h1><div class="alert r">Không kết nối được máy chủ dữ liệu. Kiểm tra mạng rồi tải lại trang.</div>':'<div class="empty">Đang tải…</div>';$('#tabbar').hidden=true;return}
  if(!role){who.innerHTML=`<span class="chip">${esc(R.names[R.uid]||'Tài khoản mới')}</span>${window.vibaChangePw?'<button class="btn sm" onclick="vibaChangePw()">Đổi MK</button>':''}<button class="btn sm" onclick="vibaLogout()">Đăng xuất</button>`;$('#tabbar').hidden=true;$('#modeSw').innerHTML='';
    $('#view').innerHTML=`<h1 class="big">Xin chào</h1><div class="card stack"><div style="font-weight:700;font-size:17px">Tài khoản chưa được phân quyền</div><div class="muted">App đã gửi yêu cầu tới quản lý. Khi được giao vai trò (Bán hàng, Giao hàng hoặc Thủ kho), màn hình làm việc sẽ tự hiện ra.</div>${R.staff.get(R.uid)&&R.staff.get(R.uid).active===false?'<div class="alert r">Tài khoản đang bị khóa. Nếu bạn đã có tài khoản khác (đăng nhập bằng số điện thoại), bấm nút dưới để đăng nhập lại.</div>':''}<button class="btn block pri" onclick="vibaLogout()">🔄 Đăng xuất – đăng nhập tài khoản khác</button></div>`;return}
  /* v115: tài khoản Sản xuất dùng trang riêng sanxuat.html */if(role==='sx'){location.replace('sanxuat.html');return}
  if(role!=='admin')R.mode=role;else if(!R.mode)R.mode='admin';
  const tabs=TABS[R.mode];if(!tabs.some(t=>t[0]===R.tab)&&!(R.mode==='admin'&&R.tab==='orders'))R.tab=tabs[0][0];
  who.innerHTML=`<span class="chip g">${ROLE_NAME[role]}</span><span>${esc(staffName(R.uid))}</span><a class="btn sm" href="viec.html">📋 Việc</a>${role==='admin'||role==='kho'||role==='ketoan'||role==='ketoantt'?'<a class="btn sm" href="erp.html">📦 ERP</a>':''}${window.vibaChangePw?'<button class="btn sm" onclick="vibaChangePw()">Đổi MK</button>':''}<button class="btn sm" onclick="vibaLogout()">Đăng xuất</button>`;
  /* v150 (12/12/2026): nút 📷 Chấm công cho kế toán, sale, kho, ship (chấm công Hà Nội – mở chamcong.html, quét mã QR tại Kho – VP Hà Nội) */
  if(!document.getElementById('ccBar')&&['ketoan','ketoantt','sale','kho','ship'].includes(role)){const tp=document.querySelector('header.top');if(tp)tp.insertAdjacentHTML('afterend','<a id="ccBar" class="btn block pri" href="chamcong.html" style="margin:8px 0 4px;font-size:16px;font-weight:700">📷 Chấm công</a>')}
  $('#modeSw').innerHTML=role==='admin'?`<select id="modeSel" aria-label="Chế độ xem" style="min-height:36px;padding:6px 10px;font-size:14px;width:auto">${Object.entries(ROLE_NAME).map(([k,l])=>`<option value="${k}" ${R.mode===k?'selected':''}>${k==='admin'?'Xem: Quản lý':'Xem như '+l}</option>`).join('')}<option value="__sx">🏭 Mở Sản xuất</option></select>`:'';if(window.APP_MODE!=='admin')$('#modeSw').insertAdjacentHTML('beforeend','<span style="display:inline-flex;gap:6px;margin-left:6px"><a class="btn sm pri" href="viec.html">📋 Công việc</a>'+(role==='admin'||role==='kho'?'<a class="btn sm" href="erp.html">📦 ERP</a>':'')+'</span>');
  const ms=$('#modeSel');if(ms)ms.onchange=()=>{if(ms.value==='__sx'){location.href='sanxuat.html';return}R.repUid=null;R.mode=ms.value;R.tab=TABS[R.mode][0][0];try{localStorage.setItem('viba.tab',R.mode+':'+R.tab)}catch(e){}render()};
  const pend=[...R.requests.keys()].filter(id=>!R.staff.has(id)).length;
  $('#tabs').innerHTML=tabs.map(([k,l,ic])=>`<button data-tab="${k}" class="${R.tab===k?'on':''}" aria-current="${R.tab===k?'page':'false'}">${ICON[ic]}<span>${l}${k==='catalog'&&pend&&R.isOwner?' •':''}${k==='todo'?' ('+shipTodoCount()+')':''}${k==='orders'&&R.mode==='sale'?(n=>n?' ('+n+')':'')(psUnseen()):''}${k==='stock'&&R.mode==='kho'?(n=>n?' ⚠'+n:'')(lowList().length):''}</span></button>`).join('');$('#tabbar').hidden=false;
  $$('#tabs [data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
  $('#wrap').classList.toggle('wide',R.mode==='admin'||R.mode==='kho');
  const v=$('#view');const a=document.activeElement;const keep=a&&a.id&&v.contains(a)?{id:a.id,s:a.selectionStart,e:a.selectionEnd}:null;
  if(keep&&(a.tagName==='INPUT'&&!/^(checkbox|radio|file)$/.test(a.type)||a.tagName==='TEXTAREA')){const tmp=document.createElement('div');ROOT=tmp;try{views()[R.mode][R.tab](tmp)}finally{ROOT=null}
    if(graft(v,tmp,a))return finishRender()}
  views()[R.mode][R.tab](v);
  if(keep){const el=document.getElementById(keep.id);if(el){el.focus();try{if(keep.s!=null)el.setSelectionRange(keep.s,keep.e)}catch(e){}}}
  finishRender()}
/* v87: dòng "Cập nhật lúc … · ↻ Làm mới" đầu màn hình */
function syncBarUpd(){const v=$('#view'),S=window.vibaSync;if(!v||!R.db||!S||!myRole())return;let b=document.getElementById('syncBar');if(!b||b.parentNode!==v){b=document.createElement('div');b.id='syncBar';b.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 6px';v.prepend(b)}
  const t=S.last?new Date(S.last).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'…';const PQ=window.vibaPending,pn=PQ?PQ.count():0;
  if(pn){b.innerHTML=`<span class="tiny" style="color:var(--bad);font-weight:700">⏳ ${pn} đơn/thay đổi CHƯA ĐỒNG BỘ – app đang tự gửi lại${PQ.busy?'…':''}</span><button class="btn sm" id="syncNowBtn" style="min-height:0;padding:4px 12px">↑ Gửi lại ngay</button>`;b.querySelector('#syncNowBtn').onclick=()=>{PQ.retry();toast('Đang gửi lại…')};return}
  const st=R.ui.syncFull?'⏳ Đang tải lại toàn bộ…':S.busy&&!S.last?'⏳ Đang tải…':S.err?'⚠️ Mạng yếu – đang thử lại · dữ liệu lúc '+t:'🔄 Cập nhật lúc '+t;
  b.innerHTML=`<span class="tiny" style="color:${S.err?'var(--bad)':'var(--muted)'};font-weight:600">${st}</span><button class="btn sm" id="syncNowBtn" style="min-height:0;padding:4px 12px" ${R.ui.syncFull?'disabled':''}>↻ Làm mới</button>`;
  b.querySelector('#syncNowBtn').onclick=async()=>{R.ui.syncFull=true;syncBarUpd();toast('Đang tải lại toàn bộ dữ liệu…');try{await S.full();toast('✓ Đã tải lại đầy đủ')}catch(e){toast('Chưa tải được – kiểm tra mạng rồi thử lại')}R.ui.syncFull=false;render()}}
window.addEventListener('viba-sync',()=>{try{syncBarUpd()}catch(e){}});
/* v103: hàng chờ gửi thay đổi → vẽ lại nhãn, báo khi đã đồng bộ */window.addEventListener('viba-pending',ev=>{const x=(ev&&ev.detail)||{};try{syncBarUpd()}catch(e){}if(x.done&&/^orders\//.test(x.done)){const id=x.done.slice(7);toast(x.from?'✓ Đã đồng bộ đơn – số mới '+id+' (số '+x.from.slice(7)+' đã có người dùng)':'✓ Đã đồng bộ đơn '+id)}else if(x.conflict){toast('⚠ Đơn '+x.conflict.slice(7)+' đã được người khác cập nhật – thay đổi của bạn chưa lưu, kiểm tra lại')}clearTimeout(window.__vpT);window.__vpT=setTimeout(()=>{try{soon()}catch(e){}},300)});setInterval(()=>{try{syncBarUpd()}catch(e){}},30000);
/* v116: SINH NHẬT NHÂN VIÊN (app bán hàng/giao hàng/kho/quản lý; không áp dụng phân hệ sản xuất sx.js) – config/bday {list:[{name,dm:'d/m'}],msg}; lời chúc lưu ở 'wishes' (không xoá); chỉ hiện trong đúng ngày sinh nhật; mở app là thấy, không cần thông báo */
const BD_MSG0='VIBA FOOD chúc bạn tuổi mới thật nhiều sức khoẻ, niềm vui và thành công!';
const BD_TPL=['Chúc mừng sinh nhật! 🎉','Tuổi mới nhiều sức khoẻ 💪','Luôn vui vẻ, thành công 🌟','Thượng lộ bình an 🚚'];
const bdKey=n=>noAcc(n).replace(/\s+/g,' ');
const bdNorm=v=>{const m=String(v||'').trim().match(/^(\d{1,2})[\/\-.](\d{1,2})$/);if(!m)return null;const d=+m[1],mo=+m[2];if(mo<1||mo>12||d<1||d>31)return null;return d+'/'+mo};
function bdList(){return((R.bday&&R.bday.list)||[]).filter(x=>x&&x.name&&bdNorm(x.dm))}
/* chỉ nhân viên có tài khoản app đang hoạt động (không tính khoá, Chỉ xem, sản xuất) */
function bdAcc(name){const k=bdKey(name);for(const s of R.staff.values())if(s&&s.active!==false&&s.role!=='view'&&s.role!=='sx'&&bdKey(s.name)===k)return s;return null}
function bdToday(){const t=today();const k=(+t.slice(8,10))+'/'+(+t.slice(5,7));return bdList().filter(x=>bdNorm(x.dm)===k&&bdAcc(x.name))}
function bdMe(){return bdKey(staffName(R.uid))}
function bdCan(){const r=myRole();return !!r&&r!=='view'}
function bdWishes(name){const k=bdKey(name),t=today();return(R.wishes||[]).filter(w=>w&&w.toKey===k&&w.d===t&&w.text).sort((a,b)=>(toNum(a.at)||0)-(toNum(b.at)||0))}
const bdHM=t=>{const d=new Date(toNum(t));return isNaN(d)?'':pad(d.getHours())+':'+pad(d.getMinutes())};
const bdMsg=()=>(R.bday&&R.bday.msg)||BD_MSG0;
function bdInject(){try{const old=document.getElementById('bdBar');if(old)old.remove();const v=$('#view');if(!v||!R.db||!bdCan())return;const L=bdToday();if(!L.length)return;
  const me=bdMe(),mine=L.find(x=>bdKey(x.name)===me);
  if(mine&&LS.get('viba.bdSeen')!==today()+'|'+R.uid){LS.set('viba.bdSeen',today()+'|'+R.uid);setTimeout(()=>bdCard(mine),500)}
  if(LS.get('viba.bdHide')===today())return;
  const items=L.map(x=>{const n=bdWishes(x.name).length,isMe=x===mine;return `<div style="display:flex;gap:10px;align-items:center;padding-right:22px"><div style="font-size:28px;line-height:1">🎂</div><div style="flex:1;min-width:0"><div style="font-weight:800;font-size:15px">${isMe?'Hôm nay là sinh nhật của bạn!':'Hôm nay sinh nhật <span style="color:#1B69A3">'+esc(x.name)+'</span>'}</div><div class="tiny muted">${n} lời chúc</div></div></div><div style="display:flex;gap:8px;margin-top:8px">${isMe?'':`<button class="btn sm pri" data-bdw="${esc(x.name)}" style="flex:1">🎉 Gửi lời chúc</button>`}<button class="btn sm" data-bdl="${esc(x.name)}" style="flex:1">Xem lời chúc</button></div>`}).join('<div style="border-top:1px solid var(--line);margin:10px 0"></div>');
  const d=document.createElement('div');d.id='bdBar';d.style.cssText='background:linear-gradient(135deg,#EAF2F9,#F3EEFF);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:0 0 12px;position:relative;grid-column:1/-1';
  d.innerHTML='<button data-bdx aria-label="Ẩn trong hôm nay" style="position:absolute;right:6px;top:4px;background:none;border:0;font-size:18px;color:#5F6D7D;cursor:pointer;padding:6px">✕</button>'+items;v.prepend(d);
  d.querySelector('[data-bdx]').onclick=()=>{LS.set('viba.bdHide',today());d.remove()};
  d.querySelectorAll('[data-bdw]').forEach(b=>b.onclick=()=>bdSend(b.dataset.bdw));d.querySelectorAll('[data-bdl]').forEach(b=>b.onclick=()=>bdShow(b.dataset.bdl))}catch(e){}}
function bdCard(x){if(document.getElementById('bdCard'))return;const n=bdWishes(x.name).length;const o=document.createElement('div');o.id='bdCard';o.style.cssText='position:fixed;inset:0;background:rgba(15,27,41,.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px';
  o.innerHTML=`<div style="background:#fff;color:#0F1B29;border-radius:24px;padding:26px 22px;text-align:center;max-width:360px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,.25)"><div style="font-size:54px;line-height:1">🎂</div><div style="height:4px;width:60px;background:linear-gradient(90deg,#1B69A3,#06B6D4,#8B5CF6,#EC4899);border-radius:4px;margin:14px auto"></div><div style="font-size:14px;color:#5F6D7D;font-weight:700;letter-spacing:.04em">CHÚC MỪNG SINH NHẬT</div><div style="font-size:26px;font-weight:900;color:#1B69A3;margin:6px 0">${esc(x.name)}</div><div style="font-size:15px;line-height:1.55">${esc(bdMsg())} 🎉</div><div style="font-size:13px;color:#5F6D7D;margin:14px 0 4px">💬 ${n?'Đã có <b style="color:#0F1B29">'+n+' lời chúc</b> từ đồng nghiệp':'Lời chúc của đồng nghiệp sẽ hiện ở đây trong hôm nay'}</div><button class="btn block pri" data-k="l" style="margin-top:10px">Xem lời chúc</button><button class="btn block" data-k="x" style="margin-top:8px">Đóng</button><div class="tiny muted" style="margin-top:10px">Ban Giám đốc · Công ty TNHH Nông nghiệp VIBA</div></div>`;
  document.body.appendChild(o);o.querySelector('[data-k="x"]').onclick=()=>o.remove();o.querySelector('[data-k="l"]').onclick=()=>{o.remove();bdShow(x.name)}}
function bdShow(name){const W=bdWishes(name),isMe=bdKey(name)===bdMe();
  openSheet('🎂 Lời chúc · '+name,`<div class="stack"><div style="background:linear-gradient(135deg,#1B69A3,#4F46E5);color:#fff;border-radius:14px;padding:12px 14px"><div style="font-size:12px;opacity:.85">BAN GIÁM ĐỐC</div><div style="font-weight:700;font-size:14px;margin-top:2px">${esc(bdMsg())}</div></div>
   ${W.map(w=>`<div class="card" style="padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="font-size:14px">${esc(w.fromName||staffName(w.from))}</b><span class="tiny muted">${bdHM(w.at)}${isMe?` <button class="btn ghost" data-lk="${esc(w.id)}" style="padding:0 4px;min-height:0;font-size:16px" aria-label="Cảm ơn">${w.liked?'❤️':'🤍'}</button>`:(w.liked?' · ❤️':'')}</span></div><div style="font-size:14px;margin-top:3px;white-space:pre-wrap;word-break:break-word">${esc(w.text)}</div></div>`).join('')||'<div class="empty">Chưa có lời chúc nào.</div>'}
   ${!isMe&&bdCan()?'<button class="btn block pri" id="bdGo">🎉 Gửi lời chúc</button>':''}${isMe&&W.length?'<div class="tiny muted" style="text-align:center">Bấm 🤍 để cảm ơn người gửi.</div>':''}</div>`,b=>{
    const g=b.querySelector('#bdGo');if(g)g.onclick=()=>{closeSheet();bdSend(name)};
    b.querySelectorAll('[data-lk]').forEach(x=>x.onclick=async()=>{const w=W.find(y=>y.id===x.dataset.lk);if(!w)return;w.liked=!w.liked;x.textContent=w.liked?'❤️':'🤍';try{await R.db.doc('wishes/'+w.id).update({liked:w.liked})}catch(e){toast('Không lưu được')}})})}
function bdSend(name){if(!bdCan())return;const id='w-'+today()+'-'+bdKey(name).replace(/[^a-z0-9]+/g,'_')+'-'+R.uid;const ex=(R.wishes||[]).find(w=>w.id===id);
  openSheet('Chúc mừng '+name+' 🎂',`<div class="stack"><div class="tiny muted" style="font-weight:700">CHỌN NHANH</div><div style="display:flex;flex-wrap:wrap;gap:8px">${BD_TPL.map((t,i)=>`<button type="button" class="chip" data-tp="${i}" style="font-size:13px;padding:7px 11px;border:1px solid var(--line);background:#fff;color:#0F1B29;cursor:pointer">${esc(t)}</button>`).join('')}</div>
   <label class="f">Lời chúc của bạn<textarea id="bdTx" maxlength="200" style="min-height:96px;font-size:15px">${esc(ex?ex.text:'')}</textarea></label>
   <div style="display:flex;gap:12px;flex-wrap:wrap">${['🎉','🎂','🌸','🎁','💐','❤️','👏'].map(e=>`<button type="button" data-em="${e}" style="background:none;border:0;font-size:24px;cursor:pointer;padding:0">${e}</button>`).join('')}</div>
   <div class="tiny muted" id="bdCnt" style="text-align:right"></div><div id="bdM"></div><button class="btn block pri" id="bdOk">${ex?'Cập nhật lời chúc':'Gửi lời chúc'}</button></div>`,b=>{
    const tx=b.querySelector('#bdTx'),cn=b.querySelector('#bdCnt');const up=()=>cn.textContent=tx.value.length+'/200';up();tx.oninput=up;
    b.querySelectorAll('[data-tp]').forEach(x=>x.onclick=()=>{tx.value=BD_TPL[+x.dataset.tp];up()});
    b.querySelectorAll('[data-em]').forEach(x=>x.onclick=()=>{tx.value=(tx.value+x.dataset.em).slice(0,200);up()});
    b.querySelector('#bdOk').onclick=async()=>{const t=tx.value.trim().slice(0,200);const m=b.querySelector('#bdM');if(!t){m.innerHTML='<div class="alert r">Nhập lời chúc.</div>';return}
      try{await R.db.doc('wishes/'+id).set({to:name,toKey:bdKey(name),from:R.uid,fromName:staffName(R.uid),text:t,at:Date.now(),y:today().slice(0,4),d:today(),liked:ex?!!ex.liked:false});closeSheet();toast('Đã gửi lời chúc 🎉');render()}catch(e){m.innerHTML='<div class="alert r">Không gửi được: '+esc(e.message||e.code||'')+'</div>'}}})}
function bdDash(){const L=bdList().filter(x=>bdAcc(x.name));if(!L.length)return'';const t0=new Date(today()+'T00:00:00');
  const up=L.map(x=>{const [d,m]=bdNorm(x.dm).split('/').map(Number);let dt=new Date(t0.getFullYear(),m-1,d);if(dt<t0)dt=new Date(t0.getFullYear()+1,m-1,d);return{x,n:Math.round((dt-t0)/864e5),dt}}).filter(y=>y.n<=7).sort((a,b)=>a.n-b.n);
  const role=n=>{const k=bdKey(n);for(const s of R.staff.values())if(s&&bdKey(s.name)===k&&s.active!==false)return ' · '+(ROLE_NAME[s.role]||PRE_ROLE[s.role]||s.role);return ''};
  return `<div class="card" style="grid-column:1/-1;padding:12px 14px"><div style="font-weight:700">🎂 Sinh nhật 7 ngày tới</div>${up.length?up.map((y,i)=>`<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-top:${i?6:8}px;font-size:14px;${i?'border-top:1px solid var(--line);padding-top:6px':''}"><span><b>${esc(y.x.name)}</b><span class="muted">${esc(role(y.x.name))}</span></span>${y.n?`<span class="tiny muted">${dm(isoOf(y.dt))} · còn ${y.n} ngày</span>`:`<span class="chip b">Hôm nay · ${bdWishes(y.x.name).length} lời chúc</span>`}</div>`).join(''):'<div class="tiny muted" style="margin-top:6px">Không có sinh nhật nào trong 7 ngày tới.</div>'}</div>`}
function bdEditor(box,ro){if(!box)return;const cur=new Map(bdList().map(x=>[bdKey(x.name),x]));const names=[],seen=new Set();
  const add=(n,role)=>{const k=bdKey(n);if(!n||seen.has(k)||/kiểm thử/i.test(n))return;seen.add(k);names.push({n:String(n).trim(),role,k})};
  for(const s of R.staff.values())if(s&&s.active!==false&&s.role!=='view'&&s.role!=='sx')add(s.name,ROLE_NAME[s.role]||PRE_ROLE[s.role]||s.role);
  for(const x of preList())if(x.active!==false&&x.role!=='view'&&x.role!=='sx'&&![...R.staff.values()].some(s=>s&&bdKey(s.name)===bdKey(x.name)))add(x.name,(PRE_ROLE[x.role]||x.role)+' (chưa đăng nhập)');
  names.sort((a,b)=>a.n.split(' ').pop().localeCompare(b.n.split(' ').pop(),'vi')||a.n.localeCompare(b.n,'vi'));
  const miss=names.filter(x=>x.role&&!cur.has(x.k)).length;
  box.innerHTML=`<div class="tiny muted">Chỉ nhân viên có tài khoản app đang hoạt động (không gồm phân hệ sản xuất). Nhập ngày/tháng, vd 26/2. Để trống = không chúc. Đồng nghiệp chỉ thấy ngày/tháng. Lời chúc chỉ hiện trong đúng ngày sinh nhật.${miss?' <b style="color:#b35400">Còn '+miss+' người chưa có ngày sinh.</b>':''}</div>
   <div class="tw"><table><thead><tr><th>Họ tên</th><th>App</th><th>Ngày sinh</th></tr></thead><tbody>${names.map((x,i)=>`<tr><td>${esc(x.n)}</td><td class="tiny">${esc(x.role||'Chưa có tài khoản')}</td><td><input data-bd="${i}" value="${esc(cur.get(x.k)?bdNorm(cur.get(x.k).dm):'')}" placeholder="dd/mm" inputmode="numeric" style="width:86px;min-height:38px" ${ro?'readonly':''}></td></tr>`).join('')}</tbody></table></div>
   ${ro?'':`<label class="f">Lời chúc của Ban Giám đốc (hiện trên thiệp)<textarea id="bdMsgT" style="min-height:70px">${esc(bdMsg())}</textarea></label><div id="bdEm"></div><button class="btn block" id="bdSave">Lưu ngày sinh</button>`}`;
  if(ro)return;box.querySelector('#bdSave').onclick=async()=>{const bad=[],L=[];
    box.querySelectorAll('[data-bd]').forEach(inp=>{const v=inp.value.trim();if(!v)return;const r=bdNorm(v),x=names[+inp.dataset.bd];if(!r)bad.push(x.n);else L.push({name:x.n,dm:r})});
    const em=box.querySelector('#bdEm');if(bad.length){em.innerHTML='<div class="alert r">Ngày sinh không đúng dạng ngày/tháng: '+esc(bad.join(', '))+'</div>';return}
    const msg=box.querySelector('#bdMsgT').value.trim()||BD_MSG0;
    try{await R.db.doc('config/bday').set({list:L,msg,updatedAt:Date.now(),by:R.uid});R.bday={list:L,msg};toast('Đã lưu ngày sinh ('+L.length+' người)');bdEditor(box,ro);render()}catch(e){em.innerHTML='<div class="alert r">Không lưu được: '+esc(e.message||e.code||'')+'</div>'}}}
function finishRender(){try{bdInject()}catch(e){}try{lowAlertMaybe()}catch(e){}try{syncBarUpd()}catch(e){}$('#dlShip').innerHTML=[...R.staff.entries()].filter(([i,s])=>s.role==='ship').map(([i])=>`<option value="${esc(staffName(i))}"></option>`).join('')}

/* ================= KẾT NỐI ================= */
let rT;/* v69: đang gõ ở bất kỳ ô nào trên màn hình → hoãn vẽ lại khi có dữ liệu mới (tối đa 15 giây), vẽ lại khi rời ô */
const soon=()=>{clearTimeout(rT);rT=setTimeout(()=>{if(!$('#sheet').hidden){R._pending=true;return}const a=document.activeElement;if(a&&a.closest&&a.closest('#view')&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.tagName==='SELECT')&&(R.tab==='new'||R.tab==='vnew'||!R._pendAt||Date.now()-R._pendAt<15000)){if(!R._pending)R._pendAt=Date.now();R._pending=true;return}R._pending=false;R._pendAt=0;render()},120)};
document.addEventListener('focusout',()=>setTimeout(()=>{if($('#sheet').hidden&&R._pending){R._pending=false;R._pendAt=0;render()}},50));
let nameBusy=false;async function resolveNames(){if(!R.user||nameBusy)return;const ids=new Set([...R.staff.keys(),...R.requests.keys(),R.uid]);R.orders.forEach(o=>{o.saleId&&ids.add(o.saleId);o.shipId&&ids.add(o.shipId)});R.vouchers.forEach(v=>v.createdBy&&ids.add(v.createdBy));
  const need=[...ids].filter(i=>i&&!(i in R.names)).slice(0,64);if(!need.length)return;nameBusy=true;try{const ps=await R.user.profiles(need);need.forEach(i=>R.names[i]=(ps[i]&&ps[i].name)||'');soon()}catch(e){}finally{nameBusy=false}}
async function init(){render();let c=window.claude;for(let i=0;i<40&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
  if(!(c&&c.use)){R.checked=true;render();return}
  const [db,user,dl]=await Promise.all([c.use('db'),c.use('user'),c.use('downloads')]);R.db=db;R.user=user;R.dl=dl;R.checked=true;
  if(user){try{R.uid=await user.id()}catch(e){}try{R.isOwner=await user.isOwner()}catch(e){}}
  if(!db||!R.uid){R.db=db;if(!R.uid)R.db=null;render();return}
  try{const t=localStorage.getItem('viba.tab');if(t){const [m,k]=t.split(':');R.mode=m;R.tab=k}}catch(e){}
  const hm=window.APP_MODE||(location.hash||'').replace('#','');if(['sale','ship','kho','admin','view'].includes(hm)){R.mode=hm;R.tab=null}
  const sub=(coll,fn)=>db.collection(coll).onSnapshot(s=>{fn(s);soon();resolveNames()},e=>toast('Mất kết nối '+coll+' ('+e.code+')'));
  sub('staff',s=>{R.staff=new Map(s.docs.map(d=>[d.id,d.data()]))});
  sub('config',s=>{const g=s.docs.find(x=>x.id==='custGeo');R.custGeo=g?g.data():null});
  sub('config',s=>{const d=s.docs.find(x=>x.id==='custGroups');R.cgroups=d?d.data():null;const sp=s.docs.find(x=>x.id==='staffPre');R.staffPre=sp?sp.data():null;const v=s.docs.find(x=>x.id==='vatRates');R.vat=v?v.data():null;const cs=s.docs.find(x=>x.id==='custSale');const cd=cs?cs.data():null;if((cd&&cd.h)!==R._csH){R._csH=cd&&cd.h;const m=new Map(),gp=new Map();Object.entries((cd&&cd.by)||{}).forEach(([u,L])=>{const us=String(u).split(',').filter(Boolean);us.forEach(x=>gp.set(x,us));(L||[]).forEach(k=>m.set(String(k).trim(),us))});R.custSale=m;R.csGroup=gp;R.csPts=new Map(Object.entries((cd&&cd.pts)||{}));R.csPts.forEach(P=>(P||[]).forEach(x=>{const us=String(x[1]||'').split(',').filter(Boolean);if(us.length>1)us.forEach(u=>gp.set(u,us))}))}});
  sub('config',s=>{const rt=s.docs.find(x=>x.id==='routes');const nr=rt?rt.data():null;if(JSON.stringify(nr)!==JSON.stringify(R.routes)){R.routes=nr;R.ui.rtSel=null}const d=s.docs.find(x=>x.id==='prodAlias');const it=(d&&d.data()||{}).items||{};R.palias=Object.fromEntries(Object.entries(it).map(([k,v])=>[k,(Array.isArray(v)?v:String(v||'').split(/[;|\n]/)).map(x=>String(x).trim()).filter(Boolean)]))});
  sub('config',s=>{const d=s.docs.find(x=>x.id==='bday');R.bday=d?d.data():null;const sh=s.docs.find(x=>x.id==='shift');R.shiftCfg=sh?sh.data():null});
  sub('wishes',s=>{R.wishes=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}))});
  sub('requests',s=>{R.requests=new Map(s.docs.map(d=>[d.id,d.data()]))});
  sub('attend',s=>{R.attend=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}))});
  sub('products',s=>{R.allProducts=s.docs.map(d=>d.data()).filter(p=>p&&p.code);R.products=new Map(s.docs.map(d=>[d.id,d.data()]).filter(x=>x[1]&&x[1].code&&/^(HH|TP)/i.test(String(x[1].code).trim())&&!PROD_HIDE.test(' '+noAcc(x[1].name).replace(/[^a-z0-9]+/g,' ')+' ')))});/* chỉ dùng mã hàng hoá HH và thành phẩm TP */
  sub('customers',s=>{R.custInd=new Map(s.docs.map(d=>[d.id,d.data()]).filter(x=>x[1]&&x[1].code));rebuildCustomers()});
  sub('custpack',s=>{R.custPacks=new Map(s.docs.map(d=>[d.id,(d.data()||{}).items||[]]));rebuildCustomers()});
  sub('pgmemo',s=>{R.pgmemo=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]))});
  sub('custLoc',s=>{R.custLoc=s.docs.map(d=>Object.assign({},d.data(),{_id:d.id})).filter(x=>x&&x.cust&&isFinite(x.lat)&&isFinite(x.lng))});
  sub('prices',s=>{R.prices=new Map(s.docs.map(d=>{const x=d.data();return [x.cust,x]}))});
  sub('vouchers',s=>{R.vouchers=s.docs.map(d=>Object.assign({},d.data(),{id:d.id})).filter(v=>v.date&&v.type)});
  db.collection('orders').where('date','>=',windowStart()).onSnapshot(s=>{R.orders=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));soon();resolveNames()},e=>toast('Mất kết nối đơn hàng ('+e.code+')'));
  db.doc('config/main').onSnapshot(s=>{R.settings=s.exists?s.data():{};soon()},()=>{});
  setTimeout(async()=>{if(!myRole()&&!R.isOwner){try{const r=await db.doc('requests/'+R.uid).get();if(!r.exists)await db.doc('requests/'+R.uid).set({at:Date.now()})}catch(e){}}},2500);
  render()}
const _sheetObs=new MutationObserver(()=>{if($('#sheet').hidden)soon()});_sheetObs.observe($('#sheet'),{attributes:true,attributeFilter:['hidden']});
/* v49: TỰ BÁO CÓ BẢN MỚI – so APP_BUILD với version.json trên máy chủ (lúc mở lại app và mỗi 5 phút); khác thì hiện thanh bấm để tải lại */
const APP_BUILD='149';
async function chkUpdate(){try{const r=await fetch('version.json?'+Date.now(),{cache:'no-store'});if(!r.ok)return;const j=await r.json();
  if(j&&j.v&&String(j.v)!==APP_BUILD&&!document.getElementById('updBar')){const b=document.createElement('div');b.id='updBar';b.textContent='🔄 Có bản app mới – bấm để cập nhật';
    b.style.cssText='position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:9999;background:#1b6aa5;color:#fff;font-weight:700;text-align:center;padding:12px;border-radius:12px;box-shadow:0 4px 14px rgba(0,0,0,.2);cursor:pointer';
    b.onclick=()=>location.reload();document.body.appendChild(b)}}catch(e){}}
/* v87: mở lại app sau hơn 30 phút để nền → tải lại trang cho mới (không làm khi đang mở bảng/đang gõ) */let hidAt=0;document.addEventListener('visibilitychange',()=>{if(document.hidden){hidAt=Date.now();return}const a=document.activeElement;if(hidAt&&Date.now()-hidAt>1800000&&$('#sheet').hidden&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))){location.reload();return}chkUpdate()});setInterval(chkUpdate,300000);setTimeout(chkUpdate,8000);
init();
})();
