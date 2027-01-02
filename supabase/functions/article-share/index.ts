// Supabase Edge Function: article-share
// Deploy from Supabase Dashboard > Edge Functions as "article-share".
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SITE = "https://sporto-news.github.io";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]!));

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id || id.length > 100) return new Response("Missing article id", { status: 400 });

  const { data, error } = await db.from("articles")
    .select("id,title,summary,image_url,category,author_name,published_at,created_at,status")
    .eq("id", id).eq("status", "published").maybeSingle();

  if (error || !data) return new Response("Article not found", { status: 404 });

  const canonical = `${SITE}/article.html?id=${encodeURIComponent(String(data.id))}`;
  const title = String(data.title || "חדשות הספורט | SPORTO");
  const description = String(data.summary || title).slice(0, 300);
  const image = String(data.image_url || `${SITE}/assets/sporto-social.svg`);
  const html = `<!doctype html><html lang="he" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | SPORTO</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="SPORTO">
<meta property="og:locale" content="he_IL">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:secure_url" content="${esc(image)}">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)} | SPORTO">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(canonical)}">
</head><body><p>מעבירים אותך לכתבה: <a href="${esc(canonical)}">${esc(title)}</a></p>
<script>location.replace(${JSON.stringify(canonical)});</script></body></html>`;
  return new Response(html, { headers: {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=60, s-maxage=300",
    "X-Content-Type-Options": "nosniff",
  }});
});
