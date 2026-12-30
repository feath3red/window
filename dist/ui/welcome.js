function welcome() {
  const p = el("div", document.body);
  p.id = "welcome";
  const card = el("div", p, "", "setupCard");
  const brand = el("div", card, "", "wordmark");
  el("img", brand).src = "logo.png";
  brand.append("window");
  el("h1", card, "Welcome to window");
  el("p", card, "Choose how your browser looks and works.");
  const fields = el("div", card, "", "choices");
  const draft = {
    theme: cfg.theme,
    vertical: cfg.vertical,
    engine: cfg.engine,
  };
  function choice(label, key, options) {
    const row = el("div", fields, "", "choice");
    el("span", row, label);
    const select = el("select", row);
    for (let [text, value] of options) {
      const o = el("option", select, text);
      o.selected = draft[key] === value;
    }
    select.onchange = () => {
      draft[key] = options[select.selectedIndex][1];
      if (key === "theme") {
        card.style.setProperty("--swatch", themes[draft.theme][2]);
        p.style.backgroundColor = themes[draft.theme][0];
      }
    };
  }
  choice(
    "Theme",
    "theme",
    Object.keys(themes).map((x) => [x, x]),
  );
  choice("Tabs", "vertical", [
    ["Across the top", false],
    ["On the left", true],
  ]);
  choice("Search engine", "engine", [
    ["Google", "https://www.google.com/search?q="],
    ["DuckDuckGo", "https://duckduckgo.com/?q="],
    ["Bing", "https://www.bing.com/search?q="],
    ["Yandex", "https://ya.ru/search/?text="],
  ]);
  btn(
    card,
    "ArrowRight",
    "Start browsing",
    () => {
      if (draft.theme !== cfg.theme) cfg.accent = null;
      Object.assign(cfg, draft, { welcome12: true, seenInk: true });
      refresh();
      enterBoard();
      p.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 320,
        fill: "forwards",
      }).onfinish = () => p.remove();
      $("main").animate([{ transform: "scale(1.04)" }, {}], {
        duration: 740,
        easing: "ease-out",
      });
    },
    "start",
    true,
  );
  el("small", card, "Local profile  ·  No sign-in required");
}
