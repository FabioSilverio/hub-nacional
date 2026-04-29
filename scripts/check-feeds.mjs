import handler from "../api/feeds.js";

const response = {
  statusCode: 200,
  headers: {},
  setHeader(key, value) {
    this.headers[key] = value;
  },
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.payload = payload;
    return this;
  }
};

await handler({ url: "/api/feeds?source=all" }, response);

for (const source of response.payload.sources) {
  const latest = source.latestAt ? new Date(source.latestAt).toLocaleString("pt-BR") : "sem data";
  console.log(`${source.error ? "ERR" : "OK "} ${source.label.padEnd(18)} ${String(source.itemCount).padStart(2)} itens mais recente: ${latest} ${source.error ?? ""}`);
}

console.log(`Total: ${response.payload.items.length} noticias`);
