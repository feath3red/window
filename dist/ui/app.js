const $ = (q) => document.querySelector(q),
  host = window.chrome?.webview,
  board = $("#board"),
  side = $("aside"),
  dlg = $("dialog"),
  addr = $("#url");
const el = (tag, parent, text = "", cls = "") => {
  let e = document.createElement(tag);
  e.className = cls;
  e.textContent = text;
  parent?.append(e);
  return e;
};
function icon(name) {
  let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (let [k, v] of Object.entries({
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 1.8,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  }))
    svg.setAttribute(k, v);
  for (let [tag, attrs] of icons[name] || []) {
    let e = document.createElementNS(svg.namespaceURI, tag);
    for (let k in attrs) e.setAttribute(k, attrs[k]);
    svg.append(e);
  }
  return svg;
}
function btn(p, i, label, fn, cls = "", show = !i) {
  let b = el("button", p, show ? label : "", cls);
  if (i) b.prepend(icon(i));
  b.onclick = fn;
  b.title = label;
  return b;
}
let cfg,
  inc = false,
  edit = false,
  tabs = [],
  active = {},
  jobs = {},
  page = "",
  toastTimer,
  blocked = 0,
  update = "";
const L = (ru, en) => (cfg?.en ? en : ru);
const send = (cmd, p = "", ...a) =>
  host?.postMessage([cmd, p, ...a].map(String));
function save() {
  if (!inc) {
    if (JSON.stringify(cfg).length > 30000000)
      return toast(
        L(
          "Макет слишком большой, изменения не сохранены",
          "Layout too large to save",
        ),
      );
    if (host) send("save", JSON.stringify(cfg));
    else localStorage.windowCfg = JSON.stringify(cfg);
  }
}
function toast(s) {
  let e = $("#toast");
  e.textContent = s;
  e.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (e.hidden = true), 2700);
}
function hide() {
  side.hidden = true;
  side.replaceChildren();
  page = "";
  send("overlay", false);
}
function go(q) {
  q = q.trim();
  if (!q) return;
  if (q === "/incognito") return send("private");
  if (["/settings", "/history", "/bookmarks", "/downloads"].includes(q))
    return panel(q.slice(1));
  let m = q.match(/^(-?[\d.]+)\s*([+*/-])\s*(-?[\d.]+)$/);
  if (m) {
    let a = +m[1],
      b = +m[3];
    return toast(
      "= " + { "+": a + b, "-": a - b, "*": a * b, "/": a / b }[m[2]],
    );
  }
  let url = /^https?:\/\//i.test(q)
    ? q
    : /^(localhost|[^\s/]+\.[^\s/]+)(:\d+)?(\/|$)/i.test(q)
      ? "https://" + q
      : cfg.engine + encodeURIComponent(q);
  try {
    let u = new URL(url);
    if (u.username || u.password) throw Error();
    hide();
    addr.blur();
    send("go", u.href);
  } catch {
    toast("Invalid URL");
  }
}
function renderTabs() {
  let p = $("#tabs");
  p.replaceChildren();
  for (let [i, t] of tabs.entries()) {
    let d = el("div", p, "", "tab" + (active.id === t.id ? " on" : ""));
    d.draggable = true;
    d.ondragstart = (e) => e.dataTransfer.setData("window/tab", t.id);
    d.ondragover = (e) => e.preventDefault();
    d.ondrop = (e) => {
      let id = e.dataTransfer.getData("window/tab");
      if (id) send("move", id, i);
    };
    let ic = icon(
      t.busy
        ? "RotateCw"
        : t.sleep
          ? "Moon"
          : t.url
            ? "PanelsTopLeft"
            : "House",
    );
    if (t.busy) ic.classList.add("spin");
    d.append(ic);
    el("span", d, t.title || t.url || L("Новая вкладка", "New tab"));
    d.onclick = () => {
      hide();
      send("select", t.id);
    };
    btn(d, "X", L("Закрыть", "Close"), (e) => {
      e.stopPropagation();
      send("close", t.id);
    });
  }
  $("#wave").style.display = active.busy ? "block" : "none";
  if (document.activeElement !== addr) addr.value = active.url || "";
}
function chromeUI() {
  for (let id of ["left", "right", "win", "add"]) $("#" + id).replaceChildren();
  let action = (k) => () => {
    hide();
    send(k);
  };
  for (let [i, k, r, e] of [
    ["ChevronLeft", "back", "Назад", "Back"],
    ["ChevronRight", "forward", "Вперёд", "Forward"],
    ["RotateCw", "refresh", "Обновить", "Reload"],
    ["House", "home", "Домой", "Home"],
  ])
    btn($("#left"), i, L(r, e), action(k));
  for (let [i, k] of [
    ["Minus", "min"],
    ["Square", "max"],
    ["X", "exit"],
  ])
    btn($("#win"), i, k, action(k));
  btn($("#add"), "Plus", "Ctrl+T", action("new"));
  $("#drag").onmousedown = () => send("drag");
  $("#drag").ondblclick = action("max");
  addr.placeholder = L("Поиск или адрес сайта", "Search or enter an address");
  addr.onfocus = () => addr.select();
  addr.onkeydown = (e) => {
    if (e.key === "Enter") go(addr.value);
  };
  btn($("#right"), "Star", "Ctrl+D", bookmark);
  for (let k of ["downloads", "history", "settings", "menu"])
    btn(
      $("#right"),
      {
        downloads: "Download",
        history: "History",
        settings: "Settings2",
        menu: "Ellipsis",
      }[k],
      titles()[k],
      () => (page === k ? hide() : panel(k)),
    );
}
function hot(key, shift) {
  if (dlg.open) return;
  let a = {
    T: () => send("new"),
    W: () => send("close", active.id),
    L: () => addr.focus(),
    K: () => panel("find"),
    H: () => panel("history"),
    J: () => panel("downloads"),
    R: () => send("refresh"),
    N: () => shift && send("private"),
    D: bookmark,
    Tab: () =>
      send(
        "select",
        tabs[
          (tabs.indexOf(active) + (shift ? -1 : 1) + tabs.length) % tabs.length
        ].id,
      ),
  };
  a[key]?.();
}
function receive(d) {
  if ("start" in d) {
    inc = d.inc;
    cfg = Object.assign(defaults(), JSON.parse(d.start || "{}"));
    apply();
    chromeUI();
    draw();
    if (cfg.brand)
      brandFont(cfg.brand).then(() => {
        if (!cfg.seen && !inc) intro();
      });
    else if (!cfg.seen && !inc) intro();
    return;
  }
  if (d.tabs) {
    let change =
      active.id !== d.id ||
      !!active.url !== !!d.tabs.find((t) => t.id === d.id)?.url;
    tabs = d.tabs;
    active = tabs.find((t) => t.id === d.id) || {};
    blocked = d.blocked;
    renderTabs();
    if (change) {
      edit = false;
      hide();
      draw();
    }
    $("main").hidden = !!active.url;
    statusLine();
  }
  if (d.visit) {
    cfg.history.unshift({ url: d.visit, title: d.title, time: Date.now() });
    cfg.history.length = Math.min(1500, cfg.history.length);
    save();
  }
  if (d.job) {
    jobs[d.job] = d;
    if (page === "downloads") panel(page);
  }
  if (d.key) hot(d.key, d.shift);
  if (d.error) toast(d.error);
  if (d.update) {
    update = d.update;
    statusLine();
  }
  if (d.shot) toast(L("Снимок в буфере обмена", "Screenshot copied"));
  if (d.article) {
    panel("reader");
    let a = el("article", side, d.article);
    a.style = "white-space:pre-wrap;user-select:text;font:19px/1.65 Georgia";
    side.style.width = "min(780px,90%)";
  }
  if (d.stats && page === "stats")
    for (let x of d.stats) el("p", side, x.title + " · " + x.mb + " MB");
}
function intro() {
  let root = el("div", document.body);
  root.id = "intro";
  let line = el("div", root);
  ["Build ", "For ", "Motion"].forEach(
    (w, i) =>
      (el("span", line, w).style =
        "white-space:pre;animation-delay:" + i * 0.38 + "s"),
  );
  setTimeout(
    () =>
      line.animate([{}, { transform: "scale(.02)", opacity: 0 }], {
        duration: 540,
        fill: "forwards",
      }),
    2100,
  );
  setTimeout(() => {
    line.remove();
    line = el("div", root);
    line.style = "width:22px;height:22px;background:white;border-radius:50%";
    line.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], {
      duration: 300,
    });
  }, 2600);
  setTimeout(() => {
    line.remove();
    line = el("div", root);
    let img = el("img", line);
    img.src = "logo.png";
    img.animate(
      [
        { transform: "translateX(10vw) scale(.15)" },
        { transform: "translateX(10vw)" },
        {},
      ],
      { duration: 900 },
    );
    [..."window"].forEach(
      (c, i) =>
        (el("span", line, c).style.animationDelay = 0.71 + i * 0.085 + "s"),
    );
    let b = btn(
      root,
      "",
      L("Продолжить локально", "Continue locally"),
      () => {
        cfg.seen = true;
        save();
        root.remove();
      },
      "primary",
    );
    b.style =
      "position:absolute;top:68%;font-size:15px;padding:14px 26px;animation:focus .6s 1.6s both";
  }, 3000);
}

let brandFace;
async function brandFont(data) {
  try {
    let next;
    if (data) {
      let binary = atob(data.split(",")[1]);
      next = await new FontFace(
        "WindowBrand",
        Uint8Array.from(binary, (c) => c.charCodeAt(0)),
      ).load();
      document.fonts.add(next);
    }
    if (brandFace) document.fonts.delete(brandFace);
    brandFace = next;
    cfg.brand = data;
    return true;
  } catch {
    toast(L("Не удалось открыть шрифт", "Could not load font"));
    return false;
  }
}
function fontSettings() {
  el("h3", side, L("Шрифт заголовков и интро", "Display font"));
  let file = el("input", side);
  file.type = "file";
  file.accept = ".otf,.ttf,.woff2";
  file.onchange = () => {
    let f = file.files[0];
    if (!f) return;
    if (f.size > 5000000) return toast("Max 5 MB");
    let r = new FileReader();
    r.onload = async () => {
      if (await brandFont(r.result)) {
        save();
        toast(f.name);
      }
    };
    r.readAsDataURL(f);
  };
  let r = el("div", side, "", "row");
  btn(
    r,
    "",
    "Segoe UI",
    async () => {
      await brandFont(null);
      save();
    },
    "panelbtn",
  );
  btn(
    r,
    "",
    L("Повторить интро", "Replay intro"),
    () => {
      hide();
      intro();
    },
    "panelbtn",
  );
}
