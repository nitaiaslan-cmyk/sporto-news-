import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const supabaseUrl = "https://zylbnfzkldsiizlnhmnw.supabase.co";
const supabaseKey = "sb_publishable_i_brGqn29MLgpP-kroWHFQ_hDz_nZw2";
const site = "https://sporto-news.github.io";
const response = await fetch(`${supabaseUrl}/rest/v1/articles?select=id,title,summary,image_url,published_at,created_at,status&status=eq.published&order=published_at.desc`, {
  headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }
});
if (!response.ok) throw new Error(`Supabase returned ${response.status}: ${await response.text()}`);
const articles = await response.json();
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const ids = new Map();
for (const article of articles) {
  const id = String(article.id);
  const short = id.replace(/-/g, "").slice(0, 8).toLowerCase();
  if (ids.has(short)) throw new Error(`Short ID collision: ${short}`);
  ids.set(short, id);
  const title = String(article.title || "חדשות הספורט");
  const description = String(article.summary || title).replace(/\s+/g, " ").trim().slice(0, 300);
  const image = typeof article.image_url === "string" && /^https?:\/\//i.test(article.image_url)
    ? article.image_url : `${site}/assets/sporto-social.svg`;
  const articleUrl = `${site}/article.html?id=${encodeURIComponent(id)}`;
  const shareUrl = `${site}/s/${short}/`;
  const html = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | SPORTO</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(articleUrl)}"><meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article"><meta property="og:site_name" content="SPORTO"><meta property="og:locale" content="he_IL">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(shareUrl)}"><meta property="og:image" content="${esc(image)}"><meta property="og:image:secure_url" content="${esc(image)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(articleUrl)}"></head><body><p><a href="${esc(articleUrl)}">${esc(title)}</a></p><script>location.replace(${JSON.stringify(articleUrl)})<\/script></body></html>`;
  const path = join("s", short, "index.html");
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, html);
}
console.log(`Generated ${articles.length} SPORTO share pages.`);
