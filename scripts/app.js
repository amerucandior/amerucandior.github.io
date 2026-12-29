const SYSTEMS = [
  {
    id: "gimac-api",
    name: "GIMAC Regional Payment Switch Adapter",
    shortLabel: "GIMAC Payment Switch (Java)",
    org: "Eclectics International (Apr 2026 - Present)",
    domain: "fintech",
    domainColor: "#ff5b51",
    isPublic: false,
    badge: "Enterprise repo · Private",
    summary:
      "CEMAC/GIMAC payment flows built in Java 17 and Spring Boot 3 (WebFlux/Netty) with mutual TLS handshakes, Store-and-Forward retries, direction-aware ESB callback routing, and SFTP end-of-day clearing reconciliation.",
    proof: "76/76 passing Maven tests (mTLS, SAF retry, callback routing)",
    stack: ["Java 17", "Spring Boot 3", "WebFlux / Netty", "mTLS", "SFTP EOD", "PostgreSQL"],
    flow: [
      { title: "ESB Request", sub: "Validated intent payload", accent: "#ff5b51" },
      { title: "mTLS Netty Client", sub: "SAF queue & backoff", accent: "#2172ff" },
      { title: "CEMAC Switch & EOD", sub: "Callback + SFTP clear", accent: "#19a97b" }
    ],
    links: []
  },
  {
    id: "payment-switch-sandbox",
    name: "Payment Switch Sandbox (Synthetic Regulated Rails)",
    shortLabel: "Payment Switch Sandbox (Java 25 + k6)",
    org: "Personal Open Source · 100% Synthetic Data",
    domain: "fintech",
    domainColor: "#ff5b51",
    isPublic: true,
    badge: "Public GitHub repo · MIT",
    summary:
      "Public greenfield payment switch in Java 25, Spring Boot 4, Spring Modulith, PostgreSQL 17, and Flyway proving append-only integer-cent double-entry accounting, payload-bound idempotency, SKIP LOCKED Store-and-Forward retries with DLQ suspense hold, dual-mode synthetic mTLS + HMAC-SHA256 replay defense, EOD CSV reconciliation, OpenTelemetry, and security hardening (SECURITY.md, STRIDE threat model, Kenya DPA/PCI/ISO 20022 control mapping, CycloneDX SBOM, Trivy CI, digest-pinned containers).",
    proof: "75 JUnit/Testcontainers tests, 3 ADRs, STRIDE + SBOM + Trivy CI, live mTLS probe, k6: 99.98 RPS / p95 23.05ms / p99 34.07ms / 0% errors",
    stack: ["Java 25", "Spring Boot 4", "Spring Modulith", "PostgreSQL 17", "Flyway", "mTLS / HMAC", "OpenTelemetry", "k6", "Testcontainers"],
    flow: [
      { title: "Idempotent Intake", sub: "FOR UPDATE ledger + SAF", accent: "#ff5b51" },
      { title: "SAF & Signed Hook", sub: "SKIP LOCKED + mTLS/HMAC", accent: "#2172ff" },
      { title: "EOD Recon & OTel", sub: "5-class CSV + k6 proof", accent: "#19a97b" }
    ],
    links: [
      { label: "View GitHub repo", url: "https://github.com/amerucandior/payment-switch-sandbox", primary: true },
      { label: "Read write-up", url: "./writing/payment-switch-timeouts/", primary: false }
    ]
  },
  {
    id: "portals",
    name: "ESB Mesh & Full-Stack Operations Portal",
    shortLabel: "ESB Mesh & Portal (Spring + Angular)",
    org: "Eclectics International (Apr 2026 - Present)",
    domain: "saas",
    domainColor: "#2172ff",
    isPublic: false,
    badge: "Enterprise repo · Private",
    summary:
      "API gateway routing, service discovery, quota CRUD APIs, CSV/Excel reconciliation hardening, and multi-subsidiary access checks linking Spring Cloud microservices to an Angular 18 operations portal.",
    proof: "154/154 passing backend tests across gateway, auth, app & audit services",
    stack: ["Spring Cloud Gateway", "Eureka", "Kafka", "Angular 18", "PostgreSQL", "Oracle DB", "Redis"],
    flow: [
      { title: "Angular 18 Shell", sub: "RBAC views & guards", accent: "#2172ff" },
      { title: "Gateway & Auth", sub: "JWT, SSO, quotas", accent: "#bea9f8" },
      { title: "Audit & Fraud Mesh", sub: "Kafka stream + Redis", accent: "#19a97b" }
    ],
    links: []
  },
  {
    id: "job-tracker-agent",
    name: "Job Tracker Agent: Autonomous LLM Pipeline",
    shortLabel: "Job Tracker Agent (Python + LLM)",
    org: "Personal Open Source · 4 GitHub stars",
    domain: "saas",
    domainColor: "#2172ff",
    isPublic: true,
    badge: "Public GitHub repo · MIT",
    summary:
      "Autonomous Linux agent on systemd --user timers (0 MB idle RAM) monitoring Gmail (OAuth2) and Outlook (MSAL PKCE). Combines heuristic ATS pre-filtering (25% replay LLM-call reduction), <untrusted_email> prompt-injection guardrails, Gemini or local Ollama Pydantic extraction, deterministic 0.80 review gating, per-call token/cost telemetry, SQLite idempotent checkpointing, and Notion board sync.",
    proof: "6 ADRs (0001..0006), 49 pytest tests (6 modules), 40-email $0 replay eval: 8/8 gates, 100% injection containment (9 cases), 96.3% stage accuracy, $0.2354/1k projected Gemini cost",
    stack: ["Python 3.13", "uv", "Gemini / Ollama", "Pydantic", "OAuth2 / MSAL PKCE", "SQLite", "systemd", "Notion API", "pytest"],
    flow: [
      { title: "Gmail & Outlook", sub: "OAuth2 + MSAL PKCE", accent: "#bea9f8" },
      { title: "Guardrails & LLM", sub: "Pydantic + 0.80 gate", accent: "#2172ff" },
      { title: "SQLite & Notion", sub: "Idempotent timeline", accent: "#19a97b" }
    ],
    links: [
      { label: "View GitHub repo", url: "https://github.com/amerucandior/job-tracker-agent", primary: true },
      { label: "Read write-up", url: "./writing/testing-llm-pipelines/", primary: false }
    ]
  },
  {
    id: "oxalis",
    name: "Oxalis: Multi-Tenant POS & eTIMS SaaS",
    shortLabel: "Oxalis eTIMS SaaS (Rust + Next.js)",
    org: "Personal SaaS",
    domain: "fintech",
    domainColor: "#ff5b51",
    isPublic: false,
    badge: "Personal SaaS · Private repo",
    summary:
      "Async Rust (Axum, SQLx) REST API paired with PostgreSQL migrations and a Next.js 16 TypeScript frontend automating reverse invoicing, eTIMS compliance validation, multi-tenant discovery, and transactional SMTP mail.",
    proof: "Verified via cargo test and Next.js 16 production build",
    stack: ["Rust", "Axum", "SQLx", "PostgreSQL", "Next.js 16", "TypeScript", "Docker"],
    flow: [
      { title: "Next.js 16 POS", sub: "Tenant login & drafts", accent: "#ff5b51" },
      { title: "Axum Service Layer", sub: "Auth + compliance rules", accent: "#2172ff" },
      { title: "SQLx & eTIMS Gate", sub: "Reverse invoice ledger", accent: "#ffd951" }
    ],
    links: []
  },
  {
    id: "credit-passport",
    name: "Credit Passport & FastAPI Scoring Engine",
    shortLabel: "Credit Passport (Java + FastAPI)",
    org: "Intern-led at Eclectics (non-production AWS)",
    domain: "fintech",
    domainColor: "#ff5b51",
    isPublic: true,
    badge: "Public GitHub repo",
    summary:
      "Consent-gated lender API built in Java 25 and Spring Boot 4 (Spring Modulith) paired with a Python 3.13 FastAPI engine that parses M-Pesa, bank, and SACCO statements into rule-based scores and risk bands.",
    proof: "9 JUnit test files on API, OpenAPI contract, Docker Compose & non-prod AWS",
    stack: ["Java 25", "Spring Boot 4", "Spring Modulith", "PostgreSQL", "FastAPI", "Python 3.13", "Docker", "AWS"],
    flow: [
      { title: "Statement Upload", sub: "M-Pesa, bank, SACCO", accent: "#ffd951" },
      { title: "FastAPI Scorer", sub: "Rule-based risk band", accent: "#ff5b51" },
      { title: "Spring Lender API", sub: "JWT consent gateway", accent: "#2172ff" }
    ],
    links: [
      { label: "View API repo", url: "https://github.com/amerucandior/credit-passport", primary: true },
      { label: "View scoring repo", url: "https://github.com/amerucandior/credit-passport-scoring", primary: false }
    ]
  },
  {
    id: "yams",
    name: "$yams: Local-First Cash-Flow & Wealth PWA",
    shortLabel: "$yams Cash-Flow PWA (Next.js + Dexie)",
    org: "Personal Product",
    domain: "product",
    domainColor: "#19a97b",
    isPublic: false,
    badge: "Personal PWA · Private repo",
    summary:
      "Offline-first personal budgeting PWA using an integer-cent KES engine, Dexie IndexedDB storage, PostgreSQL Drizzle sync, and local parsing for M-Pesa, bank, Fuliza, MMF, and SACCO messages.",
    proof: "90-day forward minimum Safe-to-Spend engine with offline sync",
    stack: ["Next.js 16", "React 19", "Dexie IndexedDB", "PostgreSQL", "Drizzle ORM", "Docker"],
    flow: [
      { title: "SMS / CSV Intake", sub: "M-Pesa & bank parsers", accent: "#19a97b" },
      { title: "Dexie Local Ledger", sub: "Integer-cent KES math", accent: "#bea9f8" },
      { title: "Safe-to-Spend Sync", sub: "90d floor + PostgreSQL", accent: "#2172ff" }
    ],
    links: []
  },
  {
    id: "nouri",
    name: "Nouri: Next.js 16 Storefront + M-Pesa Daraja",
    shortLabel: "Nouri Storefront (Next.js + M-Pesa)",
    org: "Personal Full-Stack",
    domain: "product",
    domainColor: "#19a97b",
    isPublic: true,
    badge: "Public GitHub repo",
    summary:
      "App Router storefront featuring product catalog, Zustand cart, cookie-gated admin CRUD, Daraja OAuth STK Push route handlers, callback status polling, and Supabase persistence.",
    proof: "Vitest suite covering phone normalization and M-Pesa callback helpers",
    stack: ["Next.js 16", "React 19", "TypeScript", "Zustand", "Supabase", "M-Pesa Daraja", "Vitest"],
    flow: [
      { title: "Zustand Checkout", sub: "Cart & admin CRUD", accent: "#19a97b" },
      { title: "Daraja STK Push", sub: "OAuth route handler", accent: "#ffd951" },
      { title: "Callback Truth", sub: "Supabase order status", accent: "#2172ff" }
    ],
    links: [
      { label: "View GitHub repo", url: "https://github.com/amerucandior/naomi-foods", primary: true }
    ]
  },
  {
    id: "farm-system",
    name: "Farm Management System (Modular Monolith)",
    shortLabel: "Farm Management (Spring Modulith)",
    org: "Team / Personal",
    domain: "saas",
    domainColor: "#2172ff",
    isPublic: false,
    badge: "Team / Personal · Private repo",
    summary:
      "Multi-tenant agricultural operations platform combining Spring Modulith, PostGIS, TimescaleDB, and Kafka with a Next.js 16 Leaflet geospatial UI for crop cycles, livestock withdrawals, and dairy ledgers.",
    proof: "Gradle module boundary suites + HTTP-only cookie / OIDC auth checks",
    stack: ["Java", "Spring Modulith", "Gradle", "PostGIS", "TimescaleDB", "Kafka", "Next.js 16", "Leaflet"],
    flow: [
      { title: "Leaflet Map UI", sub: "Plots & field events", accent: "#19a97b" },
      { title: "Modulith Dispatch", sub: "Tenant context & CQRS", accent: "#2172ff" },
      { title: "PostGIS & Kafka", sub: "Partitioned dairy rows", accent: "#ff5b51" }
    ],
    links: []
  },
  {
    id: "ranchr",
    name: "Ranchr: Livestock Marketplace (Spring + Angular)",
    shortLabel: "Ranchr Full-Stack (Spring + Angular)",
    org: "Personal Full-Stack",
    domain: "saas",
    domainColor: "#2172ff",
    isPublic: true,
    badge: "Public GitHub repo",
    summary:
      "Full-stack marketplace pairing a Java 25 Spring Modulith backend with an Angular 22.2.0 web client (STOMP/SockJS WebSockets). Ships JWT access/refresh rotation (15m / 7d), KYC with OTP, KVB vet license uploads via Cloudinary, Africa's Talking SMS alerts, and Docker config.",
    proof: "Full-stack: 10 JUnit + 8 Angular specs, Docker & Qodana config",
    stack: ["Java 25", "Spring Modulith", "Angular 22.2.0", "STOMP / SockJS", "Spring Security", "Cloudinary", "Africa's Talking", "Docker"],
    flow: [
      { title: "Angular 22 UI", sub: "STOMP + SockJS client", accent: "#2172ff" },
      { title: "KYC & KVB Auth", sub: "15m / 7d JWT rotation", accent: "#bea9f8" },
      { title: "Presence & SMS", sub: "WebSocket + AT alerts", accent: "#ff5b51" }
    ],
    links: [
      { label: "View GitHub repo", url: "https://github.com/amerucandior/ranchr", primary: true }
    ]
  },
  {
    id: "hotspot-billing",
    name: "Hotspot Billing Server (Go + Mikrotik)",
    shortLabel: "Hotspot Billing (Go + M-Pesa)",
    org: "Personal Utility",
    domain: "product",
    domainColor: "#19a97b",
    isPublic: false,
    badge: "Personal utility · Private repo",
    summary:
      "Compact Go net/http captive portal billing server wiring M-Pesa STK Push checkout to Safaricom callback truth and RouterOS API MAC-locked session provisioning with enforced uptime limits.",
    proof: "Callback-driven session provisioning with zero heavy framework deps",
    stack: ["Go net/http", "Mikrotik RouterOS", "M-Pesa Daraja", "REST Callbacks"],
    flow: [
      { title: "Captive Portal", sub: "STK Push request", accent: "#ffd951" },
      { title: "Callback Truth", sub: "Safaricom verify hook", accent: "#19a97b" },
      { title: "RouterOS Session", sub: "MAC-locked uptime", accent: "#2172ff" }
    ],
    links: []
  }
];

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function initWorkbench() {
  const field = document.getElementById("lavender-field");
  const statusEl = document.getElementById("workbench-status");
  const resetBtn = document.getElementById("reset-workbench");
  if (!field || !statusEl || !resetBtn) return;

  const pieces = Array.from(field.querySelectorAll("[data-draggable='true']"));
  const switches = Array.from(field.querySelectorAll("button[role='switch']"));

  function updateStatus(message) {
    const activeCount = switches.filter((sw) => sw.getAttribute("aria-checked") === "true").length;
    statusEl.textContent = message
      ? `${message} | ${activeCount} of ${switches.length} runtime guards active`
      : `${activeCount} of ${switches.length} runtime guards active`;
  }

  for (const sw of switches) {
    sw.addEventListener("click", (event) => {
      if (sw.dataset.moved === "true") {
        sw.dataset.moved = "false";
        event.preventDefault();
        return;
      }
      const next = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(next));
      updateStatus(`${sw.dataset.guard}: ${next ? "ON" : "OFF"}`);
    });
  }

  for (const piece of pieces) {
    piece.dataset.dx = "0";
    piece.dataset.dy = "0";

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originDx = 0;
    let originDy = 0;
    let totalMove = 0;

    piece.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      dragging = true;
      totalMove = 0;
      startX = event.clientX;
      startY = event.clientY;
      originDx = Number(piece.dataset.dx || 0);
      originDy = Number(piece.dataset.dy || 0);
      piece.classList.add("is-dragging");
      if (typeof piece.setPointerCapture === "function") {
        try {
          piece.setPointerCapture(event.pointerId);
        } catch {
          // Synthetic events without an active pointer ID proceed without capture.
        }
      }
    });

    piece.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      totalMove = Math.hypot(deltaX, deltaY);

      const fieldRect = field.getBoundingClientRect();
      const pieceRect = piece.getBoundingClientRect();
      const maxX = Math.max(120, fieldRect.width - pieceRect.width);
      const maxY = Math.max(120, fieldRect.height - pieceRect.height);

      const nextDx = Math.max(-maxX, Math.min(maxX, originDx + deltaX));
      const nextDy = Math.max(-maxY, Math.min(maxY, originDy + deltaY));

      piece.dataset.dx = String(Math.round(nextDx));
      piece.dataset.dy = String(Math.round(nextDy));
      piece.style.setProperty("--dx", `${Math.round(nextDx)}px`);
      piece.style.setProperty("--dy", `${Math.round(nextDy)}px`);
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      piece.classList.remove("is-dragging");
      if (totalMove > 6) {
        piece.dataset.moved = "true";
        const label = piece.dataset.label || piece.dataset.guard || "chip";
        updateStatus(`Moved ${label}`);
      } else {
        piece.dataset.moved = "false";
      }
    }

    piece.addEventListener("pointerup", endDrag);
    piece.addEventListener("pointercancel", endDrag);
  }

  resetBtn.addEventListener("click", () => {
    for (const piece of pieces) {
      piece.dataset.dx = "0";
      piece.dataset.dy = "0";
      piece.dataset.moved = "false";
      piece.style.setProperty("--dx", "0px");
      piece.style.setProperty("--dy", "0px");
    }
    for (const sw of switches) {
      const def = sw.dataset.defaultChecked === "true" ? "true" : "false";
      sw.setAttribute("aria-checked", def);
    }
    updateStatus("Table reset");
  });

  updateStatus("");
}

function initInspector() {
  const publicToggle = document.getElementById("filter-public-only");
  const domainBtns = Array.from(document.querySelectorAll(".palette-btn[data-domain]"));
  const select = document.getElementById("system-select");
  const lensBtns = Array.from(document.querySelectorAll(".lens-btn[data-lens]"));

  const badgeEl = document.getElementById("preview-badge");
  const orgEl = document.getElementById("preview-org");
  const counterEl = document.getElementById("preview-counter");
  const titleEl = document.getElementById("preview-title");
  const summaryEl = document.getElementById("preview-summary");
  const flowPanel = document.getElementById("preview-flow-panel");
  const flowSvg = document.getElementById("preview-flow-svg");
  const proofPanel = document.getElementById("preview-proof-panel");
  const proofHighlight = document.getElementById("preview-proof-highlight");
  const stackList = document.getElementById("preview-stack-list");
  const proofLine = document.getElementById("preview-proof-line");
  const linksEl = document.getElementById("preview-links");

  if (!publicToggle || !select || !badgeEl || !flowSvg || !linksEl) return;

  const state = {
    publicOnly: false,
    domain: "all",
    lens: "flow",
    selectedId: SYSTEMS[0].id
  };

  function filteredSystems() {
    return SYSTEMS.filter((item) => {
      if (state.publicOnly && !item.isPublic) return false;
      if (state.domain !== "all" && item.domain !== state.domain) return false;
      return true;
    });
  }

  function renderFlowDiagram(item) {
    while (flowSvg.firstChild) flowSvg.removeChild(flowSvg.firstChild);

    const defs = svgEl("defs");
    const marker = svgEl("marker", {
      id: "flow-arrow",
      markerWidth: 8,
      markerHeight: 8,
      refX: 6,
      refY: 4,
      orient: "auto"
    });
    marker.appendChild(svgEl("path", { d: "M0 0 L8 4 L0 8 Z", fill: "#7b8499" }));
    defs.appendChild(marker);
    flowSvg.appendChild(defs);

    const boxPositions = [18, 274, 530];
    item.flow.forEach((step, index) => {
      const x = boxPositions[index];
      flowSvg.appendChild(
        svgEl("rect", {
          x,
          y: 26,
          width: 212,
          height: 124,
          rx: 20,
          fill: "#1e2028",
          stroke: step.accent,
          "stroke-width": 2.5
        })
      );
      flowSvg.appendChild(
        svgEl("circle", {
          cx: x + 28,
          cy: 56,
          r: 8,
          fill: step.accent
        })
      );

      const stepNum = svgEl("text", {
        x: x + 46,
        y: 60,
        fill: "#a6aec0",
        "font-family": "Inter, sans-serif",
        "font-size": 12,
        "font-weight": 600
      });
      stepNum.textContent = `STEP 0${index + 1}`;
      flowSvg.appendChild(stepNum);

      const title = svgEl("text", {
        x: x + 20,
        y: 96,
        fill: "#ffffff",
        "font-family": "Inter, sans-serif",
        "font-size": 17,
        "font-weight": 600
      });
      title.textContent = step.title;
      flowSvg.appendChild(title);

      const sub = svgEl("text", {
        x: x + 20,
        y: 124,
        fill: "#c5ccd9",
        "font-family": "Inter, sans-serif",
        "font-size": 13.5,
        "font-weight": 500
      });
      sub.textContent = step.sub;
      flowSvg.appendChild(sub);

      if (index < item.flow.length - 1) {
        flowSvg.appendChild(
          svgEl("line", {
            x1: x + 216,
            y1: 88,
            x2: boxPositions[index + 1] - 8,
            y2: 88,
            stroke: "#7b8499",
            "stroke-width": 2.5,
            "marker-end": "url(#flow-arrow)"
          })
        );
      }
    });
  }

  function render() {
    const list = filteredSystems();
    if (list.length === 0) {
      select.replaceChildren();
      return;
    }

    if (!list.some((item) => item.id === state.selectedId)) {
      state.selectedId = list[0].id;
    }

    select.replaceChildren();
    for (const item of list) {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.shortLabel;
      if (item.id === state.selectedId) option.selected = true;
      select.appendChild(option);
    }

    const activeIndex = list.findIndex((item) => item.id === state.selectedId);
    const active = list[activeIndex];

    badgeEl.textContent = active.badge;
    badgeEl.classList.toggle("preview-badge--public", active.isPublic);
    orgEl.textContent = active.org;
    counterEl.textContent = `Showing ${activeIndex + 1} of ${list.length}`;
    titleEl.textContent = active.name;
    summaryEl.textContent = active.summary;
    proofLine.textContent = active.proof;
    proofHighlight.textContent = active.proof;

    stackList.replaceChildren();
    for (const tech of active.stack) {
      const li = document.createElement("li");
      li.className = "stack-chip";
      li.textContent = tech;
      stackList.appendChild(li);
    }

    renderFlowDiagram(active);

    const showFlow = state.lens === "flow";
    flowPanel.hidden = !showFlow;
    proofPanel.hidden = showFlow;

    linksEl.replaceChildren();
    if (active.isPublic && active.links.length > 0) {
      for (const link of active.links) {
        const a = document.createElement("a");
        a.href = link.url;
        if (link.url.startsWith("http://") || link.url.startsWith("https://")) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        a.className = link.primary ? "preview-cta" : "preview-cta preview-cta--secondary";
        a.textContent = link.label;
        linksEl.appendChild(a);
      }
    } else {
      const span = document.createElement("span");
      span.className = "preview-badge";
      span.textContent = "Source withheld (private / enterprise)";
      linksEl.appendChild(span);
    }
  }

  publicToggle.addEventListener("click", () => {
    state.publicOnly = !state.publicOnly;
    publicToggle.setAttribute("aria-checked", String(state.publicOnly));
    render();
  });

  for (const btn of domainBtns) {
    btn.addEventListener("click", () => {
      state.domain = btn.dataset.domain || "all";
      for (const peer of domainBtns) {
        peer.setAttribute("aria-checked", String(peer === btn));
      }
      render();
    });
  }

  select.addEventListener("change", () => {
    state.selectedId = select.value;
    render();
  });

  for (const btn of lensBtns) {
    btn.addEventListener("click", () => {
      state.lens = btn.dataset.lens || "flow";
      for (const peer of lensBtns) {
        peer.setAttribute("aria-pressed", String(peer === btn));
      }
      render();
    });
  }

  render();
}

initWorkbench();
initInspector();
