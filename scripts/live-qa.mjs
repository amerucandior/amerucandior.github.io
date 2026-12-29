import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const KEEP_SCREENSHOTS = process.argv.includes("--keep-screenshots");
const QA_BASE_DIR = "/tmp/codex-handoff";
const PROFILE_DIR = path.join(QA_BASE_DIR, `portfolio-qa-${process.pid}`);
const SHOT_DIR = path.join(QA_BASE_DIR, "portfolio-qa-screenshots");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`);
  console.log(`PASS: ${msg}`);
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      let filePath = path.resolve(REPO_ROOT, rel);
      if (filePath.startsWith(REPO_ROOT) && fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      if (!filePath.startsWith(REPO_ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      const ct = MIME[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": ct });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function runHttpProbes(baseUrl) {
  const routes = [
    { p: "/", type: "text/html", nonEmpty: true },
    { p: "/writing/", type: "text/html", nonEmpty: true },
    { p: "/writing/payment-switch-timeouts/", type: "text/html", nonEmpty: true },
    { p: "/writing/testing-llm-pipelines/", type: "text/html", nonEmpty: true },
    { p: "/styles/tokens.css", type: "text/css", nonEmpty: true },
    { p: "/styles/atomus.css", type: "text/css", nonEmpty: true },
    { p: "/styles/writing.css", type: "text/css", nonEmpty: true },
    { p: "/scripts/app.js", type: "javascript", nonEmpty: true },
    { p: "/assets/favicon.svg", type: "image/svg+xml", nonEmpty: true },
    { p: "/assets/og-image.png", type: "image/png", nonEmpty: true },
    { p: "/assets/Ian_Mwirigi_CV.pdf", type: "application/pdf", nonEmpty: true },
    { p: "/robots.txt", type: "text/plain", nonEmpty: true },
    { p: "/sitemap.xml", type: "application/xml", nonEmpty: true },
    { p: "/llms.txt", type: "text/plain", nonEmpty: true },
    { p: "/.nojekyll", type: "application/octet-stream", nonEmpty: false }
  ];

  for (const route of routes) {
    const res = await fetch(`${baseUrl}${route.p}`);
    const body = await res.arrayBuffer();
    const ct = res.headers.get("content-type") || "";
    assert(res.status === 200, `HTTP 200 ${route.p} (${body.byteLength}B, ${ct})`);
    assert(ct.includes(route.type), `Content-Type ${route.p} includes ${route.type}`);
    if (route.nonEmpty) {
      assert(body.byteLength > 0, `Non-empty response body for ${route.p}`);
    }
  }
}

function findChromeBinary() {
  const candidates = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  throw new Error("No Chromium/Google Chrome binary found");
}

function launchChrome() {
  fs.mkdirSync(PROFILE_DIR, { recursive: true });
  const bin = findChromeBinary();
  const proc = spawn(
    bin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--remote-debugging-port=0",
      `--user-data-dir=${PROFILE_DIR}`,
      "--window-size=1440,900",
      "about:blank"
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  return new Promise((resolve, reject) => {
    let stderrBuf = "";
    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error(`Chrome DevTools startup timeout. stderr=${stderrBuf}`));
    }, 15000);

    proc.stderr.on("data", (chunk) => {
      stderrBuf += chunk.toString("utf8");
      const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve({ proc, wsUrl: m[1] });
      }
    });
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}). stderr=${stderrBuf}`));
    });
  });
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.seq = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async open() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve(), { once: true });
      this.ws.addEventListener("error", (err) => reject(err), { once: true });
    });
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`CDP error ${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method) {
        const list = this.listeners.get(msg.method) || [];
        for (const fn of list) fn(msg.params, msg.sessionId);
      }
    });
  }

  on(method, fn) {
    const list = this.listeners.get(method) || [];
    list.push(fn);
    this.listeners.set(method, list);
  }

  send(method, params = {}, sessionId = undefined) {
    const id = ++this.seq;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore close errors
    }
  }
}

async function evalJs(cdp, sessionId, expression) {
  const res = await cdp.send(
    "Runtime.evaluate",
    { expression, returnByValue: true, awaitPromise: true },
    sessionId
  );
  if (res.exceptionDetails) {
    throw new Error(`Page eval exception: ${JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result ? res.result.value : undefined;
}

async function saveShot(cdp, sessionId, fileName, fullPage = false) {
  const params = { format: "png" };
  if (fullPage) {
    const metrics = await cdp.send("Page.getLayoutMetrics", {}, sessionId);
    const width = Math.ceil(metrics.contentSize.width);
    const height = Math.ceil(metrics.contentSize.height);
    params.captureBeyondViewport = true;
    params.clip = { x: 0, y: 0, width, height, scale: 1 };
  }
  const { data } = await cdp.send("Page.captureScreenshot", params, sessionId);
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const target = path.join(SHOT_DIR, fileName);
  fs.writeFileSync(target, Buffer.from(data, "base64"));
  console.log(`SHOT: ${target}`);
}

async function main() {
  let serverObj = null;
  let chromeObj = null;
  let cdp = null;

  try {
    serverObj = await startStaticServer();
    console.log(`SERVER: ${serverObj.baseUrl}`);
    await runHttpProbes(serverObj.baseUrl);

    chromeObj = await launchChrome();
    console.log(`CHROME: ${chromeObj.wsUrl}`);

    cdp = new CdpClient(chromeObj.wsUrl);
    await cdp.open();

    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });

    const pageErrors = [];
    const consoleErrors = [];
    cdp.on("Runtime.exceptionThrown", (params) => {
      pageErrors.push(params.exceptionDetails?.text || "unknown exception");
    });
    cdp.on("Runtime.consoleAPICalled", (params) => {
      if (params.type === "error") {
        consoleErrors.push(params.args.map((a) => a.value ?? a.description ?? "").join(" "));
      }
    });

    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Runtime.enable", {}, sessionId);

    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
      sessionId
    );

    const loadDone = new Promise((resolve) => {
      cdp.on("Page.loadEventFired", () => resolve());
    });
    await cdp.send("Page.navigate", { url: `${serverObj.baseUrl}/` }, sessionId);
    await Promise.race([loadDone, new Promise((r) => setTimeout(r, 8000))]);
    await new Promise((r) => setTimeout(r, 600));

    // Computed Atomus style assertions at 1440x900
    const styles = await evalJs(
      cdp,
      sessionId,
      `(() => {
        const gs = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          const cs = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          return { bg: cs.backgroundColor, r: cs.borderTopLeftRadius, transform: cs.transform, rowGap: cs.rowGap, w: rect.width, h: rect.height };
        };
        return {
          body: gs("body"),
          lavender: gs("#lavender-field"),
          coral: gs(".feature-slab--coral"),
          electric: gs(".feature-slab--electric"),
          spread: gs(".spread-stack"),
          editor: gs(".editor-panel"),
          preview: gs(".preview-stage"),
          blueSticker: gs(".closing-sticker-blue"),
          iceSticker: gs(".closing-sticker-ice"),
          title: document.title,
          h1Text: document.querySelector("h1")?.textContent?.replace(/\\s+/g, " ").trim()
        };
      })()`
    );

    assert(styles.body.bg === "rgb(18, 18, 18)", `body bg is ${styles.body.bg}`);
    assert(styles.lavender.bg === "rgb(190, 169, 248)", `lavender bg is ${styles.lavender.bg}`);
    assert(styles.lavender.r === "77px", `lavender radius is ${styles.lavender.r}`);
    assert(styles.coral.bg === "rgb(255, 91, 81)", `coral slab bg is ${styles.coral.bg}`);
    assert(styles.coral.r === "50.4px", `coral slab radius is ${styles.coral.r}`);
    assert(styles.electric.bg === "rgb(33, 114, 255)", `electric slab bg is ${styles.electric.bg}`);
    assert(styles.electric.r === "50.4px", `electric slab radius is ${styles.electric.r}`);
    assert(styles.spread.rowGap === "7.2px", `spread rowGap is ${styles.spread.rowGap}`);
    assert(styles.editor.bg === "rgb(251, 251, 251)", `editor bg is ${styles.editor.bg}`);
    assert(styles.editor.r === "21.6px", `editor radius is ${styles.editor.r}`);
    assert(
      styles.preview.w >= styles.editor.w * 1.8,
      `preview width (${styles.preview.w.toFixed(1)}) >= 1.8x editor width (${styles.editor.w.toFixed(1)})`
    );
    assert(styles.blueSticker.r === "90px", `blue closing sticker radius is ${styles.blueSticker.r}`);
    assert(
      styles.iceSticker.transform && styles.iceSticker.transform !== "none",
      `ice closing sticker rotated transform is ${styles.iceSticker.transform}`
    );

    // Screenshot desktop before mutation
    if (KEEP_SCREENSHOTS) {
      await saveShot(cdp, sessionId, "desktop-1440.png", false);
      await saveShot(cdp, sessionId, "desktop-full-1440.png", true);
    }

    // Live interaction 1: Lavender switch toggle + drag + reset
    const switchResult = await evalJs(
      cdp,
      sessionId,
      `(() => {
        const sw = document.querySelector("#lavender-field button[role='switch']");
        const track = sw.querySelector(".switch-track");
        const beforeChecked = sw.getAttribute("aria-checked");
        const beforeBg = getComputedStyle(track).backgroundColor;
        sw.click();
        const afterChecked = sw.getAttribute("aria-checked");
        const afterBg = getComputedStyle(track).backgroundColor;
        return { beforeChecked, beforeBg, afterChecked, afterBg, status: document.querySelector("#workbench-status").textContent };
      })()`
    );
    assert(switchResult.beforeChecked === "true" && switchResult.afterChecked === "false", "Workbench switch toggled true -> false");
    assert(switchResult.beforeBg === "rgb(25, 169, 123)", `Switch on-color is ${switchResult.beforeBg}`);
    assert(switchResult.status.includes("2 of 3"), `Workbench status updated: ${switchResult.status}`);
    await new Promise((r) => setTimeout(r, 260));
    const offBg = await evalJs(
      cdp,
      sessionId,
      `getComputedStyle(document.querySelector("#lavender-field button[role='switch'] .switch-track")).backgroundColor`
    );
    assert(offBg === "rgb(210, 212, 214)", `Switch off-color is ${offBg}`);

    const dragResult = await evalJs(
      cdp,
      sessionId,
      `(() => {
        const chip = document.querySelector("#lavender-field [data-draggable='true']");
        const rect = chip.getBoundingClientRect();
        const startX = rect.left + rect.width / 2;
        const startY = rect.top + rect.height / 2;
        chip.dispatchEvent(new PointerEvent("pointerdown", { clientX: startX, clientY: startY, button: 0, bubbles: true, pointerId: 1 }));
        chip.dispatchEvent(new PointerEvent("pointermove", { clientX: startX + 70, clientY: startY - 40, button: 0, bubbles: true, pointerId: 1 }));
        chip.dispatchEvent(new PointerEvent("pointerup", { clientX: startX + 70, clientY: startY - 40, button: 0, bubbles: true, pointerId: 1 }));
        const movedDx = chip.style.getPropertyValue("--dx");
        const movedDy = chip.style.getPropertyValue("--dy");
        document.querySelector("#reset-workbench").click();
        const resetDx = chip.style.getPropertyValue("--dx");
        const resetSw = document.querySelector("#lavender-field button[role='switch']").getAttribute("aria-checked");
        return { movedDx, movedDy, resetDx, resetSw };
      })()`
    );
    assert(dragResult.movedDx === "70px" && dragResult.movedDy === "-40px", `Chip dragged by (${dragResult.movedDx}, ${dragResult.movedDy})`);
    assert(dragResult.resetDx === "0px" && dragResult.resetSw === "true", "Reset table restored chip position and switch defaults");

    // Live interaction 2: Editor duet filtering + lens switch
    const inspectorResult = await evalJs(
      cdp,
      sessionId,
      `(() => {
        const sel = document.querySelector("#system-select");
        const initialCount = sel.options.length;
        const initialTitle = document.querySelector("#preview-title").textContent;
        document.querySelector("#filter-public-only").click();
        const publicCount = sel.options.length;
        const firstPublicHref = document.querySelector("#preview-links a")?.getAttribute("href") || "";
        document.querySelector(".palette-btn[data-domain='fintech']").click();
        const fintechPublicCount = sel.options.length;
        const fintechPublicTitle = document.querySelector("#preview-title").textContent;
        document.querySelector(".lens-btn[data-lens='proof']").click();
        const proofVisible = getComputedStyle(document.querySelector("#preview-proof-panel")).display !== "none";
        const flowHidden = getComputedStyle(document.querySelector("#preview-flow-panel")).display === "none";
        document.querySelector(".palette-btn[data-domain='all']").click();
        document.querySelector("#filter-public-only").click();
        document.querySelector(".lens-btn[data-lens='flow']").click();
        const flowRestored = getComputedStyle(document.querySelector("#preview-flow-panel")).display !== "none";
        const proofHiddenAgain = getComputedStyle(document.querySelector("#preview-proof-panel")).display === "none";
        return { initialCount, initialTitle, publicCount, firstPublicHref, fintechPublicCount, fintechPublicTitle, proofVisible, flowHidden, flowRestored, proofHiddenAgain };
      })()`
    );
    assert(inspectorResult.initialCount === 11, `Initial inspector option count is ${inspectorResult.initialCount}`);
    assert(inspectorResult.publicCount === 5, `Public-only filter narrowed options to ${inspectorResult.publicCount}`);
    assert(
      inspectorResult.firstPublicHref.startsWith("https://github.com/amerucandior/"),
      `Public repo link verified: ${inspectorResult.firstPublicHref}`
    );
    assert(inspectorResult.fintechPublicCount === 2, `Public fintech filter narrowed to ${inspectorResult.fintechPublicCount} (${inspectorResult.fintechPublicTitle})`);
    assert(inspectorResult.proofVisible && inspectorResult.flowHidden && inspectorResult.flowRestored && inspectorResult.proofHiddenAgain, "Lens toggle swapped flow diagram and proof/stack panel computed display cleanly");

    // Verify Read write-up secondary links on payment-switch-sandbox and job-tracker-agent
    const writeupLinks = await evalJs(
      cdp,
      sessionId,
      `(() => {
        const sel = document.querySelector("#system-select");
        const checkId = (id) => {
          sel.value = id;
          sel.dispatchEvent(new Event("change", { bubbles: true }));
          return Array.from(document.querySelectorAll("#preview-links a")).map((a) => ({
            text: a.textContent.trim(),
            href: a.getAttribute("href"),
            target: a.getAttribute("target") || ""
          }));
        };
        const pss = checkId("payment-switch-sandbox");
        const jta = checkId("job-tracker-agent");
        sel.value = "gimac-api";
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        return { pss, jta };
      })()`
    );
    assert(
      writeupLinks.pss.some((l) => l.text === "Read write-up" && l.href === "./writing/payment-switch-timeouts/" && l.target === ""),
      "Inspector payment-switch-sandbox card links to ./writing/payment-switch-timeouts/ (same-tab)"
    );
    assert(
      writeupLinks.jta.some((l) => l.text === "Read write-up" && l.href === "./writing/testing-llm-pipelines/" && l.target === ""),
      "Inspector job-tracker-agent card links to ./writing/testing-llm-pipelines/ (same-tab)"
    );

    // Semantic h1, SEO metadata, dead-link absence, and WCAG AA contrast assertions
    const a11ySeo = await evalJs(
      cdp,
      sessionId,
      `(() => {
        const parseRgb = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
        const lum = ([r, g, b]) => {
          const ch = [r, g, b].map((v) => {
            const n = v / 255;
            return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
        };
        const ratio = (sel, bgSel) => {
          const fg = parseRgb(getComputedStyle(document.querySelector(sel)).color);
          const bgEl = bgSel ? document.querySelector(bgSel) : document.querySelector(sel);
          const bg = parseRgb(getComputedStyle(bgEl).backgroundColor);
          const l1 = lum(fg), l2 = lum(bg);
          return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
        };
        const fonts = Array.from(document.fonts).map((f) => f.family);
        const html = document.documentElement.outerHTML;
        return {
          h1Text: document.querySelector("h1")?.textContent?.replace(/\\s+/g, " ").trim(),
          h1HasSvg: Boolean(document.querySelector("h1 svg")),
          hasCanonical: Boolean(document.querySelector("link[rel='canonical']")),
          hasOgImage: Boolean(document.querySelector("meta[property='og:image']")),
          hasTwitterCard: Boolean(document.querySelector("meta[name='twitter:card']")),
          hasJsonLd: Boolean(document.querySelector("script[type='application/ld+json']")),
          hasNetlens: html.includes("netlens"),
          hasDeadFontDecl: getComputedStyle(document.documentElement).getPropertyValue("--font-sans").includes("Ppneuemontreal"),
          demoLinks: Array.from(document.querySelectorAll("#demos a")).map((a) => a.href),
          heroActionHrefs: Array.from(document.querySelectorAll(".hero-actions a")).map((a) => a.getAttribute("href") || ""),
          proofRow2: (document.querySelectorAll(".inclusions-stack .inclusion")[1]?.textContent || "").replace(/\\s+/g, " ").trim(),
          contrast: {
            footerCredit: ratio(".footer-credit", "body"),
            coralBody: ratio(".feature-slab--coral .body", ".feature-slab--coral"),
            coralBtn: ratio(".toy-btn--coral", ".toy-btn--coral"),
            greenBtn: ratio(".toy-btn--green", ".toy-btn--green"),
            electricBody: ratio(".feature-slab--electric .body", ".feature-slab--electric"),
            blueBtn: ratio(".toy-btn--blue", ".toy-btn--blue"),
            previewCta: ratio(".demo-card .preview-cta", ".demo-card .preview-cta")
          },
          loadedFontsCount: fonts.length
        };
      })()`
    );
    assert(a11ySeo.h1Text === "Ship real fintech systems.", `Clean h1 text is "${a11ySeo.h1Text}"`);
    assert(!a11ySeo.h1HasSvg, "No <svg> nested inside <h1>");
    assert(a11ySeo.hasCanonical && a11ySeo.hasOgImage && a11ySeo.hasTwitterCard && a11ySeo.hasJsonLd, "Canonical, OG image, Twitter card, and JSON-LD present");
    assert(!a11ySeo.hasNetlens, "Zero netlens references remain in rendered DOM");
    assert(!a11ySeo.hasDeadFontDecl, "No dead Ppneuemontreal declaration in --font-sans");
    assert(a11ySeo.demoLinks.length === 4, `Creative coding shelf exposes 4 demo/source links (got ${a11ySeo.demoLinks.length})`);
    assert(
      a11ySeo.heroActionHrefs.length === 3 &&
        a11ySeo.heroActionHrefs.some((h) => h.includes("assets/Ian_Mwirigi_CV.pdf")),
      `Hero actions expose 3 links including CV PDF (got ${a11ySeo.heroActionHrefs.join(", ")})`
    );
    assert(
      !a11ySeo.proofRow2.includes("76 + 154 backend tests") &&
        a11ySeo.proofRow2.includes("SAF replay") &&
        a11ySeo.proofRow2.includes("multi-subsidiary RBAC"),
      `Proof row #2 updated without raw test counts: "${a11ySeo.proofRow2}"`
    );
    for (const [k, v] of Object.entries(a11ySeo.contrast)) {
      assert(v >= 4.5, `WCAG AA contrast ${k}: ${v}:1 >= 4.5:1`);
    }

    // Multi-viewport zero horizontal overflow check
    const viewports = [
      [1560, 950],
      [1440, 900],
      [768, 1024],
      [375, 812],
      [320, 700]
    ];
    for (const [w, h] of viewports) {
      await cdp.send(
        "Emulation.setDeviceMetricsOverride",
        { width: w, height: h, deviceScaleFactor: 1, mobile: w <= 768 },
        sessionId
      );
      await new Promise((r) => setTimeout(r, 150));
      const overflow = await evalJs(
        cdp,
        sessionId,
        `({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`
      );
      assert(overflow.sw <= overflow.iw, `Viewport ${w}x${h}: scrollWidth ${overflow.sw} <= innerWidth ${overflow.iw}`);
      if (KEEP_SCREENSHOTS && w === 375) {
        await saveShot(cdp, sessionId, "mobile-375.png", false);
      }
    }

    // Verify /writing/ static pages (SEO, contrast, diagram/notice presence, and 1440/390/320 zero overflow)
    const writingPages = [
      {
        path: "/writing/",
        shotPrefix: "writing-index",
        expectedSchema: "CollectionPage",
        requiresSvg: false,
        requiresNotice: false
      },
      {
        path: "/writing/payment-switch-timeouts/",
        shotPrefix: "writing-payment",
        expectedSchema: "TechArticle",
        requiresSvg: true,
        requiresNotice: false
      },
      {
        path: "/writing/testing-llm-pipelines/",
        shotPrefix: "writing-llm",
        expectedSchema: "TechArticle",
        requiresSvg: false,
        requiresNotice: true
      }
    ];

    for (const page of writingPages) {
      await cdp.send(
        "Emulation.setDeviceMetricsOverride",
        { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
        sessionId
      );
      const navDone = new Promise((resolve) => {
        cdp.on("Page.loadEventFired", () => resolve());
      });
      await cdp.send("Page.navigate", { url: `${serverObj.baseUrl}${page.path}` }, sessionId);
      await Promise.race([navDone, new Promise((r) => setTimeout(r, 6000))]);
      await new Promise((r) => setTimeout(r, 350));

      const pageAudit = await evalJs(
        cdp,
        sessionId,
        `(() => {
          const parseRgb = (s) => (s.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
          const lum = ([r, g, b]) => {
            const ch = [r, g, b].map((v) => {
              const n = v / 255;
              return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
          };
          const ratio = (sel, bgSel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const fg = parseRgb(getComputedStyle(el).color);
            const bgEl = bgSel ? document.querySelector(bgSel) : el;
            const bg = parseRgb(getComputedStyle(bgEl).backgroundColor);
            const l1 = lum(fg), l2 = lum(bg);
            return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
          };
          const jsonLdRaw = document.querySelector("script[type='application/ld+json']")?.textContent || "";
          const svgRect = document.querySelector(".diagram-svg")?.getBoundingClientRect();
          const noticeEl = document.querySelector(".callout-notice");
          return {
            h1Text: document.querySelector("h1")?.textContent?.replace(/\\s+/g, " ").trim() || "",
            canonical: document.querySelector("link[rel='canonical']")?.getAttribute("href") || "",
            ogImage: document.querySelector("meta[property='og:image']")?.getAttribute("content") || "",
            twitterCard: document.querySelector("meta[name='twitter:card']")?.getAttribute("content") || "",
            jsonLdRaw,
            hasSvg: Boolean(svgRect && svgRect.width > 300 && svgRect.height > 150),
            hasNotice: Boolean(noticeEl && noticeEl.getBoundingClientRect().height > 40),
            contrast: {
              body: ratio("body", "body"),
              navLink: ratio(".writing-nav-link", "body"),
              primaryBtn: ratio(".action-btn--primary", ".action-btn--primary"),
              secondaryBtn: ratio(".action-btn--secondary", "body"),
              calloutHead: ratio(".callout-notice-head", ".callout-notice")
            }
          };
        })()`
      );

      assert(pageAudit.h1Text.length > 0, `${page.path}: non-empty h1 ("${pageAudit.h1Text}")`);
      assert(
        pageAudit.canonical === `https://amerucandior.github.io${page.path}`,
        `${page.path}: canonical matches ${pageAudit.canonical}`
      );
      assert(Boolean(pageAudit.ogImage && pageAudit.twitterCard), `${page.path}: OG image and Twitter card present`);
      assert(pageAudit.jsonLdRaw.includes(`"${page.expectedSchema}"`), `${page.path}: JSON-LD includes ${page.expectedSchema}`);
      if (page.requiresSvg) {
        assert(pageAudit.hasSvg, `${page.path}: inline architecture SVG renders with non-zero dimensions`);
      }
      if (page.requiresNotice) {
        assert(pageAudit.hasNotice, `${page.path}: replay-vs-live honesty notice renders visibly`);
      }
      for (const [k, v] of Object.entries(pageAudit.contrast)) {
        if (v !== null) {
          assert(v >= 4.5, `${page.path}: WCAG AA contrast ${k}: ${v}:1 >= 4.5:1`);
        }
      }

      if (KEEP_SCREENSHOTS) {
        await saveShot(cdp, sessionId, `${page.shotPrefix}-1440.png`, false);
        await saveShot(cdp, sessionId, `${page.shotPrefix}-full-1440.png`, true);
      }

      for (const [w, h] of [
        [1440, 900],
        [390, 844],
        [320, 700]
      ]) {
        await cdp.send(
          "Emulation.setDeviceMetricsOverride",
          { width: w, height: h, deviceScaleFactor: 1, mobile: w <= 768 },
          sessionId
        );
        await new Promise((r) => setTimeout(r, 150));
        const overflow = await evalJs(
          cdp,
          sessionId,
          `({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })`
        );
        assert(overflow.sw <= overflow.iw, `${page.path} ${w}x${h}: scrollWidth ${overflow.sw} <= innerWidth ${overflow.iw}`);
        if (KEEP_SCREENSHOTS && w === 390) {
          await saveShot(cdp, sessionId, `${page.shotPrefix}-390.png`, false);
        }
      }
    }

    assert(pageErrors.length === 0, `Zero uncaught page exceptions (got ${pageErrors.length}: ${pageErrors.join("; ")})`);
    assert(consoleErrors.length === 0, `Zero console errors (got ${consoleErrors.length}: ${consoleErrors.join("; ")})`);
    console.log("LIVE QA SUITE PASSED");
  } finally {
    if (cdp) cdp.close();
    if (chromeObj && chromeObj.proc && !chromeObj.proc.killed) {
      chromeObj.proc.kill("SIGTERM");
      await new Promise((r) => setTimeout(r, 300));
      if (!chromeObj.proc.killed) chromeObj.proc.kill("SIGKILL");
    }
    if (serverObj && serverObj.server) {
      serverObj.server.close();
    }
    if (fs.existsSync(PROFILE_DIR)) {
      fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
    }
    // Remove base dir if empty and screenshots were not kept
    if (!KEEP_SCREENSHOTS && fs.existsSync(QA_BASE_DIR)) {
      const rest = fs.readdirSync(QA_BASE_DIR);
      if (rest.length === 0) fs.rmSync(QA_BASE_DIR, { recursive: true, force: true });
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
