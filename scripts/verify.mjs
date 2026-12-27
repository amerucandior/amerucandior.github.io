import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const DOCK_ROOT = process.env.PORTFOLIO_DOCK_ROOT || "";

const SKIP_DIRS = new Set([".git", "node_modules", ".qa-artifacts", "_site"]);
const TEXT_EXTS = new Set([".html", ".css", ".js", ".mjs", ".md", ".yml", ".yaml", ".svg", ".txt", ".json"]);

const errors = [];
const checks = [];

function pass(label) {
  checks.push(`PASS: ${label}`);
}

function fail(label) {
  errors.push(`FAIL: ${label}`);
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function scanTextPolicies(rootDir, label) {
  const files = walkFiles(rootDir);
  let emDashHits = 0;
  let phoneHits = 0;
  let scanned = 0;

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!TEXT_EXTS.has(ext) && path.basename(file) !== ".nojekyll") continue;
    const text = fs.readFileSync(file, "utf8");
    scanned += 1;

    if (text.includes("\u2014")) {
      emDashHits += 1;
      fail(`Em dash (U+2014) found in ${file}`);
    }
    if (/714[\s-]?225[\s-]?936/.test(text)) {
      phoneHits += 1;
      fail(`Personal phone number digits found in ${file}`);
    }
  }

  if (emDashHits === 0) pass(`${label}: zero em dashes across ${scanned} files`);
  if (phoneHits === 0) pass(`${label}: zero personal phone numbers across ${scanned} files`);
}

function checkAtomusTokens() {
  const tokensCss = fs.readFileSync(path.join(REPO_ROOT, "styles/tokens.css"), "utf8");
  const atomusCss = fs.readFileSync(path.join(REPO_ROOT, "styles/atomus.css"), "utf8");

  const requiredTokens = [
    ["--color-electric", "#2172ff"],
    ["--color-coral", "#ff5b51"],
    ["--color-lavender", "#bea9f8"],
    ["--color-navy", "#01023d"],
    ["--color-ice", "#dbe8ff"],
    ["--color-yellow", "#ffd951"],
    ["--color-green", "#19a97b"],
    ["--color-footer-link", "#7b8499"],
    ["--color-canvas", "#121212"],
    ["--color-footer-note", "#4d5360"],
    ["--color-white", "#ffffff"],
    ["--color-stage-navy", "#010361"],
    ["--color-toggle-gray", "#d2d4d6"],
    ["--color-ink", "#000000"],
    ["--color-select-ink", "#222222"],
    ["--color-paper", "#fbfbfb"],
    ["--color-artboard", "#e6e8ee"],
    ["--radius-sticker", "90px"],
    ["--radius-field", "77px"],
    ["--radius-slab", "50.4px"],
    ["--radius-artboard", "48px"],
    ["--radius-toy", "22px"],
    ["--radius-editor", "21.6px"]
  ];

  let missing = 0;
  for (const [token, value] of requiredTokens) {
    const rx = new RegExp(`${token}\\s*:\\s*${value.replace(".", "\\.")}`, "i");
    if (!rx.test(tokensCss)) {
      missing += 1;
      fail(`Missing or mismatched token ${token}: ${value} in styles/tokens.css`);
    }
  }
  if (missing === 0) pass(`All ${requiredTokens.length} Atomus color and radius tokens match spec`);

  const requiredSizes = [
    "501.1px",
    "250.6px",
    "125.3px",
    "82.1px",
    "69.1px",
    "59px",
    "50.4px",
    "36px",
    "23px",
    "19px",
    "18px",
    "15.1px",
    "14.4px",
    "12px",
    "72px"
  ];
  let missingSizes = 0;
  for (const size of requiredSizes) {
    if (!atomusCss.includes(size)) {
      missingSizes += 1;
      fail(`Missing Atomus typography size ${size} in styles/atomus.css`);
    }
  }
  if (missingSizes === 0) pass(`All ${requiredSizes.length} Atomus typography sizes present in styles/atomus.css`);
}

function checkHtmlLinksAndEmoji() {
  const html = fs.readFileSync(path.join(REPO_ROOT, "index.html"), "utf8");
  const appJs = fs.readFileSync(path.join(REPO_ROOT, "scripts/app.js"), "utf8");

  const ids = new Set();
  for (const m of html.matchAll(/\bid="([^"]+)"/g)) {
    ids.add(m[1]);
  }

  let brokenRefs = 0;
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const raw = m[1];
    if (
      raw.startsWith("http://") ||
      raw.startsWith("https://") ||
      raw.startsWith("mailto:") ||
      raw.startsWith("tel:")
    ) {
      continue;
    }
    if (raw.startsWith("#")) {
      const target = raw.slice(1);
      if (!ids.has(target)) {
        brokenRefs += 1;
        fail(`Broken internal anchor #${target} in index.html`);
      }
      continue;
    }
    const clean = raw.split("#")[0].split("?")[0];
    const resolved = path.resolve(REPO_ROOT, clean);
    if (!fs.existsSync(resolved)) {
      brokenRefs += 1;
      fail(`Missing local asset/link ${raw} in index.html`);
    }
  }
  if (brokenRefs === 0) pass("All local href/src references and #id anchors resolve in index.html");

  const emojiRx = /\p{Extended_Pictographic}/gu;
  const htmlEmoji = html.match(emojiRx) || [];
  const jsEmoji = appJs.match(emojiRx) || [];
  if (htmlEmoji.length === 0 && jsEmoji.length === 0) {
    pass("Zero non-SVG emoji characters in index.html and scripts/app.js");
  } else {
    fail(`Found emoji characters: html=[${htmlEmoji.join(",")}] js=[${jsEmoji.join(",")}]`);
  }

  if (html.includes("tel:")) {
    fail("Found tel: link in index.html");
  } else {
    pass("Zero tel: links in index.html");
  }
}

function checkPagesConfig() {
  const nojekyll = path.join(REPO_ROOT, ".nojekyll");
  const workflow = path.join(REPO_ROOT, ".github/workflows/pages.yml");

  if (!fs.existsSync(nojekyll)) {
    fail("Missing .nojekyll at repository root");
  } else {
    pass(".nojekyll present at repository root");
  }

  const requiredFiles = ["robots.txt", "sitemap.xml", "llms.txt", "assets/og-image.png", "assets/Ian_Mwirigi_CV.pdf"];
  for (const rel of requiredFiles) {
    if (!fs.existsSync(path.join(REPO_ROOT, rel))) {
      fail(`Missing SEO/discovery asset: ${rel}`);
    } else {
      pass(`Found ${rel}`);
    }
  }

  if (!fs.existsSync(workflow)) {
    fail("Missing .github/workflows/pages.yml");
    return;
  }
  const yaml = fs.readFileSync(workflow, "utf8");
  const requiredSnippets = [
    "node scripts/verify.mjs",
    "actions/configure-pages@v5",
    "actions/upload-pages-artifact@v3",
    "actions/deploy-pages@v4",
    "cp scripts/app.js _site/scripts/app.js",
    "robots.txt",
    "sitemap.xml",
    "llms.txt"
  ];
  let bad = 0;
  for (const snippet of requiredSnippets) {
    if (!yaml.includes(snippet)) {
      bad += 1;
      fail(`pages.yml missing required snippet: ${snippet}`);
    }
  }
  if (bad === 0) pass("GitHub Pages workflow contains verification gate and clean artifact packaging");
}

scanTextPolicies(REPO_ROOT, "portfolio-repo");
if (DOCK_ROOT && fs.existsSync(DOCK_ROOT)) {
  scanTextPolicies(DOCK_ROOT, "nexus-portfolio-dock");
} else {
  checks.push("SKIP: nexus-portfolio-dock not configured in this environment");
}
checkAtomusTokens();
checkHtmlLinksAndEmoji();
checkPagesConfig();

for (const line of checks) console.log(line);
if (errors.length > 0) {
  for (const line of errors) console.error(line);
  process.exit(1);
}
console.log(`ALL CHECKS PASSED (${checks.length} assertions)`);
