/* ERINA.STUDIO FIT 共通の動き（外部の部品は使っていません） */
(function () {
  'use strict';
  var d = document, root = d.documentElement, body = d.body;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ヘッダー：スクロールしたら背景をつける ---------- */
  var hd = $('.hd'), bar = $('.sp-bar');
  function onScroll() {
    var y = window.scrollY || 0;
    if (hd) hd.classList.toggle('is-solid', y > 30);
    if (bar) bar.classList.toggle('on', y > 420);
    var ph = $('.hero-ph img');
    if (ph && y < 1200 && !reduce) ph.style.transform = 'translateY(' + (y * -0.06) + 'px)';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- スマホのメニュー ---------- */
  var burger = $('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    });
    $$('.gnav a').forEach(function (a) {
      a.addEventListener('click', function () {
        body.classList.remove('menu-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- スクロールで出る ---------- */
  var rv = $$('[data-rv], .bars');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('in'); });
  }
  // 念のため：3秒たっても出ていない最初の画面の要素は出す
  setTimeout(function () {
    rv.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in'); });
  }, 3000);

  /* ---------- 数字のカウントアップ ---------- */
  $$('[data-count]').forEach(function (el) {
    var to = parseInt(el.getAttribute('data-count'), 10);
    if (reduce || !('IntersectionObserver' in window)) return;
    var node = el.firstChild;
    node.nodeValue = '0';
    var o = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      var t0 = performance.now(), dur = 1100;
      (function tick(t) {
        var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        node.nodeValue = String(Math.round(to * e));
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }, { threshold: 0.4 });
    o.observe(el);
  });

  /* ---------- YouTube：押したときだけ読み込む（ページを軽くするため） ---------- */
  $$('.yt').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = d.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-id') + '?autoplay=1&rel=0';
      f.title = b.getAttribute('aria-label') || 'YouTube 動画';
      f.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture';
      f.allowFullscreen = true;
      b.appendChild(f);
    }, { once: true });
  });

  /* ---------- キャンペーン（assets/campaign.js の内容を各所に出す） ---------- */
  (function () {
    var list = window.ERINA_CAMPAIGNS || [];
    var now = new Date();
    var today = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
    var preview = false;
    try {
      if (new URLSearchParams(location.search).get('campaign') === 'preview') sessionStorage.setItem('erina-cp-preview', '1');
      preview = sessionStorage.getItem('erina-cp-preview') === '1';
    } catch (e) { /* 何もしない */ }
    var c = null;
    for (var i = 0; i < list.length; i++) {
      if (preview || (list[i].start <= today && today <= list[i].end)) { c = list[i]; break; }
    }
    if (!c) return;
    root.classList.add('has-cp');

    var perks = (c.perks || []).map(function (p) { return '<li><b>' + esc(p.label) + '</b><span>' + esc(p.text) + '</span></li>'; }).join('');
    var short = (c.perks || []).map(function (p) { return p.text.replace(/（.*?）/g, ''); }).join('・');

    // いちばん上の帯
    var b = $('.cp-bar');
    if (b) b.innerHTML = '<a href="schedule.html#notice">' + esc(c.label) + '：' + esc(short) + '　くわしく見る →</a>';

    // トップの枠・スケジュールのお知らせ
    $$('.cp-slot').forEach(function (slot) {
      var full = slot.getAttribute('data-full') === '1';
      var tag = slot.getAttribute('data-h') || 'h2';
      slot.innerHTML =
        '<div class="cp-card">' +
          '<div><span class="lab">CAMPAIGN</span><' + tag + '>' + esc(c.title) + '</' + tag + '>' +
          '<p class="period">期間：' + esc(c.periodText) + '</p></div>' +
          '<ul class="cp-perks">' + perks + '</ul>' +
          (full
            ? '<div class="cp-body">' + (c.body || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>'
            : '<div class="cp-body"><a class="btn btn--dark" href="schedule.html#notice"><span>くわしく見る →</span></a></div>') +
        '</div>';
    });

    // 料金表の金額はそのまま（割引は、帯とキャンペーン枠でお知らせします）
    if (c.trialText) {
      $$('.cp-trial').forEach(function (el) { el.textContent = c.label + '中：体験レッスン ' + c.trialText; });
      $$('.sp-bar .m small').forEach(function (el) { el.textContent = '体験' + c.trialText; });
    }
  })();
})();
