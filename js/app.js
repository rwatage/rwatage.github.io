(function () {
  "use strict";

  var S = window.SITE, PAGES = window.PAGES || [], PHOTOS = window.PHOTOS || [];
  var POSTS = (window.POSTS || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var $ = function (id) { return document.getElementById(id); };
  var content = $("content");

  // ---------- 表示言語 ----------
  // ブラウザの第一言語が日本語なら日本語モード（記事は日本語版で開く）、それ以外は英語モード（記事は原文）
  var JA = /^ja\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || "");
  var T = JA ? {
    menu: "≡ メニュー", more: "続きを読む", older: "古い記事", newer: "新しい記事", none: "該当する記事は見つかりませんでした。",
    comments: function (n) { return "コメント " + n + "件"; }, commentsOn: function (t, n) { return "「" + t + "」への" + n + "件のコメント"; },
    contents: "Contents", photos: "写真", count: function (n) { return n + " 枚"; },
    nfTitle: "ページが見つかりません", nfHead: "お探しのページは見つかりませんでした", nfText: "リンクが切れているか、記事が移動した可能性があります。", nfHome: "ホームに戻る",
    prev: "前へ", next: "次へ", close: "閉じる"
  } : {
    menu: "≡ Menu", more: "Continue reading", older: "Older posts", newer: "Newer posts", none: "No posts found.",
    comments: function (n) { return n + (n === 1 ? " comment" : " comments"); }, commentsOn: function (t, n) { return n + (n === 1 ? " comment" : " comments") + " on \u201c" + t + "\u201d"; },
    contents: "Contents", photos: "Photos", count: function (n) { return n + " photos"; },
    nfTitle: "Page not found", nfHead: "Page not found", nfText: "The link may be broken, or the post may have moved.", nfHome: "Back to Home",
    prev: "Previous", next: "Next", close: "Close"
  };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function label(x) { return JA && x.ja ? x.ja : x.label || x.title; }   // メニュー・固定ページの日本語名（ja）

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function enc(s) { return encodeURIComponent(s); }
  function fmtDate(d) {
    var p = d.split("-");
    return JA ? p[0] + "年" + (+p[1]) + "月" + (+p[2]) + "日" : MONTHS[p[1] - 1] + " " + (+p[2]) + ", " + p[0];
  }
  function placeholder(p, i) {
    var h = p.hue != null ? p.hue : (i * 47) % 360;
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="hsl(' + h + ',55%,62%)"/>' +
      '<stop offset="1" stop-color="hsl(' + ((h + 50) % 360) + ',45%,25%)"/></linearGradient></defs>' +
      '<rect width="1200" height="900" fill="url(#g)"/>' +
      '<circle cx="860" cy="260" r="120" fill="hsla(' + h + ',80%,90%,.4)"/>' +
      '<path d="M0 700 L360 430 L620 640 L860 480 L1200 690 L1200 900 L0 900Z" fill="hsla(' + h + ',35%,12%,.55)"/></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function photoSrc(p, i) { return p.src || placeholder(p, i); }

  function galleryHTML() {
    return '<div class="gallery">' + PHOTOS.map(function (p, i) {
      return '<figure data-photo="' + i + '"><img loading="lazy" src="' + photoSrc(p, i) + '" alt="' + esc(p.caption) +
        '"><figcaption>' + esc(p.caption) + "</figcaption></figure>";
    }).join("") + "</div>";
  }
  function body(html) { return html.replace(/\{\{gallery\}\}/g, galleryHTML()); }

  // ---------- templates ----------
  function entryFooter(p) {
    var out = [];
    if (p.comments && p.comments.length) out.push('<a href="#/post/' + enc(p.slug) + '">' + T.comments(p.comments.length) + "</a>");
    return out.length ? '<footer class="entry-footer">' + out.join(" | ") + "</footer>" : "";
  }

  // 日本語訳（記事の ja: { title, content }）。本文がある記事にだけ切り替えボタンを出す
  var showJa = {};   // slug -> ボタンで切り替えた結果。未設定ならモードに従う（日本語モードなら日本語版）
  function hasJa(p) { return !!(p.ja && p.ja.content); }
  function isJa(p) { return hasJa(p) && (p.slug in showJa ? showJa[p.slug] : JA); }
  function postTitle(p) { return isJa(p) && p.ja.title || p.title; }
  // 日本語版の末尾：注記（ja.notes）と AI 翻訳の表記
  function jaFooter(p) {
    var notes = p.ja.notes || [];
    return (notes.length ? '<ol class="ja-notes">' + notes.map(function (n, i) {
        return '<li><button type="button" data-note-back="' + (i + 1) + '" aria-label="本文の注' + (i + 1) + 'へ戻る">' + (i + 1) + ".</button><span>" + n + "</span></li>";
      }).join("") + "</ol>" : "") +
      '<p class="ai-note">※AIにより翻訳</p>';
  }
  // 本文の注番号を、押すと注へ移動するボタンにする
  function linkNotes(html) {
    return html.replace(/<sup class="note-ref">(\d+)<\/sup>/g,
      '<sup class="note-ref"><button type="button" data-note-to="$1" aria-label="注$1へ">$1</button></sup>');
  }
  function langButton(p) {
    if (!hasJa(p)) return "";
    // 日本語版を表示中：日本語モードでは「原文」、英語モードでは「中文」。原文を表示中：「日本語」
    var lbl = !isJa(p) ? 'ja">日本語' : JA ? 'ja">原文' : esc(p.lang || "zh-Hans") + '">中文';
    return '<p class="lang-switch"><button type="button" data-lang-switch="' + esc(p.slug) + '" lang="' + lbl + "</button></p>";
  }

  function article(p, single) {
    var ja = isJa(p), title = postTitle(p), lang = ja ? "ja" : p.lang;
    var html = ja ? p.ja.content : p.content, more = html.indexOf("<!--more-->");
    if (!single && S.excerptOnHome && more !== -1) {
      html = html.slice(0, more) + '<p><a class="more-link" href="#/post/' + enc(p.slug) + '">' + T.more + ' &rarr;</a></p>';
    }
    var titleHTML = single ? esc(title) : '<a href="#/post/' + enc(p.slug) + '" rel="bookmark">' + esc(title) + "</a>";
    return '<article class="hentry"' + (lang ? ' lang="' + esc(lang) + '"' : "") + ">" +
      '<header class="entry-header"><h1 class="entry-title">' + titleHTML + "</h1>" +
      '<div class="entry-meta"><time datetime="' + p.date + '">' + fmtDate(p.date) + "</time></div></header>" +
      '<div class="entry-content">' + body(ja ? linkNotes(html) : html) + "</div>" + (ja ? jaFooter(p) : "") + langButton(p) + entryFooter(p) + "</article>";
  }

  function listView(posts, page, base, header) {
    var per = S.postsPerPage || 5;
    var pages = Math.max(1, Math.ceil(posts.length / per));
    page = Math.min(Math.max(1, page), pages);
    var html = header ? '<header class="page-header">' + header + "</header>" : "";
    if (!posts.length) return html + '<article class="hentry"><div class="entry-content"><p>' + T.none + '</p></div></article>';
    posts.slice((page - 1) * per, page * per).forEach(function (p) { html += article(p, false); });
    if (pages > 1) {
      html += '<nav class="post-nav">';
      if (page < pages) html += '<span class="prev"><a href="' + base + "/p/" + (page + 1) + '">&larr; ' + T.older + '</a></span>';
      if (page > 1) html += '<span class="next"><a href="' + (page - 1 === 1 ? base : base + "/p/" + (page - 1)) + '">' + T.newer + ' &rarr;</a></span>';
      html += "</nav>";
    }
    return html;
  }

  function singleView(slug) {
    var i = POSTS.findIndex(function (p) { return p.slug === slug; });
    if (i === -1) return notFound();
    var p = POSTS[i], older = POSTS[i + 1], newer = POSTS[i - 1];
    var html = '<nav class="post-nav">' +
      (older ? '<span class="prev"><a href="#/post/' + enc(older.slug) + '">&larr; ' + esc(postTitle(older)) + "</a></span>" : "") +
      (newer ? '<span class="next"><a href="#/post/' + enc(newer.slug) + '">' + esc(postTitle(newer)) + " &rarr;</a></span>" : "") +
      "</nav>";
    html += article(p, true);
    if (p.comments && p.comments.length) {
      html += '<h2 class="comments-title">' + esc(T.commentsOn(postTitle(p), p.comments.length)) + '</h2><ol class="commentlist">' +
        p.comments.map(function (c) {
          return '<li><div class="comment-meta"><b>' + esc(c.author) + (c.replyTo ? " &rarr; " + esc(c.replyTo) : "") +
            "</b><span>" + fmtDate(c.date.slice(0, 10)) + "</span></div><p>" + esc(c.text) + "</p></li>";
        }).join("") + "</ol>";
    }
    document.title = postTitle(p) + " - " + S.title;
    return html;
  }

  function pageView(slug) {
    var pg = PAGES.find(function (p) { return p.slug === slug; });
    if (!pg) return notFound();
    document.title = label(pg) + " - " + S.title;
    return '<article class="hentry page"><header class="entry-header"><h1 class="entry-title">' + esc(label(pg)) +
      '</h1></header><div class="entry-content">' + body(pg.content) + "</div></article>";
  }

  // 目次：全記事を新しい順に（POSTS は日付の新しい順に並んでいる）
  function contentsView() {
    document.title = T.contents + " - " + S.title;
    return '<article class="hentry"><header class="entry-header"><h1 class="entry-title">' + T.contents + "</h1></header>" +
      '<ul class="contents">' + POSTS.map(function (p) {
        return '<li><time datetime="' + p.date + '">' + fmtDate(p.date) + '</time><a href="#/post/' + enc(p.slug) + '"' +
          ' lang="' + esc(isJa(p) ? "ja" : p.lang || "") + '">' + esc(postTitle(p)) + "</a></li>";
      }).join("") + "</ul></article>";
  }

  function galleryView() {
    document.title = T.photos + " - " + S.title;
    return '<article class="hentry"><header class="entry-header"><h1 class="entry-title">' + T.photos + "</h1>" +
      '<div class="entry-meta">' + T.count(PHOTOS.length) + '</div></header><div class="entry-content">' + galleryHTML() + "</div></article>";
  }

  function notFound() {
    document.title = T.nfTitle + " - " + S.title;
    return '<article class="hentry"><header class="entry-header"><h1 class="entry-title">' + T.nfHead + "</h1></header>" +
      '<div class="entry-content"><p>' + T.nfText + ' <a href="#/">' + T.nfHome + "</a></p></div></article>";
  }

  // ---------- menu ----------
  function menuHref(m) {
    if (m.type === "page") return "#/page/" + enc(m.slug);
    if (m.type === "contents") return "#/contents";
    if (m.type === "gallery") return "#/gallery";
    if (m.type === "link") return m.url;
    return "#/";
  }
  function renderMenu() {
    $("menu").innerHTML = S.menu.map(function (m) {
      return '<li><a href="' + esc(menuHref(m)) + '">' + esc(label(m)) + "</a></li>";
    }).join("");
    $("menuToggle").addEventListener("click", function () {
      var nav = this.parentNode, on = nav.classList.toggle("toggled");
      this.setAttribute("aria-expanded", on);
    });
  }
  function markCurrentMenu() {
    var h = location.hash || "#/";
    document.querySelectorAll("#menu li").forEach(function (li) {
      var a = li.firstChild.getAttribute("href");
      li.classList.toggle("current", a === h || (a !== "#/" && h.indexOf(a + "/") === 0));
    });
    document.querySelector(".main-navigation").classList.remove("toggled");
  }

  // ---------- router ----------
  function route() {
    var parts = (location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean).map(decodeURIComponent);
    var page = 1;
    if (parts.length >= 2 && parts[parts.length - 2] === "p") { page = +parts.pop(); parts.pop(); }
    var kind = parts[0], arg = parts[1];
    var html;
    document.title = S.title + " | " + S.description;

    if (!kind) html = listView(POSTS, page, "#", "");
    else if (kind === "post") html = singleView(arg);
    else if (kind === "page") html = pageView(arg);
    else if (kind === "contents") html = contentsView();
    else if (kind === "gallery") html = galleryView();
    else html = notFound();

    content.innerHTML = html;
    markCurrentMenu();
    window.scrollTo(0, 0);
  }

  // ---------- lightbox ----------
  var lb = $("lightbox"), lbIndex = 0;
  function showPhoto(i) {
    lbIndex = (i + PHOTOS.length) % PHOTOS.length;
    var p = PHOTOS[lbIndex];
    $("lbImg").src = photoSrc(p, lbIndex);
    $("lbImg").alt = p.caption || "";
    $("lbCap").textContent = (p.caption || "") + "（" + (lbIndex + 1) + " / " + PHOTOS.length + "）";
  }
  function openLB(i) { showPhoto(i); lb.classList.add("open"); lb.setAttribute("aria-hidden", "false"); }
  function closeLB() { lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true"); }

  content.addEventListener("click", function (e) {
    var f = e.target.closest("[data-photo]");
    if (f) openLB(+f.dataset.photo);
    var b = e.target.closest("[data-lang-switch]");
    if (b) switchLang(b);
    var n = e.target.closest("[data-note-to], [data-note-back]");
    if (n) return jumpNote(n);
    // 注の行のどこを押しても本文へ戻る（リンクを押したときと、文字を選択したときは除く）
    var li = e.target.closest(".ja-notes li");
    if (li && !e.target.closest("a") && !String(window.getSelection())) jumpNote(li.querySelector("[data-note-back]"));
  });
  // 注番号 <-> 注 の行き来（一覧ページでも同じ記事の中だけで探す）
  function jumpNote(btn) {
    var to = btn.dataset.noteTo, num = to || btn.dataset.noteBack;
    var target = btn.closest("article").querySelector(to ? '[data-note-back="' + num + '"]' : '[data-note-to="' + num + '"]');
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus({ preventScroll: true });
    var el = to ? target.parentNode : target;
    el.classList.remove("note-flash"); void el.offsetWidth; el.classList.add("note-flash");
  }
  function switchLang(btn) {
    var slug = btn.dataset.langSwitch, p = POSTS.find(function (x) { return x.slug === slug; });
    var single = location.hash.indexOf("#/post/") === 0;
    showJa[slug] = !isJa(p);
    var tmp = document.createElement("div");
    tmp.innerHTML = article(p, single);
    var next = tmp.firstChild;
    btn.closest("article").replaceWith(next);
    if (single) document.title = postTitle(p) + " - " + S.title;
    next.querySelector("[data-lang-switch]").focus({ preventScroll: true });
    next.scrollIntoView();   // 切り替えた記事の先頭から読めるように
  }
  $("lbPrev").addEventListener("click", function () { showPhoto(lbIndex - 1); });
  $("lbNext").addEventListener("click", function () { showPhoto(lbIndex + 1); });
  $("lbClose").addEventListener("click", closeLB);
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLB(); });
  document.addEventListener("keydown", function (e) {   // Mog の keyboard-image-navigation 相当
    if (!lb.classList.contains("open")) return;
    if (e.key === "ArrowLeft") showPhoto(lbIndex - 1);
    else if (e.key === "ArrowRight") showPhoto(lbIndex + 1);
    else if (e.key === "Escape") closeLB();
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (tx == null) return;
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 40) showPhoto(lbIndex + (dx < 0 ? 1 : -1));
    tx = null;
  });

  // ---------- start ----------
  document.documentElement.lang = JA ? "ja" : "en";
  $("menuToggle").textContent = T.menu;
  $("lbPrev").setAttribute("aria-label", T.prev);
  $("lbNext").setAttribute("aria-label", T.next);
  $("lbClose").setAttribute("aria-label", T.close);
  $("siteTitle").textContent = S.title;
  $("siteDesc").textContent = S.description;
  $("year").textContent = new Date().getFullYear();
  renderMenu();
  window.addEventListener("hashchange", route);
  route();
})();
