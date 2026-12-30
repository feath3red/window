const pw = require("playwright");
(async () => {
  let c = (await import("@sparticuz/chromium")).default,
    b = await pw.chromium.launch({
      args: c.args,
      executablePath: await c.executablePath(),
    }),
    p = await b.newPage();
  p.on("console", (m) => console.log(m.text()));
  p.on("pageerror", console.log);
  await p.goto(require('url').pathToFileURL(__dirname+'/dist/ui/index.html').href);
  await p.evaluate(() => {
    document.querySelector("#intro")?.remove();
    receive({ tabs: [{ id: 1, title: "", url: "" }], id: 1, blocked: 0 });
  });
  await p.waitForTimeout(400);
  await p.screenshot({ path: "home.png" });
  await p.click("#tools button:last-child");
  await p.click("aside button");
  await p.mouse.move(640, 265);
  await p.mouse.down();
  await p.mouse.move(520, 175);
  await p.mouse.up();
  await p.reload();
  await p.evaluate(() => {
    document.querySelector("#intro")?.remove();
    panel("vault");
  });
  await p.fill("aside input", "example-pass-123");
  await p.click("aside .primary");
  await p.waitForSelector("aside form,aside label", { timeout: 30000 });
  await p.evaluate(() => panel("vault"));
  await p.fill("aside input", "example-wrong-123");
  await p.click("aside .primary");
  await p.waitForSelector("#toast:visible", { timeout: 30000 });
  console.log(await p.innerText("#toast"));
  console.log(
    await p.evaluate(() => {
      for (let k in titles()) panel(k);
      return cfg.items[0];
    }),
  );
  await b.close();
})();
