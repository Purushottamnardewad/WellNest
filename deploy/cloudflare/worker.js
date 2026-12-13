// Serves WellNest at purushottamnardewad.com/wellnest. The files come from Vercel,
// which has them under the same path. The API is called directly, not through here.

const BASE = "/wellnest";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== BASE && !url.pathname.startsWith(`${BASE}/`)) {
      return new Response("Not found", { status: 404 });
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    }

    // one address for everyone: no www, and a slash after the name.
    // the API only accepts the address without www
    if (url.hostname.startsWith("www.") || url.pathname === BASE) {
      url.hostname = url.hostname.replace(/^www\./, "");
      if (url.pathname === BASE) url.pathname = `${BASE}/`;
      return Response.redirect(url.toString(), 308);
    }

    // cookies from the rest of the site are none of Vercel's business
    const headers = new Headers(request.headers);
    headers.delete("Cookie");
    // Vercel sends everyone else from its own address to this one. Without this
    // mark it would send these requests back here too, round and round
    headers.set("x-wellnest-proxy", "1");
    return fetch(new URL(url.pathname + url.search, env.ORIGIN), {
      method: request.method,
      headers,
      redirect: "manual",
    });
  },
};
