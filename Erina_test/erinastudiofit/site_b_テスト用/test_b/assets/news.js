/* 活動記録：一覧・絞り込み・写真を大きく見る画面（データは news-data.js） */
(function () {
  'use strict';
  var d = document, IMG = window.ERINA_NEWS_IMG || '', news = window.ERINA_NEWS || [];
  var $ = function (id) { return d.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var grid = $('n-grid'); if (!grid) return;

  // 種類は題の言葉から自動で決まります
  var KINDS = [['all', 'すべて'], ['recital', '発表会'], ['sports', 'スポーツ応援'], ['event', 'お祭り・イベント']];
  function kindOf(n) {
    if (/発表会|リサイタル/.test(n.title)) return 'recital';
    if (/アースフレンズ|サッカー|バスケ|スタジアム|アリーナ|ハーフタイム|フットボール|野球/.test(n.title)) return 'sports';
    return 'event';
  }
  // シェア用の番号：古い記録から 1,2,3…（新しい記録を上に足しても、前のリンクは変わらない）
  news.forEach(function (n, i) { n.no = news.length - i; n.kind = kindOf(n); });

  var eras = []; news.forEach(function (n) { if (eras.indexOf(n.era) < 0) eras.push(n.era); });
  var st = { era: 'all', kind: 'all' };

  function chips(box, list, key, cls) {
    box.innerHTML = list.map(function (x) {
      return '<button type="button" class="chip ' + cls + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (st[key] === x[0]) + '">' + esc(x[1]) + '</button>';
    }).join('');
    box.onclick = function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      st[key] = b.getAttribute('data-v');
      Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', c === b); });
      render();
    };
  }
  chips($('n-years'), [['all', 'ALL']].concat(eras.map(function (x) { return [x, x]; })), 'era', 'y');
  chips($('n-kinds'), KINDS, 'kind', '');

  var shown = [];
  function render() {
    shown = news.filter(function (n) { return (st.era === 'all' || n.era === st.era) && (st.kind === 'all' || n.kind === st.kind); });
    var photos = shown.reduce(function (a, n) { return a + n.photos.length; }, 0);
    $('n-count').textContent = shown.length + '件・写真' + photos + '枚';
    grid.innerHTML = shown.length ? shown.map(function (n) {
      return '<button type="button" class="n-item" data-no="' + n.no + '">' +
        '<span class="ph"><img src="' + IMG + n.photos[0] + '" alt="' + esc((n.date ? n.date + ' ' : '') + n.title) + 'の写真" width="400" height="266" loading="lazy">' +
        '<span class="cnt">' + n.photos.length + ' PHOTOS</span></span>' +
        '<span class="tx"><span class="d">' + esc(n.date || n.era) + '</span><span class="t">' + esc(n.title) + '</span></span></button>';
    }).join('') : '<p class="n-empty">この条件の記録はありません。</p>';
  }
  render();
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.n-item'); if (b) open(parseInt(b.getAttribute('data-no'), 10), 0, b);
  });

  /* ---------- 写真を大きく見る ---------- */
  var v = $('viewer'), img = $('v-img'), cur = null, idx = 0, timer = null, opener = null;
  function byNo(no) { for (var i = 0; i < news.length; i++) if (news[i].no === no) return news[i]; return null; }
  function open(no, i, from) {
    var n = byNo(no); if (!n) return;
    cur = n; opener = from || null;
    v.hidden = false; v.classList.add('open'); d.body.style.overflow = 'hidden';
    $('v-d').textContent = n.date || n.era; $('v-t').textContent = n.title;
    $('v-th').innerHTML = n.photos.map(function (p, k) {
      return '<button type="button" data-k="' + k + '" aria-label="' + (k + 1) + '枚目"><img src="' + IMG + p + '" alt="" loading="lazy"></button>';
    }).join('');
    show(i || 0);
    try { history.replaceState(null, '', '?e=' + no); } catch (e) { /* 何もしない */ }
    $('v-close').focus();
  }
  function show(i) {
    var n = cur.photos.length; idx = (i + n) % n;
    img.src = IMG + cur.photos[idx];
    img.alt = cur.title + 'の写真 ' + (idx + 1) + '枚目';
    $('v-num').textContent = (idx + 1) + ' / ' + n;
    Array.prototype.forEach.call($('v-th').children, function (b, k) {
      b.setAttribute('aria-current', k === idx);
      if (k === idx && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
  }
  function close() {
    stop(); v.classList.remove('open'); v.hidden = true; d.body.style.overflow = '';
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* 何もしない */ }
    if (opener && opener.focus) opener.focus();
  }
  function play() { $('v-play').textContent = '■ 止める'; timer = setInterval(function () { show(idx + 1); }, 3500); }
  function stop() { if (timer) clearInterval(timer); timer = null; $('v-play').textContent = '▶ スライドショー'; }
  // サーバーに無い写真は、一覧から外して次を出す
  img.onerror = function () {
    if (!cur) return;
    var src = img.getAttribute('src'), probe = new Image();
    probe.onerror = function () {
      if (!cur || cur.photos.length < 2) return;
      var k = -1;
      cur.photos.forEach(function (p, j) { if (IMG + p === src) k = j; });
      if (k < 0) return;
      cur.photos.splice(k, 1);
      $('v-th').innerHTML = cur.photos.map(function (p, j) {
        return '<button type="button" data-k="' + j + '" aria-label="' + (j + 1) + '枚目"><img src="' + IMG + p + '" alt="" loading="lazy"></button>';
      }).join('');
      show(Math.min(idx, cur.photos.length - 1));
    };
    probe.src = src;
  };
  $('v-prev').onclick = function () { stop(); show(idx - 1); };
  $('v-next').onclick = function () { stop(); show(idx + 1); };
  $('v-close').onclick = close;
  $('v-play').onclick = function () { timer ? stop() : play(); };
  $('v-th').onclick = function (e) { var b = e.target.closest('button'); if (b) { stop(); show(parseInt(b.getAttribute('data-k'), 10)); } };
  v.addEventListener('click', function (e) { if (e.target === $('v-main')) close(); });
  d.addEventListener('keydown', function (e) {
    if (v.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') { stop(); show(idx - 1); }
    if (e.key === 'ArrowRight') { stop(); show(idx + 1); }
  });
  // スワイプ
  var sx = null;
  $('v-main').addEventListener('pointerdown', function (e) { sx = e.clientX; });
  $('v-main').addEventListener('pointerup', function (e) {
    if (sx === null) return; var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 50) { stop(); show(idx + (dx < 0 ? 1 : -1)); }
  });
  // シェア
  $('v-share').onclick = function () {
    var url = location.origin + location.pathname + '?e=' + cur.no;
    var text = (cur.date ? cur.date + ' ' : '') + cur.title + '｜ERINA.STUDIO FIT 活動記録';
    if (navigator.share) { navigator.share({ title: text, url: url }).catch(function () {}); return; }
    var done = function () { var t = $('toast'); t.textContent = 'リンクをコピーしました'; t.classList.add('on'); setTimeout(function () { t.classList.remove('on'); }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () {});
  };
  // ?e=番号 で開いたら、その記録を表示
  var m = /[?&]e=(\d+)/.exec(location.search);
  if (m) open(parseInt(m[1], 10), 0, null);
})();
