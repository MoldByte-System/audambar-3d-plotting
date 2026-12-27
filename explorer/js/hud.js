// World-anchored projected HTML labels (Roads + Measurements, Mula River,
// Shri Datta Mandir, Well, VTP Monarque, and major Hinjawadi–Maan landmarks)
// plus drawer population, tooltip, and click modal (Call/WhatsApp 7219331137).
import * as THREE from "three";
import { CORNERS_XZ, GATE_CENTER, REGIONAL_PINS, STATUS_COLORS, corridorToXZ } from "./config.js";

export function createLabelsController(labelsLayer, wellPos, txPos) {
  const entries = [];
  let visible = true;

  const PRIORITY = { gate: 100, temple: 95, vtp: 92, road: 80, river: 78, landmark: 65, amenity: 55 };

  function addLabel(spec) {
    const el = document.createElement("div");
    el.className = `world-label ${spec.type || ""}`;
    if (spec.type === "vtp") {
      el.innerHTML = `<strong>${spec.title}</strong><small>${spec.subtitle}</small>`;
    } else {
      el.textContent = spec.text;
    }
    labelsLayer.appendChild(el);
    entries.push({
      el,
      type: spec.type || "landmark",
      priority: spec.priority ?? PRIORITY[spec.type] ?? 50,
      pos: new THREE.Vector3(spec.x, spec.y ?? 10, spec.z),
      minDist: spec.minDist ?? 0,
      maxDist: spec.maxDist ?? 5500,
      w: spec.type === "vtp" ? 230 : Math.min(260, (spec.text || "").length * 6.5 + 24),
      h: spec.type === "vtp" ? 42 : 24,
    });
  }

  // Site / Gate / Temple / Amenities
  addLabel({
    type: "gate",
    priority: 100,
    text: "AUDAMBAR Gate · HPCH+98W",
    x: GATE_CENTER.x,
    z: GATE_CENTER.z,
    y: 12,
    minDist: 0,
    maxDist: 1400,
  });
  addLabel({
    type: "temple",
    priority: 96,
    text: "Shri Datta Mandir",
    x: CORNERS_XZ.temple.x,
    z: CORNERS_XZ.temple.z,
    y: 20,
    minDist: 0,
    maxDist: 1600,
  });
  addLabel({
    type: "amenity",
    priority: 52,
    text: "Water Supply Well & Tank",
    x: wellPos.x,
    z: wellPos.z,
    y: 10,
    minDist: 0,
    maxDist: 280,
  });
  addLabel({
    type: "amenity",
    priority: 48,
    text: "Underground Power / Transformer",
    x: txPos.x,
    z: txPos.z,
    y: 6,
    minDist: 0,
    maxDist: 190,
  });

  // Road Names + Measurements & River Naming
  const internalMid = corridorToXZ(210, 0);
  addLabel({
    type: "road",
    priority: 82,
    text: "Internal Concrete Rd · 20 ft (6.1 m) · ~434 m",
    x: internalMid.x,
    z: internalMid.z,
    y: 6,
    minDist: 0,
    maxDist: 980,
  });
  addLabel({
    type: "road",
    priority: 84,
    text: "Thakar Nagar Rd · 18.0 m (59 ft)",
    x: -360,
    z: -245,
    y: 8,
    minDist: 120,
    maxDist: 3800,
  });
  addLabel({
    type: "road",
    priority: 76,
    text: "Joyville Rd",
    x: -710,
    z: -620,
    y: 8,
    minDist: 450,
    maxDist: 4800,
  });
  addLabel({
    type: "road",
    priority: 85,
    text: "Thakar Chowk Maan Rd",
    x: 245,
    z: -860,
    y: 12,
    minDist: 200,
    maxDist: 4600,
  });
  addLabel({
    type: "road",
    priority: 73,
    text: "Maan Rd",
    x: -180,
    z: -1580,
    y: 10,
    minDist: 850,
    maxDist: 5600,
  });
  addLabel({
    type: "road",
    priority: 71,
    text: "Mhalunge–Nande Rd",
    x: 1580,
    z: 220,
    y: 10,
    minDist: 1100,
    maxDist: 5800,
  });
  addLabel({
    type: "river",
    priority: 88,
    text: "Mula River · ~75 m Corridor",
    x: 125,
    z: 360,
    y: 8,
    minDist: 35,
    maxDist: 3800,
  });
  addLabel({
    type: "river",
    priority: 62,
    text: "Mula River",
    x: 1190,
    z: -475,
    y: 8,
    minDist: 650,
    maxDist: 5200,
  });

  // High-level regional pins (VTP Monarque, Time Square Bridge, IT Park, Schools, Hospitals)
  for (const pin of REGIONAL_PINS) {
    addLabel(pin);
  }

  // Sort once by priority so greedy screen-space decluttering keeps the most important labels
  entries.sort((a, b) => b.priority - a.priority);

  const proj = new THREE.Vector3();

  return {
    setVisible(v) {
      visible = v;
      labelsLayer.style.opacity = v ? "1" : "0";
    },
    update(camera, controls, width, height) {
      if (!visible) return;
      const camDist = camera.position.distanceTo(controls.target);
      const placed = [];

      for (const e of entries) {
        if (camDist < e.minDist || camDist > e.maxDist) {
          e.el.style.display = "none";
          continue;
        }
        proj.copy(e.pos).project(camera);
        if (proj.z > 1 || proj.z < -1) {
          e.el.style.display = "none";
          continue;
        }
        const sx = (proj.x * 0.5 + 0.5) * width;
        const sy = (-proj.y * 0.5 + 0.5) * height;
        const halfW = e.w * 0.5;

        // Avoid clipping against screen borders, top HUD, and bottom camera bar
        if (
          sx - halfW < 10 ||
          sx + halfW > width - 10 ||
          sy - e.h < 90 ||
          sy > height - 76
        ) {
          e.el.style.display = "none";
          continue;
        }

        // Screen-space bounding box collision check against higher-priority labels
        const box = {
          l: sx - halfW - 6,
          r: sx + halfW + 6,
          t: sy - e.h - 4,
          b: sy + 6,
        };
        const overlaps = placed.some(
          (p) => !(box.r < p.l || box.l > p.r || box.b < p.t || box.t > p.b)
        );
        if (overlaps) {
          e.el.style.display = "none";
          continue;
        }
        placed.push(box);

        e.el.style.display = "flex";
        e.el.style.left = `${sx}px`;
        e.el.style.top = `${sy}px`;
      }
    },
  };
}

export function populateProjectDrawer(meta) {
  if (meta.price_band_sqft) {
    document.getElementById("meta-price-band").textContent = `${meta.price_band_sqft} / sq.ft`;
  }

  const hl = document.getElementById("highlights-list");
  hl.innerHTML = "";
  (meta.highlights || []).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    hl.appendChild(li);
  });

  const lm = document.getElementById("landmarks-list");
  lm.innerHTML = "";
  (meta.landmarks || []).forEach((item) => {
    const card = document.createElement("div");
    card.className = "landmark-card";
    const srcTag = item.source === "owner_provided" ? "" : " · approx.";
    card.innerHTML = `
      <div class="landmark-top">
        <strong>${item.name}</strong>
        <span class="dist-pill">${item.label}${srcTag}</span>
      </div>
      <p>${item.details}</p>
    `;
    lm.appendChild(card);
  });

  const am = document.getElementById("amenities-list");
  am.innerHTML = "";
  (meta.amenities || []).forEach((item) => {
    const div = document.createElement("div");
    div.className = "amenity-item";
    div.innerHTML = `<strong>✓ ${item.name}</strong><span>${item.detail}</span>`;
    am.appendChild(div);
  });

  const rd = document.getElementById("roads-list");
  rd.innerHTML = "";
  (meta.roads || []).forEach((r) => {
    const div = document.createElement("div");
    div.className = "road-card";
    div.innerHTML = `<div class="landmark-top"><strong>${r.name}</strong><span class="dist-pill">${r.width_label}</span></div>`;
    rd.appendChild(div);
  });
  if (meta.river) {
    const div = document.createElement("div");
    div.className = "road-card";
    div.innerHTML = `
      <div class="landmark-top"><strong>${meta.river.name}</strong><span class="dist-pill">${meta.river.width_label}</span></div>
      <p>${meta.river.note}</p>
    `;
    rd.appendChild(div);
  }
}

export function showTooltip(plot, clientX, clientY) {
  const tt = document.getElementById("plot-tooltip");
  const st = STATUS_COLORS[plot.status] || STATUS_COLORS.available;
  document.getElementById("tt-plot-no").textContent = `Plot #${String(plot.plot_no).padStart(2, "0")}`;
  const badge = document.getElementById("tt-status");
  badge.textContent = st.label;
  badge.className = `status-badge ${plot.status}`;
  document.getElementById("tt-size").textContent = `${plot.net_area_sqm} sq.m · ${plot.net_area_sqft} sq.ft`;
  document.getElementById("tt-guntha").textContent = `${plot.guntha} Guntha (${plot.facing}) · Click for details`;

  const x = Math.min(window.innerWidth - 210, clientX + 16);
  const y = Math.min(window.innerHeight - 95, clientY + 16);
  tt.style.left = `${x}px`;
  tt.style.top = `${y}px`;
  tt.classList.remove("hidden");
}

export function hideTooltip() {
  document.getElementById("plot-tooltip").classList.add("hidden");
}

export function openPlotModal(plot, contact, onFocus) {
  const st = STATUS_COLORS[plot.status] || STATUS_COLORS.available;
  document.getElementById("modal-title").textContent = `Plot #${String(plot.plot_no).padStart(2, "0")}`;
  const badge = document.getElementById("modal-status");
  badge.textContent = st.label;
  badge.className = `status-badge large ${plot.status}`;

  const corner = document.getElementById("modal-corner-badge");
  corner.classList.toggle("hidden", !plot.is_corner);
  document.getElementById("modal-facing").textContent = plot.facing;

  document.getElementById("m-net-sqm").textContent = `${plot.net_area_sqm} sq.m`;
  document.getElementById("m-net-sqft").textContent = `${plot.net_area_sqft} sq.ft`;
  document.getElementById("m-guntha").textContent = `${plot.guntha} R`;
  document.getElementById("m-gross-sqm").textContent = `${plot.gross_area_sqm} sq.m`;
  document.getElementById("m-gross-sqft").textContent = `${plot.gross_area_sqft} sq.ft`;
  document.getElementById("m-road-sqm").textContent = `${plot.road_area_sqm} sq.m`;
  document.getElementById("m-road-sqft").textContent = `${plot.road_area_sqft} sq.ft`;
  document.getElementById("modal-side-note").textContent =
    `Side: ${plot.side.toUpperCase()} · Road: 20 ft (6.1 m) Concrete`;

  const phone = contact?.phone || "+917219331137";
  const waNum = contact?.whatsapp || "917219331137";
  document.getElementById("modal-call-btn").href = `tel:${phone}`;
  const waMsg = encodeURIComponent(
    `Hello, I am interested in Audambar (Survey No. 77, Mauje Maan) Plot #${plot.plot_no} (${plot.net_area_sqm} sq.m / ${plot.guntha} R, currently ${st.label}). Please share details.`
  );
  document.getElementById("modal-wa-btn").href = `https://wa.me/${waNum}?text=${waMsg}`;

  document.getElementById("modal-fly-btn").onclick = () => {
    document.getElementById("plot-modal").classList.add("hidden");
    onFocus(plot.plot_no);
  };
  document.getElementById("plot-modal").classList.remove("hidden");
}

export function showToast(message) {
  const host = document.getElementById("toast-container");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => {
    el.style.transition = "opacity 0.4s ease";
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 420);
  }, 3200);
}
