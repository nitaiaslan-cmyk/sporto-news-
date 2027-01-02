// Supabase Edge Function: article-share
// Serves crawler-readable Open Graph HTML for each article, then opens the normal article page.
// Deploy in Supabase Dashboard > Edge Functions as "article-share".
// The function must be public (turn OFF "Verify JWT") so WhatsApp's crawler can read its HTML.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SITE = "https://sporto-news.github.io";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]!));

function publicImageUrl(value: unknown): string {
  const fallback = `${SITE}/assets/sporto-social.svg`;
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return fallback;
    return parsed.href;
  } catch {
    return fallback;
  }
}

Deno.serve(async (req) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
  }

  const requestUrl = new URL(req.url);
  const id = requestUrl.searchParams.get("id")?.trim();
  if (!id || id.length > 100) {
    return new Response("Missing or invalid article id", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const { data, error } = await db.from("articles")
    .select("id,title,summary,image_url,category,author_name,published_at,created_at,status")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.error("article-share database error:", error.message);
    return new Response("Could not load article", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  if (!data) {
    return new Response("Article not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=30" },
    });
  }

  const articleUrl = `${SITE}/article.html?id=${encodeURIComponent(String(data.id))}`;
  const shareUrl = `${requestUrl.origin}${requestUrl.pathname}?id=${encodeURIComponent(String(data.id))}`;
  const title = String(data.title || "חדשות הספורט");
  const description = String(data.summary || title).replace(/\\s+/g, " ").trim().slice(0, 300);
  const image = publicImageUrl(data.image_url);
  const imageType = /\\.png(?:[?#]|$)/i.test(image) ? "image/png"
    : /\\.jpe?g(?:[?#]|$)/i.test(image) ? "image/jpeg"
    : /\\.webp(?:[?#]|$)/i.test(image) ? "image/webp"
    : "image/svg+xml";
  const published = data.published_at || data.created_at || "";
  const safeTitle = esc(title);
  const safeDescription = esc(description);
  const safeImage = esc(image);
  const safeArticleUrl = esc(articleUrl);
  const safeShareUrl = esc(shareUrl);

  const html = `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle} | SPORTO</title>
<meta name="description" content="${safeDescription}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${safeArticleUrl}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="SPORTO">
<meta property="og:locale" content="he_IL">
<meta property="og:title" content="${safeTitle}">
<meta property="og:description" content="${safeDescription}">
<meta property="og:url" content="${safeShareUrl}">
<meta property="og:image" content="${safeImage}">
<meta property="og:image:secure_url" content="${safeImage}">
<meta property="og:image:type" content="${imageType}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${safeTitle}">
<meta property="article:published_time" content="${esc(published)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${safeTitle} | SPORTO">
<meta name="twitter:description" content="${safeDescription}">
<meta name="twitter:image" content="${safeImage}">
<meta http-equiv="refresh" content="0;url=${safeArticleUrl}">
</head>
<body>
<p>מעבירים אותך לכתבה: <a href="${safeArticleUrl}">${safeTitle}</a></p>
<script>location.replace(${JSON.stringify(articleUrl)});</script>
</body>
</html>`;

  return new Response(req.method === "HEAD" ? null : html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60, s-maxage=300",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
});
