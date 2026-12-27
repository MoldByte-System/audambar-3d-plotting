// Main orchestrator for Audambar 3D Plot Explorer.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildAmenities } from "./amenities.js";
import { CONTACT, CORNERS_XZ, RIVER_CENTER, SPINE_LENGTH, corridorToXZ } from "./config.js";
import {
  createLabelsController,
  hideTooltip,
  openPlotModal,
  populateProjectDrawer,
  showToast,
  showTooltip,
} from "./hud.js";
import { createLightingSystem } from "./lighting.js";
import { buildPlotsSystem } from "./plotBuilder.js";
import { buildSurroundings } from "./surroundings.js";
import { buildTerrainAndRoads } from "./terrainAndMap.js";
import {
  createAmbientParticles,
  createMainRoadInstancing,
  createPostProcessing,
} from "./effects.js";

const CAMERA_PRESETS = {
  hero: { pos: [-165, 118, -325], target: [8, 4, -20] },
  aerial: { pos: [240, 2600, 120], target: [180, 0, -1100] },
  vtp: { pos: [760, 480, -1250], target: [260, 12, -320] },
  gate: (() => {
    const p = corridorToXZ(-34, 2.5);
    const t = corridorToXZ(38, 0);
    return { pos: [p.x, 8.8, p.z], target: [t.x, 4.5, t.z] };
  })(),
  river: (() => {
    const p = corridorToXZ(SPINE_LENGTH - 36, -6);
    return { pos: [p.x, 34, p.z], target: [RIVER_CENTER.x + 160, 2, RIVER_CENTER.z + 110] };
  })(),
  temple: {
    pos: [CORNERS_XZ.temple.x - 24, 15, CORNERS_XZ.temple.z - 26],
    target: [CORNERS_XZ.temple.x, 6.5, CORNERS_XZ.temple.z],
  },
  walk: (() => {
    const p = corridorToXZ(24, 0);
    const t = corridorToXZ(SPINE_LENGTH - 10, 0);
    return { pos: [p.x, 3.2, p.z], target: [t.x, 3.0, t.z] };
  })(),
  top: { pos: [0.5, 620, 0.5], target: [0, 0, 0] },
};

async function init() {
  const progressEl = document.getElementById("loader-progress");
  const setProgress = (pct) => {
    if (progressEl) progressEl.style.width = `${pct}%`;
  };

  setProgress(25);
  const [metaRes, plotsRes] = await Promise.all([
    fetch("/api/project-meta"),
    fetch("/api/plots"),
  ]);
  const meta = await metaRes.json();
  const plots = await plotsRes.json();
  setProgress(55);

  const contact = meta.contact || CONTACT;
  populateProjectDrawer(meta);
  updateStatsCounters(plots);

  // Scene & Renderer
  const container = document.getElementById("scene-container");
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 2.5, 14000);
  camera.position.set(...CAMERA_PRESETS.hero.pos);

  const isMobile =
    window.innerWidth <= 760 || window.matchMedia?.("(pointer: coarse)").matches || false;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    powerPreference: "high-performance",
    logarithmicDepthBuffer: true,
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  // Google-Maps-style smooth Orbit/Pan/Zoom controls (full touch gestures on phone)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...CAMERA_PRESETS.hero.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.screenSpacePanning = false;
  controls.minDistance = 2.5;
  controls.maxDistance = 6500;
  controls.maxPolarAngle = Math.PI * 0.492;
  controls.zoomSpeed = 1.2;
  controls.panSpeed = 0.95;
  controls.zoomToCursor = !isMobile;
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  };
  controls.update();

  // Build world subsystems
  const lighting = createLightingSystem(scene, renderer);
  const terrain = buildTerrainAndRoads(scene);
  setProgress(75);
  const plotsSys = buildPlotsSystem(scene, plots);
  const amenities = buildAmenities(scene);
  const surroundings = buildSurroundings(scene, terrain.thakarCurve, terrain.mhalungeCurve);
  const mainRoadInst = createMainRoadInstancing(scene, terrain.roadCurvesMap, isMobile);
  const particles = createAmbientParticles(scene, isMobile);
  const postFx = createPostProcessing(renderer, scene, camera, isMobile);
  const labels = createLabelsController(
    document.getElementById("labels-layer"),
    amenities.wellPos,
    amenities.txPos
  );
  setProgress(95);

  // Choose default lighting mode based on current India time (IST / Asia/Kolkata)
  function getInitialIndiaMode() {
    const hourStr = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    }).format(new Date());
    const hour = Number(hourStr) % 24;
    if (hour >= 5 && hour < 8) return "dawn";
    if (hour >= 8 && hour < 18) return "day";
    return "sunset"; // night/evening defaults to sunset
  }
  function setMode(mode) {
    lighting.applyMode(mode);
    terrain.applyMode(mode);
    plotsSys.applyMode(mode);
    amenities.applyMode(mode);
    surroundings.applyMode(mode);
    mainRoadInst.applyMode(mode);
    particles.applyMode(mode);
    postFx.applyMode(mode);
    document.querySelectorAll(".mode-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === mode);
    });
  }
  setMode(getInitialIndiaMode());

  // Smooth camera transition
  let camAnim = null;
  function flyTo(posArr, targetArr, duration = 1.15) {
    camAnim = {
      startPos: camera.position.clone(),
      endPos: new THREE.Vector3(...posArr),
      startTarget: controls.target.clone(),
      endTarget: new THREE.Vector3(...targetArr),
      t: 0,
      duration,
    };
  }
  controls.addEventListener("start", () => {
    camAnim = null;
  });

  // Mobile collapsible controls menu
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const hudControls = document.querySelector(".hud-controls");
  const closeMobileMenu = () => {
    hudControls.classList.remove("mobile-open");
    mobileMenuBtn?.setAttribute("aria-expanded", "false");
  };
  mobileMenuBtn?.addEventListener("click", () => {
    const isOpen = hudControls.classList.toggle("mobile-open");
    mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // UI: Lighting mode buttons
  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setMode(btn.dataset.mode);
      closeMobileMenu();
    });
  });

  // UI: Camera presets
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = CAMERA_PRESETS[btn.dataset.preset];
      if (!preset) return;
      document.querySelectorAll(".preset-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      flyTo(preset.pos, preset.target, 1.25);
      closeMobileMenu();
    });
  });

  // UI: Status filter chips
  document.querySelectorAll(".stat-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const active = plotsSys.setStatusFilter(chip.dataset.filter);
      document.querySelectorAll(".stat-chip").forEach((c) => {
        c.classList.toggle("selected", c.dataset.filter === active);
      });
    });
  });

  // UI: Labels / Satellite / Drawer toggles
  let labelsVisible = true;
  document.getElementById("toggle-labels").addEventListener("click", (e) => {
    labelsVisible = !labelsVisible;
    labels.setVisible(labelsVisible);
    e.currentTarget.classList.toggle("active", labelsVisible);
  });

  let satVisible = true;
  document.getElementById("toggle-satellite").addEventListener("click", (e) => {
    satVisible = !satVisible;
    terrain.setSatelliteVisible(satVisible);
    e.currentTarget.classList.toggle("active", satVisible);
  });

  const drawer = document.getElementById("info-drawer");
  document.getElementById("toggle-drawer").addEventListener("click", (e) => {
    drawer.classList.toggle("hidden");
    e.currentTarget.classList.toggle("active", !drawer.classList.contains("hidden"));
    closeMobileMenu();
  });
  document.getElementById("close-drawer").addEventListener("click", () => {
    drawer.classList.add("hidden");
    document.getElementById("toggle-drawer").classList.remove("active");
  });

  document.querySelectorAll(".drawer-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".drawer-tab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
    });
  });

  // Google-Maps-style Zoom, Compass Reset, and Orbit/Pan toggle
  const compassNeedle = document.getElementById("compass-needle");
  const navModeBtn = document.getElementById("nav-mode-btn");
  let panMode = false;
  navModeBtn.addEventListener("click", () => {
    panMode = !panMode;
    if (panMode) {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
      controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
      navModeBtn.textContent = "Pan";
      navModeBtn.classList.add("active");
    } else {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      navModeBtn.textContent = "Orbit";
      navModeBtn.classList.remove("active");
    }
  });

  document.getElementById("compass-btn").addEventListener("click", () => {
    const dist = camera.position.distanceTo(controls.target);
    const polar = Math.max(0.2, Math.min(1.3, controls.getPolarAngle()));
    const target = controls.target.clone();
    flyTo(
      [target.x, target.y + dist * Math.cos(polar), target.z - dist * Math.sin(polar)],
      [target.x, target.y, target.z],
      0.75
    );
  });

  function dolly(factor) {
    camAnim = null;
    const offset = camera.position.clone().sub(controls.target);
    const newLen = Math.max(controls.minDistance, Math.min(controls.maxDistance, offset.length() * factor));
    offset.setLength(newLen);
    camera.position.copy(controls.target).add(offset);
  }
  document.getElementById("zoom-in").addEventListener("click", () => dolly(0.72));
  document.getElementById("zoom-out").addEventListener("click", () => dolly(1.38));

  // Modal close handlers
  document.getElementById("modal-close").addEventListener("click", () => {
    document.getElementById("plot-modal").classList.add("hidden");
  });
  document.getElementById("modal-backdrop").addEventListener("click", () => {
    document.getElementById("plot-modal").classList.add("hidden");
  });

  // Hover & Click Raycasting for all 84 plots
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };
  let lastHovered = null;

  function pickPlot(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(plotsSys.pickMeshes, false);
    if (hits.length > 0) {
      return hits[0].object.userData.plotNo;
    }
    return null;
  }

  renderer.domElement.addEventListener("pointermove", (e) => {
    // Avoid sticky hover tooltip on phones / touch devices
    if (e.pointerType === "touch") return;
    const plotNo = pickPlot(e.clientX, e.clientY);
    if (plotNo !== null) {
      lastHovered = plotNo;
      plotsSys.setHovered(plotNo);
      renderer.domElement.style.cursor = "pointer";
      showTooltip(plotsSys.getPlot(plotNo), e.clientX, e.clientY);
    } else if (lastHovered !== null) {
      lastHovered = null;
      plotsSys.setHovered(null);
      renderer.domElement.style.cursor = "grab";
      hideTooltip();
    }
  });

  renderer.domElement.addEventListener("pointerdown", (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener("pointerup", (e) => {
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    const maxTapMove = e.pointerType === "touch" ? 12 : 6;
    if (moved > maxTapMove) return;
    const plotNo = pickPlot(e.clientX, e.clientY);
    if (plotNo !== null) {
      const plot = plotsSys.getPlot(plotNo);
      openPlotModal(plot, contact, (focusNo) => {
        const wp = plotsSys.getWorldPos(focusNo);
        if (wp) flyTo([wp.x - 24, 30, wp.z - 26], [wp.x, 0.5, wp.z], 0.9);
      });
    }
  });

  // Point Admin link at configured cloud Admin Portal URL (fallback to :8001 on localhost)
  const adminLink = document.getElementById("admin-link");
  if (adminLink) {
    if (meta.admin_portal_url) {
      adminLink.href = meta.admin_portal_url;
    } else if (window.location.hostname !== "localhost") {
      adminLink.href = `${window.location.protocol}//${window.location.hostname}:8001`;
    }
  }

  // Real-time WebSocket sync from Admin Portal
  connectWebSocket(plotsSys);

  // Resize handler
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    postFx.resize(window.innerWidth, window.innerHeight);
  });

  // Animation loop
  const clock = new THREE.Clock();
  const scaleBadge = document.getElementById("scale-badge");
  let elapsed = 0;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    if (camAnim) {
      camAnim.t += dt / camAnim.duration;
      const k = Math.min(1, camAnim.t);
      const ease = 1 - (1 - k) ** 3;
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTarget, camAnim.endTarget, ease);
      if (k >= 1) camAnim = null;
    }

    controls.update();
    terrain.update(dt, elapsed);
    amenities.update(dt, elapsed);
    surroundings.update(dt, elapsed);
    particles.update(dt, elapsed);
    postFx.render();

    labels.update(camera, controls, window.innerWidth, window.innerHeight);

    const az = Math.round((controls.getAzimuthalAngle() * 180) / Math.PI);
    compassNeedle.style.transform = `rotate(${az}deg)`;
    const alt = Math.round(camera.position.y);
    scaleBadge.textContent = alt >= 1000 ? `Alt: ${(alt / 1000).toFixed(2)} km` : `Alt: ${alt} m`;
  }

  setProgress(100);
  setTimeout(() => {
    document.getElementById("loading-overlay").classList.add("done");
  }, 260);
  animate();
}

function updateStatsCounters(plots) {
  const avail = plots.filter((p) => p.status === "available").length;
  const sold = plots.filter((p) => p.status === "sold").length;
  const hold = plots.filter((p) => p.status === "on_hold").length;
  document.getElementById("stat-available").textContent = avail;
  document.getElementById("stat-sold").textContent = sold;
  document.getElementById("stat-hold").textContent = hold;
}

function connectWebSocket(plotsSys) {
  const wsPill = document.getElementById("ws-indicator");
  const wsLabel = document.getElementById("ws-label");
  const proto = window.location.protocol === "https:" ? "wss" : "ws";
  const url = `${proto}://${window.location.host}/ws/plots`;

  let ws;
  let retryTimer;

  function open() {
    ws = new WebSocket(url);
    ws.onopen = () => {
      wsPill.classList.remove("offline");
      wsLabel.textContent = "Live";
    };
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.event === "plot_updated" && msg.data?.plot) {
          plotsSys.updatePlot(msg.data.plot);
          updateStatsCounters(plotsSys.getAllData());
          showToast(
            `Plot #${msg.data.plot.plot_no} updated → ${msg.data.plot.status.replace("_", " ").toUpperCase()}`
          );
        } else if (msg.event === "plots_bulk_updated" && Array.isArray(msg.data?.plots)) {
          msg.data.plots.forEach((p) => plotsSys.updatePlot(p));
          updateStatsCounters(plotsSys.getAllData());
          showToast(`${msg.data.plots.length} plots updated live`);
        }
      } catch {
        // ignore malformed frames
      }
    };
    ws.onclose = () => {
      wsPill.classList.add("offline");
      wsLabel.textContent = "Retry";
      clearTimeout(retryTimer);
      retryTimer = setTimeout(open, 3500);
    };
  }
  open();
}

init().catch((err) => {
  console.error("Failed to initialize Audambar 3D Explorer:", err);
  const sub = document.querySelector(".loader-sub");
  if (sub) sub.textContent = "Failed to load project data. Please refresh.";
});
