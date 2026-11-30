/* Atlas · Tracen: leitura de fichas existentes no painel de treinamento. */
(function () {
  "use strict";

  const tabs = [["status", "Status T20"], ["build", "Ficha & Build"], ["registro", "Registro"]];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch =>
    ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[ch]);
  const states = new WeakMap();
  let runnerId = "";
  let activeTab = "status";

  function fields(entries, className) {
    const visible = entries.filter(([, value]) => value != null && value !== "");
    if (!visible.length) return "";
    return `<dl class="${className}">${visible.map(([label, value]) =>
      `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>`;
  }

  function status(record) {
    const stats = record.stats || {};
    const info = record.info || {};
    const attributes = record.attrs || [];
    return `<h3>Indicadores T20</h3>
      ${fields([["PV", stats.pv], ["PM", stats.pm], ["Defesa", stats.defense],
        ["Deslocamento", stats.speed]], "atlas-tracen-metrics")}
      <h3>Atributos</h3>
      ${fields(attributes.map(({key, value}) => [key, value]), "atlas-tracen-metrics atlas-tracen-attributes")}
      ${fields([["Classe", info.className], ["Raça", info.race], ["Origem", info.origin]],
        "atlas-tracen-fields")}`;
  }

  function build(record) {
    const info = record.info || {};
    const progression = record.progression || [];
    return `<h3>Ficha &amp; Build</h3>
      ${fields([["Classe", info.className], ["Conceito", info.role], ["Devoção", info.devotion]],
        "atlas-tracen-fields")}
      ${record.initial?.length ? `<h4>Habilidades iniciais</h4><ul class="atlas-tracen-list">
        ${record.initial.map(value => `<li>${esc(value)}</li>`).join("")}</ul>` : ""}
      ${progression.length ? `<h4>Progressão</h4><ol class="atlas-tracen-levels">
        ${progression.map(([level, title, description]) =>
          `<li><details><summary>Nível ${esc(level)} · ${esc(title)}</summary>
            <p>${esc(description)}</p></details></li>`).join("")}</ol>` : ""}
      ${record.notes?.progression ? `<p class="atlas-tracen-note">${esc(record.notes.progression)}</p>` : ""}`;
  }

  function registry(record, item) {
    const sources = (record.sources || []).filter(source => source?.name);
    return `<h3>Registro da corredora</h3>
      ${fields([["Obra", item.work], ["Equipe ou arco", record._uma?.arc],
        ["Crédito do retrato", record.portrait?.credit]], "atlas-tracen-fields")}
      ${sources.length ? `<h4>Fontes</h4><ul class="atlas-tracen-list">
        ${sources.map(({name, url}) => `<li>${/^https?:\/\//i.test(url) ?
          `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>` :
          esc(name)}</li>`).join("")}</ul>` : ""}`;
  }

  const panels = {status, build, registro: registry};
  const panelId = "atlasTracenPanel";
  const tabId = tab => `atlasTracenTab-${tab}`;

  function syncTab(slot, item) {
    for (const button of slot.querySelectorAll("[data-tracen-tab]")) {
      const selected = button.dataset.tracenTab === activeTab;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    const panel = slot.querySelector(".atlas-tracen-panel");
    panel.setAttribute("aria-labelledby", tabId(activeTab));
    panel.innerHTML = panels[activeTab](item.record, item);
  }

  function syncCompare(slot, item, actions) {
    const button = slot.querySelector("[data-tracen-compare]");
    if (!button) return;
    const compared = Boolean(actions?.isCompared?.(item));
    const available = compared || actions?.canCompare?.(item) !== false;
    button.disabled = !available;
    button.title = available ? "" : "Remova uma escolha para adicionar outra ficha";
    button.setAttribute("aria-pressed", String(compared));
    button.setAttribute("aria-label", compared ? `Remover ${item.name} da comparação` : `Comparar ${item.name}`);
    button.textContent = compared ? "Remover da comparação" : "Comparar";
  }

  function renderBoard(slot, item, actions) {
    const portrait = window.T20_CATALOG_VIEW?.portrait(item) ||
      '<span class="atlas-portrait-placeholder">Retrato indisponível</span>';
    const href = window.T20_CATALOG_VIEW.dossierHref(item.id, item.key);
    const compare = actions?.toggleCompare ? '<button type="button" data-tracen-compare></button>' : "";
    slot.querySelector(".atlas-tracen-board").innerHTML = `
      <aside class="atlas-tracen-spotlight" aria-labelledby="atlasTracenSpotlightTitle">
        <h3 id="atlasTracenSpotlightTitle">Corredora em destaque</h3>
        <div class="atlas-result-portrait">${portrait}</div>
        <div class="atlas-tracen-spotlight-copy">
          <strong>${esc(item.name)}</strong>
          <span>${esc(item.record._uma?.arc || item.work)}</span>
        </div>
      </aside>
      <section class="atlas-tracen-scoreboard" aria-labelledby="atlasTracenRunnerName">
        <header class="atlas-tracen-runner-head">
          <h2 id="atlasTracenRunnerName">${esc(item.name)}</h2>
          ${item.className ? `<span>${esc(item.className)}</span>` : ""}
        </header>
        <div class="atlas-tracen-tabs" role="tablist" aria-label="Informações da corredora">
          ${tabs.map(([key, label]) => `<button type="button" id="${tabId(key)}"
            role="tab" data-tracen-tab="${key}" aria-controls="${panelId}">${esc(label)}</button>`).join("")}
        </div>
        <div class="atlas-tracen-panel" id="${panelId}" role="tabpanel" tabindex="0"></div>
        <div class="atlas-tracen-actions">
          <a class="atlas-tracen-dossier" href="${esc(href)}" aria-label="Abrir ficha de ${esc(item.name)}">Ver ficha ↗</a>
          ${compare}
        </div>
      </section>`;
    syncTab(slot, item);
    syncCompare(slot, item, actions);
  }

  function setRunner(slot, item, actions) {
    runnerId = item.id;
    for (const button of slot.querySelectorAll("[data-tracen-runner]")) {
      const selected = button.dataset.tracenRunner === runnerId;
      button.setAttribute("aria-pressed", String(selected));
      button.tabIndex = selected ? 0 : -1;
    }
    renderBoard(slot, item, actions);
  }

  function handleClick(slot, event) {
    const button = event.target.closest("button");
    if (!button || !slot.contains(button)) return;
    const {items, actions} = states.get(slot);
    const item = items.find(entry => entry.id === runnerId);
    if (button.hasAttribute("data-tracen-runner")) {
      const entry = items.find(candidate => candidate.id === button.dataset.tracenRunner);
      if (entry && entry !== item) setRunner(slot, entry, actions);
    } else if (button.hasAttribute("data-tracen-tab") && item && activeTab !== button.dataset.tracenTab) {
      activeTab = button.dataset.tracenTab;
      syncTab(slot, item);
    } else if (button.hasAttribute("data-tracen-compare") && item) {
      actions?.toggleCompare?.(item);
      syncCompare(slot, item, actions);
    }
  }

  function handleKeys(slot, event) {
    const runner = event.target.closest("[data-tracen-runner]");
    const tab = event.target.closest("[data-tracen-tab]");
    if ((!runner && !tab) || !["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
    const controls = Array.from(slot.querySelectorAll(runner ? "[data-tracen-runner]" : "[data-tracen-tab]"));
    const current = controls.indexOf(runner || tab);
    const next = event.key === "Home" ? 0 : event.key === "End" ? controls.length - 1 :
      (current + (event.key === "ArrowRight" ? 1 : -1) + controls.length) % controls.length;
    event.preventDefault();
    const control = controls[next];
    control.click();
    control.focus({preventScroll: true});
    if (runner) {
      const strip = control.parentElement;
      const face = control.getBoundingClientRect();
      const bounds = strip.getBoundingClientRect();
      if (face.left < bounds.left + 7) strip.scrollLeft += face.left - bounds.left - 7;
      else if (face.right > bounds.right - 7) strip.scrollLeft += face.right - bounds.right + 7;
    }
  }

  function render(slot, entries, actions) {
    const items = entries.filter(item => item.record && !item.isPending);
    const oldState = states.get(slot);
    const activeElement = slot.contains(document.activeElement) ? document.activeElement : null;
    if (!oldState) {
      slot.addEventListener("click", event => handleClick(slot, event));
      slot.addEventListener("keydown", event => handleKeys(slot, event));
    }
    states.set(slot, {items, actions});
    const item = items.find(entry => entry.id === runnerId) ||
      items.find(entry => entry.id === "uma-special-week") || items[0];
    if (!item) {
      slot.innerHTML = '<p class="atlas-empty">Nenhuma corredora disponível para treinamento.</p>';
      return;
    }
    const strip = slot.querySelector(".atlas-tracen-roster");
    const changed = !oldState || !strip || items.length !== oldState.items.length ||
      items.some((entry, index) => entry.id !== oldState.items[index].id);
    const previousItem = oldState?.items.find(entry => entry.id === runnerId);
    if (!changed && previousItem === item &&
        Boolean(oldState.actions?.toggleCompare) === Boolean(actions?.toggleCompare)) {
      syncCompare(slot, item, actions);
      return;
    }
    if (changed) {
      slot.innerHTML = `<header class="atlas-tracen-roster-panel">
        <h2>Seleção rápida de corredoras</h2>
        <div class="atlas-tracen-roster" role="group" aria-label="Escolher corredora em destaque">
          ${items.map(entry => `<button type="button" data-tracen-runner="${esc(entry.id)}"
            aria-pressed="false">${esc(entry.name)}</button>`).join("")}
        </div>
      </header><div class="atlas-tracen-board"></div>`;
    }
    setRunner(slot, item, actions);
    if (activeElement?.hasAttribute("data-tracen-compare")) {
      slot.querySelector("[data-tracen-compare]")?.focus({preventScroll: true});
    }
  }

  window.T20_ATLAS_TRACEN = {render};
})();
