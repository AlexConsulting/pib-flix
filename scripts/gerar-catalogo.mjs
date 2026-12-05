/*
  PIBFlix — gera o catalog.json com os vídeos e playlists do canal.
  Executado pelo GitHub Actions (.github/workflows/catalogo.yml) — também roda local:
    YT_API_KEY=suachave node scripts/gerar-catalogo.mjs
  Desenvolvido por Alex Silva - 2026 | V. 2.0.0
*/
import fs from "node:fs";

const KEY = process.env.YT_API_KEY;
const CH = process.env.CHANNEL_ID || "UC0-ZVt4I_S22nmo3_Q9iW5Q";          // @pibdemauasp
const SITE = process.env.SITE_URL || "https://alexconsulting.github.io/";  // usado se a chave tiver restrição de domínio
const MAX_VIDEOS = +process.env.MAX_VIDEOS || 1500;
const MAX_PLAYLISTS = +process.env.MAX_PLAYLISTS || 30;
const OUT = process.env.OUT || "catalog.json";

if (!KEY) { console.error("Defina a variável YT_API_KEY."); process.exit(1); }

async function api(path, params) {
  const u = new URL("https://www.googleapis.com/youtube/v3/" + path);
  Object.entries({ ...params, key: KEY }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { Referer: SITE } });
  if (!r.ok) {
    let msg = "";
    try { const e = (await r.json()).error; msg = `${e.message} [${(e.errors && e.errors[0] && e.errors[0].reason) || e.status}]`; } catch (_) {}
    throw new Error(`${path}: HTTP ${r.status} - ${msg}`.replace(/\s+/g, " "));
  }
  return r.json();
}

async function playlistItems(playlistId, part, max) {
  const out = []; let token = "";
  do {
    const d = await api("playlistItems", { part, playlistId, maxResults: 50, pageToken: token });
    out.push(...d.items); token = d.nextPageToken || "";
  } while (token && out.length < max);
  return out;
}

const secs = iso => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "") || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };

process.on("unhandledRejection", e => { console.error("ERRO: " + (e && e.message ? e.message : e)); process.exit(1); });
console.log("Chave recebida: " + (KEY ? KEY.length + " caracteres" : "NÃO"));

// 1) uploads do canal
const items = await playlistItems("UU" + CH.slice(2), "snippet,contentDetails", MAX_VIDEOS);

// 2) duração, visualizações e estado (ao vivo / agendado)
const det = {};
for (let i = 0; i < items.length; i += 50) {
  const ids = items.slice(i, i + 50).map(x => x.contentDetails.videoId).join(",");
  const d = await api("videos", { part: "contentDetails,snippet,statistics", id: ids });
  d.items.forEach(v => {
    det[v.id] = { dur: secs(v.contentDetails.duration), live: v.snippet.liveBroadcastContent || "none", views: +((v.statistics || {}).viewCount) || 0 };
  });
}

const ALL = items.map(x => {
  const t = x.snippet.thumbnails || {}, id = x.contentDetails.videoId, d = det[id];
  if (!d || d.live !== "none") return null;                        // ignora privados, apagados, ao vivo e agendados
  return {
    id, title: x.snippet.title, date: x.contentDetails.videoPublishedAt || x.snippet.publishedAt,
    thumb: (t.high || t.medium || {}).url || "", big: (t.maxres || t.standard || t.high || {}).url || "",
    dur: d.dur, live: "none", views: d.views, cat: "Outros", desc: (x.snippet.description || "").slice(0, 600)
  };
}).filter(Boolean);

// 3) playlists (séries) com todos os vídeos de cada uma
const pls = [];
let token = "";
do {
  const d = await api("playlists", { part: "snippet", channelId: CH, maxResults: 50, pageToken: token });
  pls.push(...d.items); token = d.nextPageToken || "";
} while (token && pls.length < MAX_PLAYLISTS);

const PL = [];
for (const p of pls.slice(0, MAX_PLAYLISTS)) {
  try {
    const it = await playlistItems(p.id, "contentDetails", 1000);
    PL.push({ title: p.snippet.title, ids: it.map(x => x.contentDetails.videoId) });
  } catch (e) { console.warn("Playlist ignorada:", p.snippet.title, e.message); }
}

// 4) segurança: não sobrescreve um catálogo bom por um resultado muito menor
if (fs.existsSync(OUT)) {
  try {
    const old = JSON.parse(fs.readFileSync(OUT, "utf8"));
    if (old.ALL && ALL.length < old.ALL.length * 0.5) { console.error(`Catálogo novo (${ALL.length}) bem menor que o atual (${old.ALL.length}). Abortando.`); process.exit(1); }
  } catch (e) {}
}
if (ALL.length < 5) { console.error("Poucos vídeos retornados. Abortando."); process.exit(1); }

fs.writeFileSync(OUT, JSON.stringify({ ts: Date.now(), ch: CH, ALL, PL }));
console.log(`catalog.json gerado: ${ALL.length} vídeos, ${PL.length} playlists.`);