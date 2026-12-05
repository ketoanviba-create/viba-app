/* VIBA ONE – app mới chạy trên lõi dữ liệu Supabase (schema "one"). Bản 0.1 (05/12/2026). */
(function () {
'use strict';
var C = window.ONE_CFG, ST = { sub: null, name: '', page: 'home', docTab: 'all', docType: '', sel: null, cache: {} };
var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
var money = function (n) { n = Number(n || 0); return n.toLocaleString('vi-VN', { maximumFractionDigits: 0 }); };
var qty = function (n) { return Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 3 }); };
var dmy = function (d) { if (!d) return ''; var p = String(d).slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
var hm = function (t) { if (!t) return ''; var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ' ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2); };

/* ---------- 1. Kết nối dữ liệu (chuẩn Supabase REST) ---------- */
function hdr(extra) {
  var h = { apikey: C.key, Authorization: 'Bearer ' + (C.dev ? 'dev:' + ST.sub : ST.token), 'Accept-Profile': 'one', 'Content-Profile': 'one', 'Content-Type': 'application/json', Prefer: 'return=representation' };
  for (var k in extra || {}) h[k] = extra[k];
  return h;
}
function call(method, path, body, again) {
  var go1 = function () { return fetch(C.url + '/rest/v1/' + path, { method: method, headers: hdr(), body: body == null ? undefined : JSON.stringify(body) }); };
  var pre = (!C.dev && ST.exp && Date.now() > ST.exp - 120000) ? getTicket() : Promise.resolve();
  return pre.then(go1).then(function (r) {
    if (r.status === 401 && !C.dev && !again) return getTicket().then(function () { return call(method, path, body, true); });
    return r.text().then(function (t) { var j = t ? JSON.parse(t) : null; if (!r.ok) throw new Error(errText((j && j.message) || t)); return j; });
  });
}
/* Bản thật: dùng lại đăng nhập của app VIBA hiện tại (cùng trang), máy chủ cấp vé Supabase 1 giờ (op sbTok) */
function vibaTok() { try { return localStorage.getItem('viba.token') || ''; } catch (e) { return ''; } }
function getTicket() {
  var tok = vibaTok(); if (!tok || !window.VIBA_API) return Promise.reject(new Error('NOLOGIN'));
  return fetch(window.VIBA_API, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ api: 1, tok: tok, op: 'sbTok', a: {} }) })
    .then(function (r) { return r.json(); }).then(function (o) {
      if (!o.ok) { if (/^AUTH:/.test(o.error || '')) throw new Error('NOLOGIN'); throw new Error(o.error || 'Máy chủ không cấp vé'); }
      var k = o.r; if (!k || k.off || !k.tok) throw new Error('Máy chủ chưa bật kết nối Supabase');
      C.url = k.url; C.key = k.key; ST.token = k.tok; ST.exp = k.exp ? +k.exp : Date.now() + 3300000;
      var pl = JSON.parse(decodeURIComponent(escape(atob(k.tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))));
      ST.sub = pl.sub; return k;
    });
}
var api = {
  get: function (t, q) { return call('GET', t + (q ? '?' + q : '')); },
  ins: function (t, rows) { return call('POST', t, rows); },
  upd: function (t, f, patch) { return call('PATCH', t + '?' + f, patch); },
  rpc: function (fn, args) { return call('POST', 'rpc/' + fn, args || {}); }
};
// Đổi lỗi máy chủ sang lời dễ hiểu
function errText(m) {
  m = String(m || 'Lỗi không rõ');
  if (/row-level security|permission denied/i.test(m)) return 'Anh/chị không có quyền làm việc này (hoặc chứng từ không thuộc đơn vị của mình).';
  if (/line_amt/.test(m)) return 'Thành tiền phải bằng số lượng × đơn giá.';
  if (/jl_one_side/.test(m)) return 'Mỗi dòng bút toán chỉ ghi Nợ hoặc Có, số tiền > 0.';
  var k = m.match(/^([A-Z_]+):\s*(.*)$/); if (k) return k[2];
  return m;
}
function toast(msg, ok) { var d = document.createElement('div'); d.className = 'toast ' + (ok ? 't-ok' : 't-err'); d.textContent = msg; document.body.appendChild(d); setTimeout(function () { d.remove(); }, ok ? 3500 : 7000); }

/* ---------- 2. Danh mục (nạp 1 lần) ---------- */
function loadMaster() {
  return Promise.all([api.get('doc_type', 'order=code'), api.get('unit', 'order=code'), api.get('warehouse', 'order=code'), api.get('party', 'order=name'), api.get('item', 'order=code'), api.get('app_user', 'select=id,name'), api.get('user_role', 'user_id=eq.' + ST.sub), api.get('role_perm'), api.get('account', 'order=code')])
    .then(function (r) {
      var c = ST.cache; c.types = r[0]; c.units = r[1]; c.whs = r[2]; c.parties = r[3]; c.items = r[4]; c.users = {}; r[5].forEach(function (u) { c.users[u.id] = u.name; });
      c.roles = r[6]; c.perm = r[7]; c.accounts = r[8];
      c.myUnits = c.roles.some(function (x) { return !x.unit; }) ? c.units.map(function (u) { return u.code; }) : c.roles.map(function (x) { return x.unit; });
      c.typeName = {}; c.types.forEach(function (t) { c.typeName[t.code] = t.name; });
      c.itemName = {}; c.items.forEach(function (t) { c.itemName[t.code] = t.name; });
    });
}
function can(act, type) {
  var c = ST.cache; var my = c.roles.map(function (r) { return r.role; });
  return c.perm.some(function (p) { return my.indexOf(p.role) >= 0 && p.act === act && (p.doc_type === '*' || p.doc_type === type); });
}
var STL = { draft: ['s-draft', 'Nháp'], submitted: ['s-wait', 'Chờ duyệt'], approved: ['s-ok', 'Đã duyệt'], executed: ['s-sync', 'Đã thực hiện'], cancelled: ['s-cancel', 'Đã huỷ'] };
var st = function (s) { var x = STL[s] || ['s-draft', s]; return '<span class="st ' + x[0] + '">' + x[1] + '</span>'; };

/* ---------- 3. Khung app ---------- */
var MENU = [['Tổng quan', [['home', '🏠 Bảng điều hành'], ['docs', '📄 Chứng từ'], ['new', '＋ Lập phiếu']]],
  ['Kho', [['stock', '🗃️ Tồn kho theo lô'], ['recon', '⚖️ Đối chiếu song song'], ['', '🔎 Truy xuất lô · QC']]],
  ['Bán hàng', [['sales', '🧾 Đơn bán · công nợ'], ['', '🛒 Lên đơn'], ['', '🚚 Giao hàng']]],
  ['Kế toán', [['ledger', '📒 Sổ cái'], ['period', '🔒 Khoá kỳ'], ['audit', '🕘 Nhật ký kiểm toán'], ['', '📊 BCTC · tổng hợp chi nhánh']]],
  ['Hệ thống', [['', '📚 Danh mục'], ['', '🛡️ Kiểm soát CNTT']]]];
function shell(body, crumb) {
  var s = '<div class=app><div class=side><div class=logo><i>VIBA</i>VIBA ONE</div>';
  MENU.forEach(function (g) { s += '<div class=grp>' + g[0] + '</div>'; g[1].forEach(function (m) { s += '<div class="mi ' + (m[0] ? (ST.page === m[0] ? 'on' : '') : 'off') + '" data-go="' + m[0] + '"' + (m[0] ? '' : ' title="Sắp có – đang chuyển dần từ app hiện tại"') + '>' + m[1] + '</div>'; }); });
  s += '</div><div class=scrim id=scrim></div><div class=main><div class=top><span class="btn mob" id=mnu>☰</span><span class=crumb>' + crumb + '</span><span class=pill>🧪 Bản chạy thử riêng – không ảnh hưởng app đang dùng</span><span class=pill>👤 ' + esc(ST.name) + '</span><span class="btn" id=out>' + (C.dev ? 'Đăng xuất' : '↩ App VIBA') + '</span></div><div class=body>' + body + '</div></div>' +
    '<div class=bnav>' + (ST.cache.roles.some(function (x) { return x.role === 'sale' || x.role === 'ship'; }) ? [['home', '🏠', 'Tổng quan'], ['sales', '🧾', 'Đơn bán'], ['docs', '📄', 'Chứng từ'], ['_m', '☰', 'Thêm']] : [['home', '🏠', 'Tổng quan'], ['docs', '📄', 'Chứng từ'], ['new', '＋', 'Lập phiếu'], ['stock', '🗃️', 'Tồn kho'], ['_m', '☰', 'Thêm']]).map(function (b) { return '<span class="' + (ST.page === b[0] ? 'on' : '') + '" data-bn="' + b[0] + '"><i>' + b[1] + '</i>' + b[2] + '</span>'; }).join('') + '</div></div>';
  $('#root').innerHTML = s;
  var side = $('.side'), tg = function () { side.classList.toggle('open'); $('#scrim').classList.toggle('on'); };
  $('#mnu').onclick = tg; $('#scrim').onclick = tg;
  [].forEach.call(document.querySelectorAll('[data-bn]'), function (e) { e.onclick = function () { if (e.dataset.bn === '_m') tg(); else { if (e.dataset.bn === 'docs') ST.sel = null; go(e.dataset.bn); } }; });
  cardTables();
  [].forEach.call(document.querySelectorAll('[data-go]'), function (e) { if (e.dataset.go) e.onclick = function () { go(e.dataset.go); }; });
  $('#out').onclick = function () { if (C.dev) { ST.sub = null; login(); } else location.href = '../index.html'; };
}
function isMob() { return window.matchMedia && matchMedia('(max-width: 760px)').matches; }
// Điện thoại: bảng không có ô nhập → mỗi dòng thành 1 thẻ, mỗi ô có nhãn cột
function cardTables(root) {
  [].forEach.call((root || document).querySelectorAll('table'), function (t) {
    if (t.querySelector('input,select')) { t.classList.add('scr'); return; }
    var hd = t.querySelector('tr'); if (!hd || !hd.querySelector('th')) return;
    var lb = [].map.call(hd.children, function (h) { return h.textContent; });
    t.classList.add('cv');
    [].forEach.call(t.querySelectorAll('tr'), function (tr, i) { if (!i) return; if (tr.querySelector('[colspan]')) { tr.classList.add('tot'); return; } [].forEach.call(tr.children, function (td, j) { td.setAttribute('data-l', lb[j] || ''); }); });
  });
}
function go(p, arg) { ST.page = p; ({ home: home, docs: docs, new: newDoc, stock: stock, recon: recon, sales: sales, ledger: ledger, period: period, audit: audit })[p](arg); }

/* ---------- 4. Đăng nhập ---------- */
function login() { return C.dev ? devLogin() : prodLogin(); }
function prodLogin() {
  $('#root').innerHTML = '<div class=login><h2 style="margin:0 0 6px">VIBA ONE</h2><div class=mut>Đang đăng nhập bằng tài khoản app VIBA…</div></div>';
  getTicket().then(loadMaster).then(function () { ST.name = ST.cache.users[ST.sub] || 'Người dùng'; go('home'); }).catch(function (x) {
    var no = x.message === 'NOLOGIN';
    $('#root').innerHTML = '<div class=login><h2 style="margin:0 0 6px">VIBA ONE</h2><div class=mut style="margin-bottom:14px">' + (no ? 'Anh/chị cần đăng nhập app VIBA trước (cùng trình duyệt này), rồi mở lại trang này.' : 'Không vào được: ' + esc(x.message)) + '</div><a class=btn href="../index.html">↩ Mở app VIBA để đăng nhập</a> <span class=btn id=rt>Thử lại</span></div>';
    $('#rt').onclick = prodLogin;
  });
}
function devLogin() {
  $('#root').innerHTML = '<div class=login><h2 style="margin:0 0 6px">VIBA ONE</h2><div class=mut style="margin-bottom:14px">Bản chạy thử riêng trên lõi dữ liệu mới. Chọn người dùng thử:</div>' +
    C.devUsers.map(function (u) { return '<div class=btn style="display:block;margin:6px 0;text-align:left" data-u="' + u[0] + '">👤 ' + esc(u[1]) + '</div>'; }).join('') + '</div>';
  [].forEach.call(document.querySelectorAll('[data-u]'), function (e) {
    e.onclick = function () { ST.sub = e.dataset.u; ST.name = e.textContent.replace('👤 ', ''); loadMaster().then(function () { go('home'); }).catch(function (x) { toast(x.message); }); };
  });
}

/* ---------- 5. Bảng điều hành ---------- */
function home() {
  api.get('doc', 'order=id.desc&limit=200').then(function (ds) {
    var me = ST.sub;
    var wait = ds.filter(function (d) { return d.status === 'submitted' && d.created_by !== me && can('approve', d.doc_type); });
    var mine = ds.filter(function (d) { return d.status === 'draft' && d.created_by === me; });
    var toPay = ds.filter(function (d) { return d.status === 'approved' && (d.doc_type === 'LCHI' || d.doc_type === 'PCHI') && can('execute', d.doc_type) && d.approved_by !== me; });
    var k = function (a, b, c) { return '<div class=kpi><small>' + a + '</small><b>' + b + '</b><em>' + c + '</em></div>'; };
    var list = function (arr, empty) { return arr.length ? '<table><tr><th>Số / loại</th><th>Đơn vị</th><th class=n>Số tiền</th><th>Người lập</th></tr>' + arr.slice(0, 8).map(function (d) { return '<tr class=rowc data-id="' + d.id + '"><td><b>' + esc(d.no || '(nháp)') + '</b> · ' + esc(ST.cache.typeName[d.doc_type]) + '</td><td>' + d.unit + '</td><td class=n>' + money(d.total) + '</td><td>' + esc(ST.cache.users[d.created_by] || '') + '</td></tr>'; }).join('') + '</table>' : '<div class=empty>' + empty + '</div>'; };
    var work = '<div class=row><div class="card grow"><h3>✅ Chờ tôi duyệt <span class=r>' + wait.length + '</span></h3>' + list(wait, 'Không có phiếu nào chờ anh/chị duyệt.') + '</div><div class="card grow"><h3>💳 Chờ tôi thực hiện chi <span class=r>' + toPay.length + '</span></h3>' + list(toPay, 'Không có lệnh chi nào chờ chi.') + '</div></div>';
    if (ST.cache.roles.some(function (x) { return ['owner', 'ktt', 'ketoan'].indexOf(x.role) >= 0; })) return dash(work);
    shell('<div class=kpis>' + k('Chờ tôi duyệt', wait.length, 'phiếu người khác lập') + k('Nháp của tôi', mine.length, 'chưa gửi') + k('Chờ tôi chi', toPay.length, 'lệnh chi đã duyệt') + k('Đơn vị của tôi', ST.cache.myUnits.join(', '), '') + '</div>' +
      '<div class=row><div class="card grow"><h3>✅ Chờ tôi duyệt</h3>' + list(wait, 'Không có phiếu nào chờ anh/chị duyệt.') + '</div><div class="card grow"><h3>💳 Chờ tôi thực hiện chi</h3>' + list(toPay, 'Không có lệnh chi nào chờ chi.') + '</div><div class="card grow"><h3>📝 Nháp của tôi</h3>' + list(mine, 'Chưa có nháp. Bấm “＋ Lập phiếu”.') + '</div></div>', '<b>Bảng điều hành</b>');
    [].forEach.call(document.querySelectorAll('tr[data-id]'), function (e) { e.onclick = function () { ST.sel = +e.dataset.id; go('docs'); }; });
  }).catch(function (x) { toast(x.message); });
}

/* ---------- 6. Danh sách chứng từ + xem nhanh ---------- */
function docs() {
  api.get('doc', 'order=id.desc&limit=300').then(function (ds) {
    var tabs = [['all', 'Tất cả'], ['draft', 'Nháp'], ['submitted', 'Chờ duyệt'], ['approved', 'Đã duyệt'], ['executed', 'Đã thực hiện'], ['cancelled', 'Đã huỷ']];
    var f = ds.filter(function (d) { return (ST.docTab === 'all' || d.status === ST.docTab) && (!ST.docType || d.doc_type === ST.docType); });
    var cnt = function (s) { return ds.filter(function (d) { return s === 'all' || d.status === s; }).length; };
    var rows = f.map(function (d) { return '<tr class="rowc ' + (ST.sel === d.id ? 'sel' : '') + '" data-id="' + d.id + '"><td><b>' + esc(d.no || '(nháp #' + d.id + ')') + '</b></td><td>' + dmy(d.doc_date) + '</td><td>' + esc(ST.cache.typeName[d.doc_type]) + '</td><td>' + d.unit + '</td><td>' + esc(partyName(d.party_id) || d.note || '') + '</td><td class="n mono">' + money(d.total) + '</td><td>' + st(d.status) + '</td><td>' + esc(ST.cache.users[d.created_by] || '') + '</td></tr>'; }).join('');
    shell('<div class=row><div class="card grow"><div class=fl><span class="btn p" id=bnew>＋ Lập phiếu</span><select class=inp2 id=ftype style="width:auto"><option value="">Loại: tất cả</option>' + ST.cache.types.map(function (t) { return '<option value="' + t.code + '"' + (ST.docType === t.code ? ' selected' : '') + '>' + esc(t.name) + '</option>'; }).join('') + '</select><span class=btn id=brel>⟳ Tải lại</span></div>' +
      '<div class=tabs>' + tabs.map(function (t) { return '<span data-tab="' + t[0] + '" class="' + (ST.docTab === t[0] ? 'on' : '') + '" style="cursor:pointer">' + t[1] + ' ' + cnt(t[0]) + '</span>'; }).join('') + '</div>' +
      (rows ? '<table><tr><th>Số chứng từ</th><th>Ngày</th><th>Loại</th><th>Đơn vị</th><th>Đối tượng / diễn giải</th><th class=n>Số tiền</th><th>Trạng thái</th><th>Người lập</th></tr>' + rows + '</table>' : '<div class=empty>Chưa có chứng từ trong mục này.</div>') +
      '</div><div class=card style="width:440px" id=pv><div class=empty>Chọn một chứng từ để xem.</div></div></div>', 'Tổng quan › <b>Chứng từ</b>');
    $('#bnew').onclick = function () { go('new'); }; $('#brel').onclick = function () { go('docs'); };
    $('#ftype').onchange = function () { ST.docType = this.value; go('docs'); };
    [].forEach.call(document.querySelectorAll('[data-tab]'), function (e) { e.onclick = function () { ST.docTab = e.dataset.tab; go('docs'); }; });
    [].forEach.call(document.querySelectorAll('tr[data-id]'), function (e) { e.onclick = function () { ST.sel = +e.dataset.id; [].forEach.call(document.querySelectorAll('tr.sel'), function (x) { x.classList.remove('sel'); }); e.classList.add('sel'); preview(ST.sel); }; });
    if (ST.sel) preview(ST.sel);
  }).catch(function (x) { toast(x.message); });
}
function partyName(id) { var p = ST.cache.parties.filter(function (x) { return x.id === id; })[0]; return p ? p.name : ''; }
function preview(id) {
  Promise.all([api.get('doc', 'id=eq.' + id), api.get('doc_line', 'doc_id=eq.' + id + '&order=ln'), api.get('stock_move', 'doc_id=eq.' + id), api.get('journal', 'doc_id=eq.' + id)]).then(function (r) {
    var d = r[0][0], ls = r[1], mv = r[2], jn = r[3], me = ST.sub; if (!d) return;
    var t = ST.cache.types.filter(function (x) { return x.code === d.doc_type; })[0] || {};
    var b = [];
    if (d.status === 'draft' && d.created_by === me) { b.push(['submit', 'Gửi duyệt', 'p']); if (!t.needs_approval) b.push(['approve', 'Duyệt', 'g']); b.push(['cancel', 'Huỷ', 'r']); }
    if (d.status === 'submitted') { if (can('approve', d.doc_type) || (t.self_approve && d.created_by === me)) b.push(['approve', '✓ Duyệt', 'g']); if (d.created_by === me || can('approve', d.doc_type)) b.push(['back', 'Trả về nháp', '']); }
    if ((d.status === 'approved' || d.status === 'executed') && t.stock && !mv.length) b.push(['stock', '📦 Ghi kho', 'p']);
    if (d.status === 'approved' && (d.doc_type === 'LCHI' || d.doc_type === 'PCHI') && can('execute', d.doc_type)) b.push(['exec', '💳 Đã chuyển khoản', 'g']);
    if ((d.status === 'approved' || d.status === 'executed') && !jn.length && can('post', '*')) b.push(['post', '📒 Ghi sổ', '']);
    var flow = [['Lập', d.created_at, d.created_by], ['Gửi duyệt', d.submitted_at], ['Duyệt', d.approved_at, d.approved_by], ['Thực hiện', d.executed_at, d.executed_by]];
    $('#pv').innerHTML = '<h3>' + esc(d.no || '(nháp #' + d.id + ')') + ' <span style="margin-left:auto">' + st(d.status) + '</span></h3>' +
      '<div class=frm style="grid-template-columns:1fr 1fr"><div><div class=lbl>Loại</div>' + esc(t.name) + '</div><div><div class=lbl>Đơn vị · kho</div>' + d.unit + (d.wh ? ' · ' + d.wh : '') + (d.wh_to ? ' → ' + d.wh_to : '') + '</div><div><div class=lbl>Ngày</div>' + dmy(d.doc_date) + '</div><div><div class=lbl>Đối tượng</div>' + esc(partyName(d.party_id) || '–') + '</div></div>' +
      (d.note ? '<div class=mut style="margin-top:6px">' + esc(d.note) + '</div>' : '') +
      (ls.length ? '<table style="margin-top:8px"><tr><th>Mặt hàng</th><th>Lô</th><th class=n>SL</th><th class=n>Đơn giá</th><th class=n>Thành tiền</th></tr>' + ls.map(function (l) { return '<tr><td>' + esc(l.item ? l.item + ' ' + (ST.cache.itemName[l.item] || '') : (l.note || '–')) + '</td><td>' + esc(l.lot || '') + '</td><td class=n>' + qty(l.qty) + '</td><td class=n>' + money(l.price) + '</td><td class=n>' + money(l.amount) + '</td></tr>'; }).join('') + '<tr><td colspan=4 class=n><b>Tổng</b></td><td class=n><b>' + money(d.total) + '</b></td></tr></table>' : '') +
      '<div style="margin-top:10px;display:flex;gap:6px;flex-wrap:wrap">' + b.map(function (x) { return '<span class="btn ' + x[2] + '" data-act="' + x[0] + '">' + x[1] + '</span>'; }).join('') + '</div>' +
      '<div class=lbl style="margin-top:12px">Luồng</div><div class=flow>' + flow.map(function (f) { return '<div class="' + (f[1] ? 'done' : '') + '">' + f[0] + (f[1] ? ' · ' + hm(f[1]) + (f[2] ? ' · ' + esc(ST.cache.users[f[2]] || '') : '') : '') + '</div>'; }).join('') + '</div>' +
      '<div class=mut style="margin-top:8px">' + (mv.length ? '📦 Đã ghi kho ' + mv.length + ' dòng. ' : '') + (jn.length ? '📒 Đã ghi sổ (bút toán #' + jn[0].id + ').' : '') + '</div>';
    [].forEach.call(document.querySelectorAll('[data-act]'), function (e) { e.onclick = function () { act(d, e.dataset.act); }; });
    cardTables($('#pv'));
    if (isMob()) { var rw = $('#pv').parentNode; rw.classList.add('pvm'); $('#pv').insertAdjacentHTML('afterbegin', '<span class="btn mob" id=pvb style="margin-bottom:10px">← Danh sách</span>'); $('#pvb').onclick = function () { ST.sel = null; rw.classList.remove('pvm'); }; window.scrollTo(0, 0); $('.main').scrollTop = 0; }
  }).catch(function (x) { toast(x.message); });
}
function act(d, a) {
  var p;
  if (a === 'submit') p = api.upd('doc', 'id=eq.' + d.id, { status: 'submitted', ver: d.ver });
  else if (a === 'approve') p = api.upd('doc', 'id=eq.' + d.id, { status: 'approved', ver: d.ver });
  else if (a === 'back') p = api.upd('doc', 'id=eq.' + d.id, { status: 'draft', ver: d.ver });
  else if (a === 'exec') p = api.upd('doc', 'id=eq.' + d.id, { status: 'executed', ver: d.ver });
  else if (a === 'cancel') { var why = prompt('Lý do huỷ (bắt buộc):'); if (!why) return; p = api.upd('doc', 'id=eq.' + d.id, { status: 'cancelled', cancel_reason: why, ver: d.ver }); }
  else if (a === 'stock') p = api.rpc('doc_stock', { p_doc: d.id });
  else if (a === 'post') return postForm(d);
  p.then(function (r) {
    if (Array.isArray(r) && !r.length) throw new Error('Anh/chị không có quyền làm việc này.');
    toast({ submit: 'Đã gửi duyệt', approve: 'Đã duyệt', back: 'Đã trả về nháp', exec: 'Đã ghi nhận chuyển khoản', cancel: 'Đã huỷ', stock: 'Đã ghi kho' }[a], true); go('docs');
  }).catch(function (x) { toast(x.message); });
}
// Ghi sổ: gợi ý bút toán theo loại chứng từ, người dùng sửa được; máy chủ chặn nếu Nợ ≠ Có
function postForm(d) {
  var sug = { PNVT: [['152', d.total, 0], ['3388', 0, d.total]], PMUA: [['152', d.total, 0], ['3388', 0, d.total]], LCHI: [['331', d.total, 0], ['112', 0, d.total]], PCHI: [['331', d.total, 0], ['111', 0, d.total]], NKTP: [['155', d.total, 0], ['154', 0, d.total]], PXVT: [['621', d.total, 0], ['152', 0, d.total]] }[d.doc_type] || [['', d.total, 0], ['', 0, d.total]];
  var acc = ST.cache.accounts.filter(function (a) { return a.postable; });
  var opt = function (v) { return '<option value="">– tài khoản –</option>' + acc.map(function (a) { return '<option value="' + a.code + '"' + (a.code === v ? ' selected' : '') + '>' + a.code + ' · ' + esc(a.name) + '</option>'; }).join(''); };
  var row = function (l) { return '<tr><td><select class=inp2>' + opt(l[0]) + '</select></td><td><input class="inp2 n" value="' + (l[1] || '') + '"></td><td><input class="inp2 n" value="' + (l[2] || '') + '"></td></tr>'; };
  $('#pv').innerHTML = '<h3>📒 Ghi sổ ' + esc(d.no) + '</h3><div class=mut>Gợi ý theo loại chứng từ – sửa nếu cần. Máy chủ chặn nếu tổng Nợ ≠ tổng Có hoặc tài khoản tổng hợp.</div><table id=jt style="margin-top:8px"><tr><th>Tài khoản</th><th class=n>Nợ</th><th class=n>Có</th></tr>' + sug.map(row).join('') + '</table><div style="margin-top:6px"><span class=btn id=jadd>＋ dòng</span> <span class=mut id=jsum></span></div><div style="margin-top:10px"><span class="btn g" id=jok>Ghi sổ</span> <span class=btn id=jno>Đóng</span></div>';
  var sum = function () { var dr = 0, cr = 0; [].forEach.call(document.querySelectorAll('#jt tr'), function (tr, i) { if (!i) return; var v = tr.querySelectorAll('input'); dr += +v[0].value || 0; cr += +v[1].value || 0; }); $('#jsum').innerHTML = 'Nợ ' + money(dr) + ' · Có ' + money(cr) + (dr === cr && dr > 0 ? ' ✓' : ' <b style="color:#c62828">lệch</b>'); return [dr, cr]; };
  $('#jt').oninput = sum; sum();
  $('#jadd').onclick = function () { $('#jt').insertAdjacentHTML('beforeend', row(['', 0, 0])); };
  $('#jno').onclick = function () { preview(d.id); };
  $('#jok').onclick = function () {
    var lines = []; [].forEach.call(document.querySelectorAll('#jt tr'), function (tr, i) { if (!i) return; var a = tr.querySelector('select').value, v = tr.querySelectorAll('input'); var dr = +v[0].value || 0, cr = +v[1].value || 0; if (a && (dr || cr)) lines.push({ account: a, debit: dr, credit: cr, party_id: d.party_id }); });
    api.rpc('post_doc', { p_doc: d.id, p_lines: lines }).then(function () { toast('Đã ghi sổ', true); go('docs'); }).catch(function (x) { toast(x.message); });
  };
}

/* ---------- 7. Lập phiếu ---------- */
function newDoc() {
  var c = ST.cache;
  var types = c.types.filter(function (t) { return can('create', t.code); });
  if (!types.length) { shell('<div class=card><div class=empty>Vai trò của anh/chị chưa được lập loại chứng từ nào.</div></div>', 'Tổng quan › <b>Lập phiếu</b>'); return; }
  var o = function (arr, v, l) { return arr.map(function (x) { return '<option value="' + x[v] + '">' + esc(l(x)) + '</option>'; }).join(''); };
  var units = c.units.filter(function (u) { return c.myUnits.indexOf(u.code) >= 0; });
  shell('<div class=card><h3>＋ Lập phiếu mới <span class=r>Lưu là nháp · số chứng từ do máy cấp khi gửi duyệt</span></h3><div class=frm>' +
    '<div><div class=lbl>Loại chứng từ</div><select class=inp2 id=ntype>' + o(types, 'code', function (t) { return t.name; }) + '</select></div>' +
    '<div><div class=lbl>Đơn vị</div><select class=inp2 id=nunit>' + o(units, 'code', function (u) { return u.code + ' · ' + u.name; }) + '</select></div>' +
    '<div><div class=lbl>Ngày chứng từ</div><input class=inp2 id=ndate type=date value="' + new Date().toISOString().slice(0, 10) + '"></div>' +
    '<div><div class=lbl>Đối tượng (NCC / khách)</div><select class=inp2 id=nparty><option value="">–</option>' + o(c.parties, 'id', function (p) { return p.code + ' · ' + p.name; }) + '</select></div>' +
    '<div><div class=lbl>Kho</div><select class=inp2 id=nwh><option value="">–</option></select></div>' +
    '<div><div class=lbl>Kho nhận (chuyển kho)</div><select class=inp2 id=nwh2><option value="">–</option>' + o(c.whs, 'code', function (w) { return w.code + ' · ' + w.name; }) + '</select></div>' +
    '<div style="grid-column:span 2"><div class=lbl>Diễn giải</div><input class=inp2 id=nnote></div></div>' +
    '<table id=lt style="margin-top:12px"><tr><th style="width:30%">Mặt hàng / nội dung</th><th>Lô</th><th class=n>Số lượng</th><th class=n>Đơn giá</th><th class=n>Thành tiền</th><th></th></tr></table>' +
    '<div style="margin-top:8px;display:flex;gap:8px;align-items:center"><span class=btn id=ladd>＋ Thêm dòng</span><span style="margin-left:auto">Tổng: <b id=ltot>0</b></span></div>' +
    '<div style="margin-top:12px"><span class="btn p" id=nsave>Lưu nháp</span> <span class="btn g" id=nsend>Lưu và gửi duyệt</span> <span class=btn id=ncancel>Huỷ bỏ</span></div></div>', 'Tổng quan › <b>Lập phiếu</b>');
  var wh = function () { var u = $('#nunit').value; $('#nwh').innerHTML = '<option value="">–</option>' + o(c.whs.filter(function (w) { return w.unit === u; }), 'code', function (w) { return w.code + ' · ' + w.name; }); };
  $('#nunit').onchange = wh; wh();
  var addLine = function () { $('#lt').insertAdjacentHTML('beforeend', '<tr><td><select class=inp2><option value="">– (không phải hàng)</option>' + o(c.items, 'code', function (i) { return i.code + ' · ' + i.name + ' (' + i.uom + ')'; }) + '</select></td><td><input class=inp2></td><td><input class="inp2 n" type=number step=any></td><td><input class="inp2 n" type=number step=any></td><td class="n mono">0</td><td><span class=btn data-del>✕</span></td></tr>'); };
  addLine();
  var calc = function () { var tot = 0; [].forEach.call(document.querySelectorAll('#lt tr'), function (tr, i) { if (!i) return; var v = tr.querySelectorAll('input'); var a = Math.round((+v[1].value || 0) * (+v[2].value || 0)); tr.children[4].textContent = money(a); tot += a; }); $('#ltot').textContent = money(tot); return tot; };
  $('#lt').oninput = calc;
  $('#lt').onclick = function (e) { if (e.target.dataset.del !== undefined) { e.target.closest('tr').remove(); calc(); } };
  $('#ladd').onclick = addLine;
  $('#ncancel').onclick = function () { go('docs'); };
  var save = function (send) {
    var lines = []; [].forEach.call(document.querySelectorAll('#lt tr'), function (tr, i) { if (!i) return; var v = tr.querySelectorAll('input'); var q = +v[1].value || 0, pr = +v[2].value || 0; if (!q && !pr) return; lines.push({ ln: lines.length + 1, item: tr.querySelector('select').value || null, lot: v[0].value || null, qty: q, price: pr, amount: Math.round(q * pr) }); });
    if (!lines.length) return toast('Phiếu phải có ít nhất 1 dòng.');
    var doc = { doc_type: $('#ntype').value, unit: $('#nunit').value, doc_date: $('#ndate').value, party_id: +$('#nparty').value || null, wh: $('#nwh').value || null, wh_to: $('#nwh2').value || null, note: $('#nnote').value || null, total: calc(), created_by: ST.sub };
    api.ins('doc', [doc]).then(function (r) {
      var d = r[0]; lines.forEach(function (l) { l.doc_id = d.id; });
      return api.ins('doc_line', lines).then(function () { return send ? api.upd('doc', 'id=eq.' + d.id, { status: 'submitted', ver: d.ver }) : null; }).then(function () { ST.sel = d.id; toast(send ? 'Đã lưu và gửi duyệt' : 'Đã lưu nháp', true); go('docs'); });
    }).catch(function (x) { toast(x.message); });
  };
  $('#nsave').onclick = function () { save(false); }; $('#nsend').onclick = function () { save(true); };
}

/* ---------- 8. Tồn kho, sổ cái, khoá kỳ, nhật ký ---------- */
function stock() {
  api.get('v_stock', 'order=wh').then(function (r) {
    shell('<div class=card><h3>🗃️ Tồn kho theo lô</h3>' + (r.length ? '<table><tr><th>Kho</th><th>Mặt hàng</th><th>Lô</th><th class=n>Tồn</th><th class=n>Giá trị</th></tr>' + r.map(function (x) { return '<tr><td>' + x.wh + '</td><td>' + esc(x.item + ' ' + (ST.cache.itemName[x.item] || '')) + '</td><td>' + esc(x.lot) + '</td><td class=n>' + qty(x.qty) + '</td><td class=n>' + money(x.cost) + '</td></tr>'; }).join('') + '</table>' : '<div class=empty>Chưa có tồn kho (hoặc anh/chị không có quyền xem kho này).</div>') + '<div class=mut style="margin-top:8px">Máy chủ chặn xuất âm theo từng lô.</div></div>', 'Kho › <b>Tồn kho theo lô</b>');
  }).catch(function (x) { toast(x.message); });
}
function ledger() {
  Promise.all([api.get('journal', 'order=id.desc&limit=100'), api.get('journal_line', 'order=id')]).then(function (r) {
    var js = r[0], ls = r[1];
    var body = js.length ? js.map(function (j) { var l = ls.filter(function (x) { return x.journal_id === j.id; }); var dr = 0, cr = 0; l.forEach(function (x) { dr += +x.debit; cr += +x.credit; });
      return '<tr><td><b>#' + j.id + '</b> · ' + dmy(j.j_date) + ' · ' + esc(j.memo || '') + ' · ' + j.unit + '</td><td>' + l.map(function (x) { return x.account; }).join('<br>') + '</td><td class=n>' + l.map(function (x) { return +x.debit ? money(x.debit) : ''; }).join('<br>') + '</td><td class=n>' + l.map(function (x) { return +x.credit ? money(x.credit) : ''; }).join('<br>') + '</td><td>' + (dr === cr ? '✓' : '✕') + '</td></tr>'; }).join('') : '';
    shell('<div class=card><h3>📒 Sổ cái <span class=r>Bút toán không sửa / xoá – chỉ bút toán ngược</span></h3>' + (body ? '<table><tr><th>Bút toán</th><th>TK</th><th class=n>Nợ</th><th class=n>Có</th><th>Cân</th></tr>' + body + '</table>' : '<div class=empty>Chưa có bút toán, hoặc vai trò của anh/chị không được xem sổ cái.</div>') + '</div>', 'Kế toán › <b>Sổ cái</b>');
  }).catch(function (x) { toast(x.message); });
}
function period() {
  api.get('period', 'order=ym.desc').then(function (r) {
    var c = ST.cache;
    shell('<div class=card><h3>🔒 Khoá kỳ</h3><div class=fl><select class=inp2 id=punit style="width:auto">' + c.units.map(function (u) { return '<option>' + u.code + '</option>'; }).join('') + '</select><input class=inp2 id=pym type=month style="width:auto"><span class="btn r" id=plock>Khoá kỳ</span></div>' +
      (r.length ? '<table><tr><th>Đơn vị</th><th>Kỳ</th><th>Trạng thái</th><th>Người khoá</th><th>Lúc</th></tr>' + r.map(function (p) { return '<tr><td>' + p.unit + '</td><td>' + p.ym + '</td><td>' + (p.status === 'closed' ? '<span class="st s-cancel">Đã khoá</span>' : '<span class="st s-ok">Mở</span>') + '</td><td>' + esc(c.users[p.closed_by] || '') + '</td><td>' + hm(p.closed_at) + '</td></tr>'; }).join('') + '</table>' : '<div class=empty>Chưa khoá kỳ nào.</div>') +
      '<div class=mut style="margin-top:8px">Máy chủ chặn khoá khi còn chứng từ chờ duyệt; kỳ đã khoá không ghi thêm được.</div></div>', 'Kế toán › <b>Khoá kỳ</b>');
    $('#plock').onclick = function () { if (!$('#pym').value) return toast('Chọn kỳ cần khoá.'); if (!confirm('Khoá kỳ ' + $('#pym').value + ' của ' + $('#punit').value + '? Sau khi khoá không ghi thêm được.')) return; api.rpc('close_period', { p_unit: $('#punit').value, p_ym: $('#pym').value, p_status: 'closed' }).then(function () { toast('Đã khoá kỳ', true); go('period'); }).catch(function (x) { toast(x.message); }); };
  }).catch(function (x) { toast(x.message); });
}
function audit() {
  api.get('audit_log', 'order=id.desc&limit=80').then(function (r) {
    shell('<div class=card><h3>🕘 Nhật ký kiểm toán <span class=r>Chỉ ghi thêm – không ai sửa / xoá được</span></h3>' + (r.length ? '<table><tr><th>Lúc</th><th>Người</th><th>Bảng</th><th>Thao tác</th><th>Bản ghi</th><th>Thay đổi</th></tr>' + r.map(function (a) { var ch = ''; if (a.old_row && a.new_row) { for (var k in a.new_row) if (k !== 'ver' && JSON.stringify(a.new_row[k]) !== JSON.stringify(a.old_row[k])) ch += k + ': ' + esc(a.old_row[k]) + ' → ' + esc(a.new_row[k]) + '<br>'; } return '<tr><td>' + hm(a.at) + '</td><td>' + esc(ST.cache.users[a.actor] || '(hệ thống)') + '</td><td>' + a.tbl + '</td><td>' + a.op + '</td><td>' + esc(a.rec_id) + '</td><td style="font-size:11px">' + (ch || '') + '</td></tr>'; }).join('') + '</table>' : '<div class=empty>Vai trò của anh/chị không được xem nhật ký.</div>') + '</div>', 'Kế toán › <b>Nhật ký kiểm toán</b>');
  }).catch(function (x) { toast(x.message); });
}

/* ---------- Đối chiếu song song: phiếu nhập mua đã duyệt ở app cũ ↔ VIBA ONE (ghép theo ngày + số tiền) ---------- */
function recon() {
  var c = ST.cache, td = new Date(), iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  ST.rc = ST.rc || { from: '2026-12-01', to: iso(td), unit: c.myUnits.indexOf('NM') >= 0 ? 'NM' : c.myUnits[0] };
  var R = ST.rc;
  Promise.all([api.rpc('doi_chieu', { p_from: R.from, p_to: R.to, p_unit: R.unit }), api.rpc('doi_chieu_ton', { p_unit: R.unit })]).then(function (x) { draw(x[0], '', x[1]); }).catch(function (x) { draw([], x.message, []); });
  function draw(r, err, tn) {
    var n = function (k) { return r.filter(function (x) { return x.ket_qua === k; }).length; };
    var tag = function (k) { var col = k === 'Khớp' ? 's-ok' : (k.indexOf('Chỉ') === 0 ? 's-cancel' : (k.indexOf('Khớp') === 0 ? 's-ok' : 's-wait')); return '<span class="st ' + col + '">' + esc(k) + '</span>'; };
    shell('<div class=card><h3>⚖️ Đối chiếu song song <span class=r>Phiếu kho đã duyệt · tồn kho theo mặt hàng</span></h3>' +
      '<div class=mut style="margin-bottom:10px">Giai đoạn chạy song song: phiếu kho đã duyệt ở app cũ được máy tự chép sang VIBA ONE (khoảng 3–5 phút), đi đủ luồng lập → duyệt → ghi kho theo đúng lô. Màn này kiểm hai bên có khớp từng phiếu và từng mặt hàng tồn kho không.</div>' +
      '<div class=frm><div><div class=lbl>Từ ngày</div><input type=date class=inp2 id=rf value="' + R.from + '"></div><div><div class=lbl>Đến ngày</div><input type=date class=inp2 id=rt value="' + R.to + '"></div>' +
      '<div><div class=lbl>Đơn vị</div><select class=inp2 id=ru>' + c.myUnits.map(function (u) { return '<option' + (u === R.unit ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div><div><div class=lbl>&nbsp;</div><span class="btn p" id=rgo>Đối chiếu</span></div></div></div>' +
      (err ? '<div class=card><div class=empty>' + esc(err) + '</div></div>' :
      '<div class=kpis>' + [['Khớp', r.filter(function (x) { return x.ket_qua.indexOf('Khớp') === 0; }).length], ['Lệch', n('Lệch')], ['Chỉ ở app cũ', n('Chỉ có ở app cũ')], ['Chỉ ở VIBA ONE', n('Chỉ có ở VIBA ONE')]].map(function (k) { return '<div class=kpi><small>' + k[0] + '</small><b>' + k[1] + '</b></div>'; }).join('') + '</div>' +
      '<div class=card>' + (r.length ? '<table><tr><th>Ngày · kết quả</th><th>Số app cũ</th><th>Số VIBA ONE</th><th>Đối tượng / diễn giải</th><th class=n>Tiền app cũ</th><th class=n>Tiền VIBA ONE</th><th class=n>Số dòng cũ / mới</th></tr>' +
        r.map(function (x) { return '<tr><td><b>' + dmy(x.ngay) + '</b> ' + tag(x.ket_qua) + '</td><td>' + esc(x.so_cu || '–') + '</td><td>' + esc(x.so_moi || '–') + '</td><td>' + esc(x.doi_tuong) + '</td><td class=n>' + (x.tien_cu == null ? '–' : money(x.tien_cu)) + '</td><td class=n>' + (x.tien_moi == null ? '–' : money(x.tien_moi)) + '</td><td class=n>' + (x.dong_cu == null ? '–' : x.dong_cu) + ' / ' + (x.dong_moi == null ? '–' : x.dong_moi) + '</td></tr>'; }).join('') + '</table>'
        : '<div class=empty>Chưa có phiếu kho nào trong khoảng này ở cả hai bên.</div>') + '</div>' +
      '<div class=card><h3>🗃️ Tồn kho theo mặt hàng (đến hiện tại) <span class=r>' + tn.filter(function (x) { return x.ket_qua === 'Khớp'; }).length + '/' + tn.length + ' khớp</span></h3>' +
        (tn.length ? '<table><tr><th>Mặt hàng</th><th>Kết quả</th><th class=n>SL app cũ</th><th class=n>SL VIBA ONE</th><th class=n>Giá trị app cũ</th><th class=n>Giá trị VIBA ONE</th></tr>' +
        tn.map(function (x) { return '<tr><td><b>' + esc(x.item) + '</b> ' + esc(x.ten || '') + '</td><td>' + tag(x.ket_qua) + '</td><td class=n>' + qty(x.sl_cu) + '</td><td class=n>' + qty(x.sl_moi) + '</td><td class=n>' + money(x.gt_cu) + '</td><td class=n>' + money(x.gt_moi) + '</td></tr>'; }).join('') + '</table>' : '<div class=empty>Chưa có tồn kho.</div>') + '</div>'), 'Kho › <b>Đối chiếu song song</b>');
    $('#rgo').onclick = function () { R.from = $('#rf').value; R.to = $('#rt').value; R.unit = $('#ru').value; recon(); };
  }
}

/* ---------- Bán hàng: đơn đã giao (chép từ app cũ trong giai đoạn song song) + thu tiền / công nợ ---------- */
function sales() {
  var td = new Date(), iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  ST.sl = ST.sl || { from: iso(new Date(td.getFullYear(), td.getMonth(), 1)), to: iso(td), f: 'all', q: '' };
  var F = ST.sl;
  Promise.all([api.rpc('ban_hang', { p_from: F.from, p_to: F.to }), api.rpc('doi_chieu_ban', { p_from: F.from, p_to: F.to }).catch(function () { return null; })]).then(function (x) { draw(x[0], x[1]); }).catch(function (e) { shell('<div class=card><div class=empty>' + esc(e.message) + '</div></div>', 'Bán hàng › <b>Đơn bán</b>'); });
  function draw(r, dc) {
    var sum = function (a, k) { return a.reduce(function (t, x) { return t + Number(x[k] || 0); }, 0); };
    var q = F.q.toLowerCase();
    var f = r.filter(function (x) { return (F.f === 'all' || (F.f === 'no' ? x.con_no > 0 : x.con_no <= 0)) && (!q || (x.khach + ' ' + x.so_cu + ' ' + x.sale + ' ' + x.ship).toLowerCase().indexOf(q) >= 0); });
    var tag = function (t) { return '<span class="st ' + (t === 'Đã thu' ? 's-ok' : t === 'Chưa thu' ? 's-cancel' : 's-wait') + '">' + t + '</span>'; };
    var dcOk = dc ? dc.filter(function (x) { return x.ket_qua === 'Khớp'; }).length : 0;
    shell('<div class=card><h3>🧾 Đơn bán · thu tiền · công nợ <span class=r>Doanh thu ghi theo ngày giao</span></h3>' +
      '<div class=frm><div><div class=lbl>Giao từ ngày</div><input type=date class=inp2 id=sf value="' + F.from + '"></div><div><div class=lbl>Đến ngày</div><input type=date class=inp2 id=st2 value="' + F.to + '"></div>' +
      '<div><div class=lbl>Tìm khách / số đơn / sale / ship</div><input class=inp2 id=sq value="' + esc(F.q) + '"></div><div><div class=lbl>&nbsp;</div><span class="btn p" id=sgo>Xem</span></div></div>' +
      '<div class=tabs style="margin-top:10px">' + [['all', 'Tất cả ' + r.length], ['no', 'Còn nợ ' + r.filter(function (x) { return x.con_no > 0; }).length], ['ok', 'Đã thu đủ ' + r.filter(function (x) { return x.con_no <= 0; }).length]].map(function (t) { return '<span data-sf="' + t[0] + '" class="' + (F.f === t[0] ? 'on' : '') + '" style="cursor:pointer">' + t[1] + '</span>'; }).join('') + '</div></div>' +
      '<div class=kpis>' + [['Số đơn đã giao', f.length.toLocaleString('vi-VN')], ['Doanh thu', money(sum(f, 'tien'))], ['Đã thu', money(sum(f, 'da_thu'))], ['Còn phải thu', money(sum(f, 'con_no'))]].map(function (k) { return '<div class=kpi><small>' + k[0] + '</small><b>' + k[1] + '</b></div>'; }).join('') + '</div>' +
      (dc ? '<div class=card><h3>⚖️ Đối chiếu với app cũ theo ngày giao <span class=r>' + dcOk + '/' + dc.length + ' ngày khớp</span></h3><table><tr><th>Ngày giao</th><th>Kết quả</th><th class=n>Đơn app cũ / VIBA ONE</th><th class=n>Tiền app cũ</th><th class=n>Tiền VIBA ONE</th></tr>' +
        dc.map(function (x) { return '<tr><td><b>' + dmy(x.ngay) + '</b></td><td><span class="st ' + (x.ket_qua === 'Khớp' ? 's-ok' : 's-wait') + '">' + x.ket_qua + '</span></td><td class=n>' + x.don_cu + ' / ' + x.don_moi + '</td><td class=n>' + money(x.tien_cu) + '</td><td class=n>' + money(x.tien_moi) + '</td></tr>'; }).join('') + '</table></div>' : '') +
      '<div class=card>' + (f.length ? '<table><tr><th>Khách · số đơn</th><th>Ngày giao</th><th>Sale</th><th>Ship</th><th class=n>Tiền</th><th class=n>Đã thu</th><th class=n>Còn nợ</th><th>Thu tiền</th></tr>' +
        f.slice(0, 300).map(function (x) { return '<tr><td><b>' + esc((x.khach || '').slice(0, 60)) + '</b><br><span class=mut>' + esc(x.so_cu || '') + ' · ' + esc(x.so || '') + '</span></td><td>' + dmy(x.ngay_giao) + '</td><td>' + esc(x.sale || '') + '</td><td>' + esc(x.ship || '') + '</td><td class=n>' + money(x.tien) + '</td><td class=n>' + money(x.da_thu) + '</td><td class=n>' + money(x.con_no) + '</td><td>' + tag(x.tt_thu) + (x.hinh_thuc ? ' <span class=mut>' + esc(x.hinh_thuc) + '</span>' : '') + '</td></tr>'; }).join('') + '</table>' + (f.length > 300 ? '<div class=mut style="margin-top:8px">Hiện 300 / ' + f.length + ' đơn – lọc thêm để xem hết.</div>' : '')
        : '<div class=empty>Không có đơn nào trong khoảng này.</div>') + '</div>', 'Bán hàng › <b>Đơn bán · công nợ</b>');
    $('#sgo').onclick = function () { F.from = $('#sf').value; F.to = $('#st2').value; F.q = $('#sq').value; sales(); };
    $('#sq').onkeydown = function (e) { if (e.key === 'Enter') $('#sgo').click(); };
    [].forEach.call(document.querySelectorAll('[data-sf]'), function (e) { e.onclick = function () { F.f = e.dataset.sf; draw(r, dc); }; });
  }
}

/* ---------- Bảng điều hành Giám đốc (số thật; ô chưa có dữ liệu ghi "đang xây", không dùng số giả) ---------- */
function dash(work) {
  api.rpc('dashboard', {}).then(function (D) {
    var tr = function (v) { v = Number(v || 0); return v >= 1e9 ? (v / 1e9).toFixed(2).replace('.', ',') + ' tỷ' : v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' tr' : money(v); };
    var pct = D.dt_hom_qua > 0 ? Math.round((D.dt_hom_nay - D.dt_hom_qua) / D.dt_hom_qua * 100) : null;
    var cg = D.cho_giao || {}, tt = D.thu_tien || {}, db = D.dong_bo || {};
    var kpi = function (a, b, c, cls) { return '<div class=kpi><small>' + a + '</small><b>' + b + '</b><em' + (cls ? ' class=' + cls : '') + '>' + c + '</em></div>'; };
    var soon = function (a, why) { return '<div class=kpi style="opacity:.6"><small>' + a + '</small><b>—</b><em class=d>Đang xây: ' + why + '</em></div>'; };
    var days = D.ngay || [], mx = Math.max.apply(null, days.map(function (x) { return Number(x.t); }).concat([1]));
    var bars = '<div style="display:flex;align-items:flex-end;gap:6px;height:170px;padding-top:10px">' + days.map(function (x) {
      var h = Math.round(Number(x.t) / mx * 140), dd = String(x.d).slice(8, 10) + '/' + String(x.d).slice(5, 7);
      return '<div style="flex:1;text-align:center;min-width:0" title="' + dd + ': ' + money(x.t) + ' · ' + x.n + ' đơn"><div style="font-size:10px;color:#5d6b7a;white-space:nowrap">' + (x.t > 0 ? tr(x.t).replace(' tr', '') : '') + '</div><div style="height:' + Math.max(h, x.t > 0 ? 3 : 1) + 'px;background:' + (x.d === D.day ? '#1f8a52' : '#1b6aa5') + ';border-radius:4px 4px 0 0"></div><div style="font-size:10.5px;color:#5d6b7a;margin-top:3px">' + dd + '</div></div>';
    }).join('') + '</div>';
    var tbl = function (rows, head, f) { return rows && rows.length ? '<table><tr>' + head.map(function (h) { return '<th' + (h.charAt(0) === '>' ? ' class=n>' + h.slice(1) : '>' + h) + '</th>'; }).join('') + '</tr>' + rows.map(f).join('') + '</table>' : '<div class=empty>Chưa có dữ liệu.</div>'; };
    shell('<div class=kpis>' +
      kpi('Doanh thu đã giao hôm nay', money(D.dt_hom_nay), D.don_hom_nay + ' đơn' + (pct == null ? '' : ' · ' + (pct >= 0 ? '▲ ' : '▼ ') + Math.abs(pct) + '% so hôm qua'), pct != null && pct < 0 ? 'd' : '') +
      kpi('Doanh thu tháng (đến hôm nay)', tr(D.dt_thang), D.don_thang + ' đơn đã giao') +
      kpi('Đơn chờ giao / đang giao', (cg.n || 0) + ' / ' + (cg.dang || 0), (cg.qua_han ? cg.qua_han + ' đơn quá hạn giao · ' : '') + tr(cg.t), cg.qua_han ? 'd' : '') +
      kpi('Đã thu trên đơn (tháng)', tr(tt.da_thu), 'Chưa gồm tiền siêu thị chuyển khoản', 'd') +
      kpi('Tồn kho vật tư', tr((D.ton_vt || []).reduce(function (a, x) { return a + Number(x.t); }, 0)), (D.ton_vt || []).map(function (x) { return x.k + ' ' + tr(x.t); }).join(' · ')) +
      kpi('Đồng bộ app cũ → VIBA ONE', (db.ok || 0).toLocaleString('vi-VN') + ' phiếu', db.loi ? db.loi + ' lỗi – xem Đối chiếu' : 'Không lỗi' + (db.luc ? ' · ' + hm(db.luc) : ''), db.loi ? 'd' : '') +
      '</div>' +
      (work || '') + '<div class=row><div class="card grow"><h3>📈 Doanh thu theo ngày giao (14 ngày) <span class=r data-go2=sales style="cursor:pointer">Đơn bán chi tiết ›</span></h3>' + bars + '</div>' +
      '<div class="card" style="width:340px"><h3>⚠️ Cần chú ý</h3><div class=flow>' +
        (cg.qua_han ? '<div class=cur>' + cg.qua_han + ' đơn quá ngày giao chưa xong</div>' : '') +
        (cg.mai ? '<div>' + cg.mai + ' đơn giao ngày mai</div>' : '') +
        (D.cho_duyet ? '<div class=cur>' + D.cho_duyet + ' chứng từ VIBA ONE chờ duyệt</div>' : '') +
        (db.loi ? '<div class=cur>' + db.loi + ' phiếu chưa chép được sang VIBA ONE</div>' : '<div class=done>Đồng bộ app cũ: không lỗi</div>') +
        '<div>Công nợ chưa đúng: thiếu phiếu thu tiền siêu thị (đang xây)</div></div></div></div>' +
      '<div class=row><div class="card grow"><h3>🏪 Khách mua nhiều nhất tháng</h3>' + tbl(D.top_khach, ['Khách', '>Đơn', '>Doanh thu'], function (x) { return '<tr><td>' + esc(String(x.k).slice(0, 48)) + '</td><td class=n>' + x.n + '</td><td class=n>' + money(x.t) + '</td></tr>'; }) + '</div>' +
      '<div class="card grow"><h3>🍍 Sản phẩm bán chạy tháng</h3>' + tbl(D.top_hang, ['Sản phẩm', '>Số lượng', '>Doanh thu'], function (x) { return '<tr><td><b>' + esc(x.c) + '</b> ' + esc(x.k || '') + '</td><td class=n>' + qty(x.q) + ' ' + esc(x.u || '') + '</td><td class=n>' + money(x.t) + '</td></tr>'; }) + '</div></div>' +
      '<div class=row><div class="card grow"><h3>👤 Doanh thu theo sale tháng</h3>' + tbl(D.theo_sale, ['Sale', '>Đơn', '>Doanh thu'], function (x) { return '<tr><td>' + esc(x.k) + '</td><td class=n>' + x.n + '</td><td class=n>' + money(x.t) + '</td></tr>'; }) + '</div>' +
      '<div class="card grow"><h3>🧱 Đang xây (chưa có số thật)</h3><div class=kpis style="grid-template-columns:1fr 1fr">' +
        soon('Nợ phải thu đúng', 'phiếu thu + khớp sao kê') + soon('Tồn kho thành phẩm', 'phân hệ Sản xuất') + soon('Giá vốn · biên lợi nhuận', 'sổ cái 632/511') + soon('Chấm công có mặt', 'nối dữ liệu chấm công') + '</div></div></div>',
      'Tổng quan › <b>Bảng điều hành</b>');
    [].forEach.call(document.querySelectorAll('[data-go2]'), function (e) { e.onclick = function () { go(e.dataset.go2); }; });
    [].forEach.call(document.querySelectorAll('tr[data-id]'), function (e) { e.onclick = function () { ST.sel = +e.dataset.id; go('docs'); }; });
  }).catch(function (x) { shell('<div class=kpis></div>' + (work || '') + '<div class=card><div class=empty>' + esc(x.message) + '</div></div>', 'Tổng quan › <b>Bảng điều hành</b>'); [].forEach.call(document.querySelectorAll('tr[data-id]'), function (e) { e.onclick = function () { ST.sel = +e.dataset.id; go('docs'); }; }); });
}

window.addEventListener('error', function (e) { toast('Lỗi trang: ' + e.message); });
login();
})();
