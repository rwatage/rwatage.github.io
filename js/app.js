(function () {
  "use strict";

  var S = window.SITE, PAGES = window.PAGES || [], PHOTOS = window.PHOTOS || [];
  var POSTS = (window.POSTS || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  var $ = function (id) { return document.getElementById(id); };
  var content = $("content");

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function enc(s) { return encodeURIComponent(s); }
  function fmtDate(d) {
    var p = d.split("-");
    return p[0] + "年" + (+p[1]) + "月" + (+p[2]) + "日";
  }
  function fmtMonth(ym) { var p = ym.split("-"); return p[0] + "年" + (+p[1]) + "月"; }
  function stripTags(h) { return h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " "); }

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
    if (p.comments && p.comments.length) out.push('<a href="#/post/' + enc(p.slug) + '">コメント ' + p.comments.length + "件</a>");
    return out.length ? '<footer class="entry-footer">' + out.join(" | ") + "</footer>" : "";
  }

  // 日本語訳（記事の ja: { title, content }）。本文がある記事にだけ切り替えボタンを出す
  var showJa = {};   // slug -> 日本語版を表示中か
  function hasJa(p) { return !!(p.ja && p.ja.content); }
  function postTitle(p) { return hasJa(p) && showJa[p.slug] && p.ja.title || p.title; }
  // 日本語版の末尾：注記（ja.notes）と AI 翻訳の表記
  function jaFooter(p) {
    var notes = p.ja.notes || [];
    return (notes.length ? '<ol class="ja-notes">' + notes.map(function (n) { return "<li>" + n + "</li>"; }).join("") + "</ol>" : "") +
      '<p class="ai-note">※AIにより翻訳</p>';
  }
  function langButton(p) {
    if (!hasJa(p)) return "";
    var on = !!showJa[p.slug];
    return '<p class="lang-switch"><button type="button" data-lang-switch="' + esc(p.slug) + '" lang="' +
      (on ? esc(p.lang || "zh-Hans") + '">中文' : 'ja">日本語') + "</button></p>";
  }

  function article(p, single) {
    var ja = hasJa(p) && showJa[p.slug], title = postTitle(p), lang = ja ? "ja" : p.lang;
    var html = ja ? p.ja.content : p.content, more = html.indexOf("<!--more-->");
    if (!single && S.excerptOnHome && more !== -1) {
      html = html.slice(0, more) + '<p><a class="more-link" href="#/post/' + enc(p.slug) + '">続きを読む &rarr;</a></p>';
    }
    var titleHTML = single ? esc(title) : '<a href="#/post/' + enc(p.slug) + '" rel="bookmark">' + esc(title) + "</a>";
    return '<article class="hentry"' + (lang ? ' lang="' + esc(lang) + '"' : "") + ">" +
      '<header class="entry-header"><h1 class="entry-title">' + titleHTML + "</h1>" +
      '<div class="entry-meta"><time datetime="' + p.date + '">' + fmtDate(p.date) + "</time></div></header>" +
      '<div class="entry-content">' + body(html) + "</div>" + (ja ? jaFooter(p) : "") + langButton(p) + entryFooter(p) + "</article>";
  }

  function listView(posts, page, base, header) {
    var per = S.postsPerPage || 5;
    var pages = Math.max(1, Math.ceil(posts.length / per));
    page = Math.min(Math.max(1, page), pages);
    var html = header ? '<header class="page-header">' + header + "</header>" : "";
    if (!posts.length) return html + '<article class="hentry"><div class="entry-content"><p>該当する記事は見つかりませんでした。</p></div></article>';
    posts.slice((page - 1) * per, page * per).forEach(function (p) { html += article(p, false); });
    if (pages > 1) {
      html += '<nav class="post-nav">';
      if (page < pages) html += '<span class="prev"><a href="' + base + "/p/" + (page + 1) + '">&larr; 古い記事</a></span>';
      if (page > 1) html += '<span class="next"><a href="' + (page - 1 === 1 ? base : base + "/p/" + (page - 1)) + '">新しい記事 &rarr;</a></span>';
      html += "</nav>";
    }
    return html;
  }

  function singleView(slug) {
    var i = POSTS.findIndex(function (p) { return p.slug === slug; });
    if (i === -1) return notFound();
    var p = POSTS[i], older = POSTS[i + 1], newer = POSTS[i - 1];
    var html = '<nav class="post-nav">' +
      (older ? '<span class="prev"><a href="#/post/' + enc(older.slug) + '">&larr; ' + esc(older.title) + "</a></span>" : "") +
      (newer ? '<span class="next"><a href="#/post/' + enc(newer.slug) + '">' + esc(newer.title) + " &rarr;</a></span>" : "") +
      "</nav>";
    html += article(p, true);
    if (p.comments && p.comments.length) {
      html += '<h2 class="comments-title">「' + esc(p.title) + "」への" + p.comments.length + '件のコメント</h2><ol class="commentlist">' +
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
    document.title = pg.title + " - " + S.title;
    return '<article class="hentry"><header class="entry-header"><h1 class="entry-title">' + esc(pg.title) +
      '</h1></header><div class="entry-content">' + body(pg.content) + "</div></article>";
  }

  function galleryView() {
    document.title = "写真 - " + S.title;
    return '<article class="hentry"><header class="entry-header"><h1 class="entry-title">写真</h1>' +
      '<div class="entry-meta">' + PHOTOS.length + ' 枚</div></header><div class="entry-content">' + galleryHTML() + "</div></article>";
  }

  function notFound() {
    document.title = "ページが見つかりません - " + S.title;
    return '<article class="hentry"><header class="entry-header"><h1 class="entry-title">お探しのページは見つかりませんでした</h1></header>' +
      '<div class="entry-content"><p>リンクが切れているか、記事が移動した可能性があります。下の検索をお試しください。</p></div></article>';
  }

  // ---------- widgets ----------
  function countBy(fn) {
    var m = {};
    POSTS.forEach(function (p) { [].concat(fn(p)).forEach(function (k) { m[k] = (m[k] || 0) + 1; }); });
    return m;
  }
  function renderWidgets() {
    var W = {
      search: function () {
        return '<h3 class="widget-title">検索</h3><form id="searchForm" role="search"><input type="search" id="searchInput" placeholder="検索 …"></form>';
      },
      recent: function () {
        return '<h3 class="widget-title">最近の投稿</h3><ul>' + POSTS.slice(0, 5).map(function (p) {
          return '<li><a href="#/post/' + enc(p.slug) + '">' + esc(p.title) + "</a></li>";
        }).join("") + "</ul>";
      },
      archives: function () {
        var m = countBy(function (p) { return p.date.slice(0, 7); });
        return '<h3 class="widget-title">アーカイブ</h3><ul>' + Object.keys(m).sort().reverse().map(function (k) {
          return '<li><a href="#/date/' + k + '">' + fmtMonth(k) + "</a> (" + m[k] + ")</li>";
        }).join("") + "</ul>";
      }
    };
    $("secondary").innerHTML = (S.widgets || []).map(function (w) {
      return W[w] ? '<section class="widget">' + W[w]() + "</section>" : "";
    }).join("");
    $("searchForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = $("searchInput").value.trim();
      if (q) location.hash = "#/search/" + enc(q);
    });
  }

  // ---------- menu ----------
  function menuHref(m) {
    if (m.type === "page") return "#/page/" + enc(m.slug);
    if (m.type === "gallery") return "#/gallery";
    if (m.type === "link") return m.url;
    return "#/";
  }
  function renderMenu() {
    $("menu").innerHTML = S.menu.map(function (m) {
      return '<li><a href="' + esc(menuHref(m)) + '">' + esc(m.label) + "</a></li>";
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
    else if (kind === "gallery") html = galleryView();
    else if (kind === "date") {
      html = listView(POSTS.filter(function (p) { return p.date.indexOf(arg) === 0; }), page,
        "#/date/" + arg, "月別アーカイブ: <strong>" + fmtMonth(arg) + "</strong>");
    } else if (kind === "search") {
      var q = (arg || "").toLowerCase();
      html = listView(POSTS.filter(function (p) {
        return (p.title + " " + stripTags(p.content)).toLowerCase().indexOf(q) !== -1;
      }), page, "#/search/" + enc(arg), "「<strong>" + esc(arg) + "</strong>」の検索結果");
    } else html = notFound();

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
  });
  function switchLang(btn) {
    var slug = btn.dataset.langSwitch, p = POSTS.find(function (x) { return x.slug === slug; });
    var single = location.hash.indexOf("#/post/") === 0;
    showJa[slug] = !showJa[slug];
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
  $("siteTitle").textContent = S.title;
  $("siteDesc").textContent = S.description;
  $("siteInfo").innerHTML = "&copy; " + new Date().getFullYear() + " " + esc(S.copyright || S.title);
  renderMenu();
  renderWidgets();
  window.addEventListener("hashchange", route);
  route();
})();
