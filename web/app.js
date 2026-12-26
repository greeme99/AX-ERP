(() => {
  const $ = (id) => document.getElementById(id);

  const apiBaseInput = $("apiBase");
  const jwtInput = $("jwtToken");
  const statusDot = $("statusDot");
  const errorBanner = $("errorBanner");

  const KC_ISSUER = "http://127.0.0.1:8081/realms/ax-enterprise";
  const KC_CLIENT_ID = "ax-platform-web";

  apiBaseInput.value = sessionStorage.getItem("ax_erp_api_base") || apiBaseInput.value;
  jwtInput.value = sessionStorage.getItem("ax_erp_jwt") || "";

  function b64url(bytes) {
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async function startSsoLogin() {
    const verifierBytes = crypto.getRandomValues(new Uint8Array(32));
    const verifier = b64url(verifierBytes);
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    const challenge = b64url(new Uint8Array(hash));
    sessionStorage.setItem("ax_erp_pkce_verifier", verifier);
    const redirectUri = `${window.location.origin}${window.location.pathname}`;
    const params = new URLSearchParams({
      client_id: KC_CLIENT_ID,
      response_type: "code",
      scope: "openid",
      redirect_uri: redirectUri,
      code_challenge: challenge,
      code_challenge_method: "S256",
    });
    window.location.href = `${KC_ISSUER}/protocol/openid-connect/auth?${params}`;
  }

  async function handleSsoCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const verifier = sessionStorage.getItem("ax_erp_pkce_verifier");
    if (!code || !verifier) return;
    try {
      const redirectUri = `${window.location.origin}${window.location.pathname}`;
      const body = new URLSearchParams({
        grant_type: "authorization_code",
        client_id: KC_CLIENT_ID,
        code,
        redirect_uri: redirectUri,
        code_verifier: verifier,
      });
      const res = await fetch(`${KC_ISSUER}/protocol/openid-connect/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (!res.ok) throw new Error(`Token exchange HTTP ${res.status}`);
      const tok = await res.json();
      if (tok.access_token) {
        sessionStorage.setItem("ax_erp_jwt", tok.access_token);
        jwtInput.value = tok.access_token;
      }
      sessionStorage.removeItem("ax_erp_pkce_verifier");
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (e) {
      showError(`SSO 토큰 교환 실패: ${e.message}`);
    }
  }

  function showError(msg) {
    if (!msg) {
      errorBanner.classList.add("hidden");
      errorBanner.textContent = "";
      return;
    }
    errorBanner.textContent = msg;
    errorBanner.classList.remove("hidden");
  }

  function fmt(v, suffix = "") {
    if (v === null || v === undefined) return "-";
    const num = Number(v);
    if (!Number.isNaN(num) && String(v).trim() !== "") {
      return `${num.toLocaleString("ko-KR", { maximumFractionDigits: 2 })}${suffix}`;
    }
    return `${v}${suffix}`;
  }

  function renderKpis(containerId, items) {
    const el = $(containerId);
    el.innerHTML = items
      .map(
        ({ label, value, tone = "" }) =>
          `<div class="kpi"><div class="label">${label}</div><div class="value ${tone}">${value}</div></div>`
      )
      .join("");
  }

  async function apiFetch(path, options = {}) {
    const base = apiBaseInput.value.trim().replace(/\/+$/, "");
    const token = jwtInput.value.trim();
    const headers = Object.assign({ "Content-Type": "application/json" }, options.headers || {});
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${base}${path}`, { ...options, headers });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status} (${path}): ${txt.slice(0, 140)}`);
    }
    return res.json();
  }

  async function refreshAll() {
    sessionStorage.setItem("ax_erp_api_base", apiBaseInput.value.trim());
    sessionStorage.setItem("ax_erp_jwt", jwtInput.value.trim());
    showError("");

    try {
      const health = await apiFetch("/api/v1/health");
      statusDot.className = health.status === "ok" ? "dot ok" : "dot err";
    } catch (e) {
      statusDot.className = "dot err";
      showError(`API 연결 실패: ${e.message}`);
      return;
    }

    if (!jwtInput.value.trim()) {
      showError("Keycloak Bearer JWT를 입력하고 [연결 / 새로고침]을 눌러주세요.");
      return;
    }

    try {
      const [exec, scm, prod, inv, brief, trends] = await Promise.all([
        apiFetch("/api/v1/dashboard/executive"),
        apiFetch("/api/v1/dashboard/scm-control-tower"),
        apiFetch("/api/v1/dashboard/production-control-tower"),
        apiFetch("/api/v1/dashboard/inventory"),
        apiFetch("/api/v1/copilot/briefing"),
        apiFetch("/api/v1/dashboard/trends"),
      ]);

      renderKpis("execKpis", [
        { label: "누적 매출", value: fmt(exec.totalRevenue) },
        { label: "미수 매출채권 (AR)", value: fmt(exec.openArAmount), tone: Number(exec.openArAmount) > 0 ? "warn" : "" },
        { label: "미지급 매입채무 (AP)", value: fmt(exec.openApAmount) },
        { label: "총 재고 수량", value: fmt(exec.totalInventoryQty), tone: Number(exec.totalInventoryQty) < 0 ? "danger" : "" },
        { label: "진행중 수주", value: fmt(exec.openSalesOrders, "건") },
        { label: "진행중 발주", value: fmt(exec.openPurchaseOrders, "건") },
        { label: "진행중 생산오더", value: fmt(exec.openProductionOrders, "건") },
        { label: "품질 합격률", value: fmt(exec.qualityPassRatePct, "%"), tone: "ok" },
        { label: "미완료 CAPA", value: fmt(exec.openCapaCount, "건"), tone: exec.openCapaCount > 0 ? "warn" : "" },
      ]);

      const renderTrend = (elId, rows) => {
        const el = $(elId);
        if (!rows || !rows.length) {
          el.innerHTML = `<span style="color:#94a3b8;font-size:13px">표시할 시계열 데이터가 없습니다.</span>`;
          return;
        }
        const maxAbs = Math.max(1, ...rows.map((r) => Math.abs(Number(r.value) || 0)));
        el.innerHTML = rows
          .map((r) => {
            const val = Number(r.value) || 0;
            const pct = (Math.abs(val) / maxAbs) * 100;
            const color = val < 0 ? "#ef4444" : "#38bdf8";
            return `<div class="bar-row"><span>${r.period}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${color}"></div></div><span>${fmt(val)}</span></div>`;
          })
          .join("");
      };
      renderTrend("salesTrendBars", trends.salesTrend);
      renderTrend("invTrendBars", trends.inventoryMovementTrend);

      const riskTone = scm.riskLevel === "HIGH" ? "danger" : scm.riskLevel === "MEDIUM" ? "warn" : "ok";
      renderKpis("scmKpis", [
        { label: "공급망 리스크 등급", value: scm.riskLevel, tone: riskTone },
        { label: "부족 자재 품목", value: fmt(scm.shortageItemCount, "건"), tone: scm.shortageItemCount > 0 ? "warn" : "" },
        { label: "납기 지연 발주", value: fmt(scm.overdueOpenPoCount, "건"), tone: scm.overdueOpenPoCount > 0 ? "danger" : "" },
        { label: "예측 정확도 (MAPE)", value: fmt(scm.forecastMapePct, "%") },
      ]);
      $("scmShortages").innerHTML = scm.topShortages.length
        ? scm.topShortages
            .map((r) => `<tr><td><code>${r.componentItemId}</code></td><td>${fmt(r.shortageQty)}</td></tr>`)
            .join("")
        : `<tr><td colspan="2" style="color:#94a3b8">현재 부족 자재가 없습니다.</td></tr>`;

      renderKpis("prodKpis", [
        { label: "누적 양품 수량", value: fmt(prod.totalGoodQty), tone: "ok" },
        { label: "누적 불량 수량", value: fmt(prod.totalScrapQty), tone: Number(prod.totalScrapQty) > 0 ? "warn" : "" },
        { label: "양품률 (OEE 품질 Proxy)", value: fmt(prod.qualityRatePct, "%") },
        { label: "오픈 재작업 오더", value: fmt(prod.openReworkOrders, "건") },
        { label: "MES 대사 대기", value: fmt(prod.pendingMesReviews, "건"), tone: prod.pendingMesReviews > 0 ? "warn" : "" },
      ]);
      const barData = [
        ["PLANNED", prod.plannedOrders],
        ["RELEASED", prod.releasedOrders],
        ["PARTIALLY_COMPLETED", prod.partiallyCompletedOrders],
        ["COMPLETED", prod.completedOrders],
      ];
      const maxVal = Math.max(1, ...barData.map(([, v]) => v));
      $("prodBars").innerHTML = barData
        .map(
          ([label, v]) =>
            `<div class="bar-row"><span>${label}</span><div class="bar-track"><div class="bar-fill" style="width:${(v / maxVal) * 100}%"></div></div><span>${v}건</span></div>`
        )
        .join("");

      renderKpis("invKpis", [
        { label: "창고 수", value: fmt(inv.warehouseCount) },
        { label: "SKU 수", value: fmt(inv.skuCount) },
        { label: "총 재고 수량", value: fmt(inv.totalQtyOnHand), tone: Number(inv.totalQtyOnHand) < 0 ? "danger" : "" },
        { label: "활성 LOT 수", value: fmt(inv.activeLotCount) },
        { label: "정합성 불일치", value: fmt(inv.inconsistentLotCount, "건"), tone: inv.inconsistentLotCount > 0 ? "danger" : "ok" },
      ]);

      $("copilotMode").textContent = brief.mode || "rule-based-v1";
      $("briefingSummary").textContent = brief.summary;
      $("briefingRisks").innerHTML = (brief.risks || []).length
        ? brief.risks.map((r) => `<li>${r}</li>`).join("")
        : `<li style="color:#22c55e">현재 감지된 주요 리스크가 없습니다.</li>`;
    } catch (e) {
      showError(`데이터 조회 실패: ${e.message}`);
    }
  }

  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      $(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  $("ssoBtn").addEventListener("click", startSsoLogin);
  $("saveBtn").addEventListener("click", refreshAll);

  $("askForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const question = $("askInput").value.trim();
    if (!question) return;
    const out = $("askOutput");
    out.classList.remove("hidden");
    out.textContent = "분석 중...";
    try {
      const res = await apiFetch("/api/v1/copilot/ask", {
        method: "POST",
        body: JSON.stringify({ question }),
      });
      out.innerHTML = `<div><strong>[${res.intent} · ${res.mode}]</strong> ${res.answer}</div><pre>${JSON.stringify(res.supportingFacts, null, 2)}</pre>`;
    } catch (err) {
      out.textContent = `질의 실패: ${err.message}`;
    }
  });

  handleSsoCallback().then(refreshAll);
})();
