// node --test, with a stand-in for fetch. No Cloudflare account needed.
import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import worker from "./worker.js";

const env = { ORIGIN: "https://app.example.net", API_ORIGIN: "https://api.example.net" };
const realFetch = globalThis.fetch;
let sent;

beforeEach(() => {
  sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), ...init });
    return new Response("ok");
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const visit = (address, init) => worker.fetch(new Request(address, init), env);

test("passes the path and query on, without the site's cookies", async () => {
  const res = await visit("https://example.com/wellnest/doctor/queue?a=1", { headers: { Cookie: "x=1", Accept: "text/html" } });
  assert.equal(await res.text(), "ok");
  assert.equal(sent[0].url, "https://app.example.net/wellnest/doctor/queue?a=1");
  assert.equal(sent[0].headers.get("Cookie"), null);
  assert.equal(sent[0].headers.get("Accept"), "text/html");
  assert.equal(sent[0].headers.get("x-wellnest-proxy"), "1");
});

test("sends www and the missing slash to the one address", async () => {
  for (const [from, to] of [
    ["https://example.com/wellnest", "https://example.com/wellnest/"],
    ["https://example.com/wellnest?a=1", "https://example.com/wellnest/?a=1"],
    ["https://www.example.com/wellnest/login", "https://example.com/wellnest/login"],
  ]) {
    const res = await visit(from);
    assert.equal(res.status, 308);
    assert.equal(res.headers.get("Location"), to);
  }
  assert.equal(sent.length, 0);
});

test("has a short address for the API docs", async () => {
  const res = await visit("https://example.com/wellnest/api-docs");
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "https://api.example.net/api/docs/");
  assert.equal(sent.length, 0);
});

test("refuses other paths and methods", async () => {
  assert.equal((await visit("https://example.com/wellnest-fake")).status, 404);
  assert.equal((await visit("https://example.com/wellnest/", { method: "POST", body: "x" })).status, 405);
  assert.equal(sent.length, 0);
});

test("calls the API from 6 AM to 1 AM Indian time, and lets it sleep after that", async () => {
  const run = (time) => worker.scheduled({ scheduledTime: Date.parse(time) }, { API_ORIGIN: "https://api.example.net" });
  for (const time of ["2026-12-14T06:00+05:30", "2026-12-14T12:00+05:30", "2026-12-14T23:50+05:30", "2026-12-15T00:00+05:30", "2026-12-15T01:00+05:30"]) {
    sent.length = 0;
    await run(time);
    assert.deepEqual(sent.map(({ url }) => url), ["https://api.example.net/health"], time);
  }
  for (const time of ["2026-12-15T01:10+05:30", "2026-12-15T03:00+05:30", "2026-12-15T05:50+05:30"]) {
    sent.length = 0;
    await run(time);
    assert.equal(sent.length, 0, time);
  }
});

test("a failing API shows up as an error", async () => {
  globalThis.fetch = async () => new Response("down", { status: 503 });
  await assert.rejects(
    worker.scheduled({ scheduledTime: Date.parse("2026-12-14T12:00+05:30") }, { API_ORIGIN: "https://api.example.net" }),
    /answered 503/
  );
});
