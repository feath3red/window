const themes = {
  "Obsidian Dark": ["#151618", "#f8f6f2", "#eeeeef"],
  "Warm Beige": ["#efe4d5", "#30251c", "#d5aa80"],
  "Mint Glass": ["#102420", "#eafff8", "#92ebca"],
  "Material Lavender": ["#211d30", "#f6f1ff", "#ccb6ff"],
  "Pure Light": ["#fafafa", "#18181a", "#abc9ff"],
  "AMOLED Black": ["#000000", "#ffffff", "#eeeeee"],
};
function widget(kind, x = 35, y = 27, w = 30, h = 12, text = "") {
  return {
    kind,
    x,
    y,
    w,
    h,
    text,
    size: 15,
    opacity: 100,
    radius: 36,
    angle: 0,
  };
}
function defaults() {
  return {
    theme: "Obsidian Dark",
    glass: 9,
    blur: 22,
    bg: "Mist",
    color: "#121212",
    motion: "Balanced",
    engine: "https://www.google.com/search?q=",
    sleep: 15,
    eco: true,
    filter: true,
    allowed: "",
    history: [],
    marks: [],
    layouts: [],
    items: [
      widget("clock", 30, 17, 40, 16),
      widget("date", 28, 34, 44, 5),
      widget("search", 26, 44, 48, 9),
      ...["YouTube", "GitHub", "Gmail", "Telegram"].map((s, i) => ({
        ...widget("link", 33 + i * 9, 59, 7, 13, s),
        url: [
          "youtube.com",
          "github.com",
          "mail.google.com",
          "web.telegram.org",
        ][i],
        icon: ["Youtube", "Github", "Mail", "Send"][i],
      })),
    ],
  };
}
function apply() {
  let [bg, fg, a] = themes[cfg.theme],
    s = document.documentElement.style;
  for (let [k, v] of Object.entries({
    bg,
    fg,
    a: cfg.accent || a,
    glass: cfg.glass + "%",
    blur: cfg.blur + "px",
    time: cfg.motion === "Ultra Expressive" ? ".48s" : ".24s",
  }))
    s.setProperty("--" + k, v);
  s.colorScheme = ["Pure Light", "Warm Beige"].includes(cfg.theme)
    ? "light"
    : "dark";
  document.body.classList.toggle("lite", cfg.motion === "Lite");
  document.body.classList.toggle("vertical", !!cfg.vertical);
  send("prefs", cfg.sleep, !!cfg.vertical, cfg.eco, cfg.filter, cfg.allowed);
  wallpaper();
}
function wallpaper() {
  let c = $("canvas"),
    g = c.getContext("2d"),
    mode = cfg.bg;
  $("main").classList.toggle("mist", mode === "Mist");
  $("#wall").style.backgroundImage =
    mode === "Mist"
      ? "url(mist.jpg)"
      : mode === "Photo" && cfg.photo
        ? "url(" + cfg.photo + ")"
        : "none";
  $("#wall").style.backgroundColor =
    mode === "Solid" ? cfg.color : "transparent";
  c.width = 1800;
  c.height = 1000;
  c.classList.toggle("unused", false);
  $("main").classList.toggle("live", mode === "Live");
  if (["Solid", "Photo", "Minimal", "Mist"].includes(mode)) return;
  let [bg, fg, a] = themes[cfg.theme];
  a = cfg.accent || a;
  for (let [x, y, r] of [
    [130, 850, 950],
    [1690, 220, 780],
  ]) {
    let f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, a + "45");
    f.addColorStop(1, a + "00");
    g.fillStyle = f;
    g.fillRect(0, 0, 1800, 1000);
  }
  if (mode === "Gradient") return;
  for (let flip of [0, 1]) {
    g.save();
    if (flip) g.setTransform(-1, 0, 0, -1, 1800, 1000);
    for (let i = 0; i < 320; i++) {
      let t = i / 320;
      g.beginPath();
      g.moveTo(-20, 200 + 620 * t);
      g.bezierCurveTo(
        520 - t * 200,
        450 + 600 * t,
        150 + 740 * t,
        1040 - 190 * t,
        1420,
        1140 + t * 350,
      );
      g.strokeStyle = i < 90 ? fg : a;
      g.globalAlpha =
        0.025 + 0.37 * Math.exp(-i / 40) + 0.11 * Math.pow(Math.sin(t * 7), 6);
      g.lineWidth = 1.35;
      g.stroke();
    }
    g.restore();
  }
  g.globalAlpha = 1;
}
function statusLine() {
  let s = $("#status");
  s.replaceChildren();
  s.append(
    icon(inc ? "Moon" : "ShieldCheck"),
    inc
      ? L("Редис · IP виден сайтам", "Private · IP visible")
      : L("Заблокировано · ", "Blocked · ") + blocked,
  );
  if (update)
    btn(s, "", "↑ " + update, () =>
      go("https://github.com/feath3red/window/releases/latest"),
    );
}
function position(e, w) {
  Object.assign(e.style, {
    left: w.x + "%",
    top: w.y + "%",
    width: w.w + "%",
    height: w.h + "%",
    fontSize: w.size + "px",
    opacity: edit ? 1 : w.opacity / 100,
    transform: edit ? "" : "rotate(" + w.angle + "deg)",
    color: w.color || "",
    fontFamily: w.font || "",
    borderRadius: w.radius + "px",
  });
}
function tick() {
  let now = new Date(),
    loc = cfg.en ? "en-GB" : "ru-RU";
  for (let e of document.querySelectorAll(".clock"))
    e.textContent = now.toLocaleTimeString(loc, {
      hour: "2-digit",
      minute: "2-digit",
      second: cfg.seconds ? "2-digit" : undefined,
    });
  for (let e of document.querySelectorAll(".date"))
    e.textContent = now.toLocaleDateString(loc, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
}
function draw() {
  board.replaceChildren();
  board.classList.toggle("edit", edit);
  for (let w of cfg.items) {
    let d = el(
      "div",
      board,
      "",
      "widget " +
        (w.kind === "clock" ? "time" : w.kind) +
        (w.glass ? " glass" : ""),
    );
    position(d, w);
    if (w.kind === "clock") el("div", d, "", "clock");
    if (w.kind === "text") el("span", d, w.text);
    if (w.kind === "hello")
      el(
        "span",
        d,
        new Date().getHours() < 12
          ? L("Доброе утро", "Good morning")
          : L("Привет", "Hello"),
      );
    if (w.kind === "search") {
      let r = el("div", d, "", "glass row search");
      r.style.borderRadius = w.radius + "px";
      r.append(icon("Search"));
      let q = el("input", r);
      q.placeholder = w.text || L("Искать в интернете", "Search the web");
      q.onkeydown = (e) => {
        if (e.key === "Enter") go(q.value);
      };
      btn(r, "ArrowRight", "Enter", () => go(q.value));
    }
    if (w.kind === "note") {
      let n = el("textarea", d);
      n.style.height = "100%";
      n.value = w.text;
      n.onchange = () => {
        w.text = n.value;
        save();
      };
    }
    if (w.kind === "image" && w.photo) {
      let img = el("img", d);
      img.src = w.photo;
      img.style =
        "width:100%;height:100%;object-fit:cover;border-radius:inherit";
    }
    if (w.kind === "link") {
      let b = btn(
        d,
        Object.hasOwn(icons, w.icon) ? w.icon : null,
        w.text,
        () => go(w.url),
        "tile",
        false,
      );
      if (!Object.hasOwn(icons, w.icon))
        b.textContent = w.icon || w.text[0] || "↗";
      if (w.photo) {
        b.replaceChildren();
        let img = el("img", b);
        img.src = w.photo;
        img.style = "width:100%;height:100%;object-fit:contain";
      }
      el("span", d, (w.pin ? "• " : "") + w.text);
      btn(d, "Ellipsis", L("Изменить", "Edit"), () => inspector(w), "more");
    }
    if (edit)
      d.onpointerdown = (e) => {
        let x = e.clientX,
          y = e.clientY,
          start = { ...w },
          m = d.getBoundingClientRect(),
          resize = x > m.right - 14 && y > m.bottom - 14,
          moved = false;
        d.setPointerCapture(e.pointerId);
        d.onpointermove = (f) => {
          if (w.pin) return;
          let a = ((f.clientX - x) * 100) / board.clientWidth,
            b = ((f.clientY - y) * 100) / board.clientHeight;
          if (Math.abs(a) + Math.abs(b) < 0.35) return;
          moved = true;
          if (resize) {
            w.w = Math.min(100 - w.x, Math.max(4, start.w + a));
            w.h = Math.min(100 - w.y, Math.max(3, start.h + b));
          } else {
            w.x = Math.max(0, Math.min(100 - w.w, start.x + a));
            w.y = Math.max(0, Math.min(100 - w.h, start.y + b));
          }
          position(d, w);
        };
        d.onpointerup = () => {
          d.onpointermove = null;
          if (!moved) inspector(w);
          else save();
        };
      };
  }
  tick();
  statusLine();
  let p = $("#tools");
  p.replaceChildren();
  if (edit) {
    btn(p, "Plus", L("Виджет", "Widget"), () => panel("studio"), "pill", true);
    btn(
      p,
      "Check",
      L("Готово", "Done"),
      () => {
        edit = false;
        hide();
        draw();
        save();
      },
      "primary",
      true,
    );
  } else {
    btn(p, "Plus", L("Добавить сайт", "Add site"), () => add("link"), "pill");
    btn(
      p,
      "SlidersHorizontal",
      L("Настроить", "Customize"),
      () => {
        edit = true;
        draw();
        panel("studio");
      },
      "pill",
      true,
    );
  }
}
function add(k) {
  let w = widget(k, 38, 5, k === "link" ? 8 : 28, k === "image" ? 28 : 13);
  inspector(w, true);
}
function photo(p, obj, key, fn) {
  let input = el("input", p);
  input.type = "file";
  input.accept = "image/png,image/jpeg,image/webp,image/gif";
  input.onchange = () => {
    let file = input.files[0];
    if (!file) return;
    if (file.size > 5000000) return toast("Max 5 MB");
    let r = new FileReader();
    r.onload = () => {
      if (/^data:image\/(png|jpeg|webp|gif);base64,/.test(r.result)) {
        obj[key] = r.result;
        fn();
      }
    };
    r.readAsDataURL(file);
  };
}
function inspector(orig, fresh = false) {
  let w = { ...orig };
  dlg.replaceChildren();
  dlg.showModal();
  head(dlg, L("Элемент", "Widget"), () => dlg.close());
  const f = (k, label, type) => field(dlg, w, k, label, type, () => {});
  if (["text", "link", "note", "search"].includes(w.kind))
    f("text", L("Текст", "Text"));
  if (w.kind === "link") {
    f("url", "URL");
    f("icon", L("Значок или эмодзи", "Icon or emoji"));
  }
  if (["link", "image"].includes(w.kind)) photo(dlg, w, "photo", () => {});
  f("pin", L("Закрепить", "Pin"), "checkbox");
  f("glass", "Liquid Glass", "checkbox");
  f("color", L("Цвет", "Color"), "color");
  f("font", L("Шрифт", "Font"), [
    "Segoe UI",
    "Arial",
    "Georgia",
    "Consolas",
    "Verdana",
    "Impact",
    "Trebuchet MS",
  ]);
  for (let [k, r, e, min, max] of [
    ["size", "Кегль", "Size", 8, 140],
    ["radius", "Скругление", "Radius", 0, 99],
    ["opacity", "Непрозрачность", "Opacity", 5, 100],
    ["angle", "Поворот", "Rotation", -180, 180],
  ])
    range(dlg, w, k, L(r, e), min, max, () => {});
  let r = el("div", dlg, "", "row");
  function finish() {
    dlg.close();
    draw();
    save();
  }
  if (!fresh) {
    btn(r, "Trash2", L("Удалить", "Delete"), () => {
      cfg.items.splice(cfg.items.indexOf(orig), 1);
      finish();
    });
    btn(r, "", L("Копия", "Copy"), () => {
      cfg.items.push({ ...w, x: 0, y: 0 });
      finish();
    });
  }
  btn(
    r,
    "",
    L("На передний план", "Bring forward"),
    () => {
      if (!fresh) cfg.items.splice(cfg.items.indexOf(orig), 1);
      cfg.items.push(w);
      finish();
    },
    "panelbtn",
  );
  btn(
    r,
    "Check",
    "OK",
    () => {
      if (fresh) cfg.items.push(w);
      else Object.assign(orig, w);
      finish();
    },
    "primary",
  );
}
