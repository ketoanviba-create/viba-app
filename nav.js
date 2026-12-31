/* nav.js v14 (30/12/2026): bỏ ô 🌾 Nhập mua nguyên liệu (mua NVL nhập ở app Sản xuất ①, tự lập phiếu nhập mua ERP) */
/* nav.js v13 (28/12/2026): ô 📊 Kho HN · Nhập – xuất – tồn (nxt.html) trong Kho hàng + Báo cáo cho Quản lý, kế toán, KTT, thủ kho */
/* nav.js v12 (26/12/2026): ô 🛵 Sale đi tuyến (tuyen.html) cho Quản lý, Kế toán trưởng */
/* nav.js v11 (26/12/2026): ô 🚚 Lệnh điều xe (dieuxe.html) cho Quản lý, kế toán, sản xuất; vai trò Lái xe (laixe) */
/* nav.js v7 (16/12/2026): giao diện máy tính kiểu ERP (≥1024 px) – menu trái mọi trang, Trang chủ chỉ số + việc chờ */
/* nav.js v9 (19/12/2026): ô 📁 Hồ sơ · Giấy tờ (hoso.html) cho Quản lý, kế toán, sale */
/* nav.js v8 (18/12/2026): ô 🧧 Đặt trước Tết (tet.html) cho Quản lý, kế toán, sale, sản xuất */
/* nav.js v6 (16/12/2026): ô Mua hàng mở thật – Nhập mua vật tư (erp.html#PNVT), Nhập mua nguyên liệu (#PMUA), Phiếu đã nhập (#list); Lệnh chi cho sx/kho */
/* nav.js – Khung ERP dùng chung (đợt 1, duyệt 14/12/2026 15:35; đợt 2 duyệt 16:11–16:17: tìm kiếm, Việc chờ tôi, số đếm trên ô, dọn nút cũ)
   - Trang chủ ERP 6 nhóm theo chu trình (index.html gọi vibaHome)
   - Thanh trên "‹ Trang chủ · <phân hệ> ▾" ở mọi trang, bảng trượt chuyển phân hệ
   - Mỗi vai trò chỉ thấy ô của mình; ô mờ = phân hệ sắp có */
(function(){
"use strict";
var G=[['1 · Bán hàng','Đơn hàng → giao → thu tiền'],['2 · Mua hàng · Kho','Mua → nhập kho → trả tiền'],['3 · Sản xuất','Kế hoạch → sản xuất → giá thành'],['4 · Tài chính','Đề nghị → chi → ghi sổ MISA'],['5 · Nhân sự','Chấm công → nghỉ phép → lương'],['6 · Báo cáo · Hệ thống','Dùng chung']];
var C=['i1','i5','i2','i3','i6','i7'];
var RN={admin:'Quản lý',sale:'Bán hàng',ship:'Giao hàng',kho:'Thủ kho',sx:'Sản xuất',view:'Chỉ xem',ketoan:'Kế toán',ketoantt:'Kế toán trưởng',laixe:'Lái xe'};
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* ô: [nhóm, icon, tên, đường dẫn (null = sắp có), id] */
function tiles(role){
  var xw=ls('viba.xw')==='ch'?'ch':'nm',off=null,T=[];
  function t(g,ic,n,u,id){T.push({g:g,ic:ic,n:n,u:u,id:id||n})}
  var CC=['chamcong.html','chamcong.html#lv'];
  if(role==='admin'){
    t(0,'🛒','Bán hàng','quanly.html#t=dash','ban');t(0,'🚚','Giao hàng','quanly.html#t=vdon','giao');t(0,'🧾','Phải thu','quanly.html#t=sales','thu');t(0,'🧧','Đặt trước Tết','tet.html','tet');
    t(1,'📦','Nhập mua vật tư','erp.html#PNVT','pnvt');t(1,'🏬','Kho hàng','khohang.html','kho');t(1,'📋','Phiếu đã nhập','erp.html#list','phieu');t(3,'📒','Phải trả NCC','erp.html#ncc','pt');
    t(2,'🏭','Nhà máy','sanxuat.html?x=nm','nm');t(2,'🍌','Xưởng chuối','sanxuat.html?x=ch','ch');t(2,'🌱','Trang trại',off);t(2,'🧪','Giá thành','sanxuat.html?x=nm','gt');t(2,'🚚','Lệnh điều xe','dieuxe.html','dx');
    t(3,'💵','Thu · Chi tiền','erp.html#pay','chi');t(3,'🏦','Ngân quỹ','erp.html#bank','nq');t(3,'📈','Dòng tiền',off);
    t(0,'🛵','Phương tiện','quanly.html#t=xe','xe');t(0,'🛵','Sale đi tuyến','tuyen.html','tuyen');t(4,'⏱️','Chấm công','chamcong.html?admin=1','cc');t(4,'🗓️','Nghỉ · muộn','chamcong.html?admin=1#lv','lv');t(4,'💰','Bảng lương',off);t(4,'👥','Nhân viên','quanly.html#t=settings','nv');
    t(5,'📊','Báo cáo','baocao.html','bc');t(5,'📁','Hồ sơ · Giấy tờ','hoso.html','hs');t(5,'✅','Công việc','quanly.html#t=dash&m=dh','viec');t(5,'🗂️','Danh mục','danhmuc.html','dm');t(5,'⚙️','Cài đặt','quanly.html#t=settings','pq');
  }else if(role==='ketoan'||role==='ketoantt'){
    t(0,'🚚','Giao hàng','quanly.html#t=vdon','giao');t(0,'🛵','Phương tiện','quanly.html#t=xe','xe');if(role==='ketoantt'){t(0,'🧾','Phải thu','quanly.html#t=sales','thu');t(0,'🛵','Sale đi tuyến','tuyen.html','tuyen');}t(0,'🧧','Đặt trước Tết','tet.html','tet');t(2,'🚚','Lệnh điều xe','dieuxe.html','dx');
    if(role==='ketoantt'){t(1,'📦','Nhập mua vật tư','erp.html#PNVT','pnvt');}t(1,'🏬','Kho hàng','khohang.html','kho');t(1,'📋','Phiếu đã nhập','erp.html#list','phieu');t(3,'📒','Phải trả NCC','erp.html#ncc','pt');
    t(3,'💵','Thu · Chi tiền','erp.html#pay','chi');t(3,'🏦','Ngân quỹ','erp.html#bank','nq');t(3,'📈','Dòng tiền',off);
    t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);
    t(5,'📊','Báo cáo','baocao.html','bc');t(5,'📁','Hồ sơ · Giấy tờ','hoso.html','hs');t(5,'✅','Công việc','viec.html','viec');t(5,'🗂️','Danh mục','danhmuc.html','dm');
  }else if(role==='sale'){
    t(0,'🛒','Bán hàng','sale.html','ban');t(0,'🧧','Đặt trước Tết','tet.html','tet');t(0,'🧾','Phải thu',off);t(3,'💵','Thu · Chi tiền',off);
    t(4,'⏱️','Chấm công','sale.html#t=att','cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'📁','Hồ sơ · Giấy tờ','hoso.html','hs');t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='ship'){
    t(0,'🚚','Giao hàng','ship.html','giao');t(0,'📝','Phát sinh','ship.html#t=new','ps');t(0,'🛵','Phương tiện','ship.html#t=xe','xe');t(3,'💵','Thu · Chi tiền',off);
    t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='kho'){
    t(0,'🚚','Vận đơn','kho.html#t=vdon','giao');t(1,'📦','Nhập mua vật tư','erp.html#PNVT','pnvt');t(1,'🏬','Kho hàng','khohang.html','kho');t(1,'📋','Phiếu đã nhập','erp.html#list','phieu');t(3,'💵','Thu · Chi tiền','erp.html#pay','chi');
    t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='sx'){
    t(1,'📦','Nhập mua vật tư','erp.html#PNVT','pnvt');t(1,'🏬','Kho hàng','khohang.html','kho');t(1,'📋','Phiếu đã nhập','erp.html#list','phieu');
    t(2,'🧧','Đặt trước Tết','tet.html','tet');if(xw==='ch')t(2,'🍌','Xưởng chuối','sanxuat.html','ch');else t(2,'🏭','Nhà máy','sanxuat.html','nm');t(2,'🚚','Lệnh điều xe','dieuxe.html','dx');
    t(3,'💵','Thu · Chi tiền','erp.html#pay','chi');t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='laixe'){
    t(2,'🚚','Lệnh của tôi','dieuxe.html','dx');
  }else if(role==='view'){
    t(0,'🛒','Đơn hàng','xem.html','ban');t(0,'🚚','Vận đơn','xem.html#t=vdon','giao');t(1,'🏬','Kho hàng','khohang.html','kho');
  }
  return T}
function tileH(x){var on=!!x.u;return (on?'<a class="vn-t" data-tid="'+esc(x.id)+'" href="'+esc(x.u)+'">':'<div class="vn-t off" title="Sắp có">')+'<span class="ic '+C[x.g]+'">'+x.ic+'</span><span class="nm">'+esc(x.n)+'</span>'+(on?'</a>':'</div>')}
function gridH(T,sub){var h='';for(var g=0;g<6;g++){var L=T.filter(function(x){return x.g===g});if(!L.length)continue;h+='<div class="vn-g">'+G[g][0]+'<span>'+(sub&&sub[g]||G[g][1])+'</span></div><div class="vn-grid">'+L.map(tileH).join('')+'</div>'}return h}
var CSS='.vn-g{display:flex;align-items:baseline;gap:8px;font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:20px 4px 10px}.vn-g span{margin-left:auto;font-size:12px;font-weight:500;text-transform:none;letter-spacing:0;color:var(--faint);text-align:right}'+
'.vn-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.vn-t{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;font-size:12.5px;font-weight:600;color:var(--fg);text-decoration:none;min-width:0}.vn-t .ic{width:58px;height:58px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:28px;border:1px solid var(--line)}.vn-t.off{opacity:.45}.vn-t .nm{line-height:1.25}'+
'.i1{background:var(--accent-soft)}.i2{background:var(--good-soft)}.i3{background:var(--orange-soft)}.i5{background:var(--blue-soft)}.i6{background:var(--bad-soft)}.i7{background:var(--sunk)}'+
'.vn-bar{display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) 0 6px}.vn-bar a.bk{display:flex;align-items:center;color:var(--accent);font-weight:600;font-size:15px;min-height:40px;text-decoration:none}'+
'.vn-bar button{margin-left:auto;display:flex;align-items:center;gap:6px;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:999px;padding:7px 12px;font:inherit;font-weight:700;font-size:14px;min-height:40px;cursor:pointer}'+
'.vn-dim{position:fixed;inset:0;background:rgba(5,12,20,.45);z-index:90}.vn-sh{position:fixed;left:0;right:0;bottom:0;background:var(--card);color:var(--fg);border-radius:20px 20px 0 0;z-index:91;padding:8px 16px calc(24px + env(safe-area-inset-bottom,0px));max-height:85vh;overflow-y:auto;max-width:760px;margin:0 auto}.vn-sh .hd{width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 10px}.vn-sh h3{font-size:17px;margin:4px 0 0}'+
'.vn-t{position:relative}.vn-bd{position:absolute;top:-6px;left:50%;margin-left:14px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;font-size:12px;font-weight:800;line-height:22px;color:#fff;text-align:center;background:var(--bad)}.vn-bd.o{background:var(--orange)}'+
'.vn-srch{display:flex;align-items:center;gap:8px;width:100%;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:0 12px;min-height:46px;margin:0 0 4px}.vn-srch input{flex:1;border:0;outline:0;background:transparent;font:inherit;font-size:16px;color:var(--fg);min-width:0;padding:0}.vn-srch b{color:var(--faint);font-size:18px;cursor:pointer;padding:4px}'+
'.vn-pn{position:fixed;inset:0;background:var(--bg);z-index:80;overflow-y:auto}.vn-pn .in{max-width:760px;margin:0 auto;padding:calc(8px + env(safe-area-inset-top,0px)) 16px 40px}'+
'.vn-sg{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.vn-sg button{border:1px solid var(--line);background:var(--card);color:var(--muted);border-radius:999px;padding:7px 12px;font:inherit;font-size:14px;font-weight:600;min-height:36px;cursor:pointer}.vn-sg button.on{background:var(--accent);color:var(--accent-fg);border-color:var(--accent)}'+
'.vn-r{display:flex;align-items:center;gap:10px;padding:11px 14px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--fg);min-height:52px}.group>.vn-r:last-child{border-bottom:0}.vn-r .g{flex:1;min-width:0}.vn-r .t{font-weight:600;font-size:15px;overflow-wrap:anywhere}.vn-r .s{font-size:13px;color:var(--muted)}.vn-r .n{font-weight:800;white-space:nowrap}.vn-r mark{background:var(--warn-soft);color:inherit;border-radius:3px}'+
'.vn-it{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:12px 14px;margin-bottom:10px}.vn-it .tp{display:flex;align-items:center;gap:6px;margin-bottom:4px}.vn-it .am{margin-left:auto;font-weight:800;font-size:17px}.vn-it .ti{font-weight:600}.vn-it .su{font-size:13px;color:var(--muted)}.vn-bt{display:flex;gap:8px;margin-top:10px}.vn-bt>*{flex:1;min-height:42px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center;text-decoration:none;cursor:pointer}.vn-bt .p{background:var(--good);border-color:var(--good);color:#fff}.vn-bt .r{color:var(--bad)}.vn-bt>*:disabled{opacity:.5}'+
'.vn-home .hello{font-size:13px;color:var(--muted);margin:10px 2px 0}.vn-home .cc{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--fg)}.vn-home .cc .t{font-weight:700}.vn-home .cc .s{font-size:13px;color:var(--muted)}.vn-note{font-size:12.5px;color:var(--muted);text-align:center;margin:16px 0 0}';
function css(){if(document.getElementById('vnCss'))return;var s=document.createElement('style');s.id='vnCss';s.textContent=CSS;document.head.appendChild(s)}
/* phân hệ của trang đang mở */
function cur(){var p=location.pathname.split('/').pop()||'index.html',h=location.hash;
  if(/khohang/.test(p)||/t=stock/.test(h)||/kho\.html/.test(p)||(/erp/.test(p)&&/vt/.test(h)))return['🏬','Kho hàng'];if(/baocao/.test(p))return['📊','Báo cáo'];
  if(/quanly/.test(p)){if(/m=dh/.test(h))return['✅','Công việc'];if(/t=vdon/.test(h))return['🚚','Giao hàng'];if(/t=(catalog|settings)/.test(h))return['⚙️','Cài đặt']}
  if(/sale/.test(p))return['🛒','Bán hàng'];if(/ship/.test(p))return['🚚','Giao hàng'];if(/kho\.html/.test(p))return['📦','Kho Hà Nội'];if(/xem/.test(p))return['👁','Chỉ xem'];
  if(/quanly/.test(p))return['🛒','Bán hàng'];if(/sanxuat/.test(p))return ls('viba.xw')==='ch'?['🍌','Xưởng chuối']:['🏭','Nhà máy'];
  if(/chamcong/.test(p))return/lv/.test(h)?['🗓️','Nghỉ · muộn']:['⏱️','Chấm công'];
  if(/erp/.test(p))return/vt/.test(h)?['🧰','Vật tư']:/pay/.test(h)?['💵','Thu · Chi tiền']:/bank/.test(h)?['🏦','Ngân quỹ']:/ncc/.test(h)?['📒','Phải trả NCC']:['📑','Chứng từ ERP'];
  if(/dieuxe/.test(p))return['🚚','Lệnh điều xe'];if(/tuyen/.test(p))return['🛵','Sale đi tuyến'];if(/hoso/.test(p))return['📁','Hồ sơ · Giấy tờ'];if(/viec/.test(p))return['✅','Công việc'];if(/danhmuc/.test(p))return['🗂️','Danh mục'];return['🏠','Trang chủ']}
function role(){var r=ls('viba.role');return RN[r]?r:({sale:'sale',ship:'ship',kho:'kho',view:'view',sx:'sx'})[window.APP_MODE]||r||''}
function sheet(){var T=tiles(role());if(!T.length){location.href='index.html';return}
  var d=document.createElement('div');d.innerHTML='<div class="vn-dim"></div><div class="vn-sh" role="dialog" aria-label="Chuyển phân hệ"><div class="hd"></div><h3>Chuyển phân hệ</h3>'+gridH(T)+'<div class="vn-note"><a href="index.html" style="color:var(--accent);font-weight:700;text-decoration:none">🏠 Về Trang chủ</a></div></div>';
  document.body.appendChild(d);d.querySelector('.vn-dim').onclick=function(){d.remove()}}
function bar(){var w=document.querySelector('.wrap');if(!w||document.getElementById('vnBar'))return;css();var c=cur();
  var b=document.createElement('div');b.id='vnBar';b.className='vn-bar';b.innerHTML='<a class="bk" href="index.html">‹ Trang chủ</a><button type="button" id="vnSw">'+c[0]+' '+esc(c[1])+' ▾</button>';
  w.insertBefore(b,w.firstChild);document.getElementById('vnSw').onclick=sheet;window.addEventListener('hashchange',function(){var s=document.getElementById('vnSw');if(s){var c=cur();s.textContent=c[0]+' '+c[1]+' ▾'}});
  /* bỏ logo + nút "Về app" cũ, thanh trên đã thay */
  var st=document.createElement('style');st.textContent='.brandbar>img,.brandbar>.tag,.brandbar>a[title="Về app chính"],#back{display:none!important}.brandbar{padding-top:0!important}'+
  /* đợt 2: bỏ nút cũ ở đầu trang (đã có ô ở Trang chủ / bảng phân hệ); Đổi MK, Đăng xuất về Trang chủ */
  '#who a[href="viec.html"],#who a[href="erp.html"],#who button[onclick^="vibaChangePw"],#who button[onclick^="vibaLogout"],#modeSw a[href="quanly.html"],#modeSw a[href^="chamcong.html"],#modeSw a[href="viec.html"],#modeSw a[href="erp.html"],#s2Top,#ccBar{display:none!important}';document.head.appendChild(st)}
/* Sản xuất: nhớ Nhà máy / Xưởng chuối để Trang chủ hiện đúng ô */
function sxw(){setInterval(function(){try{if(window.__sx&&window.__sx.xw){var v=window.__sx.xw();if(v&&v!==ls('viba.xw')){ls('viba.xw',v);var s=document.getElementById('vnSw');if(s){var c=cur();s.textContent=c[0]+' '+c[1]+' ▾'}}}}catch(e){}},800)}
/* Trang chủ */
function ccCard(){var dev=ls('viba.ccdev'),pt=ls('viba.ccpt');var box=document.getElementById('vnCC');if(!box)return;
  if(!dev||!pt)return;var SB=null;try{SB=JSON.parse(ls('viba.sbpub')||'null')}catch(e){}if(!SB||!SB.url)return;
  fetch(SB.url+'/rest/v1/rpc/cc_api',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB.key,Authorization:'Bearer '+SB.key},body:JSON.stringify({fn:'info',a:{fn:'info',dev:dev}})}).then(function(r){return r.ok?r.json():null}).then(function(W){
    if(!W||!W.w)return;var r=W.rec||{},hm=function(t){var d=new Date(t);return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)};
    var t=r['in']?(r.out?'Đã chấm RA '+hm(r.out.t):'Đã chấm VÀO '+hm(r['in'].t)):'Chưa chấm VÀO hôm nay';
    box.innerHTML='<div style="font-size:28px">⏱️</div><div style="flex:1;min-width:0"><div class="t">'+t+'</div><div class="s">'+esc(W.wname||W.w.name||'Bấm để mở chấm công')+'</div></div><span class="chip '+(r['in']?'g':'o')+'">'+(r['in']?'Đã chấm':'Chấm ngay')+'</span>'}).catch(function(){})}
window.vibaHome=function(el,r,name){css();var T=tiles(r),d=new Date(),WD=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];ls('viba.role',r);
  var h='<div class="vn-home"><div class="brandbar"><img src="logo2.png" alt="VIBA FOOD"><span class="tag">VIBA ERP</span></div>'+
   '<div class="hello">'+WD[d.getDay()]+', '+('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' · '+esc(RN[r]||'')+'</div><h1 class="big" style="font-size:26px;margin:0 0 6px">Chào '+esc(name||'bạn')+'</h1>'+
   '<div class="who" style="margin:0 2px 12px">'+(window.vibaChangePw?'<button class="btn sm" onclick="vibaChangePw()">Đổi MK</button>':'')+(window.vibaLogout?'<button class="btn sm" onclick="vibaLogout()">Đăng xuất</button>':'')+'</div>'+
   '<div class="vn-srch" id="vnQ0" role="button"><span>🔍</span><input readonly placeholder="Tìm đơn, khách, SĐT, phiếu…" aria-label="Tìm kiếm"></div><div id="vnInbox"></div>';
  if(r!=='admin'&&r!=='view'){var cu=T.filter(function(x){return x.id==='cc'})[0];h+='<a class="card cc" id="vnCC" href="'+esc(cu?cu.u:'chamcong.html')+'"><div style="font-size:28px">⏱️</div><div style="flex:1"><div class="t">Chấm công hôm nay</div><div class="s">Bấm để chấm VÀO / RA</div></div><span class="chev">›</span></a>'}
  h+=gridH(T,r==='ship'?{0:'Nhận đơn → giao → nộp tiền'}:null)+'<div class="vn-note">Ô mờ = phân hệ sắp có.</div></div>';
  el.innerHTML=h;ccCard();var q0=document.getElementById('vnQ0');if(q0)q0.onclick=function(){srchOpen()};if(wide()){side();pcHome(el,r,name)}homeLoad(r)};
/* ===== Đợt 2: dữ liệu Trang chủ – số đếm, Việc chờ tôi, tìm kiếm ===== */
var H={orders:[],erp:[],kho:[],lv:[],miss:0,inbox:[]};
function gas(op,a){var tok=ls('viba.token');return fetch(window.VIBA_API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:1,tok:tok,op:op,a:a||{}})}).then(function(r){return r.json()})}
function sbPub(){var S=null;try{S=JSON.parse(ls('viba.sbpub')||'null')}catch(e){}if(S&&S.url&&S.key)return Promise.resolve(S);
  return gas('sbPub').then(function(j){if(!j.ok||!j.r||!j.r.url)throw new Error('Chưa kết nối được máy chủ');S={url:j.r.url,key:j.r.key};ls('viba.sbpub',JSON.stringify(S));return S})}
function sbJwt(){var tok=ls('viba.token'),c=null;try{c=JSON.parse(ls('viba.sbjwt')||'null')}catch(e){}if(!tok)return Promise.resolve(null);
  if(c&&c.tok&&c.exp>Date.now()+120000&&c.k===String(tok).slice(-12))return Promise.resolve(c.tok);
  return gas('sbTok').then(function(j){if(!j.ok||!j.r||!j.r.tok)return null;ls('viba.sbjwt',JSON.stringify({tok:j.r.tok,exp:j.r.exp,k:String(tok).slice(-12)}));return j.r.tok}).catch(function(){return null})}
function rpc(name,a){return Promise.all([sbPub(),sbJwt()]).then(function(v){var S=v[0],jwt=v[1];if(!jwt)throw new Error('Chưa có vé đăng nhập');
  return fetch(S.url+'/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json',apikey:S.key,Authorization:'Bearer '+jwt},body:JSON.stringify({fn:a.fn,a:a})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(String((j&&(j.message||j.hint))||'Lỗi máy chủ').replace(/^invalid_argument:\s*/,''));return j})})})}
function fm(n){return Math.round(+n||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function fmk(n){n=+n||0;return n>=1e6?(Math.round(n/1e5)/10+'').replace('.',',')+' tr':fm(n)}
function dmy(s){s=String(s||'');return s.length>=10?s.slice(8,10)+'/'+s.slice(5,7):s}
function noAcc(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')}
function toast(t){var e=document.getElementById('vnToast');if(!e){e=document.createElement('div');e.id='vnToast';e.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#16202b;color:#fff;padding:10px 16px;border-radius:12px;z-index:99;font-size:14px;max-width:90%';document.body.appendChild(e)}e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){e.hidden=true},3500)}
function badge(id,n,cls){var a=document.querySelector('.vn-home [data-tid="'+id+'"]');if(!a)return;var b=a.querySelector('.vn-bd');if(!n){if(b)b.remove();return}if(!b){b=document.createElement('span');a.appendChild(b)}b.className='vn-bd'+(cls?' '+cls:'');b.textContent=n>99?'99+':n}
async function homeLoad(r){var c=window.claude;for(var i=0;i<150&&!(c&&c.use);i++){await new Promise(function(z){setTimeout(z,100)});c=window.claude}if(!c||!c.use)return;
  var db=await c.use('db'),me=window.vibaErp&&vibaErp.me();H.db=db;H.me=me||{};H.r=r;var uid=H.me.uid;
  try{H.orders=(await db.collection('orders').get()).docs.map(function(d){return Object.assign({},d.data(),{id:d.id})})}catch(e){H.orders=[]}
  var O=H.orders,act=function(o){return o.status==='new'||o.status==='shipping'};
  if(r==='ship')badge('giao',O.filter(function(o){return o.status==='shipping'&&o.shipId===uid}).length,'o');
  else if(r!=='sale')badge('giao',O.filter(act).length,'o');
  /* v4: người duyệt đơn không giao được theo quy tắc v138 (app bán hàng ghi viba.hb: id đơn → sale phụ trách, '' = Quản lý) */
  var hb={};try{hb=JSON.parse(ls('viba.hb')||'{}')||{}}catch(e){}var FX=hb.fx||{};
  H.fail=O.filter(function(o){if(!(o.fail&&o.status==='shipping'))return false;var s=FX[o.id];if(s!==undefined)return r==='admin'?s==='':(r==='sale'&&s===uid);return r==='admin'||(r==='sale'&&(o.saleId===uid||o.ownerSale===uid))});
  if(['admin','kho','ketoan','ketoantt','view'].indexOf(r)>=0&&hb.low!=null&&Date.now()-hb.t<864e5)badge('kho',hb.low,'o');
  if(H.me.owner){var ED=[];try{ED=(await db.collection('erpdocs').get()).docs.map(function(d){return Object.assign({},d.data(),{id:d.id})})}catch(e){}
    H.erp=ED.filter(function(d){return d.type==='LCHI'&&d.st==='submitted'&&d.createdBy!==uid});badge('chi',H.erp.length);
    H.kho=ED.filter(function(d){return d.type!=='LCHI'&&d.st==='submitted'});badge('vt',H.kho.length,'o');H.ED=ED}
  if(H.me.owner||r==='ketoan'||r==='ketoantt'){var E2=H.ED;if(!E2){try{E2=(await db.collection('erpdocs').get()).docs.map(function(d){return d.data()})}catch(e){E2=[]}}H.acct=E2.filter(function(d){return d.st==='approved'&&!d.acctOk})}
  inboxDraw();
  if(['admin','ketoantt','kho','sx'].indexOf(r)>=0){try{var p=await rpc('cc_leave',{fn:'pend'});H.lv=((p&&p.list)||[]).filter(function(x){return x.st==='pend'&&x.can})}catch(e){H.lv=[]}badge('lv',H.lv.length);inboxDraw()}
  if(r==='admin'||r==='ketoantt'){try{var t=new Date(Date.now()+7*36e5).toISOString().slice(0,10);var d=await rpc('cc_api',{fn:'adm',from:t,to:t});H.miss=((d&&d.miss)||[]).length}catch(e){H.miss=0}badge('cc',H.miss,'o')}try{await pcLoad(r)}catch(e){}}
function inboxItems(){var L=[];
  H.erp.forEach(function(d){L.push({k:'chi',d:d})});if(H.kho.length)L.push({k:'kho',d:H.kho});H.lv.forEach(function(x){L.push({k:'lv',d:x})});(H.fail||[]).forEach(function(o){L.push({k:'fail',d:o})});return L}
function inboxDraw(){var box=document.getElementById('vnInbox');if(!box)return;var L=inboxItems(),X=extraRows();if(!L.length&&!X.h){box.innerHTML='';return}var NN=L.length-(H.kho.length?1:0)+H.kho.length+X.n;
  var g={chi:[],kho:[],lv:[],fail:[]};L.forEach(function(x){g[x.k].push(x.d)});var rows='';
  if(g.chi.length)rows+=rowH('💳','i3','Lệnh chi chờ duyệt',g.chi.length+' lệnh',fmk(g.chi.reduce(function(a,d){return a+(+d.total||0)},0)),'chi');
  if(H.kho.length)rows+=rowH('📦','i5','Phiếu kho chờ ghi sổ',(function(){var T={};H.kho.forEach(function(e){T[e.type]=(T[e.type]||0)+1});return Object.keys(T).map(function(k){return k+' '+T[k]}).join(' · ')})(),H.kho.length,'kho');
  if(g.lv.length)rows+=rowH('🗓️','i5','Xin nghỉ · muộn','chờ duyệt',g.lv.length,'lv');
  if(g.fail.length)rows+=rowH('🚫','i6','Đơn không giao được','chờ xử lý',g.fail.length,'fail');
  box.innerHTML='<div class="vn-g">Việc chờ '+(H.r==='admin'?'anh':'bạn')+' · '+NN+'<span>bấm để xem tất cả ›</span></div><div class="group">'+rows+X.h+'</div>';
  box.querySelectorAll('[data-ib]').forEach(function(a){a.onclick=function(){inboxOpen(a.dataset.ib)}})}
/* v5: 4 dòng "Việc hôm nay" chuyển từ trang Bán hàng lên Trang chủ: phiếu chờ kế toán kiểm, việc của tôi, việc nhân viên chờ kiểm (số do vh2.js ghi viba.vh) */
function linkRow(ic,cls,t,s,n,u){return '<a class="vn-r" href="'+esc(u)+'"><span class="ic '+cls+'" style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:19px">'+ic+'</span><span class="g"><span class="t" style="display:block">'+t+'</span><span class="s">'+esc(s)+'</span></span><span class="n">'+n+'</span><span class="chev">›</span></a>'}
function extraRows(){var h='',n=0,vh={};try{vh=JSON.parse(ls('viba.vh')||'{}')||{}}catch(e){}var fresh=vh.t&&Date.now()-vh.t<864e5&&vh.uid===(H.me&&H.me.uid);
  if(H.acct&&H.acct.length){n+=H.acct.length;h+=linkRow('🔍','i2','Phiếu chờ kế toán kiểm','kiểm xong mới sang MISA',H.acct.length,'erp.html#acct')}
  if(fresh&&vh.chk){n+=vh.chk;h+=linkRow('✅','i2','Việc nhân viên chờ kiểm','bấm Đạt / Trả lại',vh.chk,'viec.html#chk')}
  if(fresh&&vh.tot){var left=vh.tot-vh.ok;n+=left;h+=linkRow('🙋','i6','Việc của tôi',(vh.tt||[]).join(' · ')||'đã xong hết',vh.ok+'/'+vh.tot,H.r==='admin'?'quanly.html#t=dash&m=dh':'viec.html')}
  return {h:h,n:n}}
function rowH(ic,cls,t,s,n,k){return '<a class="vn-r" data-ib="'+k+'" href="javascript:void 0"><span class="ic '+cls+'" style="width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:19px">'+ic+'</span><span class="g"><span class="t" style="display:block">'+t+'</span><span class="s">'+s+'</span></span><span class="n">'+n+'</span><span class="chev">›</span></a>'}
var LVT={om:'Ốm',vr:'Việc riêng',khac:'Khác',mu:'Đi muộn',vs:'Về sớm',rn:'Ra ngoài'};
function lvDays(x){var D=x.dates&&x.dates.length?x.dates:[x.from].concat(x.to&&x.to!==x.from?[x.to]:[]);return D.map(dmy).join(', ')}
function panel(html){var p=document.getElementById('vnPn');if(!p){p=document.createElement('div');p.id='vnPn';p.className='vn-pn';document.body.appendChild(p)}p.innerHTML='<div class="in">'+html+'</div>';p.hidden=false;document.body.style.overflow='hidden';p.scrollTop=0;
  p.querySelectorAll('[data-close]').forEach(function(b){b.onclick=function(){p.hidden=true;document.body.style.overflow='';inboxDraw()}});return p}
function inboxOpen(f){H.f=f||'all';var L=inboxItems(),n=function(k){return L.filter(function(x){return x.k===k}).length};
  var tabs=[['all','Tất cả '+(L.length-(H.kho.length?1:0)+H.kho.length)]];if(n('chi'))tabs.push(['chi','Chi '+n('chi')]);if(H.kho.length)tabs.push(['kho','Kho '+H.kho.length]);if(n('lv'))tabs.push(['lv','Nghỉ '+n('lv')]);if(n('fail'))tabs.push(['fail','Đơn '+n('fail')]);
  var h='<div class="vn-bar"><a class="bk" href="javascript:void 0" data-close>‹ Trang chủ</a></div><h1 class="big" style="font-size:26px;margin:0 0 4px">Việc chờ tôi</h1><div class="vn-sg">'+tabs.map(function(t){return '<button data-f="'+t[0]+'" class="'+(H.f===t[0]?'on':'')+'">'+t[1]+'</button>'}).join('')+'</div>';
  var V=L.filter(function(x){return H.f==='all'||x.k===H.f});if(!V.length)h+='<div class="vn-note">Không còn việc chờ.</div>';
  V.forEach(function(x){var d=x.d;
    if(x.k==='chi'){var p=d.party||{};h+='<div class="vn-it"><div class="tp"><span class="chip o">Lệnh chi · '+esc(d.wh||'')+'</span><span class="am">'+fm(d.total)+'</span></div><div class="ti">'+esc(p.name||p.accName||'')+'</div><div class="su">'+esc(d.no||'')+' · '+esc(d.note||'')+'<br>'+esc(p.bank||'')+' '+esc(p.acc||'')+'</div><div class="vn-bt"><button class="r" data-a="back" data-id="'+esc(d.id)+'">Trả lại</button><a href="erp.html#pay">Xem</a><button class="p" data-a="appr" data-id="'+esc(d.id)+'">Duyệt chi</button></div></div>'}
    else if(x.k==='kho'){var T={};d.forEach(function(e){T[e.type]=(T[e.type]||0)+1});h+='<div class="vn-it"><div class="tp"><span class="chip">Phiếu kho ERP</span><span class="am">'+d.length+' phiếu</span></div><div class="ti">'+Object.keys(T).map(function(k){return k+' '+T[k]}).join(' · ')+'</div><div class="su">Cũ nhất: '+esc(d.map(function(e){return e.no||''}).sort()[0]||'')+'. Mở ERP để duyệt hoặc xử lý từng phiếu.</div><div class="vn-bt"><a href="erp.html#wait">Xem trong ERP ›</a></div></div>'}
    else if(x.k==='lv'){h+='<div class="vn-it"><div class="tp"><span class="chip b">'+(LVT[d.type]||'Nghỉ')+' · '+esc(d.wh||'')+'</span><span class="am" style="font-size:15px">'+esc(lvDays(d))+'</span></div><div class="ti">'+esc(d.name||'')+(d.tt&&d.type==='mu'?' · đến '+esc(d.tt):'')+(d.tf&&d.type==='vs'?' · về '+esc(d.tf):'')+'</div><div class="su">Lý do: '+esc(d.note||'')+(d.gt?' · <b>Giải trình</b>':'')+'</div><div class="vn-bt"><button class="r" data-lv="no" data-id="'+esc(d.id)+'">Từ chối</button><button class="p" data-lv="ok" data-id="'+esc(d.id)+'">Duyệt</button></div></div>'}
    else{var u=H.r==='admin'?'quanly.html#t=vdon&fx=1':'sale.html#t=orders&fx=1';h+='<div class="vn-it"><div class="tp"><span class="chip r">Không giao được</span><span class="am">'+fm(d.total)+'</span></div><div class="ti">'+esc(d.custName||d.cust||'')+' · '+esc(d.no||d.id)+'</div><div class="su">'+esc((d.fail&&(d.fail.reason||''))+(d.fail&&d.fail.sug?' · đề xuất: '+d.fail.sug:''))+'</div><div class="vn-bt"><a href="'+u+'">Xử lý ›</a></div></div>'}});
  h+='<div class="vn-note">Lệnh chi: xem đủ phần "app kiểm giúp" bằng nút Xem. Đơn không giao được: chọn Giao lại / Chuyển tuyến / Huỷ trong màn Vận đơn hoặc Đơn của tôi.</div>';
  var p=panel(h);p.querySelectorAll('[data-f]').forEach(function(b){b.onclick=function(){inboxOpen(b.dataset.f)}});
  p.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){erpAct(b)}});
  p.querySelectorAll('[data-lv]').forEach(function(b){b.onclick=function(){lvAct(b)}})}
async function erpAct(b){var d=H.erp.filter(function(x){return x.id===b.dataset.id})[0];if(!d)return;var a=b.dataset.a,p=d.party||{};
  if(a==='appr'&&!confirm('Duyệt chi '+fm(d.total)+' đ cho '+(p.name||p.accName||'')+' ('+(p.bank||'')+' '+(p.acc||'')+')?'))return;
  if(a==='back'&&!confirm('Trả lại lệnh chi '+d.no+' cho người lập?'))return;
  b.disabled=true;try{if(a==='appr'){var r=await vibaErp.call('transition',{id:d.id,to:'approved',ver:d.ver});if(r&&r.needOver){if(!confirm('Vượt hạn mức '+fm(r.limit)+' đ (tổng '+fm(r.total)+' đ). Duyệt vượt hạn mức?')){b.disabled=false;return}await vibaErp.call('transition',{id:d.id,to:'approved',ver:d.ver,overOk:true})}toast('✓ Đã duyệt '+d.no)}
    else{await vibaErp.call('transition',{id:d.id,to:'draft',ver:d.ver});toast('Đã trả lại '+d.no)}
    H.erp=H.erp.filter(function(x){return x.id!==d.id});badge('chi',H.erp.length);inboxOpen(H.f)}catch(e){b.disabled=false;toast('⚠ '+String(e.message||'lỗi mạng').replace(/^invalid_argument:\s*/,''))}}
async function lvAct(b){var a={fn:'set',id:b.dataset.id,act:b.dataset.lv};if(a.act==='no'){var n=prompt('Lý do từ chối (có thể để trống)','');if(n===null)return;a.rnote=n}
  b.disabled=true;try{await rpc('cc_leave',a);toast(a.act==='ok'?'✓ Đã duyệt':'Đã từ chối');H.lv=H.lv.filter(function(x){return x.id!==a.id});badge('lv',H.lv.length);inboxOpen(H.f)}catch(e){b.disabled=false;toast('⚠ '+e.message)}}
/* Tìm kiếm: dữ liệu đã đồng bộ trên máy (mỗi người chỉ có phần mình được xem) */
function srchOpen(){var h='<div class="vn-bar"><a class="bk" href="javascript:void 0" data-close>‹ Trang chủ</a></div><div class="vn-srch" style="border-color:var(--accent)"><span>🔍</span><input id="vnQ" type="text" enterkeyhint="search" autocomplete="off" placeholder="Tìm đơn, khách, SĐT, phiếu…"><b id="vnQx">✕</b></div><div id="vnQr"><div class="vn-note">Gõ ít nhất 2 ký tự.</div></div>';
  var p=panel(h),q=document.getElementById('vnQ');q.focus();var t=null;q.oninput=function(){clearTimeout(t);t=setTimeout(srchRun,250)};document.getElementById('vnQx').onclick=function(){q.value='';srchRun();q.focus()};srchData()}
async function srchData(){if(H.sd)return;H.sd=1;var db=H.db;if(!db)return;var get=async function(c){try{return (await db.collection(c).get()).docs.map(function(d){return Object.assign({},d.data(),{id:d.id})})}catch(e){return []}};
  var packs=await get('custpack'),ind=await get('customers'),m={};packs.sort(function(a,b){return a.id<b.id?-1:1}).forEach(function(p){(p.items||[]).forEach(function(c){if(c&&c.code)m[c.code]=c})});ind.forEach(function(c){if(c.code)m[c.code]=c});
  H.cust=Object.keys(m).map(function(k){return m[k]});H.staff=await get('staff');if(!H.erpAll&&['admin','ketoan','ketoantt','kho','sx'].indexOf(H.r)>=0)H.erpAll=await get('erpdocs');srchRun()}
function mk(s,q){s=String(s||'');if(!q)return esc(s);var n=noAcc(s),i=n.indexOf(q);return i<0?esc(s):esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length))}
var STN={new:'Chờ giao',shipping:'Đang giao',done:'Đã giao',cancel:'Đã huỷ'};
function ptN(o){return String(o.address||'').replace(/^(\s*\([^)]*\)\s*)+/,'').split(',')[0].trim()}
function srchRun(){var box=document.getElementById('vnQr'),qi=document.getElementById('vnQ');if(!box||!qi)return;var q=noAcc(qi.value.trim());if(q.length<2){box.innerHTML='<div class="vn-note">Gõ ít nhất 2 ký tự.</div>';return}
  var qd=q.replace(/\D/g,''),hit=function(){for(var i=0;i<arguments.length;i++){var v=noAcc(arguments[i]);if(v&&v.indexOf(q)>=0)return true;if(qd.length>=4&&String(arguments[i]||'').replace(/\D/g,'').indexOf(qd)>=0)return true}return false};
  var pg=H.r==='admin'||H.r==='ketoan'||H.r==='ketoantt'?'quanly.html':H.r==='ship'?'ship.html':H.r==='kho'?'kho.html':H.r==='view'?'xem.html':'sale.html';
  var O=(H.orders||[]).filter(function(o){return hit(o.no||o.id,o.custName,o.address,o.phone,o.cust)}).sort(function(a,b){return (b.createdAt||0)-(a.createdAt||0)}).slice(0,30);
  var K=(H.cust||[]).filter(function(c){return hit(c.name,c.code,c.address||c.addr,c.phone)}).slice(0,20);
  var E=(H.erpAll||[]).filter(function(d){return hit(d.no,d.note,d.party&&d.party.name)}).slice(0,15);
  var S=(H.staff||[]).filter(function(x){return hit(x.name,x.phone)}).slice(0,10);
  var sec=function(t,n,rows){return n?'<div class="vn-g">'+t+' · '+n+'</div><div class="group">'+rows+'</div>':''};
  var h=sec('Đơn hàng',O.length,O.map(function(o){return '<a class="vn-r" href="'+(H.r==='sx'?'#':pg+'#o='+encodeURIComponent(o.no||o.id))+'"><span class="g"><span class="t" style="display:block">'+mk(ptN(o)||o.custName||o.cust,q)+'</span><span class="s">'+esc(o.no||o.id)+' · '+(STN[o.status]||'')+' · '+dmy(o.dlvDate||o.date)+(o.phone?' · '+mk(o.phone,q):'')+(ptN(o)&&o.custName?' · '+mk(String(o.custName).slice(0,40),q):'')+'</span></span><span class="n">'+fmk(o.total)+'</span><span class="chev">›</span></a>'}).join(''))+
    sec('Khách hàng',K.length,K.map(function(c){return '<a class="vn-r" href="javascript:void 0" data-kq="'+esc(c.code)+'"><span class="g"><span class="t" style="display:block">'+mk(c.name,q)+'</span><span class="s">'+esc(c.code)+(c.phone?' · '+mk(c.phone,q):'')+' · '+mk(String(c.address||c.addr||'').slice(0,60),q)+'</span></span><span class="chev">›</span></a>'}).join(''))+
    sec('Chứng từ ERP',E.length,E.map(function(d){return '<a class="vn-r" href="erp.html#list"><span class="g"><span class="t" style="display:block">'+mk(d.no,q)+' · '+mk((d.party&&d.party.name)||'',q)+'</span><span class="s">'+esc(d.type||'')+' · '+esc(d.st||'')+' · '+mk(String(d.note||'').slice(0,50),q)+'</span></span><span class="n">'+fmk(d.total)+'</span><span class="chev">›</span></a>'}).join(''))+
    sec('Nhân viên',S.length,S.map(function(x){return '<div class="vn-r"><span class="g"><span class="t" style="display:block">'+mk(x.name,q)+'</span><span class="s">'+esc(RN[x.role]||x.role||'')+(x.phone?' · '+mk(x.phone,q):'')+(x.active===false?' · đã khoá':'')+'</span></span></div>'}).join(''));
  box.innerHTML=h||'<div class="vn-note">Không tìm thấy.</div>';
  box.querySelectorAll('[data-kq]').forEach(function(a){a.onclick=function(){var c=a.dataset.kq;qi.value=c;srchRun()}})}
/* v5: Kho hàng (một chỗ, ô chọn kho) và Trung tâm báo cáo – bước 1 gộp giao diện (duyệt mẫu F3, F4 14/12/2026 20:41). Bước 2 = một sổ kho ERP */
function khoList(r){var hb={};try{hb=JSON.parse(ls('viba.hb')||'{}')||{}}catch(e){}var low=hb.low!=null&&Date.now()-hb.t<864e5?hb.low:null,xw=ls('viba.xw')==='ch'?'ch':'nm',L=[];
  var hn={admin:'quanly.html#t=stock',ketoan:'quanly.html#t=stock',ketoantt:'quanly.html#t=stock',kho:'kho.html#t=stock',view:'xem.html#t=stock'}[r];
  if(hn)L.push({id:'hn',ic:'🏙️',n:'Kho Hà Nội',s:'Hàng hoá bán · TK 156'+(low&&hb.lowN&&hb.lowN.length?' · sắp hết: '+hb.lowN.join(', '):''),u:hn,b:low,bt:'sắp hết'});
  if(['admin','ketoan','ketoantt','kho'].indexOf(r)>=0)L.push({id:'nxt',ic:'📊',n:'Kho HN · Nhập – xuất – tồn',s:'Theo mã chuẩn · chuối theo kg · xưởng gửi, giao thẳng · kiểm kê thứ Sáu',u:'nxt.html'});
  if(r==='admin'||(r==='sx'&&xw==='nm')){L.push({id:'nm',ic:'🏭',n:'Kho Nhà máy',s:'Thành phẩm 155 · bán thành phẩm 154 · nguyên liệu',u:'sanxuat.html?x=nm#t=stock&k=nm'});L.push({id:'kt',ic:'❄️',n:'Kho thuê GHL',s:'Thành phẩm, BTP gửi kho lạnh · tuổi hàng',u:'sanxuat.html?x=nm#t=stock&k=t:kdt'})}
  if(r==='admin'||(r==='sx'&&xw==='ch'))L.push({id:'xc',ic:'🍌',n:'Kho Xưởng chuối',s:'Chuối nguyên liệu, thành phẩm',u:'sanxuat.html?x=ch#t=stock'});
  if(['admin','ketoan','ketoantt','kho','sx'].indexOf(r)>=0)L.push({id:'vt',ic:'🧰',n:'Vật tư Nhà máy · Xưởng chuối',s:'Bao bì, tem, thùng · TK 152/153',u:r==='sx'?'sanxuat.html#t=stock&k=vt':'erp.html#vt'});
  return L}
window.vibaKho=function(el,r){css();r=r||role();var L=khoList(r),sel=ls('viba.khoSel')||'all';if(!L.some(function(x){return x.id===sel}))sel='all';
  function draw(){var V=sel==='all'?L:L.filter(function(x){return x.id===sel});
    var h='<h1 class="big" style="font-size:26px;margin:4px 0 8px">Kho hàng</h1><div class="vn-sg">'+[{id:'all',n:'Tất cả kho'}].concat(L).map(function(x){return '<button data-k="'+x.id+'" class="'+(sel===x.id?'on':'')+'">'+esc(x.n)+'</button>'}).join('')+'</div><div class="group">';
    h+=V.map(function(x){return '<a class="vn-r" href="'+esc(x.u)+'"><span class="ic i5" style="width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:21px">'+x.ic+'</span><span class="g"><span class="t" style="display:block">'+esc(x.n)+'</span><span class="s">'+esc(x.s)+'</span></span>'+(x.b?'<span class="chip w">'+x.b+' '+x.bt+'</span>':'')+'<span class="chev">›</span></a>'}).join('')+'</div>';
    h+='<div class="vn-note">Bấm một kho để xem tồn, phiếu nhập xuất. Đang chuẩn bị bước 2: một sổ kho chung trên ERP cho mọi kho.</div>';
    el.innerHTML=h;el.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){sel=b.dataset.k;ls('viba.khoSel',sel);draw()}})}
  draw()};
function bcList(r){var A=r==='admin',KT=r==='ketoan'||r==='ketoantt',G=[];function g(t,L){L=L.filter(Boolean);if(L.length)G.push([t,L])}
  g('🛒 Bán hàng',[(A||r==='ketoantt')&&['Báo cáo bán hàng','Doanh thu theo ngày giao, theo sale, ca 17h, Excel','quanly.html#t=sales'],A&&['8 chỉ số điều hành','Doanh thu, thu tiền, công nợ, giao hàng…','quanly.html#t=sales&m=dh'],A&&['Tất cả đơn hàng','3 tháng gần nhất','quanly.html#t=orders']]);
  g('🚚 Giao hàng',[(A||KT)&&['Vận đơn','Đơn đã giao, đang giao, không giao được','quanly.html#t=vdon']]);
  g('🏬 Kho hàng',[(A||KT)&&['Tồn kho Hà Nội','Nhập – xuất – tồn, hàng sắp hết','quanly.html#t=stock'],(A||KT||r==='kho')&&['Nhập – xuất – tồn kho HN (mã chuẩn)','Chuối theo kg, xưởng gửi, giao thẳng, kiểm kê thứ Sáu','nxt.html'],A&&['Kho Nhà máy · kho thuê','Tồn theo lô, tuổi hàng kho thuê','sanxuat.html?x=nm#t=stock&k=t:kdt'],(A||KT)&&['Vật tư','Tồn, dùng 30 ngày, sắp hết','erp.html#vt']]);
  g('🏭 Sản xuất',[A&&['Báo cáo sản xuất ngày','Nhập NVL, sản xuất, đóng gói, xuất hàng','sanxuat.html?x=nm#t=list'],A&&['Giá thành','Theo mặt hàng, theo ngày','sanxuat.html?x=nm#t=gt']]);
  g('💰 Tài chính',[(A||KT)&&['Lệnh chi · chứng từ ERP','Đã duyệt, chờ kiểm, sang MISA','erp.html#pay']]);
  g('👥 Nhân sự',[(A||r==='ketoantt')&&['Bảng công tháng','Ngày công, tăng ca, Excel','chamcong.html?admin=1'],(A||r==='ketoantt')&&['Nghỉ · đi muộn','Lịch, danh sách theo người','chamcong.html?admin=1#lv']]);
  return G}
window.vibaBaoCao=function(el,r){css();r=r||role();var G=bcList(r);var h='<h1 class="big" style="font-size:26px;margin:4px 0 8px">Báo cáo</h1>';
  h+=G.map(function(x){return '<div class="vn-g">'+x[0]+'</div><div class="group">'+x[1].map(function(y){return '<a class="vn-r" href="'+esc(y[2])+'"><span class="g"><span class="t" style="display:block">'+esc(y[0])+'</span><span class="s">'+esc(y[1])+'</span></span><span class="chev">›</span></a>'}).join('')+'</div>'}).join('')||'<div class="vn-note">Chưa có báo cáo cho tài khoản này.</div>';
  el.innerHTML=h};
/* ===== v7 (16/12/2026, duyệt 16:32): giao diện máy tính kiểu ERP – màn rộng ≥ 1024 px: menu phân hệ cố định bên trái mọi trang; Trang chủ có nút tạo nhanh, 4 chỉ số, Việc chờ + khung phải. Điện thoại giữ giao diện ô. ===== */
var PCW=1024;function wide(){return window.innerWidth>=PCW}
var PCSS='@media(min-width:1024px){body.vn-pc{padding-left:236px}body.vn-pc #vnBar .bk{display:none}'+
 '#vnSide{position:fixed;left:0;top:0;bottom:0;width:236px;background:#13283d;color:#c9d6e3;overflow-y:auto;z-index:50;font-size:14px;padding-bottom:20px}'+
 '#vnSide .lg{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #22405c;color:#fff;font-weight:800;text-decoration:none}#vnSide .lg img{height:34px;background:#fff;border-radius:18px;padding:2px 6px}'+
 '#vnSide .sg{padding:12px 18px 4px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#7f95ab;font-weight:700}'+
 '#vnSide .si{display:flex;gap:10px;align-items:center;padding:8px 18px;color:#d5e0ea;text-decoration:none;min-height:38px}#vnSide a.si:hover{background:#1c3953}'+
 '#vnSide a.si.on{background:#1B69A3;color:#fff;border-left:4px solid #f1b400;padding-left:14px}#vnSide .si.off{opacity:.38;pointer-events:none}'+
 '#vnSide .si .c{margin-left:auto;background:#c0362c;color:#fff;border-radius:9px;font-size:11px;padding:0 6px}'+
 'body.vn-pc.vn-wide .wrap{max-width:1180px}'+
 '.vn-home.pc .tiles-pc-hide{display:none}.vn-home.pc .brandbar{display:none}'+
 '.vn-pch{display:flex;align-items:center;gap:10px;margin:2px 0 14px}.vn-pch h1{margin:0;font-size:24px;white-space:nowrap}.vn-pch .sp{flex:1}'+
 '.vn-pbt{white-space:nowrap;display:inline-flex;align-items:center;gap:6px;border-radius:9px;padding:9px 14px;font-weight:700;font-size:14px;text-decoration:none;background:#1B69A3;color:#fff;border:1px solid #1B69A3}.vn-pbt.g{background:var(--card,#fff);color:#1B69A3}'+
 '.vn-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:0 0 14px}.vn-k{background:var(--card,#fff);border:1px solid var(--line,#dde3ea);border-radius:12px;padding:12px 14px;text-decoration:none;color:inherit}'+
 '.vn-k .l{font-size:13px;color:var(--muted)}.vn-k .v{font-size:22px;font-weight:800;margin-top:4px}.vn-k .s{font-size:12.5px;color:var(--faint,#889)}'+
 '.vn-2c{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;align-items:start}.vn-2c>div>.vn-g:first-child{margin-top:4px}'+
 '.vn-pt{width:100%;border-collapse:collapse;font-size:13.5px}.vn-pt th{text-align:left;color:var(--muted);font-weight:600;font-size:12.5px;padding:7px 10px;border-bottom:1px solid var(--line,#e5e9ee)}.vn-pt td{padding:7px 10px;border-bottom:1px solid var(--line,#f0f2f5)}.vn-pt .r{text-align:right}'+
 '.vn-bars{display:flex;align-items:flex-end;gap:6px;height:190px;padding:10px 12px 0}.vn-bars div{flex:1;background:#1B69A3;border-radius:3px 3px 0 0;min-height:2px;position:relative}.vn-bars div.td{background:#f1b400}'+
 '.vn-bl{display:flex;gap:6px;padding:4px 12px 10px;font-size:10.5px;color:var(--faint,#889)}.vn-bl span{flex:1;text-align:center}}';
function side(){var r=ls('viba.role');if(!r||document.getElementById('vnSide'))return;css();
  if(!document.getElementById('vnPcCss')){var s=document.createElement('style');s.id='vnPcCss';s.textContent=PCSS;document.head.appendChild(s)}
  var T=tiles(r),p=location.pathname.split('/').pop()||'index.html',hh=location.hash,on=function(u){if(!u)return false;var a=u.split('#'),pp=a[0].split('?')[0];if(pp!==p)return false;return !a[1]||hh==='#'+a[1]};
  var best=null;T.forEach(function(x){if(on(x.u)&&(!best||(x.u.indexOf('#')>=0)))best=x});
  var h='<a class="lg" href="index.html"><img src="logo2.png" alt="">VIBA ERP</a><a class="si'+(p==='index.html'?' on':'')+'" href="index.html">🏠 Trang chủ</a>';
  [0,1,2,3,4,5].forEach(function(g){var L=T.filter(function(x){return x.g===g});if(!L.length)return;h+='<div class="sg">'+esc(G[g][0])+'</div>'+L.map(function(x){return x.u?'<a class="si'+(x===best?' on':'')+'" href="'+esc(x.u)+'" data-sid="'+esc(x.id)+'">'+x.ic+' '+esc(x.n)+'</a>':'<span class="si off">'+x.ic+' '+esc(x.n)+'</span>'}).join('')});
  var a=document.createElement('aside');a.id='vnSide';a.innerHTML=h;document.body.appendChild(a);document.body.classList.add('vn-pc');if(p==='index.html'||p==='erp.html')document.body.classList.add('vn-wide');
  a.querySelectorAll('a.si').forEach(function(x){x.addEventListener('click',function(){var u=x.getAttribute('href');if(u&&u.split('#')[0]===p&&u.indexOf('#')>=0){setTimeout(function(){location.reload()},30)}})})}
function sideBadge(id,n){var a=document.querySelector('#vnSide [data-sid="'+id+'"]');if(!a)return;var c=a.querySelector('.c');if(!n){if(c)c.remove();return}if(!c){c=document.createElement('span');c.className='c';a.appendChild(c)}c.textContent=n}
function pcHome(el,r,name){var d=new Date(),dd=('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2),WD=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
  var buy=['admin','ketoantt','kho','sx'].indexOf(r)>=0,btn=(r==='admin'?'<a class="vn-pbt g" href="quanly.html#t=dash">＋ Đơn hàng</a>':'')+(buy?'<a class="vn-pbt g" href="erp.html#PMUA">＋ Nhập mua nguyên liệu</a><a class="vn-pbt" href="erp.html#PNVT">＋ Nhập mua vật tư</a>':'');
  var hm=el.querySelector('.vn-home')||el;hm.classList.add('pc');
  var hd=document.createElement('div');hd.className='vn-pch';hd.innerHTML='<h1>Chào '+esc(name||'bạn')+' · '+WD[d.getDay()]+' '+dd+'</h1><span class="sp"></span>'+btn;
  var hello=hm.querySelector('.hello'),big=hm.querySelector('h1.big');if(hello)hello.style.display='none';if(big)big.replaceWith(hd);
  var kp=document.createElement('div');kp.className='vn-kp';kp.id='vnKp';kp.innerHTML='<div class="vn-k"><div class="l">Đang tải số liệu…</div><div class="v">–</div></div>';
  var srch=hm.querySelector('#vnQ0');if(srch)srch.after(kp);
  var two=document.createElement('div');two.className='vn-2c';two.innerHTML='<div id="vnL"></div><div id="vnR"></div>';kp.after(two);
  var L=two.querySelector('#vnL'),ib=hm.querySelector('#vnInbox'),cc=hm.querySelector('#vnCC');if(cc)L.appendChild(cc);if(ib)L.appendChild(ib);
  [].slice.call(hm.children).forEach(function(x){if([hd,kp,two,srch].indexOf(x)<0)x.classList.add('tiles-pc-hide')})}
var VDAY=function(t){return new Date(t+7*36e5).toISOString().slice(0,10)};
function kpH(l,v,s,u,col){return '<a class="vn-k"'+(u?' href="'+esc(u)+'"':'')+'><div class="l">'+esc(l)+'</div><div class="v"'+(col?' style="color:'+col+'"':'')+'>'+v+'</div><div class="s">'+s+'</div></a>'}
async function pcLoad(r){if(!wide()||!document.getElementById('vnKp'))return;var db=H.db;if(!db)return;var uid=H.me.uid,today=VDAY(Date.now()),ym=today.slice(0,7),K=[],R='';
  var num=function(v){v=+v;return isFinite(v)?v:0},la=function(l){var p=num(l.price),dc=Math.min(100,Math.max(0,num(l.disc)));var u=dc?Math.round(p*(1-dc/100)):p;return Math.round(Math.max(0,num(l.qty)-num(l.ret))*u)};
  var ED=H.ED;if(!ED&&['sx','kho','ketoan','ketoantt'].indexOf(r)>=0){try{ED=(await db.collection('erpdocs').get()).docs.map(function(d){return Object.assign({},d.data(),{id:d.id})})}catch(e){ED=[]}}ED=ED||[];
  var SM=[];if(['admin','sx','kho','ketoan','ketoantt'].indexOf(r)>=0){try{SM=(await db.collection('stockmoves').get()).docs.map(function(d){return d.data()})}catch(e){SM=[]}}
  var CAT={};try{var mc=(await db.doc('mcfg/main').get()).data()||{};CAT=(mc.vt&&mc.vt.cat)||{}}catch(e){}
  var vt={};SM.forEach(function(m){if(!(m.wh==='NM'||m.wh==='XC')||!/^VT/i.test(String(m.item||'')))return;var k=m.wh+'|'+m.item,x=vt[k]||(vt[k]={wh:m.wh,it:m.item,q:0,v:0,u7:0});var q=num(m.qty);x.q+=q;x.v+=q*num(m.cost);if(q<0&&String(m.date||'')>=VDAY(Date.now()-7*864e5))x.u7+=-q});
  var VL=Object.keys(vt).map(function(k){return vt[k]}),tv=VL.reduce(function(a,x){return a+x.v},0),tvNM=VL.filter(function(x){return x.wh==='NM'}).reduce(function(a,x){return a+x.v},0);
  var low=VL.filter(function(x){return x.u7>0&&x.q<x.u7}).sort(function(a,b){return a.q/a.u7-b.q/b.u7});
  var stuck=ED.filter(function(d){return d.type==='PXVT'&&d.st==='submitted'}),buyM=ED.filter(function(d){return (d.type==='PNVT'||d.type==='PMUA')&&!d.revOf&&['approved','synced','locked'].indexOf(d.st)>=0&&!(d.ref&&d.ref.from==='TDK')&&String(d.date||'').slice(0,7)===ym});
  var noInv=ED.filter(function(d){return (d.type==='PNVT'||d.type==='PMUA')&&!d.revOf&&['approved','synced','locked'].indexOf(d.st)>=0&&!(d.ref&&d.ref.from==='TDK')&&(!d.ref||!d.ref.inv||d.ref.inv.loai==='none')});
  if(r==='admin'||r==='ketoantt'||r==='ketoan'){var O=H.orders||[],dn=function(o){return o.doneAt?VDAY(num(o.doneAt)):(o.dlvDate||o.date)},rv=function(o){return (o.lines||[]).reduce(function(a,l){return a+la(l)},0)};
    var D=O.filter(function(o){return o.status==='done'}),day={};D.forEach(function(o){var k=dn(o);day[k]=(day[k]||0)+rv(o)});
    var td=D.filter(function(o){return dn(o)===today}),mo=D.filter(function(o){return String(dn(o)).slice(0,7)===ym});
    var wait=O.filter(function(o){return o.status==='new'}),shp=O.filter(function(o){return o.status==='shipping'}),late=wait.concat(shp).filter(function(o){return (o.dlvDate||o.date)<today});
    var pend=ED.filter(function(d){return d.type==='LCHI'&&d.st==='submitted'});
    K.push(kpH('Doanh thu đã giao hôm nay',fm(td.reduce(function(a,o){return a+rv(o)},0)),td.length+' đơn · tháng '+fmk(mo.reduce(function(a,o){return a+rv(o)},0)),r==='admin'||r==='ketoantt'?'quanly.html#t=sales':''));
    K.push(kpH('Đơn chờ giao / quá hạn',wait.length+' / <span style="color:#c0362c">'+late.length+'</span>','đang giao '+shp.length,r==='admin'||r==='ketoan'||r==='ketoantt'?'quanly.html#t=vdon':''));
    K.push(kpH('Tồn vật tư (NM + XC)',fmk(tv),'NM '+fmk(tvNM)+' · XC '+fmk(tv-tvNM),'erp.html#vt'));
    K.push(kpH('Lệnh chi chờ duyệt',pend.length,fmk(pend.reduce(function(a,d){return a+num(d.total)},0))+' đ','erp.html#pay',pend.length?'#b26a00':''));
    var days=[];for(var i=13;i>=0;i--)days.push(VDAY(Date.now()-i*864e5));var mx=Math.max.apply(null,days.map(function(k){return day[k]||0}).concat([1]));
    R='<div class="vn-g">Doanh thu 14 ngày theo ngày giao</div><div class="group" style="padding:0"><div class="vn-bars">'+days.map(function(k){return '<div class="'+(k===today?'td':'')+'" title="'+k.slice(8)+'/'+k.slice(5,7)+': '+fm(day[k]||0)+'" style="height:'+Math.round((day[k]||0)/mx*100)+'%"></div>'}).join('')+'</div><div class="vn-bl">'+days.map(function(k){return '<span>'+k.slice(8)+'</span>'}).join('')+'</div></div>'}
  else{var myp=ED.filter(function(d){return d.type==='LCHI'&&d.createdBy===uid&&d.st==='submitted'});
    K.push(kpH('Phiếu nhập mua tháng này',buyM.length,fmk(buyM.reduce(function(a,d){return a+num(d.total)},0))+' đ · chưa có hoá đơn '+noInv.length,'erp.html#list'));
    K.push(kpH('Vật tư sắp hết (dưới 7 ngày dùng)',low.length,low[0]?esc(low[0].it)+' '+esc((CAT[low[0].it]||{}).n||'')+' – '+esc(low[0].wh)+' còn '+fm(low[0].q):'không có','erp.html#vt',low.length?'#c0362c':''));
    K.push(kpH('Phiếu xuất vật tư kẹt',stuck.length,stuck.length?'thiếu tồn – cần nhập mua':'không có','erp.html#list',stuck.length?'#b26a00':''));
    K.push(kpH('Lệnh chi của tôi chờ duyệt',myp.length,fmk(myp.reduce(function(a,d){return a+num(d.total)},0))+' đ','erp.html#pay'));
    R='<div class="vn-g">Vật tư sắp hết<span><a href="erp.html#vt">Kho vật tư ›</a></span></div><div class="group" style="padding:0"><table class="vn-pt"><tr><th>Mã</th><th>Tên</th><th>Kho</th><th class="r">Tồn</th><th class="r">Dùng 7 ngày</th></tr>'+(low.slice(0,10).map(function(x){return '<tr><td><b>'+esc(x.it)+'</b></td><td>'+esc((CAT[x.it]||{}).n||'')+'</td><td>'+esc(x.wh)+'</td><td class="r" style="color:'+(x.q<=0?'#c0362c':'inherit')+'">'+fm(x.q)+'</td><td class="r">'+fm(x.u7)+'</td></tr>'}).join('')||'<tr><td colspan="5" style="color:var(--muted)">Không có mã nào dưới mức 7 ngày dùng.</td></tr>')+'</table></div>';
    if(stuck.length||noInv.length)R='<div class="vn-g">Việc cần làm</div><div class="group">'+(stuck.length?linkRow('📦','i5','Nhập mua vật tư còn thiếu',stuck.length+' phiếu xuất vật tư kẹt vì thiếu tồn',stuck.length,'erp.html#list'):'')+(noInv.length?linkRow('🧾','i3','Phiếu nhập chưa có hoá đơn','bổ sung khi nhận hoá đơn NCC',noInv.length,'erp.html#list'):'')+'</div>'+R}
  var kp=document.getElementById('vnKp');if(kp)kp.innerHTML=K.join('');var rr=document.getElementById('vnR');if(rr)rr.innerHTML=R;
  sideBadge('chi',(H.erp||[]).length);sideBadge('pnvt',stuck.length)}
if(window.APP_MODE!=='home'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){bar();if(wide())side()});else{bar();if(wide())side()}if(/sanxuat/.test(location.pathname))sxw()}
})();
