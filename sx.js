/* VIBA – Phân hệ Sản xuất (v115; v120–130 thêm Xưởng chuối – ủ rấm, kế hoạch, loại A/B, nhập theo thùng). Trang riêng sanxuat.html, dùng chung gas-shim (đăng nhập, đồng bộ).
   Dữ liệu: mcfg/main (mặt hàng, NCC, định mức, đơn giá) · mlog/<id> (phiếu 5 công đoạn).
   Tổ trưởng chỉ nhập số lượng + nhân công/giờ làm; tiền do app tính theo định mức Quản lý cài. */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* số kiểu Việt: "1.000" = nghìn, "6,5" = thập phân */
function num(v){if(typeof v==='number')return isFinite(v)?v:0;let s=String(v??'').trim().replace(/\s/g,'');if(!s)return 0;
  if(s.includes(',')){s=s.replace(/\./g,'').replace(',','.')}else if(/^\d{1,3}(\.\d{3})+$/.test(s)){s=s.replace(/\./g,'')}const n=parseFloat(s);return isFinite(n)?n:0}
const r3=v=>Math.round(v*1000)/1000;
const fm=(v,d)=>{v=+v||0;return v.toLocaleString('vi-VN',{maximumFractionDigits:d==null?(Math.abs(v)<100?2:0):d})};
const today=()=>{const d=new Date(Date.now()+7*36e5);return d.toISOString().slice(0,10)};
const dmy=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+(s.slice(0,4)!==today().slice(0,4)?'/'+s.slice(0,4):''):'';
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const noAcc=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
/* v125: hộp xác nhận trong trang (thay confirm – một số trình duyệt/khung app chặn confirm nên không lưu được) */
function ask(m){return new Promise(res=>{const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:18px';
  o.innerHTML=`<div style="background:var(--card,#fff);color:var(--fg,#111);border-radius:16px;padding:18px;max-width:420px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.3)"><div style="font-size:16px;font-weight:600;line-height:1.45;margin-bottom:14px;white-space:pre-wrap">${esc(m)}</div><div style="display:flex;gap:10px"><button class="btn block" data-a="0" style="flex:1">Hủy</button><button class="btn block pri" data-a="1" style="flex:1">Đồng ý</button></div></div>`;
  const done=v=>{o.remove();res(v)};o.querySelector('[data-a="0"]').onclick=()=>done(false);o.querySelector('[data-a="1"]').onclick=()=>done(true);document.body.appendChild(o)})}
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}

const KIND={
  tdk:{n:'Tồn đầu kỳ kho thuê',s:'Nhập từ bảng kê kho lạnh',c:'#5b6b7a'},
  nvl:{n:'Nhập nguyên liệu',s:'Mía, dứa, khoai… mua về',c:'#1f8a52'},
  sx:{n:'Sản xuất',s:'Nguyên liệu → bán thành phẩm',c:'#1b6aa5'},
  dg:{n:'Đóng gói',s:'Hôm nay · Kho NM · Kho đông thuê · đóng lại',c:'#0e7c86'},
  xuat:{n:'Xuất hàng',s:'Bán tại NM · Kho HN · Kho đông thuê · Về NM',c:'#b85a12'},
  dgl:{n:'Đóng gói lại',s:'Lấy từ kho đông về đóng',c:'#6b4fa3'}};
const KORDER=['nvl','sx','dg','xuat'];
/* v120: Xưởng chuối – 4 công đoạn ủ rấm */
Object.assign(KIND,{
  cnx:{n:'Nhập chuối xanh',s:'Vào kho 1 · NCC, loại chuối, thùng, giá',c:'#1f8a52'},
  cvu:{n:'Vào phòng ủ',s:'Lô xanh (kho 1) → kho ủ 2/4/5/6',c:'#1b6aa5'},
  cloc:{n:'Lọc lựa',s:'Lấy từ các kho ủ về kho 3 · 1 phiếu chung Winmart + khách khác',c:'#0e7c86'},
  cxuat:{n:'Xuất hàng',s:'Tích hàng xuất · bốc 80.000 đ/tấn',c:'#b85a12'}});
const CORDER=['cnx','cvu','cloc','cxuat'];
const kOrd=k=>CORDER.includes(k)?CORDER.indexOf(k)+1:KORDER.indexOf(k)+1;
const isCh=l=>CORDER.includes(l.kind);
const DEST={hn:'Kho Hà Nội',dong:'Kho đông thuê',thue:'Kho đông thuê',mau:'Hàng mẫu',ban:'Bán tại nhà máy',nm:'Về kho đông NM'};
/* v157: danh mục kho + kho đông thuê theo lần gửi */
const KHO0=[{id:'nm',n:'Kho đông nhà máy',t:'own',luu:0,boc:0,vc:0},{id:'kdt',n:'Kho đông thuê ngoài',t:'thue',luu:14500,boc:45000,vc:500},{id:'hn',n:'Kho Hà Nội',t:'ban',luu:0,boc:0,vc:1000}];
const khoL=()=>{const c=(typeof S!=='undefined'&&S.cfg&&S.cfg.kho)||null;return c&&c.length?c:KHO0};
const khoX=id=>khoL().find(k=>k.id===id)||KHO0.find(k=>k.id===id)||{id,n:id,t:'thue',luu:0,boc:0,vc:0};
const thues=()=>khoL().filter(k=>k.t==='thue');
try{document.head.insertAdjacentHTML('beforeend','<style>.sl{display:flex;gap:6px;overflow-x:auto;background:var(--sunk,#E3EAF2);border-radius:14px;padding:4px;scrollbar-width:none}.sl::-webkit-scrollbar{display:none}.sl button{flex:1 0 auto;white-space:nowrap;padding:9px 11px;border-radius:11px;border:0;background:transparent;font:inherit;font-weight:700;font-size:14px;color:var(--muted,#3B4A5C);position:relative;cursor:pointer}.sl button.on{background:var(--card,#fff);color:var(--blue,#1B69A3);box-shadow:0 1px 4px rgba(0,0,0,.12)}.sl .bd{position:absolute;top:-4px;right:-2px;background:#E03E3E;color:#fff;font-size:11px;border-radius:9px;padding:0 6px;line-height:16px}</style>')}catch(e){}
const MAT0={mia:1,duam:1,duaquajbo:1};const isMat=it=>it&&(it.mat!=null?!!it.mat:!!MAT0[it.id]);
const dDiff=(a,b)=>Math.round((new Date(b+'T00:00:00Z')-new Date(a+'T00:00:00Z'))/864e5);
const gsU=G=>G.t==='tp'?G.g/1000:(G.w>0?G.w:1);
const gsLbl=G=>G.t==='tp'?'Gói '+packLabel(G.g):(G.w>0?'Bịch '+fm(G.w)+' kg':'BTP rời (kg)');
/* chi phí của n đơn vị lấy ra khỏi lần gửi G vào ngày d (tính cả ngày gửi và ngày lấy) */
function gsCost(G,n,d){const r=G.rate||khoX(G.kho),kg=n*gsU(G),t=kg/1000,f0=G.fd||G.date,inb=f0<=G.date?1:0,days=Math.max(1,dDiff(f0,d)+1);const o={kg,days,vcIn:inb*kg*num(r.vc),bocIn:inb*t*num(r.boc),luu:t*num(r.luu)*days,bocOut:t*num(r.boc),vcOut:kg*num(r.vc)};o.tot=o.vcIn+o.bocIn+o.luu+o.bocOut+o.vcOut;o.acc=o.vcIn+o.bocIn+o.luu;return o}
/* v158: phần phí của 1 tranche n đơn vị (gửi G.date, lấy dOut; null = còn trong kho) phát sinh trong kỳ [a,b], tính đến hôm nay */
function gsPart(G,n,dOut,a,b){const r=G.rate||khoX(G.kho),t=n*gsU(G)/1000,T=today(),f0=G.fd||G.date,s=f0>a?f0:a,e=[dOut||T,b,T].sort()[0],o={vc:0,boc:0,luu:0};
  if(e>=s)o.luu=t*num(r.luu)*(dDiff(s,e)+1);if(G.date>=a&&G.date<=b&&f0<=G.date){o.vc+=t*1000*num(r.vc);o.boc+=t*num(r.boc)}if(dOut&&dOut>=a&&dOut<=b){o.vc+=t*1000*num(r.vc);o.boc+=t*num(r.boc)}o.kl=o.boc+o.luu;o.tot=o.kl+o.vc;return o}
function gsAccr(G,a,b){const A={vc:0,boc:0,luu:0,kl:0,tot:0},add=o=>{for(const k in A)A[k]+=o[k]};for(const e of G.out)add(gsPart(G,e.n,e.date,a,b));if(G.n>1e-9)add(gsPart(G,G.n,null,a,b));return A}

/* Định mức ban đầu: tính từ file "GIÁ THÀNH CHUNG NĂM 2026.xlsx" ngày 11/11/2026 (Quản lý sửa ở tab Định mức) */
const DM0={tl:0,cong100:0,rate:180000,baoBi:0,dienGa:0,kh:500,thung:1000,guiKho:0};
const DEFAULT_CFG={v:5,gioCong:8,
  /* Nguyên liệu (gộp): mọi loại dứa đều là "Dứa" */
  nvls:[{id:'mia',name:'Mía'},{id:'dua',name:'Dứa'},{id:'sau',name:'Sấu'},{id:'ksq',name:'Khoai sọ'},{id:'kmo',name:'Khoai môn'},{id:'docm',name:'Dọc mùng'},{id:'bo',name:'Bơ'},{id:'xoai',name:'Xoài'},{id:'mcau',name:'Mãng cầu'},{id:'cleo',name:'Chanh leo'},{id:'daut',name:'Dâu tây'},{id:'ot',name:'Ớt'},{id:'san',name:'Sắn'},{id:'chuoi',name:'Chuối tây'},{id:'csen',name:'Củ sen'},{id:'ctu',name:'Củ từ'}],
  /* Thành phẩm: mỗi dòng gắn 1 nguyên liệu, định mức + quy cách riêng (theo file Giá thành chung) */
  items:[
    {id:'mia',name:'Mía',nvl:'mia',bich:false,packs:[[300,'g']],dm:{tl:34.6,cong100:6.21,rate:180000,baoBi:817,dienGa:1000,kh:500,thung:1000,guiKho:0},src:'41 mẻ 01/10–10/11/2026'},
    {id:'duam',name:'Dứa mát',nvl:'dua',bich:false,packs:[[250,'g']],dm:{tl:44.0,cong100:5.95,rate:180000,baoBi:915,dienGa:1136,kh:500,thung:1000,guiKho:0},src:'43 mẻ 01/10–02/11/2026'},
    {id:'duanc',name:'Dứa nguyên chất 1,5kg',nvl:'dua',bich:true,packs:[[1.5,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'sau',name:'Sấu',nvl:'sau',bich:true,packs:[[300,'g'],[500,'g'],[1,'kg']],dm:{tl:0,cong100:0.93,rate:180000,baoBi:0,dienGa:200,kh:500,thung:1000,guiKho:4440},src:'công khoán 1.667 đ/kg TP; chưa đủ số liệu tỷ lệ'},
    {id:'ksq',name:'Khoai sọ',nvl:'ksq',bich:true,packs:[[300,'g'],[1,'kg']],dm:{tl:57.5,cong100:3.58,rate:180000,baoBi:1482,dienGa:870,kh:500,thung:1000,guiKho:2700},src:'16 mẻ năm 2026'},
    {id:'kmo',name:'Khoai môn',nvl:'kmo',bich:true,packs:[[250,'g'],[1,'kg']],dm:{tl:72.4,cong100:2.53,rate:160000,baoBi:1482,dienGa:691,kh:500,thung:1000,guiKho:2700},src:'6 mẻ năm 2026'},
    {id:'docm',name:'Dọc mùng',nvl:'docm',bich:true,packs:[[200,'g'],[1,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'bo',name:'Bơ',nvl:'bo',bich:true,packs:[[1,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'xoai',name:'Xoài',nvl:'xoai',bich:true,packs:[[1,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'mcau',name:'Mãng cầu',nvl:'mcau',bich:true,packs:[[1,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'cleo',name:'Chanh leo',nvl:'cleo',bich:true,packs:[[400,'g'],[600,'g']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'daut',name:'Dâu tây',nvl:'daut',bich:true,packs:[[900,'g'],[1,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'ot',name:'Ớt',nvl:'ot',bich:true,packs:[[100,'g'],[1,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'san',name:'Sắn',nvl:'san',bich:true,packs:[[250,'g'],[400,'g'],[1,'kg']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'csen',name:'Củ sen',nvl:'csen',packs:[[200,'g']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'ctu',name:'Củ từ',nvl:'ctu',packs:[[250,'g']],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'},
    {id:'chuoit',name:'Chuối tây đông lạnh',nvl:'chuoi',bich:true,packs:[],dm:Object.assign({},DM0),src:'chưa có định mức – Quản lý nhập'}],
  /* Nhà cung cấp: file "Danh sách nhà cung cấp" (11/11/2026). code = mã MISA; lot = 3 chữ dùng sinh số lô */
  ncc:[['001082047648','Lê Bá Quỳnh'],['001087041827','Trần văn Đặng'],['001161024959','Phùng Thị Dung'],['001168041185','Lê Thị Thu Hường'],['010086006385','Lý Seo Vư'],['014181006674','Phạm Thị Thúy'],['017093005472','Nguyễn Văn Chung','NVC'],['033182003306','Trần Thị Xoa'],['033191012442','Nguyễn Thị Mơ'],['035078011048','Trần Văn Hùng'],['037301001464','Đinh Thị Nhật Lệ','NLE'],['NCC00001','Dương Chi Chi'],['NCC 0010','Nguyễn Văn Ca'],['NCC 002','E Thoa Daklak'],['NCC 003','E Định Daklak'],['NCC 008','E Thiêm'],['NCC 014','A Châu'],['NCC 015','Trần Văn Ninh']].map(x=>({code:x[0],name:x[1],lot:x[2]||''})),
  xe:['28A-30735','28H-00259','30B-80630']};
/* v120: cấu hình xưởng chuối (lưu ở mcfg/main.ch). marks: ngày thứ mấy lọc cho đâu */
const CH0={rooms:6,rl:[2,4,5,6],caps:{2:5000,4:5000,5:5000,6:5000},users:['Nguyễn Thị Như Nhung','Phan Xuân Tùng'],approvers:['Phan Xuân Tùng'],
  types:{tieu:{name:'Chuối tiêu',days:3,ram:3,thung:16,yield:88,marks:{2:'Win',3:'Khách khác'},cong100:0},tay:{name:'Chuối tây',days:2,ram:2,kho:6,lag:1,thung:15,yield:88,marks:{1:'Khách khác'},cong100:0}},
  dm:{rate:180000,khac:0,naiY:100,boc:80000,bocNX:1020000,lai:300000,dau:{hd:3800,in:2600,is:3600},vt:{phen:34260,xv:564.6,xd:1196.2,tui:1714.7,clo:0}},
  prods:[
    {id:'tkg',t:'tieu',gr:'B',name:'Chuối tiêu kg',u:'kg',kg:1},
    {id:'tplus',t:'tieu',gr:'A',name:'Chuối tiêu Plus',u:'gói',kg:0.842},
    {id:'tmini',t:'tieu',gr:'A',name:'Chuối tiêu Mini',u:'gói',kg:0.64},
    {id:'t350',t:'tieu',gr:'A',name:'Chuối tiêu Pack 350g',u:'gói',kg:0.38},
    {id:'tck',t:'tieu',gr:'A',name:'Quả Circle K',u:'quả',kg:0.17},
    {id:'twin',t:'tieu',gr:'A',name:'Winmart',u:'kg',kg:1,g:'win'},
    {id:'tgop',t:'tieu',gr:'A',name:'GO Plus',u:'gói',kg:0.842},
    {id:'tgom',t:'tieu',gr:'A',name:'GO Mini',u:'gói',kg:0.64},
    {id:'tbep',t:'tieu',gr:'B',name:'Quả bếp trường (kg – mã cũ)',u:'kg',kg:1,active:false},
    {id:'tbepq',t:'tieu',gr:'B',name:'Quả bếp trường',u:'quả',kg:0.11,khOnly:1},
    {id:'ykg',t:'tay',name:'Chuối tây kg',u:'kg',kg:1},
    {id:'yplus',t:'tay',name:'Chuối tây Plus',u:'gói',kg:0.762},
    {id:'ymini',t:'tay',name:'Chuối tây Mini',u:'gói',kg:0.593},
    {id:'ybep',t:'tay',name:'Quả loại bếp bánh',u:'kg',kg:1},
    {id:'tnai',t:'tieu',gr:'N',name:'Chuối tiêu nải',u:'kg',kg:1,nai:1},
    {id:'ynai',t:'tay',name:'Chuối tây nải',u:'kg',kg:1,nai:1}],khs:[]};
const CDEST={nai:'Nải (kho 1)',all:'Winmart + khách khác',win:'Winmart',khac:'Khách khác',wg:'Win / GO',hn:'Hà Nội'};
const CDEST_NEW=[['win','Winmart'],['khac','Khách khác']];
const CXD={win:'Winmart',go:'GO',hn:'Hà Nội',ck:'Circle K',bep:'Bếp trường / bếp bánh',khac:'Khách khác',multi:'Nhiều nhóm'};
/* v136: xuất hàng theo xe – chọn xe trước, tích nhóm hàng đi theo xe */
const XG=[['win','🛒 Winmart'],['go','🟦 GO'],['ck','🏪 Circle K'],['bep','🍳 Bếp trường'],['hn','🏙️ Hà Nội / khách khác']];
const XGN={win:'Winmart',go:'GO',ck:'Circle K',bep:'Bếp trường',hn:'Hà Nội / khách khác'};

const S={db:null,user:null,uid:null,owner:false,staff:null,cfg:null,logs:[],plans:{},reqs:[],tab:'home',form:null,names:{},ui:{lp:'7',gtFrom:null,gtTo:null,ncDate:null,dmItem:'mia',xw:null},ready:false};
const cfg=()=>(S.cfg&&S.cfg.v>=2)?S.cfg:DEFAULT_CFG; /* cấu hình cũ v1 → dùng mặc định v2 tới khi Quản lý mở app (tự nâng) */
const items=()=>cfg().items.filter(i=>i.active!==false);
const tpId=id=>id==='dua'||id==='duaq'?'duam':id; /* phiếu cũ v115 */
const itemOf=id=>cfg().items.find(i=>i.id===tpId(id))||{id,name:id||'?',packs:[],dm:{}};
const nvls=()=>(cfg().nvls||[]).filter(n=>n.active!==false);
const nvlOf=id=>(cfg().nvls||[]).find(n=>n.id===id)||{id,name:id||'?'};
const nvlId=l=>l.nvl||(l.item==='duaq'?'dua':l.item); /* phiếu nhập NVL / sản xuất cũ dùng item */
const tpsOfNvl=n=>items().filter(i=>i.nvl===n);
const sxMgr=()=>!!(S.staff&&S.staff.active!==false&&S.staff.role==='sx'&&S.cfg&&(S.cfg.mgrs||[]).includes(S.uid));/* v160: nhân viên sx được Quản lý bật 'Như Quản lý' */
const role=()=>S.owner?'admin':sxMgr()?'admin':(S.staff&&S.staff.active!==false?S.staff.role:null);
const isAdmin=()=>role()==='admin';
const canUse=()=>role()==='admin'||role()==='sx';
const liveLogs=()=>S.logs.filter(l=>!l.deleted);
const chc=()=>{const c=(S.cfg&&S.cfg.ch)||{};return Object.assign({},CH0,c,c.v132?{}:{rooms:CH0.rooms,rl:CH0.rl,caps:CH0.caps},{types:(()=>{const T=Object.assign({},CH0.types,c.types||{});if(!c.v125)for(const k of Object.keys(CH0.types))T[k]=Object.assign({},T[k],{marks:CH0.types[k].marks,thung:CH0.types[k].thung,days:CH0.types[k].days});if(!c.v141&&T.tieu)T.tieu=Object.assign({},T.tieu,{days:3,ram:3,marks:{2:'Win',3:'Khách khác'}});if(!c.v142&&T.tay)T.tay=Object.assign({},T.tay,{days:1,ram:1,kho:6,marks:{1:'Khách khác'}});/* v152: chuối tây rấm 2 ngày, lọc N1 (trước xuất 1 ngày), xuất N2 */if(!c.v152&&T.tay)T.tay=Object.assign({},T.tay,{days:2,ram:2,kho:6,lag:1,marks:{1:'Khách khác'}});return T})(),dm:Object.assign({},CH0.dm,c.dm||{})},{prods:addNai(c.v134?(c.prods||CH0.prods):migP134(c.prods||CH0.prods),c),khs:khSeed(c.khs,c)})};
/* v134: Circle K tính theo quả 0,17 kg/quả; quả bếp trường 2 định mức: theo kg và theo quả 0,11 kg/quả */
/* v162: ô nhập kg mặc định, bấm gói/quả để nhập theo ĐVT – lưu vẫn theo ĐVT sản phẩm (q), kg = q × kg/ĐVT */
const uMode=(f,p)=>(p.u&&p.u!=='kg'&&(f.um||{})[p.id]==='u')?'u':'kg';
const uShow=(f,p,q)=>{if(q===''||q==null)return '';if(uMode(f,p)==='u'||!p.u||p.u==='kg')return String(q);const k=Math.round(num(q)*(p.kg||1)*10)/10;return k?String(k).replace('.',','):''};
const uToQ=(f,p,v)=>(uMode(f,p)==='u'||!p.u||p.u==='kg')?v:(String(v).trim()===''?'':String(q4(num(v)/(p.kg||1))).replace('.',','));
const uTog=(f,p)=>p.u&&p.u!=='kg'?`<span class="utg" data-um="${esc(p.id)}">${[['kg','kg'],['u',p.u]].map(([m,l])=>`<b class="${m===uMode(f,p)?'on':''}" data-umv="${m}">${esc(l)}</b>`).join('')}</span>`:'';
const uHint=(f,p,q)=>p.u&&p.u!=='kg'&&num(q)?(uMode(f,p)==='kg'?'≈ '+fm(num(q),1)+' '+p.u:fm(num(q),1)+' '+p.u+' = '+fm(r3(num(q)*(p.kg||1)),1)+' kg'):'';
const uCss=()=>'<style>.utg{display:inline-flex;border:1.5px solid var(--accent);border-radius:7px;overflow:hidden;margin-right:6px;flex:none;align-self:center}.utg b{padding:5px 8px;font-size:12.5px;color:var(--accent);cursor:pointer;user-select:none}.utg b.on{background:var(--accent);color:#fff}</style>';
function bindU(f){$$('[data-um] [data-umv]').forEach(b=>b.onclick=e=>{e.stopPropagation();f.um=f.um||{};f.um[b.parentNode.dataset.um]=b.dataset.umv;render()})}
/* v162: ③ Lọc lựa chung tây + tiêu (1 lần nhập) + lọc nải thẳng từ chuối xanh kho 1. Lưu tách phiếu theo loại chuối (mẻ ủ) và phiếu nải (src:'kho1') để giá thành vẫn tính riêng */
function naiPlan(d,t){const giao=addDays(d,lagT(t,'khac')),P=S.plans[giao],rows=[];for(const p of prods(t))if(p.nai){const q=num(((P||{}).q||{})[p.id]);if(q)rows.push({p,q,kg:r3(q*(p.kg||1))})}const kg=r3(rows.reduce((s,x)=>s+x.kg,0));return {giao,rows,kg,need:Math.round(kg/naiY())}}
const gLots=(C,t,d)=>(C.lots.get(t)||[]).filter(x=>x.left>0.05&&x.date<=d);
function locBody(f,C){const T=chc().types,TY=Object.keys(T);f.gk=f.gk||{};f.lkL=f.lkL||[];const PKL=planKhLoc(f.date);f.hongT=f.hongT||{};f.um=f.um||{};const B=openBats(C).filter(b=>b.date<=f.date);
  const chipT=t=>`<span class="chip ${t==='tay'?'':'w'}" style="margin-right:4px">${t==='tieu'?'Tiêu':t==='tay'?'Tây':esc(tName(t))}</span>`;
  let sg='',need=0;for(const t of TY){const sl=sugLoc(f.date,t,'all');if(sl.rows.length){need+=sl.need;sg+=`<tr><td colspan="2" style="background:var(--sunk);font-weight:800;color:#6b4fa3">${esc(tName(t))} – xuất xưởng ${dmy(sl.giao)} <span class="tiny muted">(${fm(sl.kg,1)} kg TP · lấy ra ${fm(sl.need)} kg)</span></td></tr>`+sl.rows.map(r=>`<tr><td>${esc(r.p.name)}${r.g==='win'?' <span class="tiny muted">(Win, xuất sáng mai)</span>':''}</td><td>${qU(r.p,r.q)}</td></tr>`).join('')}
    const np=naiPlan(f.date,t);if(np.rows.length){need+=np.need;sg+=`<tr><td colspan="2" style="background:var(--sunk);font-weight:800;color:#6b4fa3">Nải ${esc(tName(t).replace('Chuối ','').toLowerCase())} từ kho 1 – xuất xưởng ${dmy(np.giao)} <span class="tiny muted">(lấy ra ${fm(np.need)} kg)</span></td></tr>`+np.rows.map(r=>`<tr><td>${esc(r.p.name)}</td><td>${qU(r.p,r.q)}</td></tr>`).join('')}}
  const slBox=`<div class="card" style="margin-bottom:12px;border:2px solid #6b4fa3"><div style="font-weight:800;color:#6b4fa3">⓪ Đề xuất lọc theo kế hoạch – ngày ${dmy(f.date)}</div>${sg?`<table class="gt">${sg}<tr><td><b>Chuối cần lấy ra lọc</b> <span class="tiny muted">mẻ ÷ ${TY.map(t=>fm(yieldOf(t)*100,1)+'%').join('/')}, nải ÷ ${fm(naiY()*100,1)}%</span></td><td><b style="font-size:17px">${fm(need)} kg</b></td></tr></table><button class="btn block" id="slFill" style="margin-top:8px">Điền theo đề xuất (mẻ cũ, lô cũ trước)</button>`:`<div class="tiny muted" style="margin-top:4px">Chưa có kế hoạch cho các ngày xuất xưởng tương ứng – vào ⓪ Kế hoạch để nhập.</div>`}</div>`;
  const rq=TY.map(t=>{const lp=locPlan(f.date,t,'all');return reqBox(Object.assign({},f,{loai:t,dest:'all'}),lp).replace(/id="rqSend(2?)"/g,`id="rqSend$1_${t}" data-rqt="${t}"`).replace('id="rqNote"',`id="rqNote_${t}"`)}).join('');
  const bRows=B.map(b=>{const s=batStat(b);return `<div class="row"><div class="grow"><div class="t">${chipT(b.loai)}${esc(b.code)} · kho ${khoOf(b,f.date)} ${s.tag}</div><div class="s">vào ${dmy(b.date)} · còn ${fm(b.left)} kg${abTxt(b)}</div></div><button class="lnk" style="color:var(--accent)" data-all="${esc(b.id)}" data-v="${b.left}">Hết</button><input class="xq" data-tk="${esc(b.id)}" value="${esc(f.tk[b.id]??'')}" inputmode="decimal" placeholder="kg"></div>`}).join('');
  const L=TY.flatMap(t=>gLots(C,t,f.date)).sort((a,b)=>a.date.localeCompare(b.date));
  const lRows=L.map(x=>`<div class="row"><div class="grow"><div class="t">${chipT(x.loai)}${esc(x.lot)}${x.gr?' <span class="chip '+(x.gr==='A'?'g':'w')+'">Loại '+x.gr+'</span>':''}</div><div class="s">${esc(x.ncc||'')} · về ${dmy(x.date)} · còn ${fm(x.left)} kg</div></div><button class="lnk" style="color:var(--accent)" data-gall="${esc(x.id)}" data-v="${x.left}">Hết</button><input class="xq" data-gk="${esc(x.id)}" value="${esc(f.gk[x.id]??'')}" inputmode="decimal" placeholder="kg"></div>`).join('');
  const US=usedP();let hid=0;const pr=p=>(!f.allP&&!US.has(p.id)&&!num(f.o[p.id]))?(hid++,''):`<div class="row"><div class="grow"><div class="t">${chipT(p.t)}${esc(p.name)}</div><div class="s">${p.u==='kg'?(p.nai?'từ kho 1':'theo kg'):String(p.kg).replace('.',',')+' kg/'+esc(p.u)}${p.note?' · <b>'+esc(p.note)+'</b>':''}</div><div class="s" data-kgo="${esc(p.id)}" style="color:#1f7a45;font-weight:700"></div></div>${uTog(f,p)}<input class="xq" data-oo="${esc(p.id)}" value="${esc(uShow(f,p,f.o[p.id]??''))}" inputmode="decimal" placeholder="${uMode(f,p)==='u'?esc(p.u):'kg'}"></div>`;
  const head=(t,k)=>`<div class="row" style="background:var(--sunk)"><div class="grow t" style="color:var(--accent)">${t}</div><div class="num" ${k?'data-grs="'+k+'"':''} style="font-weight:800"></div></div>`;
  let res='';for(const t of TY){const P=prods(t).filter(p=>!p.nai);if(AB(t)){for(const g of ['A','B']){const G=P.filter(p=>grOf(p)===g);if(G.length)res+=head(esc(tName(t))+' – loại '+g,t+'|'+g)+G.map(pr).join('')}}else if(P.length)res+=head(esc(tName(t)),t)+P.map(pr).join('');
    res+=`<div class="row"><div class="grow"><div class="t" style="color:var(--bad)">Loại / hỏng ${esc(tName(t).toLowerCase())} (kg)</div><div class="s">phần hỏng của mẻ ủ ${esc(tName(t).toLowerCase())}</div></div><input class="xq" data-hg="${t}" value="${esc(f.hongT[t]??'')}" inputmode="decimal" placeholder="kg"></div>`}
  const NA=prods().filter(p=>p.nai);if(NA.length)res+=head('Nải – từ kho 1 (không ủ)','nai')+NA.map(pr).join('')+`<div class="row"><div class="grow"><div class="t" style="color:var(--bad)">Hỏng nải</div><div class="s">tự tính = kg lấy từ kho 1 − nải đạt</div></div><div class="num" id="hnSum" style="font-weight:700;color:var(--bad)"></div></div>`;
  return `${uCss()}${slBox}${rq}
   <div class="sec">Lấy từ mẻ đã ủ (tiêu + tây) – gõ kg lấy ra</div><div class="group">${bRows||'<div class="empty">Không có mẻ đang ủ.</div>'}${B.length?'<div class="row" style="background:var(--sunk)"><div class="grow t">Tổng lấy từ mẻ</div><div class="num" id="tkSum" style="font-weight:800;font-size:17px">0 kg</div></div>':''}</div>
   <div class="sec">Lấy từ Kho 1 – chuối xanh (lọc nải, không ủ)</div><div class="group">${lRows||'<div class="empty">Kho 1 không còn chuối xanh.</div>'}${L.length?'<div class="row" style="background:var(--sunk)"><div class="grow t">Tổng lấy từ kho 1</div><div class="num" id="gkSum" style="font-weight:800;font-size:17px">0 kg</div></div>':''}</div>
   ${khCards(f,f.lkL,{title:'Kết quả lọc theo khách',ref:(n,p)=>{const r=PKL.filter(x=>x.n===n&&x.p===p);return r.length?r.reduce((s,x)=>s+x.kg,0):null},note:'Số kế hoạch từng khách (KH) lấy từ kế hoạch sản xuất của ngày xuất tương ứng. Bấm "Điền theo đề xuất" để điền sẵn = kế hoạch, rồi sửa theo thực tế lọc được.'})}
   <div class="sec">Khách lẻ / khác (theo mã) – đơn vị mặc định kg</div><div class="group">${res}
    ${hid||f.allP?`<div class="row tap" id="oAll" style="justify-content:center;color:var(--accent);font-weight:700">${f.allP?'▴ Ẩn các mã không dùng':'▾ Hiện tất cả mã (thêm '+hid+' mã ít dùng)'}</div>`:''}
    <div class="row" style="background:var(--sunk)"><div class="grow t">Tổng thành phẩm (khách + lẻ, kg)</div><div class="num" id="okSum" style="font-weight:800;font-size:17px">0 kg</div></div>
    <div class="row" style="background:var(--sunk)"><div class="grow t">Tổng thành phẩm + hỏng</div><div class="num" id="allSum" style="font-weight:800;font-size:17px">0 kg</div></div></div><div class="auto" id="calcBox"></div>
   <div class="tiny muted" style="margin:-6px 4px 10px">Khi lưu, app tách thành phiếu riêng theo loại chuối (mẻ ủ tiêu, mẻ ủ tây) và phiếu nải kho 1 – kết quả, hỏng chia đúng mẻ/lô, giá thành tính riêng.</div>`}
/* v163: kết quả lọc = theo khách (f.lkL, kg) + khách lẻ/khác (f.o, theo ĐVT) */
function locMerged(f){const o={};for(const [k,v] of Object.entries(f.o||{}))if(num(v))o[k]=num(v);for(const x of f.lkL||[]){const p=prodOf(x.p);o[x.p]=(o[x.p]||0)+num(x.kg)/(p.kg||1)}for(const k of Object.keys(o))o[k]=q4(o[k]);return o}
function planKhLoc(d){const L=[];for(const g of [d,addDays(d,1)])for(const x of (S.plans[g]||{}).kh||[])if(addDays(d,lagOf(prodOf(x.p)))===g)L.push({n:x.n,k:x.k||'',p:x.p,kg:num(x.kg),g});return L}
function locParts(f,C){const TY=Object.keys(chc().types),o={};for(const t of TY){const tk=Object.entries(f.tk||{}).filter(([b,v])=>num(v)&&(C.bat.get(b)||{}).loai===t),gk=Object.entries(f.gk||{}).filter(([id,v])=>num(v)&&(C.lotById.get(id)||{}).loai===t);
    const outs=Object.entries(locMerged(f)).map(([p,v])=>[prodOf(p),num(v)]).filter(([p,q])=>q&&p.t===t);const ok=r3(outs.filter(([p])=>!p.nai).reduce((s,[p,q])=>s+q*(p.kg||1),0)),okN=r3(outs.filter(([p])=>p.nai).reduce((s,[p,q])=>s+q*(p.kg||1),0));
    const a=r3(tk.reduce((s,[,v])=>s+num(v),0)),aN=r3(gk.reduce((s,[,v])=>s+num(v),0));o[t]={tk,gk,outs,ok,okN,a,aN,h:num((f.hongT||{})[t]),hN:Math.max(0,r3(aN-okN))}}return o}
function locCalc(f){const C=calcCh(),P=locParts(f,C);let ok=0,h=0,lines=[];const gs=$('#gkSum');if(gs)gs.textContent=fm(r3(Object.values(f.gk||{}).reduce((s,v)=>s+num(v),0)),1)+' kg';
  for(const [t,x] of Object.entries(P)){ok+=x.ok+x.okN;h+=x.h+x.hN;const sl=sugLoc(f.date,t,'all');if(x.a||x.ok){const d=r3(x.a-x.ok-x.h);lines.push(`<b>${esc(tName(t))}</b>: lấy ${fm(x.a)} kg · đạt ${fm(x.ok,1)} kg${x.a?' ('+fm(x.ok/x.a*100,1)+'%)':''} · hỏng ${fm(x.h)} kg${sl.rows.length?' · KH '+fm(sl.kg,1)+' kg <b style="color:'+(x.ok>=sl.kg*0.98?'#1f7a45':'var(--bad)')+'">('+(x.ok-sl.kg>0?'+':'')+fm(x.ok-sl.kg,1)+')</b>':''}${Math.abs(d)>0.05?' · chênh <b style="color:'+(Math.abs(d)>x.a*0.03?'var(--bad)':'inherit')+'">'+fm(d,1)+' kg</b>':''}`)}
    if(x.aN||x.okN){const np=naiPlan(f.date,t);lines.push(`<b>Nải ${esc(tName(t).replace('Chuối ','').toLowerCase())}</b>: lấy từ kho 1: ${fm(x.aN)} kg · đạt ${fm(x.okN,1)} kg${x.aN?' ('+fm(x.okN/x.aN*100,1)+'%)':''} · hỏng ${fm(x.hN,1)} kg${np.rows.length?' · KH '+fm(np.kg,1)+' kg':''}`)}}
  const hn=$('#hnSum');if(hn)hn.textContent=fm(r3(Object.values(P).reduce((s,x)=>s+x.hN,0)),1)+' kg';
  $('#okSum').textContent=fm(r3(ok),1)+' kg';$('#allSum').textContent=fm(r3(ok+h),1)+' kg';
  $$('[data-grs]').forEach(e=>{const [t,g]=e.dataset.grs.split('|');const k=r3(Object.entries(locMerged(f)).reduce((s,[id,q])=>{const p=prodOf(id);return s+((t==='nai'?p.nai:(p.t===t&&!p.nai&&(!g||grOf(p)===g)))?num(q)*(p.kg||1):0)},0));e.textContent=k?fm(k,1)+' kg':''});
  $('#calcBox').innerHTML=lines.join('<br>')||'Gõ kg lấy từ mẻ / lô kho 1, rồi gõ kết quả lọc.'}
function locFill(f){const C=calcCh();f.o={};f.tk={};f.gk={};f.lkL=planKhLoc(f.date).map(x=>({n:x.n,k:x.k,p:x.p,kg:x.kg}));const kq=pid=>(f.lkL||[]).filter(x=>x.p===pid).reduce((s,x)=>s+num(x.kg),0)/(prodOf(pid).kg||1);let miss=[];
  for(const t of Object.keys(chc().types)){const sl=sugLoc(f.date,t,'all'),lp=locPlan(f.date,t,'all');for(const x of sl.rows){const r=q4(num(f.o[x.p.id])+x.q-kq(x.p.id));f.o[x.p.id]=r>0?String(r).replace('.',','):''}let need=sl.need;
    const put=(arr,lim)=>{for(const b of arr){if(need<=0.05||lim<=0.05)break;const tt=Math.min(b.left,need,lim);f.tk[b.id]=String(r3(num(f.tk[b.id])+tt)).replace('.',',');need=r3(need-tt);lim=r3(lim-tt)}};
    if(sl.rows.length){if(lp.due.length){put(lp.due,Infinity);const rq=reqFor(f.date,t,'all','rut');if(need>0.05&&rq&&rq.status==='ok')put(lp.nxt,num(rq.kg))}else put(openBats(C,t).filter(b=>b.date<=f.date),Infinity);if(need>0.05)miss.push(tName(t)+' thiếu '+fm(need)+' kg ở mẻ đến hạn')}
    const np=naiPlan(f.date,t);for(const x of np.rows){const r=q4(num(f.o[x.p.id])+x.q-kq(x.p.id));f.o[x.p.id]=r>0?String(r).replace('.',','):''}let nn=np.need;for(const x of gLots(C,t,f.date)){if(nn<=0.05)break;const tt=Math.min(x.left,nn);f.gk[x.id]=String(r3(tt)).replace('.',',');nn=r3(nn-tt)}if(nn>0.05)miss.push('nải '+tName(t).toLowerCase()+' thiếu '+fm(nn)+' kg chuối xanh kho 1')}
  render();if(miss.length)ask('⚠️ CHƯA ĐỦ HÀNG THEO ĐỀ XUẤT\n'+miss.join('\n')+'\nMẻ thiếu: gửi lệnh RÚT (nếu có mẻ kế) hoặc báo quản lý xưởng.');else toast('Đã điền theo đề xuất – sửa lại theo thực tế lọc được')}
function bindLoc(f){$$('[data-gk]').forEach(el=>el.oninput=()=>{f.gk[el.dataset.gk]=el.value;updCh()});
  $$('[data-gall]').forEach(b=>b.onclick=()=>{const v=String(r3(+b.dataset.v)).replace('.',',');f.gk[b.dataset.gall]=v;const e=$(`[data-gk="${b.dataset.gall}"]`);if(e)e.value=v;updCh()});
  $$('[data-hg]').forEach(el=>el.oninput=()=>{f.hongT[el.dataset.hg]=el.value;updCh()});
  $$('[data-oo]').forEach(el=>el.oninput=()=>{const p=prodOf(el.dataset.oo);f.o[p.id]=uToQ(f,p,el.value);updCh()});
  bindKh(f,f.lkL,()=>updCh());
  $$('[data-rqt]').forEach(b=>b.onclick=()=>{const t=b.dataset.rqt;sendReq(Object.assign({},f,{loai:t,dest:'all'}),locPlan(f.date,t,'all'))});
  const lf=$('#slFill');if(lf)lf.onclick=()=>locFill(f);{const oa=$('#oAll');if(oa)oa.onclick=()=>{f.allP=!f.allP;render()}}bindU(f)}
async function saveLoc(f,d0){const C=calcCh(),msg=t=>$('#fMsg').innerHTML='<div class="alert r">'+esc(t)+'</div>',P=locParts(f,C),docs=[];
  for(const [t,x] of Object.entries(P)){for(const [b,v] of x.tk){const B=C.bat.get(b),kg=num(v);if(B&&kg>B.left+0.5&&!await ask(`Mẻ ${B.code}: lấy ${fm(kg)} kg nhưng chỉ còn ${fm(B.left)} kg. Vẫn lưu?`))return}
    for(const [id,v] of x.gk){const L=C.lotById.get(id),kg=num(v);if(L&&kg>L.left+0.5&&!await ask(`Lô ${L.lot}: lấy ${fm(kg)} kg nhưng chỉ còn ${fm(L.left)} kg. Vẫn lưu?`))return}
    const oB=x.outs.filter(([p])=>!p.nai),oN=x.outs.filter(([p])=>p.nai),mk=a=>a.map(([p,q])=>({p:p.id,q,kg:r3(q*(p.kg||1))})),okL=nai=>(f.lkL||[]).filter(x=>num(x.kg)&&prodOf(x.p).t===t&&!!prodOf(x.p).nai===nai).map(x=>({n:x.n,k:x.k||'',p:x.p,kg:r3(num(x.kg))}));
    if((oB.length||x.h)&&!x.tk.length)return msg(`${tName(t)}: có kết quả lọc nhưng chưa gõ kg lấy từ mẻ ủ.`);
    if(oN.length&&!x.gk.length)return msg(`Nải ${tName(t).toLowerCase()}: có kết quả nhưng chưa gõ kg lấy từ lô kho 1.`);
    if(x.tk.length){if(!oB.length&&!x.h)return msg(`${tName(t)}: gõ kết quả lọc (sản phẩm, hỏng) cho phần lấy từ mẻ.`);if(x.ok+x.h>x.a*1.05&&!await ask(`${tName(t)}: đạt + hỏng = ${fm(x.ok+x.h)} kg lớn hơn số lấy ra ${fm(x.a)} kg. Vẫn lưu?`))return;
      const d=Object.assign({},d0,{ok:okL(false),loai:t,dest:'all',takes:x.tk.map(([b,v])=>({b,kg:num(v)})),kgIn:x.a,outs:mk(oB),kgOk:x.ok,hong:x.h});const sl=sugLoc(f.date,t,'all');if(sl.rows.length){d.sugKg=sl.kg;d.sugIn=sl.need}docs.push(d)}
    if(x.gk.length){if(!oN.length&&!await ask(`Nải ${tName(t).toLowerCase()}: lấy ${fm(x.aN)} kg từ kho 1 nhưng chưa có kết quả – ghi toàn bộ là hỏng?`))return;if(x.okN>x.aN*1.05&&!await ask(`Nải ${tName(t).toLowerCase()}: đạt ${fm(x.okN)} kg lớn hơn số lấy ${fm(x.aN)} kg. Vẫn lưu?`))return;
      const d=Object.assign({},d0,{ok:okL(true),loai:t,src:'kho1',dest:'nai',takes:[],gtk:x.gk.map(([id,v])=>({id,lot:(C.lotById.get(id)||{}).lot||'',kg:num(v)})),kgIn:x.aN,outs:mk(oN),kgOk:x.okN,hong:x.hN});const np=naiPlan(f.date,t);if(np.rows.length){d.sugKg=np.kg;d.sugIn=np.need}docs.push(d)}}
  if(!docs.length)return msg('Gõ kg lấy từ mẻ ủ hoặc lô kho 1 và kết quả lọc.');
  if(num(d0.ot)&&!num(d0.pot))return msg('Gõ số người tăng ca.');if(!num(d0.people)||!(num(d0.hours)||num(d0.ot))){if(!await ask('Chưa ghi số người / tổng số giờ làm. Vẫn lưu?'))return}
  const tot=docs.reduce((s,d)=>s+num(d.kgIn),0)||1;docs.forEach((d,i)=>{const w=num(d.kgIn)/tot;d.hours=r3(num(d0.hours)*w);d.ot=r3(num(d0.ot)*w);d.at=d0.at+i;if(docs.length>1)d.grp=String(d0.at)});
  const btn=$('#fSave');btn.disabled=true;btn.textContent='Đang lưu…';
  try{for(const d of docs)await S.db.doc('mlog/'+newId(f.date)).set(d);toast('✓ Đã lưu lọc lựa'+(docs.length>1?' ('+docs.length+' phiếu theo loại)':''));const q={};for(const d of docs)for(const o of d.outs)q[o.p]=String(r3(num(q[o.p])+o.q)).replace('.',',');S.form=null;S.tab='home';
    if(Object.keys(q).length&&await ask('Đã lưu lọc lựa. Mở luôn phiếu ④ Xuất hàng với số vừa lọc?'))return openFormCh('cxuat',{q,dest:'hn'});render();scrollTo(0,0)}
  catch(e){if(e&&e.code==='queued'){toast('⏳ Mạng yếu: đã giữ phiếu trên máy, app tự gửi lại');S.form=null;S.tab='home';render();return}btn.disabled=false;btn.textContent='Lưu';msg('Chưa lưu được: '+(e.message||'lỗi mạng')+'. Thử lại.')}}
/* v162: thêm mã Chuối tiêu nải / Chuối tây nải (lọc thẳng từ kho 1, không ủ) nếu cấu hình cũ chưa có */
function addNai(P,c){if(c.v162)return P;const o=P.map(p=>p.id==='tbep'?Object.assign({},p,{active:false,name:'Quả bếp trường (kg – mã cũ)'}):p.id==='tbepq'?Object.assign({},p,{name:'Quả bếp trường',khOnly:1}):p);for(const n of CH0.prods.filter(x=>x.nai))if(!o.some(x=>x.nai&&x.t===n.t))o.push(Object.assign({},n));return o}
const KHG=[['sieuthi','Siêu thị'],['bep','Bếp trường'],['nhahang','Nhà hàng'],['banh','Bếp bánh'],['khac','Khách khác']];
/* v163: khách có nhiều mã, mỗi mã 1 đơn vị nhập (u:'kg' | 'u' = gói/quả) */
const KH0=[['Aeon Long Biên','sieuthi',[['tplus','u'],['tmini','u'],['yplus','u'],['ymini','u']]],['Enishi','bep',[['tbepq','kg']]],['Marie Curie Mỹ Đình (MC1)','bep',[['tbepq','u']]],['Marie Curie Hà Đông (MC2)','bep',[['tbepq','u']]],['Tiên Viên – CM4','bep',[['tbepq','u']]],['Tiên Viên – Qbi (Quảng Bị)','bep',[['tbepq','u']]],['Nhà hàng Saint Honoré','nhahang',[['tbepq','kg']]],['Chapa','bep',[['tbepq','u']]],['Biggreen Hoàng Văn Thái','bep',[['tbepq','u']]],['Bếp trường khác (chưa tách theo trường)','bep',[['tbepq','u']]]].map(([name,g,ps],i)=>({id:'k0'+i,name,g,ps:ps.map(([p,u])=>({p,u}))}));
const khNorm=k=>Object.assign({},k,{ps:Array.isArray(k.ps)?k.ps:(k.p?[{p:k.p,u:'kg'}]:[])});
function khSeed(L,c){let o=(L||[]).map(khNorm);if(!c.v163)for(const k of KH0)if(!o.some(x=>noAcc(x.name)===noAcc(k.name)))o.push(JSON.parse(JSON.stringify(k)));return o}
const khList=()=>(chc().khs||[]).filter(k=>!k.off);
const KHO='Bếp trường khác (chưa tách theo trường)';
const q4=v=>Math.round(num(v)*1e4)/1e4;
const gL=g=>g==='N'?' – nải (kho 1)':g?' – loại '+g:'';
const naiY=()=>{const v=num((chc().dm||{}).naiY);return v>0&&v<=100?v/100:1};
function migP134(P){const o=P.map(p=>p.id==='tck'?Object.assign({},p,{u:'quả',kg:0.17,note:''}):p.id==='tbep'?Object.assign({},p,{name:/\(kg\)/.test(p.name)?p.name:p.name+' (kg)',note:''}):p);if(!o.some(p=>p.id==='tbepq')){const i=o.findIndex(p=>p.id==='tbep');o.splice(i<0?o.length:i+1,0,{id:'tbepq',t:'tieu',gr:'B',name:'Quả bếp trường (quả)',u:'quả',kg:0.11})}return o}
function chUser(){const me=noAcc(S.names[S.uid]||'').trim();return !!me&&(chc().users||[]).some(u=>noAcc(u).trim()===me)}
/* v122: nhân viên Sản xuất khoá theo xưởng (tên trong ch.users → Xưởng chuối, còn lại → Nhà máy); chỉ Quản lý chuyển qua lại */
function xw(){if(!isAdmin())return chUser()?'ch':'nm';if(S.ui.xw)return S.ui.xw;let v=null;try{v=new URLSearchParams(location.search).get('x')||localStorage.getItem('sxXw')}catch(e){}
  return v==='ch'||v==='nm'?v:'nm'}
function setXw(v){S.ui.xw=v;try{localStorage.setItem('sxXw',v)}catch(e){}}
const modeLogs=L=>L.filter(l=>xw()==='ch'?isCh(l):!isCh(l));
const nameOf=uid=>S.names[uid]||(uid===S.uid?'Tôi':'…');
/* quy cách: trọng lượng + đơn vị g/kg → gram */
const gOf=(w,u)=>r3(num(w)*(u==='kg'?1000:1));
const packLabel=g=>g>=1000?String(r3(g/1000)).replace('.',',')+' kg':String(r3(g)).replace('.',',')+' g';
const packKey=(item,g)=>item+'|'+g;
/* v118: phiếu mới (hv=2) ghi TỔNG giờ làm cả nhóm + tổng giờ tăng ca; phiếu cũ = số người × giờ mỗi người */
const HW=l=>l.hv===2?num(l.hours):num(l.people)*num(l.hours);
const HO=l=>num(l.ot);
const otK=()=>num(cfg().otK)||1.5;
const HC=l=>HW(l)+HO(l)*otK();
const hTxt=l=>`${fm(l.people)} người · ${fm(HW(l))} giờ${HO(l)||num(l.pot)?' | tăng ca '+fm(l.pot)+' người · '+fm(HO(l))+' giờ':''}`;
/* v117: số gói / thùng theo sheet "Quy cách đóng hàng" (GIÁ THÀNH CHUNG 2026); HOP = đóng hộp thay túi */
const PERBOX={'sau|300':45,'sau|500':24,'sau|1000':13,'ksq|300':45,'ksq|1000':13,'daut|900':10,'cleo|400':20,'cleo|600':20,'xoai|1000':12,'bo|1000':12,'mcau|1000':12,'san|400':24,'san|250':30,'docm|200':50,'docm|1000':13,'kmo|250':45,'duanc|1500':10};
const HOP={san:1};
/* v129: định mức vật tư theo sản phẩm – nguồn sheet "Định mức VT theo SP" (file Theo dõi NXT vật tư). Quản lý sửa → lưu mcfg/main.vt */
const VT0={"cat":{"VT001":{"n":"Tem sấu 500g ( 44 *190 )","u":"Cái","g":"Nhãn mác"},"VT002":{"n":"Tem bơ 1kg ( 10 *15 )","u":"Cái","g":"Nhãn mác"},"VT003":{"n":"Tem xoài 1kg ( 10 * 15 )","u":"Cái","g":"Nhãn mác"},"VT004":{"n":"Tem mãng cầu 1kg ( 10 * 15 )","u":"Cái","g":"Nhãn mác"},"VT005":{"n":"Tem chanh leo 400g ( 8 *12 )","u":"Cái","g":"Nhãn mác"},"VT006":{"n":"Tem chanh leo 600g ( 8*12 )","u":"Cái","g":"Nhãn mác"},"VT007":{"n":"Tem khoai sọ 1kg ( 10* 6,5)","u":"Cái","g":"Nhãn mác"},"VT008":{"n":"Tem Dâu tây 900g (10*15 )","u":"Cái","g":"Nhãn mác"},"VT009":{"n":"Tem mía 300g (15*3 )","u":"Cái","g":"Nhãn mác"},"VT010":{"n":"Tem dứa 250g ( 6 * 6 )","u":"Cái","g":"Nhãn mác"},"VT011":{"n":"Tem sắn 250g ( 7,5*7,5)","u":"Cái","g":"Nhãn mác"},"VT012":{"n":"Tem củ sen 200g ( 15 * 3)","u":"Cái","g":"Nhãn mác"},"VT013":{"n":"Tem ớt 100g ( 5,5*5,5)","u":"Cái","g":"Nhãn mác"},"VT014":{"n":"Tem dọc mùng 1 kg ( 10*15 )","u":"Cái","g":"Nhãn mác"},"VT015":{"n":"Tem dứa nguyên chất 1kg ( 10*15 )","u":"Cái","g":"Nhãn mác"},"VT034":{"n":"Tem khoai môn 250g ( 6,5*10)","u":"Cái","g":"Nhãn mác"},"VT016":{"n":"Túi dọc mùng 200g ( 16*25)","u":"Kg","g":"Bao bì","pk":166},"VT017":{"n":"Túi khoai sọ 300g ( 16 *23 )","u":"Kg","g":"Bao bì","pk":166},"VT018":{"n":"Túi sấu 300g ( 16*13 )","u":"Kg","g":"Bao bì","pk":166},"VT019":{"n":"Túi HCK 20 * 25","u":"Kg","g":"Bao bì","pk":105},"VT020":{"n":"Túi HCK 22 * 32","u":"Kg","g":"Bao bì","pk":75},"VT021":{"n":"Túi HCK 12 *17","u":"Kg","g":"Bao bì","pk":255},"VT022":{"n":"Túi HCK 10 * 15","u":"Kg","g":"Bao bì","pk":350},"VT023":{"n":"Túi HCK 25 * 35","u":"Kg","g":"Bao bì","pk":62},"VT024":{"n":"Túi HCK 16 * 23","u":"Kg","g":"Bao bì","pk":136},"VT025":{"n":"Hộp sắn 250g","u":"Hộp","g":"Bao bì"},"VT026":{"n":"Hộp dứa 250g","u":"Hộp","g":"Bao bì"},"VT027":{"n":"Túi zip đóng muối dứa","u":"Kg","g":"Bao bì","pk":1580},"VT028":{"n":"Túi zip đóng cốt dừa","u":"Kg","g":"Bao bì"},"VT029":{"n":"Acid Ascorbic (Vitamin C) (E300)","u":"Kg","g":"Hoá chất"},"VT030":{"n":"Acid citric (E330)","u":"Kg","g":"Hoá chất"},"VT031":{"n":"Kali sorbate (E202)","u":"Kg","g":"Hoá chất"},"VT032":{"n":"Sodium erythorbate (E316 - hay C )","u":"Kg","g":"Hoá chất"},"VT033":{"n":"Natri metabisulfite (E223 - hay SMB)","u":"Kg","g":"Hoá chất"},"VT035":{"n":"Baking soda","u":"Kg","g":"Hoá chất"},"VT036":{"n":"Thùng giấy 13kg","u":"Cái","g":"Vật tư"},"VT037":{"n":"Thùng xốp","u":"Cái","g":"Vật tư"},"VT038":{"n":"Băng dính","u":"Cuộn","g":"Vật tư"},"VT039":{"n":"Túi HCK 90 -90 25mic ( 27 túi/ 1kg ) - Nhà Máy","u":"Kg","g":"Vật tư","pk":27},"VT053":{"n":"Tem ớt 1kg (6,5 * 10 )","u":"Cái","g":"tem nhãn"},"VT054":{"n":"Tem khoai môn 1 kg ( 6,5*10)","u":"Cái","g":"tem nhãn"},"VT055":{"n":"Muối","u":"Kg","g":"Hoá chất"},"VT056":{"n":"Túi HCK 14 * 20","u":"Kg","g":"Bao bì","pk":179},"VT057":{"n":"Tem củ từ 250g","u":"Cái","g":"tem nhãn"},"VT058":{"n":"Tem sắn 1kg ( 10*15 )","u":"Cái","g":"tem nhãn"}},"sp":{"mia|300":{"c":"TP01","n":"Mía mát túi 300g","b":null,"m":[["VT019",1.0],["VT009",1.0]]},"duam|250":{"c":"TP02","n":"Dứa mát hộp 250g","b":null,"m":[["VT027",1.0],["VT026",1.0],["VT010",1.0]]},"duanc|1500":{"c":"TP03","n":"Dứa nguyên chất túi 1,5kg","b":10,"m":[["VT021",1.0],["VT023",1.0],["VT027",1.0],["VT015",1.0]]},"sau|300":{"c":"TP04","n":"Sấu 300g","b":45,"m":[["VT018",1.0],["VT019",1.0]]},"sau|500":{"c":"TP05","n":"Sấu 500g","b":24,"m":[["VT020",1.0],["VT001",1.0]]},"ksq|300":{"c":"TP07","n":"Khoai sọ túi 300g","b":45,"m":[["VT017",1.0]]},"ksq|1000":{"c":"TP08","n":"Khoai sọ túi 1kg","b":13,"m":[["VT020",1.0],["VT007",1.0]]},"kmo|250":{"c":"TP09","n":"Khoai môn túi 250g","b":45,"m":[["VT024",1.0],["VT034",1.0]]},"kmo|1000":{"c":"TP10","n":"Khoai môn túi 1kg","b":null,"m":[["VT023",1.0],["VT054",1.0]]},"docm|200":{"c":"TP11","n":"Dọc mùng túi 200g","b":50,"m":[["VT016",1.0]]},"docm|1000":{"c":"TP12","n":"Dọc mùng túi 1kg","b":13,"m":[["VT023",1.0],["VT014",1.0]]},"bo|1000":{"c":"TP13","n":"Bơ túi 1kg","b":12,"m":[["VT022",1.0],["VT020",1.0],["VT002",1.0]]},"xoai|1000":{"c":"TP14","n":"Xoài túi 1kg","b":12,"m":[["VT022",1.0],["VT020",1.0],["VT003",1.0]]},"mcau|1000":{"c":"TP15","n":"Mãng cầu túi 1kg","b":12,"m":[["VT022",1.0],["VT020",1.0],["VT004",1.0]]},"cleo|400":{"c":"TP16","n":"Chanh leo không hạt 400g","b":20,"m":[["VT022",1.0],["VT019",1.0],["VT005",1.0]]},"cleo|600":{"c":"TP17","n":"Chanh leo hạt 600g","b":20,"m":[["VT022",1.0],["VT019",1.0],["VT006",1.0]]},"daut|900":{"c":"TP18","n":"Dâu tây 900g","b":10,"m":[["VT021",1.0],["VT023",1.0],["VT008",1.0]]},"ot|100":{"c":"TP19","n":"Ớt túi 100g","b":null,"m":[["VT021",1.0],["VT013",1.0]]},"ot|1000":{"c":"TP20","n":"Ớt túi 1kg","b":null,"m":[["VT023",1.0],["VT053",1.0]]},"san|250":{"c":"TP21","n":"Sắn hộp 250g","b":30,"m":[["VT025",1.0],["VT011",1.0]]},"csen|200":{"c":"TP23","n":"Củ sen 200g","b":null,"m":[["VT056",1.0],["VT012",1.0]]},"san|1000":{"c":"TP25","n":"Sắn túi 1kg","b":null,"m":[["VT023",1.0],["VT058",1.0]]},"ctu|250":{"c":"TP26","n":"Củ từ 250g","b":null,"m":[["VT019",1.0],["VT057",1.0]]},"daut|1000":{"c":"TP27","n":"Dâu tây đông lạnh 1kg","b":null,"m":[["VT023",1.0]]}},"thung":[["VT039",1.0],["VT037",1.0]]};
const vtc=()=>cfg().vt||VT0;
/* v136: đơn giá vật tư (đ / ĐVT) – BQ cuối kỳ sheet "BC Nhà máy", thiếu thì lấy đơn giá tồn đầu "Danh mục VT". Quản lý sửa → mcfg/main.vtGia */
const VTGIA0={"VT001": 213.0, "VT002": 985.0, "VT003": 985.0, "VT005": 538.0, "VT006": 538.0, "VT007": 280.0, "VT008": 985.0, "VT009": 155.0, "VT010": 225.0, "VT011": 285.0, "VT012": 840.0, "VT013": 620.0, "VT014": 985.0, "VT015": 985.0, "VT034": 556.0, "VT016": 110000.0, "VT017": 110000.0, "VT018": 110000.0, "VT019": 70000.0, "VT020": 70000.0, "VT021": 71000.0, "VT022": 71000.0, "VT023": 70000.0, "VT024": 70000.0, "VT025": 3100.0, "VT026": 1350.0, "VT027": 80000.0, "VT028": 50000.0, "VT029": 123370.0, "VT030": 123370.0, "VT031": 123370.0, "VT032": 157407.03, "VT033": 157407.05, "VT035": 25000.0, "VT038": 40300.0, "VT039": 46295.85, "VT040": 61.0, "VT041": 112.0, "VT042": 510.0, "VT044": 46296.0, "VT045": 152000.0, "VT046": 34260.0, "VT047": 35000.0, "VT048": 13000.0, "VT049": 12350.0, "VT051": 13000.0, "VT037": 13000.0, "VT053": 605.0, "VT054": 605.0};
const vtGia=ma=>{const g=(cfg().vtGia||{})[ma];return g!=null?num(g):VTGIA0[ma]};
/* v139: thùng xốp VT037 là chi phí bán hàng ngoài kho – không đưa vào giá thành (vẫn đề xuất chuẩn bị) */
const VT_NOCOST={VT037:1};
const vtUnitCost=ma=>{const g=vtGia(ma);if(g==null)return null;const c=vtc().cat[ma]||{};return /^kg$/i.test((c.u||'').trim())&&c.pk?g/c.pk:g};
const vtName=ma=>{const c=vtc().cat[ma];return c?c.n:ma};
/* v155: Quản lý tự thêm mã vật tư mới vào danh mục (mcfg/main.vt.cat, own:1) */
/* v156: mọi lần ghi mcfg/main đóng dấu _w; trong 90 giây sau khi ghi, bỏ qua bản đồng bộ cũ hơn (tránh đè mất thay đổi vừa lưu) */
function cfgPut(c){if(!S.cfgLoaded||!S.cfg)return Promise.reject(new Error('Cấu hình chưa tải xong'));const w=Date.now();c._w=w;S.cfgW=w;S.cfgWt=w;return S.db.doc('mcfg/main').set(c)}
function khoHTML(){const K=khoL(),T={own:'của mình',thue:'thuê ngoài',ban:'bán hàng'};return `<div class="sec">📦 Danh mục kho</div><div class="group">${K.map((k,i)=>`<div class="row" style="flex-wrap:wrap;gap:6px"><div class="grow"><div class="t">${k.t==='own'?'🏭':k.t==='ban'?'🏙️':'❄️'} <input data-kn="${i}" value="${esc(k.n)}" style="font-weight:700;border:0;border-bottom:1px dashed #ccc;width:200px;background:transparent"> <span class="chip">${T[k.t]||k.t}</span></div></div>
   ${k.t==='own'?'<div class="tiny muted" style="width:100%">Không tính phí</div>':`<div class="grid2" style="width:100%">${k.t==='thue'?`<label class="f"><span class="lab">Lưu kho đ/tấn/ngày</span><input data-kk="${i}|luu" value="${fm(k.luu)}" inputmode="decimal"></label><label class="f"><span class="lab">Bốc đ/tấn/lượt</span><input data-kk="${i}|boc" value="${fm(k.boc)}" inputmode="decimal"></label>`:''}<label class="f"><span class="lab">Vận chuyển đ/kg/lượt</span><input data-kk="${i}|vc" value="${fm(k.vc)}" inputmode="decimal"></label></div>`}</div>`).join('')}</div>
   <div class="tiny muted" style="margin:4px">Kho thuê: vận chuyển áp cho lượt gửi vào, lấy về, hoặc xuất từ kho thuê ra HN. Kho HN: vận chuyển từ nhà máy ra. Số ngày lưu kho tính cả ngày gửi và ngày lấy.</div>
   <div class="grid2"><input id="khN" placeholder="Tên kho thuê mới"><button class="btn" id="khAdd">＋ Thêm kho thuê</button></div>
   <button class="btn block pri" id="khSave" style="margin-top:8px">Lưu danh mục kho</button>`}
function bindKho(c,saveCfg){const b=$('#khSave');if(!b)return;const col=()=>{const K=JSON.parse(JSON.stringify(khoL()));$$('[data-kn]').forEach(el=>{K[+el.dataset.kn].n=el.value.trim()||K[+el.dataset.kn].n});$$('[data-kk]').forEach(el=>{const [i,k]=el.dataset.kk.split('|');K[+i][k]=num(el.value)});return K};
  b.onclick=()=>{const c2=JSON.parse(JSON.stringify(c));c2.kho=col();saveCfg(c2,'✓ Đã lưu danh mục kho')};
  $('#khAdd').onclick=()=>{const n=$('#khN').value.trim();if(!n)return toast('Gõ tên kho');const c2=JSON.parse(JSON.stringify(c));c2.kho=col();const id='k'+Date.now().toString(36).slice(-5);c2.kho.push({id,n,t:'thue',luu:14500,boc:45000,vc:500});saveCfg(c2,'✓ Đã thêm '+n)}}
/* v158: nhập tồn đầu kỳ kho thuê từ Excel (mỗi dòng = 1 lô theo ngày gửi gốc) */
const TDK_H=['Ngày gửi','Tên trên bảng kê kho lạnh','Mã mặt hàng app','Loại (TP/BTP)','Gram/gói (TP)','Kg/thùng (BTP)','Số gói/thùng','Lô','Tính phí từ ngày'];
function tdkHTML(){const TH=thues(),ex=S.logs.filter(l=>l.kind==='tdk'&&!l.deleted);return `<div class="sec">📥 Nhập tồn đầu kỳ kho thuê (Excel)</div><div class="card">
  ${ex.map(l=>`<div class="tiny" style="margin-bottom:6px">✓ Đã nhập: ${logSum(l)} <span class="muted">(sửa/xoá ở tab Đã nhập)</span></div>`).join('')}
  <div class="grid2"><label class="f"><span class="lab">Kho</span><select id="tdK">${TH.map(k=>`<option value="${k.id}">${esc(k.n)}</option>`).join('')}</select></label><label class="f"><span class="lab">Mốc tồn (hết ngày)</span><input type="date" id="tdD" value="${S.ui.tdD||today()}"></label></div>
  <label class="f"><span class="lab">File Excel (cột: ${TDK_H.join(' · ')})</span><input type="file" id="tdF" accept=".xlsx,.xls"></label>
  <div id="tdP"></div><button class="btn" id="tdM" style="margin-top:6px">⬇ Tải file mẫu</button></div>`}
function tdkDate(v){if(v==null||v==='')return '';if(typeof v==='number'){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}const m=String(v).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');return /^\d{4}-\d{2}-\d{2}$/.test(String(v).trim())?String(v).trim():''}
function tdkParse(rows){const hi=rows.findIndex(r=>r.some(c=>String(c).trim()==='Mã mặt hàng app'));if(hi<0)return {err:'Không thấy dòng tiêu đề có cột "Mã mặt hàng app".'};const H=rows[hi].map(c=>String(c).trim()),ix=n=>H.indexOf(n);
  const ids=new Set(items().map(i=>i.id)),lines=[],bad=[];
  rows.slice(hi+1).forEach((r,k)=>{const g=n=>r[ix(n)];const item=String(g('Mã mặt hàng app')||'').trim();if(!item)return;const t=/^tp$/i.test(String(g('Loại (TP/BTP)')).trim())?'tp':'bl';
    const x={item,t,n:num(g('Số gói/thùng')),dg:tdkDate(g('Ngày gửi')),fd:tdkDate(g('Tính phí từ ngày')),lot:String(g('Lô')||'').trim(),name:String(g('Tên trên bảng kê kho lạnh')||'').trim()};if(t==='tp')x.g=num(g('Gram/gói (TP)'));else x.w=num(g('Kg/thùng (BTP)'));if(!x.fd)x.fd=x.dg;
    const e=[];if(!ids.has(item))e.push('mã "'+item+'" chưa có trong danh mục');if(!(x.n>0))e.push('số lượng');if(!x.dg)e.push('ngày gửi');if(t==='tp'&&!(x.g>0))e.push('gram/gói');if(t==='bl'&&!(x.w>0))e.push('kg/thùng');
    if(e.length)bad.push('Dòng '+(hi+k+2)+': '+e.join(', '));else lines.push(x)});return {lines,bad}}
function bindTdk(){const f=$('#tdF');if(!f)return;$('#tdD').onchange=e=>{S.ui.tdD=e.target.value};
  $('#tdM').onclick=()=>{if(!window.XLSX)return toast('Đang tải thư viện Excel, thử lại');const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([TDK_H,['16/07/2026','Sấu xuất khẩu 15kg mới','sau','BTP','',15,133,'XK 16/07','16/07/2026'],['13/10/2026','Xoài 1kg ( 12 túi/ thùng )','xoai','TP',1000,'',828,'','13/10/2026']]),'Tồn đầu kỳ');
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Mã mặt hàng app','Tên']].concat(items().map(i=>[i.id,i.name]))),'Mã mặt hàng');XLSX.writeFile(wb,'Mau_ton_dau_ky_kho_thue.xlsx')};
  f.onchange=async()=>{const file=f.files[0];if(!file)return;if(!window.XLSX)return toast('Đang tải thư viện Excel, thử lại');const wb=XLSX.read(await file.arrayBuffer());const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:''});const P=tdkParse(rows),box=$('#tdP');
    if(P.err){box.innerHTML='<div class="alert r">'+P.err+'</div>';return}
    const kgOf=x=>x.n*(x.t==='tp'?x.g/1000:x.w),by=new Map();for(const x of P.lines){const k=x.item+'|'+x.t;by.set(k,(by.get(k)||0)+kgOf(x))}const tot=P.lines.reduce((a,x)=>a+kgOf(x),0),T=today();
    const ag=[[0,30],[31,90],[91,180],[181,1e9]].map(([a,b])=>P.lines.filter(x=>{const d=dDiff(x.dg,T)+1;return d>=a&&d<=b}).reduce((s,x)=>s+kgOf(x),0));
    box.innerHTML=`<div class="alert" style="margin-top:8px"><b>${P.lines.length} lô · ${fm(tot)} kg</b> · TP ${fm(P.lines.filter(x=>x.t==='tp').reduce((a,x)=>a+kgOf(x),0))} kg · BTP ${fm(P.lines.filter(x=>x.t!=='tp').reduce((a,x)=>a+kgOf(x),0))} kg<br>Tuổi: 0–30 ngày ${fm(ag[0])} · 31–90 ${fm(ag[1])} · 91–180 ${fm(ag[2])} · trên 180 ${fm(ag[3])} kg</div>
     <table class="gt" style="margin-top:6px"><tr><th>Mặt hàng</th><th>Loại</th><th>Kg</th></tr>${[...by].sort((a,b)=>b[1]-a[1]).map(([k,v])=>{const [id,t]=k.split('|');return `<tr><td>${esc(itemOf(id).name)}</td><td>${t==='tp'?'TP':'BTP'}</td><td>${fm(v)}</td></tr>`}).join('')}</table>
     ${P.bad.length?`<div class="alert r" style="margin-top:6px"><b>${P.bad.length} dòng lỗi, chưa nhập được:</b><br>${P.bad.slice(0,15).map(esc).join('<br>')}</div>`:''}
     ${P.lines.length?`<button class="btn block pri" id="tdS" style="margin-top:8px">Lưu tồn đầu kỳ (${P.lines.length} lô · ${fm(tot)} kg)</button>`:''}`;
    const sb=$('#tdS');if(sb)sb.onclick=async()=>{const kho=$('#tdK').value,d=$('#tdD').value;if(!d)return toast('Chọn mốc tồn');
      if(S.logs.some(l=>l.kind==='tdk'&&!l.deleted&&l.kho===kho)&&!await ask('Kho này đã có tồn đầu kỳ. Vẫn nhập thêm? (Có thể bị trùng – nên xoá bản cũ ở tab Đã nhập trước.)'))return;
      if(!await ask(`Lưu tồn đầu kỳ ${khoX(kho).n}: ${P.lines.length} lô, ${fm(tot)} kg, mốc hết ngày ${d.split('-').reverse().join('/')}?`))return;
      sb.disabled=true;sb.textContent='Đang lưu…';try{await S.db.doc('mlog/'+newId(d)).set({kind:'tdk',date:d,kho,lines:P.lines,people:0,hours:0,hv:2,note:'Nhập từ Excel '+file.name,by:S.uid,at:Date.now()});toast('✓ Đã nhập tồn đầu kỳ kho thuê');render()}catch(e){sb.disabled=false;sb.textContent='Lưu lại';toast('Chưa lưu được')}}}}
/* v160: quyền "Như Quản lý" trong phân hệ Sản xuất (chỉ owner bật/tắt) */
function mgrHTML(){if(!S.owner)return '';const M=new Set(cfg().mgrs||[]);const U=Object.entries(S.names).filter(([u,n])=>u!==S.uid&&n&&!/^QUẢN LÝ$/i.test(n)).sort((a,b)=>a[1].localeCompare(b[1],'vi'));
  return `<div class="sec">👥 Quyền trong phân hệ Sản xuất</div><div class="group"><div class="row"><div class="grow s">Bật "Như Quản lý": xem tất cả các mục và nhập được mọi phiếu của cả Nhà máy và Xưởng chuối. Không quản lý nhân viên, mật khẩu, app bán hàng.</div></div>
  ${U.map(([u,n])=>`<label class="row" style="cursor:pointer"><div class="grow"><div class="t">${esc(n)}</div><div class="s">${M.has(u)?'Như Quản lý':'Nhập phiếu theo xưởng'}</div></div><input type="checkbox" data-mgr="${u}"${M.has(u)?' checked':''} style="width:22px;height:22px"></label>`).join('')||'<div class="empty">Chưa có nhân viên nào đăng nhập.</div>'}</div>
  <button class="btn block" id="mgrSave" style="margin-top:8px">Lưu quyền</button>`}
function bindMgr(c,saveCfg){const b=$('#mgrSave');if(!b)return;b.onclick=()=>{const c2=JSON.parse(JSON.stringify(c));c2.mgrs=$$('[data-mgr]').filter(x=>x.checked).map(x=>x.dataset.mgr);saveCfg(c2,'✓ Đã lưu quyền')}}
function vtNextCode(){let m=0;for(const k of Object.keys(vtc().cat||{})){const x=/^VT(\d+)$/.exec(k);if(x)m=Math.max(m,+x[1])}return 'VT'+String(m+1).padStart(3,'0')}
function vtAddHTML(){const V=vtc(),e=S.ui.vtEd||'',E=e?(V.cat[e]||{}):{},own=Object.entries(V.cat||{}).filter(([k,x])=>x.own).sort((a,b)=>(b[1].at||0)-(a[1].at||0));
  const U=['Cái','Kg','Cuộn','Hộp','Thùng','Tờ','Bộ','Mét'],G=['Nhãn mác','Bao bì','Vật tư','Hoá chất'],u=E.u||'Cái',g=E.g||'Nhãn mác';
  return `<div class="sec">➕ ${e?'Sửa vật tư '+esc(e):'Thêm mã vật tư mới vào danh mục'}</div><div class="card stack" style="padding:12px">
   <label class="f"><span class="lab">Tên vật tư</span><input id="vaN" class="sxin" value="${esc(E.n||'')}" placeholder="VD: Tem sấu 350g (10 × 8)" autocomplete="off"></label>
   <div class="grid2"><label class="f"><span class="lab">Đơn vị tính</span><select id="vaU" class="sxsel">${(U.includes(u)?U:U.concat([u])).map(x=>`<option ${x===u?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label class="f"><span class="lab">Nhóm</span><select id="vaG" class="sxsel">${(G.includes(g)?G:G.concat([g])).map(x=>`<option ${x===g?'selected':''}>${esc(x)}</option>`).join('')}</select></label></div>
   <div class="grid2"><label class="f"><span class="lab">Đơn giá (đ / <span id="vaUl">${esc(u)}</span>)</span><input id="vaP" class="sxin" inputmode="decimal" value="${e&&vtGia(e)!=null?fm(vtGia(e)):''}" placeholder="chưa có"></label>${e?`<label class="f"><span class="lab">Mã vật tư</span><input class="sxin" value="${esc(e)}" disabled></label>`:`<label class="f"><span class="lab">Mã vật tư (MISA)</span><input id="vaC" class="sxin" placeholder="tự đặt: ${vtNextCode()}" autocomplete="off"></label>`}</div>
   <div id="vaPkW" ${/^kg$/i.test(u)?'':'hidden'}><label class="f"><span class="lab">Số cái / 1 kg</span><input id="vaK" class="sxin" inputmode="decimal" value="${E.pk?fm(E.pk):''}" placeholder="VD: 27"></label></div>
   <div class="tiny muted">Đơn vị là <b>Kg</b> (túi cân ký) thì gõ thêm số cái / 1 kg để app tính tiền vật tư theo từng gói.</div>
   <button class="btn block pri" id="vaSave">${e?'Lưu sửa vật tư':'＋ Thêm vật tư'}</button>${e?'<button class="btn block" id="vaX">Huỷ sửa</button>':''}</div>
   ${own.length?`<div class="sec">Danh mục vật tư (${Object.keys(V.cat).length}) · tự thêm</div><div class="group">${own.map(([k,x])=>`<div class="row"><div class="grow"><div class="t">${esc(x.n)}</div><div class="s">${esc(k)} · ${esc(x.u||'')} · ${esc(x.g||'')}${x.pk?' · '+fm(x.pk)+' cái/kg':''}${vtGia(k)!=null?' · '+fm(vtGia(k))+' đ':''}</div></div><button class="lnk" data-vaed="${esc(k)}">Sửa</button></div>`).join('')}</div>`:''}`}
function bindVtAdd(c,saveCfg){const s=$('#vaSave');if(!s)return;
  $('#vaU').onchange=e=>{const u=e.target.value;$('#vaUl').textContent=u;$('#vaPkW').hidden=!/^kg$/i.test(u)};
  const x=$('#vaX');if(x)x.onclick=()=>{S.ui.vtEd='';render()};
  $$('[data-vaed]').forEach(b=>b.onclick=()=>{S.ui.vtEd=b.dataset.vaed;render();const e=$('#vaN');if(e)e.scrollIntoView({block:'center'})});
  s.onclick=()=>{if(S.vaBusy)return toast('Đang lưu vật tư trước – đợi một chút');const ed=S.ui.vtEd||'',n=$('#vaN').value.trim().replace(/\s+/g,' '),u=$('#vaU').value,g=$('#vaG').value,pt=$('#vaP').value.trim(),kg=/^kg$/i.test(u),pk=kg?num(($('#vaK')||{}).value):0;
    if(!n)return toast('Gõ tên vật tư');const V=vtc();let code=ed;
    if(!ed){code=String((($('#vaC')||{}).value)||'').trim().toUpperCase().replace(/\s+/g,'')||vtNextCode();if(V.cat[code])return toast('Mã '+code+' đã có: '+V.cat[code].n)}
    const key=t=>noAcc(t).replace(/\s+/g,' ').trim(),dup=Object.entries(V.cat).find(([k,y])=>k!==code&&key(y.n)===key(n));if(dup)return toast('Trùng tên với '+dup[0]+' · '+dup[1].n);
    if(kg&&!(pk>0))return toast('Gõ số cái / 1 kg');if(pt!==''&&!(num(pt)>=0))return toast('Đơn giá không hợp lệ');
    const c2=JSON.parse(JSON.stringify(c));c2.vt=JSON.parse(JSON.stringify(V));const old=c2.vt.cat[code]||{};
    const it=Object.assign({},old,{n,u,g,own:1,by:old.by||S.uid,at:old.at||Date.now()});if(kg)it.pk=pk;else delete it.pk;c2.vt.cat[code]=it;
    c2.vtGia=Object.assign({},c.vtGia||{});if(pt!=='')c2.vtGia[code]=num(pt);
    S.ui.vtEd='';S.vaBusy=1;s.disabled=true;s.textContent='Đang lưu…';Promise.resolve(saveCfg(c2,(ed?'✓ Đã sửa ':'✓ Đã thêm ')+code+' · '+n)).finally(()=>{S.vaBusy=0})}}
/* v165: vật tư cho chọn loại thay thế (vd tem treo / tem plus): định mức m[i]=[mã, ĐM/gói, [mã thay thế]]; phiếu đóng gói lưu vtSel {mã gốc: mã đã chọn}; số lượng vẫn theo định mức */
const vtPick=(ma,alts,sel)=>{const c=sel&&sel[ma];return c&&(c===ma||(alts||[]).includes(c))?c:ma};
function vtNeed(it,rows,sel){const V=vtc(),need=new Map(),add=(ma,q)=>need.set(ma,(need.get(ma)||0)+q);let box=0;
  for(const r of rows){if(!r.g)continue;const k=it.id+'|'+r.g,sp=V.sp[k];if(!sp)continue;for(const [ma,dm,alts] of sp.m)add(vtPick(ma,alts,sel),r.q*dm);const b=sp.b||PERBOX[k];if(b)box+=Math.ceil(r.q/b)}
  if(box)for(const [ma,dm] of V.thung||[])add(ma,box*dm);return {need,box}}
function vtChoiceHTML(it,rows,f){if(!it||!it.id)return '';const V=vtc(),L=new Map(),P=rows.length?rows:tpPacks(it).map(g=>({g,q:0}));
  for(const r of P){const sp=V.sp[it.id+'|'+r.g];if(!sp)continue;for(const [ma,dm,alts] of sp.m)if(alts&&alts.length){const o=L.get(ma)||{alts,q:0};o.q+=r.q*dm;L.set(ma,o)}}
  if(!L.size)return '';f.vtSel=f.vtSel||{};
  return `<div class="sec">Chọn loại vật tư</div><div class="group">${[...L].map(([ma,o])=>{const cur=vtPick(ma,o.alts,f.vtSel),u=(((V.cat[cur]||{}).u)||'cái').trim().toLowerCase();return `<div class="row"><div class="grow"><select data-vsel="${ma}" class="sxsel" style="width:100%">${[ma].concat(o.alts).map(m=>`<option value="${m}"${m===cur?' selected':''}>${m} · ${esc(vtName(m))}</option>`).join('')}</select><div class="s">${o.q?`Đề xuất: <b>${fm(Math.ceil(o.q))}</b> ${esc(u)} theo định mức`:'Gõ số gói để có số lượng đề xuất'}</div></div></div>`}).join('')}</div>`}
function bindVsel(){const f=S.form;$$('[data-vsel]').forEach(el=>el.onchange=()=>{f.vtSel=f.vtSel||{};f.vtSel[el.dataset.vsel]=el.value;upd()})}
/* v122: thành phẩm dự tính (nhiều quy cách) → đề xuất NVL, nhân công, vật tư */
const tpPacks=it=>(it.packs||[]).map(p=>gOf(p[0],p[1])).filter(g=>g>0);
function ensurePl(f){const it=itemOf(f.item),P=tpPacks(it);if(!Array.isArray(f.pl)||!f.pl.length||f.pl.some(r=>r.g&&!P.includes(+r.g)))f.pl=[{g:P[0]||0,q:''}];return f.pl}
const plRows=f=>(f.pl||[]).filter(r=>num(r.q)>0).map(r=>({g:+r.g||0,q:num(r.q)}));
const plKg=rows=>rows.reduce((s,r)=>s+(r.g?r.q*r.g/1000:r.q),0);
const plTxt=rows=>rows.map(r=>r.g?packLabel(r.g)+' × '+fm(r.q)+' gói':fm(r.q)+' kg').join(', ');
function planBox(f){const it=itemOf(f.item);if(!it||!it.id)return '';const P=tpPacks(it);ensurePl(f);
  return `<div class="sec">Thành phẩm dự tính sản xuất</div>${f.pl.map((r,i)=>`<div class="qc"><div class="qcr" style="grid-template-columns:1.2fr 1fr"><label><span class="lb">Quy cách</span><select data-pl="${i}" data-plk="g">${P.map(g=>`<option value="${g}"${+r.g===g?' selected':''}>Gói ${packLabel(g)}</option>`).join('')}<option value="0"${!+r.g?' selected':''}>Hàng rời (kg)</option></select></label>
   <label><span class="lb">${+r.g?'Số gói':'Số kg'}</span><input data-pl="${i}" data-plk="q" value="${esc(r.q)}" inputmode="${+r.g?'numeric':'decimal'}" placeholder="0"></label></div>${f.pl.length>1?`<div class="qck"><span></span><button class="lnk" data-plrm="${i}">✕ Bỏ dòng</button></div>`:''}</div>`).join('')}
   <button class="addb" id="plAdd">＋ Thêm quy cách</button>`}
function sugHTML(f){const it=itemOf(f.item);if(!it||!it.id)return '';const dm=it.dm||{},a=num(f.kgIn),rows=plRows(f),gc=cfg().gioCong||8;
  const H='<div class="sec">Đề xuất vật tư, nhân công</div>';
  let tp=plKg(rows),src='dt';
  if(!tp){if(!a)return H+`<div class="auto">Gõ thành phẩm dự tính (số gói) hoặc số kg nguyên liệu – app đề xuất nguyên liệu, nhân công, vật tư cần chuẩn bị.</div>`;
    if(!dm.tl)return H+`<div class="auto">${esc(it.name)} chưa có định mức tỷ lệ thành phẩm – gõ thành phẩm dự tính, hoặc Quản lý nhập tỷ lệ ở tab Định mức.</div>`;
    tp=a*dm.tl/100;src='nvl';const g=tpPacks(it)[0];if(g)rows.push({g,q:Math.floor(tp*1000/g)})}
  const cong=dm.cong100?tp*dm.cong100/100:0,ng=cong?Math.ceil(cong-0.05):0;
  let t=`<tr><td>Thành phẩm ${src==='dt'?'dự tính':'dự kiến'}</td><td><b>${fm(tp)} kg</b>${src==='nvl'?` <span class="muted">(tỷ lệ ${fm(dm.tl,1)}%)</span>`:''}</td></tr>`;
  if(src==='dt'){if(dm.tl){const need=tp/(dm.tl/100);t+=`<tr><td>Nguyên liệu cần</td><td><b>${fm(Math.ceil(need))} kg</b> <span class="muted">(tỷ lệ ${fm(dm.tl,1)}%)</span>${a?`<br>${a+0.5>=need?'<span style="color:var(--good)">đủ – đưa vào '+fm(a)+' kg</span>':'<span style="color:var(--bad)">thiếu '+fm(Math.ceil(need-a))+' kg so với '+fm(a)+' kg đưa vào</span>'}`:''}</td></tr>`}
}
  t+=cong?`<tr><td>Nhân công</td><td><b>${fm(cong,1)} công</b> ≈ ${ng} người × ${gc} giờ</td></tr>`:'';
  const V=vtNeed(it,rows,f.vtSel);for(const [ma,q] of V.need){const c=vtc().cat[ma]||{},u=(c.u||'').trim();const isKg=/^kg$/i.test(u)&&c.pk;
    t+=`<tr><td>${esc(vtName(ma))}<div class="tiny muted">${ma}</div></td><td><b>${fm(Math.ceil(q))}</b> ${isKg?'cái':esc(u.toLowerCase()||'cái')}${isKg?`<br><span class="muted">≈ ${fm(q/c.pk,1)} kg</span>`:''}</td></tr>`}
  if(V.box)t+=`<tr><td>Số thùng đóng</td><td><b>${fm(V.box)}</b> thùng</td></tr>`;
  return H+`<div class="card sug"><table class="gt">${t}</table><div class="tiny muted" style="margin-top:6px">Theo định mức · thêm 3–5% dự phòng hỏng túi, tem.</div></div>`+vtChoiceHTML(it,rows,f)}

/* ---------------- TỒN KHO (tính lại từ toàn bộ phiếu) ---------------- */
function calc(upto){const L=liveLogs().filter(l=>!upto||l.date<=upto).slice().sort((a,b)=>(a.date+String(a.at).padStart(15,'0')).localeCompare(b.date+String(b.at).padStart(15,'0')));
  const lots=new Map(),btp=new Map(),kd=new Map(),tp=new Map(),use=new Map(),bl=new Map(),bix=new Map(),gs=new Map();
  const gsAdd=(l,i,o)=>{const G=Object.assign({gid:l.id+'#'+i,kho:l.kho||(thues()[0]||KHO0[1]).id,date:l.date,src:l.id,out:[],rate:l.rate||null},o);G.n0=G.n;gs.set(G.gid,G);return G};
  const gsTake=(gid,n,d,to,log)=>{const G=gs.get(gid);if(!G)return null;n=num(n);G.n=r3(G.n-n);const e={date:d,n,kg:r3(n*gsU(G)),to,log};G.out.push(e);return G};
  const gsFifo=(id,kg,d,log)=>{kg=num(kg);for(const G of [...gs.values()].filter(G=>G.item===id&&G.t!=='tp'&&G.n>1e-9).sort((a,b)=>a.date.localeCompare(b.date))){if(kg<=1e-6)break;const u=gsU(G),t=Math.min(G.n,kg/u);gsTake(G.gid,r3(t),d,'nm',log);kg=r3(kg-t*u)}};
  const B=(m,k)=>{if(!m.has(k))m.set(k,{kg:0,bags:0,since:null});return m.get(k)};
  const mkLot=(id,code,date,rows,loose,src)=>{let c=code,i=2;while(bix.has(id+'|'+c))c=code+'-'+(i++);const x={lot:c,date,s:{},loose:r3(loose||0),src};for(const r of rows||[]){const w=num(r.w),n=num(r.n);if(w>0&&n>0)x.s[w]=(x.s[w]||0)+n}x.kg0=lotKg(x);if(!bl.has(id))bl.set(id,[]);bl.get(id).push(x);bix.set(id+'|'+c,x);return x};
  const takeLot=(id,lot,w,n)=>{const x=bix.get(id+'|'+lot);if(!x)return;if(num(w)>0)x.s[w]=r3((x.s[w]||0)-num(n));else x.loose=r3(x.loose-num(n))};
  const takeFifo=(id,kg,bags,bw)=>{kg=num(kg);bags=num(bags);bw=num(bw);for(const x of bl.get(id)||[]){if(kg<=1e-6)break;if(bags>0&&bw>0&&(x.s[bw]||0)>0){const t=Math.min(x.s[bw],bags);x.s[bw]=r3(x.s[bw]-t);bags-=t;kg=r3(kg-t*bw);continue}
      if(x.loose>0){const t=Math.min(x.loose,kg);x.loose=r3(x.loose-t);kg=r3(kg-t)}for(const w of Object.keys(x.s)){if(kg<=1e-6)break;const have=(x.s[w]||0)*w;if(have>0){const t=Math.min(have,kg);x.s[w]=r3(x.s[w]-t/w);kg=r3(kg-t)}}}};
  for(const l of L){
    if(l.kind==='tdk'){(l.lines||[]).forEach((x,i)=>{const tp=x.t==='tp';gsAdd(l,i,{item:x.item,t:tp?'tp':'bl',g:tp?num(x.g):undefined,w:tp?0:num(x.w),lot:x.lot||'',n:num(x.n),date:x.dg||l.date,fd:x.fd||x.dg||l.date,op:1,name:x.name||''})});continue}
    if(l.kind==='nvl'){const n=nvlId(l);if(!lots.has(n))lots.set(n,[]);lots.get(n).push({id:l.id,lot:l.lot,date:l.date,kg:num(l.kg),left:num(l.kg),price:lotPrice(l),ncc:l.ncc})}
    else if(l.kind==='sx'){let need=num(l.kgIn);const used=[];for(const x of lots.get(nvlId(l))||[]){if(need<=1e-9)break;const t=Math.min(x.left,need);if(t>0){x.left=r3(x.left-t);need=r3(need-t);used.push({lot:x.lot,kg:t,price:x.price})}}
      if(need>1e-9)used.push({lot:'(thiếu tồn)',kg:need,price:null});use.set(l.id,used);const id=tpId(l.item),dc=l.date.slice(8,10)+'/'+l.date.slice(5,7);
      if(Array.isArray(l.btp)){if(l.btp.length)mkLot(id,l.lot||dc,l.date,l.btp,0,l.id)}else if(num(l.kgOut)>0){const rows=num(l.bags)&&num(l.bagW)?[{w:l.bagW,n:l.bags}]:[];mkLot(id,l.lot||dc,l.date,rows,rows.length?0:num(l.kgOut),l.id)}}
    else if(l.kind==='dg'){const id=tpId(l.item);if(Array.isArray(l.from))for(const r of l.from)takeLot(id,r.lot,r.w,r.n);else if(!l.now&&!l.fromK&&!l.tpOld)takeFifo(id,l.kgUse,l.bagsUse,l.bagW);for(const r of l.tpOld||[]){const k=packKey(id,r.g);tp.set(k,(tp.get(k)||0)-num(r.q))}for(const r of l.fromK||[])gsTake(r.gid,r.n,l.date,'dg',l.id);for(const p of l.packs||[]){const k=packKey(tpId(l.item),p.g);tp.set(k,(tp.get(k)||0)+num(p.q))}}
    else if(l.kind==='xuat'){const toT=l.dest==='dong'||l.dest==='thue';(l.lines||[]).forEach((x,i)=>{const id=tpId(x.item);
        if(x.t==='gs'){const G=gsTake(x.gid,x.n,l.date,l.dest,l.id);if(G&&l.dest==='nm'){if(G.t==='tp'){const k=packKey(id,G.g);tp.set(k,(tp.get(k)||0)+num(x.n))}else{const L=bix.get(id+'|'+G.lot);if(L){if(G.w>0)L.s[G.w]=r3((L.s[G.w]||0)+num(x.n));else L.loose=r3(L.loose+num(x.n))}else mkLot(id,G.lot||dmy(G.date),G.date,G.w>0?[{w:G.w,n:x.n}]:[],G.w>0?0:num(x.n),G.src)}}return}
        if(x.t==='tp'){const k=packKey(id,x.g);tp.set(k,(tp.get(k)||0)-num(x.q));if(toT)gsAdd(l,i,{item:id,t:'tp',g:+x.g,n:num(x.q)})}
        else{if(x.t==='bl')takeLot(id,x.lot,x.w,x.n);else takeFifo(id,x.kg,x.bags,x.bags?num(x.kg)/num(x.bags):0);if(toT){const w=x.t==='bl'?num(x.w):(num(x.bags)?r3(num(x.kg)/num(x.bags)):0);gsAdd(l,i,{item:id,t:'bl',lot:x.lot||'',w,n:x.t==='bl'?num(x.n):(w?num(x.bags):num(x.kg))})}}})}
    else if(l.kind==='dgl'){gsFifo(tpId(l.item),l.kgUse,l.date,l.id);for(const p of l.packs||[]){const k=packKey(tpId(l.item),p.g);tp.set(k,(tp.get(k)||0)+num(p.q))}}}
  for(const [id,A] of bl){const b=B(btp,id);for(const x of A){x.kg=lotKg(x);x.bags=lotBags(x);if(x.kg>0.001){b.kg=r3(b.kg+x.kg);b.bags+=x.bags}if(!b.last||x.date>b.last)b.last=x.date}}
  for(const G of gs.values())if(G.n>1e-9){const d=B(kd,G.item);d.kg=r3(d.kg+G.n*gsU(G));if(G.t!=='tp'&&G.w>0)d.bags+=G.n;if(!d.since||G.date<d.since)d.since=G.date}
  return {lots,btp,kd,tp,use,bl,bix,gs}}
const liveGs=(C,kho,item)=>[...C.gs.values()].filter(G=>G.n>1e-9&&(!kho||G.kho===kho)&&(!item||G.item===item)).sort((a,b)=>a.date.localeCompare(b.date));
const lotKg=x=>r3(Object.entries(x.s).reduce((a,[w,n])=>a+(n>0?w*n:0),0)+Math.max(0,x.loose));
const lotBags=x=>Object.values(x.s).reduce((a,n)=>a+(n>0?n:0),0);
const lotRows=x=>[...Object.entries(x.s).filter(([w,n])=>n>1e-6).sort((a,b)=>a[0]-b[0]).map(([w,n])=>({w:+w,n})),...(x.loose>0.001?[{w:0,n:x.loose}]:[])];
const lotRowTxt=r=>r.w?fm(r.n)+' bịch × '+fm(r.w)+' kg':fm(r.n)+' kg rời';
const liveLots=(C,id)=>(C.bl.get(id)||[]).filter(x=>x.kg>0.001).sort((a,b)=>a.date.localeCompare(b.date));
function btpLotCode(item,date){const base=date.slice(8,10)+'/'+date.slice(5,7),C=calc(),used=new Set((C.bl.get(item)||[]).map(x=>x.lot));if(!used.has(base))return base;for(let i=2;i<50;i++)if(!used.has(base+'-'+i))return base+'-'+i;return base+'-'+Date.now()%1000}
function lotPrice(l){const kg=num(l.kg),p=num(l.price);if(!kg||!p)return null;return (kg*p+num(l.ship)+num(l.extra)+num(l.cpTien))/kg}
const nvlLeft=(C,item)=>r3((C.lots.get(item)||[]).reduce((s,x)=>s+x.left,0));

/* ---------------- KHUNG MÀN HÌNH ---------------- */
function tabsDef(){const t=[['home','Làm việc','🏠'],['stock','Tồn kho','📦'],['list','Đã nhập','🕘']];if(isAdmin())t.push(['nc','Nhân công','👷'],['dm','Định mức','📐'],['gt','Giá thành','💰']);else if(xw()==='ch'&&isApprover())t.push(['dm','Định mức','📐']);return t}
function render(){const v=$('#view');
  if(!S.ready){v.innerHTML='<div class="empty">Đang tải…</div>';return}
  const r=role();try{document.title=xw()==='ch'?'VIBA Xưởng chuối':'VIBA Nhà máy'}catch(e){}
  $('#who').innerHTML=`<span class="chip g">${r==='admin'?'Quản lý':r==='sx'?'Sản xuất':'Chưa phân quyền'}</span><span>${esc(nameOf(S.uid))}</span><a class="btn sm" href="viec.html">📋 Việc</a><a class="btn sm" href="erp.html">📦 ERP</a>${window.vibaChangePw?'<button class="btn sm" onclick="vibaChangePw()">Đổi MK</button>':''}<button class="btn sm" onclick="vibaLogout()">Đăng xuất</button>`;
  if(!canUse()){$('#tabbar').hidden=true;v.innerHTML=`<h1 class="big">Xin chào</h1><div class="card stack"><div style="font-weight:700">Tài khoản chưa có quyền Sản xuất</div><div class="muted">Nhờ Quản lý gán vai trò <b>Sản xuất</b> trong Cài đặt › Nhân viên.${r&&r!=='sx'?' Bạn đang dùng app bán hàng – <a href="index.html">mở app bán hàng</a>.':''}</div></div>`;return}
  const T=tabsDef();if(!T.some(t=>t[0]===S.tab))S.tab='home';
  $('#tabs').innerHTML=T.map(([k,l,i])=>`<button data-tab="${k}" class="${S.tab===k?'on':''}"><span style="font-size:20px;line-height:1">${i}</span><span>${l}</span></button>`).join('');$('#tabbar').hidden=false;
  $$('#tabs [data-tab]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;S.form=null;S.post=null;render();scrollTo(0,0)});
  if(S.owner)$('#modeSw').innerHTML='<a class="btn sm" href="quanly.html">↩ App bán hàng</a>';else if(sxMgr())$('#modeSw').innerHTML='<span class="chip" style="background:#e3eefa;color:#1a5ea8;font-weight:700">Quản lý SX</span>';
  if(S.form)return S.form.kind==='ckh'?viewPlan(v):CORDER.includes(S.form.kind)?viewFormCh(v):viewForm(v);
  if(S.post&&S.tab==='home')return viewPost(v);
  const ch=xw()==='ch';({home:ch?viewHomeCh:viewHome,stock:ch?viewStockCh:viewStock,list:viewList,nc:viewNC,dm:ch?viewDMCh:viewDM,gt:ch?viewGTCh:viewGT})[S.tab](v);
  syncLine(v)}
function syncLine(v){const s=window.vibaSync;if(!s)return;const t=s.last?new Date(s.last).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'…';
  v.insertAdjacentHTML('afterbegin',`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span class="tiny muted" style="font-weight:600">${s.err?'⚠️ Mạng yếu – đang thử lại · dữ liệu lúc '+t:'🔄 Cập nhật lúc '+t}</span><button class="btn sm" id="sxRef" style="min-height:0;padding:4px 12px">↻ Làm mới</button></div>`);
  $('#sxRef').onclick=async()=>{toast('Đang tải lại…');try{await s.full();toast('✓ Đã tải lại')}catch(e){toast('Chưa tải được – kiểm tra mạng')}render()}}

/* ---------------- LÀM VIỆC ---------------- */
function viewHome(v){const C=calc();
  const btn=k=>`<button class="sxbig" data-k="${k}" style="background:${KIND[k].c}"><span class="n">${KORDER.indexOf(k)+1}</span><span><b>${KIND[k].n}</b><small>${KIND[k].s}</small></span></button>`;
  const rows=[];for(const n of nvls()){const a=nvlLeft(C,n.id);if(a>0.001)rows.push(`<div class="row"><div class="grow"><div class="t">${esc(n.name)} <span class="tiny muted">nguyên liệu</span></div><div class="s">${fm(a)} kg</div></div></div>`)}
  for(const it of items()){const a=0,b=C.btp.get(it.id),d=C.kd.get(it.id);const tps=[...C.tp.entries()].filter(([k,q])=>k.startsWith(it.id+'|')&&q).map(([k,q])=>fm(q)+' × '+packLabel(+k.split('|')[1]));
    const parts=[];if(a>0.001)parts.push('NVL '+fm(a)+' kg');if(b&&b.kg>0.001)parts.push('BTP '+fm(b.kg)+' kg'+(it.bich&&b.bags?' ('+fm(b.bags)+' bịch)':''));if(d&&d.kg>0.001)parts.push('❄️ '+fm(d.kg)+' kg'+(d.bags?' ('+fm(d.bags)+' bịch)':''));if(tps.length)parts.push('TP '+tps.join(', '));
    if(parts.length)rows.push(`<div class="row"><div class="grow"><div class="t">${esc(it.name)}</div><div class="s">${parts.join(' · ')}</div></div></div>`)}
  const td=liveLogs().filter(l=>!isCh(l)&&l.date===today());
  v.innerHTML=`${xwSeg()}<h1 class="big" style="margin-bottom:10px">Hôm nay ${dmy(today())}</h1>${KORDER.map(btn).join('')}
   <div class="sec">Hàng đang có</div><div class="group">${rows.join('')||'<div class="empty">Chưa có hàng tồn.</div>'}</div>
   <div class="sec">Đã nhập hôm nay (${td.length})</div><div class="group">${td.slice().sort((a,b)=>b.at-a.at).map(logRow).join('')||'<div class="empty">Chưa có phiếu nào hôm nay.</div>'}</div>`;
  $$('.sxbig').forEach(b=>b.onclick=()=>openForm(b.dataset.k));bindLogRows();bindXw()}
function xwSeg(){if(!isAdmin())return `<div class="auto" style="margin-bottom:8px">${xw()==='ch'?'🍌 App Xưởng chuối':'🏭 App Nhà máy'}</div>`;return `<div class="opt" style="margin-bottom:12px">${[['nm','🏭 Nhà máy'],['ch','🍌 Xưởng chuối']].map(([k,l])=>`<button data-xw="${k}" class="${xw()===k?'on':''}">${l}</button>`).join('')}</div>`}
function bindXw(){$$('[data-xw]').forEach(b=>b.onclick=()=>{setXw(b.dataset.xw);S.form=null;render();scrollTo(0,0)})}
function logSum(l){if(isCh(l))return logSumCh(l);if(l.kind==='tdk'){const kg=(l.lines||[]).reduce((a,x)=>a+num(x.n)*(x.t==='tp'?num(x.g)/1000:num(x.w)),0);return `${esc(khoX(l.kho).n)} · ${(l.lines||[]).length} lô · ${fm(kg)} kg · mốc ${dmy(l.date)}`}const it=itemOf(l.item).name;
  if(l.kind==='nvl')return `${esc(nvlOf(nvlId(l)).name)} · ${esc(l.ncc||'')} · ${fm(l.kg)} kg${l.price?' × '+fm(l.price)+' đ':''} · lô ${esc(l.lot||'')}`;
  if(l.kind==='sx')return `${esc(nvlOf(nvlId(l)).name)} → ${it} · ${fm(l.kgIn)} kg vào${(l.plan||[]).length?' · dự tính '+plTxt(l.plan):''}${Array.isArray(l.btp)?(l.btp.length?' → BTP lô '+esc(l.lot||'')+': '+l.btp.map(r=>fm(r.n)+'×'+fm(r.w)+' kg').join(', ')+' = '+fm(l.kgOut)+' kg':'')+(l.pack?' · đóng gói luôn':''):(l.bags?' → '+fm(l.bags)+' bịch × '+fm(l.bagW)+' kg':'')}`;
  if(l.kind==='dg'||l.kind==='dgl')return `${it} · ${(l.packs||[]).map(p=>fm(p.q)+' × '+packLabel(p.g)).join(', ')} = ${fm(l.kgTP)} kg TP${Array.isArray(l.from)&&l.from.length?' · từ BTP '+l.from.map(r=>'lô '+esc(r.lot)+' '+lotRowTxt(r)).join(', '):''}${l.now&&Array.isArray(l.from)&&l.from.length?' + sản xuất hôm nay':''}`;
  if(l.kind==='xuat')return `${l.src==='thue'?'❄️ '+esc(khoX(l.srcKho).n)+' ':l.src==='sx'?'⚙️ SX ':''}→ ${l.dest==='thue'?esc(khoX(l.kho).n):(DEST[l.dest]||l.dest)} · ${(l.lines||[]).map(x=>x.t==='tp'?itemOf(x.item).name+' '+packLabel(x.g)+' × '+fm(x.q):itemOf(x.item).name+(x.t==='bl'?' BTP lô '+esc(x.lot):x.t==='gs'?' ('+fm(x.n)+' từ kho thuê)':'')+' '+fm(x.kg)+' kg'+(x.bags?' ('+fm(x.bags)+' bịch)':'')).join(', ')}`;
  return ''}
function logRow(l){return `<div class="row tap" data-lid="${esc(l.id)}"><div class="grow"><div class="t"><span class="chip" style="background:${KIND[l.kind].c};color:#fff">${KIND[l.kind].n}</span>${isCh(l)?' 🍌':''} ${dmy(l.date)}${l.deleted?' <span class="chip r">Đã xoá</span>':''}</div><div class="s ell">${logSum(l)}</div><div class="tiny muted">👷 ${hTxt(l)} · ${esc(nameOf(l.by))}</div></div><span class="chev">›</span></div>`}
function bindLogRows(){$$('[data-lid]').forEach(r=>r.onclick=()=>logDetail(S.logs.find(x=>x.id===r.dataset.lid)))}

/* ---------------- PHIẾU 5 CÔNG ĐOẠN ---------------- */
function openForm(kind,pre){const n0=nvls()[0],it=items()[0];S.form={kind,date:today(),nvl:n0?n0.id:'',item:it?it.id:'',people:'',hours:'',pot:'',ot:'',packs:[{w:'',u:'g',q:''}],dest:'hn',xt:'tp',q:{},xe:'',xeO:'',ncc:'',nccQ:'',note:''};
  if(kind==='sx'){const t=tpsOfNvl(S.form.nvl)[0];S.form.item=t?t.id:'';const b=!!(t&&t.bich);Object.assign(S.form,{hasB:b,pack:!b,br:[{w:'',n:''}]})}
  if(kind==='dg')Object.assign(S.form,{now:true,fromB:true,fb:{},ft:{},fk:{},ds:'now'});
  if(kind==='xuat')Object.assign(S.form,{src:'nm',dest:'hn'});
  if(pre)Object.assign(S.form,pre);
  if(kind==='dg'||kind==='dgl')S.form.packs=packsDefault(S.form.item);S.post=null;
  render();scrollTo(0,0)}
function packsDefault(id){const it=itemOf(id);return (it.packs&&it.packs.length?it.packs.slice(0,1):[['','g']]).map(p=>({w:String(p[0]).replace('.',','),u:p[1],q:''}))}
function selNvl(f){return `<label class="f"><span class="lab">Nguyên liệu</span><select data-f="nvl" class="sxsel">${nvls().map(n=>`<option value="${n.id}" ${f.nvl===n.id?'selected':''}>${esc(n.name)}</option>`).join('')}</select></label>`}
function selItem(f,lab,list){return `<label class="f"><span class="lab">${lab||'Mặt hàng'}</span><select data-f="item" class="sxsel">${(list||items()).map(i=>`<option value="${i.id}" ${f.item===i.id?'selected':''}>${esc(i.name)}</option>`).join('')}</select></label>`}
const inp=(f,k,lab,ph,mode)=>`<label class="f"><span class="lab">${lab}</span><input data-f="${k}" value="${esc(f[k]??'')}" inputmode="${mode||'decimal'}" placeholder="${esc(ph||'')}" class="sxin" autocomplete="off"></label>`;
function packRows(f){return `<div class="sec">Quy cách đóng gói</div>${f.packs.map((p,i)=>`<div class="qc"><div class="qcr"><label><span class="lb">Trọng lượng</span><input data-p="${i}" data-pk="w" value="${esc(p.w)}" inputmode="decimal" placeholder="VD: 300"></label>
   <label><span class="lb">Đơn vị</span><select data-p="${i}" data-pk="u"><option value="g" ${p.u==='g'?'selected':''}>g</option><option value="kg" ${p.u==='kg'?'selected':''}>kg</option></select></label>
   <label><span class="lb">Số gói</span><input data-p="${i}" data-pk="q" value="${esc(p.q)}" inputmode="numeric" placeholder="0"></label></div>
   <div class="qck"><span id="pk${i}"></span>${f.packs.length>1?`<button class="lnk" data-prm="${i}">✕ Bỏ dòng</button>`:''}</div></div>`).join('')}
   <button class="addb" id="pAdd">＋ Thêm quy cách</button>`}
function sxOutBox(f){f.br=f.br&&f.br.length?f.br:[{w:'',n:''}];return `<div class="sec">Kết quả ca này (chọn 1 hoặc cả 2)</div>
   <label class="chk"><input type="checkbox" data-f="hasB" ${f.hasB?'checked':''}> <span><b>Vào kho BTP nhà máy</b> – bịch lớn để đóng gói sau hoặc xuất đi</span></label>
   ${f.hasB?`<div class="qc">${f.br.map((r,i)=>`<div class="qcr"><label><span class="lb">Cỡ bịch (kg)</span><input data-br="${i}" data-brk="w" value="${esc(r.w)}" inputmode="decimal" placeholder="VD: 10" list="bwL"></label><label><span class="lb">Số bịch</span><input data-br="${i}" data-brk="n" value="${esc(r.n)}" inputmode="numeric" placeholder="0"></label>${f.br.length>1?`<button class="lnk" data-brm="${i}" style="align-self:end">✕</button>`:''}</div>`).join('')}
    <datalist id="bwL"><option value="10"><option value="15"><option value="20"><option value="25"></datalist><button class="addb" id="brAdd">＋ Thêm cỡ bịch</button><div class="tiny muted" id="brTot"></div></div>`:''}
   <label class="chk"><input type="checkbox" data-f="pack" ${f.pack?'checked':''}> <span><b>Đóng gói luôn</b> – phần này ghi ở ③ Đóng gói, chọn “Sản xuất hôm nay”</span></label>`}
function sxB(f){if(f.kind!=='sx')return;const b=!!itemOf(f.item).bich;f.hasB=b;f.pack=!b}
function brRows(f){const R=[];for(const r of f.br||[]){const w=num(r.w),n=num(r.n);if(w>0&&n>0)R.push({w,n})}return R}
function laborBox(f){return `<div class="sec">Nhân công thực tế – giờ chính thức</div><div class="grid2">${inp(f,'people','Số người','0','numeric')}${inp(f,'hours','Tổng số giờ làm','0')}</div><div class="sec">Tăng ca (nếu có)</div><div class="grid2">${inp(f,'pot','Số người tăng ca','0','numeric')}${inp(f,'ot','Tổng giờ tăng ca','0')}</div><div class="auto" id="lbTot"></div>`}
function viewForm(v){const f=S.form,K=KIND[f.kind],C=calc(),it=itemOf(f.item);let body='';
  if(f.kind==='nvl'){
    body=`${selNvl(f)}<label class="f"><span class="lab">Nhà cung cấp – gõ tìm</span><input id="nccQ" value="${esc(f.ncc&&f.ncc!=='__new'?f.ncc:f.nccQ)}" placeholder="Gõ tên nhà cung cấp…" class="sxin" autocomplete="off"></label><div id="nccL" class="nccl" hidden></div>
     ${f.ncc==='__new'?inp(f,'nccNew','Tên nhà cung cấp mới','VD: Hợp tác xã Tân Lạc','text'):''}${inp(f,'kg','Số kg nhận (đã trừ hỏng)','0')}
     <div class="grid2">${inp(f,'price','Giá nhập (đ/kg)','0')}${inp(f,'ship','Chi phí vận chuyển (đ)','0')}</div><div class="auto" id="calcBox"></div>`}
  else if(f.kind==='sx'){const lots=(C.lots.get(f.nvl)||[]).filter(x=>x.left>0.001),nn=nvlOf(f.nvl).name,TL=tpsOfNvl(f.nvl);
    body=`${selNvl(f)}<div class="auto">${lots.length?esc(nn)+' đang có: '+lots.map(x=>'<b>'+esc(x.lot)+'</b> '+fm(x.left)+' kg').join(' · '):'Chưa có tồn nguyên liệu '+esc(nn)+' – vẫn lưu được, app ghi "thiếu tồn".'}</div>${TL.length?selItem(f,'Làm ra sản phẩm',TL):'<div class="alert r">Nguyên liệu này chưa gắn sản phẩm – Quản lý thêm ở tab Định mức.</div>'}
     ${inp(f,'kgIn','Nguyên liệu đưa vào (kg)','0')}${sxOutBox(f)}<div class="auto" id="calcBox"></div>${planBox(f)}<div id="sugBox">${sugHTML(f)}</div>`}
  else if(f.kind==='dg'){const LL=liveLots(C,f.item);f.fb=f.fb||{};f.ft=f.ft||{};f.fk=f.fk||{};f.ds=f.ds||'now';
    const T=[...C.tp.entries()].filter(([k,q])=>q>0&&k.split('|')[0]===f.item).sort((a,b)=>+a[0].split('|')[1]-+b[0].split('|')[1]);
    const cnt=o=>Object.values(o).filter(v=>num(v)>0).length,TH=thues();
    const tabs=[['now','⚙️ Hôm nay',f.now?1:0],['nm','🏭 Kho NM',cnt(f.fb)+cnt(f.ft)],...TH.map(k=>['t:'+k.id,'❄️ '+(TH.length>1?k.n.replace('Kho đông ',''):'Kho thuê'),Object.entries(f.fk).filter(([g,v])=>num(v)>0&&(C.gs.get(g)||{}).kho===k.id).length])];
    let pane='';
    if(f.ds==='now')pane=`<label class="chk"><input type="checkbox" data-f="now" ${f.now?'checked':''}> <span><b>Có hàng sản xuất hôm nay</b> – đóng gói luôn sau ca sản xuất</span></label>`;
    else if(f.ds==='nm')pane=`<div class="group">${LL.map((x,li)=>lotRows(x).map(r=>{const k=x.lot+'|'+r.w;return `<div class="row"><div class="grow"><div class="t">${r.w?'Bịch '+fm(r.w)+' kg':'BTP rời'} <span class="chip b">BTP lô ${esc(x.lot)}</span>${li===0?' <span class="chip g">cũ nhất</span>':''}</div><div class="s">còn ${r.w?fm(r.n)+' bịch':fm(r.n)+' kg'}</div></div><input class="xq" data-fb="${esc(k)}" value="${esc(f.fb[k]??'')}" inputmode="${r.w?'numeric':'decimal'}" placeholder="${r.w?'bịch':'kg'}" style="width:70px"></div>`}).join('')).join('')}
      ${T.map(([k,q])=>{const g=k.split('|')[1];return `<div class="row"><div class="grow"><div class="t">Gói ${packLabel(+g)} <span class="chip o">TP – đóng lại</span></div><div class="s">còn ${fm(q)} gói</div></div><input class="xq" data-ft="${esc(g)}" value="${esc(f.ft[g]??'')}" inputmode="numeric" placeholder="gói" style="width:70px"></div>`}).join('')}
      ${!LL.length&&!T.length?'<div class="empty">Kho đông nhà máy không có hàng của mặt hàng này.</div>':''}</div>`;
    else{const kid=f.ds.slice(2),GL=liveGs(C,kid,f.item);pane=`<div class="group">${GL.map(G=>{const days=Math.max(1,dDiff(G.date,f.date||today())+1);return `<div class="row"><div class="grow"><div class="t">${gsLbl(G)} <span class="chip ${G.t==='tp'?'o':'b'}">${G.t==='tp'?'TP – đóng lại':'BTP'+(G.lot?' lô '+esc(G.lot):'')}</span></div><div class="s">gửi ${dmy(G.date)} · ${days} ngày · còn ${fm(G.n)} ${G.t==='tp'?'gói':G.w>0?'bịch':'kg'}</div></div><input class="xq" data-fk="${esc(G.gid)}" value="${esc(f.fk[G.gid]??'')}" inputmode="decimal" placeholder="${G.t==='tp'?'gói':G.w>0?'bịch':'kg'}" style="width:70px"></div>`}).join('')||'<div class="empty">Kho này không có hàng của mặt hàng này.</div>'}</div>${xeSel(f,'Xe chở từ kho đông thuê về')}`}
    body=`${selItem(f)}<label class="f"><span class="lab">Lấy hàng từ (lấy được ở nhiều nơi – số đỏ là số dòng đã gõ)</span><div class="sl">${tabs.map(([k,t,c])=>`<button data-ds="${k}" class="${f.ds===k?'on':''}">${t}${c?`<b class="bd">${c}</b>`:''}</button>`).join('')}</div></label>${pane}
     ${packRows(f)}<div id="vtSelBox"></div><div class="auto" id="calcBox"></div><div id="kCost"></div>`}
  else if(f.kind==='dgl'){const src=C.kd.get(f.item);const kg=src?src.kg:0,bags=src?src.bags:0;
    body=`${selItem(f)}<div class="auto">${f.kind==='dg'?'Bán thành phẩm ở nhà máy':'Ở kho đông'}: <b>${kg>0.001?fm(kg)+' kg':(f.kind==='dg'?'không cân':'0 kg')}</b>${bags>0?' · '+fm(bags)+' bịch':''}${f.kind==='dgl'&&src&&src.since?' · gửi từ '+dmy(src.since):''}</div>
     ${it.bich?`<div class="grid2">${inp(f,'bagsUse',f.kind==='dg'?'Lấy ra bao nhiêu bịch':'Lấy về bao nhiêu bịch','0','numeric')}${inp(f,'bagW','Trọng lượng 1 bịch (kg)',bags>0?'TB '+String(r3(kg/bags)).replace('.',','):'VD: 25')}</div>`:inp(f,'kgUse',f.kind==='dg'?'Bán thành phẩm dùng (kg)':'Số kg lấy về','để trống = bằng kg thành phẩm')}
     ${f.kind==='dgl'?xeSel(f):''}${packRows(f)}<div class="auto" id="calcBox"></div>`}
  else if(f.kind==='xuat'){const TH=thues(),fromT=f.src.startsWith('t:'),toT=f.dest.startsWith('t:');
    const SRC=[['sx','⚙️ Sản xuất'],['nm','🏭 Kho NM'],...TH.map(k=>['t:'+k.id,'❄️ '+(TH.length>1?k.n.replace('Kho đông ',''):'Kho thuê')])];
    const DST=[['ban','🛒 Bán tại NM'],['hn','🏙️ Kho HN'],...TH.map(k=>['t:'+k.id,'❄️ '+(TH.length>1?k.n.replace('Kho đông ',''):'Kho thuê')]),['nm','🏭 Về kho NM'],['mau','🎁 Hàng mẫu']];
    const okD=d=>fromT?(d==='hn'||d==='nm'):(d!=='nm');if(!okD(f.dest))f.dest=fromT?'hn':'hn';
    body=`<label class="f"><span class="lab">Từ đâu</span><div class="sl">${SRC.map(([k,t])=>`<button data-src="${k}" class="${f.src===k?'on':''}">${t}</button>`).join('')}</div></label>
     <label class="f"><span class="lab">Đến</span><div class="sl">${DST.map(([k,t])=>`<button data-dest="${k}" class="${f.dest===k?'on':''}" ${okD(k)?'':'disabled style="opacity:.35"'}>${t}</button>`).join('')}</div></label>`;
    let grp='';
    if(fromT){const kid=f.src.slice(2);grp=items().map(i=>{const GL=liveGs(C,kid,i.id);if(!GL.length)return '';return `<div class="sec">${esc(i.name)} · đang ở ❄️ ${esc(khoX(kid).n)}</div><div class="group">${GL.map(G=>{const days=Math.max(1,dDiff(G.date,f.date||today())+1);return `<div class="row"><div class="grow"><div class="t">${gsLbl(G)} <span class="chip ${G.t==='tp'?'':'b'}">${G.t==='tp'?'TP':'BTP'+(G.lot?' · lô '+esc(G.lot):'')}</span></div><div class="s">gửi ${dmy(G.date)} · ${days} ngày · còn ${fm(G.n)} ${G.t==='tp'?'gói':G.w>0?'bịch':'kg'}</div></div><input class="xq" data-xs="${esc(G.gid)}" value="${esc(f.q['G|'+G.gid]??'')}" inputmode="decimal" placeholder="${G.t==='tp'?'gói':G.w>0?'bịch':'kg'}"></div>`}).join('')}</div>`}).join('')}
    else{const sxDay=f.date||today(),packed=new Map();if(f.src==='sx')for(const l of liveLogs())if(!isCh(l)&&(l.kind==='dg'||l.kind==='dgl')&&l.date===sxDay)for(const p of l.packs||[]){const k=packKey(tpId(l.item),p.g);packed.set(k,(packed.get(k)||0)+num(p.q))}
      grp=items().filter(i=>!(toT&&isMat(i))).map(i=>{let T=[...C.tp.entries()].filter(([k,q])=>q>0&&k.split('|')[0]===i.id).sort((a,b)=>+a[0].split('|')[1]-+b[0].split('|')[1]);let LL=liveLots(C,i.id);
        if(f.src==='sx'){T=T.map(([k,q])=>[k,Math.min(q,packed.get(k)||0)]).filter(([k,q])=>q>0);LL=LL.filter(x=>x.date===sxDay)}if(!T.length&&!LL.length)return '';
      return `<div class="sec">${esc(i.name)}</div><div class="group">${T.map(([k,q])=>`<div class="row"><div class="grow"><div class="t">Gói ${packLabel(+k.split('|')[1])} <span class="chip">TP</span></div><div class="s">còn ${fm(q)} gói</div></div><input class="xq" data-xk="${esc(k)}" value="${esc(f.q[k]??'')}" inputmode="numeric" placeholder="gói"></div>`).join('')}
       ${LL.map(x=>lotRows(x).map(r=>{const k=i.id+'|'+x.lot+'|'+r.w;return `<div class="row"><div class="grow"><div class="t">${r.w?'Bịch '+fm(r.w)+' kg':'BTP rời'} <span class="chip b">BTP · lô ${esc(x.lot)}</span></div><div class="s">còn ${r.w?fm(r.n)+' bịch':fm(r.n)+' kg'}</div></div><input class="xq" data-xl="${esc(k)}" value="${esc(f.q['L|'+k]??'')}" inputmode="${r.w?'numeric':'decimal'}" placeholder="${r.w?'bịch':'kg'}"></div>`}).join('')).join('')}</div>`}).join('')}
    body+=(grp||`<div class="empty">${fromT?'Kho này đang trống.':f.src==='sx'?'Hôm nay chưa có hàng làm ra (đóng gói / BTP).':'Không có thành phẩm hay bán thành phẩm tồn ở nhà máy.'}</div>`)+(toT?'<div class="tiny muted" style="margin:4px">Hàng mát (mía, dứa mát, dứa quả…) không hiện khi gửi kho đông thuê.</div>':'')+`<div class="auto" id="xTot">Gõ số lượng muốn xuất.</div>
     ${f.dest==='hn'&&!fromT?`<label class="chk"><input type="checkbox" data-f="mau" ${f.mau?'checked':''}> <span>Phần thành phẩm còn lại của các mặt hàng vừa xuất ghi vào <b>Hàng mẫu</b></span></label>`:''}`;
    body+=xeSel(f)}
  v.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><h1 class="big" style="margin:0"><span class="kn" style="background:${K.c}">${KORDER.indexOf(f.kind)+1}</span> ${K.n}</h1><button class="btn sm" id="fX">✕ Đóng</button></div>
   <label class="f" style="margin-top:10px"><span class="lab">Ngày</span><input type="date" data-f="date" value="${esc(f.date)}" max="${today()}" class="sxin"></label>
   ${body}${laborBox(f)}${inp(f,'note','Ghi chú (nếu có)','','text')}<div id="fMsg"></div><button class="btn block pri sxsave" id="fSave">Lưu</button>`;
  bindForm()}
function xeSel(f,lab){const L=cfg().xe||[];return `<label class="f"><span class="lab">${lab||'Xe'}</span><select data-f="xe" class="sxsel"><option value="">— Chọn xe —</option>${L.map(x=>`<option ${f.xe===x?'selected':''}>${esc(x)}</option>`).join('')}<option value="__o" ${f.xe==='__o'?'selected':''}>+ Xe khác… (gõ biển số)</option></select></label>${f.xe==='__o'?inp(f,'xeO','Biển số xe khác','VD: 29C-12345','text'):''}`}
const xeVal=f=>f.xe==='__o'?String(f.xeO||'').trim().toUpperCase():String(f.xe||'').trim();
function bindForm(){const f=S.form;
  $('#fX').onclick=()=>{S.form=null;render()};
  $$('[data-f]').forEach(el=>{const k=el.dataset.f;const h=()=>{f[k]=el.type==='checkbox'?el.checked:el.value;if(k==='item'){f.packs=packsDefault(el.value);f.q={};f.pl=null;f.fb={};sxB(f);render()}else if(k==='nvl'){const t=tpsOfNvl(el.value)[0];f.item=t?t.id:'';f.ncc='';f.nccQ='';f.packs=packsDefault(f.item);f.pl=null;sxB(f);render()}else if(k==='ncc'||k==='date'||k==='xe'||k==='hasB'||k==='fromB'||k==='now')render();else upd()};el.oninput=h;el.onchange=h});
  $$('[data-p]').forEach(el=>{const h=()=>{f.packs[+el.dataset.p][el.dataset.pk]=el.value;upd()};el.oninput=h;el.onchange=h});
  $$('[data-pl]').forEach(el=>{const k=el.dataset.plk;if(k==='g')el.onchange=()=>{f.pl[+el.dataset.pl].g=+el.value;render()};else{const h=()=>{f.pl[+el.dataset.pl].q=el.value;upd()};el.oninput=h;el.onchange=h}});
  $$('[data-plrm]').forEach(b=>b.onclick=()=>{f.pl.splice(+b.dataset.plrm,1);render()});
  const pla=$('#plAdd');if(pla)pla.onclick=()=>{const P=tpPacks(itemOf(f.item)),used=new Set(f.pl.map(r=>+r.g));f.pl.push({g:P.find(g=>!used.has(g))||0,q:''});render()};
  $$('[data-prm]').forEach(b=>b.onclick=()=>{f.packs.splice(+b.dataset.prm,1);render()});
  const pa=$('#pAdd');if(pa)pa.onclick=()=>{const used=new Set(f.packs.map(p=>gOf(p.w,p.u)));const nx=(itemOf(f.item).packs||[]).find(p=>!used.has(gOf(p[0],p[1])));f.packs.push(nx?{w:String(nx[0]).replace('.',','),u:nx[1],q:''}:{w:'',u:'g',q:''});render()};
  $$('[data-dest]').forEach(b=>b.onclick=()=>{if(b.disabled)return;f.dest=b.dataset.dest;render()});
  $$('[data-src]').forEach(b=>b.onclick=()=>{f.src=b.dataset.src;f.q={};render()});
  $$('[data-ds]').forEach(b=>b.onclick=()=>{f.ds=b.dataset.ds;render()});
  $$('[data-ft]').forEach(el=>el.oninput=()=>{f.ft[el.dataset.ft]=el.value;upd()});
  $$('[data-fk]').forEach(el=>el.oninput=()=>{f.fk[el.dataset.fk]=el.value;upd()});
  $$('[data-xs]').forEach(el=>el.oninput=()=>{f.q['G|'+el.dataset.xs]=el.value;xTot()});
  $$('[data-br]').forEach(el=>{const h=()=>{f.br[+el.dataset.br][el.dataset.brk]=el.value;upd()};el.oninput=h;el.onchange=h});
  $$('[data-brm]').forEach(b=>b.onclick=()=>{f.br.splice(+b.dataset.brm,1);render()});
  const bra=$('#brAdd');if(bra)bra.onclick=()=>{f.br.push({w:'',n:''});render()};
  $$('[data-fb]').forEach(el=>el.oninput=()=>{f.fb[el.dataset.fb]=el.value;upd()});
  $$('[data-xl]').forEach(el=>el.oninput=()=>{f.q['L|'+el.dataset.xl]=el.value;xTot()});
  $$('[data-xt]').forEach(b=>b.onclick=()=>{f.xt=b.dataset.xt;f.q={};render()});
  $$('[data-xk]').forEach(el=>el.oninput=()=>{f.q[el.dataset.xk]=el.value;xTot()});
  $$('[data-xg]').forEach(el=>el.oninput=()=>{f.q['k|'+el.dataset.xg]=el.value});
  $$('[data-xb]').forEach(el=>el.oninput=()=>{f.q['b|'+el.dataset.xb]=el.value;const C=calc(),b=C.btp.get(el.dataset.xb);if(b&&b.bags>0){const kg=r3(num(el.value)*b.kg/b.bags);const g=$(`[data-xg="${el.dataset.xb}"]`);if(g&&!f.q['k|'+el.dataset.xb+'#t']){g.value=kg?String(kg).replace('.',','):'';f.q['k|'+el.dataset.xb]=g.value}}});
  bindNcc();$('#fSave').onclick=save;upd();if(f.kind==='xuat')xTot()}
function xSel(f){const tp=[],bl=[],gl=[],C=calc();for(const [k,v] of Object.entries(f.q||{})){const q=num(v);if(!q)continue;if(k.startsWith('G|')){const G=C.gs.get(k.slice(2));if(G)gl.push({G,n:q,kg:r3(q*gsU(G))});continue}if(k.startsWith('L|')){const [id,lot,w]=k.slice(2).split('|');bl.push({item:id,lot,w:+w,n:q,kg:r3(+w?+w*q:q),bags:+w?q:0})}else if(k.includes('|')&&!k.startsWith('k|')&&!k.startsWith('b|')){const [id,g]=k.split('|');tp.push({item:id,g:+g,q})}}return {tp,bl,gl}}
function xTot(){const e=$('#xTot');if(!e)return;const f=S.form,{tp,bl,gl}=xSel(f);if(gl.length){const kg=r3(gl.reduce((a,x)=>a+x.kg,0));let A={vcIn:0,bocIn:0,luu:0,bocOut:0,vcOut:0,tot:0};for(const x of gl){const o=gsCost(x.G,x.n,f.date||today());for(const k in A)A[k]+=o[k]}
    e.innerHTML=`Lấy ra <b>${fm(kg)} kg</b> từ kho đông thuê → ${f.dest==='nm'?'kho đông NM':'Kho HN'}${xeVal(f)?' · xe '+esc(xeVal(f)):''}<div class="alert w" style="margin-top:8px"><b>Chi phí cộng vào chính hàng này</b><br>Lúc gửi: vận chuyển ${fm(A.vcIn)} · bốc vào ${fm(A.bocIn)}<br>Lưu kho: ${fm(A.luu)} · bốc ra ${fm(A.bocOut)} · vận chuyển ${fm(A.vcOut)}<br><b>Cộng ${fm(A.tot)} đ → +${fm(kg?A.tot/kg:0,0)} đ/kg</b></div>`;return}const gq=tp.reduce((a,x)=>a+x.q,0),gk=r3(tp.reduce((a,x)=>a+x.q*x.g/1000,0)),bn=bl.reduce((a,x)=>a+x.bags,0),bk=r3(bl.reduce((a,x)=>a+x.kg,0));
  e.innerHTML=gq||bk?`Tổng: ${gq?'<b>'+fm(gq)+' gói</b> ('+fm(gk)+' kg)':''}${gq&&bk?' + ':''}${bk?'<b>'+(bn?fm(bn)+' bịch':'')+'</b> ('+fm(bk)+' kg BTP)':''} = <b>${fm(r3(gk+bk))} kg</b>${xeVal(S.form)?' · xe '+esc(xeVal(S.form)):''}${(()=>{const kg=r3(gk+bk),d=f.dest;if(!kg)return '';if(d.startsWith('t:')){const k=khoX(d.slice(2));return `<div class="alert w" style="margin-top:8px"><b>Chi phí chuyến này</b> (cộng vào hàng gửi khi rời kho thuê)<br>Vận chuyển: ${fm(kg)} kg × ${fm(k.vc)} = ${fm(kg*k.vc)} đ<br>Bốc vào: ${fm(kg/1000,3)} t × ${fm(k.boc)} = ${fm(kg/1000*k.boc)} đ<br>Lưu kho: tính từ ngày gửi, ${fm(k.luu)} đ/tấn/ngày</div>`}if(d==='hn'){const k=khoX('hn');return `<div class="alert w" style="margin-top:8px">Vận chuyển ra Kho HN: ${fm(kg)} kg × ${fm(k.vc)} = <b>${fm(kg*k.vc)} đ</b></div>`}return d==='ban'?'<div class="tiny muted" style="margin-top:6px">Bán tại nhà máy: không tính vận chuyển.</div>':''})()}`:'Gõ số lượng muốn xuất.'}
function nccRank(f,q){const used=new Map();for(const l of liveLogs())if(l.kind==='nvl'&&nvlId(l)===f.nvl&&l.ncc)used.set(l.ncc,(used.get(l.ncc)||0)+1);
  const ws=noAcc(q).trim().split(/\s+/).filter(Boolean);const L=(cfg().ncc||[]).filter((n,i,a)=>a.findIndex(m=>m.name===n.name)===i).filter(n=>{const t=noAcc(n.name+' '+(n.code||''));return ws.every(w=>t.includes(w))});
  return L.sort((a,b)=>(used.get(b.name)||0)-(used.get(a.name)||0)||a.name.localeCompare(b.name,'vi')).slice(0,8)}
function bindNcc(){const f=S.form,q=$('#nccQ'),box=$('#nccL');if(!q)return;
  const show=()=>{const L=nccRank(f,q.value);box.innerHTML=L.map(n=>`<div data-nn="${esc(n.name)}"><b>${esc(n.name)}</b><small>${esc(n.code||'')}</small></div>`).join('')+`<div data-nn="__new" class="nnew">＋ Nhà cung cấp khác…</div>`;box.hidden=false;
    box.querySelectorAll('[data-nn]').forEach(d=>d.onmousedown=e=>{e.preventDefault();const v=d.dataset.nn;if(v==='__new'){f.ncc='__new';f.nccQ='';render();const x=$('[data-f=nccNew]');if(x)x.focus()}else{f.ncc=v;f.nccQ=v;q.value=v;box.hidden=true;upd()}})};
  q.onfocus=show;q.oninput=()=>{f.nccQ=q.value;if(f.ncc&&f.ncc!=='__new'&&q.value!==f.ncc)f.ncc='';show()};q.onblur=()=>setTimeout(()=>box.hidden=true,150)}
function useKg(f,src){const bu=num(f.bagsUse);if(bu){const w=num(f.bagW)||(src&&src.bags>0?src.kg/src.bags:0);return r3(bu*w)}return num(f.kgUse)}
function dgOldKg(f,C){let k=0;for(const [g,v] of Object.entries(f.ft||{}))k+=num(v)*(+g)/1000;for(const [gid,v] of Object.entries(f.fk||{})){const G=C.gs.get(gid);if(G)k+=num(v)*gsU(G)}return r3(k)}
function dgFromRows(f,C){const R=[];for(const x of liveLots(C,f.item))for(const r of lotRows(x)){const n=num((f.fb||{})[x.lot+'|'+r.w]);if(n>0)R.push({lot:x.lot,w:r.w,n,have:r.n})}return R}
function dgFromKg(f,C){return r3(dgFromRows(f,C).reduce((a,r)=>a+(r.w?r.w*r.n:r.n),0))}
function packsKg(f){let kg=0;for(const p of f.packs){const g=gOf(p.w,p.u),q=num(p.q);if(g>0&&q>0)kg+=g*q/1000}return r3(kg)}
function upd(){if(!S.form)return;if(CORDER.includes(S.form.kind))return updCh();const f=S.form,C=calc(),it=itemOf(f.item);const lt=$('#lbTot');if(lt){const t=num(f.hours),o=num(f.ot),gc=cfg().gioCong||8;lt.innerHTML=t||o?'Chính thức: <b>'+fm(num(f.people))+' người · '+fm(t)+' giờ</b> ('+fm(t/gc,2)+' công)'+(o||num(f.pot)?'<br>Tăng ca: <b>'+fm(num(f.pot))+' người · '+fm(o)+' giờ</b> ('+fm(o/gc,2)+' công)':''):'Tổng số giờ = cộng giờ của cả nhóm (VD 5 người × 8 giờ = 40). Tăng ca ghi riêng số người và tổng giờ tăng ca.'}
  f.packs.forEach((p,i)=>{const e=$('#pk'+i);if(e){const g=gOf(p.w,p.u),q=num(p.q);e.textContent=g&&q?'= '+fm(g*q/1000)+' kg':''}});
  const sb=$('#sugBox');if(sb&&f.kind==='sx')sb.innerHTML=sugHTML(f);
  const vb=$('#vtSelBox');if(vb&&f.kind==='dg'){const it2=itemOf(f.item),R=[];for(const p of f.packs||[]){const g=gOf(p.w,p.u);if(g)R.push({g,q:num(p.q)})}vb.innerHTML=vtChoiceHTML(it2,R,f)}
  bindVsel();
  const cb=$('#calcBox');if(!cb)return;
  if(f.kind==='nvl'){const n=nccPick(f),kg=num(f.kg),p=num(f.price),sh=num(f.ship);cb.innerHTML=(kg&&p?`Tiền hàng ${fm(kg)} × ${fm(p)} = ${fm(kg*p)}${sh?'<br>+ Vận chuyển '+fm(sh):''}<br>Giá lô: <b>${fm((kg*p+sh)/kg)} đ/kg</b> · `:'Gõ kg và giá nhập để tính giá lô · ')+`Số lô <b>${esc(lotCode(n.lot||n.code,f.date))}</b>`}
  else if(f.kind==='sx'){const a=num(f.kgIn),av=nvlLeft(C,f.nvl),B=f.hasB?brRows(f):[],bk=r3(B.reduce((s,r)=>s+r.w*r.n,0)),bn=B.reduce((s,r)=>s+r.n,0);const bt=$('#brTot');if(bt)bt.innerHTML=bk?`= <b>${fm(bn)} bịch · ${fm(bk)} kg</b> → vào kho BTP, lô <b>${esc(btpLotCode(f.item,f.date||today()))}</b>`:'';
    cb.innerHTML=`Nguyên liệu còn tồn: <b>${fm(av)} kg</b>${a>av+0.001?' <span style="color:var(--bad)">(đưa vào nhiều hơn tồn)</span>':''}${bk?'<br>Vào kho BTP: <b>'+fm(bk)+' kg</b>'+(a?' ('+fm(bk/a*100,1)+'% so với nguyên liệu)':''):''}<br>Tỷ lệ ca = (kg vào kho BTP + kg đóng gói luôn ở ③) / kg nguyên liệu.`}
  else if(f.kind==='dg'){const kc=$('#kCost');if(kc){const FK=Object.entries(f.fk||{}).map(([g,v])=>({G:C.gs.get(g),n:num(v)})).filter(x=>x.G&&x.n>0);if(FK.length){let tot=0,kgk=0;for(const x of FK){const o=gsCost(x.G,x.n,f.date||today());tot+=o.tot;kgk+=o.kg}kc.innerHTML=`<div class="alert w"><b>Phí phần lấy từ kho đông thuê</b> (${fm(kgk)} kg, gồm vận chuyển, bốc vào/ra, lưu kho, chở về)<br><b>Cộng ${fm(tot)} đ → +${fm(kgk?tot/kgk:0,0)} đ/kg</b></div>`}else kc.innerHTML=''}
    const kg=packsKg(f),fk=dgFromKg(f,C)+dgOldKg(f,C);cb.innerHTML=kg||fk?`Thành phẩm <b>${fm(kg)} kg</b>${fk?' · lấy từ kho <b>'+fm(fk)+' kg</b>':''}${f.now&&kg>fk?' · từ sản xuất hôm nay <b>'+fm(r3(kg-fk))+' kg</b>':''}${!f.now&&fk&&kg?' ('+fm(kg/fk*100,1)+'%)':''}`:'Gõ trọng lượng, chọn g/kg và số gói.'}
  else{const kg=packsKg(f),src=f.kind==='dg'?C.btp.get(f.item):C.kd.get(f.item);const use=useKg(f,src);
    cb.innerHTML=kg?`Thành phẩm <b>${fm(kg)} kg</b>${use?' · từ '+fm(use)+' kg ('+fm(kg/use*100,1)+'%)':''}${it.dm&&it.dm.baoBi?'<br>Túi, tem: tự trừ theo số gói':''}`:'Gõ trọng lượng, chọn g/kg và số gói.'}}
function nccPick(f){if(f.ncc==='__new'){const n=String(f.nccNew||'').trim();return {name:n,code:'',lot:autoCode(n),fresh:true}}const nm=f.ncc||String(f.nccQ||'').trim();const x=(cfg().ncc||[]).find(n=>n.name===nm);return x?{name:x.name,code:x.code||'',lot:x.lot||autoCode(x.name)}:{name:nm,code:'',lot:autoCode(nm),fresh:!!nm}}
function autoCode(n){const w=noAcc(n).toUpperCase().replace(/[^A-Z ]/g,'').split(/\s+/).filter(Boolean);if(!w.length)return 'NCC';return (w.length>=3?w.slice(-3).map(x=>x[0]).join(''):w.length===2?w[0][0]+w[1].slice(0,2):w[0].slice(0,3)).padEnd(3,'X')}
function lotCode(code,date){const base=(code||'NCC')+date.slice(8,10)+date.slice(5,7);const used=new Set(liveLogs().filter(l=>l.kind==='nvl'||l.kind==='cnx').map(l=>l.lot));if(!used.has(base))return base;for(let i=2;i<50;i++)if(!used.has(base+'-'+i))return base+'-'+i;return base+'-'+Date.now()%1000}
function newId(date){return 'P'+date.replace(/-/g,'').slice(2)+'-'+Date.now().toString(36).slice(-5)+Math.random().toString(36).slice(2,4)}
async function save(){const f=S.form,C=calc(),it=itemOf(f.item),msg=t=>$('#fMsg').innerHTML='<div class="alert r">'+esc(t)+'</div>';
  const people=num(f.people),hours=num(f.hours),ot=num(f.ot),pot=num(f.pot);
  if(!f.date)return msg('Chọn ngày.');if(f.date>today())return msg('Ngày không được sau hôm nay.');
  const d={kind:f.kind,date:f.date,people,hours,pot,ot,hv:2,note:String(f.note||'').trim(),by:S.uid,at:Date.now()};
  if(f.kind==='nvl'){if(!f.nvl)return msg('Chọn nguyên liệu.');d.nvl=f.nvl}
  else if(f.kind!=='xuat'){if(!f.item)return msg('Chọn mặt hàng.');d.item=f.item;if(f.kind==='sx')d.nvl=f.nvl}
  if(f.kind==='nvl'){const n=nccPick(f);if(!n.name)return msg('Chọn nhà cung cấp.');const kg=num(f.kg);if(kg<=0)return msg('Gõ số kg nhận.');const price=num(f.price),ship=num(f.ship);if(price<=0&&!await ask('Chưa gõ giá nhập. Vẫn lưu (kế toán điền sau)?'))return;Object.assign(d,{ncc:n.name,nccCode:n.code,kg,price,ship,lot:lotCode(n.lot,f.date)});
    if(n.fresh){const c=JSON.parse(JSON.stringify(cfg()));c.ncc.push({name:n.name,code:'',lot:n.lot,fresh:true,by:S.uid});try{await cfgPut(c)}catch(e){}}}
  else if(f.kind==='sx'){const a=num(f.kgIn);if(a<=0)return msg('Gõ số kg nguyên liệu đưa vào.');if(!f.hasB&&!f.pack)return msg('Chọn kết quả ca: vào kho BTP nhà máy hoặc đóng gói luôn (hoặc cả 2).');
    const B=f.hasB?brRows(f):[];if(f.hasB){for(const r of f.br||[]){if((num(r.w)>0)!==(num(r.n)>0)&&(r.w!==''||r.n!==''))return msg('Dòng bịch phải có cả cỡ bịch và số bịch.')}if(!B.length)return msg('Gõ cỡ bịch và số bịch vào kho BTP (hoặc bỏ tích).')}
    const kgOut=r3(B.reduce((s,r)=>s+r.w*r.n,0));if(kgOut>a*1.05&&!await ask(`Vào kho BTP ${fm(kgOut)} kg nhiều hơn nguyên liệu ${fm(a)} kg. Vẫn lưu?`))return;
    Object.assign(d,{kgIn:a,btp:B,kgOut,bags:B.reduce((s,r)=>s+r.n,0),bagW:B.length===1?B[0].w:0,pack:!!f.pack,plan:plRows(f)});if(B.length)d.lot=btpLotCode(tpId(f.item),f.date)}
  else if(f.kind==='dg'){const packs=[];for(const p of f.packs){const g=gOf(p.w,p.u),q=num(p.q);if(!g&&!q)continue;if(!g)return msg('Có dòng chưa gõ trọng lượng.');if(!q)return msg('Có dòng chưa gõ số gói.');packs.push({g,q})}
    if(!packs.length)return msg('Gõ ít nhất 1 quy cách và số gói.');
    const kgTP=r3(packs.reduce((s,p)=>s+p.g*p.q/1000,0)),FR=dgFromRows(f,C);
    const TO=Object.entries(f.ft||{}).map(([g,v])=>({g:+g,q:num(v)})).filter(x=>x.q>0),FK=Object.entries(f.fk||{}).map(([gid,v])=>({gid,n:num(v),G:C.gs.get(gid)})).filter(x=>x.n>0&&x.G);
    if(!f.now&&!FR.length&&!TO.length&&!FK.length)return msg('Chọn lấy hàng từ đâu: tích "Có hàng sản xuất hôm nay" hoặc gõ số lượng ở Kho NM / Kho đông thuê.');
    for(const x of TO){const q0=C.tp.get(packKey(f.item,x.g))||0;if(x.q>q0+1e-9&&!await ask(`Gói ${packLabel(x.g)}: lấy ${fm(x.q)} gói đóng lại nhưng chỉ còn ${fm(q0)}. Vẫn lưu?`))return}
    for(const x of FK)if(x.n>x.G.n+1e-6&&!await ask(`Kho thuê – ${gsLbl(x.G)} gửi ${dmy(x.G.date)}: lấy ${fm(x.n)} nhưng chỉ còn ${fm(x.G.n)}. Vẫn lưu?`))return;
    if(FK.length&&!xeVal(f)&&!await ask('Chưa chọn xe chở từ kho đông thuê về. Vẫn lưu?'))return;
    for(const r of FR)if(r.n>r.have+1e-6&&!await ask(`Lô ${r.lot}: lấy ${fm(r.n)} ${r.w?'bịch':'kg'} nhưng chỉ còn ${fm(r.have)}. Vẫn lưu?`))return;
    const fkB=FK.filter(x=>x.G.t!=='tp'),fk=r3(FR.reduce((a,r)=>a+(r.w?r.w*r.n:r.n),0)+fkB.reduce((a,x)=>a+x.n*gsU(x.G),0)),kgRe=r3(TO.reduce((a,x)=>a+x.q*x.g/1000,0)+FK.filter(x=>x.G.t==='tp').reduce((a,x)=>a+x.n*gsU(x.G),0));
    if(!f.now&&kgTP>(fk+kgRe)*1.05&&!await ask(`Thành phẩm ${fm(kgTP)} kg lớn hơn số lấy từ kho ${fm(fk+kgRe)} kg. Vẫn lưu?`))return;
    {const it3=itemOf(f.item),sel={};for(const p of packs){const sp=vtc().sp[it3.id+'|'+p.g];if(sp)for(const [ma,dm,alts] of sp.m){const c=vtPick(ma,alts,f.vtSel);if(c!==ma)sel[ma]=c}}if(Object.keys(sel).length)d.vtSel=sel}
    Object.assign(d,{packs,kgTP,now:!!f.now,from:FR.map(r=>({lot:r.lot,w:r.w,n:r.n})),kgFrom:fk,kgUse:f.now?Math.max(fk+kgRe,kgTP):fk+kgRe});if(TO.length)d.tpOld=TO;if(kgRe)d.kgRe=kgRe;if(FK.length){d.fromK=FK.map(x=>({gid:x.gid,n:x.n,lot:x.G.lot||'',w:x.G.w||0,t:x.G.t}));d.xe=xeVal(f)}
    const known=new Set((it.packs||[]).map(p=>gOf(p[0],p[1])));const fresh=packs.filter(p=>!known.has(p.g));if(fresh.length){const c=JSON.parse(JSON.stringify(cfg()));const ci=c.items.find(i=>i.id===f.item);if(ci){ci.packs=(ci.packs||[]).concat(fresh.map(p=>p.g>=1000?[r3(p.g/1000),'kg']:[p.g,'g']));try{await cfgPut(c)}catch(e){}}}}
  else if(f.kind==='dgl'){const packs=[];for(const p of f.packs){const g=gOf(p.w,p.u),q=num(p.q);if(!g&&!q)continue;if(!g)return msg('Có dòng chưa gõ trọng lượng.');if(!q)return msg('Có dòng chưa gõ số gói.');packs.push({g,q})}
    if(!packs.length)return msg('Gõ ít nhất 1 quy cách và số gói.');const kgTP=r3(packs.reduce((s,p)=>s+p.g*p.q/1000,0));const src=C.kd.get(f.item);
    const bu=num(f.bagsUse);if(it.bich&&bu&&!num(f.bagW)&&!(src&&src.bags>0))return msg('Gõ trọng lượng 1 bịch.');let use=useKg(f,src);if(!use)use=kgTP;
    if(src&&!(f.kind==='dg'&&src.kg<=0.001)&&use>src.kg+0.5&&!await ask(`Dùng ${fm(use)} kg nhưng ${f.kind==='dg'?'nhà máy':'kho đông'} chỉ còn ${fm(src.kg)} kg. Vẫn lưu?`))return;
    if(use<kgTP*0.95&&!await ask(`Thành phẩm ${fm(kgTP)} kg lớn hơn số dùng ${fm(use)} kg. Vẫn lưu?`))return;
    Object.assign(d,{packs,kgTP,kgUse:use,bagsUse:bu,bagW:num(f.bagW)||(bu?r3(use/bu):0)});if(f.kind==='dgl')d.xe=xeVal(f);
    const known=new Set((it.packs||[]).map(p=>gOf(p[0],p[1])));const fresh=packs.filter(p=>!known.has(p.g));if(fresh.length){const c=JSON.parse(JSON.stringify(cfg()));const ci=c.items.find(i=>i.id===f.item);if(ci){ci.packs=(ci.packs||[]).concat(fresh.map(p=>p.g>=1000?[r3(p.g/1000),'kg']:[p.g,'g']));try{await cfgPut(c)}catch(e){}}}}
  else if(f.kind==='xuat'){const lines=[],X=xSel(f),fromT=f.src.startsWith('t:'),toT=f.dest.startsWith('t:');
    for(const x of fromT?X.gl:[]){if(x.n>x.G.n+1e-6&&!await ask(`${itemOf(x.G.item).name} – ${gsLbl(x.G)} gửi ${dmy(x.G.date)}: lấy ${fm(x.n)} nhưng chỉ còn ${fm(x.G.n)}. Vẫn lưu?`))return;lines.push({t:'gs',gid:x.G.gid,item:x.G.item,n:x.n,kg:x.kg,bags:x.G.t!=='tp'&&x.G.w>0?x.n:0})}
    if(fromT){X.tp=[];X.bl=[]}
    for(const x of X.tp){const q0=C.tp.get(packKey(x.item,x.g))||0;if(x.q>q0+1e-9&&!await ask(`${itemOf(x.item).name} ${packLabel(x.g)}: xuất ${fm(x.q)} gói nhưng chỉ còn ${fm(q0)}. Vẫn lưu?`))return;lines.push({t:'tp',item:x.item,g:x.g,q:x.q})}
    for(const x of X.bl){const L=C.bix.get(x.item+'|'+x.lot),have=L?(x.w?(L.s[x.w]||0):L.loose):0;if(x.n>have+1e-6&&!await ask(`${itemOf(x.item).name} lô ${x.lot}: xuất ${fm(x.n)} ${x.w?'bịch':'kg'} nhưng chỉ còn ${fm(have)}. Vẫn lưu?`))return;lines.push({t:'bl',item:x.item,lot:x.lot,w:x.w,n:x.n,kg:x.kg,bags:x.bags})}
    if(!lines.length)return msg('Gõ số lượng xuất.');Object.assign(d,{dest:toT?'thue':f.dest,lines,xe:xeVal(f),src:fromT?'thue':f.src});if(toT){d.kho=f.dest.slice(2);const k=khoX(d.kho);d.rate={luu:k.luu,boc:k.boc,vc:k.vc}}if(fromT)d.srcKho=f.src.slice(2);
    if(toT&&lines.some(x=>isMat(itemOf(x.item)))&&!await ask('Có hàng mát trong phiếu gửi kho đông thuê. Vẫn lưu?'))return;
    if(f.dest==='hn'&&f.mau){const rest=[],its=new Set(lines.filter(x=>x.t==='tp').map(x=>x.item));for(const [k,q0] of C.tp.entries()){const [id,g]=k.split('|');if(!its.has(id))continue;const q=q0-num(f.q[k]);if(q>0)rest.push({t:'tp',item:id,g:+g,q})}if(rest.length)d.mauLines=rest}}
  if(ot&&!pot)return msg('Gõ số người tăng ca.');if(!people||!(hours||ot)){if(!await ask('Chưa ghi số người / tổng số giờ làm. Vẫn lưu?'))return}
  const btn=$('#fSave');btn.disabled=true;btn.textContent='Đang lưu…';
  try{const id=newId(f.date);await S.db.doc('mlog/'+id).set(d);
    if(d.mauLines){const m={kind:'xuat',date:f.date,dest:'mau',lines:d.mauLines,people:0,hours:0,hv:2,note:'Phần còn lại sau xuất Hà Nội',by:S.uid,at:Date.now()+1};delete d.mauLines;await S.db.doc('mlog/'+newId(f.date)).set(m)}
    toast('✓ Đã lưu '+KIND[f.kind].n.toLowerCase());S.form=null;S.tab='home';if(f.kind==='dgl')S.post={item:tpId(d.item),packs:d.packs};render();scrollTo(0,0)}
  catch(e){if(e&&e.code==='queued'){toast('⏳ Mạng yếu: đã giữ phiếu trên máy, app tự gửi lại');S.form=null;S.tab='home';render();return}btn.disabled=false;btn.textContent='Lưu';msg('Chưa lưu được: '+(e.message||'lỗi mạng')+'. Thử lại.')}}

function viewPost(v){const p=S.post,it=itemOf(p.item);
  v.innerHTML=`<h1 class="big"><span class="kn" style="background:${KIND.dgl.c}">5</span> Đóng gói lại</h1><div class="alert g">✓ Đã lưu đóng gói lại<br>${esc(it.name)}: ${p.packs.map(x=>fm(x.q)+' × '+packLabel(x.g)).join(' + ')}</div>
   <div class="auto">Bước tiếp theo: <b>xuất hàng</b> đi Hà Nội hoặc gửi lại kho đông.</div>
   <button class="sxbig" id="pX" style="background:${KIND.xuat.c}"><span class="n">4</span><span><b>Xuất hàng ngay</b><small>Mở sẵn phiếu xuất với số túi vừa đóng</small></span></button><button class="btn block" id="pL">Để sau – về màn hình chính</button>`;
  $('#pX').onclick=()=>{const q={};for(const x of p.packs){const k=packKey(p.item,x.g);q[k]=String((+q[k]||0)+x.q)}S.post=null;openForm('xuat',{dest:'hn',xt:'tp',q})};
  $('#pL').onclick=()=>{S.post=null;render()}}

/* ---------------- CHI TIẾT / SỬA PHIẾU ---------------- */
function sheet(title,html){const s=$('#sheet');s.innerHTML=`<div class="pane"><div class="bar"><h3>${title}</h3><button class="btn sm" id="shX">✕</button></div><div style="overflow:auto;padding:14px 16px 22px">${html}</div></div>`;s.hidden=false;
  const close=()=>{s.hidden=true;s.innerHTML='';if(S._pend){S._pend=false;render()}};$('#shX').onclick=close;s.onclick=e=>{if(e.target===s)close()};return close}
function logDetail(l){if(!l)return;if(isCh(l))return editSheet(l);const C=calc();const mine=l.by===S.uid,adm=isAdmin();const canEdit=adm||(mine&&l.date===today()&&!l.deleted);
  let det=`<div class="s">${logSum(l)}</div>`;
  if(isCh(l))det+=detCh(l);
  if(l.kind==='sx'){const u=C.use.get(l.id)||[];det+=`<div class="tiny muted" style="margin-top:4px">Lô đã dùng: ${u.map(x=>esc(x.lot)+' '+fm(x.kg)+' kg').join(' · ')||'—'}</div>`}
  if(l.xe)det+=`<div class="tiny muted">Xe: ${esc(l.xe)}</div>`;if(l.note)det+=`<div class="tiny">📝 ${esc(l.note)}</div>`;
  if(l.edits&&l.edits.length)det+=`<div class="tiny muted" style="margin-top:4px">Đã sửa: ${l.edits.map(e=>esc(nameOf(e.by))+' '+new Date(e.at).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})+' ('+esc(e.what)+')').join('; ')}</div>`;
  let ed='';if(canEdit&&!l.deleted){ed=`<div class="sec">Nhân công</div><div class="grid2"><label class="f"><span class="lab">Số người</span><input id="eP" value="${fm(l.people)}" inputmode="numeric"></label></div><div class="grid2"><label class="f"><span class="lab">Tổng số giờ làm</span><input id="eH" value="${String(HW(l)||'').replace('.',',')}" inputmode="decimal"></label></div><div class="grid2"><label class="f"><span class="lab">Số người tăng ca</span><input id="ePo" value="${num(l.pot)?fm(l.pot):''}" inputmode="numeric"></label><label class="f"><span class="lab">Tổng giờ tăng ca</span><input id="eO" value="${String(HO(l)||'').replace('.',',')}" inputmode="decimal"></label></div>`;
    if((l.kind==='nvl'||l.kind==='cnx')&&adm)ed+=`<div class="sec">Giá mua (kế toán điền theo phiếu MISA)</div><div class="grid2"><label class="f"><span class="lab">Đơn giá (đ/kg)</span><input id="ePr" value="${l.price?fm(l.price):''}" inputmode="decimal"></label><label class="f"><span class="lab">Vận chuyển (đ)</span><input id="eSh" value="${l.ship?fm(l.ship):''}" inputmode="decimal"></label></div><label class="f"><span class="lab">Chi phí khác (đ)</span><input id="eEx" value="${l.extra?fm(l.extra):''}" inputmode="decimal"></label><label class="f"><span class="lab">Số phiếu MISA</span><input id="eMs" value="${esc(l.misa||'')}"></label>`;
    ed+=`<div id="eMsg"></div><button class="btn block pri" id="eSave">Lưu thay đổi</button><button class="btn block" id="eDel" style="color:var(--bad)">Xoá phiếu</button>`}
  const close=sheet(`${KIND[l.kind].n} · ${dmy(l.date)}`,`${det}<div class="tiny muted" style="margin-top:6px">Người nhập: ${esc(nameOf(l.by))} · ${new Date(l.at).toLocaleString('vi-VN')}</div>${ed}`);
  if(!ed)return;
  $('#eSave').onclick=async()=>{const p={people:num($('#eP').value),hours:num($('#eH').value),ot:num($('#eO').value),pot:num($('#ePo').value),hv:2};const what=[];if(p.people!==num(l.people)||p.hours!==HW(l)||p.ot!==HO(l)||p.pot!==num(l.pot))what.push('công '+hTxt(l)+' → '+hTxt(p));
    if($('#ePr')){p.price=num($('#ePr').value);p.extra=num($('#eEx').value);p.ship=num($('#eSh').value);p.misa=$('#eMs').value.trim();if(p.price!==num(l.price)||p.extra!==num(l.extra)||p.ship!==num(l.ship))what.push('giá')}
    if(what.length)p.edits=(l.edits||[]).concat([{by:S.uid,at:Date.now(),what:what.join(', ')}]);
    try{await S.db.doc('mlog/'+l.id).update(p);toast('✓ Đã lưu');close()}catch(e){$('#eMsg').innerHTML='<div class="alert r">Chưa lưu được.</div>'}};
  $('#eDel').onclick=async()=>{if(!await ask('Xoá phiếu này? (Phiếu được đánh dấu đã xoá, Quản lý vẫn xem lại được.)'))return;try{await S.db.doc('mlog/'+l.id).update({deleted:true,edits:(l.edits||[]).concat([{by:S.uid,at:Date.now(),what:'xoá'}])});toast('Đã xoá phiếu');close()}catch(e){toast('Chưa xoá được')}}}

/* ---------------- TỒN KHO ---------------- */
function viewStock(v){const C=calc();let h='<h1 class="big">Tồn kho</h1>';const TH=thues();S.ui.stk=S.ui.stk||'nm';
  const ST=[['nm','🏭 Kho NM'],...TH.map(k=>['t:'+k.id,'❄️ '+(TH.length>1?k.n.replace('Kho đông ',''):'Kho thuê')]),['hn','🏙️ Kho HN'],['nvl','🌾 Nguyên liệu']];
  h+=`<div class="sl" style="margin-bottom:10px">${ST.map(([k,t])=>`<button data-stk="${k}" class="${S.ui.stk===k?'on':''}">${t}</button>`).join('')}</div>`;
  const nv=nvls().map(i=>{const L=(C.lots.get(i.id)||[]).filter(x=>x.left>0.001);return L.length?`<div class="row"><div class="grow"><div class="t">${esc(i.name)} · ${fm(nvlLeft(C,i.id))} kg</div><div class="s">${L.map(x=>esc(x.lot)+' ('+dmy(x.date)+') '+(x.th?fm(x.thLeft)+' thùng · ':'')+fm(x.left)+' kg').join(' · ')}</div></div></div>`:''}).join('');
  const bt=items().map(i=>{const LL=liveLots(C,i.id);if(!LL.length)return '';const k=LL.reduce((a,x)=>a+x.kg,0),n=LL.reduce((a,x)=>a+x.bags,0);return `<div class="row"><div class="grow"><div class="t">${esc(i.name)}</div><div class="s">${LL.map(x=>'<b>Lô '+esc(x.lot)+'</b>: '+lotRows(x).map(lotRowTxt).join(', ')).join('<br>')}</div></div><div class="num">${fm(k)} kg${n?'<br><span class="tiny">'+fm(n)+' bịch</span>':''}</div></div>`}).join('');
  const kd=items().map(i=>{const b=C.kd.get(i.id);return b&&Math.abs(b.kg)>0.001?`<div class="row"><div class="grow"><div class="t">${esc(i.name)}</div><div class="s">${b.since?'gửi từ '+dmy(b.since)+' · '+Math.round((new Date(today())-new Date(b.since))/864e5)+' ngày':''}</div></div><div class="num">${fm(b.kg)} kg${b.bags?' · '+fm(b.bags)+' bịch':''}</div></div>`:''}).join('');
  const tp=[...C.tp.entries()].filter(([k,q])=>Math.abs(q)>1e-9).sort().map(([k,q])=>{const [id,g]=k.split('|');return `<div class="row"><div class="grow t">${esc(itemOf(id).name)} ${packLabel(+g)}</div><div class="num" style="${q<0?'color:var(--bad)':''}">${fm(q)} gói</div></div>`}).join('');
  const st=S.ui.stk;
  if(st==='nvl')h+=`<div class="sec">Nguyên liệu (theo lô)</div><div class="group">${nv||'<div class="empty">Không có.</div>'}</div>`;
  else if(st==='nm')h+=`<div class="sec">🏭 BTP kho đông nhà máy (theo lô)</div><div class="group">${bt||'<div class="empty">Không có.</div>'}</div>
   <div class="sec">🏭 Thành phẩm ở nhà máy</div><div class="group">${tp||'<div class="empty">Không có.</div>'}</div>`;
  else if(st==='hn'){const from=addDays(today(),-29),M=new Map();for(const l of liveLogs())if(!isCh(l)&&l.kind==='xuat'&&l.dest==='hn'&&l.date>=from)for(const x of l.lines||[]){const id=tpId(x.item),kg=x.t==='tp'?num(x.q)*x.g/1000:num(x.kg);const o=M.get(id)||{kg:0,n:0};o.kg+=kg;o.n++;M.set(id,o)}
    h+=`<div class="auto">Hàng đã chuyển ra <b>Kho Hà Nội</b> 30 ngày qua (theo phiếu xuất). Kho HN bán trên app bán hàng.</div><div class="group">${[...M.entries()].map(([id,o])=>`<div class="row"><div class="grow t">${esc(itemOf(id).name)}</div><div class="num">${fm(o.kg)} kg</div></div>`).join('')||'<div class="empty">Không có.</div>'}</div>`}
  else{const kid=st.slice(2),k=khoX(kid),GL=liveGs(C,kid).slice().sort((a,b)=>a.date.localeCompare(b.date));let tk=0,tc=0;const T=today(),AG=[[0,30,'0–30 ngày'],[31,90,'31–90 ngày'],[91,180,'91–180 ngày'],[181,1e9,'Trên 180 ngày']].map(a=>({a,kg:0,n:0}));
    const rows=GL.map(G=>{const o=gsCost(G,G.n,T),age=dDiff(G.date,T)+1;tk+=o.kg;tc+=o.acc;const g=AG.find(x=>age>=x.a[0]&&age<=x.a[1]);g.kg+=o.kg;g.n++;
      return `<div class="row"><div class="grow"><div class="t">${esc(itemOf(G.item).name)} · ${gsLbl(G)} <span class="chip ${G.t==='tp'?'':'b'}">${G.t==='tp'?'TP':'BTP'+(G.lot?' lô '+esc(G.lot):'')}</span>${age>90?` <span class="chip r">${fm(age)} ngày</span>`:''}</div>${G.name?`<div class="tiny muted">${esc(G.name)}</div>`:''}<div class="s">gửi ${G.date.split('-').reverse().join('/')} · ${fm(age)} ngày${G.fd&&G.fd!==G.date?' · tính phí từ '+G.fd.split('-').reverse().join('/'):''} · còn ${fm(G.n)} ${G.t==='tp'?'gói':G.w>0?'thùng':'kg'}</div><div class="s">vận chuyển ${fm(o.vcIn)} · bốc vào ${fm(o.bocIn)} · lưu kho ${fm(o.luu)}</div></div><div class="num">${fm(o.kg)} kg<br><span class="tiny">${fm(o.acc)} đ</span><br><span class="tiny"><b>+${fm(o.kg?o.acc/o.kg:0,0)} đ/kg</b></span></div></div>`});
    const old=AG[2].n+AG[3].n,oldKg=AG[2].kg+AG[3].kg;
    h+=`<div class="auto">❄️ <b>${esc(k.n)}</b> · ${fm(tk)} kg · phí lưu kho mỗi ngày ${fm(tk/1000*k.luu)} đ (≈ ${fm(tk/1000*k.luu*30)} đ/tháng) · đã phát sinh ${fm(tc)} đ</div>
    ${GL.length?`<div class="sec">Tuổi hàng (tính từ ngày gửi gốc)</div><table class="gt"><tr><th>Nhóm tuổi</th><th>Số lô</th><th>Kg</th><th>Phí lưu kho/tháng</th></tr>${AG.map(x=>`<tr${x.a[0]>90&&x.n?' style="color:var(--bad)"':''}><td>${x.a[2]}</td><td>${x.n}</td><td>${fm(x.kg)}</td><td>${fm(x.kg/1000*k.luu*30)}</td></tr>`).join('')}</table>
    ${old?`<div class="alert w" style="margin-top:8px">⚠️ <b>${old} lô gửi trên 90 ngày</b> · ${fm(oldKg)} kg · tốn ≈ ${fm(oldKg/1000*k.luu*30)} đ/tháng tiền lưu kho. Nên kiểm tra chất lượng và xuất lô cũ trước (danh sách dưới xếp lô cũ nhất lên đầu).</div>`:''}`:''}
    <div class="sec">Theo lần gửi – lô cũ nhất trước</div><div class="group">${rows.join('')||'<div class="empty">Kho này đang trống.</div>'}</div>`}
  v.innerHTML=h;$$('[data-stk]').forEach(b=>b.onclick=()=>{S.ui.stk=b.dataset.stk;render()})}

/* ---------------- ĐÃ NHẬP ---------------- */
function viewList(v){if(xw()==='ch')return viewListCh(v);const n=S.ui.lp;const from=n==='all'?'0000':addDays(today(),-(+n-1));const L=modeLogs(S.logs).filter(l=>l.date>=from&&(isAdmin()||!l.deleted)).sort((a,b)=>(b.date+String(b.at)).localeCompare(a.date+String(a.at)));
  v.innerHTML=`<h1 class="big">Đã nhập${xw()==='ch'?' · Xưởng chuối':''}</h1>${xw()==='ch'?'':`<div class="card" style="margin-bottom:12px"><div class="t" style="margin-bottom:8px">📄 Báo cáo sản xuất thực tế</div><div class="grid2"><label class="f"><span class="lab">Từ ngày</span><input type="date" id="rpF" value="${S.ui.rpF||today()}" max="${today()}"></label><label class="f"><span class="lab">Đến ngày</span><input type="date" id="rpT" value="${S.ui.rpT||today()}" max="${today()}"></label></div><button class="btn block pri" id="rpGo">Xem báo cáo</button></div>`}<div class="opt" style="margin-bottom:10px">${[['1','Hôm nay'],['7','7 ngày'],['31','31 ngày'],['all','Tất cả']].map(([k,l])=>`<button data-lp="${k}" class="${n===k?'on':''}">${l}</button>`).join('')}</div>
   <div class="group">${L.map(logRow).join('')||'<div class="empty">Không có phiếu.</div>'}</div>`;
  $$('[data-lp]').forEach(b=>b.onclick=()=>{S.ui.lp=b.dataset.lp;render()});bindLogRows();
  if($('#rpGo'))$('#rpGo').onclick=()=>{const f=$('#rpF').value,t=$('#rpT').value;if(!f||!t||f>t)return toast('Chọn lại khoảng ngày');S.ui.rpF=f;S.ui.rpT=t;openReport(f,t)}}

/* v146: Đã nhập xưởng chuối – mặc định hôm nay, gom theo mục (Kế hoạch đầu tiên), bấm mục xem chi tiết, ô tìm kiếm */
function viewListCh(v){const n=S.ui.lpc||'1';S.ui.lo=S.ui.lo||{};
  v.innerHTML=`<h1 class="big">Đã nhập · Xưởng chuối</h1><input id="lQ" class="sxin" placeholder="🔍 Tìm công việc: mẻ, lô, NCC, sản phẩm, người nhập…" value="${esc(S.ui.lq||'')}" style="margin-bottom:8px"><div class="opt" style="margin-bottom:10px">${[['1','Hôm nay'],['7','7 ngày'],['31','31 ngày'],['all','Tất cả']].map(([k,l])=>`<button data-lpc="${k}" class="${n===k?'on':''}">${l}</button>`).join('')}</div><div id="lBody"></div>`;
  const body=()=>{const from=n==='all'?'0000':addDays(today(),-(+n-1)),q=noAcc(S.ui.lq||'').trim(),hit=t=>!q||noAcc(t).includes(q);
    const L=modeLogs(S.logs).filter(l=>l.date>=from&&(isAdmin()||!l.deleted)).sort((a,b)=>(b.date+String(b.at)).localeCompare(a.date+String(a.at)));
    const txt=l=>[KIND[l.kind].n,dmy(l.date),logSum(l).replace(/<[^>]+>/g,' '),nameOf(l.by),l.note||''].join(' ');
    const pl=Object.values(S.plans||{}).filter(p=>p&&p.date>=from).sort((a,b)=>a.date.localeCompare(b.date));
    const ptxt=p=>'Kế hoạch xuất xưởng '+dmy(p.date)+' '+dowVN(p.date)+' '+Object.entries(p.q||{}).map(([id,x])=>prodOf(id).name+' '+x).join(' ')+' '+nameOf(p.by);
    const rq=liveReqs().filter(r=>(r.status==='pending'||new Date(r.at+7*36e5).toISOString().slice(0,10)>=from));
    const rtxt=r=>(EDT(r)?(r.type==='del'?'Xoá phiếu ':'Sửa phiếu ')+(r.what||''):(r.type==='rut'?'Rút ':'Siết ')+fm(r.kg)+' kg')+' '+dmy(r.date)+' '+nameOf(r.by)+' '+(ST[r.status]||['',''])[1];
    const G=[['kh','0','Kế hoạch','#6b4fa3',pl.filter(p=>hit(ptxt(p))),xs=>'xuất xưởng '+xs.map(p=>dmy(p.date)).join(' · '),p=>`<div class="row tap" data-khd="${p.date}"><div class="grow"><div class="t">Xuất xưởng ${dowVN(p.date)} ${dmy(p.date)}</div><div class="s">${Object.entries(p.q||{}).filter(([,x])=>num(x)).map(([id,x])=>esc(prodOf(id).name)+' '+qU(prodOf(id),num(x))).join(' · ')} · ${esc(nameOf(p.by))}</div></div><span class="chev">›</span></div>`]];
    for(const k of CORDER){const X=L.filter(l=>l.kind===k&&hit(txt(l)));G.push([k,String(CORDER.indexOf(k)+1),KIND[k].n,KIND[k].c,X,xs=>{const kg=f=>fm(r3(xs.reduce((s,l)=>s+num(f(l)),0)));return k==='cnx'?kg(l=>l.kg)+' kg'+(xs.some(l=>l.cpTien)?' · chi phí nhập '+kg(l=>l.cpTien)+' đ':''):k==='cvu'?xs.map(l=>esc(l.code||'')+' · kho '+l.room).join(' · ')+' · '+kg(l=>l.kg)+' kg':k==='cloc'?'lấy '+kg(l=>l.kgIn)+' kg · đạt '+kg(l=>l.kgOk)+' kg':k==='cxuat'?kg(l=>l.kgX||(l.lines||[]).reduce((s,x)=>s+num(x.q)*(prodOf(x.p).kg||1),0))+' kg'+(xs.some(l=>l.bocTien)?' · bốc '+kg(l=>l.bocTien)+' đ':''):''},logRow])}
    G.push(['rq','!','Lệnh sửa / rút / siết','#b42318',rq.filter(r=>hit(rtxt(r))),xs=>{const p=xs.filter(r=>r.status==='pending').length;return p?p+' chờ duyệt':'đã xử lý'},r=>`<div class="row${EDT(r)?' tap':''}" ${EDT(r)?`data-rqt="${esc(r.target)}"`:''}><div class="grow"><div class="t"><span class="chip ${(ST[r.status]||['w'])[0]}">${(ST[r.status]||['',''])[1]}</span> ${EDT(r)?(r.type==='del'?'Xoá phiếu':'Sửa phiếu'):(r.type==='rut'?'Rút':'Siết')} · ${dmy(r.date)}</div><div class="s">${esc(EDT(r)?(r.what||''):fm(r.kg)+' kg '+tName(r.loai))} · ${esc(nameOf(r.by))}</div></div></div>`]);
    $('#lBody').innerHTML=G.map(([g,no,lab,c,X,sum,row])=>{const op=!!S.ui.lo[g]||(q&&X.length>0);return `<div class="row tap" data-lg="${g}" style="border:${op?'2px solid '+c:'1px solid var(--line,#dfe8f0)'};border-radius:12px;margin-bottom:8px;background:var(--card,#fff)"><span style="width:34px;height:34px;border-radius:9px;background:${c};color:#fff;font-weight:800;display:inline-flex;align-items:center;justify-content:center;margin-right:10px">${no}</span><div class="grow"><div class="t">${lab}</div><div class="s">${X.length?X.length+' phiếu · '+sum(X):(q?'không khớp':'chưa có')}</div></div><span class="chip" style="background:var(--accent);color:#fff">${X.length}</span><span class="chev">${op?'▾':'›'}</span></div>${op&&X.length?`<div class="group" style="margin:-4px 0 10px">${X.map(row).join('')}</div>`:''}`}).join('');
    $$('[data-lg]').forEach(r=>r.onclick=()=>{S.ui.lo[r.dataset.lg]=!S.ui.lo[r.dataset.lg];body()});bindLogRows();
    $$('[data-khd]').forEach(r=>r.onclick=()=>{const d=r.dataset.khd;S.form={kind:'ckh',date:d,loai:Object.keys(chc().types)[0],q:Object.assign({},(S.plans[d]||{}).q||{})};S.post=null;S.tab='home';render();scrollTo(0,0)});
    $$('[data-rqt]').forEach(r=>r.onclick=()=>{const l=S.logs.find(x=>x.id===r.dataset.rqt);if(l)logDetail(l)})};
  body();$('#lQ').oninput=e=>{S.ui.lq=e.target.value;body()};$$('[data-lpc]').forEach(b=>b.onclick=()=>{S.ui.lpc=b.dataset.lpc;render()})}

/* ---------------- v120: BÁO CÁO SẢN XUẤT THỰC TẾ ---------------- */
const dmyY=d=>d?d.split('-').reverse().join('/'):'';
function reportData(from,to){const L=liveLogs().filter(l=>!isCh(l)&&l.date>=from&&l.date<=to).sort((a,b)=>(a.date+String(a.at).padStart(15,'0')).localeCompare(b.date+String(b.at).padStart(15,'0')));
  const gc=cfg().gioCong||8,adm=isAdmin();
  const nvl=L.filter(l=>l.kind==='nvl').map(l=>{const kg=num(l.kg),tien=kg*num(l.price)+num(l.ship)+num(l.extra);return {date:l.date,nvl:nvlOf(nvlId(l)).name,ncc:l.ncc||'',lot:l.lot||'',kg,price:num(l.price),ship:num(l.ship)+num(l.extra),tien:num(l.price)?tien:null}});
  const P=new Map(),Pg=id=>{if(!P.has(id))P.set(id,{id,kgIn:0,kgTP:0,packs:new Map(),h:0,ho:0,pp:0,po:0,days:new Set()});return P.get(id)};
  const S5=new Map(KORDER.map(k=>[k,{n:0,people:0,h:0,pot:0,ho:0}]));
  for(const l of L){const st=S5.get(l.kind);if(st){st.n++;st.people+=num(l.people);st.h+=HW(l);st.pot+=num(l.pot);st.ho+=HO(l)}
    if(l.kind==='nvl'||l.kind==='xuat')continue;const x=Pg(tpId(l.item));x.h+=HW(l);x.ho+=HO(l);x.days.add(l.date);
    if(l.kind==='sx'){x.kgIn+=num(l.kgIn);x.kgPlan=(x.kgPlan||0)+plKg(l.plan||[])}
    if(l.kind==='dg'||l.kind==='dgl'){x.kgTP+=num(l.kgTP);for(const p of l.packs||[])x.packs.set(p.g,(x.packs.get(p.g)||0)+num(p.q))}}
  const prod=[...P.values()].filter(x=>x.kgIn||x.kgTP||x.h||x.ho).map(x=>{const it=itemOf(x.id),dm=it.dm||{};const cong=(x.h+x.ho)/gc;
    return {...x,name:it.name,tl:x.kgIn&&x.kgTP?x.kgTP/x.kgIn*100:null,tlDm:dm.tl||null,cong,c100:x.kgTP?cong/x.kgTP*100:null,c100Dm:dm.cong100||null,packTxt:[...x.packs.entries()].sort((a,b)=>a[0]-b[0]).map(([g,q])=>packLabel(g)+': '+fm(q)+' gói').join('; ')}});
  const xuat=[];for(const l of L.filter(l=>l.kind==='xuat'))for(const x of l.lines||[])xuat.push({date:l.date,dest:DEST[l.dest]||l.dest,xe:l.xe||'',name:itemOf(x.item).name,qc:x.t==='tp'?packLabel(x.g):'Bán thành phẩm',q:x.t==='tp'?num(x.q):null,kg:x.t==='tp'?r3(num(x.q)*x.g/1000):num(x.kg),bags:num(x.bags)});
  const C=calc(to);
  const tonNvl=[];for(const n of nvls())for(const lt of (C.lots.get(n.id)||[]).filter(z=>z.left>0.001))tonNvl.push({name:n.name,lot:lt.lot,kg:lt.left});
  const tonKd=items().map(i=>({name:i.name,b:C.kd.get(i.id)})).filter(z=>z.b&&z.b.kg>0.001).map(z=>({name:z.name,kg:z.b.kg,bags:z.b.bags,since:z.b.since}));
  const tonTp=[...C.tp.entries()].filter(([k,q])=>q).map(([k,q])=>{const [id,g]=k.split('|');return {name:itemOf(id).name,qc:packLabel(+g),q,kg:r3(q*g/1000)}});
  return {from,to,adm,gc,nvl,prod,S5,xuat,tonNvl,tonKd,tonTp,gt:adm?costs(from,to):null}}
function reportHTML(D){const T=(h,rows,tot,cls)=>`<table${cls?' class="'+cls+'"':''}><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${h.length}" class="em">Không phát sinh trong kỳ</td></tr>`}</tbody>${tot?`<tfoot>${tot}</tfoot>`:''}</table>`;
  const td=(v,n)=>`<td${n?' class="n"':''}>${v==null||v===''?'':v}</td>`,N=(v,d)=>v==null?'':fm(v,d||0);
  const kp=(a,b)=>a==null?'':b?`<span class="${a>=b*0.97?'ok':'bd'}">${fm(a,1)}%</span>`:fm(a,1)+'%';
  const kc=(a,b)=>a==null?'':b?`<span class="${a<=b*1.05?'ok':'bd'}">${fm(a,2)}</span>`:fm(a,2);
  const per=D.from===D.to?'Ngày '+dmyY(D.from):'Từ '+dmyY(D.from)+' đến '+dmyY(D.to);
  // I
  const nv=D.nvl.map((x,i)=>`<tr>${td(i+1)}${td(dmyY(x.date))}${td(esc(x.nvl))}${td(esc(x.ncc))}${td(esc(x.lot))}${td(N(x.kg,1),1)}${D.adm?td(N(x.price),1)+td(N(x.ship),1)+td(x.tien==null?'<i>chưa có giá</i>':N(x.tien),1):''}</tr>`);
  const nvT=D.nvl.length?`<tr><td colspan="5">TỔNG CỘNG</td>${td(N(D.nvl.reduce((s,x)=>s+x.kg,0),1),1)}${D.adm?td('')+td(N(D.nvl.reduce((s,x)=>s+x.ship,0)),1)+td(N(D.nvl.reduce((s,x)=>s+(x.tien||0),0)),1):''}</tr>`:'';
  // II
  const pr=D.prod.map((x,i)=>`<tr>${td(i+1)}${td(esc(x.name))}${td(N(x.kgIn,1),1)}${td(x.kgPlan?N(x.kgPlan,1):'',1)}${td(N(x.kgTP,1),1)}${td(x.kgPlan?`<span class="${x.kgTP>=x.kgPlan*0.97?'ok':'bd'}">${fm(x.kgTP/x.kgPlan*100,1)}%</span>`:'',1)}${td(kp(x.tl,x.tlDm),1)}${td(x.tlDm?fm(x.tlDm,1)+'%':'',1)}${td(esc(x.packTxt))}</tr>`);
  const prT=D.prod.length?`<tr><td colspan="2">TỔNG CỘNG</td>${td(N(D.prod.reduce((s,x)=>s+x.kgIn,0),1),1)}${td(N(D.prod.reduce((s,x)=>s+(x.kgPlan||0),0),1),1)}${td(N(D.prod.reduce((s,x)=>s+x.kgTP,0),1),1)}<td></td><td></td><td></td><td></td></tr>`:'';
  // III
  const nc=D.prod.map((x,i)=>`<tr>${td(i+1)}${td(esc(x.name))}${td(N(x.h,1),1)}${td(N(x.ho,1),1)}${td(N(x.cong,2),1)}${td(kc(x.c100,x.c100Dm),1)}${td(x.c100Dm?fm(x.c100Dm,2):'',1)}</tr>`);
  const st=[...D.S5.entries()].filter(([k,v])=>v.n).map(([k,v])=>`<tr>${td(KORDER.indexOf(k)+1)}${td(KIND[k].n)}${td(v.n,1)}${td(N(v.people),1)}${td(N(v.h,1),1)}${td(N(v.pot),1)}${td(N(v.ho,1),1)}${td(N((v.h+v.ho)/D.gc,2),1)}</tr>`);
  const sv=[...D.S5.values()];const stT=st.length?`<tr><td colspan="2">TỔNG CỘNG</td>${td(sv.reduce((s,v)=>s+v.n,0),1)}${td(N(sv.reduce((s,v)=>s+v.people,0)),1)}${td(N(sv.reduce((s,v)=>s+v.h,0),1),1)}${td(N(sv.reduce((s,v)=>s+v.pot,0)),1)}${td(N(sv.reduce((s,v)=>s+v.ho,0),1),1)}${td(N(sv.reduce((s,v)=>s+v.h+v.ho,0)/D.gc,2),1)}</tr>`:'';
  // IV
  const xu=D.xuat.map((x,i)=>`<tr>${td(i+1)}${td(dmyY(x.date))}${td(esc(x.dest))}${td(esc(x.xe))}${td(esc(x.name))}${td(esc(x.qc))}${td(x.q==null?'':N(x.q),1)}${td(N(x.kg,1),1)}</tr>`);
  const xuT=D.xuat.length?`<tr><td colspan="6">TỔNG CỘNG</td>${td(N(D.xuat.reduce((s,x)=>s+(x.q||0),0)),1)}${td(N(D.xuat.reduce((s,x)=>s+x.kg,0),1),1)}</tr>`:'';
  // V
  const tn=D.tonNvl.map(x=>`<tr>${td('Nguyên liệu')}${td(esc(x.name))}${td(esc(x.lot))}${td('',1)}${td(N(x.kg,1),1)}</tr>`).concat(D.tonKd.map(x=>`<tr>${td('Kho đông thuê')}${td(esc(x.name))}${td(x.since?'gửi từ '+dmyY(x.since):'')}${td(x.bags?N(x.bags)+' bịch':'',1)}${td(N(x.kg,1),1)}</tr>`)).concat(D.tonTp.map(x=>`<tr>${td('Thành phẩm')}${td(esc(x.name))}${td(esc(x.qc))}${td(N(x.q)+' gói',1)}${td(N(x.kg,1),1)}</tr>`));
  // VI giá thành (Quản lý)
  let gt='';if(D.gt){const g=D.gt.filter(x=>x.kgTP);gt=`<h2>VI. GIÁ THÀNH THỰC TẾ <small>(chỉ Quản lý xem) · Đơn vị tính: đồng</small></h2>`+T(['STT','Sản phẩm','Kg TP','Nguyên liệu','Nhân công','Vật tư bao bì','Chi phí khác','Tổng chi phí','Giá/kg TP'],
    g.map((x,i)=>`<tr>${td(i+1)}${td(esc(itemOf(x.id).name))}${td(N(x.kgTP,1),1)}${td(N(x.nvl),1)}${td(N(x.lab),1)}${td(N(x.bb),1)}${td(N(x.oth),1)}${td('<b>'+N(x.tot)+'</b>',1)}${td(N(x.perKg),1)}</tr>`),
    g.length?`<tr><td colspan="2">TỔNG CỘNG</td>${td(N(g.reduce((s,x)=>s+x.kgTP,0),1),1)}${['nvl','lab','bb','oth','tot'].map(k=>td(N(g.reduce((s,x)=>s+x[k],0)),1)).join('')}<td></td></tr>`:'')+`<p class="nt">Giá/kg TP gồm đủ chi phí, vật tư tính theo số gói thực tế × định mức VT × đơn giá BQ. Nhân công tính giờ tăng ca × ${fm(otK(),2)}; chi phí khác (điện, gas, khấu hao, vận chuyển, gửi kho) theo định mức. Lô nguyên liệu chưa có giá thì giá thành còn thiếu.</p>`}
  return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Báo cáo sản xuất ${D.from} – ${D.to}</title>
<style>@page{size:A4 landscape;margin:12mm}body{font-family:"Times New Roman",Times,serif;color:#0F1B29;margin:0;padding:16px;font-size:12.5pt;background:#fff}
.hd{display:flex;align-items:center;gap:16px;border-bottom:3px solid #1B69A3;padding-bottom:10px;margin-bottom:12px}.hd img{height:54px}.hd .co{font-size:10.5pt;color:#5F6D7D}.hd h1{margin:0;color:#1B69A3;font-size:16pt;letter-spacing:.3px}.hd .per{color:#5F6D7D;font-size:11pt}
h2{color:#1B69A3;font-size:13pt;margin:16px 0 6px}h2 small{color:#5F6D7D;font-weight:400;font-size:10.5pt}
table{border-collapse:collapse;width:100%;margin-bottom:4px;font-variant-numeric:tabular-nums}th{background:#1B69A3;color:#fff;font-weight:700;padding:5px 6px;border:1px solid #1B69A3;text-align:center;font-size:11.5pt}
td{border:1px solid #DBE3EC;padding:4px 6px;vertical-align:top}tbody tr:nth-child(even) td{background:#EAF2F9}tfoot td{background:#DCEAF5;font-weight:700}td.n{text-align:right;white-space:nowrap}td.em{text-align:center;color:#5F6D7D;font-style:italic}
.ok{color:#1F8A52;font-weight:700}.bd{color:#C0392B;font-weight:700}.nt{font-size:10.5pt;color:#5F6D7D;margin:2px 0 0}
.sig{display:flex;justify-content:space-around;margin-top:26px;text-align:center}.sig b{display:block}.sig i{color:#5F6D7D;font-size:10.5pt}.dt{text-align:right;font-style:italic;margin-top:18px}
.bar{position:sticky;top:0;background:#F1F4F8;padding:8px;margin:-16px -16px 12px;display:flex;gap:8px;font-family:"Be Vietnam Pro",system-ui,sans-serif}.bar button{border:0;border-radius:10px;padding:10px 14px;font-weight:700;font-size:14px;background:#1B69A3;color:#fff}.bar button.s{background:#fff;color:#1B69A3;border:2px solid #1B69A3}
@media print{.bar{display:none}body{padding:0}}</style></head><body>
<div class="bar"><button onclick="print()">In / Lưu PDF</button><button class="s" id="xl">Tải Excel</button><button class="s" onclick="close()">Đóng</button></div>
<div class="hd"><img src="${D.logo||'logo2.png'}" alt="VIBA FOOD"><div><div class="co">CÔNG TY TNHH NÔNG NGHIỆP VIBA – NHÀ MÁY</div><h1>BÁO CÁO SẢN XUẤT THỰC TẾ</h1><div class="per">${per} · Đơn vị tính: kg (trừ ghi chú khác)</div></div></div>
<h2>I. NHẬP NGUYÊN LIỆU${D.adm?' <small>· tiền: đồng</small>':''}</h2>${T(['STT','Ngày','Nguyên liệu','Nhà cung cấp','Số lô','Số kg'].concat(D.adm?['Giá nhập (đ/kg)','Vận chuyển + khác','Thành tiền']:[]),nv,nvT)}
<h2>II. SẢN XUẤT – ĐÓNG GÓI THEO SẢN PHẨM</h2>${T(['STT','Sản phẩm','Nguyên liệu đưa vào','Thành phẩm dự tính','Thành phẩm đóng gói','Đạt so với dự tính','Tỷ lệ TP thực tế','Tỷ lệ định mức','Số gói theo quy cách'],pr,prT)}<p class="nt">Thành phẩm = kg đóng gói ở bước ③ và ⑤. Tỷ lệ xanh: đạt từ 97% định mức trở lên; đỏ: thấp hơn. Nguyên liệu vào và thành phẩm đóng ra có thể khác ngày nên tỷ lệ chính xác hơn khi xem cả tuần/tháng.</p>
<h2>III. NHÂN CÔNG</h2>${T(['STT','Sản phẩm','Giờ chính thức','Giờ tăng ca','Tổng công','Công/100 kg TP thực tế','Công/100 kg định mức'],nc,'')}<p class="nt">1 công = ${D.gc} giờ. Nhập nguyên liệu và xuất hàng là công chung, xem bảng theo công đoạn. Công/100 kg xanh: không vượt 5% định mức; đỏ: vượt.</p>
${T(['STT','Công đoạn','Số phiếu','Số người chính thức','Giờ chính thức','Số người tăng ca','Giờ tăng ca','Tổng công'],st,stT)}<p class="nt">Số người là cộng theo từng phiếu (một người làm nhiều công đoạn được đếm nhiều lần).</p>
<h2>IV. XUẤT HÀNG</h2>${T(['STT','Ngày','Nơi nhận','Xe','Sản phẩm','Quy cách','Số gói','Số kg'],xu,xuT)}
<h2>V. TỒN CUỐI NGÀY ${dmyY(D.to)}</h2>${T(['Loại','Tên','Lô / quy cách','Số lượng','Số kg'],tn,'')}
${gt}
<div class="dt">………, ngày …… tháng …… năm ……</div>
<div class="sig"><div><b>Người lập biểu</b><i>(Ký, họ tên)</i></div><div><b>Quản lý nhà máy</b><i>(Ký, họ tên)</i></div><div><b>Kế toán</b><i>(Ký, họ tên)</i></div></div>
</body></html>`}
function reportXlsx(D){if(!window.XLSX)return toast('Chưa tải được thư viện Excel – thử lại');const wb=XLSX.utils.book_new();const per=D.from===D.to?'Ngày '+dmyY(D.from):'Từ '+dmyY(D.from)+' đến '+dmyY(D.to);
  const sh=(name,head,rows)=>{const a=[['BÁO CÁO SẢN XUẤT THỰC TẾ – '+name.toUpperCase()],[per],[],head].concat(rows);const ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=head.map(h=>({wch:Math.max(10,String(h).length+2)}));XLSX.utils.book_append_sheet(wb,ws,name)};
  sh('Nhập NVL',['Ngày','Nguyên liệu','Nhà cung cấp','Số lô','Số kg'].concat(D.adm?['Giá nhập','Vận chuyển + khác','Thành tiền']:[]),D.nvl.map(x=>[dmyY(x.date),x.nvl,x.ncc,x.lot,x.kg].concat(D.adm?[x.price,x.ship,x.tien]:[])));
  sh('Sản xuất',['Sản phẩm','NVL đưa vào (kg)','TP dự tính (kg)','TP đóng gói (kg)','Tỷ lệ TP thực tế (%)','Tỷ lệ định mức (%)','Số gói theo quy cách'],D.prod.map(x=>[x.name,r3(x.kgIn),x.kgPlan?r3(x.kgPlan):'',r3(x.kgTP),x.tl==null?'':Math.round(x.tl*10)/10,x.tlDm||'',x.packTxt]));
  sh('Nhân công',['Sản phẩm','Giờ chính thức','Giờ tăng ca','Tổng công','Công/100kg thực tế','Công/100kg định mức'],D.prod.map(x=>[x.name,x.h,x.ho,Math.round(x.cong*100)/100,x.c100==null?'':Math.round(x.c100*100)/100,x.c100Dm||'']).concat([[],['Theo công đoạn','Số phiếu','Số người chính thức','Giờ chính thức','Số người tăng ca','Giờ tăng ca','Tổng công']]).concat([...D.S5.entries()].filter(([k,v])=>v.n).map(([k,v])=>[KIND[k].n,v.n,v.people,v.h,v.pot,v.ho,Math.round((v.h+v.ho)/D.gc*100)/100])));
  sh('Xuất hàng',['Ngày','Nơi nhận','Xe','Sản phẩm','Quy cách','Số gói','Số kg'],D.xuat.map(x=>[dmyY(x.date),x.dest,x.xe,x.name,x.qc,x.q==null?'':x.q,x.kg]));
  sh('Tồn cuối',['Loại','Tên','Lô / quy cách','Số lượng','Số kg'],D.tonNvl.map(x=>['Nguyên liệu',x.name,x.lot,'',x.kg]).concat(D.tonKd.map(x=>['Kho đông thuê',x.name,x.since?'gửi từ '+dmyY(x.since):'',x.bags?x.bags+' bịch':'',x.kg])).concat(D.tonTp.map(x=>['Thành phẩm',x.name,x.qc,x.q+' gói',x.kg])));
  if(D.gt)sh('Giá thành',['Sản phẩm','Kg TP','Nguyên liệu','Nhân công','Vật tư bao bì','Chi phí khác','Tổng chi phí','Giá/kg TP (đủ chi phí)'],D.gt.filter(x=>x.kgTP).map(x=>[itemOf(x.id).name,r3(x.kgTP),Math.round(x.nvl),Math.round(x.lab),Math.round(x.bb),Math.round(x.oth),Math.round(x.tot),Math.round(x.perKg)]));
  XLSX.writeFile(wb,`Bao cao san xuat ${D.from} den ${D.to}.xlsx`)}
let LOGO64='';
async function logo64(){if(LOGO64)return LOGO64;try{const b=await (await fetch('logo2.png')).blob();LOGO64=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})}catch(e){}return LOGO64}
async function openReport(from,to){const D=reportData(from,to);const w=window.open('','_blank');if(!w)return toast('Trình duyệt chặn cửa sổ mới – cho phép bật cửa sổ rồi thử lại');D.logo=await logo64();window.__lastReport=D;w.document.open();w.document.write(reportHTML(D));w.document.close();
  const b=w.document.getElementById('xl');if(b)b.onclick=()=>reportXlsx(D)}

/* ---------------- QUẢN LÝ: NHÂN CÔNG ---------------- */
function viewNC(v){const d=S.ui.ncDate||today();const ch=xw()==='ch';const L=modeLogs(liveLogs()).filter(l=>l.date===d).sort((a,b)=>kOrd(a.kind)-kOrd(b.kind)||String(a.item||a.loai).localeCompare(String(b.item||b.loai)));const gc=cfg().gioCong||8;
  const by=new Map();for(const l of L){const k=ch?(l.kind==='cnx'||l.kind==='cxuat'?'_chung':'c|'+l.loai):(l.kind==='nvl'||l.kind==='xuat'?'_chung':tpId(l.item));const x=by.get(k)||{h:0,kg:0};x.h+=HW(l)+HO(l);if(l.kind==='dg'||l.kind==='dgl')x.kg+=num(l.kgTP);if(l.kind==='cloc')x.kg+=num(l.kgOk);by.set(k,x)}
  const sum=[...by.entries()].map(([k,x])=>{if(k==='_chung')return `<div class="row"><div class="grow t">${ch?'Nhập chuối xanh + Xuất hàng (chung)':'Nhập NVL + Xuất hàng (chung)'}</div><div class="num">${fm(x.h)} giờ · ${fm(x.h/gc,2)} công</div></div>`;const it=k.startsWith('c|')?{name:(chc().types[k.slice(2)]||{}).name||k,dm:{cong100:(chc().types[k.slice(2)]||{}).cong100}}:itemOf(k),dm=it.dm||{};const c100=x.kg?x.h/gc/x.kg*100:null;const ok=c100!=null&&dm.cong100?c100<=dm.cong100*1.05:null;
    return `<div class="row"><div class="grow"><div class="t">${esc(it.name)}</div><div class="s">${fm(x.h)} giờ = ${fm(x.h/gc,2)} công${x.kg?' · '+fm(x.kg)+' kg TP':''}</div></div>${c100!=null?`<span class="chip ${ok?'g':'r'}">${fm(c100,2)} công/100kg · ĐM ${fm(dm.cong100,2)}</span>`:''}</div>`}).join('');
  v.innerHTML=`<h1 class="big">Nhân công${ch?' · Xưởng chuối':''}</h1><label class="f"><span class="lab">Ngày</span><input type="date" id="ncD" value="${d}" max="${today()}"></label>
   <div class="tiny muted" style="margin:4px 0 8px">Số người, tổng giờ chính thức và tăng ca lấy từ phiếu tổ trưởng. Sửa trực tiếp rồi bấm Lưu – app ghi lại ai sửa. Quy đổi ${gc} giờ = 1 công.</div>
   ${L.length?'<div class="nchd"><span>Người</span><span>Giờ</span><span>Người TC</span><span>Giờ TC</span></div>':''}<div class="group">${L.map(l=>`<div class="row"><div class="grow"><div class="t">${esc(isCh(l)?(chc().types[l.loai]||{}).name||'Chuối':l.kind==='nvl'?nvlOf(nvlId(l)).name+' (NVL)':l.item?itemOf(l.item).name:'Chung')}</div><div class="s">${kOrd(l.kind)}. ${KIND[l.kind].n} · ${esc(nameOf(l.by))}</div></div><input class="ncin" data-nid="${l.id}" data-nk="people" value="${fm(l.people)}" inputmode="numeric"><input class="ncin" data-nid="${l.id}" data-nk="hours" value="${String(HW(l)||0).replace('.',',')}" inputmode="decimal"><input class="ncin" data-nid="${l.id}" data-nk="pot" value="${fm(num(l.pot))}" inputmode="numeric"><input class="ncin" data-nid="${l.id}" data-nk="ot" value="${String(HO(l)||0).replace('.',',')}" inputmode="decimal"></div>`).join('')||'<div class="empty">Không có phiếu ngày này.</div>'}</div>
   ${L.length?'<button class="btn block pri" id="ncSave">Lưu</button>':''}
   <div class="sec">Tổng theo mặt hàng</div><div class="group">${sum||'<div class="empty">—</div>'}</div>`;
  $('#ncD').onchange=e=>{S.ui.ncDate=e.target.value;render()};
  const sv=$('#ncSave');if(sv)sv.onclick=async()=>{let n=0;for(const l of L){const p=num($(`[data-nid="${l.id}"][data-nk="people"]`).value),h=num($(`[data-nid="${l.id}"][data-nk="hours"]`).value),o=num($(`[data-nid="${l.id}"][data-nk="ot"]`).value),po=num($(`[data-nid="${l.id}"][data-nk="pot"]`).value);if(p!==num(l.people)||h!==HW(l)||o!==HO(l)||po!==num(l.pot)){n++;const nw={people:p,hours:h,pot:po,ot:o,hv:2};await S.db.doc('mlog/'+l.id).update({...nw,edits:(l.edits||[]).concat([{by:S.uid,at:Date.now(),what:'công '+hTxt(l)+' → '+hTxt(nw)}])})}}toast(n?'✓ Đã lưu '+n+' dòng':'Không có thay đổi')}}

/* ---------------- QUẢN LÝ: ĐỊNH MỨC ---------------- */
const DMF=[['tl','Tỷ lệ thành phẩm (%)','kg TP / kg nguyên liệu'],['cong100','Nhân công (công / 100 kg TP)',''],['rate','Đơn giá 1 công (đ)',''],['baoBi','Túi + tem + hộp… (đ / gói)','chỉ dùng cho quy cách chưa có định mức vật tư'],['dien','Điện (đ / kg TP)',''],['gas','Gas (đ / kg TP)',''],['kh','Khấu hao TSCĐ (đ / kg TP)','']];
/* v150: quy cách đã đóng gói (60 ngày) nhưng chưa có định mức vật tư */
function newPacks(){const V=vtc(),M=new Map(),from=addDays(today(),-60);for(const l of liveLogs()){if(isCh(l)||(l.kind!=='dg'&&l.kind!=='dgl')||l.date<from)continue;const id=tpId(l.item);
  for(const p of l.packs||[]){const g=+p.g;if(!g||V.sp[id+'|'+g])continue;const k=id+'|'+g,o=M.get(k)||{id,g,q:0,last:''};o.q+=num(p.q);if(l.date>o.last)o.last=l.date;M.set(k,o)}}return [...M.values()].sort((a,b)=>b.last.localeCompare(a.last))}
function vtDMHTML(it){const V=vtc(),P=[...new Set((it.packs||[]).map(p=>gOf(p[0],p[1])).filter(g=>g>0))].sort((a,b)=>a-b);
  const opts=Object.entries(V.cat).map(([k,c])=>`<option value="${k}">${k} · ${esc(c.n)}</option>`).join('');
  return `<div class="sec">Định mức vật tư / 1 gói và đơn giá</div>`+P.map(g=>{const k=it.id+'|'+g,sp=V.sp[k];if(!sp)return `<div class="group"><div class="row"><div class="grow"><div class="t">Gói ${packLabel(g)}</div><div class="s" style="color:var(--warn)">Chưa có định mức vật tư – giá thành đang tính theo "Túi + tem + hộp (đ/gói)"</div></div><button class="btn sm pri" data-vnew="${k}">＋ Khai báo</button></div></div>`;return `<div class="group"><div class="row"><div class="grow"><div class="t">Gói ${packLabel(g)} ${sp.c?`<span class="chip">${esc(sp.c)}</span>`:'<span class="chip">mới</span>'}</div><div class="s">Số gói / thùng</div></div><input class="dmin" data-vb="${k}" value="${sp.b||PERBOX[k]||''}" inputmode="numeric"></div>
   ${sp.m.map(([ma,dm],i)=>`<div class="row"><div class="grow"><div class="t">${esc(vtName(ma))}</div><div class="s">${ma} · ${esc((V.cat[ma]||{}).u||'')} <label style="margin-left:10px;white-space:nowrap"><input type="checkbox" data-vdel="${k}#${i}" style="width:15px;height:15px;min-height:0;padding:0;margin:0 3px 0 0;vertical-align:-2px"> bỏ</label></div><select data-valt="${k}#${i}" style="width:100%;min-height:0;padding:4px;margin-top:4px;font-size:12.5px"><option value="">Không cho chọn loại khác</option>${Object.entries(V.cat).filter(([c])=>c!==ma).map(([c,x])=>`<option value="${c}"${c===((sp.m[i][2]||[])[0])?' selected':''}>${c} · ${esc(x.n)}</option>`).join('')}</select><div class="tiny muted">↑ Hoặc dùng loại này – tổ trưởng tự chọn khi đóng gói</div></div><div style="display:flex;gap:6px;align-items:flex-end"><label style="text-align:center"><span class="tiny muted" style="display:block">ĐM/gói</span><input class="dmin" style="width:64px" data-vk="${k}" data-vi="${i}" value="${String(dm).replace('.',',')}" inputmode="decimal"></label><label style="text-align:center"><span class="tiny muted" style="display:block">Đơn giá/${esc(((V.cat[ma]||{}).u||'').trim()||'ĐVT')}</span><input class="dmin" style="width:92px" data-vg="${ma}" value="${vtGia(ma)!=null?fm(vtGia(ma)):''}" inputmode="decimal" placeholder="chưa có"></label></div></div>`).join('')}
   <div class="row"><select data-vadd="${k}" style="width:100%;min-height:0;padding:6px"><option value="">＋ Thêm vật tư…</option>${opts}</select></div></div>`}).join('')+
   `<div class="row" style="padding:0 4px 8px"><div class="grow tiny muted">Đóng thùng (dùng chung): ${(V.thung||[]).map(([ma,dm])=>esc(vtName(ma))+' × '+fm(dm)+(VT_NOCOST[ma]?' (chi phí bán hàng, không vào giá thành)':'')).join(' · ')} / thùng. Đơn giá vật tư dùng chung cho mọi sản phẩm – sửa ở một sản phẩm là áp cho tất cả.</div></div><button class="btn block pri" id="vtSave">Lưu định mức và đơn giá vật tư</button>${vtAddHTML()}
   <div class="sec">Thêm quy cách mới cho ${esc(it.name)}</div><div class="group"><div class="row" style="gap:6px;align-items:flex-end"><label style="flex:1"><span class="tiny muted" style="display:block">Trọng lượng gói</span><input id="npW" class="dmin" style="width:100%" inputmode="decimal" placeholder="VD: 350"></label><label><span class="tiny muted" style="display:block">Đơn vị</span><select id="npU" style="min-height:0;padding:8px"><option value="g">g</option><option value="kg">kg</option></select></label><label><span class="tiny muted" style="display:block">Gói / thùng</span><input id="npB" class="dmin" style="width:80px" inputmode="numeric" placeholder="VD: 40"></label></div>
   <div class="row"><div class="grow tiny muted">Thêm xong, chọn vật tư cho quy cách mới ở danh sách phía trên rồi bấm "Lưu định mức và đơn giá vật tư". Quy cách mới cũng hiện ở ô "Thành phẩm dự tính" bước ② Sản xuất.</div></div><button class="btn block" id="npAdd">＋ Thêm quy cách</button></div>`}
function addPackCfg(c,id,g,box){const c2=JSON.parse(JSON.stringify(c));c2.vt=JSON.parse(JSON.stringify(vtc()));const it=c2.items.find(i=>i.id===id);if(!it)return null;it.packs=it.packs||[];
  if(!it.packs.some(p=>gOf(p[0],p[1])===g))it.packs.push(g>=1000&&g%1000===0?[g/1000,'kg']:g>1000?[g/1000,'kg']:[g,'g']);it.packs.sort((a,b)=>gOf(a[0],a[1])-gOf(b[0],b[1]));
  const k=id+'|'+g;if(!c2.vt.sp[k])c2.vt.sp[k]={c:'',n:it.name+' '+packLabel(g),b:box||null,m:[]};else if(box)c2.vt.sp[k].b=box;return c2}
function viewDM(v){const c=cfg();const id=S.ui.dmItem&&c.items.some(i=>i.id===S.ui.dmItem)?S.ui.dmItem:c.items[0].id;const it=c.items.find(i=>i.id===id);const dm=it.dm||{};
  const NP=newPacks();
  v.innerHTML=`<h1 class="big">Định mức 1 kg thành phẩm</h1>
   ${NP.length?`<div class="card" style="margin-bottom:12px;border:1px solid var(--warn);background:var(--warn-soft,#fff6e0)"><div class="t" style="color:var(--warn);margin-bottom:6px">⚠ Quy cách mới cần khai báo vật tư (${NP.length})</div>${NP.map(n=>`<div class="row" style="padding:6px 0"><div class="grow"><div class="t">${esc(itemOf(n.id).name)} – gói ${packLabel(n.g)}</div><div class="s">${fm(n.q)} gói đã đóng · gần nhất ${n.last.slice(8,10)}/${n.last.slice(5,7)}</div></div><button class="btn sm pri" data-npk="${n.id}|${n.g}">Khai báo</button></div>`).join('')}<div class="tiny muted">Tổ trưởng đã đóng gói các quy cách này nhưng chưa có định mức vật tư nên chưa đề xuất vật tư được, giá thành tính tạm theo "Túi + tem + hộp (đ/gói)".</div></div>`:''}
   <label class="f"><span class="lab">Mặt hàng</span><select id="dmI" class="sxsel">${c.items.map(i=>`<option value="${i.id}" ${i.id===id?'selected':''}>${esc(i.name)}${i.active===false?' (ẩn)':''}</option>`).join('')}</select></label>
   <div class="group">${DMF.map(([k,l,s])=>`<div class="row"><div class="grow"><div class="t">${l}</div>${s?`<div class="s">${s}</div>`:''}</div><input class="dmin" data-dk="${k}" value="${dm[k]!=null?String(dm[k]).replace('.',','):''}" placeholder="${(k==='dien'||k==='gas')&&dm.dien==null&&dm.gas==null?'0':''}" inputmode="decimal"></div>${k==='gas'&&dm.dien==null&&dm.gas==null&&dm.dienGa?`<div class="row"><div class="grow s" style="color:var(--warn)">Định mức cũ gộp điện + gas: ${fm(dm.dienGa)} đ/kg – nhập riêng Điện và Gas rồi bấm Lưu (chưa nhập thì giá thành vẫn dùng số gộp).</div></div>`:''}`).join('')}
    <div class="row"><div class="grow"><div class="t">→ Nguyên liệu cho 1 kg TP</div></div><div class="num">${dm.tl?fm(100/dm.tl,3)+' kg':'—'}</div></div>
    <div class="row"><div class="grow"><div class="t">→ Công cho 1 kg TP</div></div><div class="num">${dm.cong100?fm(dm.cong100/100,4)+' công ≈ '+fm(dm.cong100/100*(dm.rate||0))+' đ':'—'}</div></div></div>
   <div class="tiny muted" style="margin:4px 4px 10px">Nguồn số ban đầu: file Giá thành chung – ${esc(it.src||'')}</div>
   <label class="f"><span class="lab">Làm từ nguyên liệu</span><select id="dmV">${(c.nvls||[]).map(n=>`<option value="${n.id}" ${it.nvl===n.id?'selected':''}>${esc(n.name)}</option>`).join('')}</select></label>
   <label class="f"><span class="lab">Đóng bịch lớn (khoai, sấu…)</span><select id="dmB"><option value="0" ${!it.bich?'selected':''}>Không</option><option value="1" ${it.bich?'selected':''}>Có</option></select></label>
   <label class="f"><span class="lab">Tên mặt hàng</span><input id="dmN" value="${esc(it.name)}"></label>
   <label class="chk"><input type="checkbox" id="dmA" ${it.active!==false?'checked':''}> Đang dùng (bỏ chọn để ẩn khỏi ô chọn)</label>
   <label class="chk"><input type="checkbox" id="dmM" ${isMat(it)?'checked':''}> <span><b>Hàng mát</b> – không gửi kho đông thuê (không hiện khi xuất vào kho thuê)</span></label>
   <button class="btn block pri" id="dmSave">Lưu định mức</button>
   ${vtDMHTML(it)}
   ${mgrHTML()}
   ${khoHTML()}
   ${tdkHTML()}
   <div class="sec">Cài đặt chung</div><div class="group"><div class="row"><div class="grow t">Số giờ = 1 công</div><input class="dmin" id="dmG" value="${c.gioCong||8}" inputmode="decimal"></div><div class="row"><div class="grow"><div class="t">Hệ số giờ tăng ca</div><div class="s">1 giờ tăng ca = ? giờ thường khi tính tiền công</div></div><input class="dmin" id="dmOt" value="${String(c.otK||1.5).replace('.',',')}" inputmode="decimal"></div></div>
   <label class="f"><span class="lab">Biển số xe công ty (cách nhau dấu phẩy)</span><input id="dmX" value="${esc((c.xe||[]).join(', '))}"></label>
   <div class="sec">Nhà cung cấp (${(c.ncc||[]).length})</div><div class="group">${(c.ncc||[]).map((n,i)=>`<div class="row"><div class="grow"><div class="t">${esc(n.name)}${n.fresh?' <span class="chip w">mới thêm từ phiếu</span>':''}</div><div class="s">${esc(n.code||'chưa có mã MISA')}</div></div><button class="lnk" data-nrm="${i}">✕</button></div>`).join('')||'<div class="empty">Chưa có.</div>'}</div>
   <div class="grid2"><input id="nN" placeholder="Tên nhà cung cấp"><input id="nC" placeholder="Mã NCC (MISA)"></div><button class="btn block" id="nAdd" style="margin-top:6px">＋ Thêm nhà cung cấp</button>
   <div class="sec">Thêm mặt hàng (thành phẩm) mới</div><div class="grid2"><input id="iN" placeholder="Tên mặt hàng"><button class="btn" id="iAdd">＋ Thêm</button></div><div class="tiny muted" style="margin:4px">Mặt hàng mới gắn với nguyên liệu đang chọn ở ô "Làm từ nguyên liệu".</div>
   <div class="sec">Nguyên liệu (${(c.nvls||[]).length})</div><div class="tiny muted" style="margin:0 4px 6px">${(c.nvls||[]).map(n=>esc(n.name)).join(' · ')}</div>
   <div class="grid2"><input id="vN" placeholder="Tên nguyên liệu mới"><button class="btn" id="vAdd">＋ Thêm nguyên liệu</button></div>`;
  $('#dmI').onchange=e=>{S.ui.dmItem=e.target.value;render()};
  const decl=(id,g,box)=>{const c2=addPackCfg(c,id,g,box);if(!c2)return;S.ui.dmItem=id;saveCfg(c2,'✓ Đã thêm quy cách gói '+packLabel(g)+' – chọn vật tư rồi bấm Lưu')};
  $$('[data-npk],[data-vnew]').forEach(b=>b.onclick=()=>{const [id,g]=(b.dataset.npk||b.dataset.vnew).split('|');decl(id,+g,null)});
  const na=$('#npAdd');if(na)na.onclick=()=>{const g=gOf(num($('#npW').value),$('#npU').value);if(!(g>0))return toast('Gõ trọng lượng gói');decl(it.id,g,num($('#npB').value)||null)};
  const vs=$('#vtSave');if(vs)vs.onclick=()=>{const c2=JSON.parse(JSON.stringify(c));c2.vt=JSON.parse(JSON.stringify(vtc()));
    $$('[data-vk]').forEach(el=>{const sp=c2.vt.sp[el.dataset.vk];if(sp)sp.m[+el.dataset.vi][1]=num(el.value)});
    $$('[data-vb]').forEach(el=>{const sp=c2.vt.sp[el.dataset.vb];if(sp)sp.b=num(el.value)||null});
    $$('[data-valt]').forEach(el=>{const [k,i]=el.dataset.valt.split('#');const sp=c2.vt.sp[k],m=sp&&sp.m[+i];if(!m)return;if(el.value&&el.value!==m[0])m[2]=[el.value];else m.length=2});
    $$('[data-vadd]').forEach(el=>{const ma=el.value;if(!ma)return;const sp=c2.vt.sp[el.dataset.vadd];if(sp&&!sp.m.some(m=>m[0]===ma))sp.m.push([ma,1])});
    $$('[data-vdel]:checked').forEach(el=>{const [k,i]=el.dataset.vdel.split('#');const sp=c2.vt.sp[k];if(sp)sp.m[+i]=null});
    for(const k in c2.vt.sp)c2.vt.sp[k].m=c2.vt.sp[k].m.filter(Boolean);
    c2.vtGia=Object.assign({},c.vtGia||{});$$('[data-vg]').forEach(el=>{const ma=el.dataset.vg,t=el.value.trim();if(t==='')return;const g=num(t);if(g!==VTGIA0[ma]||c2.vtGia[ma]!=null)c2.vtGia[ma]=g});
    saveCfg(c2,'✓ Đã lưu định mức và đơn giá vật tư')};
  const saveCfg=async(c2,m)=>{try{await cfgPut(c2);S.cfg=c2;toast(m||'✓ Đã lưu');render()}catch(e){toast('Chưa lưu được')}};
  bindVtAdd(c,saveCfg);bindKho(c,saveCfg);bindTdk();bindMgr(c,saveCfg);
  $('#dmSave').onclick=()=>{const c2=JSON.parse(JSON.stringify(c));const i2=c2.items.find(i=>i.id===id);i2.dm=i2.dm||{};$$('[data-dk]').forEach(el=>{const k=el.dataset.dk;if((k==='dien'||k==='gas')&&el.value.trim()===''&&$$('[data-dk=dien],[data-dk=gas]').every(x=>x.value.trim()===''))return;i2.dm[k]=num(el.value)});i2.bich=$('#dmB').value==='1';i2.nvl=$('#dmV').value;i2.name=$('#dmN').value.trim()||i2.name;i2.active=$('#dmA').checked;i2.mat=$('#dmM').checked;c2.gioCong=num($('#dmG').value)||8;c2.otK=num($('#dmOt').value)||1.5;c2.xe=$('#dmX').value.split(',').map(s=>s.trim()).filter(Boolean);i2.dmBy=S.uid;i2.dmAt=Date.now();saveCfg(c2)};
  $$('[data-nrm]').forEach(b=>b.onclick=async()=>{if(!await ask('Bỏ nhà cung cấp này khỏi danh sách chọn?'))return;const c2=JSON.parse(JSON.stringify(c));c2.ncc.splice(+b.dataset.nrm,1);saveCfg(c2)});
  $('#nAdd').onclick=()=>{const n=$('#nN').value.trim();if(!n)return toast('Gõ tên nhà cung cấp');const c2=JSON.parse(JSON.stringify(c));c2.ncc.push({name:n,code:$('#nC').value.trim(),lot:autoCode(n)});saveCfg(c2,'✓ Đã thêm nhà cung cấp')};
  $('#vAdd').onclick=()=>{const n=$('#vN').value.trim();if(!n)return toast('Gõ tên nguyên liệu');const c2=JSON.parse(JSON.stringify(c));c2.nvls=c2.nvls||[];const nid='v'+noAcc(n).replace(/[^a-z0-9]/g,'').slice(0,8)+Date.now().toString(36).slice(-3);c2.nvls.push({id:nid,name:n});saveCfg(c2,'✓ Đã thêm nguyên liệu '+n)};
  $('#iAdd').onclick=()=>{const n=$('#iN').value.trim();if(!n)return toast('Gõ tên mặt hàng');const c2=JSON.parse(JSON.stringify(c));const nid=noAcc(n).replace(/[^a-z0-9]/g,'').slice(0,8)+Date.now().toString(36).slice(-3);c2.items.push({id:nid,name:n,nvl:$('#dmV').value,bich:false,packs:[],dm:{tl:0,cong100:0,rate:180000,baoBi:0,dienGa:0,kh:500,thung:1000,guiKho:0},src:'thêm mới'});S.ui.dmItem=nid;saveCfg(c2,'✓ Đã thêm '+n)}}

/* ---------------- QUẢN LÝ: GIÁ THÀNH ---------------- */
function costs(from,to){const C=calc(),gc=cfg().gioCong||8;const L=liveLogs().filter(l=>!isCh(l)&&l.date>=from&&l.date<=to);const R=new Map();
  const G=id=>{if(!R.has(id))R.set(id,{id,kgIn:0,kgTP:0,nvl:0,nvlMiss:0,h:0,packs:new Map(),bb:0,kgBTP:0,kgFrom:0,kgFromTP:0,ext:[],intKg:0,kgDgl:0,vcHN:0,kgHN:0,kdt:0,kgKdt:0,kgRe:0,kdtTP:0});return R.get(id)};
  for(const Gs of C.gs.values())for(const e of Gs.out)if(e.date>=from&&e.date<=to){const o=gsCost(Gs,e.n,e.date),x=G(Gs.item);if(Gs.t==='tp'){x.kdtTP+=o.tot;x.kgKdtTP=(x.kgKdtTP||0)+o.kg}else{x.kdt+=o.tot;x.kgKdt+=o.kg}}
  let xh=0;
  for(const l of L){if(l.kind==='xuat'&&l.dest==='hn'&&l.src!=='thue'){const vc=num(khoX('hn').vc);for(const x of l.lines||[]){const kg=x.t==='tp'?num(x.q)*x.g/1000:num(x.kg),y=G(tpId(x.item));y.vcHN+=kg*vc;y.kgHN+=kg}}
    if(l.kind==='tdk')continue;if(l.kind==='xuat'||l.kind==='nvl'){xh+=HC(l);continue}const x=G(tpId(l.item));x.h+=HC(l);
    if(l.kind==='sx'){x.kgIn+=num(l.kgIn);if(Array.isArray(l.btp))x.kgBTP+=num(l.kgOut);for(const u of C.use.get(l.id)||[]){if(u.price==null)x.nvlMiss+=u.kg;else x.nvl+=u.kg*u.price}}
    if(l.kind==='dg'&&num(l.kgRe))x.kgRe+=Math.min(num(l.kgRe),num(l.kgTP));
    if(l.kind==='dg'&&((Array.isArray(l.from)&&l.from.length)||(l.fromK||[]).some(r=>r.t!=='tp'))){let fk=0;for(const r of (l.from||[]).concat((l.fromK||[]).filter(r=>r.t!=='tp'))){const k=num(r.w)?num(r.w)*num(r.n):num(r.n);fk+=k;const L=C.bix.get(tpId(l.item)+'|'+r.lot);if(L&&L.date>=from&&L.date<=to)x.intKg+=k;else x.ext.push({date:L?L.date:null,kg:k})}x.kgFrom+=fk;x.kgFromTP+=l.now?Math.min(num(l.kgTP)-num(l.kgRe||0),fk):Math.max(0,num(l.kgTP)-num(l.kgRe||0))}
    if(l.kind==='dgl')x.kgDgl+=num(l.kgTP);
    if(l.kind==='dg'||l.kind==='dgl'){x.kgTP+=num(l.kgTP)-(l.kind==='dg'?Math.min(num(l.kgRe||0),num(l.kgTP)):0);for(const p of l.packs||[])x.packs.set(p.g,(x.packs.get(p.g)||0)+num(p.q));
      const it=itemOf(tpId(l.item)),V=vtNeed(it,(l.packs||[]).map(p=>({g:p.g,q:num(p.q)})),l.vtSel);x.vtq=x.vtq||new Map();V.need.forEach((q,ma)=>x.vtq.set(ma,(x.vtq.get(ma)||0)+q));x.box=(x.box||0)+V.box;
      for(const p of l.packs||[])if(!vtc().sp[it.id+'|'+p.g])x.noVt=(x.noVt||0)+num(p.q)}}
  const totKg=[...R.values()].reduce((s,x)=>s+x.kgTP,0);
  for(const x of R.values()){const dm=itemOf(x.id).dm||{};x.h+=totKg?xh*x.kgTP/totKg:0;x.cong=x.h/gc;x.lab=x.cong*(dm.rate||0);
    x.vt=[];x.bb=0;x.vtMiss=[];for(const [ma,q] of x.vtq||[]){if(VT_NOCOST[ma])continue;const u=vtUnitCost(ma);if(u==null){x.vtMiss.push(ma);continue}const t=q*u;x.vt.push({ma,q,u,t});x.bb+=t}
    if(x.noVt)x.bb+=x.noVt*(dm.baoBi||0);
    x.kgNow=r3(x.kgTP-x.kgFromTP);x.kgOut=r3(x.kgNow+x.kgBTP);const kp=x.kgOut;
    x.split=dm.dien!=null||dm.gas!=null;x.ot={dien:kp*(x.split?num(dm.dien):(dm.dienGa||0)),gas:x.split?kp*num(dm.gas):0,kh:kp*(dm.kh||0),thung:x.vcHN,guiKho:x.kdt};x.oth=x.ot.dien+x.ot.gas+x.ot.kh+x.ot.thung+x.ot.guiKho;
    const work=kp+x.kgFrom,labKg=work?x.lab/work:0;x.btpUnit=kp?(x.nvl+x.ot.dien+x.ot.gas+x.ot.kh+labKg*kp)/kp:null;x.lotMiss=0;x.lotCost=0;
    for(const e of x.ext){const u=e.date?btpDayUnit(e.date,x.id):null;if(u==null)x.lotMiss+=e.kg;else x.lotCost+=e.kg*u}if(x.intKg)x.lotCost+=x.intKg*(x.btpUnit||0);x.btpOut=x.kgBTP*(x.btpUnit||0);
    x.tot=x.nvl+x.lab+x.bb+x.oth+x.lotCost-x.btpOut;x.perKg=x.kgTP?x.tot/x.kgTP:0;x.perKg0=x.kgTP?(x.tot-x.bb)/x.kgTP:0;x.dmNvl=dm.tl?x.kgTP*100/dm.tl:null;x.dmCong=dm.cong100?x.kgTP*dm.cong100/100:null;x.dm=dm}
  return [...R.values()].filter(x=>x.kgIn||x.kgTP||x.h||x.kgBTP||x.kdt||x.kdtTP||x.vcHN)}
const _BU={k:'',m:new Map()};
function btpDayUnit(date,id){const L=liveLogs(),k=L.length+':'+L.reduce((a,l)=>a+(+l.at||0)%1e7,0)+':'+JSON.stringify(cfg()).length;if(_BU.k!==k){_BU.k=k;_BU.m=new Map()}const key=date+'|'+id;if(_BU.m.has(key))return _BU.m.get(key);_BU.m.set(key,null);const x=costs(date,date).find(y=>y.id===id);const u=x&&x.btpUnit!=null?x.btpUnit:null;_BU.m.set(key,u);return u}
function packVt(it,g){const V=vtc(),sp=V.sp[it.id+'|'+g];if(!sp)return null;let t=0;for(const [ma,dm] of sp.m){const u=vtUnitCost(ma);if(u!=null)t+=dm*u}
  const b=sp.b||PERBOX[it.id+'|'+g];if(b)for(const [ma,dm] of V.thung||[]){if(VT_NOCOST[ma])continue;const u=vtUnitCost(ma);if(u!=null)t+=dm*u/b}return t}
const goiTxt=(it,x)=>x.kgTP?[...x.packs.entries()].sort((a,b)=>a[0]-b[0]).map(([g])=>{const pv=packVt(it,g);return `<span>${packLabel(g).replace(' ','')}: <b>${fm(x.perKg0*g/1000+(pv!=null?pv:((x.dm||{}).baoBi||0)))}</b></span>`}).join('<br>'):'—';
function viewGT(v){const to=S.ui.gtTo||today(),from=S.ui.gtFrom||today().slice(0,8)+'01';const X=costs(from,to);
  const P=(a,t)=>t?` <span class="muted">${fm(a/t*100,1)}%</span>`:'';
  const card=x=>{const it=itemOf(x.id),dm=x.dm,K=x._k||x.id;const open=S.ui.gtOpen===K;
    const pk=[...x.packs.entries()].sort((a,b)=>a[0]-b[0]).map(([g,q])=>{const pv=packVt(it,g);const per=x.kgTP?x.perKg0*g/1000+(pv!=null?pv:(dm.baoBi||0)):null;return `<tr><td>Gói ${packLabel(g)} · ${fm(q)} gói</td><td><b>${per!=null?fm(per):'—'}</b> đ/gói</td></tr>`}).join('');
    const vtRows=x.vt.sort((a,b)=>b.t-a.t).map(v=>`<tr class="sub" style="font-size:13.5px;background:var(--card2,#f4f8fb)"><td style="padding-left:22px">${esc(vtName(v.ma))} <span class="muted">${v.ma} · ${fm(Math.ceil(v.q))} × ${fm(v.u,v.u<10?1:0)}</span></td><td>${fm(v.t)}</td></tr>`).join('');
    return `<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between"><b style="font-size:17px">${esc(it.name)}</b><span class="tiny muted">${fm(x.kgIn)} kg NVL → ${fm(x.kgTP)} kg TP</span></div>
     <table class="gt"><tr><th></th><th>Thực tế</th><th>Định mức</th></tr>
      <tr><td>Nguyên liệu (kg)</td><td>${fm(x.kgIn)}</td><td>${x.dmNvl!=null?fm(x.dmNvl):'—'}</td></tr>
      <tr><td>Tỷ lệ TP</td><td>${x.kgIn?fm(x.kgOut/x.kgIn*100,1)+'%':'—'}</td><td>${dm.tl?fm(dm.tl,1)+'%':'—'}</td></tr>
      <tr><td>Nhân công (công)</td><td>${fm(x.cong,1)}</td><td>${x.dmCong!=null?fm(x.dmCong,1):'—'}</td></tr></table>
     <table class="gt gtc"><tr><th>Khoản chi phí</th><th>Số tiền (đ)</th></tr>
      <tr><td>1. Nguyên liệu${x.nvlMiss?` <span class="chip r">${fm(x.nvlMiss)} kg chưa có giá</span>`:''}${P(x.nvl,x.tot)}</td><td>${fm(x.nvl)}</td></tr>
      <tr><td>2. Nhân công <span class="muted">${fm(x.h)} giờ</span>${P(x.lab,x.tot)}</td><td>${fm(x.lab)}</td></tr>
      <tr><td><a class="lnk" data-gto="${K}">${open?'▾':'▸'} 3. Vật tư bao bì</a> <span class="muted">${x.box?fm(x.box)+' thùng':''}</span>${P(x.bb,x.tot)}${x.vtMiss.length?` <span class="chip r">${x.vtMiss.length} VT chưa có giá</span>`:''}</td><td>${fm(x.bb)}</td></tr>
      ${open?vtRows+(x.noVt?`<tr class="sub" style="font-size:13.5px;background:var(--card2,#f4f8fb)"><td style="padding-left:22px">Quy cách chưa có định mức VT: ${fm(x.noVt)} gói × ${fm(dm.baoBi||0)} đ</td><td>${fm(x.noVt*(dm.baoBi||0))}</td></tr>`:''):''}
      ${x.split?`<tr><td>4. Điện <span class="muted">${fm(num(dm.dien))} đ/kg</span>${P(x.ot.dien,x.tot)}</td><td>${fm(x.ot.dien)}</td></tr>
      <tr><td>5. Gas <span class="muted">${fm(num(dm.gas))} đ/kg</span>${P(x.ot.gas,x.tot)}</td><td>${fm(x.ot.gas)}</td></tr>`:`<tr><td>4–5. Điện + gas <span class="chip">chưa tách</span> <span class="muted">${fm(dm.dienGa||0)} đ/kg</span>${P(x.ot.dien,x.tot)}</td><td>${fm(x.ot.dien)}</td></tr>`}
      <tr><td>6. Khấu hao TSCĐ <span class="muted">${fm(dm.kh||0)} đ/kg</span>${P(x.ot.kh,x.tot)}</td><td>${fm(x.ot.kh)}</td></tr>
      <tr><td>7. Vận chuyển ra Kho HN <span class="muted">${fm(x.kgHN)} kg × ${fm(khoX('hn').vc)} đ (theo phiếu xuất)</span>${P(x.ot.thung,x.tot)}</td><td>${fm(x.ot.thung)}</td></tr>
      <tr><td>8a. Phí kho thuê – BTP lấy về đóng gói <span class="bd" style="background:#e3eefa;color:#1a5ea8">627 · trích trước</span> <span class="muted">${fm(x.kgKdt)} kg lấy ra trong kỳ · vận chuyển, bốc vào/ra, lưu kho${x.kgKdt?' · +'+fm(x.kdt/x.kgKdt,0)+' đ/kg hàng đó':''}</span>${P(x.ot.guiKho,x.tot)}</td><td>${fm(x.ot.guiKho)}</td></tr>
      ${x.lotCost||x.lotMiss?`<tr><td>9. BTP lấy từ kho (giá lô) <span class="muted">${fm(x.kgFrom)} kg</span>${x.lotMiss?` <span class="chip r">${fm(x.lotMiss)} kg chưa có giá lô</span>`:''}</td><td>${fm(x.lotCost)}</td></tr>`:''}
      ${x.btpOut?`<tr><td>10. Trừ BTP vào kho, chưa đóng gói <span class="muted">${fm(x.kgBTP)} kg × ${fm(x.btpUnit)} đ</span></td><td>−${fm(x.btpOut)}</td></tr>`:''}
      <tr class="tot"><td><b>TỔNG CHI PHÍ${x.btpOut||x.lotCost?' THÀNH PHẨM':''}</b></td><td><b>${fm(x.tot)}</b></td></tr>${x.kgBTP?`<tr class="tot"><td><b>Giá BTP vào kho / kg</b> <span class="muted">(lô ngày này)</span></td><td><b>${x.btpUnit!=null?fm(x.btpUnit):'—'}</b></td></tr>`:''}<tr class="tot"><td><b>Giá thành / kg TP (đủ chi phí)</b></td><td><b>${x.kgTP?fm(x.perKg):'—'}</b></td></tr>${pk}${x.kdtTP?`<tr style="background:var(--card2,#f4f8fb)"><td>8b. Phí kho thuê – thành phẩm <span class="bd" style="background:#e3eefa;color:#1a5ea8">641 · chi phí bán hàng</span> <span class="muted">${fm(x.kgKdtTP||0)} kg lấy về/xuất trong kỳ · tính 1 lần, từ ngày gửi đến ngày lấy · hiện riêng, <b>không cộng</b> vào giá thành</span></td><td>${fm(x.kdtTP)}</td></tr>`:''}</table></div>`};
  v.innerHTML=`<h1 class="big">Giá thành</h1><div class="grid2"><label class="f"><span class="lab">Từ ngày</span><input type="date" id="gF" value="${from}"></label><label class="f"><span class="lab">Đến ngày</span><input type="date" id="gT" value="${to}"></label></div>
   <div class="tiny muted" style="margin:4px 0 10px">Tính theo kỳ: nguyên liệu theo lô (FIFO, giá kế toán điền); công theo giờ thực tế (giờ tăng ca × ${fm(otK(),2)}); vật tư = số gói thực tế đóng × định mức VT × đơn giá BQ; điện, gas, khấu hao theo định mức đ/kg; vận chuyển ra Kho HN theo phiếu xuất; phí kho thuê tính 1 lần khi lấy hàng về hoặc xuất, số ngày từ ngày gửi thực tế của lô (8a BTP lấy về đóng gói cộng vào giá thành; 8b thành phẩm là chi phí bán hàng, không cộng). Công xuất hàng chia theo kg thành phẩm. Lô chưa có giá thì giá thành còn thiếu.</div>
   <div class="grid2" style="margin-bottom:10px"><label class="f"><span class="lab">Sản phẩm</span><select id="gP"><option value="">Tất cả sản phẩm</option>${X.map(x=>`<option value="${x.id}"${S.ui.gtP===x.id?' selected':''}>${esc(itemOf(x.id).name)}</option>`).join('')}</select></label>
   <label class="f"><span class="lab">Xem</span><div class="opt" style="margin:0">${[['ky','Cả kỳ'],['ngay','Từng ngày'],['dc','❄️ Đối chiếu kho thuê']].map(([k,l])=>`<button class="${(S.ui.gtM||'ky')===k?'on':''}" data-gm="${k}">${l}</button>`).join('')}</div></label></div>
   ${(()=>{if(S.ui.gtM==='dc')return dcHTML(from,to);const XP=X.filter(x=>!S.ui.gtP||x.id===S.ui.gtP);if(!XP.length)return '<div class="empty">Không có phiếu trong kỳ.</div>';
     if((S.ui.gtM||'ky')==='ky')return XP.map(card).join('');
     const days=[];for(let d=from;d<=to;d=addDays(d,1))days.push(d);const byDay=new Map(days.map(d=>[d,costs(d,d)]));
     return XP.map(x0=>{const it=itemOf(x0.id);const rows=days.map(d=>({d,x:(byDay.get(d)||[]).find(y=>y.id===x0.id)})).filter(r=>r.x);
       return `<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between"><b style="font-size:17px">${esc(it.name)}</b><span class="tiny muted">${rows.length} ngày có phiếu · cả kỳ ${x0.kgTP?fm(x0.perKg)+' đ/kg':'—'}</span></div>
        <style>.gtd>tbody>tr>td,.gtd>tbody>tr>th{white-space:nowrap;padding-left:4px;padding-right:4px;font-size:14px}.gtd>tbody>tr>th{font-size:10.5px}.gtd .card{margin:6px 0!important;box-shadow:none;border:1px solid var(--line)}.gtd .card td{white-space:normal}.gtd td.gpk{font-size:13px;line-height:1.45;white-space:normal}.gtd td.gpk span{white-space:nowrap}.gtd .gpk span{white-space:nowrap}.gtd .gpk b{font-weight:700}</style><table class="gt gtd"><tr><th>Ngày</th><th>TP kg</th><th>Tỷ lệ</th><th>Đ/kg</th><th>Đ/gói</th></tr>
        ${rows.map(({d,x})=>{const k=x0.id+'|'+d,op=S.ui.gtDay===k;x._k=k;const hi=x.kgTP&&x0.kgTP&&x.perKg>x0.perKg*1.05;return `<tr data-gd="${k}" style="cursor:pointer${op?';background:var(--tint,#eaf2f9)':''}"><td><b>${op?'▾':'▸'} ${d.slice(8,10)}/${d.slice(5,7)}</b></td><td>${fm(x.kgTP)}${x.kgBTP?'<div class="tiny muted">+BTP '+fm(x.kgBTP)+'</div>':''}</td><td>${x.kgIn&&x.kgOut?fm(x.kgOut/x.kgIn*100,1)+'%':'—'}</td><td><b${hi?' style="color:var(--bad)"':''}>${x.kgTP?fm(x.perKg):'<span class="muted" style="font-weight:400">chưa đóng gói</span>'}</b></td><td class="gpk">${x.kgTP?goiTxt(it,x):''}</td></tr>${op?`<tr><td colspan="5" style="padding:0"><div class="tiny muted" style="padding:6px 4px 0">Nguyên liệu ${fm(x.kgIn)} kg · tổng chi phí ${fm(x.tot)} đ</div>${card(x)}</td></tr>`:''}`}).join('')}
        <tr class="tot"><td><b>Cả kỳ</b></td><td><b>${fm(x0.kgTP)}</b></td><td><b>${x0.kgIn&&x0.kgOut?fm(x0.kgOut/x0.kgIn*100,1)+'%':'—'}</b></td><td><b>${x0.kgTP?fm(x0.perKg):'—'}</b></td><td class="gpk"><b>${x0.kgTP?goiTxt(it,x0):''}</b></td></tr></table>
        <div class="tiny muted" style="margin-top:6px">Bấm vào một ngày để xem kg nguyên liệu, tổng chi phí và đủ 8 khoản chi phí. Giá/kg tô đỏ: cao hơn cả kỳ trên 5%. Ngày chỉ sản xuất mà chưa đóng gói thì chưa có giá/kg.</div></div>`}).join('')})()}
   ${X.length&&S.ui.gtM!=='dc'?'<button class="btn block" id="gX">⬇ Xuất Excel</button>':''}`;bindDc(from,to);
  $('#gF').onchange=e=>{S.ui.gtFrom=e.target.value;render()};$('#gT').onchange=e=>{S.ui.gtTo=e.target.value;render()};
  $$('[data-gto]').forEach(a=>a.onclick=e=>{e.stopPropagation();S.ui.gtOpen=S.ui.gtOpen===a.dataset.gto?null:a.dataset.gto;render()});
  $('#gP').onchange=e=>{S.ui.gtP=e.target.value;render()};$$('[data-gm]').forEach(b=>b.onclick=()=>{S.ui.gtM=b.dataset.gm;render()});
  $$('[data-gd]').forEach(r=>r.onclick=()=>{S.ui.gtDay=S.ui.gtDay===r.dataset.gd?null:r.dataset.gd;render()});
  const gx=$('#gX');if(gx)gx.onclick=()=>exportXlsx(from,to,X.filter(x=>!S.ui.gtP||x.id===S.ui.gtP),(S.ui.gtM||'ky')==='ngay')}
/* v158: đối chiếu kho thuê cuối tháng */
function dcCalc(from,to){const C=calc(),out=[];for(const k of thues()){const D={k,btp:{kl:0,vc:0,kg:0},tp:{kl:0,vc:0,kg:0},exp:{kl:0,vc:0},P:0,Q:0,rows:[]};
  for(const G of C.gs.values()){if(G.kho!==k.id||G.date>to)continue;const u=gsU(G),B=G.t==='tp'?D.tp:D.btp,A=gsAccr(G,from,to);D.exp.kl+=A.kl;D.exp.vc+=A.vc;let tr=0,kgOut=0;
    for(const e of G.out){if(e.date>=from&&e.date<=to){kgOut+=e.n*u;const o=gsCost(G,e.n,e.date),p=gsPart(G,e.n,e.date,from,to);const kl=o.bocIn+o.luu+o.bocOut;B.kl+=kl;B.vc+=o.vcIn+o.vcOut;B.kg+=o.kg;D.P+=kl-p.kl;tr+=kl}else if(e.date>to)D.Q+=gsPart(G,e.n,e.date,from,to).kl}
    if(G.n>1e-9)D.Q+=gsPart(G,G.n,null,from,to).kl;
    const left=(G.n+G.out.filter(e=>e.date>to).reduce((a,e)=>a+e.n,0))*u;if(A.tot>0.5||kgOut||left>1e-6)D.rows.push({G,kg0:G.n0*u,kgOut,left,tr,acc:A.kl,vc:A.vc})}
  D.tr=D.btp.kl+D.tp.kl;D.hd=((cfg().kdtHd||{})[from+'_'+to+'|'+k.id]);out.push(D)}return out}
function dcHTML(from,to){const DL=dcCalc(from,to);if(!DL.length)return '<div class="empty">Chưa khai kho đông thuê ở Danh mục kho.</div>';
  const r=(t,v,st)=>`<tr${st?` style="${st}"`:''}><td>${t}</td><td style="text-align:right">${v}</td></tr>`;
  return DL.map(D=>{const has=D.hd!=null&&D.hd!=='',hd=num(D.hd),cl=hd-D.tr,ex=D.Q-D.P,rest=hd-D.exp.kl;
   return `<div class="card" style="margin-bottom:10px"><b style="font-size:17px">❄️ ${esc(D.k.n)}</b> <span class="tiny muted">${from.split('-').reverse().join('/')} – ${to.split('-').reverse().join('/')}</span>
   <table class="gt" style="margin-top:8px">
   ${r(`Đã trích – BTP lấy về đóng gói <span class="bd" style="background:#e3eefa;color:#1a5ea8">335 → 627</span><div class="tiny muted">${fm(D.btp.kg)} kg · bốc vào/ra + lưu kho cả thời gian gửi · đã nằm trong giá lô (8a)</div>`,fm(D.btp.kl))}
   ${r(`Đã trích – thành phẩm <span class="bd" style="background:#e3eefa;color:#1a5ea8">335 → 641</span><div class="tiny muted">${fm(D.tp.kg)} kg lấy về/xuất trong kỳ · bốc vào/ra + lưu kho cả thời gian gửi (8b)</div>`,fm(D.tp.kl))}
   ${r('<b>Cộng app trích trước</b>','<b>'+fm(D.tr)+'</b>','background:var(--card2,#f4f8fb)')}
   ${r(`Hoá đơn kho lạnh (chưa VAT) <span class="tiny muted">kế toán gõ</span>`,`<input id="dcHd_${D.k.id}" inputmode="numeric" value="${has?fm(hd):''}" placeholder="0" style="width:130px;text-align:right;font-weight:700"> <button class="btn" data-dchd="${D.k.id}" style="padding:4px 10px">Lưu</button>`)}
   ${has?r('<b>Chênh lệch</b> (hoá đơn − đã trích)','<b>'+(cl>0?'+':'')+fm(cl)+'</b>','background:#fdecea'):''}
   ${has?r(`<span class="muted">Trong đó do lệch thời điểm (app tính được):<br>+ phí trong kỳ của hàng còn nằm kho cuối kỳ (chưa trích): ${fm(D.Q)}<br>− phí các kỳ trước của hàng lấy ra trong kỳ: ${fm(D.P)}</span>`,'<span class="muted">'+(ex>0?'+':'')+fm(ex)+'</span>'):''}
   ${has?r(`<b>Chênh lệch cần xử lý</b> <span class="tiny muted">(hoá đơn − phí phát sinh trong kỳ app tính ${fm(D.exp.kl)})</span><div class="tiny muted">${Math.abs(rest)<1?'Khớp.':'So bảng kê kho lạnh; đúng hoá đơn thì điều chỉnh: hàng còn tồn → 627, đã bán → 632.'}</div>`,'<b style="color:'+(Math.abs(rest)<1?'var(--ok,#2e7d32)':'var(--bad)')+'">'+(rest>0?'+':'')+fm(rest)+'</b>'):''}
   ${r(`<span class="muted">Vận chuyển xe công ty (không thuộc hoá đơn kho lạnh, MISA ghi theo chi phí xe thực tế): BTP ${fm(D.btp.vc)} · TP ${fm(D.tp.vc)}</span>`,'')}
   </table>
   <div class="alert" style="margin-top:8px;font-size:13.5px"><b>Gợi ý bút toán</b> (kế toán trưởng chốt)<br>· Khi nhập giá lô đóng gói: Nợ 154(627) / Có 335: <b>${fm(D.btp.kl)}</b><br>· Khi xuất/lấy thành phẩm: Nợ 641 / Có 335: <b>${fm(D.tp.kl)}</b><br>· Hoá đơn kho lạnh: Nợ 335 + Nợ 1331 / Có 331: <b>${has?fm(hd):'…'}</b> + VAT${has&&Math.abs(rest)>=1?`<br>· Chênh lệch cần xử lý ${fm(rest)}: Nợ/Có 627 (hàng còn tồn) hoặc 632 (đã bán)`:''}${has&&Math.abs(ex)>=1?`<br>· Phần lệch thời điểm ${fm(ex)} để lại số dư 335, tự tất toán khi hàng được lấy về hoặc xuất.`:''}</div>
   <div class="sec" style="margin-top:10px">Tồn theo từng lần gửi (để so bảng kê kho lạnh)</div><div class="group">${D.rows.sort((a,b)=>a.G.date.localeCompare(b.G.date)).map(x=>`<div class="row"><div class="grow"><div class="t">${esc(itemOf(x.G.item).name)} · ${gsLbl(x.G)} <span class="chip ${x.G.t==='tp'?'':'b'}">${x.G.t==='tp'?'TP':'BTP'+(x.G.lot?' lô '+esc(x.G.lot):'')}</span></div><div class="tiny muted">Gửi ${x.G.date.split('-').reverse().join('/')} · ${fm(x.kg0)} kg · lấy trong kỳ ${fm(x.kgOut)} kg · phí trong kỳ ${fm(x.acc)}</div></div><div class="num">${fm(x.left)} kg<div class="tiny muted">còn cuối kỳ</div></div></div>`).join('')||'<div class="empty">Không có.</div>'}</div>
   <button class="btn block" data-dcx="${D.k.id}" style="margin-top:8px">⬇ Tải Excel đối chiếu</button></div>`}).join('')}
function bindDc(from,to){$$('[data-dchd]').forEach(b=>b.onclick=async()=>{const id=b.dataset.dchd,raw=$('#dcHd_'+id).value.replace(/[^\d-]/g,'');const c2=JSON.parse(JSON.stringify(cfg()));c2.kdtHd=c2.kdtHd||{};const key=from+'_'+to+'|'+id;if(raw==='')delete c2.kdtHd[key];else c2.kdtHd[key]=+raw;b.disabled=true;try{await cfgPut(c2);S.cfg=c2;toast('✓ Đã lưu hoá đơn kho lạnh');render()}catch(e){b.disabled=false;toast('Chưa lưu được')}});
  $$('[data-dcx]').forEach(b=>b.onclick=()=>{if(!window.XLSX)return toast('Đang tải thư viện Excel, thử lại');const D=dcCalc(from,to).find(d=>d.k.id===b.dataset.dcx);if(!D)return;const wb=XLSX.utils.book_new(),f=d=>d.split('-').reverse().join('/');
    const a=[['ĐỐI CHIẾU KHO THUÊ: '+D.k.n,f(from)+' – '+f(to)],[],['Khoản','Số tiền (đ)'],['Đã trích BTP (335→627)',Math.round(D.btp.kl)],['Đã trích TP (335→641)',Math.round(D.tp.kl)],['Cộng app trích trước',Math.round(D.tr)],['Hoá đơn kho lạnh (chưa VAT)',D.hd!=null?num(D.hd):''],['Chênh lệch (hoá đơn − đã trích)',D.hd!=null?Math.round(num(D.hd)-D.tr):''],['+ Phí trong kỳ của hàng còn trong kho',Math.round(D.Q)],['− Phí các kỳ trước của hàng lấy ra trong kỳ',Math.round(D.P)],['Phí phát sinh trong kỳ app tính (bốc + lưu)',Math.round(D.exp.kl)],['Chênh lệch cần xử lý',D.hd!=null?Math.round(num(D.hd)-D.exp.kl):''],['Vận chuyển xe công ty – BTP (tham khảo)',Math.round(D.btp.vc)],['Vận chuyển xe công ty – TP (tham khảo)',Math.round(D.tp.vc)]];
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Đối chiếu');
    const t=[['Ngày gửi','Mặt hàng','Loại','Lô','Quy cách','Kg gửi','Kg lấy ra trong kỳ','Kg còn cuối kỳ','Phí bốc + lưu phát sinh trong kỳ','Phí đã trích trong kỳ','Vận chuyển trong kỳ (tham khảo)']];
    for(const x of D.rows)t.push([f(x.G.date),itemOf(x.G.item).name,x.G.t==='tp'?'TP':'BTP',x.G.lot||'',gsLbl(x.G),r3(x.kg0),r3(x.kgOut),r3(x.left),Math.round(x.acc),Math.round(x.tr),Math.round(x.vc)]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(t),'Theo lần gửi');XLSX.writeFile(wb,'Doi_chieu_kho_thue_'+from+'_'+to+'.xlsx')})}
function exportXlsx(from,to,X,byDay){if(!window.XLSX)return toast('Chưa tải được thư viện Excel – thử lại');const wb=XLSX.utils.book_new();
  const a=[['Mặt hàng','Kg NVL','Kg TP','Tỷ lệ TP %','ĐM tỷ lệ %','Giờ công','Công','ĐM công','CP nguyên liệu','Kg NVL chưa có giá','CP nhân công','Vật tư bao bì','Điện ga KH vận chuyển kho thuê BTP (8a)','Tổng CP','Giá/kg TP (đủ chi phí)','Kho thuê TP (8b, 641 – không cộng)']];
  for(const x of X)a.push([itemOf(x.id).name,r3(x.kgIn),r3(x.kgTP),x.kgIn?r3(x.kgOut/x.kgIn*100):'',x.dm.tl||'',r3(x.h),r3(x.cong),x.dmCong!=null?r3(x.dmCong):'',Math.round(x.nvl),r3(x.nvlMiss),Math.round(x.lab),Math.round(x.bb),Math.round(x.oth),Math.round(x.tot),Math.round(x.perKg),Math.round(x.kdtTP||0)]);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Giá thành');
  if(byDay){const b=[['Ngày','Mặt hàng','Kg NVL','Kg TP','Tỷ lệ TP %','CP nguyên liệu','CP nhân công','Vật tư bao bì','Điện','Gas','Khấu hao','Vận chuyển HN','Kho thuê BTP (8a)','Tổng CP','Giá/kg TP','Giá / gói','Kho thuê TP (8b, không cộng)']];const ids=new Set(X.map(x=>x.id));
    for(let d=from;d<=to;d=addDays(d,1))for(const x of costs(d,d))if(ids.has(x.id))b.push([d.split('-').reverse().join('/'),itemOf(x.id).name,r3(x.kgIn),r3(x.kgTP),x.kgIn&&x.kgOut?r3(x.kgOut/x.kgIn*100):'',Math.round(x.nvl),Math.round(x.lab),Math.round(x.bb),Math.round(x.ot.dien),Math.round(x.ot.gas),Math.round(x.ot.kh),Math.round(x.ot.thung),Math.round(x.ot.guiKho),Math.round(x.tot),x.kgTP?Math.round(x.perKg):'',x.kgTP?[...x.packs.keys()].sort((a,b)=>a-b).map(g=>{const pv=packVt(itemOf(x.id),g);return packLabel(g)+': '+Math.round(x.perKg0*g/1000+(pv!=null?pv:(x.dm.baoBi||0)))}).join('; '):'',Math.round(x.kdtTP||0)]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(b),'Theo ngày')}
  const b=[['Ngày','Công đoạn','Mặt hàng','Chi tiết','Số người','Tổng giờ làm','Số người tăng ca','Giờ tăng ca','Người nhập','Ghi chú']];
  for(const l of liveLogs().filter(l=>!isCh(l)&&l.date>=from&&l.date<=to).sort((p,q)=>p.date.localeCompare(q.date)))b.push([l.date,KIND[l.kind].n,l.item?itemOf(l.item).name:'',logSum(l).replace(/<[^>]+>/g,''),num(l.people),r3(HW(l)),num(l.pot),r3(HO(l)),nameOf(l.by),l.note||'']);
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(b),'Phiếu');
  XLSX.writeFile(wb,`Gia thanh san xuat ${from} den ${to}.xlsx`)}

/* ================= v120: XƯỞNG CHUỐI (ủ rấm) =================
   cnx  {loai,ncc,nccCode,kg,price,ship,lot}
   cvu  {loai,room,gio,code,takes:[{id(lô cnx),lot,kg}],kg}
   cloc {loai,dest,takes:[{b(mẻ cvu),kg}],kgIn,outs:[{p,q,kg}],kgOk,hong}
   cxuat{dest,lines:[{p,q}],xe} */
const tName=t=>(chc().types[t]||{}).name||t||'?';
const prods=t=>(chc().prods||[]).filter(p=>p.active!==false&&(!t||p.t===t));
const prodOf=id=>(chc().prods||[]).find(p=>p.id===id)||{id,name:id,u:'kg',kg:1};
const qU=(p,q)=>(!p.u||p.u==='kg')?fm(q)+' kg':fm(r3(num(q)*(p.kg||1)),1)+' kg ('+fm(num(q),1)+' '+p.u+')'; /* v162: luôn hiện kg trước, gói/quả trong ngoặc (cả phiếu cũ) */
/* v124: chuối tiêu chia loại A/B (lô xanh, mẻ, sản phẩm, giá thành, kế hoạch) */
const AB=t=>t==='tieu';
const grOf=p=>AB(p.t)?(p.gr||(['tkg','tbep'].includes(p.id)?'B':'A')):'';
const lotGr=l=>AB(l.loai)?(l.grade||'A'):'';
const thungOf=t=>num((chc().types[t]||{}).thung)||(t==='tay'?15:16);
/* v125: chuối xanh nhập theo thùng → kg */
function thKg(f){const k=thungOf(f.loai);if(AB(f.loai)){f.kgA=num(f.kgAm)||num(f.thA)*k;f.kgB=num(f.kgBm)||num(f.thB)*k}else f.kg=num(f.kgm)||num(f.th)*k;kgPh(f)}
/* v149: ô kg tự hiện số kg = thùng × quy cách (chữ xanh), cân thực tế thì gõ đè */
function kgPh(f){if(typeof document==='undefined')return;if(!document.getElementById('kgAutoCss'))document.head.insertAdjacentHTML('beforeend','<style id="kgAutoCss">input.kgauto::placeholder{color:#1f7a45;font-weight:700;opacity:1}input.kgauto{background:#EAF6EF;border-color:#9fd3b4}</style>');const k=thungOf(f.loai);for(const [t,g] of [['thA','kgAm'],['thB','kgBm'],['th','kgm']]){const e=document.querySelector(`[data-f="${g}"]`);if(!e)continue;const th=num(f[t]),auto=th&&!String(f[g]??'').trim();e.placeholder=th?fm(th*k)+' kg':'= thùng × '+fm(k);e.classList.toggle('kgauto',!!auto)}}
const lotKgTh=x=>x&&x.th>0?x.kg/x.th:0; /* kg/thùng thực tế của lô */
const dowVN=d=>d?['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][new Date(d+'T00:00:00Z').getUTCDay()]:'';
const dayN=(d,ref)=>Math.round((new Date((ref||today())+'T00:00:00Z')-new Date(d+'T00:00:00Z'))/864e5);/* v141: ngày vào = N0; rấm 3 ngày (N0–N2); N2 lọc Win, N3 xuất Win; khách khác lọc + xuất N3 → xuất xưởng = ngày vào + 3 */
function calcCh(){const L=liveLogs().filter(isCh).sort((a,b)=>(a.date+String(a.at).padStart(15,'0')).localeCompare(b.date+String(b.at).padStart(15,'0')));
  const lots=new Map(),lotById=new Map(),bat=new Map(),tp=new Map();
  for(const l of L){
    if(l.kind==='cnx'){const x={id:l.id,lot:l.lot,date:l.date,kg:num(l.kg),left:num(l.kg),price:lotPrice(l),ncc:l.ncc,loai:l.loai,gr:lotGr(l),th:num(l.thung),thLeft:num(l.thung)};if(!lots.has(l.loai))lots.set(l.loai,[]);lots.get(l.loai).push(x);lotById.set(l.id,x)}
    else if(l.kind==='cvu'){const b={id:l.id,code:l.code,room:+l.room,loai:l.loai,date:l.date,gio:l.gio||'',kg:0,left:0,cost:0,kgP:0,miss:0,took:0,ok:0,hong:0,src:[],outs:[],kgA:0,kgB:0,cA:0,pA:0,cB:0,pB:0,uA:0,uB:0,sug:num(l.sug)};
      b.th=0;for(const t of l.takes||[]){const x=lotById.get(t.id),kg=num(t.kg);if(x){x.left=r3(x.left-kg);x.thLeft=r3(x.thLeft-num(t.th))}b.kg=r3(b.kg+kg);b.th=r3(b.th+num(t.th));const g=x?x.gr:(AB(l.loai)?'A':'');if(g==='B')b.kgB=r3(b.kgB+kg);else if(g)b.kgA=r3(b.kgA+kg);b.src.push({lot:t.lot||(x&&x.lot)||'?',kg,ncc:x&&x.ncc,gr:g});if(x&&x.price!=null){b.cost+=kg*x.price;b.kgP+=kg;if(g==='B'){b.cB+=kg*x.price;b.pB+=kg}else if(g){b.cA+=kg*x.price;b.pA+=kg}}else b.miss+=kg}
      b.left=b.kg;bat.set(l.id,b)}
    else if(l.kind==='cloc'){const kin=num(l.kgIn)||(l.takes||[]).reduce((s,t)=>s+num(t.kg),0);
      const fa=fracA(l);for(const t of l.takes||[]){const b=bat.get(t.b);if(!b)continue;const kg=num(t.kg),sh=kin?kg/kin:0;b.left=r3(b.left-kg);if(AB(b.loai)){const f=fa==null?(b.kg?b.kgA/b.kg:1):fa;b.uA=r3(b.uA+kg*f);b.uB=r3(b.uB+kg*(1-f))}b.took=r3(b.took+kg);b.ok+=num(l.kgOk)*sh;b.hong+=num(l.hong)*sh;b.outs.push({log:l.id,date:l.date,kg});b.last=l.date}
      for(const t of l.gtk||[]){const x=lotById.get(t.id),kg=num(t.kg);if(x){x.thLeft=r3(x.thLeft-(x.kg?x.th*kg/x.kg:0));x.left=r3(x.left-kg)}}
      for(const o of l.outs||[])tp.set(o.p,(tp.get(o.p)||0)+num(o.q))}
    else if(l.kind==='cxuat'){for(const x of l.lines||[])tp.set(x.p,(tp.get(x.p)||0)-num(x.q))}}
  return {lots,lotById,bat,tp}}
function fracA(l){if(!AB(l.loai))return null;let a=0,b=0;for(const o of l.outs||[]){const p=prodOf(o.p),k=num(o.kg)||num(o.q)*(p.kg||1);if(grOf(p)==='B')b+=k;else a+=k}return a+b>0?a/(a+b):null}
const ucGr=(b,g)=>g==='B'?(b.pB?b.cB/b.pB:unitCost(b)):g==='A'?(b.pA?b.cA/b.pA:unitCost(b)):unitCost(b);
const abTxt=b=>AB(b.loai)&&(b.kgA||b.kgB)?` · A ${fm(b.kgA)} / B ${fm(b.kgB)}`:'';
const openBats=(C,t)=>[...C.bat.values()].filter(b=>b.left>0.05&&(!t||b.loai===t)).sort((a,b)=>(a.date+a.gio).localeCompare(b.date+b.gio));
const unitCost=b=>b.kgP?b.cost/b.kgP:null;
function batStat(b){const T=chc().types[b.loai]||{days:4,marks:{}},n=dayN(b.date);const m=(T.marks||{})[n];
  if(n>T.days)return {n,tag:`<span class="chip r">Quá hạn ${n-T.days} ngày</span>`,lv:3};
  if(m)return {n,tag:`<span class="chip ${n===T.days?'g':'w'}">Ngày ${n} – lọc ${esc(m)}</span>`,lv:n===T.days?2:1};
  if(n===T.days&&T.lag)return {n,tag:`<span class="chip g">Ngày ${n} – xuất</span>`,lv:2};
  return {n,tag:`<span class="chip">${n<=0?'Mới vào':'Ngày '+n}</span>`,lv:0}}
function dayBar(b){const T=chc().types[b.loai]||{days:4,marks:{}},n=dayN(b.date);let h='';
  for(let i=1;i<=T.days;i++){const m=(T.marks||{})[i];const st=i<n?'background:var(--accent);color:#fff':i===n?(m?(i===T.days?'background:#2E8B57;color:#fff':'background:#F2A900;color:#fff'):'background:var(--accent);color:#fff'):'background:var(--sunk);color:var(--muted)';
    h+=`<span style="flex:1;text-align:center;font-size:11.5px;font-weight:700;padding:3px 0;border-radius:6px;${st}">N${i}${m?' '+esc(m):i===T.days&&T.lag?' xuất':''}${i===n?' •':''}</span>`}
  return `<div style="display:flex;gap:3px;margin-top:5px">${h}</div>`}
function batRow(b){const s=batStat(b);return `<div class="row tap" data-bid="${esc(b.id)}" style="${s.lv===3?'background:rgba(220,50,50,.07)':''}"><div class="grow"><div class="t">${esc(b.code)} · ${esc(tName(b.loai))} ${s.tag}</div><div class="s">vào ${dmy(b.date)}${b.gio?' '+esc(b.gio):''} · ${b.th?fm(b.th)+' thùng · ':''}${fm(b.kg)} kg${abTxt(b)} · <b>còn ${fm(b.left)} kg</b>${b.took?' · đã lấy '+fm(b.took):''}</div>${dayBar(b)}</div><span class="chev">›</span></div>`}
function roomsHTML(C,tpH){let h='';const ALL=openBats(C),TP=ALL.filter(b=>atTP(b)),OB=ALL.filter(b=>!atTP(b));const RL=[...new Set([...roomList(),...OB.map(b=>+b.room).filter(Boolean)])].sort((a,b)=>a-b);for(const r of RL){const B=OB.filter(b=>b.room===r);
  h+=`<div class="sec">Kho ${r}${roomList().includes(r)?'':' (ngoài kho ủ)'} <span style="font-weight:400">(${fm(capOf(r)/1000)} tấn)</span>${B.length?' · '+fm(B.reduce((s,b)=>s+b.left,0))+' kg':' · trống'}</div><div class="group">${B.map(batRow).join('')||'<div class="empty">Phòng trống.</div>'}</div>`}h+=`<div class="sec">Kho ${KHO_TP} – lọc lựa &amp; thành phẩm tồn</div><div class="group"><div class="row" style="background:var(--sunk)"><div class="grow t" style="color:var(--accent)">Chuối ra ủ từ các kho (rấm đủ: tiêu ${ramOf('tieu')} ngày · tây ${ramOf('tay')} ngày)</div><div class="num" style="font-weight:800">${fm(TP.reduce((s,b)=>s+b.left,0))} kg</div></div>${TP.map(batRow).join('')||'<div class="empty">Chưa có mẻ ra ủ.</div>'}${tpH!=null?`<div class="row" style="background:var(--sunk)"><div class="grow t" style="color:var(--accent)">Thành phẩm sau lọc (chưa xuất)</div></div>${tpH||'<div class="empty">Không có.</div>'}`:''}</div>`;return h}
function bindBats(){$$('[data-bid]').forEach(r=>r.onclick=()=>batDetail(r.dataset.bid))}
function batDetail(id){const C=calcCh(),b=C.bat.get(id);if(!b)return;const s=batStat(b),uc=unitCost(b);
  const html=`<div class="s">${esc(tName(b.loai))} · ${atTP(b)?'Kho '+KHO_TP+' (từ kho '+b.room+')':'Kho '+b.room} · vào ${dmy(b.date)} ${esc(b.gio)} · ${s.tag}</div>${dayBar(b)}
   <table class="gt"><tr><td>Kg vào phòng</td><td><b>${fm(b.kg)}</b></td></tr>${AB(b.loai)?`<tr><td>Loại A / B vào</td><td>${fm(b.kgA)} / ${fm(b.kgB)}</td></tr><tr><td>Còn ước tính A / B</td><td>${fm(Math.max(0,b.kgA-b.uA))} / ${fm(Math.max(0,b.kgB-b.uB))}</td></tr>`:''}<tr><td>Đã lấy ra lọc</td><td>${fm(b.took)}</td></tr><tr><td>Còn trong phòng</td><td><b>${fm(b.left)}</b></td></tr>
   <tr><td>Kg đạt (chia theo tỷ lệ)</td><td>${fm(b.ok)}${b.took?' ('+fm(b.ok/b.took*100,1)+'%)':''}</td></tr><tr><td>Loại / hỏng</td><td>${fm(b.hong)}</td></tr>${isAdmin()&&uc!=null?`<tr><td>Giá chuối xanh bình quân</td><td>${fm(uc)} đ/kg</td></tr>`:''}</table>
   <div class="tiny muted" style="margin-top:6px">Lô xanh: ${b.src.map(x=>esc(x.lot)+(x.gr?' ('+x.gr+')':'')+' '+fm(x.kg)+' kg').join(' · ')||'—'}</div>
   <div class="tiny muted">Các lần lấy: ${b.outs.map(o=>dmy(o.date)+' '+fm(o.kg)+' kg').join(' · ')||'chưa lấy'}</div>
   ${b.left>0.05?`<button class="btn block pri" id="bLoc" style="margin-top:12px">Lọc lựa mẻ này</button><button class="btn block" id="bClose" style="color:var(--bad)">Đóng mẻ – ghi ${fm(b.left)} kg còn lại là hỏng</button>`:''}`;
  const close=sheet('Mẻ '+esc(b.code),html);
  const lb=$('#bLoc');if(lb)lb.onclick=()=>{close();const q={};q[b.id]=String(b.left).replace('.',',');openFormCh('cloc',{loai:b.loai,tk:q})};
  const bc=$('#bClose');if(bc)bc.onclick=async()=>{if(!await ask(`Đóng mẻ ${b.code}: ghi ${fm(b.left)} kg còn lại là loại/hỏng?`))return;
    const d={kind:'cloc',date:today(),loai:b.loai,dest:'khac',takes:[{b:b.id,kg:b.left}],kgIn:b.left,outs:[],kgOk:0,hong:b.left,people:0,hours:0,hv:2,note:'Đóng mẻ – phần còn lại ghi hỏng',by:S.uid,at:Date.now()};
    try{await S.db.doc('mlog/'+newId(d.date)).set(d);toast('✓ Đã đóng mẻ');close()}catch(e){if(e&&e.code==='queued'){toast('⏳ Đã giữ trên máy, tự gửi lại');close()}else toast('Chưa lưu được')}}}
function logSumCh(l){
  if(l.kind==='cnx')return `${esc(tName(l.loai))} xanh${l.grade?' loại '+esc(l.grade):''} · ${esc(l.ncc||'')} · ${l.thung?fm(l.thung)+' thùng = ':''}${fm(l.kg)} kg${l.price?' × '+fm(l.price)+' đ':''} · lô ${esc(l.lot||'')}${l.cpTien?' · chi phí nhập '+fm(l.cpTien)+' đ ('+fm(l.cpTien/num(l.kg),1)+' đ/kg)':''}`;
  if(l.kind==='cvu')return `${esc(l.code||'')} · Kho ${esc(l.room)} · ${esc(tName(l.loai))} · ${l.th?fm(l.th)+' thùng · ':''}${fm(l.kg)} kg vào ủ`;
  if(l.kind==='cloc'&&l.src==='kho1')return `${esc(tName(l.loai))} nải ← kho 1 · lấy ${fm(l.kgIn)} kg (${(l.gtk||[]).map(t=>esc(t.lot||'?')+' '+fm(t.kg)).join(', ')}) · đạt ${fm(l.kgOk)} kg · hỏng ${fm(l.hong)} kg`;
  if(l.kind==='cloc'){const C=calcCh();return `${esc(tName(l.loai))} → ${CDEST[l.dest]||l.dest} · lấy ${fm(l.kgIn)} kg (${(l.takes||[]).map(t=>{const b=C.bat.get(t.b);return esc(b?b.code:'?')+' '+fm(t.kg)}).join(', ')}) · đạt ${fm(l.kgOk)} kg · hỏng ${fm(l.hong)} kg`}
  if(l.kind==='cxuat')return `→ ${l.xe?'🚚 '+esc(l.xe)+(l.gio?' '+esc(l.gio):'')+' · ':''}${l.bocTien?'bốc '+fm(l.bocTien)+' đ · ':''}${esc([...new Set((l.lines||[]).map(x=>XGN[x.g||xgOf(prodOf(x.p))]))].join(', ')||CXD[l.dest]||l.dest)} · ${(l.lines||[]).map(x=>{const p=prodOf(x.p);return (x.k?'👤 '+esc(x.k)+': ':'')+esc(p.name)+' '+(x.th?fm(x.th)+' thùng · ':'')+qU(p,x.q)}).join(', ')}`;
  return ''}
function detCh(l){if(l.kind==='cloc'&&(l.outs||[]).length)return `<table class="gt">${l.outs.map(o=>{const p=prodOf(o.p);return `<tr><td>${esc(p.name)}</td><td>${qU(p,o.q)}</td></tr>`}).join('')}<tr><td>Loại / hỏng</td><td>${fm(l.hong)} kg</td></tr></table>`;return ''}

/* ---- Màn chính xưởng chuối ---- */
function viewHomeCh(v){const C=calcCh();
  const btn=k=>`<button class="sxbig" data-k="${k}" style="background:${KIND[k].c}"><span class="n">${kOrd(k)}</span><span><b>${KIND[k].n}</b><small>${KIND[k].s}</small></span></button>`;
  const ob=openBats(C),rem=ob.map(b=>({b,s:batStat(b)})).filter(x=>x.s.lv>0).sort((a,b)=>b.s.lv-a.s.lv);
  const green=Object.keys(chc().types).map(t=>{const a=r3((C.lots.get(t)||[]).reduce((s,x)=>s+Math.max(0,x.left),0));return a>0.05?tName(t)+' '+fm(a)+' kg':''}).filter(Boolean);
  const td=liveLogs().filter(l=>isCh(l)&&l.date===today());
  v.innerHTML=`${xwSeg()}<h1 class="big" style="margin-bottom:10px">Xưởng chuối · ${dmy(today())}</h1><button class="sxbig" id="kh" style="background:#6b4fa3"><span class="n">0</span><span><b>Kế hoạch</b><small>Số xuất xưởng từng ngày → vào kho ủ, mua chuối xanh</small></span></button>${CORDER.map(btn).join('')}
   ${reqsHTML()}<div class="sec">Kế hoạch hôm nay</div><div class="group">${todayPlanHTML()}</div>
   <div class="sec">Việc hôm nay</div><div class="group">${rem.map(x=>`<div class="row tap" data-bid="${esc(x.b.id)}"><div class="grow"><div class="t">P${x.b.room} · ${esc(x.b.code)} ${x.s.tag}</div><div class="s">${esc(tName(x.b.loai))} · còn ${fm(x.b.left)} kg</div></div><span class="chev">›</span></div>`).join('')||'<div class="empty">Không có mẻ đến ngày lọc.</div>'}
    <div class="row"><div class="grow"><div class="t">Chuối xanh chưa ủ</div><div class="s">${green.join(' · ')||'0 kg'}</div></div></div></div>
   ${roomsHTML(C)}
   <div class="sec">Đã nhập hôm nay (${td.length})</div><div class="group">${td.slice().sort((a,b)=>b.at-a.at).map(logRow).join('')||'<div class="empty">Chưa có phiếu nào hôm nay.</div>'}</div>`;
  bindReqs();$$('.sxbig[data-k]').forEach(b=>b.onclick=()=>openFormCh(b.dataset.k));$('#kh').onclick=openPlan;const k0=$('#kh0');if(k0)k0.onclick=openPlan;bindLogRows();bindBats();bindXw()}
function viewStockCh(v){const C=calcCh();
  const gl=Object.keys(chc().types).map(t=>{const L=(C.lots.get(t)||[]).filter(x=>x.left>0.05);return L.length?`<div class="row"><div class="grow"><div class="t">${esc(tName(t))} · ${fm(L.reduce((s,x)=>s+x.left,0))} kg</div><div class="s">${L.map(x=>esc(x.lot)+' ('+dmy(x.date)+') '+(x.th?fm(x.thLeft)+' thùng · ':'')+fm(x.left)+' kg').join(' · ')}</div></div></div>`:''}).join('');
  const tp=prods().map(p=>{const q=C.tp.get(p.id)||0;return Math.abs(q)>1e-9?`<div class="row"><div class="grow t">${esc(p.name)}</div><div class="num" style="${q<0?'color:var(--bad)':''}">${qU(p,q)}</div></div>`:''}).join('');
  v.innerHTML=`<h1 class="big">Tồn kho xưởng chuối</h1><div class="sec">Kho 1 – chuối xanh nguyên liệu (theo lô)</div><div class="group">${gl||'<div class="empty">Không có.</div>'}</div>
   <div class="sec" style="font-size:14px;color:var(--fg)">Kho ủ rấm</div>${roomsHTML(C,tp)}`;
  bindBats()}

/* ---- Phiếu xưởng chuối ---- */
function openFormCh(kind,pre){const t0=Object.keys(chc().types)[0];S.form={kind,date:today(),loai:t0,room:'1',gio:new Date(Date.now()+7*36e5).toISOString().slice(11,16),people:'',hours:'',pot:'',ot:'',packs:[],tk:{},o:{},q:{},dest:kind==='cloc'?'all':'win',xe:'',xeO:'',ncc:'',nccQ:'',note:'',hong:''};
  if(pre)Object.assign(S.form,pre);if(kind==='cxuat'&&!(pre&&pre.q))S.form.q=xAuto(S.form.date);S.post=null;render();scrollTo(0,0)}
/* v139: phiếu xuất tự điền số lượng = thành phẩm lọc lựa trong ngày − đã xuất trong ngày (không quá tồn kho 3) */
function xAuto(date){const m={},C=calcCh();for(const l of liveLogs())if(l.kind==='cloc')for(const o of l.outs||[]){if(l.date===addDays(date,-lagOf(prodOf(o.p))))m[o.p]=(m[o.p]||0)+num(o.q)}
  for(const l of liveLogs()){if(l.date!==date)continue;if(l.kind==='cxuat')for(const x of l.lines||[])m[x.p]=(m[x.p]||0)-num(x.q)}const q={};for(const [p,v] of Object.entries(m)){const t=Math.min(v,C.tp.get(p)||0);if(t>1e-9)q[p]=String(r3(t)).replace('.',',')}return q}
const optB=(f,k,L)=>`<div class="opt" style="flex-wrap:wrap">${L.map(([v,l])=>`<button data-o="${k}" data-ov="${esc(v)}" class="${String(f[k])===String(v)?'on':''}" style="min-width:64px">${l}</button>`).join('')}</div>`;
function viewFormCh(v){const f=S.form,K=KIND[f.kind],C=calcCh(),T=chc().types;let body='';
  const loaiSel=`<label class="f"><span class="lab">Loại chuối</span>${optB(f,'loai',Object.keys(T).map(t=>[t,esc(T[t].name)]))}</label>`;
  if(f.kind==='cnx'){
    body=`${loaiSel}<label class="f"><span class="lab">Nhà cung cấp – gõ tìm</span><input id="nccQ" value="${esc(f.ncc&&f.ncc!=='__new'?f.ncc:f.nccQ)}" placeholder="Gõ tên nhà cung cấp…" class="sxin" autocomplete="off"></label><div id="nccL" class="nccl" hidden></div>
     ${f.ncc==='__new'?inp(f,'nccNew','Tên nhà cung cấp mới','','text'):''}<div class="auto">Quy cách: <b>${fm(thungOf(f.loai))} kg/thùng</b> – nhập số thùng; ô kg để trống thì app tự tính = thùng × quy cách, có cân thực tế thì gõ số kg.</div>${AB(f.loai)?`<div class="sec">Loại A</div><div class="grid2">${inp(f,'thA','Số thùng A','0','numeric')}${inp(f,'kgAm','Số kg A (cân)','= thùng × '+fm(thungOf(f.loai)))}</div>${inp(f,'priceA','Giá A (đ/kg)','0')}<div class="sec">Loại B</div><div class="grid2">${inp(f,'thB','Số thùng B','0','numeric')}${inp(f,'kgBm','Số kg B (cân)','= thùng × '+fm(thungOf(f.loai)))}</div>${inp(f,'priceB','Giá B (đ/kg)','0')}`:`<div class="grid2">${inp(f,'th','Số thùng','0','numeric')}${inp(f,'kgm','Số kg (cân)','= thùng × '+fm(thungOf(f.loai)))}</div>${inp(f,'price','Giá nhập (đ/kg)','0')}`}${cpBox(f)}<div class="auto" id="calcBox"></div>`}
  else if(f.kind==='cvu'){const L=(C.lots.get(f.loai)||[]).filter(x=>x.left>0.05&&x.date<=f.date),Td=T[f.loai]||{days:4,marks:{}};const sg=sugFor(f.date,f.loai);
    const sgBox=`<div class="card" style="margin-bottom:12px;border:2px solid #6b4fa3"><div style="font-weight:800;color:#6b4fa3">⓪ Đề xuất theo kế hoạch</div>${sg?`<div style="font-size:15px;margin-top:4px">Cần vào phòng: <b style="font-size:18px">${fm(sg.need)} kg</b>${sg.nA!=null?` <span class="muted">(A ${fm(sg.nA)} · B ${fm(sg.nB)})</span>`:''}${sg.room?` · gợi ý <b>Kho ${sg.room}</b>`:''}</div>${(()=>{const av=greenAv(f.date,f.loai);if(av.all+0.05<sg.need)return `<div class="alert r" style="margin-top:6px">⚠️ Thiếu nguyên liệu: cần ${fm(sg.need)} kg, chuối xanh đã về đến ${dmy(f.date)} chỉ còn ${fm(av.all)} kg${sg.nA!=null?' (A '+fm(av.A)+' · B '+fm(av.B)+')':''} – thiếu <b>${fm(sg.need-av.all)} kg</b>.</div>`;if(sg.nA!=null&&(av.A+0.05<sg.nA||av.B+0.05<sg.nB))return `<div class="auto" style="margin-top:6px;color:#9a6b00">Loại ${av.A<sg.nA?'A':'B'} không đủ (còn A ${fm(av.A)} · B ${fm(av.B)}) – app sẽ lấy bù bằng loại ${av.A<sg.nA?'B':'A'}.</div>`;return ''})()}<div class="tiny muted">cho hàng xuất xưởng ${dmy(sg.giao)}: ${fm(sg.kgTP,1)} kg thành phẩm ÷ tỷ lệ thành phẩm ${fm(sg.y*100,1)}%${sg.carry?` · <b style="color:${sg.carry>0?'var(--bad)':'#1f7a45'}">${sg.carry>0?'+':''}${fm(sg.carry)} kg nợ chuyển tiếp (lệnh ${sg.carry>0?'rút':'siết'} đã duyệt)</b>`:''}</div><button class="btn block" id="sgFill" style="margin-top:8px">Điền theo đề xuất (lấy lô cũ trước)</button>`:`<div class="tiny muted" style="margin-top:4px">Chưa có kế hoạch xuất xưởng ngày ${dmy(addDays(f.date,Td.days||4))} – nhập ở ⓪ Kế hoạch để có số đề xuất.</div>`}</div>`;
    const ms=Object.entries(Td.marks||{}).map(([n,m])=>'Ngày '+n+' ('+dmy(addDays(f.date,+n))+'): lọc '+esc(m)).join(' · ')+(Td.lag&&!(Td.marks||{})[Td.days]?' · Ngày '+Td.days+' ('+dmy(addDays(f.date,Td.days))+'): xuất xưởng':'');
    body=`${sgBox}<label class="f"><span class="lab">Kho ủ rấm</span>${(()=>{const RF=roomsFor(f.loai);if(!RF.includes(+f.room))f.room=String((sugFor(f.date,f.loai)||{}).room||RF[0]);return ''})()}${optB(f,'room',roomsFor(f.loai).map(r=>{const bz=inRoom(C,r,f.date).length>0;return [String(r),'Kho '+r+'<br><small style="font-weight:400">'+fm(capOf(r)/1000)+' t'+(bz?' · có mẻ':'')+'</small>']}))}</label>${loaiSel}
     <div class="sec">Lấy từ lô chuối xanh (lô cũ trước)</div><div class="group">${L.map(x=>`<div class="row"><div class="grow"><div class="t">${esc(x.lot)}${x.gr?' <span class="chip '+(x.gr==='A'?'g':'w')+'">Loại '+x.gr+'</span>':''}</div><div class="s">${esc(x.ncc||'')} · ${dmy(x.date)} · còn ${x.th?fm(x.thLeft)+' thùng · ':''}${fm(x.left)} kg</div><button class="lnk" style="color:var(--accent);padding:0" data-all="${esc(x.id)}" data-v="${x.left}" data-vt="${x.th?x.thLeft:''}">Lấy hết</button></div><input class="xq" style="width:68px" data-tth="${esc(x.id)}" value="${esc((f.tt||{})[x.id]??'')}" inputmode="numeric" placeholder="thùng"><input class="xq" style="width:76px;margin-left:4px" data-tk="${esc(x.id)}" value="${esc(f.tk[x.id]??'')}" inputmode="decimal" placeholder="kg"></div>`).join('')||'<div class="empty">Không còn chuối xanh '+esc(tName(f.loai))+' – nhập ở bước ① trước.</div>'}${L.length?'<div class="row" style="background:var(--sunk)"><div class="grow t">Tổng vào phòng</div><div class="num" id="tkSum" style="font-weight:800;font-size:17px">0 kg</div></div>':''}</div>
     <div class="grid2"><label class="f"><span class="lab">Giờ vào</span><input type="time" data-f="gio" value="${esc(f.gio)}" class="sxin"></label><div class="auto" style="margin:22px 0 12px">Ủ ${Td.days} ngày</div></div><div class="auto">${ms}</div><div class="auto" id="calcBox"></div>`}
  else if(f.kind==='cloc'){body=locBody(f,C)}
  else if(f.kind==='cxuat'){f.um=f.um||{};xKhInit(f);const P=prods().filter(p=>Math.abs(C.tp.get(p.id)||0)>1e-9||f.q[p.id]||xKh(f).some(x=>x.p===p.id));if(!f.gs){f.gs={};for(const p of P)if(num(f.q[p.id])||xKh(f).some(x=>x.p===p.id&&num(f.qk[x.i])))f.gs[xgOf(p)]=true}
    const XL=cfg().xe||[],xv=xeVal(f),sent={};for(const l of liveLogs())if(l.kind==='cxuat'&&l.date===f.date)for(const x of l.lines||[]){const g=x.g||xgOf(prodOf(x.p));(sent[g]=sent[g]||new Set()).add(l.gio||'')}
    const KX=xKh(f),inX=(attr,p,v)=>`${uTog(f,p)}<input class="xq" style="width:76px;margin-left:4px" ${attr} value="${esc(uShow(f,p,v??''))}" inputmode="decimal" placeholder="${uMode(f,p)==='u'?esc(p.u):'kg'}">`;
    const row=p=>{const ks=KX.filter(x=>x.p===p.id);return ks.map(x=>`<div class="row"><div class="grow"><div class="t">👤 ${esc(x.n)}</div><div class="s">${esc(p.name)} · ${x.src==='loc'?'lọc '+fm(x.lk,1)+' kg'+(x.pk?' · KH '+fm(x.pk,1):''):'KH '+fm(x.pk,1)+' kg (chưa lọc theo khách)'}</div><div class="s" data-xkh="${x.i}" style="color:#1f7a45;font-weight:700">${num(f.qk[x.i])?fm(r3(num(f.qk[x.i])*(p.kg||1)),1)+' kg':''}</div></div>${(()=>{const u=khUnit(x.n,p.id),du=u==='u'&&p.u!=='kg'?p.u:'kg';return `<input class="xq" style="width:76px;margin-left:4px" data-xk="${x.i}" data-xku="${u}" value="${esc(khV(khP(x.n,p.id),u,num(f.qk[x.i])*(p.kg||1)))}" inputmode="decimal" placeholder="${esc(du)}"><span class="tiny muted" style="width:30px;margin-left:4px">${esc(du)}</span>`})()}</div>`).join('')+`<div class="row"><div class="grow"><div class="t">${esc(p.name)}${ks.length?' <span class="tiny muted">– khách khác</span>':''}</div><div class="s">đang có ${qU(p,C.tp.get(p.id)||0)}</div><div class="s" data-xh="${esc(p.id)}" style="color:#1f7a45;font-weight:700">${uHint(f,p,f.q[p.id])}</div></div><input class="xq" style="width:52px" data-xth="${esc(p.id)}" value="${esc((f.xt2||{})[p.id]??'')}" inputmode="numeric" placeholder="thùng">${inX('data-xq="'+esc(p.id)+'"',p,f.q[p.id])}</div>`};
    const grps=XG.map(([g,lab])=>{const G=P.filter(p=>xgOf(p)===g);if(!G.length)return sent[g]?`<div class="row" style="opacity:.55"><span style="width:22px;height:22px;border:2px solid #9fb3c6;border-radius:6px;display:inline-block;margin-right:8px"></span><div class="grow"><div class="t">${lab}</div><div class="s">đã xuất hôm nay · hết hàng ở kho 3</div></div></div>`:'';const on=!!f.gs[g],kg=r3(G.reduce((s,p)=>s+(num(f.q[p.id])+xKh(f).filter(x=>x.p===p.id).reduce((a,x)=>a+num(f.qk[x.i]),0))*(p.kg||1),0)),left=G.map(p=>qU(p,C.tp.get(p.id)||0)).join(' + ');
      return `<div class="row tap" data-xg="${g}" style="${on?'':'opacity:.85'}"><span style="width:22px;height:22px;border:2px solid ${on?'var(--accent)':'#9fb3c6'};background:${on?'var(--accent)':'transparent'};border-radius:6px;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:800;margin-right:8px">${on?'✓':''}</span><div class="grow"><div class="t">${lab}</div><div class="s">${sent[g]?'đã xuất hôm nay · ':''}${on&&kg?'<b>'+fm(kg,1)+' kg</b>':'còn '+left}</div></div></div>${on?G.map(row).join(''):''}`}).join('');
    body=`${f.saved?`<div class="alert g">✓ Đã lưu phiếu xuất <b>${esc(f.saved)}</b> – tích nhóm khác để xuất tiếp, hoặc bấm ✕ Đóng.</div>`:''}
     ${uCss()}<div class="sec">✅ Tích loại hàng xuất <span class="tiny muted">– nhập kg, bấm gói/quả nếu cần</span></div><div class="group">${grps||'<div class="empty">Chưa có thành phẩm sau lọc – lập phiếu ③ trước.</div>'}${grps?`<div class="row" style="background:var(--sunk)"><div class="grow t">Tổng xuất phiếu này</div><div class="num" id="xSum" style="font-weight:800"></div></div>`:''}</div>${xeDayHTML(f.date)}`}
  v.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><h1 class="big" style="margin:0"><span class="kn" style="background:${K.c}">${kOrd(f.kind)}</span> ${K.n}</h1><button class="btn sm" id="fX">✕ Đóng</button></div>
   <label class="f" style="margin-top:10px"><span class="lab">Ngày · <b style="color:var(--accent)">${dowVN(f.date)}</b></span><input type="date" data-f="date" value="${esc(f.date)}" max="${today()}" class="sxin"></label>
   ${body}${f.kind==='cxuat'?bocBox(f):laborBox(f)}${inp(f,'note','Ghi chú (nếu có)','','text')}<div id="fMsg"></div><button class="btn block pri sxsave" id="fSave">Lưu</button>`;
  bindFormCh()}
function bindFormCh(){const f=S.form;$('#fX').onclick=()=>{S.form=null;render()};
  $$('[data-f]').forEach(el=>{const k=el.dataset.f;const h=()=>{f[k]=el.value;if(k==='date'&&f.kind==='cxuat'){f.q=xAuto(f.date);f.gs=null;f.saved=null;f.qk=null}if(k==='date'||k==='xe'||k==='dest')render();else updCh()};el.oninput=h;el.onchange=h});
  $$('[data-o]').forEach(b=>b.onclick=()=>{const k=b.dataset.o;if(f[k]===b.dataset.ov)return;f[k]=b.dataset.ov;if(k==='loai'){f.tk={};f.o={};f.ncc='';f.nccQ=''}render()});
  $$('[data-tk]').forEach(el=>el.oninput=()=>{f.tk[el.dataset.tk]=el.value;updCh()});
  $$('[data-all]').forEach(b=>b.onclick=()=>{const e=$(`[data-tk="${b.dataset.all}"]`);const v=String(r3(+b.dataset.v)).replace('.',',');f.tk[b.dataset.all]=v;if(e)e.value=v;if(b.dataset.vt){f.tt=f.tt||{};f.tt[b.dataset.all]=b.dataset.vt;const t=$(`[data-tth="${b.dataset.all}"]`);if(t)t.value=b.dataset.vt}updCh()});
  $$('[data-tth]').forEach(el=>el.oninput=()=>{f.tt=f.tt||{};const id=el.dataset.tth;f.tt[id]=el.value;const x=calcCh().lotById.get(id),k=lotKgTh(x)||thungOf(f.loai),kg=r3(num(el.value)*k);f.tk[id]=kg?String(kg).replace('.',','):'';const e=$(`[data-tk="${id}"]`);if(e)e.value=f.tk[id];updCh()});
  $$('[data-oo]').forEach(el=>el.oninput=()=>{f.o[el.dataset.oo]=el.value;updCh()});
  $$('[data-xg]').forEach(r=>r.onclick=()=>{f.gs=f.gs||{};f.gs[r.dataset.xg]=!f.gs[r.dataset.xg];render()});
  $$('[data-xth]').forEach(el=>el.oninput=()=>{f.xt2=f.xt2||{};f.xt2[el.dataset.xth]=el.value;updCh()});
  if(f.kind==='cnx'){f.nvl='__chuoi';bindNcc()}
  const lf=f.kind!=='cloc'&&$('#slFill');if(lf)lf.onclick=()=>{const sl=sugLoc(f.date,f.loai,f.dest),lp=locPlan(f.date,f.loai,f.dest);f.o={};for(const x of sl.rows)f.o[x.p.id]=String(x.q).replace('.',',');f.tk={};let need=sl.need;
    const put=(arr,lim)=>{for(const b of arr){if(need<=0.05||lim<=0.05)break;const t=Math.min(b.left,need,lim);f.tk[b.id]=String(r3(num(f.tk[b.id])+t)).replace('.',',');need=r3(need-t);lim=r3(lim-t)}};
    if(lp.due.length){put(lp.due,Infinity);const rq=reqFor(f.date,f.loai,f.dest,'rut');if(need>0.05&&rq&&rq.status==='ok')put(lp.nxt,num(rq.kg))}else put(openBats(calcCh(),f.loai).filter(b=>b.date<=f.date),Infinity);
    render();if(need>0.05){const rq=reqFor(f.date,f.loai,f.dest,'rut');ask('⚠️ THIẾU CHUỐI Ở MẺ ĐẾN HẠN\nCần lấy ra '+fm(sl.need)+' kg, đã điền '+fm(sl.need-need)+' kg – thiếu '+fm(need)+' kg.\n'+(lp.canRut?(rq&&rq.status==='pending'?'Lệnh rút đang chờ duyệt.':rq&&rq.status==='no'?'Lệnh rút đã bị từ chối.':'Gửi lệnh RÚT hàng mẻ kế để được duyệt.'):'Không có mẻ kế đủ ngày để rút.'))}else toast('Đã điền theo đề xuất – sửa lại theo thực tế lọc được')};
  if(f.kind==='cloc')bindLoc(f);if(f.kind==='cxuat')bindX(f);bindU(f);
  const rs=f.kind!=='cloc'&&($('#rqSend')||$('#rqSend2'));if(rs)rs.onclick=()=>sendReq(f,locPlan(f.date,f.loai,f.dest));
  const sf=$('#sgFill');if(sf)sf.onclick=async()=>{const sg=sugFor(f.date,f.loai);if(!sg)return;const L=greenAv(f.date,f.loai).L.map(x=>Object.assign({},x,{rem:x.left}));f.tk={};f.tt={};
    const fill=(arr,need)=>{for(const x of arr){if(need<=0.05)break;const t=Math.min(x.rem,need);if(t<=0.05)continue;x.rem=r3(x.rem-t);const cur=num(f.tk[x.id])+t;f.tk[x.id]=String(r3(cur)).replace('.',',');const k=lotKgTh(x);if(k)f.tt[x.id]=String(Math.round(cur/k));need=r3(need-t)}return need};
    let miss=0,sub='';if(sg.nA!=null){const LA=L.filter(x=>x.gr!=='B'),LB=L.filter(x=>x.gr==='B');let mA=fill(LA,sg.nA),mB=fill(LB,sg.nB);
      if(mA>0.05){const r=fill(LB,mA);if(mA-r>0.05)sub+='lấy '+fm(mA-r)+' kg loại B bù cho A. ';mA=r}if(mB>0.05){const r=fill(LA,mB);if(mB-r>0.05)sub+='lấy '+fm(mB-r)+' kg loại A bù cho B. ';mB=r}miss=r3(mA+mB)}else miss=fill(L,sg.need);
    if(sg.room)f.room=String(sg.room);render();
    if(miss>0.05)await ask('⚠️ THIẾU NGUYÊN LIỆU\nCần '+fm(sg.need)+' kg nhưng chuối xanh đã về đến '+dmy(f.date)+' chỉ đủ '+fm(sg.need-miss)+' kg – thiếu '+fm(miss)+' kg.\n'+(sub?'Đã '+sub:'')+'Hãy nhập thêm chuối xanh ở bước ① hoặc giảm số vào phòng.');
    else toast(sub?'Đã điền – '+sub:'Đã điền theo đề xuất – sửa lại theo thực tế')};
  $('#fSave').onclick=saveCh;updCh()}
const sumTk=f=>r3(Object.values(f.tk||{}).reduce((s,v)=>s+num(v),0));
const sumOk=f=>r3(Object.entries(f.o||{}).reduce((s,[id,q])=>s+num(q)*(prodOf(id).kg||1),0));
function updCh(){const f=S.form;if(!f)return;const lt=$('#lbTot');if(lt){const t=num(f.hours),o=num(f.ot),gc=cfg().gioCong||8;lt.innerHTML=t||o?'Chính thức: <b>'+fm(num(f.people))+' người · '+fm(t)+' giờ</b> ('+fm(t/gc,2)+' công)'+(o||num(f.pot)?'<br>Tăng ca: <b>'+fm(num(f.pot))+' người · '+fm(o)+' giờ</b>':''):'Tổng số giờ = cộng giờ của cả nhóm (VD 5 người × 8 giờ = 40).'}
  const ts=$('#tkSum');if(ts){const th=r3(Object.values(f.tt||{}).reduce((s,v)=>s+num(v),0));ts.textContent=(f.kind==='cvu'&&th?fm(th)+' thùng · ':'')+fm(sumTk(f),1)+' kg'}
  $$('[data-kgo]').forEach(e=>{const p=prodOf(e.dataset.kgo);e.textContent=uHint(f,p,f.o[p.id])});
  if(f.kind!=='cloc')$$('[data-grs]').forEach(e=>{const g=e.dataset.grs;const k=r3(Object.entries(f.o||{}).reduce((s,[id,q])=>{const p=prodOf(id);return s+(grOf(p)===g?num(q)*(p.kg||1):0)},0));e.textContent=k?fm(k,1)+' kg':''});
  const os=f.kind!=='cloc'&&$('#okSum');if(os){os.textContent=fm(sumOk(f),1)+' kg';$('#allSum').textContent=fm(r3(sumOk(f)+num(f.hong)),1)+' kg'}
  const xs=$('#xSum');if(xs){const th=Object.entries(f.xt2||{}).reduce((s,[id,v])=>s+(xqOn(f,id)?num(v):0),0),kg=xKg(f);xs.textContent=(th?fm(th)+' thùng · ':'')+fm(r3(kg),1)+' kg'}
  const bs=$('#bocSum');if(bs){const kg=xKg(f);bs.textContent=fm(Math.round(kg/1000*num(f.bocR)))+' đ ('+fm(kg/1000,3)+' tấn)'}
  const cb=$('#calcBox');if(!cb)return;
  if(f.kind==='cnx')thKg(f);
  if(f.kind==='cnx'&&AB(f.loai)){const n=nccPick(f),a=num(f.kgA),b=num(f.kgB),pa=num(f.priceA),pb=num(f.priceB),T=a+b,sh=cpUpd(f,T).tot,base=lotCode('CX'+(n.lot||'NCC'),f.date);cb.innerHTML=T?`Tổng <b>${fm(num(f.thA)+num(f.thB))} thùng · ${fm(T)} kg</b> (A ${fm(num(f.thA))} thùng = ${fm(a)} kg · B ${fm(num(f.thB))} thùng = ${fm(b)} kg)${sh?' · chi phí nhập chia theo kg '+fm(sh/T,1)+' đ/kg (A '+fm(Math.round(sh*a/T))+' đ · B '+fm(Math.round(sh*b/T))+' đ)':''}<br>${a&&pa?'Giá lô A <b>'+fm(pa+(sh/T))+' đ/kg</b> · ':''}${b&&pb?'Giá lô B <b>'+fm(pb+(sh/T))+' đ/kg</b>':''}<br>Số lô <b>${esc(base)}-A</b>, <b>${esc(base)}-B</b>`:'Gõ số thùng và giá loại A, loại B.'}
  else if(f.kind==='cnx'){const n=nccPick(f),kg=num(f.kg),p=num(f.price),sh=cpUpd(f,kg).tot;cb.innerHTML=(kg?`<b>${fm(num(f.th))} thùng · ${fm(kg)} kg</b><br>`:'')+(kg&&p?`Tiền hàng ${fm(kg)} × ${fm(p)} = ${fm(kg*p)}${sh?' + chi phí nhập '+fm(sh):''} · Giá lô <b>${fm((kg*p+sh)/kg)} đ/kg</b><br>`:'')+`Số lô <b>${esc(lotCode('CX'+(n.lot||'NCC'),f.date))}</b>`}
  else if(f.kind==='cvu'){const sg=sugFor(f.date,f.loai),a=sumTk(f);let cmp='';if(sg){const d=a-sg.need;{const av=greenAv(f.date,f.loai);if(av.all+0.05<sg.need)cmp+=`<br><b style="color:var(--bad)">⚠️ Thiếu nguyên liệu ${fm(sg.need-av.all)} kg so với đề xuất (chuối xanh đã về chỉ còn ${fm(av.all)} kg)</b>`}cmp+=`<br>Thực tế ${fm(a)} kg so với đề xuất ${fm(sg.need)} kg: <b style="color:${Math.abs(d)<=sg.need*0.03?'#1f7a45':'var(--bad)'}">${d>0?'+':''}${fm(d)} kg</b>`;if(sg.nA!=null){const C2=calcCh();let ta=0,tb=0;for(const [id,v] of Object.entries(f.tk||{})){const x=C2.lotById.get(id);if(x&&x.gr==='B')tb+=num(v);else ta+=num(v)}cmp+=` <span class="muted">(A ${fm(ta)}/${fm(sg.nA)} · B ${fm(tb)}/${fm(sg.nB)})</span>`}}cb.innerHTML=`Tổng vào kho ${esc(f.room)}: <b>${fm(a)} kg</b> · Số mẻ <b>${esc(batCode(f.date))}</b>${cmp}`}
  else if(f.kind==='cloc')locCalc(f)}
function batCode(date){const ym=date.slice(2,4)+date.slice(5,7);const used=new Set(liveLogs().filter(l=>l.kind==='cvu').map(l=>l.code));let i=1;while(used.has('M'+ym+'-'+String(i).padStart(2,'0')))i++;return 'M'+ym+'-'+String(i).padStart(2,'0')}
async function saveCh(){const f=S.form,C=calcCh(),msg=t=>$('#fMsg').innerHTML='<div class="alert r">'+esc(t)+'</div>';
  const people=num(f.people),hours=num(f.hours),ot=num(f.ot),pot=num(f.pot);
  if(!f.date)return msg('Chọn ngày.');if(f.date>today())return msg('Ngày không được sau hôm nay.');
  const d={kind:f.kind,date:f.date,people,hours,pot,ot,hv:2,note:String(f.note||'').trim(),by:S.uid,at:Date.now()};
  if(f.kind==='cloc')return saveLoc(f,d);
  if(f.kind!=='cxuat')d.loai=f.loai;
  if(f.kind==='cnx')thKg(f);
  if(f.kind==='cnx'&&AB(f.loai)){const n=nccPick(f);if(!n.name)return msg('Chọn nhà cung cấp.');const a=num(f.kgA),b=num(f.kgB),T=a+b;if(T<=0)return msg('Gõ số thùng loại A hoặc loại B.');if(((a&&!num(f.priceA))||(b&&!num(f.priceB)))&&!await ask('Chưa gõ đủ giá A/B. Vẫn lưu (kế toán điền sau)?'))return;
    if(ot&&!pot)return msg('Gõ số người tăng ca.');if(!people||!(hours||ot)){if(!await ask('Chưa ghi số người / tổng số giờ làm. Vẫn lưu?'))return}
    const base=lotCode('CX'+(n.lot||'NCC'),f.date),cpc=cpCalc(f,T),sh=cpc.tot,btn=$('#fSave');btn.disabled=true;btn.textContent='Đang lưu…';let first=true;
    try{for(const [g,kg,pr] of [['A',a,num(f.priceA)],['B',b,num(f.priceB)]]){if(!kg)continue;const d2=Object.assign({},d,{grade:g,thung:num(g==='A'?f.thA:f.thB),kgThung:thungOf(f.loai),ncc:n.name,nccCode:n.code,kg,price:pr,ship:0,cpTien:Math.round(sh*kg/T),cp:cpc.det,lot:base+'-'+g,xe:cpXe(f),at:Date.now()+(g==='B'?1:0)});if(!first){d2.people=0;d2.hours=0;d2.pot=0;d2.ot=0}first=false;await S.db.doc('mlog/'+newId(f.date)).set(d2)}
      if(n.fresh){const c=JSON.parse(JSON.stringify(cfg()));c.ncc.push({name:n.name,code:'',lot:n.lot,fresh:true,by:S.uid});try{await cfgPut(c)}catch(e){}}
      toast('✓ Đã lưu nhập chuối xanh A/B');S.form=null;S.tab='home';render();scrollTo(0,0)}
    catch(e){if(e&&e.code==='queued'){toast('⏳ Mạng yếu: đã giữ phiếu trên máy, app tự gửi lại');S.form=null;S.tab='home';render();return}btn.disabled=false;btn.textContent='Lưu';msg('Chưa lưu được: '+(e.message||'lỗi mạng')+'. Thử lại.')}return}
  if(f.kind==='cnx'){const n=nccPick(f);if(!n.name)return msg('Chọn nhà cung cấp.');const kg=num(f.kg);if(kg<=0)return msg('Gõ số thùng chuối xanh.');d.thung=num(f.th);d.kgThung=thungOf(f.loai);const price=num(f.price);if(price<=0&&!await ask('Chưa gõ giá nhập. Vẫn lưu (kế toán điền sau)?'))return;
    {const cpc=cpCalc(f,kg);d.cp=cpc.det;d.cpTien=cpc.tot}Object.assign(d,{ncc:n.name,nccCode:n.code,kg,price,ship:0,lot:lotCode('CX'+(n.lot||'NCC'),f.date),xe:cpXe(f)});
    if(n.fresh){const c=JSON.parse(JSON.stringify(cfg()));c.ncc.push({name:n.name,code:'',lot:n.lot,fresh:true,by:S.uid});try{await cfgPut(c)}catch(e){}}}
  else if(f.kind==='cvu'){const takes=[];for(const [id,v] of Object.entries(f.tk)){const kg=num(v);if(!kg)continue;const x=C.lotById.get(id);if(x&&x.date>f.date)return msg('Lô '+x.lot+' về ngày '+dmy(x.date)+' – sau ngày vào phòng '+dmy(f.date)+', không lấy được.');if(x&&kg>x.left+0.5&&!await ask(`Lô ${x.lot}: lấy ${fm(kg)} kg nhưng chỉ còn ${fm(x.left)} kg. Vẫn lưu?`))return;takes.push({id,lot:x?x.lot:'',kg,th:num((f.tt||{})[id])})}
    if(!takes.length)return msg('Gõ số kg lấy từ lô chuối xanh.');{const r=+f.room,bz=inRoom(C,r,f.date),tk=takes.reduce((s,t)=>s+t.kg,0);if(bz.length&&!khoFix(f.loai)&&!await ask(`Kho ${r} đang có mẻ ${bz.map(b=>b.code).join(', ')} (còn ${fm(bz.reduce((s,b)=>s+b.left,0))} kg). Vẫn cho vào?`))return;if(tk+(khoFix(f.loai)?bz.reduce((s,b)=>s+b.left,0):0)>capOf(r)&&!await ask(`${fm(tk)} kg vượt sức chứa kho ${r} (${fm(capOf(r))} kg). Vẫn lưu?`))return}{const sg=sugFor(f.date,f.loai);if(sg){d.sug=sg.need;if(sg.carry)d.carry=sg.carry;if(sg.nA!=null){d.sugA=sg.nA;d.sugB=sg.nB}}}Object.assign(d,{room:+f.room,gio:f.gio||'',code:batCode(f.date),takes,kg:r3(takes.reduce((s,t)=>s+t.kg,0)),th:r3(takes.reduce((s,t)=>s+t.th,0))})}
  else if(f.kind==='cloc'){const takes=[];for(const [b,v] of Object.entries(f.tk)){const kg=num(v);if(!kg)continue;const x=C.bat.get(b);if(x&&kg>x.left+0.5&&!await ask(`Mẻ ${x.code}: lấy ${fm(kg)} kg nhưng chỉ còn ${fm(x.left)} kg. Vẫn lưu?`))return;takes.push({b,kg})}
    if(!takes.length)return msg('Gõ số kg lấy từ ít nhất 1 mẻ.');const outs=[];for(const [p,v] of Object.entries(f.o)){const q=num(v);if(!q)continue;outs.push({p,q,kg:r3(q*(prodOf(p).kg||1))})}
    const kgIn=r3(takes.reduce((s,t)=>s+t.kg,0)),kgOk=r3(outs.reduce((s,o)=>s+o.kg,0)),hong=num(f.hong);
    if(!outs.length&&!hong)return msg('Gõ kết quả lọc (số lượng từng sản phẩm, hỏng).');
    if(kgOk+hong>kgIn*1.05&&!await ask(`Đạt + hỏng = ${fm(kgOk+hong)} kg lớn hơn số lấy ra ${fm(kgIn)} kg. Vẫn lưu?`))return;
    {const sl=sugLoc(f.date,f.loai,f.dest);if(sl.rows.length){d.sugKg=sl.kg;d.sugIn=sl.need}}Object.assign(d,{dest:f.dest,takes,kgIn,outs,kgOk,hong})}
  else if(f.kind==='cxuat'){const lines=[];for(const [p,v] of Object.entries(f.q)){const q=num(v);if(!q||!xqOn(f,p))continue;const have=C.tp.get(p)||0;if(q>have+1e-9&&!await ask(`${prodOf(p).name}: xuất ${fm(q)} nhưng chỉ có ${fm(have)}. Vẫn lưu?`))return;lines.push({p,q,th:num((f.xt2||{})[p]),g:xgOf(prodOf(p))})}
    for(const x of xKh(f)){const q=num((f.qk||{})[x.i]);if(!q||!xqOn(f,x.p))continue;lines.push({p:x.p,q,th:0,g:xgOf(prodOf(x.p)),k:x.n})}
    {const by={};for(const x of lines)by[x.p]=(by[x.p]||0)+x.q;for(const [p,q] of Object.entries(by)){const have=C.tp.get(p)||0;if(q>have+1e-6&&lines.filter(x=>x.p===p).length>1&&!await ask(`${prodOf(p).name}: tổng xuất ${qU(prodOf(p),q)} nhưng chỉ có ${qU(prodOf(p),have)}. Vẫn lưu?`))return}}
    if(!lines.length)return msg('Tích loại hàng và gõ số lượng xuất.');const gs=[...new Set(lines.map(x=>x.g))],kgX=r3(lines.reduce((s,x)=>s+x.q*(prodOf(x.p).kg||1),0)),br=num(f.bocR);Object.assign(d,{dest:gs.length===1?gs[0]:'multi',lines,kgX,boc:br,bocTien:Math.round(kgX/1000*br),people:0,hours:0,pot:0,ot:0})}
  if(f.kind!=='cxuat'){if(ot&&!pot)return msg('Gõ số người tăng ca.');if(!people||!(hours||ot)){if(!await ask('Chưa ghi số người / tổng số giờ làm. Vẫn lưu?'))return}}
  const btn=$('#fSave');btn.disabled=true;btn.textContent='Đang lưu…';
  try{await S.db.doc('mlog/'+newId(f.date)).set(d);toast('✓ Đã lưu '+KIND[f.kind].n.toLowerCase());const nx=f.kind==='cloc'&&d.outs.length?{lines:d.outs}:null;S.form=null;S.tab='home';if(f.kind==='cxuat')return openFormCh('cxuat',{date:f.date,saved:gs0(d)});
    if(nx){const q={};for(const o of nx.lines)q[o.p]=String(o.q).replace('.',',');const dest=f.dest==='win'?'win':'hn';if(await ask('Đã lưu lọc lựa. Mở luôn phiếu ④ Xuất hàng với số vừa lọc?'))return openFormCh('cxuat',{q,dest})}
    render();scrollTo(0,0)}
  catch(e){if(e&&e.code==='queued'){toast('⏳ Mạng yếu: đã giữ phiếu trên máy, app tự gửi lại');S.form=null;S.tab='home';render();return}btn.disabled=false;btn.textContent='Lưu';msg('Chưa lưu được: '+(e.message||'lỗi mạng')+'. Thử lại.')}}

/* ---- v122: ⓪ Kế hoạch theo ngày xuất xưởng (tổ trưởng nhập) ----
   mlog/KH<yyyy-mm-dd> {kind:'cplan',date:<ngày giao>,q:{pid:sl}}. Thực tế = phiếu ③ lọc ngày giao−1.
   Vào phòng ngày D phục vụ: mỗi mốc n trong marks → lọc D+n−1, giao D+n. */
/* v141: Winmart lọc N2, xuất N3; khách khác lọc + xuất N3 (ngày thứ 4). Kế hoạch theo ngày giao = ngày cuối của mẻ */
const grpOf=p=>(p.g==='win'||p.id==='twin')?'win':'khac';
const xgOf=p=>p.xg||(grpOf(p)==='win'?'win':['tgop','tgom'].includes(p.id)?'go':p.id==='tck'?'ck':['tbep','tbepq'].includes(p.id)?'bep':'hn');
const gs0=d=>[...new Set((d.lines||[]).map(x=>XGN[x.g]||''))].join(', ')+' · '+fm(d.kgX||0,1)+' kg';
const xqOn=(f,id)=>!!(f.gs||{})[xgOf(prodOf(id))];
/* v138: công bốc hàng khi xuất – mặc định 80.000 đ/tấn (Định mức) */
const bocRate=()=>{const v=num((chc().dm||{}).boc);return v>0?v:80000};
const xKg=f=>r3(Object.entries(f.q||{}).reduce((s,[id,q])=>s+(xqOn(f,id)?num(q)*(prodOf(id).kg||1):0),0)+xKh(f).reduce((s,x)=>s+(xqOn(f,x.p)?num((f.qk||{})[x.i])*(prodOf(x.p).kg||1):0),0));
/* v162: xuất theo khách (bếp trường…) từ kế hoạch ngày xuất xưởng */
/* v163: dòng xuất theo khách lấy từ kết quả lọc theo khách (đúng ngày lọc = ngày xuất − lag); chưa lọc theo khách thì lấy kế hoạch */
const xKh=f=>{const m=new Map(),done=new Map();for(const l of liveLogs()){if(l.kind==='cloc')for(const x of l.ok||[]){if(l.date!==addDays(f.date,-lagOf(prodOf(x.p))))continue;const k=x.n+'|'+x.p;m.set(k,(m.get(k)||0)+num(x.kg))}else if(l.kind==='cxuat'&&l.date===f.date)for(const x of l.lines||[])if(x.k){const k=x.k+'|'+x.p;done.set(k,(done.get(k)||0)+num(x.q)*(prodOf(x.p).kg||1))}}
  const plan=((S.plans[f.date]||{}).kh||[]);let L;if(m.size)L=[...m.entries()].map(([k,kg])=>{const [n,p]=k.split('|');const pk=plan.filter(x=>x.n===n&&x.p===p).reduce((s,x)=>s+num(x.kg),0);return {n,p,kg:Math.max(0,r3(kg-(done.get(k)||0))),lk:kg,pk,src:'loc'}});else L=plan.map(x=>({n:x.n,p:x.p,kg:Math.max(0,r3(num(x.kg)-(done.get(x.n+'|'+x.p)||0))),pk:num(x.kg),src:'kh'}));
  return L.sort((a,b)=>a.n.localeCompare(b.n,'vi')||a.p.localeCompare(b.p)).map((x,i)=>Object.assign({i},x))};
function xKhInit(f){if(f.qk&&f.qkD===f.date)return;f.qk={};f.qkD=f.date;for(const x of xKh(f)){const p=prodOf(x.p),q=q4(num(x.kg)/(p.kg||1));f.qk[x.i]=String(q).replace('.',',');if(f.q[x.p]!=null){const r=Math.max(0,q4(num(f.q[x.p])-q));f.q[x.p]=r?String(r).replace('.',','):''}}}
function bindX(f){$$('[data-xq]').forEach(el=>el.oninput=()=>{const p=prodOf(el.dataset.xq);f.q[p.id]=uToQ(f,p,el.value);const h=$(`[data-xh="${p.id}"]`);if(h)h.textContent=uHint(f,p,f.q[p.id]);updCh()});
  $$('[data-xk]').forEach(el=>el.oninput=()=>{const x=xKh(f)[+el.dataset.xk],p=prodOf(x.p),kg=khKg(khP(x.n,x.p),el.dataset.xku,el.value);f.qk[x.i]=kg?String(q4(kg/(p.kg||1))).replace('.',','):'';const h=$(`[data-xkh="${x.i}"]`);if(h)h.textContent=kg?fm(kg,1)+' kg':'';updCh()})}
/* v164: cỡ quả riêng theo khách – ps[].g (gam/ĐVT). khP trả mã với kg/ĐVT theo khách (chỉ dùng để đổi số khách nhập ↔ kg) */
const khPs=(n,pid)=>((khList().find(k=>k.name===n)||{ps:[]}).ps.find(x=>x.p===pid)||{});
const khP=(n,pid)=>{const p=prodOf(pid),g=num(khPs(n,pid).g);return g>0&&p.u&&p.u!=='kg'?Object.assign({},p,{kg:g/1000}):p};
const khUnit=(n,pid)=>((khList().find(k=>k.name===n)||{ps:[]}).ps.find(x=>x.p===pid)||{}).u||'kg';
function bocBox(f){if(f.bocR==null)f.bocR=String(bocRate());return `<div class="sec">Công bốc hàng khi xuất</div><div class="grid2">${inp(f,'bocR','Đơn giá (đ/tấn)','80000')}<div><span class="lab" style="font-size:13px;color:var(--muted)">Thành tiền</span><div class="num" id="bocSum" style="font-weight:800;font-size:17px;padding:10px 0"></div></div></div>`}
function xeDayHTML(date){const L=liveLogs().filter(l=>l.kind==='cxuat'&&l.date===date);if(!L.length)return '';const M=new Map();let boc=0;for(const l of L){boc+=num(l.bocTien);for(const x of l.lines||[]){const p=prodOf(x.p),g=x.g||xgOf(p);if(!M.has(g))M.set(g,[]);M.get(g).push({p,q:num(x.q),th:num(x.th),kg:r3(num(x.q)*(p.kg||1))})}}
  let tot=0;const h=XG.filter(([g])=>M.has(g)).map(([g,lab])=>{const R2=M.get(g),s2=r3(R2.reduce((s,r)=>s+r.kg,0));tot+=s2;return `<tr><td colspan="3" style="background:var(--sunk);font-weight:800">${lab}</td><td style="background:var(--sunk);font-weight:800">${fm(s2,1)}</td></tr>`+R2.map(r=>`<tr><td></td><td>${esc(r.p.name)}</td><td>${r.th?fm(r.th)+' thùng · ':''}${qU(r.p,r.q)}</td><td>${fm(r.kg,1)}</td></tr>`).join('')}).join('');
  return `<div class="sec">Bảng kê xuất hàng ${dmy(date)}</div><div class="card"><table class="gt"><tr><th>Nhóm</th><th>Sản phẩm</th><th>SL</th><th>Kg</th></tr>${h}<tr><td colspan="3"><b>Tổng xuất</b></td><td><b>${fm(r3(tot),1)}</b></td></tr>${boc?`<tr><td colspan="3">Công bốc hàng</td><td><b>${fm(Math.round(boc))} đ</b></td></tr>`:''}</table></div>`}
const lagT=(t,g)=>g==='win'?1:Math.round(num((chc().types[t]||{}).lag))||0; /* v152: số ngày lọc trước ngày giao (Win 1; chuối tây 1) */
const lagOf=p=>lagT(p.t,grpOf(p));
const capOf=r=>{const c=chc().caps||{};return num(c[r])||5000};
/* v133: kho 1 = nguyên liệu chuối xanh, kho 3 = thành phẩm, kho ủ rấm = 2,4,5,6 (cấu hình rl) */
const roomList=()=>{const l=(chc().rl||[]).map(Number).filter(x=>x>0);return l.length?l:[2,4,5,6]};
/* v134: rấm 3 ngày trong kho ủ (ngày vào = ngày 0 → ngày 0,1,2); ngày thứ 4 (ngày vào + 3) toàn bộ mẻ chuyển về kho 3 – kho lọc lựa, thành phẩm tồn */
const KHO_TP=3;
/* v144: chi phí nhập chuối xanh – bốc 1.020.000 đ/tấn, lái xe 300.000 đ/xe, tiền ăn, dầu xe (km × đ/km theo xe), vật tư đóng gói (giá BQ file NXT vật tư) → cộng vào giá lô (cpTien) */
const CPX=[['hd','Hyundai','28A-30735'],['is','Isuzu','28H-00259'],['in','Innova','30B-80630']],CPV=[['phen','Phèn kép','kg'],['xv','Xốp vuông 330×470','cái'],['xd','Xốp dài 350×900','cái'],['tui','Túi HCK 90×90','cái'],['clo','Clorin','kg']];
const cpD=()=>{const d=chc().dm||{};return {bocNX:num(d.bocNX)||1020000,lai:d.lai==null?300000:num(d.lai),dau:Object.assign({hd:3800,in:2600,is:3600},d.dau||{}),vt:Object.assign({phen:34260,xv:564.6,xd:1196.2,tui:1714.7,clo:0},d.vt||{})}};
function cpInit(f){if(f.cBoc!=null)return;const D=cpD();f.cBoc=String(D.bocNX);f.cLai=String(D.lai)}
/* v147: nhập chuối xanh chọn nhiều xe (gõ km từng xe); lái xe = số lái xe × đơn giá (mặc định = số xe đã chọn) */
const cpXeUsed=f=>CPX.filter(([k])=>num(f['km_'+k])>0);
const cpSoLai=f=>String(f.cSoLai??'').trim()!==''?num(f.cSoLai):Math.max(1,cpXeUsed(f).length);
const cpXe=f=>cpXeUsed(f).map(([,n,p])=>p+' ('+n+')').join(', ');
function cpCalc(f,kg){const D=cpD(),boc=Math.round(kg/1000*num(f.cBoc)),soLai=cpSoLai(f),lai=Math.round(soLai*num(f.cLai)),an=Math.round(num(f.cAn)),xes=CPX.map(([k,n,p])=>({k,n,p,km:num(f['km_'+k]),r:num(D.dau[k])})).filter(x=>x.km>0);xes.forEach(x=>x.t=Math.round(x.km*x.r));const dau=xes.reduce((s,x)=>s+x.t,0);const vt={};let vtT=0;for(const [k] of CPV){const q=num(f['v_'+k]),pr=num(D.vt[k]),t=Math.round(q*pr);vt[k]={q,pr,t};vtT+=t}
  const tot=boc+lai+an+dau+vtT;return {tot,boc,lai,an,dau,vtT,vt,det:{kg,bocR:num(f.cBoc),boc,soLai,laiR:num(f.cLai),lai,an,xes,dau,vt,tot}}}
function cpBox(f){cpInit(f);const D=cpD(),row=(lab,sub,inpH,id)=>`<div class="row"><div class="grow"><div class="t" style="font-size:14px">${lab}</div><div class="s">${sub}</div></div>${inpH}<div class="num" data-cpt="${id}" style="width:92px;text-align:right;font-weight:700;color:var(--accent)"></div></div>`,ip=(k,ph)=>`<input class="xq" data-f="${k}" value="${esc(f[k]??'')}" inputmode="decimal" placeholder="${ph||''}" style="width:104px;font-size:15px">`;
  return `<div class="sec">💰 Chi phí nhập (cộng vào giá lô)</div><div class="group">${row('Bốc chuối','đ/tấn × số tấn (tự tính)',ip('cBoc'),'boc')}<div class="row"><div class="grow"><div class="t" style="font-size:14px">Lái xe</div><div class="s">số lái xe × đơn giá (mặc định ${fm(D.lai)} đ/xe)</div><div style="display:flex;gap:6px;margin-top:4px;align-items:center"><span class="tiny" style="white-space:nowrap">Số lái xe</span><input class="xq" data-f="cSoLai" value="${esc(f.cSoLai??'')}" placeholder="${cpSoLai(f)}" inputmode="numeric" style="width:56px;font-size:15px"><span class="tiny" style="white-space:nowrap">× đơn giá</span></div></div>${ip('cLai')}<div class="num" data-cpt="lai" style="width:92px;text-align:right;font-weight:700;color:var(--accent)"></div></div>${row('Tiền ăn','nhập tay',ip('cAn','0'),'an')}
   <div class="row" style="background:var(--sunk)"><div class="grow t" style="font-size:13.5px">Xe & dầu xe <span class="tiny muted">(gõ số km cho từng xe đi – chọn được nhiều xe)</span></div><div class="num" data-cpt="dau" style="width:92px;text-align:right;font-weight:800;color:var(--accent)"></div></div>${CPX.map(([k,n,p])=>row(n+' · '+p,fm(D.dau[k])+' đ/km',ip('km_'+k,'km'),'km_'+k)).join('')}
   <div class="row" style="background:var(--sunk)"><div class="grow t" style="font-size:13.5px">Vật tư đóng gói <span class="tiny muted">(giá BQ file NXT vật tư)</span></div></div>${CPV.map(([k,n,u])=>row(n+' ('+u+')',num(D.vt[k])?fm(D.vt[k],1)+' đ/'+u:'<span style="color:var(--bad)">chưa có giá – cập nhật ở Định mức</span>',ip('v_'+k,u),'v_'+k)).join('')}
   <div class="row" style="background:var(--sunk)"><div class="grow t">Tổng chi phí nhập</div><div class="num" id="cpTot" style="font-weight:800;font-size:16px"></div></div></div>`}
function cpUpd(f,kg){const c=cpCalc(f,kg),set=(id,v)=>{const e=$(`[data-cpt="${id}"]`);if(e)e.textContent=v?fm(v):'0'};set('boc',c.boc);set('lai',c.lai);set('an',c.an);set('dau',c.dau);for(const [k] of CPX){const x=c.det.xes.find(z=>z.k===k);set('km_'+k,x?x.t:0)}const sl=$('[data-f="cSoLai"]');if(sl)sl.placeholder=String(cpSoLai(f));for(const [k] of CPV)set('v_'+k,c.vt[k].t);const t=$('#cpTot');if(t)t.textContent=fm(c.tot)+' đ'+(kg?' · '+fm(c.tot/kg,1)+' đ/kg':'');return c}
/* v142: chuối tây rấm 1 ngày, nhiều mẻ chung kho cố định (kho 6); chuối tiêu dùng các kho ủ còn lại */
const khoFix=t=>{const k=Math.round(num((chc().types[t]||{}).kho));return k>0?k:0};
const roomsFor=t=>{const k=khoFix(t);if(k)return [k];const fx=Object.keys(chc().types).map(khoFix).filter(Boolean);const l=roomList().filter(r=>!fx.includes(r));return l.length?l:roomList()};
const ramOf=t=>{const n=Math.round(num((chc().types[t]||{}).ram));return n>0?n:3};
const atTP=(b,ref)=>dayN(b.date,ref)>=ramOf(b.loai);
const khoOf=(b,ref)=>atTP(b,ref)?KHO_TP:b.room;
const inRoom=(C,r,ref)=>openBats(C).filter(b=>b.room===r&&b.date<=(ref||today())&&!atTP(b,ref));
function planKg(date,t,g,gr){const P=S.plans[date];if(!P)return 0;let s=0;for(const p of (chc().prods||[]).filter(p=>p.t===t))if((g==='nai'?p.nai:!p.nai&&(!g||grpOf(p)===g))&&(!gr||grOf(p)===gr))s+=num((P.q||{})[p.id])*(p.kg||1);return r3(s)}
function actualOuts(giao){const m={};for(const l of liveLogs())if(l.kind==='cloc')for(const o of l.outs||[]){const p=prodOf(o.p);if(l.date===addDays(giao,-lagOf(p)))m[o.p]=(m[o.p]||0)+num(o.q)}return m}
/* v128: tỷ lệ thành phẩm (chuối xanh → thành phẩm) cố định theo Cài đặt, mặc định 88% */
function yieldOf(t){const T=chc().types[t]||{};const y=num(T.yield);return y>0?y/100:0.88}
function yieldAct(t){let a=0,b=0;const from=addDays(today(),-14);for(const l of liveLogs())if(l.kind==='cloc'&&l.src!=='kho1'&&l.loai===t&&l.date>=from&&num(l.kgOk)>0){a+=num(l.kgIn);b+=num(l.kgOk)}return a>50?b/a:null}
/* v126: đề xuất vào phòng ngày D theo kế hoạch (kg kế hoạch ngày giao D+days−1 ÷ tỷ lệ đạt) */
function greenAv(d,t){const L=(calcCh().lots.get(t)||[]).filter(x=>x.left>0.05&&x.date<=d);const A=r3(L.filter(x=>x.gr!=='B').reduce((s,x)=>s+x.left,0)),B=r3(L.filter(x=>x.gr==='B').reduce((s,x)=>s+x.left,0));return {A,B,all:r3(A+B),L}}
/* v130: lệnh RÚT (tăng đơn, lấy từ mẻ kế) / SIẾT (giảm đơn, giữ lại trong phòng) – tổ trưởng đề xuất, quản lý xưởng duyệt.
   Nợ chuyển tiếp = Σ rút đã duyệt − Σ siết đã duyệt − phần đã cộng vào các phiếu vào phòng (cvu.carry) → cộng vào đề xuất ủ đến khi khớp */
const meName=()=>noAcc(S.names[S.uid]||'').trim();
const isApprover=()=>isAdmin()||(chc().approvers||[]).some(u=>noAcc(u).trim()===meName());
const liveReqs=()=>(S.reqs||[]).filter(r=>!r.deleted);
function carryOf(t,D){let c=0;for(const r of liveReqs())if(r.status==='ok'&&!EDT(r)&&r.loai===t&&r.date<=D)c+=r.type==='rut'?num(r.kg):-num(r.kg);for(const l of liveLogs())if(l.kind==='cvu'&&l.loai===t&&l.date<=D)c-=num(l.carry);return Math.round(c)}
function locPlan(d,t,dest){const T=chc().types[t]||{days:4},sl=sugLoc(d,t,dest),C=calcCh(),dueDay=dest==='win'||(dest==='all'&&sl.w.rows.length)?T.days-1:T.days-lagT(t,'khac');
  const B=openBats(C,t).filter(b=>b.date<=d),due=B.filter(b=>dayN(b.date,d)>=dueDay),nxt=B.filter(b=>{const n=dayN(b.date,d);return n<dueDay&&n>=Math.max(1,T.days-1)});
  const avDue=r3(due.reduce((s,b)=>s+b.left,0)),orig=r3(due.reduce((s,b)=>s+num(b.sug||0),0));
  const r={sl,due,nxt,avDue,orig,short:0,sur:0};if(!sl.rows.length||!due.length)return r;
  if(sl.need>avDue+0.5)r.short=Math.round(sl.need-avDue);else if(avDue>sl.need+0.5)r.sur=Math.round(avDue-sl.need);
  r.canRut=r.short?Math.round(Math.min(r.short,nxt.reduce((s,b)=>s+b.left,0))):0;return r}
const reqFor=(d,t,dest,type)=>liveReqs().filter(r=>r.date===d&&r.loai===t&&r.dest===dest&&r.type===type).sort((a,b)=>b.at-a.at)[0];
const ST={pending:['w','⏳ Chờ duyệt'],ok:['g','✓ Đã duyệt'],no:['r','✕ Từ chối']};
function reqBox(f,lp){const t=f.loai;if(!lp.short&&!lp.sur)return '';const type=lp.short?'rut':'siet',rq=reqFor(f.date,t,f.dest,type);
  const what=type==='rut'?(lp.canRut?`Rút <b>${fm(lp.canRut)} kg</b> từ mẻ kế ${lp.nxt.map(b=>esc(b.code)+' · kho '+khoOf(b,f.date)).join(', ')}<div class="tiny muted">Kế hoạch các ngày sau giữ nguyên · ghi nợ chuyển tiếp ${fm(lp.canRut)} kg, cộng vào đề xuất ủ đến khi khớp.</div>`:`<span style="color:var(--bad)">Không có mẻ kế đủ ngày ${(chc().types[t]||{days:3}).days-1} để rút</span> – giao thiếu ${fm(lp.short)} kg chuối.`)
    :`Giữ lại <b>${fm(lp.sur)} kg</b> trong ${lp.due.map(b=>esc(b.code)+' · kho '+khoOf(b,f.date)).join(', ')} – lần lọc sau lấy trước<div class="tiny muted">Trừ ${fm(lp.sur)} kg (≈ ${fm(Math.round(lp.sur/thungOf(t)))} thùng) vào đề xuất ủ và đặt chuối xanh các ngày tới.</div>`;
  const head=type==='rut'?`<div class="alert w" style="background:#FFF4E0;border:1px solid #F2A900;color:#5a3f00">⚠️ Mẻ đến hạn còn ${fm(lp.avDue)} kg, kế hoạch cần lấy ra ${fm(lp.sl.need)} kg → <b>thiếu ${fm(lp.short)} kg</b>.</div>`:`<div class="alert g">✅ Mẻ đến hạn còn ${fm(lp.avDue)} kg, kế hoạch chỉ cần ${fm(lp.sl.need)} kg → <b>dư ${fm(lp.sur)} kg</b> → đề xuất siết tồn.</div>`;
  let act;if(!rq)act=(type==='rut'&&!lp.canRut)?'':`<label class="f" style="margin-top:8px"><span class="lab">Lý do / ghi chú</span><input id="rqNote" class="sxin" style="font-size:15px!important" placeholder="VD: Win tăng đơn…"></label><button class="btn block pri" id="rqSend">📨 Gửi ${esc((chc().approvers||[])[0]||'quản lý xưởng')} duyệt lệnh ${type==='rut'?'RÚT':'SIẾT'}</button>`;
  else act=`<div class="row" style="margin-top:8px"><div class="grow"><span class="chip ${ST[rq.status][0]}">${ST[rq.status][1]}</span> Lệnh ${type==='rut'?'rút':'siết'} ${fm(rq.kg)} kg · gửi ${new Date(rq.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})} bởi ${esc(nameOf(rq.by))}${rq.apBy?`<div class="tiny muted">${esc(nameOf(rq.apBy))} ${rq.status==='ok'?'duyệt':'từ chối'} lúc ${new Date(rq.apAt).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}${rq.apNote?' · “'+esc(rq.apNote)+'”':''}</div>`:''}${rq.status==='pending'?'<div class="tiny muted">Trong lúc chờ: điền được phần có sẵn ở mẻ đến hạn; phần '+(type==='rut'?'rút':'siết')+' chỉ áp dụng sau khi duyệt.</div>':''}</div></div>${rq.status==='no'?'<button class="btn block" id="rqSend2">Gửi lại đề xuất</button>':''}`;
  return `<div class="card" style="margin-bottom:12px;border:2px solid ${type==='rut'?'#F2A900':'#2E8B57'}"><div style="font-weight:800">${esc(tName(t))} · ${type==='rut'?'Lệnh RÚT hàng mẻ kế':'Lệnh SIẾT tồn'}${lp.orig?` <span class="tiny muted">· kế hoạch lúc vào phòng ${fm(lp.orig*lp.sl.y,1)} kg TP → hiện tại ${fm(lp.sl.kg,1)} kg TP</span>`:''}</div>${head}<div style="margin-top:6px">${what}</div>${act}</div>`}
async function sendReq(f,lp){const type=lp.short?'rut':'siet',kg=type==='rut'?lp.canRut:lp.sur;if(!kg)return;
  const d={kind:'creq',type,date:f.date,loai:f.loai,dest:f.dest,giao:lp.sl.giao,kg,need:lp.sl.need,avDue:lp.avDue,due:lp.due.map(b=>b.id),src:type==='rut'?lp.nxt.map(b=>b.id):[],note:String(($('#rqNote_'+f.loai)||$('#rqNote')||{}).value||'').trim(),status:'pending',by:S.uid,at:Date.now()};
  try{await S.db.doc('mlog/RQ'+f.date+'-'+type+'-'+Date.now().toString(36)).set(d);S.reqs=(S.reqs||[]).concat([d]);toast('📨 Đã gửi đề xuất – chờ duyệt');render()}catch(e){if(e&&e.code==='queued'){toast('⏳ Mạng yếu: đã giữ, tự gửi lại');render()}else toast('Chưa gửi được')}}
async function decideReq(r,ok,note){try{if(ok&&EDT(r)){const L=S.logs.find(x=>x.id===r.target);if(!L){toast('Không tìm thấy phiếu gốc');return}await applyEdit(L,r.type==='del'?{deleted:true}:r.patch,(r.type==='del'?'xoá':r.what)+' · đề xuất '+nameOf(r.by)+', duyệt '+nameOf(S.uid))}await S.db.doc('mlog/'+r.id).update({status:ok?'ok':'no',apBy:S.uid,apAt:Date.now(),apNote:note||''});toast(ok?'✓ Đã duyệt':'Đã từ chối')}catch(e){toast('Chưa lưu được')}}
/* v143: sửa phiếu xưởng chuối – nhân viên đề xuất sửa / xoá, quản lý xưởng (anh Tùng) duyệt. Người duyệt sửa trực tiếp. */
const EDT=r=>r.type==='edit'||r.type==='del';
function edFields(l){const F=[['date','Ngày',l.date,'date']];
  if(l.kind==='cnx'){F.push(['thung','Số thùng',l.thung],['kg','Số kg',l.kg],['price','Đơn giá (đ/kg)',l.price]);if(isAdmin())F.push(['ship','Vận chuyển (đ)',l.ship],['extra','Chi phí khác (đ)',l.extra],['misa','Số phiếu MISA',l.misa||'','text'])}
  else if(l.kind==='cvu'){F.push(['room','Kho ủ',l.room]);(l.takes||[]).forEach((t,i)=>{F.push(['takes.'+i+'.th','Lô '+(t.lot||'?')+' – thùng',t.th],['takes.'+i+'.kg','Lô '+(t.lot||'?')+' – kg',t.kg])})}
  else if(l.kind==='cloc'){const C=calcCh();(l.takes||[]).forEach((t,i)=>{const b=C.bat.get(t.b);F.push(['takes.'+i+'.kg','Lấy từ mẻ '+(b?b.code:'?')+' (kg)',t.kg])});(l.gtk||[]).forEach((t,i)=>F.push(['gtk.'+i+'.kg','Lấy từ lô xanh '+(t.lot||'?')+' – kho 1 (kg)',t.kg]));(l.outs||[]).forEach((o,i)=>{const p=prodOf(o.p);F.push(['outs.'+i+'.kg',p.name+' (kg'+(p.u&&p.u!=='kg'?' – '+fm(num(o.q),1)+' '+p.u:'')+')',num(o.kg)||r3(num(o.q)*(p.kg||1))])});F.push(['hong','Loại / hỏng (kg)',l.hong])}
  else if(l.kind==='cxuat'){(l.lines||[]).forEach((x,i)=>{const p=prodOf(x.p);F.push(['lines.'+i+'.th',p.name+(x.k?' · '+x.k:'')+' – thùng',x.th],['lines.'+i+'.kg',p.name+(x.k?' · '+x.k:'')+' (kg'+(p.u&&p.u!=='kg'?' – '+fm(num(x.q),1)+' '+p.u:'')+')',num(x.kg)||r3(num(x.q)*(p.kg||1))])});F.push(['boc','Công bốc (đ/tấn)',l.boc])}
  if(l.kind!=='cxuat')F.push(['people','Số người',l.people],['hours','Tổng số giờ làm',HW(l)]);
  F.push(['note','Ghi chú',l.note||'','text']);return F}
function edBuild(l,vals){const n=JSON.parse(JSON.stringify(l)),what=[];for(const [k,lab,v0,ty] of edFields(l)){if(!(k in vals))continue;const v=ty==='date'||ty==='text'?String(vals[k]).trim():num(vals[k]);const old=ty==='date'||ty==='text'?String(v0||''):num(v0);if(v===old)continue;what.push(lab+' '+(ty==='date'?dmy(old):ty==='text'?'“'+old+'”':fm(old))+' → '+(ty==='date'?dmy(v):ty==='text'?'“'+v+'”':fm(v)));const P=k.split('.');let o=n;for(let i=0;i<P.length-1;i++)o=o[P[i]];o[P[P.length-1]]=v}
  if(n.kind==='cvu'){n.kg=r3((n.takes||[]).reduce((s,t)=>s+num(t.kg),0));n.th=r3((n.takes||[]).reduce((s,t)=>s+num(t.th),0))}
  if(n.kind==='cloc'){n.kgIn=r3((n.takes||[]).reduce((s,t)=>s+num(t.kg),0)+(n.gtk||[]).reduce((s,t)=>s+num(t.kg),0));for(const o of n.outs||[]){const p=prodOf(o.p);if(o.kg!=null){o.kg=r3(num(o.kg));o.q=q4(o.kg/(p.kg||1))}else o.kg=r3(num(o.q)*(p.kg||1))}n.kgOk=r3((n.outs||[]).reduce((s,o)=>s+o.kg,0))}
  if(n.kind==='cxuat'){for(const x of n.lines||[]){const p=prodOf(x.p);if(x.kg!=null){x.kg=r3(num(x.kg));x.q=q4(x.kg/(p.kg||1))}}n.kgX=r3((n.lines||[]).reduce((s,x)=>s+num(x.q)*(prodOf(x.p).kg||1),0));n.bocTien=Math.round(n.kgX/1000*num(n.boc))}
  if('hours' in vals){n.hv=2}
  const patch={};for(const k of Object.keys(n))if(!['id','edits'].includes(k)&&JSON.stringify(n[k])!==JSON.stringify(l[k]))patch[k]=n[k];return {patch,what:what.join('; ')}}
async function applyEdit(l,patch,what){const p=Object.assign({},patch,{edits:(l.edits||[]).concat([{by:S.uid,at:Date.now(),what}])});await S.db.doc('mlog/'+l.id).update(p)}
function editSheet(l){const ap=isApprover(),pend=liveReqs().find(r=>EDT(r)&&r.target===l.id&&r.status==='pending');
  let det=`<div class="s">${logSum(l)}</div>`+detCh(l);if(l.edits&&l.edits.length)det+=`<div class="tiny muted" style="margin-top:4px">Đã sửa: ${l.edits.map(e=>esc(nameOf(e.by))+' '+new Date(e.at).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})+' ('+esc(e.what)+')').join('; ')}</div>`;
  let ed='';if(l.deleted)ed='<div class="alert r">Phiếu đã xoá.</div>';else if(pend)ed=`<div class="alert w" style="background:#FFF4E0;border:1px solid #F2A900;color:#5a3f00;margin-top:10px">⏳ Đang chờ ${esc((chc().approvers||[])[0]||'quản lý xưởng')} duyệt ${pend.type==='del'?'xoá phiếu':'sửa: '+esc(pend.what)} (gửi bởi ${esc(nameOf(pend.by))})</div>`;
  else ed=`<div class="sec">${ap?'Sửa phiếu':'Đề xuất sửa phiếu'}</div><div class="group">${edFields(l).map(([k,lab,v,ty])=>`<div class="row"><div class="grow t" style="font-size:14px">${esc(lab)}</div><input data-ek="${k}" ${ty==='date'?'type="date" max="'+today()+'"':ty==='text'?'':'inputmode="decimal"'} value="${esc(ty==='date'||ty==='text'?(v||''):(num(v)?String(v).replace('.',','):''))}" style="width:${ty==='text'||ty==='date'?'150px':'90px'}"></div>`).join('')}</div>${ap?'':`<label class="f"><span class="lab">Lý do sửa</span><input id="eWhy" placeholder="VD: gõ nhầm số lượng"></label>`}<div id="eMsg"></div><button class="btn block pri" id="eSave">${ap?'Lưu sửa':'📨 Gửi '+esc((chc().approvers||[])[0]||'quản lý xưởng')+' duyệt sửa'}</button><button class="btn block" id="eDel" style="color:var(--bad)">${ap?'Xoá phiếu':'Đề xuất xoá phiếu'}</button>`;
  const close=sheet(`${KIND[l.kind].n} · ${dmy(l.date)}`,`${det}<div class="tiny muted" style="margin-top:6px">Người nhập: ${esc(nameOf(l.by))} · ${new Date(l.at).toLocaleString('vi-VN')}</div>${ed}`);
  const sv=$('#eSave');if(!sv)return;
  const send=async(type,patch,what)=>{const why=String(($('#eWhy')||{}).value||'').trim();const d={kind:'creq',type,target:l.id,tkind:l.kind,date:l.date,loai:l.loai||'',patch:patch||{},what,note:why,status:'pending',by:S.uid,at:Date.now()};const id='RQ'+l.date+'-'+type+'-'+Date.now().toString(36);try{await S.db.doc('mlog/'+id).set(d);S.reqs=(S.reqs||[]).concat([Object.assign({id},d)]);toast('📨 Đã gửi đề xuất – chờ duyệt');close();render()}catch(e){if(e&&e.code==='queued'){toast('⏳ Mạng yếu: đã giữ, tự gửi lại');close()}else $('#eMsg').innerHTML='<div class="alert r">Chưa gửi được.</div>'}};
  sv.onclick=async()=>{const vals={};$$('[data-ek]').forEach(e=>vals[e.dataset.ek]=e.value);if(vals.date&&vals.date>today())return $('#eMsg').innerHTML='<div class="alert r">Ngày không được sau hôm nay.</div>';const {patch,what}=edBuild(l,vals);if(!what)return $('#eMsg').innerHTML='<div class="alert r">Chưa thay đổi gì.</div>';
    if(ap){if(!await ask('Lưu sửa phiếu?\n'+what))return;try{await applyEdit(l,patch,what);toast('✓ Đã sửa phiếu');close()}catch(e){$('#eMsg').innerHTML='<div class="alert r">Chưa lưu được.</div>'}}else send('edit',patch,what)};
  $('#eDel').onclick=async()=>{if(ap){if(!await ask('Xoá phiếu này? (đánh dấu đã xoá, Quản lý vẫn xem lại được)'))return;try{await applyEdit(l,{deleted:true},'xoá');toast('Đã xoá phiếu');close()}catch(e){toast('Chưa xoá được')}}else{if(!await ask('Gửi đề xuất xoá phiếu này?'))return;send('del',{deleted:true},'xoá phiếu')}}}
function editReqRow(r){const L=S.logs.find(x=>x.id===r.target);return `<div class="row" style="flex-direction:column;align-items:stretch"><div><span class="chip ${r.type==='del'?'r':'w'}">${r.type==='del'?'XOÁ PHIẾU':'SỬA PHIẾU'}</span> <b>${esc(KIND[r.tkind]?KIND[r.tkind].n:r.tkind)} · ${dmy(r.date)}</b></div>
    <div class="s">${L?logSum(L):'(không tìm thấy phiếu gốc)'}</div><div class="s" style="color:var(--fg)">${r.type==='del'?'<b style="color:var(--bad)">Đề xuất xoá phiếu</b>':'<b>Sửa:</b> '+esc(r.what)} · gửi bởi ${esc(nameOf(r.by))} ${new Date(r.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}${r.note?' · “'+esc(r.note)+'”':''}</div>
    <input data-rqn="${esc(r.id)}" placeholder="Ý kiến duyệt (không bắt buộc)" style="margin-top:6px"><div class="grid2" style="margin-top:6px"><button class="btn pri" data-rqok="${esc(r.id)}" style="background:#2E8B57">✓ Duyệt</button><button class="btn" data-rqno="${esc(r.id)}" style="color:var(--bad)">✕ Từ chối</button></div></div>`}
function reqsHTML(){if(!isApprover())return '';const P=liveReqs().filter(r=>r.status==='pending').sort((a,b)=>a.at-b.at);if(!P.length)return '';
  return `<div class="sec" style="color:var(--bad)">Lệnh chờ duyệt (${P.length})</div><div class="group">${P.map(r=>EDT(r)?editReqRow(r):`<div class="row" style="flex-direction:column;align-items:stretch"><div><span class="chip ${r.type==='rut'?'r':'g'}">${r.type==='rut'?'RÚT':'SIẾT'}</span> <b>${esc(tName(r.loai))} · lọc ${dmy(r.date)} cho ${r.dest==='win'?'Winmart':r.dest==='all'?'Winmart + khách khác':'khách khác'} xuất xưởng ${dmy(r.giao)}</b></div>
    <div class="s">Cần lấy ra ${fm(r.need)} kg · mẻ đến hạn còn ${fm(r.avDue)} kg → ${r.type==='rut'?'rút <b>'+fm(r.kg)+' kg</b> từ mẻ kế (nợ chuyển tiếp)':'giữ lại <b>'+fm(r.kg)+' kg</b> trong phòng'} · gửi bởi ${esc(nameOf(r.by))} ${new Date(r.at).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}${r.note?' · “'+esc(r.note)+'”':''}</div>
    <input data-rqn="${esc(r.id)}" placeholder="Ý kiến duyệt (không bắt buộc)" style="margin-top:6px"><div class="grid2" style="margin-top:6px"><button class="btn pri" data-rqok="${esc(r.id)}" style="background:#2E8B57">✓ Duyệt</button><button class="btn" data-rqno="${esc(r.id)}" style="color:var(--bad)">✕ Từ chối</button></div></div>`).join('')}</div>`}
function bindReqs(){$$('[data-rqok]').forEach(b=>b.onclick=()=>{const r=liveReqs().find(x=>x.id===b.dataset.rqok);if(r)decideReq(r,true,($(`[data-rqn="${r.id}"]`)||{}).value)});
  $$('[data-rqno]').forEach(b=>b.onclick=()=>{const r=liveReqs().find(x=>x.id===b.dataset.rqno);if(r)decideReq(r,false,($(`[data-rqn="${r.id}"]`)||{}).value)})}
function reqHistHTML(){const L=liveReqs().filter(r=>!EDT(r)).slice().sort((a,b)=>b.at-a.at).slice(0,10);if(!L.length)return '';
  return `<div class="sec">Lịch sử lệnh rút / siết</div><div class="card"><table class="gt"><tr><th>Ngày lọc</th><th>Lệnh</th><th>Kg</th><th>Trạng thái</th></tr>${L.map(r=>`<tr><td>${dmy(r.date)}</td><td>${r.type==='rut'?'Rút':'Siết'} · ${esc(tName(r.loai))}</td><td>${fm(r.kg)}</td><td><span class="chip ${ST[r.status][0]}">${ST[r.status][1]}</span></td></tr>`).join('')}</table>${(()=>{const c=Object.keys(chc().types).map(t=>{const v=carryOf(t,today());return v?esc(tName(t))+' '+(v>0?'+':'')+fm(v)+' kg':''}).filter(Boolean);return c.length?`<div class="tiny muted" style="margin-top:6px">Nợ chuyển tiếp đang cộng vào đề xuất ủ: ${c.join(' · ')}</div>`:''})()}</div>`}
function sugFor(D,t){const T=chc().types[t]||{days:4};const giao=addDays(D,T.days),k=planKg(giao,t);if(!k)return null;const y=yieldOf(t);
  const r={giao,kgTP:k,y,need:Math.round(k/y)};if(AB(t)){r.nA=Math.round(planKg(giao,t,null,'A')/y);r.nB=Math.round(planKg(giao,t,null,'B')/y)}
  const cy=carryOf(t,D);if(cy){r.carry=Math.max(-r.need,cy);r.need=Math.max(0,r.need+cy);if(r.nA!=null){r.nA=Math.max(0,r.nA+cy)}}
  if(D>=today()){const x=schedule(Math.max(1,Math.round((new Date(D)-new Date(today()))/864e5)+1)).find(z=>z.D===D&&z.t===t);if(x)r.room=x.room}return r}
/* v128: đề xuất lọc ngày d: Winmart → kế hoạch giao d+1; khách khác → kế hoạch giao d */
function sugLoc(d,t,dest){if(dest==='all'){const w=sugLoc(d,t,'win'),k=sugLoc(d,t,'khac'),rows=[...w.rows.map(x=>Object.assign({g:'win',giao:w.giao},x)),...k.rows.map(x=>Object.assign({g:'khac',giao:k.giao},x))],kg=r3(w.kg+k.kg);return {giao:w.rows.length?w.giao:k.giao,rows,kg,y:w.y,need:Math.round(kg/w.y),w,k}}
  const g=dest==='win'?'win':'khac',giao=addDays(d,lagT(t,g)),P=S.plans[giao],y=yieldOf(t),rows=[];
  for(const p of (chc().prods||[]).filter(p=>p.t===t))if(!p.nai&&grpOf(p)===g){const q=num(((P||{}).q||{})[p.id]);if(q)rows.push({p,q,kg:r3(q*(p.kg||1))})}
  const kg=r3(rows.reduce((s,x)=>s+x.kg,0));return {giao,rows,kg,y,need:Math.round(kg/y)}}
function schedule(nDays){const C=calcCh(),c=chc(),out=[];const occ=[];
  for(const b of openBats(C))if(!khoFix(b.loai))occ.push({room:b.room,to:addDays(b.date,ramOf(b.loai)-1)});
  const green={};for(const t of Object.keys(c.types)){green[t]=r3((C.lots.get(t)||[]).reduce((s,x)=>s+Math.max(0,x.left),0));if(AB(t))for(const g of ['A','B'])green[t+g]=r3((C.lots.get(t)||[]).filter(x=>x.gr===g).reduce((s,x)=>s+Math.max(0,x.left),0))}
  for(let i=0;i<nDays;i++){const D=addDays(today(),i);
    for(const [t,T] of Object.entries(c.types)){let kg=0;const serve=[];
      let kA=0,kB=0;{const giao=addDays(D,T.days),k=planKg(giao,t);if(k>0){kg=k;const w=planKg(giao,t,'win'),o=planKg(giao,t,'khac');if(w)serve.push('Win (lọc '+dmy(addDays(giao,-1))+')');if(o)serve.push('khách khác'+(lagT(t,'khac')?' (lọc '+dmy(addDays(giao,-lagT(t,'khac')))+')':''));serve.push('xuất xưởng '+dmy(giao));if(AB(t)){kA=planKg(giao,t,null,'A');kB=planKg(giao,t,null,'B')}}}
      if(kg<=0)continue;const y=yieldOf(t);const need=Math.round(kg/y);
      const busy=new Set(occ.filter(o=>o.to>=D).map(o=>o.room));const free=[];for(const r of roomsFor(t))if(khoFix(t)||!busy.has(r))free.push(r);
      const fit=khoFix(t)?free:free.filter(r=>capOf(r)>=need).sort((a,b)=>capOf(a)-capOf(b));const room=fit[0]||null;
      if(room&&!khoFix(t))occ.push({room,to:addDays(D,ramOf(t)-1)});
      const have=green[t]||0,use=Math.min(have,need);green[t]=r3(have-use);const ab=AB(t)?{nA:Math.round(kA/y),nB:Math.round(kB/y)}:null;
      if(ab){for(const g of ['A','B']){const n2=ab['n'+g],h=green[t+g]||0;ab['h'+g]=h;ab['b'+g]=Math.max(0,n2-h);green[t+g]=r3(h-Math.min(h,n2))}}
      out.push({D,t,kgTP:kg,y,need,room,free:free.length,serve,have,buy:ab?ab.bA+ab.bB:Math.max(0,need-have),ab})}}
  return out}
/* v162: Kế hoạch chung tây + tiêu 1 màn hình · theo dõi đồng bộ Kế hoạch → Vào kho giấm → Lọc lựa → Xuất · nhập kg mặc định (bấm gói/quả) · kế hoạch theo khách */
function syncRows(G){const c=chc(),R=[];const outKg=(fn)=>{let s=0;for(const l of liveLogs())if(l.kind==='cxuat'&&l.date===G)for(const x of l.lines||[]){const p=prodOf(x.p);if(fn(p))s+=num(x.q)*(p.kg||1)}return r3(s)};
  const act=actualOuts(G),locKg=fn=>r3(Object.entries(act).reduce((s,[id,q])=>{const p=prodOf(id);return s+(fn(p)?num(q)*(p.kg||1):0)},0));
  for(const t of Object.keys(c.types)){const T=c.types[t],kh=planKg(G,t),D=addDays(G,-T.days),V=liveLogs().filter(l=>l.kind==='cvu'&&l.date===D&&l.loai===t);const vu=r3(V.reduce((s,l)=>s+num(l.kg),0)),sg=V.length?V.reduce((s,l)=>s+num(l.sug),0):((sugFor(D,t)||{}).need||0);
    const fn=p=>p.t===t&&!p.nai;R.push({lab:tName(t),sub:'vào '+dmy(D)+' · lọc '+[...new Set([lagT(t,'win'),lagT(t,'khac')].filter((x,i)=>i===0?prods(t).some(p=>!p.nai&&grpOf(p)==='win'):true))].map(l=>dmy(addDays(G,-l))).join('–'),kh,vu,sg,loc:locKg(fn),x:outKg(fn)})}
  const nk=r3(Object.keys(c.types).reduce((s,t)=>s+planKg(G,t,'nai'),0)),fnN=p=>!!p.nai;if(nk||locKg(fnN)||outKg(fnN))R.push({lab:'Nải (từ kho 1)',sub:'không ủ',kh:nk,vu:null,sg:null,loc:locKg(fnN),x:outKg(fnN)});return R}
function syncHTML(G){const R=syncRows(G);if(!R.some(r=>r.kh||r.vu||r.loc||r.x))return '';const cl=(a,b)=>!b?'':a+0.5>=b*0.98?'color:#1f7a45':'color:var(--bad)';
  const cell=(a,b)=>`<td style="text-align:right">${a==null?'—':fm(a)}${b?`<br><span class="tiny" style="font-weight:700;${cl(a,b)}">/${fm(b)}${a+0.5>=b*0.98?' ✓':' '+(a-b>0?'+':'')+fm(a-b)}</span>`:''}</td>`;
  return `<div class="card" style="border:2px solid #6b4fa3;margin-bottom:10px"><div style="font-weight:800;color:#6b4fa3">Theo dõi đồng bộ – xuất xưởng ${dmy(G)}</div><table class="gt" style="font-size:13px;table-layout:fixed"><colgroup><col style="width:30%"><col><col><col><col></colgroup><tr>${['','Kế hoạch','Vào kho giấm','Lọc lựa','Xuất'].map((h,i)=>`<th style="text-align:${i?'right':'left'};white-space:normal;line-height:1.2;vertical-align:bottom">${h}</th>`).join('')}</tr>
   ${R.map(r=>`<tr><td style="white-space:normal"><b>${esc(r.lab)}</b><div class="tiny muted" style="font-size:11px;line-height:1.3">${esc(r.sub)}</div></td><td style="text-align:right"><b>${fm(r.kh)}</b></td>${r.vu==null?'<td style="text-align:right">—</td>':cell(r.vu,Math.round(r.sg))}${cell(r.loc,r.kh)}${cell(r.x,r.kh)}</tr>`).join('')}</table><div class="tiny muted">Đơn vị kg thành phẩm (vào kho giấm: kg chuối xanh). Thực tế / kế hoạch – xanh đủ, đỏ thiếu.</div></div>`}

/* v163: thẻ theo khách – dùng chung cho Kế hoạch (mode 'kh') và Lọc lựa (mode 'loc') */
const khUse=()=>{const m={},from=addDays(today(),-14);for(const [d,P] of Object.entries(S.plans||{}))if(d>=from)for(const x of P.kh||[])m[x.n]=(m[x.n]||0)+1;return m};
function khCardList(lines,keep){const KL=khList(),U=khUse(),L=[];for(const K of KL)L.push({n:K.name,g:K.g,ps:(K.ps||[]).map(x=>({p:x.p,u:x.u}))});for(const x of lines)if(!L.some(k=>k.n===x.n))L.push({n:x.n,g:'',ps:[]});for(const k of L)for(const x of lines)if(x.n===k.n&&!k.ps.some(y=>y.p===x.p))k.ps.push({p:x.p,u:'kg'});
  const val=(n,p)=>lines.filter(x=>x.n===n&&x.p===p).reduce((s,x)=>s+num(x.kg),0);for(const k of L){k.ps=k.ps.filter(x=>prods().some(p=>p.id===x.p)||val(k.n,x.p));k.kg=r3(k.ps.reduce((s,x)=>s+val(k.n,x.p),0))}
  return L.filter(k=>k.ps.length&&(keep?keep(k):true)).sort((a,b)=>(b.kg>0)-(a.kg>0)||(U[b.n]||0)-(U[a.n]||0)||a.n.localeCompare(b.n,'vi'))}
const khV=(p,u,kg)=>{if(!num(kg))return '';const v=u==='u'&&p.u&&p.u!=='kg'?Math.round(num(kg)/(p.kg||1)*10)/10:r3(num(kg));return String(v).replace('.',',')};
const khKg=(p,u,v)=>r3(u==='u'&&p.u&&p.u!=='kg'?num(v)*(p.kg||1):num(v));
function khCards(f,KH,opt){opt=opt||{};f.kopen=f.kopen||{};const L=khCardList(KH,opt.keep),G=Object.fromEntries(KHG);const on=L.filter(k=>k.kg>0||f.kopen[k.n]),off=L.filter(k=>!(k.kg>0||f.kopen[k.n]));const ref=opt.ref||(()=>null);
  const card=k=>`<div class="group" style="margin-bottom:8px"><div class="row" style="background:var(--sunk)"><div class="grow t">${esc(k.n)}${k.g&&G[k.g]?` <span class="chip" style="font-weight:600">${esc(G[k.g])}</span>`:''}</div><div class="num" data-khkg="${esc(k.n)}" style="font-weight:800">${fm(k.kg,1)} kg</div></div>
    ${k.ps.map(x=>{const p=khP(k.n,x.p),v=KH.filter(y=>y.n===k.n&&y.p===x.p).reduce((s,y)=>s+num(y.kg),0),r=ref(k.n,x.p),du=x.u==='u'&&p.u&&p.u!=='kg'?p.u:'kg',st=r==null?'':(Math.abs(v-r)<0.05?'<b style="color:#1f7a45">✓</b>':`<b style="color:${v<r?'var(--bad)':'#1f7a45'}">${v-r>0?'+':''}${khV(p,x.u,v-r)||(v-r>0?'+':'')+fm(v-r,1)}</b>`);
      return `<div class="row" style="gap:6px"><div class="grow"><div class="t" style="font-weight:600">${esc(p.name)}</div><div class="s">${r!=null?'KH '+(khV(p,x.u,r)||0)+' '+esc(du)+' · ':''}${p.u!=='kg'?(num(x.g)>0?'cỡ '+fm(num(x.g))+' g/'+esc(p.u):String(p.kg).replace('.',',')+' kg/'+esc(p.u)):'theo kg'}</div></div><input class="xq" style="width:72px" data-kq="${esc(k.n)}|${esc(x.p)}|${x.u}" value="${esc(khV(p,x.u,v))}" inputmode="decimal" placeholder="${esc(du)}"><span class="tiny muted" style="width:30px">${esc(du)}</span><span class="tiny" data-kqkg="${esc(k.n)}|${esc(x.p)}" style="width:54px;text-align:right;color:#1f7a45;font-weight:700">${du!=='kg'&&v?fm(r3(v),1)+' kg':''}</span>${opt.ref?`<span style="width:34px;text-align:right" class="tiny">${st}</span>`:''}</div>`}).join('')}</div>`;
  return `<div class="sec">${esc(opt.title||'Khách hàng')} <span class="tiny muted" style="text-transform:none;font-weight:400">· ${on.filter(k=>k.kg>0).length} khách có số · ${fm(r3(on.reduce((s,k)=>s+k.kg,0)),1)} kg</span></div>${on.map(card).join('')}
   ${off.length?`<div class="group" style="margin-bottom:8px;opacity:.8"><div class="row" style="flex-wrap:wrap;gap:6px">${off.map(k=>`<button class="btn sm" data-kopen="${esc(k.n)}" style="font-weight:600">▸ ${esc(k.n)}</button>`).join('')}</div></div>`:''}
   <input id="kFind" list="kFindDL" placeholder="🔍 Mở / thêm khách vào ngày này… (gõ tên)" style="margin-bottom:6px"><datalist id="kFindDL">${L.map(k=>`<option value="${esc(k.n)}">`).join('')}</datalist>
   <div class="tiny muted" style="margin:0 4px 10px">${esc(opt.note||'Mỗi khách nhập theo đơn vị quen của khách (gói / quả / kg) – app tự đổi ra kg và cộng vào tổng theo mã. Danh mục khách sửa ở tab Định mức.')}</div>`}
function bindKh(f,KH,upd){$$('[data-kopen]').forEach(b=>b.onclick=()=>{f.kopen=f.kopen||{};f.kopen[b.dataset.kopen]=1;render()});
  const kf=$('#kFind');if(kf)kf.onchange=()=>{const n=kf.value.trim();if(!n)return;const L=khList().find(k=>noAcc(k.name)===noAcc(n));if(!L&&!KH.some(x=>x.n===n))return toast('Chưa có khách "'+n+'" – thêm ở tab Định mức trước');f.kopen=f.kopen||{};f.kopen[L?L.name:n]=1;render()};
  $$('[data-kq]').forEach(el=>{el.oninput=()=>{const [n,pid,u]=el.dataset.kq.split('|'),p=khP(n,pid),kg=khKg(p,u,el.value);for(let i=KH.length-1;i>=0;i--)if(KH[i].n===n&&KH[i].p===pid)KH.splice(i,1);if(kg)KH.push({n,k:(khList().find(k=>k.name===n)||{}).id||'',p:pid,kg});const s=$(`[data-kqkg="${n}|${pid}"]`);if(s)s.textContent=(u==='u'&&p.u!=='kg'&&kg)?fm(kg,1)+' kg':'';const hk=$(`[data-khkg="${n}"]`);if(hk)hk.textContent=fm(r3(KH.filter(x=>x.n===n).reduce((s,x)=>s+num(x.kg),0)),1)+' kg';upd&&upd(pid)};el.onchange=()=>render()})}
function usedP(){const S2=new Set(),from=addDays(today(),-21);for(const [d,P] of Object.entries(S.plans||{}))if(d>=from){for(const [k,v] of Object.entries(P.q||{}))if(num(v))S2.add(k);for(const x of P.kh||[])S2.add(x.p)}for(const l of liveLogs())if(l.kind==='cloc'&&l.date>=from)for(const o of l.outs||[])S2.add(o.p);return S2}
function khSum(kh,pid){return r3((kh||[]).filter(x=>x.p===pid).reduce((s,x)=>s+num(x.kg),0))}
function viewPlan(v){const f=S.form,P=S.plans[f.date],q=f.q,act=actualOuts(f.date),c=chc(),TY=Object.keys(c.types);f.kh=f.kh||JSON.parse(JSON.stringify((P||{}).kh||[]));f.um=f.um||{};
  const KH=f.kh,hasK=pid=>KH.some(x=>x.p===pid);for(const p of (c.prods||[]).filter(p=>p.khOnly))for(const o of [p.id,...(c.prods||[]).filter(x=>x.active===false&&x.t===p.t&&xgOf(x)===xgOf(p)).map(x=>x.id)])if(num(q[o])&&!hasK(p.id)){KH.push({n:KHO,k:'',p:p.id,kg:r3(num(q[o])*(prodOf(o).kg||1))});delete q[o]}if(!f.le){f.le={};for(const p of c.prods||[]){const r=num(q[p.id])-khSum(KH,p.id)/(p.kg||1);if(r>1e-4&&!p.khOnly)f.le[p.id]=String(q4(r)).replace('.',',')}}
  const recQ=()=>{for(const p of c.prods||[]){const t=q4(khSum(KH,p.id)/(p.kg||1)+num(f.le[p.id]));if(t)q[p.id]=String(t).replace('.',',');else delete q[p.id]}};recQ();
  const kgP=p=>num(q[p.id])*(p.kg||1);const US=usedP(),show=p=>f.allP||US.has(p.id)||num(q[p.id])||hasK(p.id)||p.khOnly;let hid=0;
  const line=p=>{if(!show(p)){hid++;return ''}const ks=khSum(KH,p.id);return `<div class="row"><div class="grow"><div class="t">${esc(p.name)}${p.nai?' <span class="chip w">nải</span>':''}</div><div class="s">${ks?'theo khách <b>'+fm(ks,1)+' kg</b> · ':''}tổng <b data-ptot="${esc(p.id)}">${fm(r3(kgP(p)),1)} kg</b>${p.u!=='kg'?' · '+String(p.kg).replace('.',',')+' kg/'+esc(p.u):''}${p.khOnly?' · <b>nhập theo từng khách</b>':''}</div><div class="s" data-uh="${esc(p.id)}" style="color:#1f7a45;font-weight:700">${p.khOnly?'':uHint(f,p,f.le[p.id])}</div></div>${p.khOnly?'':uTog(f,p)}${p.khOnly?`<input class="xq" value="${esc(String(ks).replace('.',','))}" readonly style="background:var(--sunk)">`:`<input class="xq" data-pq="${esc(p.id)}" value="${esc(uShow(f,p,f.le[p.id]??''))}" inputmode="decimal" placeholder="${uMode(f,p)==='u'?esc(p.u):'kg'}">`}</div>`};
  const head=t=>`<div class="row" style="background:var(--sunk)"><div class="grow t" style="color:var(--accent)">${t}</div></div>`;
  let rows='';for(const t of TY){const PR=prods(t).filter(p=>!p.nai);if(AB(t)){for(const g of ['A','B']){const L=PR.filter(p=>grOf(p)===g);if(L.length)rows+=head(esc(tName(t))+' – loại '+g)+L.map(line).join('')}}else if(PR.length)rows+=head(esc(tName(t)))+PR.map(line).join('')}
  const NA=prods().filter(p=>p.nai);if(NA.length)rows+=head('Nải – lọc thẳng từ kho 1 (không ủ)')+NA.map(line).join('');
  const tot=()=>{const o={};for(const t of TY)o[t]=r3(prods(t).filter(p=>!p.nai).reduce((s,p)=>s+kgP(p),0));o.nai=r3(NA.reduce((s,p)=>s+kgP(p),0));return o};
  const totTxt=()=>{const o=tot();return TY.map(t=>esc(tName(t))+' <b>'+fm(o[t],1)+' kg</b>'+(AB(t)?' <span class="muted">(A '+fm(r3(prods(t).filter(p=>grOf(p)==='A').reduce((s,p)=>s+kgP(p),0)),1)+' · B '+fm(r3(prods(t).filter(p=>grOf(p)==='B').reduce((s,p)=>s+kgP(p),0)),1)+')</span>':'')).join(' · ')+(NA.length?' · nải <b>'+fm(o.nai,1)+' kg</b>':'')};
  const KL=khList(),PK=prods();
  const khRows=KH.map((x,i)=>{const p=prodOf(x.p);return `<tr><td>${esc(x.n)}</td><td>${esc(p.name)}${p.u!=='kg'&&num(x.kg)?'<br><span class="tiny muted">≈ '+fm(num(x.kg)/(p.kg||1),1)+' '+esc(p.u)+'</span>':''}</td><td style="text-align:right"><b>${fm(num(x.kg),1)}</b></td><td><button class="lnk" data-khdel="${i}" style="color:var(--bad)">✕</button></td></tr>`}).join('');
  const S7=schedule(8);
  const sch=S7.map(x=>`<tr><td>${dmy(x.D)}${x.D===today()?' <b>(nay)</b>':''}<br><span class="tiny muted">${esc(tName(x.t))}</span></td><td class="tiny">${x.serve.map(esc).join('<br>')}</td><td><b>${fm(x.need)}</b>${x.ab?'<br><span class="tiny muted">A '+fm(x.ab.nA)+' · B '+fm(x.ab.nB)+'</span>':''}</td><td>${x.room?'P'+x.room+' <span class="tiny muted">('+fm(capOf(x.room)/1000)+' t)</span>':'<span class="chip r">'+(x.free?'vượt sức chứa':'hết phòng')+'</span>'}</td></tr>`).join('');
  const buy=S7.flatMap(x=>x.ab?['A','B'].map(g=>`<tr><td>${dmy(x.D)}</td><td>${esc(tName(x.t))} ${g}</td><td>${fm(x.ab['n'+g])}</td><td>${fm(x.ab['h'+g])}</td><td style="${x.ab['b'+g]?'color:var(--bad);font-weight:700':''}">${fm(x.ab['b'+g])}</td></tr>`):[`<tr><td>${dmy(x.D)}</td><td>${esc(tName(x.t))}</td><td>${fm(x.need)}</td><td>${fm(x.have)}</td><td style="${x.buy?'color:var(--bad);font-weight:700':''}">${fm(x.buy)}</td></tr>`]).join('');
  const hist=[];for(let i=-6;i<=0;i++){const g=addDays(today(),i),a=actualOuts(g);for(const t of TY){const kp=planKg(g,t);const ka=r3(prods(t).filter(p=>!p.nai).reduce((s,p)=>s+num(a[p.id])*(p.kg||1),0));if(kp||ka)hist.push(`<tr><td>${dmy(g)}<br><span class="tiny muted">${esc(tName(t))}</span></td><td>${fm(kp,1)}</td><td>${fm(ka,1)}</td><td style="color:${ka-kp<0?'var(--bad)':'#1f7a45'};font-weight:700">${(ka-kp>0?'+':'')+fm(ka-kp,1)}</td></tr>`)}}
  const vr=[];for(let i=-6;i<=0;i++){const D=addDays(today(),i);for(const t of TY){const V=liveLogs().filter(l=>l.kind==='cvu'&&l.date===D&&l.loai===t);const tt=V.reduce((s,l)=>s+num(l.kg),0);const sgv=V.length?V.reduce((s,l)=>s+num(l.sug),0):((sugFor(D,t)||{}).need||0);if(tt||sgv)vr.push(`<tr><td>${dmy(D)}<br><span class="tiny muted">${esc(tName(t))}</span></td><td>${fm(sgv)}</td><td>${fm(tt)}</td><td style="font-weight:700;color:${tt-sgv<0?'var(--bad)':'#1f7a45'}">${(tt-sgv>0?'+':'')+fm(tt-sgv)}</td></tr>`)}}
  v.innerHTML=`${uCss()}<div style="display:flex;justify-content:space-between;align-items:center"><h1 class="big" style="margin:0"><span class="kn" style="background:#6b4fa3">0</span> Kế hoạch</h1><button class="btn sm" id="fX">✕ Đóng</button></div>
   <div class="opt" style="margin:10px 0 6px"><button id="dP">‹</button><button class="on" style="flex:3">Xuất xưởng ${['CN','T2','T3','T4','T5','T6','T7'][new Date(f.date+'T00:00:00Z').getUTCDay()]} ${dmy(f.date)}</button><button id="dN">›</button></div>
   <div class="auto">Chuối tiêu: Winmart lọc chiều <b>${dmy(addDays(f.date,-1))}</b>, khách khác lọc + xuất <b>${dmy(f.date)}</b> · chuối tây lọc <b>${dmy(addDays(f.date,-lagT('tay','khac')))}</b>. ${P?'Đã lưu kế hoạch lúc '+new Date(P.at).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}):'Chưa có kế hoạch ngày này.'}</div>
   ${syncHTML(f.date)}
   ${khCards(f,KH)}<div class="sec">Tổng theo mã <span class="tiny muted" style="text-transform:none;font-weight:400">– ô nhập = khách lẻ / khác (không theo khách nào)</span></div>
   <div class="group">${rows}${hid||f.allP?`<div class="row tap" id="pAll" style="justify-content:center;color:var(--accent);font-weight:700">${f.allP?'▴ Ẩn các mã không dùng':'▾ Hiện tất cả mã (thêm '+hid+' mã ít dùng)'}</div>`:''}<div class="row" style="background:var(--sunk)"><div class="grow t" id="pTot" style="font-weight:400">${totTxt()}</div></div></div>
   <div class="grid2"><button class="btn" id="pCopy">Chép ngày trước</button><button class="btn pri" id="pSave">Lưu kế hoạch</button></div><div id="fMsg"></div>
   <details id="pMore" ${S.ui.pMore?'open':''} style="margin-top:14px"><summary class="btn block" style="list-style:none;display:block;text-align:center;white-space:normal;height:auto;line-height:1.3;padding:10px">📊 Xem thêm<br><span class="tiny" style="font-weight:400">lịch vào phòng · chuối xanh cần về · thực tế 7 ngày</span></summary>
   <div class="sec">Lịch vào phòng (theo kế hoạch đã lưu)</div><div class="card"><table class="gt"><tr><th>Vào ngày</th><th>Phục vụ</th><th>Kg vào</th><th>Kho ủ</th></tr>${sch||'<tr><td colspan="4" class="muted">Chưa có kế hoạch các ngày tới.</td></tr>'}</table><div class="tiny muted" style="margin-top:6px">Vào phòng ngày D phục vụ xuất xưởng ngày D + số ngày ủ (${TY.map(t=>tName(t)+' +'+c.types[t].days).join(', ')}). Kg vào = kg kế hoạch ÷ tỷ lệ thành phẩm (${TY.map(x=>{const a=yieldAct(x);return tName(x)+' '+fm(yieldOf(x)*100,1)+'%'+(a?' – thực tế 14 ngày '+fm(a*100,1)+'%':'')}).join(' · ')}). Nải không vào phòng. Kho ủ gợi ý: chuối tiêu kho ${roomsFor('tieu').join(', ')} · chuối tây chung kho ${khoFix('tay')||'—'}.</div></div>
   <div class="sec">Chuối xanh cần về</div><div class="card"><table class="gt"><tr><th>Ngày</th><th>Loại</th><th>Cần</th><th>Tồn dự kiến</th><th>Đặt NCC</th></tr>${buy||'<tr><td colspan="5" class="muted">—</td></tr>'}</table></div>
   ${reqHistHTML()}<div class="sec">Vào phòng: đề xuất – thực tế 7 ngày</div><div class="card"><table class="gt"><tr><th>Ngày vào</th><th>Đề xuất</th><th>Thực tế</th><th>Lệch</th></tr>${vr.join('')||'<tr><td colspan="4" class="muted">Chưa có số liệu.</td></tr>'}</table></div>
   <div class="sec">Thành phẩm: kế hoạch – thực tế lọc 7 ngày</div><div class="card"><table class="gt"><tr><th>Ngày xuất xưởng</th><th>KH kg</th><th>TT kg</th><th>Lệch</th></tr>${hist.join('')||'<tr><td colspan="4" class="muted">Chưa có số liệu.</td></tr>'}</table></div></details>`;
  {const pm=$('#pMore');if(pm)pm.ontoggle=()=>{S.ui.pMore=pm.open}}
  $('#fX').onclick=()=>{S.form=null;render()};
  const go=n=>{const d=addDays(f.date,n);S.form=Object.assign({},f,{date:d,q:Object.assign({},(S.plans[d]||{}).q||{}),kh:null,le:null,kopen:{}});render()};$('#dP').onclick=()=>go(-1);$('#dN').onclick=()=>go(1);
  bindU(f);{const pa=$('#pAll');if(pa)pa.onclick=()=>{f.allP=!f.allP;render()}}
  const upd=pid=>{recQ();const p=prodOf(pid),t=$(`[data-ptot="${pid}"]`);if(t)t.textContent=fm(r3(kgP(p)),1)+' kg';$('#pTot').innerHTML=totTxt()};
  $$('[data-pq]').forEach(el=>el.oninput=()=>{const p=prodOf(el.dataset.pq);f.le[p.id]=uToQ(f,p,el.value);const h=$(`[data-uh="${p.id}"]`);if(h)h.textContent=uHint(f,p,f.le[p.id]);upd(p.id)});
  bindKh(f,KH,upd);
  $('#pCopy').onclick=()=>{let d=addDays(f.date,-1),i=0;while(!S.plans[d]&&i<14){d=addDays(d,-1);i++}const src=S.plans[d];if(!src)return toast('Chưa có kế hoạch ngày trước');for(const k of Object.keys(q))delete q[k];Object.assign(q,src.q||{});f.kh=JSON.parse(JSON.stringify(src.kh||[]));f.le=null;toast('Đã chép kế hoạch ngày '+dmy(d)+' – sửa rồi bấm Lưu');render()};
  $('#pSave').onclick=async()=>{const qq={};for(const [k,v] of Object.entries(q)){const n=num(v);if(n)qq[k]=n}const d={kind:'cplan',date:f.date,q:qq,kh:KH.filter(x=>num(x.kg)>0).map(x=>({n:x.n,k:x.k||'',p:x.p,kg:r3(num(x.kg))})),by:S.uid,at:Date.now()};const b=$('#pSave');b.disabled=true;
    try{await S.db.doc('mlog/KH'+f.date).set(d);S.plans[f.date]=d;toast('✓ Đã lưu kế hoạch xuất xưởng '+dmy(f.date));render()}catch(e){if(e&&e.code==='queued'){S.plans[f.date]=d;toast('⏳ Mạng yếu: đã giữ kế hoạch, tự gửi lại');render()}else{b.disabled=false;toast('Chưa lưu được')}}}}

function openPlan(){const d=addDays(today(),1);S.form={kind:'ckh',date:d,loai:Object.keys(chc().types)[0],q:Object.assign({},(S.plans[d]||{}).q||{}),um:{}};S.post=null;render();scrollTo(0,0)}
function todayPlanHTML(){const S2=schedule(1).filter(x=>x.D===today()),tm=addDays(today(),1);const c=chc();
  const td=today(),lo=Object.keys(c.types).map(t=>{const w=planKg(tm,t,'win'),lk=lagT(t,'khac'),o=planKg(lk?addDays(td,lk):td,t,'khac');return w||o?esc(tName(t))+': '+(w?'chiều lọc Win '+fm(w,1)+' kg (xuất xưởng sáng '+dmy(tm)+') ':'')+(o?(lk?'· lọc khách khác '+fm(o,1)+' kg (xuất xưởng '+dmy(addDays(td,lk))+')':'· lọc + xuất khách khác '+fm(o,1)+' kg'):''):''}).filter(Boolean);
  if(!S2.length&&!lo.length)return `<div class="row tap" id="kh0"><div class="grow"><div class="t">Chưa có kế hoạch</div><div class="s">Bấm ⓪ Kế hoạch để nhập số giao các ngày tới</div></div><span class="chev">›</span></div>`;
  return S2.map(x=>`<div class="row"><div class="grow"><div class="t">🍌 Vào ${x.room?'<b>Kho '+x.room+'</b>':'<span class="chip r">hết phòng</span>'}: ${esc(tName(x.t))} <b>${fm(x.need)} kg</b>${x.ab?' (A '+fm(x.ab.nA)+' · B '+fm(x.ab.nB)+')':''}</div><div class="s">phục vụ ${x.serve.map(esc).join(' · ')}${x.buy?' · <b style="color:var(--bad)">thiếu chuối xanh '+fm(x.buy)+' kg</b>':''}</div></div></div>`).join('')+
    (lo.length?`<div class="row"><div class="grow"><div class="t">✂️ Lọc hôm nay</div><div class="s">${lo.join(' · ')}</div></div></div>`:'')}

/* ---- Quản lý: cài đặt xưởng chuối ---- */
function viewDMCh(v){const c=chc();
  v.innerHTML=`<h1 class="big">Cài đặt xưởng chuối</h1>
   <div class="group"><div class="row"><div class="grow"><div class="t">Các kho ủ rấm</div><div class="s">Kho 1 = nguyên liệu, kho 3 = thành phẩm</div></div><input id="cR" value="${roomList().join(', ')}" style="width:120px"></div>
    <div class="row"><div class="grow"><div class="t">Sức chứa từng kho ủ (kg)</div><div class="s">theo thứ tự các kho ủ, cách nhau dấu phẩy</div></div><input id="cCap" value="${roomList().map(capOf).join(', ')}" style="width:170px"></div>
    <div class="row"><div class="grow"><div class="t">Đơn giá 1 công (đ)</div></div><input class="dmin" id="cRate" value="${fm(c.dm.rate)}" inputmode="decimal"></div>
    <div class="row"><div class="grow"><div class="t">Công bốc hàng khi xuất (đ / tấn)</div><div class="s">mặc định 80.000 đ/tấn, tự điền vào phiếu ④ Xuất hàng</div></div><input class="dmin" id="cBoc" value="${fm(bocRate())}" inputmode="decimal"></div>
    <div class="row" style="background:var(--sunk)"><div class="grow t">Chi phí nhập chuối xanh (mặc định)</div></div>
    <div class="row"><div class="grow t">Bốc chuối (đ/tấn)</div><input class="dmin" id="cpBoc" value="${fm(cpD().bocNX)}" inputmode="decimal"></div>
    <div class="row"><div class="grow t">Lái xe (đ/xe)</div><input class="dmin" id="cpLai" value="${fm(cpD().lai)}" inputmode="decimal"></div>
    ${CPX.map(([k,n])=>`<div class="row"><div class="grow t">Dầu xe ${n} (đ/km)</div><input class="dmin" data-cpd="${k}" value="${fm(cpD().dau[k])}" inputmode="decimal"></div>`).join('')}
    ${CPV.map(([k,n,u])=>`<div class="row"><div class="grow t">${n} (đ/${u})</div><input class="dmin" data-cpv="${k}" value="${String(cpD().vt[k]).replace('.',',')}" inputmode="decimal"></div>`).join('')}
    <div class="row"><div class="grow"><div class="t">Chi phí khác (đ / kg đạt)</div><div class="s">điện phòng lạnh, Ethylene, khấu hao… theo định mức</div></div><input class="dmin" id="cKh" value="${fm(c.dm.khac)}" inputmode="decimal"></div>
    <div class="row"><div class="grow"><div class="t">Tỷ lệ đạt chuối nải (%)</div><div class="s">nải lọc thẳng từ chuối xanh kho 1, không ủ – dùng tính đề xuất lấy ra lọc</div></div><input class="dmin" id="cNaiY" value="${String(Math.round(naiY()*1000)/10).replace('.',',')}" inputmode="decimal"></div></div>
   ${Object.entries(c.types).map(([t,T])=>`<div class="sec">${esc(T.name)}</div><div class="group"><div class="row"><div class="grow t">Số ngày ủ</div><input class="dmin" data-td="${t}" value="${T.days}" inputmode="numeric"></div>
    <div class="row"><div class="grow"><div class="t">Số ngày rấm trong kho ủ</div><div class="s">hết số ngày này mẻ chuyển về kho 3 lọc lựa</div></div><input class="dmin" data-tr="${t}" value="${ramOf(t)}" inputmode="numeric"></div>
    <div class="row"><div class="grow"><div class="t">Kho rấm cố định</div><div class="s">VD chuối tây = 6 (nhiều mẻ chung 1 kho); để trống = dùng các kho ủ chung</div></div><input class="dmin" data-tk2="${t}" value="${khoFix(t)||''}" inputmode="numeric"></div>
    <div class="row"><div class="grow t">Kg / thùng chuối xanh</div><input class="dmin" data-tt="${t}" value="${fm(thungOf(t))}" inputmode="decimal"></div>
    <div class="row"><div class="grow"><div class="t">Ngày lọc</div><div class="s">ngày lọc, dạng 3:Win, 4:Khách khác</div></div><input data-tm="${t}" value="${esc(Object.entries(T.marks||{}).map(([n,m])=>n+':'+m).join(', '))}" style="width:150px"></div>
    <div class="row"><div class="grow"><div class="t">Tỷ lệ thành phẩm (%)</div><div class="s">chuối xanh → thành phẩm, dùng tính đề xuất ủ và lọc${yieldAct(t)?' · thực tế 14 ngày '+fm(yieldAct(t)*100,1)+'%':''}</div></div><input class="dmin" data-ty="${t}" value="${String(Math.round(yieldOf(t)*1000)/10).replace('.',',')}" inputmode="decimal"></div>
    <div class="row"><div class="grow t">Định mức công / 100 kg đạt</div><input class="dmin" data-tc="${t}" value="${String(T.cong100||0).replace('.',',')}" inputmode="decimal"></div></div>`).join('')}
   <div class="sec">Danh mục sản phẩm sau lọc</div><div class="tiny muted" style="margin:0 4px 6px">ĐVT kg, gói hoặc quả · nhóm xuất hàng (Winmart, GO, Circle K, Bếp trường, Hà Nội) · kg/ĐVT dùng quy đổi ra kg (VD Circle K 0,17 kg/quả, bếp trường 0,11 kg/quả) · túi tem (đ/ĐVT) cộng vào giá thành.</div>
   <div class="group">${(c.prods||[]).map((p,i)=>`<div class="row" style="flex-wrap:wrap;gap:4px"><select data-pi="${i}" data-pk="t" style="width:62px;min-height:0;padding:4px">${Object.keys(c.types).map(t=>`<option value="${t}" ${p.t===t?'selected':''}>${t==='tieu'?'Tiêu':t==='tay'?'Tây':esc(t)}</option>`).join('')}</select><input data-pi="${i}" data-pk="name" value="${esc(p.name)}" style="flex:1;min-width:120px">${p.t==='tieu'?`<select data-pi="${i}" data-pk="gr" style="width:52px;min-height:0;padding:4px"><option ${grOf(p)==='A'?'selected':''}>A</option><option ${grOf(p)==='B'?'selected':''}>B</option><option value="N" ${grOf(p)==='N'?'selected':''}>Nải</option></select>`:''}<select data-pi="${i}" data-pk="u" style="width:62px;min-height:0;padding:4px"><option ${p.u==='kg'?'selected':''}>kg</option><option ${p.u==='gói'?'selected':''}>gói</option><option ${p.u==='quả'?'selected':''}>quả</option></select><select data-pi="${i}" data-pk="xg" title="Nhóm xuất hàng" style="width:96px;min-height:0;padding:4px">${XG.map(([g])=>`<option value="${g}" ${xgOf(p)===g?'selected':''}>${esc(XGN[g])}</option>`).join('')}</select><input data-pi="${i}" data-pk="kg" value="${String(p.kg).replace('.',',')}" style="width:58px" title="kg/ĐVT" inputmode="decimal"><input data-pi="${i}" data-pk="bb" value="${p.bb?fm(p.bb):''}" placeholder="túi tem" style="width:64px" inputmode="decimal"><input data-pi="${i}" data-pk="note" value="${esc(p.note||'')}" placeholder="ghi chú quy cách" style="width:120px"><label class="tiny"><input type="checkbox" data-pi="${i}" data-pk="active" ${p.active!==false?'checked':''} style="width:16px;height:16px;min-height:0"> dùng</label></div>`).join('')}</div>
   <div class="grid2"><input id="pN" placeholder="Tên sản phẩm mới"><button class="btn" id="pAdd2">＋ Thêm</button></div>
   <div class="sec">Danh mục khách xưởng chuối</div><div class="tiny muted" style="margin:0 4px 6px">Khách dùng trong ⓪ Kế hoạch (nhập theo khách) và ④ Xuất hàng (hiện tên từng khách). Chủ yếu là các bếp trường.</div>
   <input id="kSrch" placeholder="🔍 Tìm khách…" style="margin-bottom:6px" value="${esc(S.ui.kSrch||'')}">
   ${(c.khs||[]).map((k,i)=>(S.ui.kSrch&&!noAcc(k.name).includes(noAcc(S.ui.kSrch)))?'':`<div class="group" style="margin-bottom:8px;${k.off?'opacity:.55':''}"><div class="row" style="flex-wrap:wrap;gap:4px;background:var(--sunk)"><input data-ki="${i}" data-kk="name" value="${esc(k.name)}" style="flex:1 1 100%;font-weight:700"><select data-ki="${i}" data-kk="g" style="width:110px;min-height:0;padding:4px">${KHG.map(([v,l])=>`<option value="${v}" ${k.g===v?'selected':''}>${l}</option>`).join('')}</select><label class="tiny" style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-ki="${i}" data-kk="off" ${k.off?'checked':''} style="width:18px;height:18px;min-height:0;margin:0"> ngừng</label></div>
    ${(k.ps||[]).map((x,j)=>{const P=prodOf(x.p);return `<div class="row" style="gap:6px"><select data-kpi="${i}|${j}" data-kpk="p" style="flex:1;min-height:0;padding:4px">${prods().map(p=>`<option value="${p.id}" ${x.p===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select><select data-kpi="${i}|${j}" data-kpk="u" style="width:78px;min-height:0;padding:4px"><option value="kg" ${x.u!=='u'?'selected':''}>kg</option>${P.u&&P.u!=='kg'?`<option value="u" ${x.u==='u'?'selected':''}>${esc(P.u)}</option>`:''}</select>${P.u&&P.u!=='kg'?`<input data-kpi="${i}|${j}" data-kpk="g" value="${esc(x.g||'')}" inputmode="numeric" placeholder="${fm(P.kg*1000)}" title="Cỡ quả của khách này (gam / ${esc(P.u)}) – để trống = ${fm(P.kg*1000)} g" style="width:58px;min-height:0;padding:4px;text-align:right"><span class="tiny muted">g/${esc(P.u)}</span>`:''}<button class="lnk" data-kpdel="${i}|${j}" style="color:var(--bad)">✕</button></div>`}).join('')}
    <div class="row tap" data-kpadd="${i}" style="color:var(--accent);font-weight:700">＋ Thêm mã cho khách</div></div>`).join('')||'<div class="empty">Chưa có khách – bấm Thêm khách.</div>'}
   <div class="grid2"><input id="kN" placeholder="Tên khách mới (VD Bếp trường TH …)"><button class="btn" id="kAdd">＋ Thêm khách</button></div>
   ${isAdmin()?`<label class="f" style="margin-top:12px"><span class="lab">Tài khoản mở thẳng Xưởng chuối (họ tên, cách nhau dấu phẩy)</span><input id="cU" value="${esc((c.users||[]).join(', '))}"></label>
   <label class="f"><span class="lab">Người duyệt lệnh rút / siết (họ tên, cách nhau dấu phẩy)</span><input id="cAp" value="${esc((c.approvers||[]).join(', '))}"></label>`:''}
   <button class="btn block pri" id="cSave">Lưu cài đặt</button>`;
  const collect=()=>{const c2=JSON.parse(JSON.stringify(c));c2.rl=[...new Set($('#cR').value.split(/[,; ]+/).map(x=>Math.round(num(x))).filter(x=>x>0))];if(!c2.rl.length)c2.rl=[2,4,5,6];c2.rooms=Math.max(...c2.rl);c2.v132=1;c2.dm={rate:num($('#cRate').value),khac:num($('#cKh').value),naiY:num($('#cNaiY').value)||100,boc:num($('#cBoc').value)||80000,bocNX:num($('#cpBoc').value)||1020000,lai:num($('#cpLai').value),dau:{},vt:{}};$$('[data-cpd]').forEach(e=>c2.dm.dau[e.dataset.cpd]=num(e.value));$$('[data-cpv]').forEach(e=>c2.dm.vt[e.dataset.cpv]=num(e.value));if($('#cU')){c2.users=$('#cU').value.split(',').map(s=>s.trim()).filter(Boolean);c2.approvers=$('#cAp').value.split(',').map(s=>s.trim()).filter(Boolean)}c2.v122=1;c2.v125=1;c2.v134=1;c2.v141=1;c2.v142=1;c2.v152=1;c2.prods=JSON.parse(JSON.stringify(c.prods||[]));const cp=$('#cCap').value.split(',').map(x=>num(x));c2.caps={};c2.rl.forEach((r,i)=>{c2.caps[r]=cp[i]||5000});
    for(const t of Object.keys(c2.types)){c2.types[t].days=Math.max(1,Math.round(num($(`[data-td="${t}"]`).value))||c2.types[t].days);c2.types[t].cong100=num($(`[data-tc="${t}"]`).value);c2.types[t].yield=num($(`[data-ty="${t}"]`).value);c2.types[t].thung=num($(`[data-tt="${t}"]`).value)||thungOf(t);c2.types[t].ram=Math.max(1,Math.round(num($(`[data-tr="${t}"]`).value))||3);c2.types[t].kho=Math.round(num($(`[data-tk2="${t}"]`).value))||0;const mk={};$(`[data-tm="${t}"]`).value.split(',').forEach(x=>{const m=x.split(':');const n=Math.round(num(m[0]));if(n&&m[1])mk[n]=m.slice(1).join(':').trim()});c2.types[t].marks=mk}
    $$('[data-pi]').forEach(el=>{const p=c2.prods[+el.dataset.pi],k=el.dataset.pk;if(k==='active')p.active=el.checked;else if(k==='kg')p.kg=num(el.value)||1;else if(k==='bb')p.bb=num(el.value);else p[k]=el.value});c2.khs=JSON.parse(JSON.stringify(c.khs||[]));$$('[data-kpi]').forEach(el=>{const [i,j]=el.dataset.kpi.split('|').map(Number);const x=c2.khs[i].ps[j];x[el.dataset.kpk]=el.value});$$('[data-ki]').forEach(el=>{const k=c2.khs[+el.dataset.ki],f=el.dataset.kk;if(f==='off')k.off=el.checked;else k[f]=f==='name'?el.value.trim():el.value});c2.khs=c2.khs.filter(k=>k.name);c2.v162=1;c2.v163=1;return c2};
  const save=async(c2,m)=>{const all=JSON.parse(JSON.stringify(cfg()));all.ch=c2;try{await cfgPut(all);S.cfg=all;toast(m||'✓ Đã lưu');render()}catch(e){toast('Chưa lưu được')}};
  $('#cSave').onclick=()=>save(collect());
  {const ks=$('#kSrch');if(ks)ks.oninput=()=>{S.ui.kSrch=ks.value;clearTimeout(S.ui.kT);S.ui.kT=setTimeout(()=>{render();const e=$('#kSrch');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length)}},350)}}
  $$('[data-kpadd]').forEach(b=>b.onclick=()=>{const c2=collect();c2.khs[+b.dataset.kpadd].ps.push({p:prods()[0].id,u:'kg'});save(c2,'✓ Đã thêm mã – chọn mã và đơn vị')});
  $$('[data-kpdel]').forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.kpdel.split('|').map(Number);const c2=collect();c2.khs[i].ps.splice(j,1);save(c2,'✓ Đã bỏ mã')});
  $('#kAdd').onclick=()=>{const n=$('#kN').value.trim();if(!n)return toast('Gõ tên khách');const c2=collect();if(c2.khs.some(k=>noAcc(k.name)===noAcc(n)))return toast('Đã có khách này');c2.khs.push({id:'k'+Date.now().toString(36),name:n,g:/bánh/i.test(n)?'banh':/trường|truong|bếp|bep|marie|mầm non|tiểu học/i.test(n)?'bep':/aeon|win|go |siêu thị|mart/i.test(n)?'sieuthi':/nhà hàng|restaurant/i.test(n)?'nhahang':'khac',ps:[{p:(prods().find(p=>p.khOnly)||{}).id||'',u:'u'}]});save(c2,'✓ Đã thêm khách '+n)};
  $('#pAdd2').onclick=()=>{const n=$('#pN').value.trim();if(!n)return toast('Gõ tên sản phẩm');const c2=collect();c2.prods.push({id:'p'+Date.now().toString(36),t:Object.keys(c2.types)[0],name:n,u:'kg',kg:1});save(c2,'✓ Đã thêm '+n)}}

/* ---- Quản lý: giá thành xưởng chuối ---- */
function costsCh(from,to,C0){const C=C0||calcCh(),c=chc(),gc=cfg().gioCong||8;const L=liveLogs().filter(l=>isCh(l)&&l.date>=from&&l.date<=to);const R={};
  const G=(t,g)=>{const k=t+(g?'|'+g:'');return R[k]||(R[k]={t,g:g||'',kgIn:0,kgOk:0,hong:0,nvl:0,miss:0,h:0,outs:new Map(),bb:0,bc:new Set()})};const BC=(X,t)=>{const b=C.bat.get(t.b);if(b)X.bc.add(b.code+' (P'+b.room+')')};let hc=0;
  for(const l of L){if(l.kind==='cnx'||l.kind==='cxuat'){hc+=HC(l);continue}
    if(l.kind==='cloc'&&l.src==='kho1'){const x=G(l.loai,'N');x.h+=HC(l);x.kgIn+=num(l.kgIn);x.kgOk+=num(l.kgOk);x.hong+=num(l.hong);for(const t of l.gtk||[]){const lo=C.lotById.get(t.id);x.bc.add('lô '+(t.lot||(lo&&lo.lot)||'?'));if(!lo||lo.price==null)x.miss+=num(t.kg);else x.nvl+=num(t.kg)*lo.price}for(const o of l.outs||[])x.outs.set(o.p,(x.outs.get(o.p)||0)+num(o.q));continue}
    if(!AB(l.loai)){const x=G(l.loai);x.h+=HC(l);
      if(l.kind==='cloc'){x.kgIn+=num(l.kgIn);x.kgOk+=num(l.kgOk);x.hong+=num(l.hong);for(const t of l.takes||[]){BC(x,t);const b=C.bat.get(t.b),uc=b&&unitCost(b);if(uc==null)x.miss+=num(t.kg);else x.nvl+=num(t.kg)*uc}for(const o of l.outs||[])x.outs.set(o.p,(x.outs.get(o.p)||0)+num(o.q))}continue}
    const XA=G(l.loai,'A'),XB=G(l.loai,'B');
    if(l.kind==='cvu'){const b=C.bat.get(l.id),fa=b&&b.kg?b.kgA/b.kg:1;XA.h+=HC(l)*fa;XB.h+=HC(l)*(1-fa);continue}
    if(l.kind==='cloc'){let fa=fracA(l);const kin=num(l.kgIn);
      for(const t of l.takes||[]){const b=C.bat.get(t.b),kg=num(t.kg),f=fa==null?(b&&b.kg?b.kgA/b.kg:1):fa;
        for(const [X,g,w] of [[XA,'A',f],[XB,'B',1-f]]){if(!w)continue;BC(X,t);const uc=b&&ucGr(b,g);if(uc==null)X.miss+=kg*w;else X.nvl+=kg*w*uc}}
      const f0=fa==null?1:fa;XA.kgIn+=kin*f0;XB.kgIn+=kin*(1-f0);XA.hong+=num(l.hong)*f0;XB.hong+=num(l.hong)*(1-f0);XA.h+=HC(l)*f0;XB.h+=HC(l)*(1-f0);
      for(const o of l.outs||[]){const p=prodOf(o.p),X=grOf(p)==='B'?XB:XA;X.kgOk+=num(o.kg)||num(o.q)*(p.kg||1);X.outs.set(o.p,(X.outs.get(o.p)||0)+num(o.q))}}}
  const tot=Object.values(R).reduce((s,x)=>s+x.kgOk,0);
  for(const x of Object.values(R)){x.h+=tot?hc*x.kgOk/tot:0;x.cong=x.h/gc;x.lab=x.cong*(c.dm.rate||0);x.oth=x.kgOk*(c.dm.khac||0);x.outs.forEach((q,p)=>x.bb+=q*(prodOf(p).bb||0));x.tot=x.nvl+x.lab+x.oth+x.bb;x.perKg=x.kgOk?(x.nvl+x.lab+x.oth)/x.kgOk:0;
    const c1=(c.types[x.t]||{}).cong100;x.dmCong=c1?x.kgOk*c1/100:null}
  const bats=[...C.bat.values()].filter(b=>b.outs.some(o=>o.date>=from&&o.date<=to)||(b.date>=from&&b.date<=to)).sort((a,b)=>a.date.localeCompare(b.date));
  return {rows:Object.values(R).filter(x=>x.kgIn||x.kgOk||x.nvl),bats}}
function viewGTCh(v){const to=S.ui.gtTo||today(),from=S.ui.gtFrom||today().slice(0,8)+'01';const X=costsCh(from,to);
  const card=x=>`<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between"><b style="font-size:17px">${esc(tName(x.t))}${gL(x.g)}</b><span class="tiny muted">lấy ${fm(x.kgIn)} kg → đạt ${fm(x.kgOk)} kg</span></div>
    <table class="gt"><tr><td>Tỷ lệ đạt / hỏng</td><td>${x.kgIn?fm(x.kgOk/x.kgIn*100,1)+'% / '+fm(x.hong/x.kgIn*100,1)+'%':'—'}</td></tr><tr><td>Nhân công (công)</td><td>${fm(x.cong,1)}${x.dmCong!=null?' · ĐM '+fm(x.dmCong,1):''}</td></tr></table>
    <table class="gt"><tr><td>Chuối xanh${x.miss?` <span class="chip r">${fm(x.miss)} kg chưa có giá</span>`:''}</td><td>${fm(x.nvl)}</td></tr><tr><td>Nhân công ${fm(x.h)} giờ</td><td>${fm(x.lab)}</td></tr><tr><td>Chi phí khác (định mức)</td><td>${fm(x.oth)}</td></tr><tr><td>Túi, tem</td><td>${fm(x.bb)}</td></tr><tr><td><b>Tổng</b></td><td><b>${fm(x.tot)}</b></td></tr><tr><td><b>Giá / kg đạt (chưa túi tem)</b></td><td><b>${x.kgOk?fm(x.perKg):'—'}</b></td></tr>
    ${[...x.outs.entries()].map(([p,q])=>{const P=prodOf(p);return `<tr><td>${esc(P.name)} · ${qU(P,q)}</td><td><b>${fm(x.perKg*(P.kg||1)+(P.bb||0))}</b> đ/${esc(P.u)}</td></tr>`}).join('')}</table></div>`;
  const bt=X.bats.map(b=>`<tr><td>${esc(b.code)} P${b.room}<br><span class="tiny muted">${esc(tName(b.loai))} · ${dmy(b.date)}${AB(b.loai)?' · A '+fm(b.kgA)+'/B '+fm(b.kgB):''}</span></td><td>${fm(b.kg)}</td><td>${fm(b.took)}</td><td>${fm(b.ok)}</td><td>${fm(b.hong)}</td><td>${b.took?fm(b.ok/b.took*100,1)+'%':'—'}</td></tr>`).join('');
  /* v151: xem theo ngày giống app Nhà máy – chọn loại chuối, Cả kỳ / Từng ngày, bấm ngày mở chi tiết */
  const rk=x=>x.t+(x.g?'|'+x.g:''),gm=S.ui.gtcM||'ngay',XR=X.rows.filter(x=>!S.ui.gtcP||rk(x)===S.ui.gtcP);
  const spTxt=x=>[...x.outs.entries()].map(([p,q])=>{const P=prodOf(p);return `<span>${esc(P.name)} <b>${fm(x.perKg*(P.kg||1)+(P.bb||0))}</b>/${esc(P.u)}</span>`}).join('');
  const days=[];for(let d=to;d>=from;d=addDays(d,-1))days.push(d);
  let byDay=null;if(gm==='ngay'&&XR.length){const C0=calcCh();byDay=new Map(days.map(d=>[d,costsCh(d,d,C0).rows]))}
  const dayTbl=x0=>{const k0=rk(x0),rows=days.map(d=>({d,x:(byDay.get(d)||[]).find(y=>rk(y)===k0)})).filter(r=>r.x&&(r.x.kgIn||r.x.kgOk));
    return `<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:17px">${esc(tName(x0.t))}${gL(x0.g)}</b><span class="tiny muted" style="text-align:right">${rows.length} ngày có lọc · cả kỳ ${x0.kgOk?fm(x0.perKg)+' đ/kg':'—'}</span></div>
     <table class="gt gtd"><tr><th>Ngày</th><th>Đạt kg</th><th>TL đạt</th><th>Đ/kg</th><th>Đ/SP</th></tr>
     ${rows.map(({d,x})=>{const k=k0+'#'+d,op=S.ui.gtcDay===k,hi=x.kgOk&&x0.kgOk&&x.perKg>x0.perKg*1.05;return `<tr data-gcd="${k}" style="cursor:pointer${op?';background:var(--tint,#eaf2f9)':''}"><td><b>${op?'▾':'▸'} ${d.slice(8,10)}/${d.slice(5,7)}</b></td><td>${fm(x.kgOk)}</td><td>${x.kgIn?fm(x.kgOk/x.kgIn*100,1)+'%':'—'}</td><td><b${hi?' style="color:var(--bad)"':''}>${x.kgOk?fm(x.perKg):'—'}</b>${x.miss?'<div class="tiny" style="color:var(--bad)">thiếu giá</div>':''}</td><td class="gpk">${spTxt(x)}</td></tr>${op?`<tr><td colspan="5" style="padding:0"><div class="tiny muted" style="padding:6px 4px 0;white-space:normal">Lấy ra lọc ${fm(x.kgIn)} kg → đạt ${fm(x.kgOk)} kg · hỏng ${fm(x.hong)} kg${x.bc.size?' · mẻ '+esc([...x.bc].join(', ')):''}</div>${card(x)}</td></tr>`:''}`}).join('')||'<tr><td colspan="5" class="muted">Không có phiếu lọc trong kỳ.</td></tr>'}
     <tr class="tot"><td><b>Cả kỳ</b></td><td><b>${fm(x0.kgOk)}</b></td><td><b>${x0.kgIn?fm(x0.kgOk/x0.kgIn*100,1)+'%':'—'}</b></td><td><b>${x0.kgOk?fm(x0.perKg):'—'}</b></td><td class="gpk"><b>${spTxt(x0)}</b></td></tr></table></div>`};
  v.innerHTML=`<style>.gtd>tbody>tr>td,.gtd>tbody>tr>th{white-space:nowrap;padding-left:4px;padding-right:4px;font-size:14px}.gtd>tbody>tr>th{font-size:10.5px}.gtd .card{margin:6px 0!important;box-shadow:none;border:1px solid var(--line)}.gtd .card td{white-space:normal}.gtd td.gpk{font-size:12.5px;line-height:1.45;white-space:normal}.gtd .gpk span{display:block;white-space:normal;font-size:12px}.gtd .gpk b{white-space:nowrap}</style>
   <h1 class="big">Giá thành xưởng chuối</h1><div class="grid2"><label class="f"><span class="lab">Từ ngày</span><input type="date" id="gF" value="${from}"></label><label class="f"><span class="lab">Đến ngày</span><input type="date" id="gT" value="${to}"></label></div>
   <div class="grid2" style="margin:4px 0 10px"><label class="f"><span class="lab">Loại chuối</span><select id="gcP"><option value="">Tất cả loại</option>${X.rows.map(x=>`<option value="${rk(x)}"${S.ui.gtcP===rk(x)?' selected':''}>${esc(tName(x.t))}${gL(x.g)}</option>`).join('')}</select></label>
   <label class="f"><span class="lab">Xem</span><div class="opt" style="margin:0">${[['ky','Cả kỳ'],['ngay','Từng ngày']].map(([k,l])=>`<button class="${gm===k?'on':''}" data-gcm="${k}">${l}</button>`).join('')}</div></label></div>
   ${XR.length?(gm==='ky'?XR.map(card).join(''):XR.map(dayTbl).join('')+'<div class="tiny muted" style="margin:-4px 0 10px">Bấm vào một ngày để xem kg lấy ra, mẻ ủ và từng khoản chi phí. Giá/kg tô đỏ: cao hơn cả kỳ trên 5%. Chỉ hiện ngày có phiếu lọc.</div>'):'<div class="empty">Không có phiếu lọc trong kỳ.</div>'}
   <div class="tiny muted" style="margin:4px 0 10px">Chuối xanh tính theo kg lấy ra lọc × giá lô xanh trong mẻ (giá lô đã gồm chi phí nhập). Chuối tiêu tách loại A/B: phần lấy ra chia A/B theo kg hàng đạt từng loại, hàng A tính giá xanh A, hàng B tính giá xanh B. Công theo giờ thực tế (tăng ca × ${fm(otK(),2)}); công nhập + xuất chia theo kg đạt. Kết quả lọc chung nhiều mẻ được chia về từng mẻ theo kg lấy ra.</div>
   ${bt?`<div class="sec">Theo mẻ ủ</div><div class="card"><table class="gt"><tr><th>Mẻ</th><th>Vào</th><th>Lấy</th><th>Đạt</th><th>Hỏng</th><th>TL đạt</th></tr>${bt}</table></div>`:''}
   ${X.rows.length||bt?'<button class="btn block" id="gX" style="margin-top:10px">⬇ Xuất Excel</button>':''}`;
  $('#gcP').onchange=e=>{S.ui.gtcP=e.target.value;render()};$$('[data-gcm]').forEach(b=>b.onclick=()=>{S.ui.gtcM=b.dataset.gcm;render()});
  $$('[data-gcd]').forEach(r=>r.onclick=()=>{S.ui.gtcDay=S.ui.gtcDay===r.dataset.gcd?null:r.dataset.gcd;render()});
  $('#gF').onchange=e=>{S.ui.gtFrom=e.target.value;render()};$('#gT').onchange=e=>{S.ui.gtTo=e.target.value;render()};
  const gx=$('#gX');if(gx)gx.onclick=()=>{if(!window.XLSX)return toast('Chưa tải được thư viện Excel – thử lại');const wb=XLSX.utils.book_new();
    const a=[['Loại chuối','Kg lấy ra lọc','Kg đạt','Kg hỏng','Tỷ lệ đạt %','Giờ công','Công','ĐM công','CP chuối xanh','Kg chưa có giá','CP nhân công','CP khác','Túi tem','Tổng CP','Giá/kg đạt']];
    for(const x of X.rows)a.push([tName(x.t)+gL(x.g),r3(x.kgIn),r3(x.kgOk),r3(x.hong),x.kgIn?r3(x.kgOk/x.kgIn*100):'',r3(x.h),r3(x.cong),x.dmCong!=null?r3(x.dmCong):'',Math.round(x.nvl),r3(x.miss),Math.round(x.lab),Math.round(x.oth),Math.round(x.bb),Math.round(x.tot),Math.round(x.perKg)]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(a),'Giá thành chuối');
    {const C0=calcCh(),dd=[['Ngày','Loại chuối','Kg lấy ra lọc','Kg đạt','Kg hỏng','Tỷ lệ đạt %','Giờ công','CP chuối xanh','Kg chưa có giá','CP nhân công','CP khác','Túi tem','Tổng CP','Giá/kg đạt','Mẻ']];for(let d=from;d<=to;d=addDays(d,1))for(const x of costsCh(d,d,C0).rows)if(x.kgIn||x.kgOk)dd.push([d,tName(x.t)+gL(x.g),r3(x.kgIn),r3(x.kgOk),r3(x.hong),x.kgIn?r3(x.kgOk/x.kgIn*100):'',r3(x.h),Math.round(x.nvl),r3(x.miss),Math.round(x.lab),Math.round(x.oth),Math.round(x.bb),Math.round(x.tot),Math.round(x.perKg),[...x.bc].join(', ')]);XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(dd),'Theo ngày')}
    const b=[['Mẻ','Kho ủ','Loại','Ngày vào','Kg vào','Đã lấy','Còn','Kg đạt (chia)','Kg hỏng (chia)','TL đạt %','Lô xanh']];
    for(const x of X.bats)b.push([x.code,x.room,tName(x.loai),x.date,r3(x.kg),r3(x.took),r3(x.left),r3(x.ok),r3(x.hong),x.took?r3(x.ok/x.took*100):'',x.src.map(s=>s.lot+' '+s.kg).join('; ')]);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(b),'Mẻ ủ');
    const c=[['Ngày','Công đoạn','Chi tiết','Số người','Tổng giờ','Người TC','Giờ TC','Người nhập','Ghi chú']];
    for(const l of liveLogs().filter(l=>isCh(l)&&l.date>=from&&l.date<=to).sort((p,q)=>p.date.localeCompare(q.date)))c.push([l.date,KIND[l.kind].n,logSumCh(l).replace(/<[^>]+>/g,''),num(l.people),r3(HW(l)),num(l.pot),r3(HO(l)),nameOf(l.by),l.note||'']);
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(c),'Phiếu');XLSX.writeFile(wb,`Gia thanh xuong chuoi ${from} den ${to}.xlsx`)}}

/* ---------------- KẾT NỐI ---------------- */
async function loadNames(){if(!S.user)return;const ids=[...new Set(S.logs.map(l=>l.by).concat(S.uid,...S.logs.flatMap(l=>(l.edits||[]).map(e=>e.by))))].filter(i=>i&&!(i in S.names));if(!ids.length)return;try{const ps=await S.user.profiles(ids);ids.forEach(i=>S.names[i]=(ps[i]&&ps[i].name)||'');soon()}catch(e){}}
let rT;const soon=()=>{clearTimeout(rT);rT=setTimeout(()=>{const a=document.activeElement;if(S.form||(a&&a.closest&&a.closest('#view')&&/INPUT|SELECT|TEXTAREA/.test(a.tagName))||!$('#sheet').hidden){S._pend=true;return}render()},150)};
document.addEventListener('focusout',()=>setTimeout(()=>{if(S._pend&&!S.form&&$('#sheet').hidden){S._pend=false;render()}},60));
async function init(){render();let c=window.claude;for(let i=0;i<60&&!(c&&c.use);i++){await new Promise(r=>setTimeout(r,100));c=window.claude}
  if(!(c&&c.use)){$('#view').innerHTML='<div class="alert r">Không kết nối được máy chủ dữ liệu.</div>';return}
  const [db,user]=await Promise.all([c.use('db'),c.use('user')]);if(!db){$('#view').innerHTML='<div class="alert r">Không kết nối được máy chủ dữ liệu. Kiểm tra mạng rồi tải lại.</div>';return}
  S.db=db;S.user=user;S.uid=await user.id();S.owner=await user.isOwner();
  db.doc('staff/'+S.uid).onSnapshot(s=>{S.staff=s.exists?s.data():null;soon()});
  db.doc('mcfg/main').onSnapshot(s=>{const d=s.exists?s.data():null;S.cfgLoaded=true;if(S.cfgW&&Date.now()-S.cfgWt<90000&&!(d&&(+d._w||0)>=S.cfgW))return;S.cfg=d;soon()});
  db.collection('mlog').onSnapshot(q=>{const L=[],P={},Q=[];for(const d of q.docs){const x=Object.assign({id:d.id},d.data());if(x.kind==='cplan')P[x.date]=x;else if(x.kind==='creq')Q.push(x);else L.push(x)}S.logs=L;S.plans=P;S.reqs=Q;loadNames();soon()});
  try{const p=await user.profiles([S.uid]);S.names[S.uid]=p[S.uid]&&p[S.uid].name||''}catch(e){}
  setTimeout(()=>{S.ready=true;render();/* v161: chỉ owner nâng cấu hình, và chỉ khi đã tải xong bản trên máy chủ (trước đây cấu hình chưa tải kịp bị ghi đè bằng mặc định) */const upOk=S.owner&&S.cfgLoaded&&S.cfg&&S.cfg.items;if(upOk&&!(S.cfg.v>=2)){const c=upgradeCfg(S.cfg);db.doc('mcfg/main').set(c).then(()=>{S.cfg=c;render()}).catch(()=>{})}else if(upOk&&S.cfg.v===4){const u=upgrade5(S.cfg);db.doc('mcfg/main').update(u).then(()=>{Object.assign(S.cfg,u);render()}).catch(()=>{})}else if(upOk&&S.cfg.v===3){const u=upgrade4(S.cfg);db.doc('mcfg/main').update(u).then(()=>{Object.assign(S.cfg,u);render()}).catch(()=>{})}else if(upOk&&S.cfg.v===2){const u=upgrade3(S.cfg);db.doc('mcfg/main').update(u).then(()=>{Object.assign(S.cfg,u);render()}).catch(()=>{})}},300);
  window.addEventListener('viba-sync',()=>{if(!S.form)soon()})}
/* v116: nâng cấu hình v1 → v2 (nguyên liệu gộp, 15 thành phẩm, NCC theo file, 3 xe); giữ định mức Quản lý đã sửa */
/* v129: thêm Củ sen, Củ từ, quy cách Ớt 100g/1kg, Sắn 1kg, Dâu tây 1kg – giữ nguyên dữ liệu đã sửa */
/* v139: vận chuyển nhà máy → kho 1.000 đ/kg cho mọi mặt hàng (người dùng chốt 12/11) */
/* v143: khấu hao TSCĐ 500 đ/kg cho mọi mặt hàng (người dùng chốt 12/11) */
function upgrade5(c){const its=JSON.parse(JSON.stringify(c.items||[]));for(const x of its){x.dm=x.dm||{};x.dm.kh=500}return {v:5,items:its}}
function upgrade4(c){const its=JSON.parse(JSON.stringify(c.items||[]));for(const x of its){x.dm=x.dm||{};x.dm.thung=1000;x.dm.kh=500}return {v:5,items:its}}
function upgrade3(c){const nv=JSON.parse(JSON.stringify(c.nvls||[])),its=JSON.parse(JSON.stringify(c.items||[]));
  for(const n of DEFAULT_CFG.nvls)if(!nv.some(x=>x.id===n.id))nv.push(JSON.parse(JSON.stringify(n)));
  for(const d of DEFAULT_CFG.items){const x=its.find(i=>i.id===d.id);if(!x){its.push(JSON.parse(JSON.stringify(d)));continue}
    const have=new Set((x.packs||[]).map(p=>gOf(p[0],p[1])));x.packs=x.packs||[];for(const p of d.packs)if(!have.has(gOf(p[0],p[1])))x.packs.push(p)}
  for(const x of its){x.dm=x.dm||{};x.dm.thung=1000;x.dm.kh=500}return {v:5,nvls:nv,items:its}}
function upgradeCfg(old){const c=JSON.parse(JSON.stringify(DEFAULT_CFG));if(!old)return c;
  const map={mia:'mia',dua:'duam',ksq:'ksq',kmo:'kmo',sau:'sau'};
  for(const o of old.items||[]){const n=c.items.find(i=>i.id===map[o.id]);if(n&&o.dmAt){n.dm=Object.assign({},n.dm,o.dm);n.dmAt=o.dmAt;n.dmBy=o.dmBy}}
  if(old.gioCong)c.gioCong=old.gioCong;
  for(const x of old.xe||[])if(!c.xe.includes(x))c.xe.push(x);
  return c}
window.__sx={S,calc,costs,num,gOf,packLabel,DEFAULT_CFG,calcCh,costsCh,CH0,schedule,planKg,grOf,locPlan,carryOf,sugFor};
init();
})();
