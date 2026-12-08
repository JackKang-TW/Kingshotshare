(function () {
  "use strict";
  var DATA = window.FISH_DATA || [];
  var KEY = "ks-fishing-zh:logged";
  var CATS = [["Catches", "魚"], ["Memorabilia", "紀念品"], ["Seaweed", "海草"], ["Mermaids", "人魚"], ["Ocean Chests", "海洋寶箱"]];
  var SEASONS = [[2, "春"], [3, "夏"], [4, "秋"], [1, "冬"]];
  var RARITY = { 1: "普通", 2: "優秀", 3: "稀有", 4: "史詩", 5: "傳說" };

  var logged = load();
  var state = { cat: "Catches", seasons: new Set(), stars: new Set(), q: "", sort: "default", hide: false };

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
    catch (e) { alert("無法儲存進度（瀏覽器可能封鎖了本機儲存）"); }
  }

  function renderProgress() {
    var done = DATA.filter(function (x) { return logged.has(x.id); }).length;
    var pct = DATA.length ? Math.floor(done / DATA.length * 100) : 0;
    $("done").textContent = done;
    $("all").textContent = DATA.length;
    $("pct").textContent = pct + "%";
    $("barfill").style.width = pct + "%";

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
        (!state.hide || !logged.has(x.id));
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
        im.src = "https://cdn.kingshotmastery.com/images/tools/fishing-handbook/" + x.slug + ".webp";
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
    renderProgress();
    var items = visible();
    var total = DATA.filter(function (x) { return x.category === state.cat; }).length;
    $("count").textContent = "顯示 " + items.length + " / " + total + " 筆";
    var list = $("list");
    list.replaceChildren.apply(list, items.length ? items.map(card) : [el("p", "muted", "沒有符合條件的項目。")]);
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
  $("hide").onchange = function (e) { state.hide = e.target.checked; render(); };
  $("reset").onclick = function () {
    state.seasons.clear(); state.stars.clear();
    state.q = ""; state.sort = "default"; state.hide = false;
    $("q").value = ""; $("sort").value = "default"; $("hide").checked = false;
    document.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", "false"); });
    render();
  };
  $("export").onclick = function () {
    prompt("複製這串文字備份進度：", JSON.stringify(Array.from(logged)));
  };
  $("import").onclick = function () {
    var text = prompt("貼上先前匯出的文字（會覆蓋目前進度）：");
    if (!text) return;
    try {
      var ids = JSON.parse(text);
      if (!Array.isArray(ids)) throw new Error("not a list");
      var known = new Set(DATA.map(function (x) { return x.id; }));
      logged = new Set(ids.filter(function (i) { return known.has(i); }));
      save();
      render();
    } catch (e) { alert("格式不正確，未匯入。"); }
  };
  render();
})();
