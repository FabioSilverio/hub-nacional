const SOURCES = [
  {
    id: "estadao",
    label: "Estadao",
    displayName: "Estadao",
    category: "jornal",
    color: "#1646b8",
    logo: "E",
    type: "sitemap",
    url: "https://www.estadao.com.br/sitemaps/auto/mes-atual/sitemap-news.xml",
    fallbackUrls: [
      "https://www.estadao.com.br/arc/outboundfeeds/rss/?outputType=xml"
    ]
  },
  {
    id: "folha",
    label: "Folha de S.Paulo",
    displayName: "Folha",
    category: "jornal",
    color: "#c81d25",
    logo: "F",
    url: "https://feeds.folha.uol.com.br/emcimadahora/rss091.xml"
  },
  {
    id: "metropoles",
    label: "Metropoles",
    displayName: "Metropoles",
    category: "jornal",
    color: "#d71920",
    logo: "M",
    url: "https://www.metropoles.com/ultimas-noticias/feed"
  },
  {
    id: "reinaldo",
    label: "Reinaldo Azevedo",
    displayName: "Reinaldo",
    category: "colunista",
    color: "#0f766e",
    logo: "RA",
    url: "https://www.metropoles.com/colunas/reinaldo-azevedo/feed"
  },
  {
    id: "fabia",
    label: "Fabia Oliveira",
    displayName: "Fabia",
    category: "colunista",
    color: "#b4235a",
    logo: "FO",
    url: "https://www.metropoles.com/colunas/fabia-oliveira/feed"
  },
  {
    id: "uol",
    label: "UOL Noticias",
    displayName: "UOL",
    category: "jornal",
    color: "#f15a24",
    logo: "U",
    url: "https://rss.uol.com.br/feed/noticias.xml",
    fallbackUrls: [
      "https://rss.home.uol.com.br/index.xml"
    ]
  },
  {
    id: "oglobo",
    label: "O Globo",
    displayName: "O Globo",
    category: "jornal",
    color: "#0072bc",
    logo: "OG",
    type: "html",
    url: "https://oglobo.globo.com/ultimas-noticias/",
    fallbackUrls: [
      "https://oglobo.globo.com/rss.xml"
    ]
  },
  {
    id: "lauro",
    label: "Lauro Jardim",
    displayName: "Lauro",
    category: "colunista",
    color: "#0b4f8a",
    logo: "LJ",
    type: "html",
    url: "https://oglobo.globo.com/blogs/lauro-jardim/"
  },
  {
    id: "guga",
    label: "Guga Chacra",
    displayName: "Guga",
    category: "colunista",
    color: "#31572c",
    logo: "GC",
    type: "html",
    url: "https://oglobo.globo.com/blogs/guga-chacra/"
  },
  {
    id: "malu",
    label: "Malu Gaspar",
    displayName: "Malu",
    category: "colunista",
    color: "#8a1538",
    logo: "MG",
    type: "html",
    url: "https://oglobo.globo.com/blogs/malu-gaspar/"
  }
];

const USER_AGENT = "Hub Nacional RSS Monitor/1.0 (+https://vercel.app)";

function decodeEntities(value = "") {
  const named = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " "
  };

  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, key) => named[key.toLowerCase()] ?? match)
    .trim();
}

function stripHtml(value = "") {
  return decodeEntities(value)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\uFFFD/g, "")
    .replace(/(^|\s)\?([\p{L}])/gu, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

function pick(block, tag) {
  const escaped = tag.replace(":", "\\:");
  const patterns = [
    new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)<\\/${escaped}>`, "i"),
    new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i")
  ];

  for (const pattern of patterns) {
    const match = block.match(pattern);
    if (match) return decodeEntities(match[1]);
  }

  return "";
}

function pickAttr(block, tag, attr) {
  const pattern = new RegExp(`<${tag}[^>]*\\s${attr}=["']([^"']+)["'][^>]*>`, "i");
  return decodeEntities(block.match(pattern)?.[1] ?? "");
}

function normalizeDate(rawDate) {
  const value = decodeEntities(rawDate);
  const translated = value
    .replace(/\b(Seg|Ter|Qua|Qui|Sex|Sab|Dom),?/gi, "")
    .replace(/\bJan\b/gi, "Jan")
    .replace(/\bFev\b/gi, "Feb")
    .replace(/\bMar\b/gi, "Mar")
    .replace(/\bAbr\b/gi, "Apr")
    .replace(/\bMai\b/gi, "May")
    .replace(/\bJun\b/gi, "Jun")
    .replace(/\bJul\b/gi, "Jul")
    .replace(/\bAgo\b/gi, "Aug")
    .replace(/\bSet\b/gi, "Sep")
    .replace(/\bOut\b/gi, "Oct")
    .replace(/\bNov\b/gi, "Nov")
    .replace(/\bDez\b/gi, "Dec")
    .replace(/\s+/g, " ")
    .trim();
  const time = Date.parse(translated);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function parseXml(xml, source) {
  const itemMatches = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map((match) => match[0]);
  const entryMatches = [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map((match) => match[0]);
  const blocks = itemMatches.length ? itemMatches : entryMatches;

  return blocks.slice(0, 24).map((block, index) => {
    const enclosure = pickAttr(block, "enclosure", "url");
    const media = pickAttr(block, "media:content", "url") || pickAttr(block, "media:thumbnail", "url");
    const atomLink = pickAttr(block, "link", "href");
    const link = pick(block, "link") || atomLink;
    const rawDescription = pick(block, "description") || pick(block, "summary") || pick(block, "content:encoded");
    const title = stripHtml(pick(block, "title"));
    const pubDate = normalizeDate(pick(block, "pubDate") || pick(block, "dc:date") || pick(block, "published") || pick(block, "updated"));

    return {
      id: `${source.id}-${index}-${Buffer.from(link || title).toString("base64url").slice(0, 12)}`,
      sourceId: source.id,
      source: source.label,
      sourceShort: source.displayName,
      category: source.category,
      color: source.color,
      logo: source.logo,
      title,
      link,
      summary: stripHtml(rawDescription).slice(0, 260),
      publishedAt: pubDate,
      image: media || enclosure || null
    };
  }).filter((item) => item.title && item.link);
}

function parseSitemap(xml, source) {
  const blocks = [...xml.matchAll(/<url\b[\s\S]*?<\/url>/gi)].map((match) => match[0]);

  return blocks.slice(0, 28).map((block, index) => {
    const link = pick(block, "loc");
    const title = stripHtml(pick(block, "news:title"));
    const keywords = stripHtml(pick(block, "news:keywords"));
    const pubDate = normalizeDate(pick(block, "news:publication_date") || pick(block, "lastmod"));

    return {
      id: `${source.id}-${index}-${Buffer.from(link || title).toString("base64url").slice(0, 12)}`,
      sourceId: source.id,
      source: source.label,
      sourceShort: source.displayName,
      category: source.category,
      color: source.color,
      logo: source.logo,
      title,
      link,
      summary: keywords ? `Palavras-chave: ${keywords}` : "Item publicado no sitemap de noticias do Estadao.",
      publishedAt: pubDate,
      image: null
    };
  }).filter((item) => item.title && item.link);
}

function parseRelativePtDate(value, fallbackLink) {
  const cleaned = stripHtml(value).toLowerCase();
  const now = Date.now();
  const number = Number(cleaned.match(/\d+/)?.[0] || 0);

  if (cleaned.includes("minuto")) return new Date(now - number * 60000).toISOString();
  if (cleaned.includes("hora")) return new Date(now - number * 3600000).toISOString();
  if (cleaned.includes("ontem")) return new Date(now - 24 * 3600000).toISOString();

  const dateMatch = fallbackLink.match(/\/(?:noticia|post)\/(\d{4})\/(\d{2})\/(\d{2})\//);
  return dateMatch ? new Date(`${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}T12:00:00-03:00`).toISOString() : null;
}

function parseGloboHtml(html, source) {
  const blocks = [...html.matchAll(/<div class="bastian-feed-item"[\s\S]*?(?=<div class="bastian-feed-item"|<\/main>|<\/body>)/gi)].map((match) => match[0]);

  return blocks.slice(0, 30).map((block, index) => {
    const linkMatch = block.match(/<a[^>]+href=["']([^"']+(?:\/noticia\/|\/blogs\/[^"']+\/post\/)[^"']+)["'][^>]*>([\s\S]*?)<\/a>/i);
    const link = decodeEntities(linkMatch?.[1] ?? "").split("#")[0];
    const title = stripHtml(linkMatch?.[2] ?? "");
    const summary = stripHtml(block.match(/<p class="feed-post-body-resumo"[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "");
    const image = decodeEntities(block.match(/<img[^>]+(?:src|srcSet)=["']([^"']+)["']/i)?.[1] ?? "").split(" ")[0] || null;
    const rawTime = block.match(/<span class="feed-post-datetime"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? "";
    const publishedAt = parseRelativePtDate(rawTime, link);

    return {
      id: `${source.id}-${index}-${Buffer.from(link || title).toString("base64url").slice(0, 12)}`,
      sourceId: source.id,
      source: source.label,
      sourceShort: source.displayName,
      category: source.category,
      color: source.color,
      logo: source.logo,
      title,
      link,
      summary,
      publishedAt,
      image
    };
  }).filter((item, index, items) => item.title && item.link && items.findIndex((other) => other.link === item.link) === index);
}

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const buffer = await response.arrayBuffer();
  const preview = new TextDecoder("utf-8").decode(buffer.slice(0, 220));
  const charset = (
    contentType.match(/charset=([^;\s]+)/i)?.[1] ||
    preview.match(/encoding=["']([^"']+)["']/i)?.[1] ||
    "utf-8"
  ).toLowerCase();
  const decoder = new TextDecoder(charset?.includes("iso-8859") ? "latin1" : "utf-8");
  return decoder.decode(buffer);
}

async function fetchWithRetries(url, source, attempt = 1) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(source.url, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent": USER_AGENT,
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
        Accept: "application/rss+xml, application/xml, text/xml, */*"
      }
    });

    const xml = await readResponse(response);
    const isFeed = /<(rss|feed|rdf:RDF)\b/i.test(xml);
    const isSitemap = /<urlset\b/i.test(xml);
    const isHtmlFeed = source.type === "html" && /bastian-feed-item|feed-post-body-title/i.test(xml);

    if (!response.ok || (!isFeed && !isSitemap && !isHtmlFeed)) {
      throw new Error(`Resposta ${response.status}${isFeed || isSitemap || isHtmlFeed ? "" : " sem feed reconhecivel"}`);
    }

    let items = source.type === "sitemap"
      ? parseSitemap(xml, source)
      : source.type === "html"
        ? parseGloboHtml(xml, source)
        : parseXml(xml, source);

    if (!items.length && isFeed) {
      items = parseXml(xml, source);
    }

    if (!items.length) {
      throw new Error("Feed reconhecido, mas sem itens recentes");
    }

    return { items, url };
  } catch (error) {
    if (attempt < 3) {
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
      return fetchWithRetries(url, source, attempt + 1);
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchSource(source) {
  const startedAt = Date.now();
  const urls = [source.url, ...(source.fallbackUrls || [])];
  let lastError = null;

  for (const url of urls) {
    try {
      const result = await fetchWithRetries(url, { ...source, url });
      const items = result.items;

      return {
        status: "ok",
        source: {
          ...source,
          activeUrl: result.url,
          responseMs: Date.now() - startedAt,
          itemCount: items.length,
          latestAt: items[0]?.publishedAt ?? null
        },
        items
      };
    } catch (error) {
      lastError = error;
    }
  }

  return {
    status: "degraded",
    source: {
      ...source,
      activeUrl: null,
      responseMs: Date.now() - startedAt,
      itemCount: 0,
      latestAt: null,
      error: lastError?.name === "AbortError" ? "Tempo esgotado" : lastError?.message || "Falha desconhecida"
    },
    items: []
  };
}

export default async function handler(request, response) {
  const selected = new URL(request.url, "https://hub-nacional.local").searchParams.get("source");
  const sources = selected && selected !== "all" ? SOURCES.filter((source) => source.id === selected) : SOURCES;

  const results = await Promise.all(sources.map(fetchSource));
  const items = results
    .flatMap((result) => result.items)
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));

  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Cache-Control", "no-store, max-age=0");
  response.status(200).json({
    generatedAt: new Date().toISOString(),
    sources: results.map((result) => result.source),
    items
  });
}
