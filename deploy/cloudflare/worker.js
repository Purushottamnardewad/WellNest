// Serves WellNest at purushottamnardewad.com/wellnest. The files come from Vercel,
// which has them under the same path. The API is called directly, not through here.

const BASE = "/wellnest";

// The API's free server sleeps after 15 quiet minutes, and reminder emails can't
// go out while it does. Calling it keeps it on from 6 AM to 1 AM Indian time:
// about 600 hours a month, out of the 750 that Render gives for free.
const WAKES_AT = 6 * 60;
const STAYS_ON = 19 * 60;
const DAY = 24 * 60;
const INDIA = 5 * 60 + 30;

const isAwakeTime = (time) => {
  const minute = Math.floor(time / 60000) % DAY;
  return (minute + INDIA - WAKES_AT + DAY) % DAY <= STAYS_ON;
};

export default {
  // Every 10 minutes, see wrangler.toml
  async scheduled({ scheduledTime }, env) {
    if (!isAwakeTime(scheduledTime)) return;
    // Waking up takes about a minute. Anything thrown shows up in Cloudflare's logs
    const reply = await fetch(new URL("/health", env.API_ORIGIN), { signal: AbortSignal.timeout(120000) });
    if (!reply.ok) throw new Error(`The API answered ${reply.status}`);
  },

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

    // the API's own pages live on another server, so give them an address worth sharing
    if (url.pathname === `${BASE}/api-docs`) {
      return Response.redirect(new URL("/api/docs/", env.API_ORIGIN).toString(), 302);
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
