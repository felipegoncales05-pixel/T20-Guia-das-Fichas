/* New Eridu · apresentação dos registros reais no Atlas. */
(function () {
  "use strict";
  const escape = value => String(value ?? "").replace(/[&<>"']/g, character =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[character]);
  const unknown = {id:"pendente", label:"Pendente"};
  const knownFactions = {
    "zzz-miyabi":{id:"section-6", label:"Section 6"},
    "zzz-remielle":{id:"covenant-of-dayat", label:"Covenant of Dayat"}
  };

  function factionFor(record) {
    return knownFactions[record.id] || unknown;
  }

  function factionCounts(items) {
    const groups = new Map();
    for (const item of items) {
      const available = [item.faction, ...item.editions.map(edition => edition.faction)];
      for (const faction of new Map(available.map(value => [value.id, value])).values()) {
        const count = groups.get(faction.id)?.count || 0;
        groups.set(faction.id, {...faction, count: count + 1});
      }
    }
    return Array.from(groups.values()).sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
  }

  function hero(name, count, factionLabel) {
    return `<header class="atlas-world-hero zzz-v2-hero" data-world-name="${escape(name)}">
      <div class="zzz-v2-hazard-bar"><span>New Eridu // Arquivo de agentes</span>
        <span data-zzz-faction-label>${escape(factionLabel)}</span></div>
      <div class="zzz-v2-hero-inner">
        <h1 class="zzz-v2-title" tabindex="-1">${escape(name)}</h1>
        <button type="button" class="zzz-v2-registry" data-atlas-jump="atlasDirectoryTitle">
          <span>Acervo de New Eridu</span><strong>${count} ${count === 1 ? "dossiê" : "dossiês"} ↓</strong>
        </button>
      </div>
    </header>`;
  }

  function factions(groups, total, current) {
    const buttons = [{id:"", label:"Todas as facções", count:total}, ...groups].map(({id,label,count}) =>
      `<button type="button" class="zzz-v2-chip" data-atlas-zzz-faction="${escape(id)}"
        aria-pressed="${id === current}">${escape(label)} <span class="zzz-v2-chip-count">${count}</span></button>`).join("");
    return `<nav class="zzz-v2-panel" aria-labelledby="atlasZzzFactions">
      <h2 class="zzz-v2-kicker" id="atlasZzzFactions">Facções de New Eridu</h2>
      <div class="zzz-v2-faction-strip">${buttons}</div></nav>`;
  }

  function controls(layout, views) {
    return `<div class="zzz-v2-toolbar">
      <div class="zzz-v2-btn-group" role="group" aria-label="Composição dos cards">
        <button type="button" class="zzz-v2-chip" data-atlas-zzz-layout="v2" aria-controls="atlasResults" aria-pressed="${layout === "v2"}">V2 · Disco Lateral</button>
        <button type="button" class="zzz-v2-chip" data-atlas-zzz-layout="v1" aria-controls="atlasResults" aria-pressed="${layout === "v1"}">V1 · Anel Integrado</button>
      </div>${views}
    </div>`;
  }

  function visuals(portrait) {
    const media = portrait || '<span class="zzz-v2-portrait-status">Retrato indisponível</span>';
    const ring = '<div class="zzz-v2-portrait-circle">' + media + '</div>';
    return `<div class="zzz-v2-visual-deck"><div class="zzz-v2-duo-stage">${ring}
      <div class="zzz-v2-signal-disc" aria-hidden="true"><span class="zzz-v2-disc-badge">Drive Disc</span></div>
    </div></div>`;
  }

  const portraitPath = "./assets/card-art/zzz-miyabi-cosplay.webp";
  function imageCredit(item) {
    const credit = window.T20_PORTRAIT_SOURCES?.local?.[portraitPath];
    if (item.id !== "zzz-miyabi" || item.key && item.key !== "principal" || !credit?.license) return "";
    return `<p class="zzz-v2-credit">Cosplay de Kaila Reina · <a href="${escape(credit.source)}" target="_blank" rel="noopener noreferrer">© VulcanSphere / Wikimedia Commons</a> /
      <a href="${escape(credit.license)}" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · foto recortada e redimensionada</p>`;
  }

  function card(item, {href, portrait, variants, actions, selected}) {
    const faction = item.faction || unknown;
    return `<article class="atlas-result zzz-v2-card" data-atlas-portrait-card data-atlas-record="${escape(item.id)}" data-zzz-faction="${escape(faction.id)}"
      ${selected ? "data-atlas-selected" : ""}>
      <div class="zzz-v2-card-topbar"><span>${escape(faction.label)}</span>${item.number ? `<span class="zzz-v2-card-slot">Dossiê ${escape(item.number)}</span>` : ""}</div>
      ${visuals(portrait)}
      <div class="zzz-v2-card-body">
        <h3 class="zzz-v2-agent-name"><a href="${escape(href)}">${escape(item.name)}</a></h3>
        ${item.variantLabel ? `<p class="zzz-v2-variant-name">${escape(item.variantLabel)}</p>` : ""}
        ${variants}
        <dl class="zzz-v2-specs"><div><dt>Facção</dt><dd>${escape(faction.label)}</dd></div>
          <div><dt>Classe T20</dt><dd>${escape(item.className)}</dd></div>
          <div><dt>Raça T20</dt><dd>${escape(item.race)}</dd></div>
        </dl>
        ${imageCredit(item)}${actions}
      </div>
    </article>`;
  }

  window.T20_ATLAS_ZZZ = {factionFor, factionCounts, hero, factions, controls, card};
})();
