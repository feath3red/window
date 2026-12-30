function titles() {
  return {
    studio: L("Стартовая страница", "Start page"),
    settings: L("Настройки", "Settings"),
    menu: L("Инструменты", "Tools"),
    history: L("История", "History"),
    downloads: L("Загрузки", "Downloads"),
    bookmarks: L("Закладки", "Bookmarks"),
    find: L("Команды", "Commands"),
    vault: L("Сейф", "Vault"),
    reader: L("Чтение", "Reader"),
    stats: L("Память процессов", "Process memory"),
    notes: L("Заметки", "Notes"),
  };
}
function head(p, t, close) {
  let r = el("div", p, "", "row");
  el("h2", r, t);
  btn(r, "X", "Esc", close);
}
function field(p, obj, k, label, type = "text", cb = refresh) {
  let r = el("label", p, label),
    sel = Array.isArray(type),
    e = el(sel ? "select" : "input", r);
  if (sel)
    for (let s of type) {
      let o = el(
        "option",
        e,
        s.startsWith?.("https:") ? new URL(s).hostname.replace("www.", "") : s,
      );
      o.value = s;
    }
  else e.type = type;
  let prop = type === "checkbox" ? "checked" : "value";
  e[prop] = obj[k] ?? "";
  e.onchange = () => {
    obj[k] = e[prop];
    cb();
  };
  return e;
}
function range(p, obj, k, label, min, max, cb = refresh) {
  let e = field(p, obj, k, label + " · " + obj[k], "range", cb);
  e.min = min;
  e.max = max;
  e.value = obj[k];
  e.oninput = () => {
    e.parentElement.firstChild.textContent = label + " · " + e.value;
    obj[k] = +e.value;
    cb();
  };
  e.onchange = null;
}
function refresh() {
  apply();
  draw();
  save();
}
function bookmark() {
  if (!active.url) return panel("bookmarks");
  let i = cfg.marks.findIndex((t) => t.url === active.url);
  if (i < 0) cfg.marks.unshift({ title: active.title, url: active.url });
  else cfg.marks.splice(i, 1);
  save();
  panel("bookmarks");
}
function panel(k) {
  page = k;
  side.dataset.page = k;
  side.scrollTop = 0;
  side.hidden = false;
  side.style.width = "";
  side.replaceChildren();
  send("overlay", true);
  head(side, titles()[k], hide);
  let row = () => el("div", side, "", "row"),
    sub = (t) => el("h3", side, t),
    b = (i, t, f) => btn(side, i, t, f, "", true),
    f = (key, r, e, type, cb) => field(side, cfg, key, L(r, e), type, cb);
  if (k === "studio") {
    el(
      "p",
      side,
      L(
        "Закрой панель и перетаскивай элементы. Тяни за точку для изменения размера. Клик открывает свойства.",
        "Close this panel and drag widgets. Resize with the dot. Click to edit.",
      ),
    );
    let r = row();
    for (let [id, ru, en] of [
      ["clock", "Часы", "Clock"],
      ["date", "Дата", "Date"],
      ["search", "Поиск", "Search"],
      ["text", "Текст", "Text"],
      ["hello", "Приветствие", "Greeting"],
      ["note", "Заметка", "Note"],
      ["image", "Фото", "Image"],
      ["link", "Сайт", "Site"],
    ])
      btn(
        r,
        "",
        L(ru, en),
        () => {
          hide();
          add(id);
        },
        "panelbtn",
      );
    f("seconds", "Секунды", "Seconds", "checkbox");
    f("bg", "Фон", "Wallpaper", [
      "Mist",
      "Silk",
      "Live",
      "Gradient",
      "Minimal",
      "Solid",
      "Photo",
    ]);
    f("color", "Однотонный фон", "Solid color", "color");
    photo(side, cfg, "photo", () => {
      cfg.bg = "Photo";
      refresh();
      panel(k);
    });
    sub(L("Мои макеты", "My layouts"));
    let n = el("input", side);
    n.placeholder = L("Название", "Name");
    b("Plus", L("Сохранить макет", "Save layout"), () => {
      let { items, bg, color, photo, theme, accent } = cfg;
      cfg.layouts.push({
        name: n.value || "Layout " + (cfg.layouts.length + 1),
        data: structuredClone({ items, bg, color, photo, theme, accent }),
      });
      save();
      panel(k);
    });
    cfg.layouts.forEach((v, i) => {
      let r = row();
      btn(r, "", v.name, () => {
        Object.assign(cfg, structuredClone(v.data));
        refresh();
        hide();
      });
      btn(r, "Trash2", "×", () => {
        cfg.layouts.splice(i, 1);
        panel(k);
        save();
      });
    });
    b("RotateCw", L("Вернуть стандартную сетку", "Default layout"), () => {
      cfg.items = defaults().items;
      refresh();
      hide();
    });
    sub(L("Слои", "Layers"));
    cfg.items.forEach((w) => b("Pencil", w.text || w.kind, () => inspector(w)));
  }
  if (k === "settings") {
    sub("Appearance");
    f("theme", "Тема", "Theme", Object.keys(themes), () => {
      cfg.accent = null;
      document.startViewTransition
        ? document.startViewTransition(refresh)
        : refresh();
    });
    const accentInput = f("accent", "Акцент", "Accent", "color");
    accentInput.value = cfg.accent || themes[cfg.theme][2];
    range(side, cfg, "glass", L("Плотность стекла", "Glass tint"), 1, 35);
    range(side, cfg, "blur", L("Размытие", "Blur"), 0, 48);
    f("vertical", "Вкладки сбоку", "Vertical tabs", "checkbox");
    f("engine", "Поисковик", "Search engine", [
      "https://www.google.com/search?q=",
      "https://duckduckgo.com/?q=",
      "https://www.bing.com/search?q=",
      "https://ya.ru/search/?text=",
    ]);
    fontSettings();
    sub(L("Оптимизация", "Performance"));
    f("motion", "Анимации", "Motion", ["Balanced", "Ultra Expressive", "Lite"]);
    f(
      "sleep",
      "Сон через мин. · 0 выкл. Состояние страниц теряется",
      "Unload after min · 0 off. Page state lost",
      ["0", "1", "5", "15", "30"],
    );
    f(
      "eco",
      "Приостанавливать скрытые вкладки",
      "Suspend hidden tabs",
      "checkbox",
    );
    b("PanelsTopLeft", titles().stats, () => panel("stats"));
    sub(L("Приватность", "Privacy"));
    f(
      "filter",
      "Базовая блокировка трекеров",
      "Basic tracker filter",
      "checkbox",
    );
    f(
      "allowed",
      "Исключения через запятую",
      "Allowed domains, comma separated",
      "text",
    );
    if (active.url)
      b("Trash2", L("Очистить данные профиля", "Clear profile data"), () => {
        if (confirm(L("Удалить данные сайтов?", "Clear site data?")))
          send("clear");
      });
    sub("window · 0.1.2 · © feath3red");
    b("ArrowUpRight", "GitHub Releases", () =>
      go("https://github.com/feath3red/window/releases/latest"),
    );
  }
  if (k === "menu") {
    if (!inc)
      b("House", "Welcome to window", () => {
        hide();
        send("home");
        welcome();
      });
    for (let [id, i] of Object.entries({
      bookmarks: "Star",
      notes: "NotebookPen",
      find: "Search",
      vault: "Lock",
    }))
      b(i, titles()[id], () => panel(id));
    b("Moon", L("Редис-инкогнито", "Private window"), () => {
      hide();
      send("private");
    });
    if (active.url) {
      for (let [id, i, r, e] of [
        ["shot", "Camera", "Снимок в буфер", "Copy screenshot"],
        [
          "pip",
          "PictureInPicture2",
          "Картинка в картинке",
          "Picture in picture",
        ],
        ["read", "BookOpen", "Читать", "Read"],
      ])
        b(i, L(r, e), () => {
          hide();
          send(id);
        });
      sub("Split View");
      b("X", L("Одна вкладка", "Single tab"), () => {
        hide();
        send("split", 0);
      });
      for (let t of tabs)
        if (t !== active && t.url)
          b("Columns2", t.title || t.url, () => {
            hide();
            send("split", t.id);
          });
    }
    b("Plus", L("Сохранить вкладки", "Save tabs"), () => {
      cfg.session = tabs.map((t) => t.url).filter(Boolean);
      save();
      panel(k);
    });
    if (cfg.session)
      b("PanelsTopLeft", L("Открыть сохранённые", "Restore tabs"), () => {
        hide();
        cfg.session.forEach((url) => send("new", url));
      });
  }
  if (k === "notes") {
    let n = el("textarea", side);
    n.value = cfg.notes || "";
    n.oninput = () => {
      cfg.notes = n.value;
      save();
    };
  }
  if (k === "stats") send("stats");
  if (k === "downloads") {
    if (!Object.keys(jobs).length)
      el("p", side, L("Загрузок пока нет", "No downloads yet"));
    for (let j of Object.values(jobs)) {
      b(
        "Download",
        j.file + " · " + (j.got / 1048576).toFixed(1) + " MB · " + j.status,
        () => send("job", j.job),
      );
      el("div", side, "", "progress").style.width =
        (j.total ? (100 * j.got) / j.total : 100) + "%";
    }
  }
  if (["find", "bookmarks", "history"].includes(k)) {
    let input = el("input", side);
    input.placeholder = L("Поиск", "Search");
    input.focus();
    if (k === "history")
      b("Trash2", L("Очистить историю", "Clear history"), () => {
        if (confirm("?")) {
          cfg.history = [];
          save();
          panel(k);
        }
      });
    let list = el("div", side);
    function results() {
      list.replaceChildren();
      let find = k === "find",
        arr = find
          ? [
              ...["settings", "history", "downloads", "bookmarks"].map(
                (id) => ({ title: titles()[id], cmd: id }),
              ),
              ...tabs,
              ...cfg.marks,
              ...cfg.history,
            ]
          : k === "history"
            ? cfg.history
            : cfg.marks;
      for (let x of arr
        .filter((v) =>
          [
            v.title,
            v.url,
            v.time ? new Date(v.time).toLocaleString("en-GB") : "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(input.value.toLowerCase()),
        )
        .slice(0, 100)) {
        let r = el("div", list, "", "row");
        btn(
          r,
          "",
          x.title || x.url || "window",
          () => {
            hide();
            if (x.cmd) panel(x.cmd);
            else if (x.id) send("select", x.id);
            else go(x.url);
          },
          "clip",
        );
        if (!find)
          btn(r, "X", "×", () => {
            arr.splice(arr.indexOf(x), 1);
            save();
            results();
          });
        if (x.time)
          el(
            "small",
            list,
            new Date(x.time).toLocaleString("en-GB") +
              " · " +
              new URL(x.url).hostname,
          );
      }
    }
    results();
    input.oninput = results;
    input.onkeydown = (e) => {
      if (e.key === "Enter") list.querySelector("button")?.click();
    };
  }
  if (k === "vault") vault();
}
async function vault() {
  let p = side,
    enc = new TextEncoder(),
    buf = (s) => Uint8Array.from(atob(s), (x) => x.charCodeAt(0)),
    base = (a) =>
      Array.from(new Uint8Array(a), (v) => String.fromCharCode(v)).join(""),
    rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
  el(
    "p",
    p,
    L(
      "Локальный сейф · от 12 символов. Без восстановления. Не храните CVV.",
      "Local vault · 12+ characters. No recovery. Never store CVV.",
    ),
  );
  let pass = el("input", p);
  pass.type = "password";
  pass.placeholder = L("Мастер-пароль", "Master password");
  btn(
    p,
    "Lock",
    cfg.box ? L("Открыть", "Unlock") : L("Создать", "Create"),
    async () => {
      if (pass.value.length < 12) return toast("12+");
      try {
        let box = cfg.box,
          salt = box ? buf(box.salt) : rnd(16),
          s = crypto.subtle;
        let material = await s.importKey(
          "raw",
          enc.encode(pass.value),
          "PBKDF2",
          false,
          ["deriveKey"],
        );
        pass.value = "";
        let key = await s.deriveKey(
          { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
          material,
          { name: "AES-GCM", length: 256 },
          false,
          ["encrypt", "decrypt"],
        );
        let rows = box
          ? JSON.parse(
              new TextDecoder().decode(
                await s.decrypt(
                  { name: "AES-GCM", iv: buf(box.iv) },
                  key,
                  buf(box.data),
                ),
              ),
            )
          : [];
        async function store() {
          let iv = rnd(12),
            data = await s.encrypt(
              { name: "AES-GCM", iv },
              key,
              enc.encode(JSON.stringify(rows)),
            );
          cfg.box = {
            salt: btoa(base(salt)),
            iv: btoa(base(iv)),
            data: btoa(base(data)),
          };
          save();
        }
        if (!box) await store();
        if (page !== "vault") return;
        p.replaceChildren();
        head(p, titles().vault, hide);
        let form = el("div", p),
          obj = {};
        field(
          form,
          obj,
          "name",
          L("Сайт или карта", "Site or card"),
          "text",
          () => {},
        );
        field(
          form,
          obj,
          "user",
          L("Логин или имя и срок", "Login or name and expiry"),
          "text",
          () => {},
        );
        let secret = field(
          form,
          obj,
          "secret",
          L("Пароль или номер карты", "Password or card number"),
          "password",
          () => {},
        );
        btn(form, "", "⚄", () => (secret.value = btoa(base(rnd(18)))));
        let list = el("div", p);
        function show() {
          list.replaceChildren();
          rows.forEach((v, i) => {
            let r = el("div", list, "", "row");
            btn(r, "", v.name + " · " + v.user, () => {
              let f = el("input", list);
              f.value = v.secret;
              setTimeout(() => f.remove(), 10000);
            });
            btn(r, "Trash2", "×", async () => {
              rows.splice(i, 1);
              await store();
              show();
            });
          });
        }
        btn(
          form,
          "Plus",
          L("Сохранить", "Save"),
          async () => {
            if (obj.name && secret.value) {
              rows.push({ ...obj, secret: secret.value });
              secret.value = "";
              await store();
              show();
            }
          },
          "primary",
          true,
        );
        show();
        setTimeout(() => {
          if (form.isConnected) hide();
        }, 60000);
      } catch (err) {
        toast(L("Сейф не открыт", "Unlock failed"));
      }
    },
    "primary",
    true,
  );
}
document.onkeydown = (e) => {
  if (e.key === "Escape") {
    hide();
    if (!dlg.open) {
      edit = false;
      draw();
    }
  }
};
host?.addEventListener("message", (e) => receive(e.data));
if (host) send("init");
else receive({ start: localStorage.windowCfg || "", inc: false });
setInterval(tick, 1000);
