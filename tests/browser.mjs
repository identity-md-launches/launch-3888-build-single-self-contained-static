// Interaction check on the built export, served under a gateway-style subpath with live gateways.
// Needs Playwright, which is not a project dependency: PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/browser.mjs [shot-dir]
import { readFile } from "node:fs/promises";
import http from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const shots = process.argv[2];
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const server = http.createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split("?")[0]);
  try {
    if (!path.startsWith("/ipfs/demo/")) throw 0;
    const file = path.slice(11) || "index.html";
    const body = await readFile(join(dist, file));
    res.setHeader("content-type", types[extname(file)] ?? "application/octet-stream").end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/ipfs/demo/`;
const proxy = process.env.HTTP_PROXY ? { server: process.env.HTTP_PROXY, bypass: "127.0.0.1" } : undefined;
const browser = await chromium.launch({ proxy });
let failed = 0;
const ok = (name, pass, detail = "") => { if (!pass) failed++; console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? ` (${detail})` : ""}`); };
const gatewayHosts = /ipfs\.filebase\.io|ipfs\.orbitor\.dev|gateway\.pinata\.cloud|4everland\.io/;

async function open(options = {}, setup = async () => {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options.context });
  const page = await context.newPage();
  const errors = [], hosts = new Set();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !gatewayHosts.test(m.location().url + m.text())) errors.push(m.text()); });
  page.on("request", (r) => { const u = new URL(r.url()); if (u.protocol.startsWith("http")) hosts.add(u.host); });
  await setup(page);
  await page.goto(base + (options.hash ?? ""));
  return { page, errors, hosts, context };
}

async function live() {
  const { page, errors, hosts, context } = await open({ context: { permissions: ["clipboard-read", "clipboard-write"] } });
  const answer = page.locator("#place .answer");
  await page.locator(".proven").waitFor({ timeout: 25_000 });
  ok("two or more live gateways prove the same bytes", /[2-4] of 4 gateways/.test(await page.locator(".proven").innerText()), await page.locator(".proven").innerText());
  ok("verified image is drawn", await page.locator(".preview img").evaluate((i) => i.decode().then(() => i.naturalWidth > 0)));
  const before = await answer.innerText();
  await page.keyboard.press("Tab");
  ok("skip link takes first focus", (await page.evaluate(() => document.activeElement.className)) === "skip");
  await page.fill("#word", "  OCEAN ");
  await page.press("#word", "Enter");
  const ocean = await answer.innerText();
  ok("Enter resolves a new word, normalised", ocean.includes("“ocean”") && ocean !== before, ocean);
  ok("the word is in the address", page.url().endsWith("#word=ocean"));
  await page.fill("#word", "two words");
  await page.click("text=Find its place");
  ok("a phrase is refused beside the field, and focus returns", (await page.locator("#word-error").innerText()).includes("one word") && (await page.evaluate(() => document.activeElement.id)) === "word" && (await answer.innerText()) === ocean);
  await page.click("button:text-is('café')");
  ok("example button resolves and clears the error", (await answer.innerText()).includes("“café”") && (await page.locator("#word-error").innerText()) === "");
  await page.locator(".proven").waitFor({ timeout: 25_000 });
  await page.click("text=Flip one bit");
  ok("one flipped bit is caught", (await page.locator("text=Different bytes").count()) === 1 && (await page.locator(".copies mark").count()) > 4, `${await page.locator(".copies mark").count()} of 8 hash groups differ`);
  if (shots) await page.locator("#everywhere").screenshot({ path: join(shots, "flipped.png") });
  await page.click("text=Fetch again");
  ok("fetch again restarts", (await page.locator("text=Fetching…").count()) > 0);
  await page.locator(".proven").waitFor({ timeout: 25_000 });
  const spheres = page.locator("#spheres");
  const wordPath = await spheres.locator(".digits").innerText();
  await spheres.locator("input[type=radio]").nth(0).focus();
  await page.keyboard.press("ArrowDown");
  const filePath = await spheres.locator(".digits").innerText();
  const cidHash = (await page.locator(".copies .hash").first().innerText()).replace(/\s/g, "");
  ok("arrow key switches to the file's hash", wordPath !== filePath && (await spheres.locator(".hash").innerText()).replace(/\s/g, "") === cidHash);
  const time = () => spheres.locator(".big").nth(1).innerText();
  const t0 = await time(); await page.waitForTimeout(1300); const t1 = await time();
  await page.click("text=Hold the clock"); const t2 = await time(); await page.waitForTimeout(1300);
  ok("clock ticks, then holds", t0 !== t1 && t2 === (await time()), `${t0} to ${t1}`);
  await page.click("text=See the full ladder receipt");
  await page.click("text=Copy receipt as JSON");
  await page.locator("#spheres >> text=Copied").waitFor();
  const receipt = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
  ok("receipt copies as JSON", receipt.path.word === filePath && receipt.sha256 === cidHash);
  ok("only the page and its four gateways are contacted", [...hosts].every((h) => h.startsWith("127.0.0.1") || gatewayHosts.test(h)), [...hosts].filter((h) => !h.startsWith("127")).join(", "));
  ok("no script or policy errors", errors.length === 0, errors.join("; "));
  await context.close();
}

async function hostile() {
  const { page, errors, context } = await open({}, async (page) => {
    await page.route(/filebase/, (r) => r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, body: "forged" }));
    await page.route(/pinata|4everland/, (r) => r.abort());
  });
  await page.locator(".status.bad >> text=Different bytes").waitFor();
  await page.locator(".status.good").waitFor({ timeout: 25_000 });
  ok("a forged reply is rejected and one good copy is not called proof", (await page.locator(".proven").count()) === 0 && /Only one gateway answered/.test(await page.locator("#everywhere .answer").innerText()), await page.locator("#everywhere .answer").innerText());
  ok("no script errors with bad gateways", errors.length === 0, errors.join("; "));
  await context.close();
}

async function offline() {
  let up = false;
  const { page, context } = await open({}, (page) => page.route(gatewayHosts, (r) => (up ? r.continue() : r.abort())));
  await page.locator("text=Unable to fetch this file").waitFor();
  ok("place still resolves offline, and the failure says what to do", (await page.locator("#place .answer").innerText()).includes("lighthouse") && /fetch again/.test(await page.locator("#everywhere .answer").innerText()));
  if (shots) await page.locator(".pair").screenshot({ path: join(shots, "offline.png") });
  up = true;
  await page.click("button:text-is('Try again')");
  const recovered = await page.locator(".proven").waitFor({ timeout: 26_000 }).then(() => true, () => false);
  ok("try again recovers", recovered, (await page.locator(".copies").innerText()).replace(/[0-9a-f]{8}\s|\s+/g, " ").slice(0, 400));
  await context.close();
}

async function widths() {
  const { page, context } = await open({ hash: `#word=${"w".repeat(64)}`, context: { reducedMotion: "reduce" } });
  ok("a shared link opens its word", (await page.locator("#place .answer").innerText()).includes("wwww"));
  await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
  for (const width of [320, 390, 640, 720, 768, 896, 1024, 1120, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const bad = await page.evaluate(() => {
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth) out.push(`page ${document.documentElement.scrollWidth}`);
      for (const box of document.querySelectorAll(".card, .readout, .three article")) {
        const edge = box.getBoundingClientRect().right;
        for (const el of box.querySelectorAll("code, dd, p, button, h1, h2, h3")) if (!el.closest(".sr") && el.getBoundingClientRect().right > edge + 1) out.push(`${el.tagName}.${el.className}`);
      }
      return out;
    });
    ok(`no overflow at ${width}`, bad.length === 0, [...new Set(bad)].join(", "));
    if (shots && width === 768) await page.screenshot({ path: join(shots, "768.png"), fullPage: true });
  }
  await context.close();
}

try {
  const runs = await Promise.allSettled([live(), hostile(), offline(), widths()]);
  for (const r of runs) if (r.status === "rejected") ok("run completed", false, r.reason.message.split("\n").slice(0, 3).join(" "));
} finally { await browser.close(); server.close(); }
console.log(failed ? `${failed} failed` : "all passed");
process.exitCode = failed ? 1 : 0;
