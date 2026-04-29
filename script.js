const state = {
  activeSource: "all",
  query: "",
  data: {
    generatedAt: null,
    sources: [],
    items: []
  }
};

const sourceNav = document.querySelector("#sourceNav");
const statusStrip = document.querySelector("#statusStrip");
const healthList = document.querySelector("#healthList");
const newsList = document.querySelector("#newsList");
const lastUpdated = document.querySelector("#lastUpdated");
const healthyCount = document.querySelector("#healthyCount");
const resultCount = document.querySelector("#resultCount");
const activeTitle = document.querySelector("#activeTitle");
const refreshButton = document.querySelector("#refreshButton");
const searchInput = document.querySelector("#searchInput");
const sourceTemplate = document.querySelector("#sourceButtonTemplate");
const articleTemplate = document.querySelector("#articleTemplate");
const STORAGE_KEY = "hub-nacional:last-good-feeds";

const allSource = {
  id: "all",
  label: "Todos os feeds",
  displayName: "Todos",
  color: "#171717",
  itemCount: 0
};

function formatDate(isoDate, options = {}) {
  if (!isoDate) return "sem data";
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: options.dateStyle || "short",
    timeStyle: options.timeStyle || "short"
  }).format(new Date(isoDate));
}

function relativeDate(isoDate) {
  if (!isoDate) return "sem data";
  const diff = new Date(isoDate).getTime() - Date.now();
  const minutes = Math.round(diff / 60000);
  const rtf = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

  if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 48) return rtf.format(hours, "hour");
  return rtf.format(Math.round(hours / 24), "day");
}

function getSources() {
  return [
    { ...allSource, itemCount: state.data.items.length },
    ...state.data.sources
  ];
}

function getFilteredItems() {
  const query = state.query.trim().toLowerCase();
  return state.data.items.filter((item) => {
    const matchesSource = state.activeSource === "all" || item.sourceId === state.activeSource;
    const haystack = `${item.title} ${item.summary} ${item.source}`.toLowerCase();
    return matchesSource && (!query || haystack.includes(query));
  });
}

function renderSources() {
  sourceNav.replaceChildren();

  getSources().forEach((source) => {
    const button = sourceTemplate.content.firstElementChild.cloneNode(true);
    button.dataset.source = source.id;
    button.classList.toggle("is-active", source.id === state.activeSource);
    button.innerHTML = `
      <span><i class="dot" style="background:${source.color}; box-shadow:0 0 0 4px ${source.color}1a"></i>${source.label}</span>
      <span class="source-count">${source.itemCount ?? 0}</span>
    `;
    button.addEventListener("click", () => {
      state.activeSource = source.id;
      render();
    });
    sourceNav.append(button);
  });
}

function renderStatus() {
  statusStrip.replaceChildren();
  healthList.replaceChildren();

  const healthy = state.data.sources.filter((source) => !source.error);
  healthyCount.textContent = `${healthy.length}/${state.data.sources.length} online`;
  lastUpdated.textContent = state.data.generatedAt ? formatDate(state.data.generatedAt) : "sem leitura";

  state.data.sources.forEach((source) => {
    const chip = document.createElement("article");
    chip.className = "status-chip";
    chip.dataset.state = source.error ? "error" : "ok";
    chip.innerHTML = `
      <strong>${source.displayName}</strong>
      <span>${source.error ? source.error : `${source.itemCount} itens • ${source.responseMs}ms`}</span>
    `;
    statusStrip.append(chip);

    const row = document.createElement("article");
    row.className = "health-row";
    row.innerHTML = `
      <div class="health-top">
        <strong>${source.label}</strong>
        <span>${source.error ? "falha" : "online"}</span>
      </div>
      <span>${source.latestAt ? `mais recente ${relativeDate(source.latestAt)}` : "sem item recente"}</span>
      <code>${source.activeUrl || source.url}</code>
    `;
    healthList.append(row);
  });
}

function renderArticles() {
  const items = getFilteredItems();
  const source = getSources().find((entry) => entry.id === state.activeSource);
  activeTitle.textContent = source?.label ?? "Todos os feeds";
  resultCount.textContent = `${items.length} ${items.length === 1 ? "item" : "itens"}`;
  newsList.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Nenhuma noticia encontrada nesse filtro.";
    newsList.append(empty);
    return;
  }

  items.forEach((item) => {
    const card = articleTemplate.content.firstElementChild.cloneNode(true);
    card.querySelector(".card-rule").style.background = item.color;
    card.querySelector(".source-pill").textContent = item.source;
    card.querySelector("time").dateTime = item.publishedAt || "";
    card.querySelector("time").textContent = relativeDate(item.publishedAt);
    card.querySelector("h3").textContent = item.title;
    card.querySelector("p").textContent = item.summary || "Resumo nao informado pelo feed.";
    card.querySelector("a").href = item.link;
    newsList.append(card);
  });
}

function render() {
  renderSources();
  renderStatus();
  renderArticles();
}

async function loadFeeds() {
  refreshButton.classList.add("is-loading");
  refreshButton.disabled = true;

  try {
    const response = await fetch(`/api/feeds?source=all&force=${Date.now()}`, {
      cache: "no-store",
      headers: {
        "Cache-Control": "no-cache"
      }
    });
    if (!response.ok) throw new Error(`API respondeu ${response.status}`);
    state.data = await response.json();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  } catch (error) {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      state.data = JSON.parse(cached);
      state.data.sources = state.data.sources.map((source) => ({
        ...source,
        error: source.error || `Mostrando ultima leitura salva: ${error.message}`
      }));
    } else {
      state.data = {
        generatedAt: new Date().toISOString(),
        sources: [],
        items: []
      };
    }
  } finally {
    refreshButton.classList.remove("is-loading");
    refreshButton.disabled = false;
    render();
  }
}

refreshButton.addEventListener("click", loadFeeds);
searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderArticles();
});

loadFeeds();
