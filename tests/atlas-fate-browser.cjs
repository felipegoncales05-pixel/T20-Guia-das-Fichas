/* Exercita a rota publicada, todas as manifestações e falhas de mídia em Chromium. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const site = pathToFileURL(path.resolve(__dirname, "../index.html")).href;
const baseline = process.env.T20_FATE_BASELINE;
const captures = process.env.T20_FATE_SCREENSHOTS;
const portraitSources = require("../assets/card-art/fate-portrait-sources.json");
const mediaAudit = require("../docs/atlas-fate/media-audit.json").registros;
const fixtureArt = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480"><path fill="#bad8e3" d="M0 0h360v480H0z"/><circle cx="180" cy="170" r="70" fill="#193957"/></svg>';
const widths = [360, 390, 768, 1024, 1440];
const card = (page, id) => page.locator('[data-atlas-record="fate-' + id + '"]');
const link = card => card.locator(".atlas-result-actions a");
const classChip = (page, name) => page.locator('[data-atlas-fate-class="' + name + '"]');
const variant = (card, key) => card.locator('[data-atlas-variant="' + key + '"]');
const search = (page, text) => page.locator("#atlasSearch").fill(text);
const reset = page => page.locator("[data-atlas-reset]").click();

async function capture(page, name, selector) {
  const width = page.viewportSize().width;
  if (!captures || ![390, 1440].includes(width)) return;
  await page.evaluate(selector => {
    const element = selector && document.querySelector(selector);
    window.scrollTo(0, element ? window.scrollY + element.getBoundingClientRect().top - 101 : 0);
  }, selector);
  fs.mkdirSync(captures, { recursive: true });
  await page.screenshot({ path: path.join(captures, width + "-" + name + ".jpg"), quality: 88, animations: "disabled" });
}

async function noOverflow(page, mode) {
  const metrics = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    body: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
    controls: [...document.querySelectorAll(".fate-archive-root :is(button,select,input)")].every(element => {
      const { left, right } = element.getBoundingClientRect();
      return !element.getClientRects().length || (left >= -1 && right <= document.documentElement.clientWidth + 1);
    })
  }));
  assert.ok(metrics.body <= metrics.viewport + 1 && metrics.controls, mode + " · " + JSON.stringify(metrics));
}

async function verifyForm(record, id, key, fateClass, t20Class) {
  assert.equal(await record.getAttribute("data-fate-key"), key);
  const href = await link(record).getAttribute("href");
  assert.equal(href, "#/fate-" + id + "/" + key + "/overview");
  assert.equal(await record.locator("figcaption").textContent(), fateClass);
  if (t20Class) assert.equal(await record.locator(".fate-data dd").first().textContent(), t20Class);
  assert.equal(await variant(record, key).getAttribute("aria-pressed"), "true");
}

async function verifyViewport(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: width > 900 ? 1040 : 920 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route(/^https?:\/\//, route => route.abort());
  if (baseline && [390, 1440].includes(width)) {
    await page.goto(baseline + "#/atlas/fate");
    await capture(page, "antes", null);
  }
  const route = "#/atlas/fate";
  await page.goto(site + (width === 1440 ? "#/atlas" : route));
  if (width === 1440) await page.locator("#atlasUniverse").selectOption("fate");
  const archive = page.locator(".fate-archive-root");
  await archive.waitFor();
  assert.equal(new URL(page.url()).hash, route);
  assert.equal(await archive.getAttribute("data-fate-layout"), "saint");
  assert.equal(await page.locator("#atlasResultCount").textContent(), "98 DE 98 DOSSIÊS · PÁGINA 1 / 9");
  assert.equal(await page.locator("[data-atlas-record]").count(), 12);
  assert.equal(await page.locator(".fate-hero-stats dd").allTextContents().then(value => value.join("/")), "98/50/10");
  assert.equal(await classChip(page, "Saber").getAttribute("aria-label"), "Saber · 18 dossiês");
  const expectedPortraits = await page.locator("#atlasResults [data-fate-key]").evaluateAll((cards, sources) =>
    cards.filter(element => sources.some(source => source.id === element.dataset.atlasRecord && source.key === element.dataset.fateKey)).length,
    portraitSources);
  assert.equal(await page.locator("#atlasResults img[data-fate-portrait]").count(), expectedPortraits);
  const posterCards = page.locator("#atlasResults img.fate-dossier-poster");
  assert.equal(await posterCards.count(), 12 - expectedPortraits, "As formas sem retrato reutilizam o pôster do próprio dossiê");
  if (await posterCards.count()) {
    const sample = posterCards.first();
    assert.match(await sample.getAttribute("src"), /^data:image\/svg\+xml;charset=utf-8,/);
    assert.match(await sample.getAttribute("alt"), /Pôster editorial do dossiê/);
    assert.deepEqual(await sample.evaluate(async img => {
      await img.scrollIntoView({ block: "nearest" });
      await img.decode();
      return [img.naturalWidth, img.naturalHeight, getComputedStyle(img).opacity];
    }), [600, 840, "1"]);
    assert.ok(await page.locator("#atlasResults .fate-dossier-poster-label").first().isVisible());
  }
  await noOverflow(page, "Cabeçalho");
  await capture(page, "depois", null);

  if (width === 390) await search(page, "artoria pendragon");
  for (const layout of ["saint", "database", "spirit"]) {
    const switcher = page.locator('[data-atlas-fate-layout="' + layout + '"]');
    await switcher.click();
    assert.equal(await switcher.getAttribute("aria-pressed"), "true");
    assert.equal(await archive.getAttribute("data-fate-layout"), layout);
    await noOverflow(page, "Galeria " + layout);
    await capture(page, layout, "#atlasResults");
  }
  await page.locator('[data-atlas-view-switch="list"]').click();
  assert.equal(await archive.getAttribute("data-atlas-view"), "list");
  await noOverflow(page, "Lista");
  await capture(page, "lista", "#atlasResults");
  await page.locator('[data-atlas-view-switch="gallery"]').click();
  await reset(page);
  await page.locator('[data-atlas-page="1"]').click();
  assert.match(await page.locator("#atlasResultCount").textContent(), /2 \/ 9$/);
  assert.equal(await page.locator("[data-atlas-record]").count(), 12);
  await page.locator('[data-atlas-page="-1"]').click();

  await page.locator("#atlasContinuity").selectOption("fate/zero");
  assert.deepEqual([...new Set(await page.locator(".fate-card-register span:last-child").allTextContents())], ["Fate/Zero"]);
  await reset(page);
  await page.locator("#atlasFateWork").selectOption("Fate/Zero");
  assert.deepEqual([...new Set(await page.locator(".fate-card-register span:last-child").allTextContents())], ["Fate/Zero"]);
  await reset(page);
  await page.locator("#atlasClass").selectOption("Paladino");
  assert.ok((await page.locator(".fate-card .fate-data dd:nth-child(2)").allTextContents()).includes("Paladino"));
  assert.ok((await page.locator(".fate-card .fate-data>div:first-child dd").allTextContents()).every(value => /^Paladino\b/.test(value)));
  await reset(page);
  await page.locator("#atlasRace").selectOption("Suraggel Aggelus");
  assert.ok((await page.locator(".fate-card .fate-data>div:nth-child(2) dd").allTextContents()).every(value => value === "Suraggel Aggelus"));
  await reset(page);
  await page.locator("#atlasSort").selectOption("name-desc");
  const names = await page.locator(".fate-card h3").allTextContents();
  assert.deepEqual(names, [...names].sort((a, b) => b.localeCompare(a, "pt-BR", { sensitivity: "base", numeric: true })));
  await reset(page);

  await page.locator("#atlasSearch").focus();
  await page.keyboard.type("artoria avalon");
  assert.equal(await page.evaluate(() => document.activeElement.id), "atlasSearch");
  const artoria = card(page, "artoria");
  await verifyForm(artoria, "artoria", "caster", "Caster Artoria");
  assert.equal(await page.locator("[data-atlas-record]").count(), 1);
  assert.equal(await classChip(page, "Caster").getAttribute("aria-label"), "Caster · 1 dossiê");
  assert.equal(await classChip(page, "Saber").getAttribute("aria-label"), "Saber · 0 dossiês");
  await classChip(page, "Saber").press("Enter");
  assert.equal(await page.locator(".atlas-empty").count(), 1);
  assert.equal(await classChip(page, "Saber").getAttribute("aria-pressed"), "true");
  assert.ok(await classChip(page, "Saber").evaluate(element => element === document.activeElement && getComputedStyle(element).outlineStyle !== "none"));
  await reset(page);

  await search(page, "artoria pendragon");
  await verifyForm(artoria, "artoria", "principal", "Saber", "Paladino");
  await artoria.locator("[data-atlas-compare]").click();
  await variant(artoria, "alter").click();
  await verifyForm(artoria, "artoria", "alter", "Saber Alter", "Guerreiro");
  await capture(page, "manifestacao", "#atlasResults");
  await artoria.locator("[data-atlas-compare]").click();
  await page.locator("[data-atlas-expand-compare]").click();
  assert.deepEqual(await page.locator(".fate-compare-entry figcaption").allTextContents(), ["Saber", "Saber Alter"]);
  assert.deepEqual(await page.locator(".fate-compare-entry a").evaluateAll(links => links.map(link => link.hash)), [
    "#/fate-artoria/principal/overview", "#/fate-artoria/alter/overview"
  ]);
  await noOverflow(page, "Comparação");
  await capture(page, "comparacao", "#atlasComparison");
  await page.locator("[data-atlas-clear-compare]").click();
  await variant(artoria, "lancer").click();
  await verifyForm(artoria, "artoria", "lancer", "Lancer");
  await link(artoria).click();
  await page.locator("#character-title").waitFor();
  assert.equal(await page.locator("body").getAttribute("data-variant"), "lancer");
  await page.goBack();
  await archive.waitFor();
  await verifyForm(artoria, "artoria", "lancer", "Lancer");
  await page.goForward();
  await page.locator("#character-title").waitFor();
  await page.locator('[data-fate-mode="caster"]').click();
  await page.locator(".atlas-dossier-link").click();
  await verifyForm(artoria, "artoria", "caster", "Caster Artoria");

  await search(page, "gilgamesh");
  const gilgamesh = card(page, "gilgamesh");
  await variant(gilgamesh, "caster").click();
  await verifyForm(gilgamesh, "gilgamesh", "caster", "Caster de Uruk");
  await search(page, "kid gilgamesh");
  await verifyForm(gilgamesh, "gilgamesh", "kid", "Archer");
  await search(page, "maou nobunaga");
  await verifyForm(card(page, "nobunaga"), "nobunaga", "avenger", "Avenger");
  await search(page, "jeanne");
  const jeanne = card(page, "jeanne");
  await variant(jeanne, "alter").click();
  await verifyForm(jeanne, "jeanne", "alter", "Avenger Alter");
  await noOverflow(page, "Jeanne Alter");
  await page.locator("#atlasUniverse").selectOption("signalis");
  await page.locator('[data-atlas-directory="signalis"]').waitFor();
  assert.equal(await archive.count(), 0);
  assert.equal(await page.locator("#atlasSearch").inputValue(), "");
  await page.goBack();
  await archive.waitFor();
  assert.equal(await page.locator("#atlasSearch").inputValue(), "jeanne");
  await verifyForm(card(page, "jeanne"), "jeanne", "alter", "Avenger Alter");
  assert.deepEqual(errors, []);
  console.log("OK Chaldea · " + width + "px · catálogo, estilos, filtros, paginação, manifestações e rotas");
  await page.close();
}

async function verifyMedia(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 920 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const fixtures = "https://fixture.invalid/";
  let releaseSlow;
  const slow = new Promise(resolve => { releaseSlow = resolve; });
  let slowRequested;
  const started = new Promise(resolve => { slowRequested = resolve; });
  let failedRequests = 0;
  let legacyRequests = 0;
  await page.route(/^https?:\/\//, async route => {
    const url = route.request().url();
    if (!url.startsWith(fixtures)) {
      if (/fate-go.us\/ctlb6|livedoor.blogimg.jp|i.pinimg.com|i3.gamebiz.jp|atlasacademy/.test(url)) legacyRequests++;
      return route.abort();
    }
    if (url.endsWith("slow.svg")) {
      slowRequested();
      await slow;
    }
    if (url.endsWith("broken.svg")) {
      failedRequests++;
      return route.fulfill({ status: 404, body: "Indisponível" });
    }
    if (url.endsWith("offline.svg")) return route.abort("internetdisconnected");
    // Arquivo geométrico usado apenas pelo teste, sem representar personagem.
    return route.fulfill({ contentType: "image/svg+xml", body: fixtureArt });
  });
  await page.goto(site + "#/atlas/fate");
  await page.evaluate(url => {
    const manifest = window.T20_PORTRAIT_SOURCES.fate;
    for (const [key, file] of [["principal", "ok"], ["alter", "slow"], ["lancer", "broken"], ["caster", "offline"]]) {
      manifest["fate-artoria--" + key] = { url: url + file + ".svg", source: url, credit: "Imagem de teste", license: "Teste", width: 360, height: 480 };
    }
  }, fixtures);
  await search(page, "artoria pendragon");
  const record = card(page, "artoria");
  await record.locator(".fate-portrait-stage").scrollIntoViewIfNeeded();
  const stage = record.locator(".fate-portrait-stage");
  const image = record.locator("img");
  const reserve = record.locator(".fate-reserve");
  await record.locator('img[data-fate-portrait="ready"]').waitFor();
  assert.deepEqual(await image.evaluate(async image => {
    await image.decode();
    return [image.src, image.naturalWidth, image.naturalHeight, getComputedStyle(image).opacity, getComputedStyle(image).objectFit];
  }), [fixtures + "ok.svg", 360, 480, "1", "contain"]);
  assert.equal(await image.getAttribute("alt"), "Retrato de Artoria Pendragon · Saber");
  assert.equal(await image.getAttribute("loading"), "lazy");
  assert.equal(await image.getAttribute("decoding"), "async");
  assert.ok(await record.locator(".fate-art-credit").isVisible());

  await variant(record, "alter").click();
  await stage.scrollIntoViewIfNeeded();
  await started;
  const box = await stage.boundingBox();
  assert.ok(await reserve.isVisible());
  assert.equal(await image.evaluate(element => getComputedStyle(element).opacity), "0");
  assert.ok(await link(record).isEnabled());
  await verifyForm(record, "artoria", "alter", "Saber Alter", "Guerreiro");
  releaseSlow();
  await record.locator('img[data-fate-portrait="ready"]').waitFor();
  assert.match(await image.getAttribute("alt"), /S\.Alter · Saber Alter/);
  assert.deepEqual(await stage.evaluate(el => [el.offsetWidth, el.offsetHeight]), [Math.round(box.width), Math.round(box.height)]);

  await variant(record, "lancer").click();
  await stage.scrollIntoViewIfNeeded();
  await image.waitFor({ state: "detached" });
  assert.ok(await reserve.isVisible());
  assert.equal(await record.locator(".fate-art-credit").isVisible(), false);
  await variant(record, "caster").click();
  await stage.scrollIntoViewIfNeeded();
  await image.waitFor({ state: "detached" });
  assert.ok(await reserve.isVisible());
  await variant(record, "lancer").click();
  assert.equal(await record.locator("img[data-fate-portrait]").count(), 0,
    "Uma URL de retrato com falha não pode ser requisitada novamente");
  assert.equal(await record.locator("img.fate-dossier-poster").count(), 1,
    "Após falha, o mesmo pôster editorial do dossiê assume a reserva visual");
  assert.equal(failedRequests, 1);
  await variant(record, "principal").click();
  for (const layout of ["database", "spirit", "saint"]) {
    await page.locator('[data-atlas-fate-layout="' + layout + '"]').click();
    await stage.scrollIntoViewIfNeeded();
    await record.locator('img[data-fate-portrait="ready"]').waitFor();
    await noOverflow(page, "Imagem carregada em " + layout);
  }
  await record.locator("[data-atlas-compare]").click();
  await variant(record, "alter").click();
  await record.locator("[data-atlas-compare]").click();
  await page.locator("[data-atlas-expand-compare]").click();
  const comparison = page.locator('.fate-compare-entry img[data-fate-portrait="ready"]');
  await page.locator(".fate-compare-entry").last().scrollIntoViewIfNeeded();
  await comparison.last().waitFor();
  assert.deepEqual(await comparison.evaluateAll(images => images.map(image => image.src)), [fixtures + "ok.svg", fixtures + "slow.svg"]);
  await page.locator("[data-atlas-clear-compare]").click();
  await page.locator('[data-atlas-view-switch="list"]').click();
  await page.setViewportSize({ width: 1440, height: 1040 });
  await noOverflow(page, "Lista com retrato após resize");
  await variant(record, "lancer").click();
  await link(record).click();
  await page.locator("#character-title").waitFor();
  assert.equal(await page.locator("body").getAttribute("data-variant"), "lancer");
  await page.goto(site + "#/fate-gilgamesh/kid/overview");
  await page.locator('.hero-portrait img').waitFor();
  assert.match(await page.locator('.hero-portrait img').getAttribute("src"), /^data:image\/svg/);
  assert.equal(legacyRequests, 0, "Nenhum espelho antigo pode substituir uma manifestação");
  assert.deepEqual(errors, []);
  await page.close();
  console.log("OK mídia em Chromium · decode, lentidão, 404, rede indisponível e cache de falha");
}

async function verifyPublishedPortraits(browser, width) {
  if (!portraitSources.length) return;
  const page = await browser.newPage({ viewport: { width, height: width === 390 ? 920 : 1040 }, reducedMotion: "reduce" });
  const allowedUrls = new Set(portraitSources.map(art => art.url));
  await page.route(/^https?:\/\//, route => allowedUrls.has(route.request().url()) ? route.continue() : route.abort());
  try {
    await page.goto(site + "#/atlas/fate");
    for (const art of portraitSources) {
      const identity = mediaAudit.find(item => item.id === art.id && item.key === art.key);
      const record = page.locator('[data-atlas-record="' + art.id + '"]');
      const stage = record.locator(".fate-portrait-stage");
      const image = record.locator('img[data-fate-portrait="ready"]');
      const credit = record.locator(".fate-art-credit");
      await search(page, art.id);
      const switcher = variant(record, art.key);
      if (await switcher.count()) await switcher.click();
      assert.equal(await record.getAttribute("data-fate-key"), identity.key);
      assert.equal(await record.locator("figcaption").textContent(), identity.classeFate);
      for (const layout of ["saint", "database", "spirit"]) {
        await page.locator('[data-atlas-fate-layout="' + layout + '"]').click();
        await stage.scrollIntoViewIfNeeded();
        await image.waitFor();
        const metrics = await image.evaluate(async element => {
          await element.decode();
          const style = getComputedStyle(element);
          const bounds = element.getBoundingClientRect();
          const frame = element.parentElement.getBoundingClientRect();
          return {
            src: element.currentSrc, naturalSize: [element.naturalWidth, element.naturalHeight],
            fit: style.objectFit, opacity: style.opacity, clipPath: style.clipPath,
            inFrame: bounds.width > 0 && bounds.height > 0 &&
              bounds.left >= frame.left && bounds.right <= frame.right &&
              bounds.top >= frame.top && bounds.bottom <= frame.bottom
          };
        });
        assert.deepEqual(metrics, {
          src: new URL(art.url, site).href, naturalSize: [art.width, art.height],
          fit: "contain", opacity: "1", clipPath: "none", inFrame: true
        });
        assert.equal(await image.getAttribute("alt"), "Retrato de " + identity.nome + " · " + identity.classeFate);
        assert.equal(await credit.getByRole("link", { name: "Arte · " + art.credit }).getAttribute("href"), art.source);
        assert.equal(await credit.getByRole("link", { name: art.license }).getAttribute("href"), art.licenseUrl);
        assert.ok(await credit.isVisible());
        await noOverflow(page, art.id + " · " + layout);
        await capture(page, "real-" + art.id + "-" + art.key + "-" + layout, '[data-atlas-record="' + art.id + '"]');
      }
      // A arte deve pertencer apenas à forma cadastrada.
      for (const key of await record.locator("[data-atlas-variant]").evaluateAll(buttons => buttons.map(button => button.dataset.atlasVariant))) {
        if (portraitSources.some(source => source.id === art.id && source.key === key)) continue;
        await variant(record, key).click();
        assert.equal(await record.locator("[data-fate-portrait]").count(), 0);
        assert.equal(await record.locator("img.fate-dossier-poster").count(), 1,
          "Sem retrato aprovado, a variante mostra o pôster da própria ficha");
        assert.ok(await record.locator(".fate-dossier-poster-label").isVisible());
      }
      if (await switcher.count()) await switcher.click();
      await link(record).click();
      await page.locator("#character-title").waitFor();
      assert.equal(await page.locator(".hero-portrait img").getAttribute("src"), art.url);
      const dossierLicense = page.locator(".media-caption").getByRole("link", { name: art.license, exact: true }).first();
      assert.equal(await dossierLicense.getAttribute("href"), art.licenseUrl);
      await page.goBack();
      await page.locator(".fate-archive-root").waitFor();
    }
  } finally {
    await page.close();
  }
  console.log("OK acervo publicado · " + portraitSources.length + " retrato(s) real(is) em " + width + "px · decode, créditos, forma e enquadramento");
}

async function verifyPortraitDeadline(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 920 }, reducedMotion: "reduce" });
  await page.clock.install();
  await page.addInitScript(() => {
    const queued = new WeakMap();
    window.deliverFateIntersection = element => {
      const deliver = queued.get(element);
      queued.delete(element);
      if (!deliver) throw Error("Interseção não observada");
      deliver();
    };
    const NativeObserver = window.IntersectionObserver;
    window.IntersectionObserver = class extends NativeObserver {
      constructor(deliver, options) {
        super(deliver, options);
        this.deliver = deliver;
      }
      observe(target) {
        if (!target.matches('img[data-fate-portrait]')) return super.observe(target);
        // Preserva a notificação já enfileirada mesmo após unobserve().
        queued.set(target, () => this.deliver([{ target, isIntersecting: true }], this));
      }
    };
  });
  const fixture = new URL("https://fixture.invalid/");
  const delayed = new Map();
  await page.route(/^https?:\/\//, async route => {
    const url = new URL(route.request().url());
    if (url.origin !== fixture.origin) return route.abort();
    if (url.pathname !== "/early.svg") {
      const released = await new Promise(resolve => delayed.set(url.pathname, resolve));
      if (!released) return route.abort().catch(() => {});
    }
    return route.fulfill({ contentType: "image/svg+xml", body: fixtureArt });
  });
  try {
    await page.goto(site + "#/atlas/fate");
    await page.evaluate(url => {
      window.T20_PORTRAIT_SOURCES.fate["fate-artoria--principal"] =
        { url, source: url, credit: "Imagem de teste", license: "Teste", width: 360, height: 480 };
    }, new URL("early.svg", fixture).href);
    await search(page, "artoria pendragon");
    const record = card(page, "artoria");
    const stage = record.locator(".fate-portrait-stage");
    const image = record.locator("img");
    const ready = record.locator('img[data-fate-portrait="ready"]');
    const pending = record.locator('img[data-fate-portrait="pending"]');
    const intersect = () => image.evaluate(element => window.deliverFateIntersection(element));
    const changeSource = async file => {
      const url = new URL(file, fixture).href;
      await Promise.all([
        page.waitForRequest(url),
        image.evaluate((element, src) => { element.src = src; }, url)
      ]);
      await pending.waitFor();
      await intersect();
    };

    // Carrega o retrato antes de o card entrar na área visível e entrega a
    // interseção depois de o navegador ter decodificado o arquivo.
    assert.ok(await stage.evaluate(element => element.getBoundingClientRect().top > window.innerHeight));
    await image.evaluate(element => { element.loading = "eager"; });
    await ready.waitFor();
    await stage.scrollIntoViewIfNeeded();
    await intersect();
    await page.clock.fastForward(12_001);
    assert.equal(await ready.count(), 1, "A interseção após o decode não pode iniciar um prazo");
    assert.deepEqual(await ready.evaluate(async element => {
      await element.decode();
      return [element.naturalWidth, element.naturalHeight, getComputedStyle(element).opacity];
    }), [360, 480, "1"]);
    assert.ok(await record.locator(".fate-art-credit").isVisible());

    await changeSource("superseded.svg");
    await page.clock.fastForward(9_000);
    await changeSource("replacement.svg");
    await page.clock.fastForward(3_001);
    assert.equal(await pending.count(), 1, "O prazo anterior não pode remover a fonte atual");
    delayed.get("/replacement.svg")(true);
    await ready.waitFor();
    assert.equal(await ready.getAttribute("src"), new URL("replacement.svg", fixture).href);

    await changeSource("detached.svg");
    await search(page, "mash kyrielight");
    await page.clock.fastForward(12_001);
    assert.equal(await record.count(), 0);
    assert.ok(await page.evaluate(() =>
      Object.values(sessionStorage).every(value => !/early\.svg|superseded\.svg|replacement\.svg|detached\.svg/.test(value))));

    await search(page, "artoria pendragon");
    await ready.waitFor();
    await changeSource("deadline.svg");
    await page.clock.fastForward(12_001);
    assert.equal(await image.count(), 0, "O prazo ainda remove uma fonte que não respondeu");
    assert.ok(await record.locator(".fate-reserve").isVisible());
    assert.ok(await link(record).isEnabled());
  } finally {
    for (const release of delayed.values()) release(false);
    await page.close();
  }
  console.log("OK temporização de Chaldea · decode antes da interseção, troca de src, remoção e prazo ativo");
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
  try {
    await verifyPortraitDeadline(browser);
    for (const width of widths) await verifyViewport(browser, width);
    await verifyMedia(browser);
    for (const width of [390, 1440]) await verifyPublishedPortraits(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
