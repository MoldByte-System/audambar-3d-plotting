// Standalone Audambar Admin Portal client logic.
(() => {
  const CFG = window.AUDAMBAR_CONFIG || {
    API_BASE: "http://localhost:8000",
    EXPLORER_URL: "http://localhost:8000/",
  };
  const TOKEN_KEY = "audambar_admin_jwt";

  let token = localStorage.getItem(TOKEN_KEY) || "";
  let allPlots = [];
  const selected = new Set();
  let editingPlotNo = null;
  let ws = null;

  const $ = (id) => document.getElementById(id);

  function toast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    $("toast-host").appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    const res = await fetch(`${CFG.API_BASE}${path}`, { ...options, headers });
    if (res.status === 401 && path !== "/api/admin/login") {
      logout();
      throw new Error("Session expired. Please sign in again.");
    }
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        if (err.detail) detail = err.detail;
      } catch {}
      throw new Error(detail);
    }
    return res;
  }

  function showLogin() {
    $("login-view").classList.remove("hidden");
    $("app-view").classList.add("hidden");
  }

  function showApp(user) {
    $("login-view").classList.add("hidden");
    $("app-view").classList.remove("hidden");
    $("user-badge").textContent = user.full_name || user.username;
    $("explorer-link").href = CFG.EXPLORER_URL;
  }

  function logout() {
    token = "";
    localStorage.removeItem(TOKEN_KEY);
    if (ws) ws.close();
    showLogin();
  }

  function updateKPIs() {
    const avail = allPlots.filter((p) => p.status === "available");
    const sold = allPlots.filter((p) => p.status === "sold");
    const hold = allPlots.filter((p) => p.status === "on_hold");
    const sumArea = (arr) => Math.round(arr.reduce((a, p) => a + p.net_area_sqm, 0)).toLocaleString();

    $("kpi-total").textContent = allPlots.length;
    $("kpi-available").textContent = avail.length;
    $("kpi-available-area").textContent = `${sumArea(avail)} sq.m net`;
    $("kpi-sold").textContent = sold.length;
    $("kpi-sold-area").textContent = `${sumArea(sold)} sq.m net`;
    $("kpi-hold").textContent = hold.length;
    $("kpi-hold-area").textContent = `${sumArea(hold)} sq.m net`;
  }

  function renderStrip() {
    const host = $("strip-grid");
    host.innerHTML = "";
    const byNo = new Map(allPlots.map((p) => [p.plot_no, p]));
    for (let row = 0; row < 42; row++) {
      const westNo = 84 - row;
      const eastNo = row + 1;
      const wPlot = byNo.get(westNo);
      const ePlot = byNo.get(eastNo);

      const line = document.createElement("div");
      line.className = "strip-row";

      const mkCell = (p) => {
        const b = document.createElement("button");
        b.className = `strip-cell ${p.status}${row === 0 ? " tall" : ""}`;
        b.textContent = `#${String(p.plot_no).padStart(2, "0")}`;
        b.title = `Plot #${p.plot_no} · ${p.net_area_sqm} sq.m · ${p.status.toUpperCase()}`;
        b.addEventListener("click", () => openEdit(p.plot_no));
        return b;
      };

      const road = document.createElement("div");
      road.className = "strip-road";
      road.textContent = row === 0 ? "GATE" : row === 41 ? "RVR" : "│";

      line.append(mkCell(wPlot), road, mkCell(ePlot));
      host.appendChild(line);
    }
  }

  function getFilteredPlots() {
    const needle = $("search-input").value.trim().toLowerCase();
    const st = $("status-filter").value;
    const side = $("side-filter").value;
    return allPlots.filter((p) => {
      if (st && p.status !== st) return false;
      if (side && p.side !== side) return false;
      if (needle) {
        const hay = `${p.plot_no} ${p.buyer_name || ""} ${p.buyer_phone || ""} ${p.notes || ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }

  function updateBulkBar() {
    const bar = $("bulk-bar");
    bar.classList.toggle("hidden", selected.size === 0);
    $("bulk-count").textContent = `${selected.size} plot${selected.size === 1 ? "" : "s"} selected`;
  }

  function renderTable() {
    const tbody = $("plots-tbody");
    tbody.innerHTML = "";
    const rows = getFilteredPlots();

    for (const p of rows) {
      const tr = document.createElement("tr");

      const tdChk = document.createElement("td");
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = selected.has(p.plot_no);
      chk.addEventListener("change", () => {
        if (chk.checked) selected.add(p.plot_no);
        else selected.delete(p.plot_no);
        updateBulkBar();
      });
      tdChk.appendChild(chk);

      const tdNo = document.createElement("td");
      tdNo.innerHTML = `<strong>#${String(p.plot_no).padStart(2, "0")}</strong>${p.is_corner ? ' <span class="badge-admin">C</span>' : ""}`;

      const tdSide = document.createElement("td");
      tdSide.textContent = p.side.toUpperCase();

      const tdArea = document.createElement("td");
      tdArea.textContent = `${p.net_area_sqm} m² (${p.guntha} R)`;

      const tdSt = document.createElement("td");
      const pill = document.createElement("button");
      pill.className = `status-pill ${p.status}`;
      pill.textContent = p.status.replace("_", " ");
      pill.title = "Click to cycle status (Available → Sold → Hold)";
      pill.addEventListener("click", () => cycleStatus(p));
      tdSt.appendChild(pill);

      const tdRate = document.createElement("td");
      tdRate.textContent = `₹${p.rate_per_sqft.toLocaleString()}`;

      const tdBuyer = document.createElement("td");
      tdBuyer.textContent = p.buyer_name || "—";

      const tdAct = document.createElement("td");
      tdAct.className = "row-actions";
      const editBtn = document.createElement("button");
      editBtn.className = "btn-sm ghost";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", () => openEdit(p.plot_no));
      tdAct.appendChild(editBtn);

      tr.append(tdChk, tdNo, tdSide, tdArea, tdSt, tdRate, tdBuyer, tdAct);
      tbody.appendChild(tr);
    }
  }

  async function cycleStatus(plot) {
    const order = ["available", "sold", "on_hold"];
    const next = order[(order.indexOf(plot.status) + 1) % order.length];
    try {
      const res = await api(`/api/admin/plots/${plot.plot_no}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      const updated = await res.json();
      applyUpdatedPlot(updated);
      toast(`Plot #${updated.plot_no} → ${next.replace("_", " ").toUpperCase()} (synced live)`);
    } catch (err) {
      toast(err.message);
    }
  }

  function applyUpdatedPlot(updated) {
    const idx = allPlots.findIndex((p) => p.plot_no === updated.plot_no);
    if (idx !== -1) allPlots[idx] = { ...allPlots[idx], ...updated };
    updateKPIs();
    renderStrip();
    renderTable();
  }

  function openEdit(plotNo) {
    const p = allPlots.find((x) => x.plot_no === plotNo);
    if (!p) return;
    editingPlotNo = plotNo;
    $("edit-title").textContent = `Plot #${String(p.plot_no).padStart(2, "0")}`;
    $("edit-meta").textContent =
      `Side: ${p.side.toUpperCase()} · Net: ${p.net_area_sqm} sq.m (${p.net_area_sqft} sq.ft / ${p.guntha} R) · Gross: ${p.gross_area_sqm} sq.m`;
    $("edit-status").value = p.status;
    $("edit-rate").value = p.rate_per_sqft;
    $("edit-buyer-name").value = p.buyer_name || "";
    $("edit-buyer-phone").value = p.buyer_phone || "";
    $("edit-notes").value = p.notes || "";
    $("edit-modal").classList.remove("hidden");
  }

  async function loadAllData() {
    const res = await api("/api/admin/plots");
    allPlots = await res.json();
    updateKPIs();
    renderStrip();
    renderTable();
  }

  async function loadAudit() {
    const res = await api("/api/admin/audit?limit=120");
    const logs = await res.json();
    const tbody = $("audit-tbody");
    tbody.innerHTML = "";
    for (const log of logs) {
      const tr = document.createElement("tr");
      const time = new Date(log.created_at).toISOString().replace("T", " ").slice(0, 19);
      tr.innerHTML = `
        <td>${time}</td>
        <td>${log.actor}</td>
        <td>${log.plot_no ? `#${log.plot_no}` : "BULK/SYS"}</td>
        <td>${log.action}</td>
        <td class="json-cell" title="${(log.old_value || "").replace(/"/g, "&quot;")}">${log.old_value || "—"}</td>
        <td class="json-cell" title="${(log.new_value || "").replace(/"/g, "&quot;")}">${log.new_value || "—"}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  function connectWS() {
    const pill = $("live-pill");
    const wsUrl = CFG.API_BASE.replace(/^http/, "ws") + "/ws/plots";
    ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      pill.textContent = "● Live Sync";
      pill.classList.remove("offline");
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.event === "plot_updated" && msg.data?.plot) {
          applyUpdatedPlot(msg.data.plot);
        } else if (msg.event === "plots_bulk_updated" && Array.isArray(msg.data?.plots)) {
          msg.data.plots.forEach((p) => {
            const idx = allPlots.findIndex((x) => x.plot_no === p.plot_no);
            if (idx !== -1) allPlots[idx] = { ...allPlots[idx], ...p };
          });
          updateKPIs();
          renderStrip();
          renderTable();
        }
      } catch {}
    };
    ws.onclose = () => {
      pill.textContent = "○ Reconnecting";
      pill.classList.add("offline");
      if (token) setTimeout(connectWS, 3500);
    };
  }

  // Event wiring
  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = $("login-error");
    errEl.classList.add("hidden");
    try {
      const res = await fetch(`${CFG.API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: $("username").value.trim(),
          password: $("password").value,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Invalid credentials");
      }
      const data = await res.json();
      token = data.access_token;
      localStorage.setItem(TOKEN_KEY, token);
      showApp(data);
      await loadAllData();
      connectWS();
      toast("Signed in successfully");
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    }
  });

  $("logout-btn").addEventListener("click", logout);

  $("edit-close").addEventListener("click", () => $("edit-modal").classList.add("hidden"));
  $("edit-cancel").addEventListener("click", () => $("edit-modal").classList.add("hidden"));
  $("edit-backdrop").addEventListener("click", () => $("edit-modal").classList.add("hidden"));

  $("edit-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!editingPlotNo) return;
    try {
      const res = await api(`/api/admin/plots/${editingPlotNo}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: $("edit-status").value,
          rate_per_sqft: Number($("edit-rate").value),
          buyer_name: $("edit-buyer-name").value.trim() || null,
          buyer_phone: $("edit-buyer-phone").value.trim() || null,
          notes: $("edit-notes").value.trim() || null,
        }),
      });
      const updated = await res.json();
      applyUpdatedPlot(updated);
      $("edit-modal").classList.add("hidden");
      toast(`Saved Plot #${updated.plot_no} — live in 3D Explorer`);
    } catch (err) {
      toast(err.message);
    }
  });

  $("search-input").addEventListener("input", renderTable);
  $("status-filter").addEventListener("change", renderTable);
  $("side-filter").addEventListener("change", renderTable);

  $("select-all").addEventListener("change", (e) => {
    const rows = getFilteredPlots();
    if (e.target.checked) rows.forEach((p) => selected.add(p.plot_no));
    else rows.forEach((p) => selected.delete(p.plot_no));
    renderTable();
    updateBulkBar();
  });

  document.querySelectorAll("[data-bulk]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (selected.size === 0) return;
      try {
        await api("/api/admin/plots/bulk", {
          method: "POST",
          body: JSON.stringify({
            plot_numbers: Array.from(selected),
            status: btn.dataset.bulk,
          }),
        });
        toast(`Updated ${selected.size} plots → ${btn.dataset.bulk.toUpperCase()}`);
        selected.clear();
        $("select-all").checked = false;
        updateBulkBar();
        await loadAllData();
      } catch (err) {
        toast(err.message);
      }
    });
  });

  $("bulk-rate-btn").addEventListener("click", async () => {
    const raw = prompt("Enter new rate (₹ per sq.ft) for selected plots:", "3800");
    if (!raw) return;
    const rate = Number(raw);
    if (!Number.isFinite(rate) || rate < 500) {
      toast("Invalid rate");
      return;
    }
    try {
      await api("/api/admin/plots/bulk", {
        method: "POST",
        body: JSON.stringify({ plot_numbers: Array.from(selected), rate_per_sqft: Math.round(rate) }),
      });
      toast(`Updated rate to ₹${Math.round(rate)}/sqft for ${selected.size} plots`);
      selected.clear();
      $("select-all").checked = false;
      updateBulkBar();
      await loadAllData();
    } catch (err) {
      toast(err.message);
    }
  });

  $("bulk-clear-btn").addEventListener("click", () => {
    selected.clear();
    $("select-all").checked = false;
    renderTable();
    updateBulkBar();
  });

  $("export-csv-btn").addEventListener("click", async () => {
    try {
      const res = await api("/api/admin/export.csv");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "audambar_survey77_plots.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast("CSV exported");
    } catch (err) {
      toast(err.message);
    }
  });

  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const isAudit = btn.dataset.view === "audit";
      $("view-plots").classList.toggle("hidden", isAudit);
      $("view-audit").classList.toggle("hidden", !isAudit);
      if (isAudit) loadAudit();
    });
  });

  $("refresh-audit-btn").addEventListener("click", loadAudit);

  // Bootstrap session if token exists
  (async () => {
    if (!token) return showLogin();
    try {
      const res = await api("/api/admin/me");
      const user = await res.json();
      showApp(user);
      await loadAllData();
      connectWS();
    } catch {
      showLogin();
    }
  })();
})();
