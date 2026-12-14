/* nav.js – Khung ERP dùng chung (đợt 1, duyệt 14/12/2026 15:35)
   - Trang chủ ERP 6 nhóm theo chu trình (index.html gọi vibaHome)
   - Thanh trên "‹ Trang chủ · <phân hệ> ▾" ở mọi trang, bảng trượt chuyển phân hệ
   - Mỗi vai trò chỉ thấy ô của mình; ô mờ = phân hệ sắp có */
(function(){
"use strict";
var G=[['1 · Bán hàng','Đơn hàng → giao → thu tiền'],['2 · Mua hàng · Kho','Mua → nhập kho → trả tiền'],['3 · Sản xuất','Kế hoạch → sản xuất → giá thành'],['4 · Tài chính','Đề nghị → chi → ghi sổ MISA'],['5 · Nhân sự','Chấm công → nghỉ phép → lương'],['6 · Hệ thống','Dùng chung']];
var C=['i1','i5','i2','i3','i6','i7'];
var RN={admin:'Quản lý',sale:'Bán hàng',ship:'Giao hàng',kho:'Thủ kho',sx:'Sản xuất',view:'Chỉ xem',ketoan:'Kế toán',ketoantt:'Kế toán trưởng'};
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* ô: [nhóm, icon, tên, đường dẫn (null = sắp có), id] */
function tiles(role){
  var xw=ls('viba.xw')==='ch'?'ch':'nm',off=null,T=[];
  function t(g,ic,n,u,id){T.push({g:g,ic:ic,n:n,u:u,id:id||n})}
  var CC=['chamcong.html','chamcong.html#lv'];
  if(role==='admin'){
    t(0,'🛒','Bán hàng','quanly.html#t=dash','ban');t(0,'🚚','Giao hàng','quanly.html#t=vdon','giao');t(0,'🧾','Phải thu','quanly.html#t=sales','thu');
    t(1,'🛍️','Mua hàng',off);t(1,'📑','Phải trả',off);t(1,'📦','Kho Hà Nội','quanly.html#t=stock','kho');t(1,'🧰','Vật tư','erp.html#vt','vt');
    t(2,'🏭','Nhà máy','sanxuat.html?x=nm','nm');t(2,'🍌','Xưởng chuối','sanxuat.html?x=ch','ch');t(2,'🌱','Trang trại',off);t(2,'🧪','Giá thành','sanxuat.html?x=nm','gt');
    t(3,'💸','Đề nghị chi','erp.html#pay','chi');t(3,'🏦','Ngân quỹ',off);t(3,'📈','Dòng tiền',off);
    t(4,'⏱️','Chấm công','chamcong.html?admin=1','cc');t(4,'🗓️','Nghỉ · muộn','chamcong.html?admin=1#lv','lv');t(4,'💰','Bảng lương',off);t(4,'👥','Nhân viên','quanly.html#t=settings','nv');
    t(5,'✅','Công việc','viec.html','viec');t(5,'🗂️','Danh mục','danhmuc.html','dm');t(5,'⚙️','Phân quyền','quanly.html#t=settings','pq');
  }else if(role==='ketoan'||role==='ketoantt'){
    t(0,'🚚','Giao hàng','quanly.html#t=vdon','giao');if(role==='ketoantt')t(0,'🧾','Phải thu','quanly.html#t=sales','thu');
    t(1,'🛍️','Mua hàng',off);t(1,'📑','Phải trả',off);t(1,'📦','Kho Hà Nội','quanly.html#t=stock','kho');t(1,'🧰','Vật tư','erp.html#vt','vt');
    t(3,'💸','Đề nghị chi','erp.html#pay','chi');t(3,'🏦','Ngân quỹ',off);t(3,'📈','Dòng tiền',off);
    t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);
    t(5,'✅','Công việc','viec.html','viec');t(5,'🗂️','Danh mục','danhmuc.html','dm');
  }else if(role==='sale'){
    t(0,'🛒','Bán hàng','sale.html','ban');t(0,'🧾','Phải thu',off);t(3,'💸','Đề nghị chi',off);
    t(4,'⏱️','Chấm công','sale.html#t=att','cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='ship'){
    t(0,'🚚','Giao hàng','ship.html','giao');t(0,'📝','Phát sinh','ship.html#t=new','ps');t(3,'💸','Đề nghị chi',off);
    t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='kho'){
    t(0,'🚚','Vận đơn','kho.html#t=vdon','giao');t(1,'🛍️','Mua hàng',off);t(1,'📦','Kho Hà Nội','kho.html','kho');t(1,'🧰','Vật tư','erp.html#vt','vt');t(3,'💸','Đề nghị chi',off);
    t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='sx'){
    t(1,'🛍️','Mua hàng',off);t(1,'🧰','Vật tư','erp.html#vt','vt');
    if(xw==='ch')t(2,'🍌','Xưởng chuối','sanxuat.html','ch');else t(2,'🏭','Nhà máy','sanxuat.html','nm');
    t(3,'💸','Đề nghị chi',off);t(4,'⏱️','Chấm công',CC[0],'cc');t(4,'🗓️','Nghỉ · muộn',CC[1],'lv');t(4,'💰','Bảng lương',off);t(5,'✅','Công việc','viec.html','viec');
  }else if(role==='view'){
    t(0,'🛒','Đơn hàng','xem.html','ban');t(0,'🚚','Vận đơn','xem.html#t=vdon','giao');t(1,'📦','Kho Hà Nội','xem.html#t=stock','kho');
  }
  return T}
function tileH(x){var on=!!x.u;return (on?'<a class="vn-t" href="'+esc(x.u)+'">':'<div class="vn-t off" title="Sắp có">')+'<span class="ic '+C[x.g]+'">'+x.ic+'</span><span class="nm">'+esc(x.n)+'</span>'+(on?'</a>':'</div>')}
function gridH(T,sub){var h='';for(var g=0;g<6;g++){var L=T.filter(function(x){return x.g===g});if(!L.length)continue;h+='<div class="vn-g">'+G[g][0]+'<span>'+(sub&&sub[g]||G[g][1])+'</span></div><div class="vn-grid">'+L.map(tileH).join('')+'</div>'}return h}
var CSS='.vn-g{display:flex;align-items:baseline;gap:8px;font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin:20px 4px 10px}.vn-g span{margin-left:auto;font-size:12px;font-weight:500;text-transform:none;letter-spacing:0;color:var(--faint);text-align:right}'+
'.vn-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.vn-t{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;font-size:12.5px;font-weight:600;color:var(--fg);text-decoration:none;min-width:0}.vn-t .ic{width:58px;height:58px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:28px;border:1px solid var(--line)}.vn-t.off{opacity:.45}.vn-t .nm{line-height:1.25}'+
'.i1{background:var(--accent-soft)}.i2{background:var(--good-soft)}.i3{background:var(--orange-soft)}.i5{background:var(--blue-soft)}.i6{background:var(--bad-soft)}.i7{background:var(--sunk)}'+
'.vn-bar{display:flex;align-items:center;gap:8px;padding:calc(10px + env(safe-area-inset-top,0px)) 0 6px}.vn-bar a.bk{display:flex;align-items:center;color:var(--accent);font-weight:600;font-size:15px;min-height:40px;text-decoration:none}'+
'.vn-bar button{margin-left:auto;display:flex;align-items:center;gap:6px;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:999px;padding:7px 12px;font:inherit;font-weight:700;font-size:14px;min-height:40px;cursor:pointer}'+
'.vn-dim{position:fixed;inset:0;background:rgba(5,12,20,.45);z-index:90}.vn-sh{position:fixed;left:0;right:0;bottom:0;background:var(--card);color:var(--fg);border-radius:20px 20px 0 0;z-index:91;padding:8px 16px calc(24px + env(safe-area-inset-bottom,0px));max-height:85vh;overflow-y:auto;max-width:760px;margin:0 auto}.vn-sh .hd{width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 10px}.vn-sh h3{font-size:17px;margin:4px 0 0}'+
'.vn-home .hello{font-size:13px;color:var(--muted);margin:10px 2px 0}.vn-home .cc{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--fg)}.vn-home .cc .t{font-weight:700}.vn-home .cc .s{font-size:13px;color:var(--muted)}.vn-note{font-size:12.5px;color:var(--muted);text-align:center;margin:16px 0 0}';
function css(){if(document.getElementById('vnCss'))return;var s=document.createElement('style');s.id='vnCss';s.textContent=CSS;document.head.appendChild(s)}
/* phân hệ của trang đang mở */
function cur(){var p=location.pathname.split('/').pop()||'index.html',h=location.hash;
  if(/sale/.test(p))return['🛒','Bán hàng'];if(/ship/.test(p))return['🚚','Giao hàng'];if(/kho\.html/.test(p))return['📦','Kho Hà Nội'];if(/xem/.test(p))return['👁','Chỉ xem'];
  if(/quanly/.test(p))return['🛒','Bán hàng'];if(/sanxuat/.test(p))return ls('viba.xw')==='ch'?['🍌','Xưởng chuối']:['🏭','Nhà máy'];
  if(/chamcong/.test(p))return/lv/.test(h)?['🗓️','Nghỉ · muộn']:['⏱️','Chấm công'];
  if(/erp/.test(p))return/vt/.test(h)?['🧰','Vật tư']:/pay/.test(h)?['💸','Đề nghị chi']:['📑','Chứng từ ERP'];
  if(/viec/.test(p))return['✅','Công việc'];if(/danhmuc/.test(p))return['🗂️','Danh mục'];return['🏠','Trang chủ']}
function role(){var r=ls('viba.role');return RN[r]?r:({sale:'sale',ship:'ship',kho:'kho',view:'view',sx:'sx'})[window.APP_MODE]||r||''}
function sheet(){var T=tiles(role());if(!T.length){location.href='index.html';return}
  var d=document.createElement('div');d.innerHTML='<div class="vn-dim"></div><div class="vn-sh" role="dialog" aria-label="Chuyển phân hệ"><div class="hd"></div><h3>Chuyển phân hệ</h3>'+gridH(T)+'<div class="vn-note"><a href="index.html" style="color:var(--accent);font-weight:700;text-decoration:none">🏠 Về Trang chủ</a></div></div>';
  document.body.appendChild(d);d.querySelector('.vn-dim').onclick=function(){d.remove()}}
function bar(){var w=document.querySelector('.wrap');if(!w||document.getElementById('vnBar'))return;css();var c=cur();
  var b=document.createElement('div');b.id='vnBar';b.className='vn-bar';b.innerHTML='<a class="bk" href="index.html">‹ Trang chủ</a><button type="button" id="vnSw">'+c[0]+' '+esc(c[1])+' ▾</button>';
  w.insertBefore(b,w.firstChild);document.getElementById('vnSw').onclick=sheet;
  /* bỏ logo + nút "Về app" cũ, thanh trên đã thay */
  var st=document.createElement('style');st.textContent='.brandbar>img,.brandbar>.tag,.brandbar>a[title="Về app chính"],#back{display:none!important}.brandbar{padding-top:0!important}';document.head.appendChild(st)}
/* Sản xuất: nhớ Nhà máy / Xưởng chuối để Trang chủ hiện đúng ô */
function sxw(){var n=0,iv=setInterval(function(){n++;try{if(window.__sx&&window.__sx.xw){var v=window.__sx.xw();if(v){ls('viba.xw',v);var s=document.getElementById('vnSw');if(s){var c=cur();s.textContent=c[0]+' '+c[1]+' ▾'}}}}catch(e){}if(n>40)clearInterval(iv)},500)}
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
   '<div class="who" style="margin:0 2px 12px">'+(window.vibaChangePw?'<button class="btn sm" onclick="vibaChangePw()">Đổi MK</button>':'')+(window.vibaLogout?'<button class="btn sm" onclick="vibaLogout()">Đăng xuất</button>':'')+'</div>';
  if(r!=='admin'&&r!=='view'){var cu=T.filter(function(x){return x.id==='cc'})[0];h+='<a class="card cc" id="vnCC" href="'+esc(cu?cu.u:'chamcong.html')+'"><div style="font-size:28px">⏱️</div><div style="flex:1"><div class="t">Chấm công hôm nay</div><div class="s">Bấm để chấm VÀO / RA</div></div><span class="chev">›</span></a>'}
  h+=gridH(T,r==='ship'?{0:'Nhận đơn → giao → nộp tiền'}:null)+'<div class="vn-note">Ô mờ = phân hệ sắp có.</div></div>';
  el.innerHTML=h;ccCard()};
if(window.APP_MODE!=='home'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bar);else bar();if(/sanxuat/.test(location.pathname))sxw()}
})();
