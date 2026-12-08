(function () {
  "use strict";
  var DATA = window.FISH_DATA || [];
  var KEY = "ks-fishing-zh:logged";
  var CATS = [["Catches", "魚"], ["Memorabilia", "紀念品"], ["Seaweed", "海草"], ["Mermaids", "人魚"], ["Ocean Chests", "海洋寶箱"]];
  var SEASONS = [[2, "春"], [3, "夏"], [4, "秋"], [1, "冬"]];
  var RARITY = { 1: "普通", 2: "優秀", 3: "稀有", 4: "史詩", 5: "傳說" };

  var logged = load();
  var state = { cat: "Catches", seasons: new Set(), stars: new Set(), q: "", sort: "default", view: "all" };
  var THEME_KEY = "ks-fishing-zh:theme";

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function load() {
    try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (e) { return new Set(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(Array.from(logged))); }
    catch (e) { alert("無法儲存標註（瀏覽器可能封鎖了本機儲存）"); }
  }

  function renderTabs() {
    $("tabs").replaceChildren.apply($("tabs"), CATS.map(function (c) {
      var items = DATA.filter(function (x) { return x.category === c[0]; });
      var n = items.filter(function (x) { return logged.has(x.id); }).length;
      var b = el("button", state.cat === c[0] ? "on" : "");
      b.type = "button";
      b.append(el("span", "", c[1]), el("small", "", n + "/" + items.length));
      b.onclick = function () { state.cat = c[0]; render(); };
      return b;
    }));
  }

  function visible() {
    var q = state.q.trim().toLowerCase();
    var out = DATA.filter(function (x) {
      return x.category === state.cat &&
        (!q || x.name_zh.toLowerCase().includes(q) || x.name.toLowerCase().includes(q)) &&
        (!state.seasons.size || x.seasons.some(function (s) { return state.seasons.has(s); })) &&
        (!state.stars.size || state.stars.has(x.star)) &&
        (state.view === "all" || logged.has(x.id) === (state.view === "done"));
    });
    var by = {
      default: function () { return 0; },
      rarity: function (a, b) { return b.star - a.star; },
      points: function (a, b) { return (b.points || 0) - (a.points || 0); },
      depth: function (a, b) { return b.depth - a.depth; }
    }[state.sort];
    return out.sort(function (a, b) { return by(a, b) || a.id - b.id; });
  }

  function card(x) {
    var on = logged.has(x.id);
    var b = el("button", "card r" + x.star + (on ? " logged" : ""));
    b.type = "button";
    b.setAttribute("aria-pressed", on);
    var seasons = x.seasons.length === 4 ? "四季" : SEASONS
      .filter(function (s) { return x.seasons.indexOf(s[0]) >= 0; })
      .map(function (s) { return s[1]; }).join("・");
    b.append(
      (function () {
        var im = document.createElement("img");
        im.className = "pic"; im.loading = "lazy"; im.alt = ""; im.referrerPolicy = "no-referrer";
        im.src = "img/" + x.slug + ".webp";
        im.onerror = function () { im.remove(); };
        return im;
      })(),
      el("span", "check", on ? "✓" : ""),
      el("span", "stars", "★".repeat(x.star) + " " + RARITY[x.star]),
      el("strong", "", x.name_zh),
      el("small", "en", x.name),
      el("span", "meta", (x.points == null ? "售價 " + x.sellPrice : x.points + " 分") + "｜" + x.depth + "m｜" + seasons)
    );
    b.onclick = function () {
      if (logged.has(x.id)) logged.delete(x.id); else logged.add(x.id);
      save();
      render();
    };
    return b;
  }

  function render() {
    renderTabs();
    var items = visible();
    var total = DATA.filter(function (x) { return x.category === state.cat; }).length;
    $("count").textContent = "顯示 " + items.length + " / " + total + " 筆";
    $("reset").disabled = !state.q && state.sort === "default" && state.view === "all" &&
      !state.seasons.size && !state.stars.size;
    var list = $("list");
    list.replaceChildren.apply(list, items.length ? items.map(card) : [el("p", "muted", state.view === "done" ? "沒有符合條件的已標註項目。" : state.view === "todo" ? "沒有符合條件的未標註項目。" : "沒有符合條件的項目。")]);
  }

  function chips(host, options, set) {
    options.forEach(function (o) {
      var b = el("button", "chip", o[1]);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.onclick = function () {
        var on = !set.has(o[0]);
        if (on) set.add(o[0]); else set.delete(o[0]);
        b.setAttribute("aria-pressed", on);
        render();
      };
      $(host).append(b);
    });
  }

  chips("seasons", SEASONS, state.seasons);
  chips("rarities", [1, 2, 3, 4, 5].map(function (n) { return [n, "★" + n + " " + RARITY[n]]; }), state.stars);
  $("q").oninput = function (e) { state.q = e.target.value; render(); };
  $("sort").onchange = function (e) { state.sort = e.target.value; render(); };
  var viewButtons = document.querySelectorAll("#view button");
  function setView(v) {
    state.view = v;
    viewButtons.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.view === v); });
  }
  viewButtons.forEach(function (b) {
    b.onclick = function () { setView(b.dataset.view); render(); };
  });
  $("reset").onclick = function () {
    state.seasons.clear(); state.stars.clear();
    state.q = ""; state.sort = "default";
    $("q").value = ""; $("sort").value = "default";
    setView("all");
    document.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
    render();
  };

  // The initial theme is set by the inline script in index.html.
  var root = document.documentElement;
  function setTheme(t) {
    root.dataset.theme = t;
    $("theme").textContent = t === "dark" ? "☀️ 淺色" : "🌙 深色";
  }
  setTheme(root.dataset.theme);
  $("theme").onclick = function () {
    setTheme(root.dataset.theme === "dark" ? "light" : "dark");
    try { localStorage.setItem(THEME_KEY, root.dataset.theme); } catch (e) {}
  };
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", function (e) {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (err) {}
    if (!saved) setTheme(e.matches ? "light" : "dark");
  });
  render();
})();
