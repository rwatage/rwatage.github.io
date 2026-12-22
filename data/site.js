/*
 * サイト全体の設定（WordPress の「設定 > 一般」「外観 > メニュー」にあたる部分）
 */
window.SITE = {
  title: "Fake Plastic Trees",
  description: "nothing but nonsense",
  postsPerPage: 5,          // 1ページに表示する記事数（設定 > 表示設定）
  excerptOnHome: true,      // トップでは <!--more--> までを表示（旧記事には無いので全文表示）

  // グローバルメニュー。ja は日本語のブラウザで表示する名前。type: "home" | "contents" | "page" | "gallery" | "link"
  menu: [
    { label: "Home", ja: "ホーム", type: "home" },
    { label: "Contents", ja: "目次", type: "contents" },
    { label: "About", ja: "このブログについて", type: "page", slug: "about" }
  ]
};
