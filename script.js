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
const markAllReadButton = document.querySelector("#markAllReadButton");
const sourceTemplate = document.querySelector("#sourceButtonTemplate");
const articleTemplate = document.querySelector("#articleTemplate");
const STORAGE_KEY = "hub-nacional:last-good-feeds";
const READ_STORAGE_KEY = "hub-nacional:read-items";

state.readIds = new Set(JSON.parse(localStorage.getItem(READ_STORAGE_KEY) || "[]"));

const allSource = {
  id: "all",
  label: "Todos os feeds",
  displayName: "Todos",
  color: "#171717",
  logo: "HN",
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
  const unreadBySource = state.data.items.reduce((acc, item) => {
    if (!isRead(item)) acc[item.sourceId] = (acc[item.sourceId] || 0) + 1;
    return acc;
  }, {});

  return [
    { ...allSource, itemCount: state.data.items.length, unreadCount: getUnreadCount(state.data.items) },
    ...state.data.sources.map((source) => ({
      ...source,
      unreadCount: unreadBySource[source.id] || 0
    }))
  ];
}

function getItemKey(item) {
  return item.link || item.id;
}

function isRead(item) {
  return state.readIds.has(getItemKey(item));
}

function saveReadState() {
  localStorage.setItem(READ_STORAGE_KEY, JSON.stringify([...state.readIds]));
}

function getUnreadCount(items) {
  return items.filter((item) => !isRead(item)).length;
}

function setItemsRead(items, read = true) {
  items.forEach((item) => {
    const key = getItemKey(item);
    if (read) state.readIds.add(key);
    else state.readIds.delete(key);
  });
  saveReadState();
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
      <span><i class="source-logo-mini" style="background:${source.color}; box-shadow:0 0 0 4px ${source.color}1a">${source.logo || "HN"}</i>${source.label}</span>
      <span class="source-count">${source.unreadCount ?? 0} novos</span>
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
      <span>${source.error ? source.error : `${source.itemCount} itens - ${source.unreadCount || 0} novos - ${source.responseMs}ms`}</span>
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
  const unreadCount = getUnreadCount(items);
  const source = getSources().find((entry) => entry.id === state.activeSource);
  activeTitle.textContent = source?.label ?? "Todos os feeds";
  resultCount.textContent = `${items.length} ${items.length === 1 ? "item" : "itens"} - ${unreadCount} ${unreadCount === 1 ? "novo" : "novos"}`;
  markAllReadButton.disabled = !state.data.items.length || getUnreadCount(state.data.items) === 0;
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
    const read = isRead(item);
    card.classList.toggle("is-read", read);
    card.dataset.read = read ? "true" : "false";
    card.dataset.source = item.sourceId;
    card.style.setProperty("--source", item.color);
    card.querySelector(".card-rule").style.background = item.color;
    const logo = card.querySelector(".card-logo");
    logo.textContent = item.logo || item.sourceShort?.slice(0, 2) || "HN";
    logo.style.background = item.color;
    card.querySelector(".source-pill").textContent = item.source;
    card.querySelector("time").dateTime = item.publishedAt || "";
    card.querySelector("time").textContent = relativeDate(item.publishedAt);
    const toggle = card.querySelector(".read-toggle");
    toggle.textContent = read ? "Lida" : "Nova";
    toggle.setAttribute("aria-label", read ? "Marcar como nao lida" : "Marcar como lida");
    toggle.addEventListener("click", () => {
      setItemsRead([item], !isRead(item));
      render();
    });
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
markAllReadButton.addEventListener("click", () => {
  setItemsRead(state.data.items, true);
  render();
});
searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderArticles();
});

loadFeeds();
