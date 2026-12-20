/*
 * サイト全体の設定（WordPress の「設定 > 一般」「外観 > メニュー」にあたる部分）
 */
window.SITE = {
  title: "Fake Plastic Trees",
  description: "nothing but nonsense",
  postsPerPage: 5,          // 1ページに表示する記事数（設定 > 表示設定）
  excerptOnHome: true,      // トップでは <!--more--> までを表示（旧記事には無いので全文表示）

  // グローバルメニュー。type: "home" | "page" | "gallery" | "link"
  menu: [
    { label: "Home", type: "home" },
    { label: "About", type: "page", slug: "about" }
  ],

  // 画面下のウィジェット（表示順）
  widgets: ["search", "recent", "archives"],

  copyright: "Fake Plastic Trees"
};
