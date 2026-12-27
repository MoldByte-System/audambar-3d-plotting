// Procedural PBR CanvasTextures (zero external binary assets needed, razor sharp).
import * as THREE from "three";

function makeCanvas(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")];
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createConcreteRoadTexture() {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#b9bcc0";
  ctx.fillRect(0, 0, 512, 512);

  const rng = seededRand(42);
  for (let i = 0; i < 6500; i++) {
    const v = 165 + Math.floor(rng() * 48);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.35)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2 + rng() * 3, 2 + rng() * 3);
  }
  // Tire track subtle darkening
  const gradL = ctx.createLinearGradient(110, 0, 210, 0);
  gradL.addColorStop(0, "rgba(70,74,80,0)");
  gradL.addColorStop(0.5, "rgba(70,74,80,0.14)");
  gradL.addColorStop(1, "rgba(70,74,80,0)");
  ctx.fillStyle = gradL;
  ctx.fillRect(110, 0, 100, 512);

  const gradR = ctx.createLinearGradient(302, 0, 402, 0);
  gradR.addColorStop(0, "rgba(70,74,80,0)");
  gradR.addColorStop(0.5, "rgba(70,74,80,0.14)");
  gradR.addColorStop(1, "rgba(70,74,80,0)");
  ctx.fillStyle = gradR;
  ctx.fillRect(302, 0, 100, 512);

  // RCC slab expansion joints
  ctx.strokeStyle = "rgba(65,68,72,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 128); ctx.lineTo(512, 128);
  ctx.moveTo(0, 384); ctx.lineTo(512, 384);
  ctx.moveTo(256, 0); ctx.lineTo(256, 512);
  ctx.stroke();

  // Subtle painted edge lines + dashed center line
  ctx.fillStyle = "rgba(245, 240, 224, 0.85)";
  ctx.fillRect(20, 0, 10, 512);
  ctx.fillRect(482, 0, 10, 512);
  ctx.fillStyle = "rgba(248, 222, 146, 0.82)";
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(251, y, 10, 48);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createAsphaltTexture(withCenterDash = true) {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = "#22252b";
  ctx.fillRect(0, 0, 512, 512);

  const rng = seededRand(99);
  for (let i = 0; i < 8000; i++) {
    const v = 22 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgba(${v},${v + 1},${v + 4},0.55)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
  }
  ctx.fillStyle = "rgba(245, 245, 240, 0.8)";
  ctx.fillRect(14, 0, 9, 512);
  ctx.fillRect(489, 0, 9, 512);

  if (withCenterDash) {
    ctx.fillStyle = "rgba(250, 204, 72, 0.88)";
    for (let y = 12; y < 512; y += 92) {
      ctx.fillRect(251, y, 10, 44);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createJoggingPaverTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#8a4b38";
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 8; col++) {
      const shift = (row % 2) * 16;
      const shade = 120 + ((row * 7 + col * 13) % 28);
      ctx.fillStyle = `rgb(${shade + 22}, ${Math.floor(shade * 0.56)}, ${Math.floor(shade * 0.42)})`;
      ctx.fillRect((col * 32 + shift) % 256, row * 16 + 1, 30, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createDrainGrateTexture() {
  const [c, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = "#5c626a";
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = "#171a1f";
  for (let y = 10; y < 256; y += 22) {
    ctx.fillRect(14, y, 100, 10);
  }
  ctx.strokeStyle = "#8c939d";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 2, 120, 252);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createGroundFallbackTexture() {
  const [c, ctx] = makeCanvas(1024, 1024);
  ctx.fillStyle = "#1f2e24";
  ctx.fillRect(0, 0, 1024, 1024);
  const rng = seededRand(77);
  // Subtle farm field patchwork matching Mauje Maan satellite view
  for (let i = 0; i < 160; i++) {
    const x = rng() * 1024;
    const y = rng() * 1024;
    const w = 24 + rng() * 110;
    const h = 30 + rng() * 140;
    const g = 34 + Math.floor(rng() * 34);
    const r = Math.floor(g * (0.72 + rng() * 0.4));
    const b = Math.floor(g * 0.65);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.28 + (rng() - 0.5) * 0.12);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingFacadeTexture(baseColor, accentColor, cols = 4, rows = 5) {
  const [c, ctx] = makeCanvas(512, 512);
  const [ec, ectx] = makeCanvas(512, 512);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);
  ectx.fillStyle = "#000000";
  ectx.fillRect(0, 0, 512, 512);

  // Subtle horizontal floor slabs
  const cellW = 512 / cols;
  const cellH = 512 / rows;
  const rng = seededRand(cols * 97 + rows * 31 + baseColor.charCodeAt(1));

  // Accent vertical band
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 26, 512);
  ctx.fillRect(486, 0, 26, 512);

  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(0, y0, 512, 6);

    for (let col = 0; col < cols; col++) {
      const x0 = col * cellW;
      const wx = x0 + cellW * 0.22;
      const wy = y0 + cellH * 0.26;
      const ww = cellW * 0.56;
      const wh = cellH * 0.52;

      // Frame
      ctx.fillStyle = "#3a4048";
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

      const lit = rng() > 0.42;
      const warm = rng() > 0.25 ? "#ffd28a" : "#cce8ff";
      if (lit) {
        ctx.fillStyle = warm;
        ctx.fillRect(wx, wy, ww, wh);
        ectx.fillStyle = warm;
        ectx.fillRect(wx, wy, ww, wh);
      } else {
        ctx.fillStyle = "#222d3c";
        ctx.fillRect(wx, wy, ww, wh);
      }
      // Window muntin cross
      ctx.fillStyle = "rgba(25,30,38,0.65)";
      ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      ctx.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
      ectx.fillStyle = "#000000";
      ectx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      ectx.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);

      // Balcony railing band on alternating bays
      if (col % 2 === 1) {
        ctx.fillStyle = "rgba(35,40,48,0.55)";
        ctx.fillRect(x0 + 8, y0 + cellH - 18, cellW - 16, 4);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap };
}

export function createGateSignTexture() {
  const [c, ctx] = makeCanvas(1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#1d140a");
  grad.addColorStop(1, "#0f0b07");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Gold arch border
  ctx.strokeStyle = "#e8bc66";
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 976, 464);

  // Stylized Audambar tree arch emblem
  ctx.save();
  ctx.translate(512, 175);
  ctx.strokeStyle = "#f2cb77";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -10, 74, Math.PI, 0, false);
  ctx.moveTo(-74, -10); ctx.lineTo(-74, 58);
  ctx.moveTo(74, -10); ctx.lineTo(74, 58);
  ctx.stroke();

  // Tree trunk & branches
  ctx.beginPath();
  ctx.moveTo(-18, 56); ctx.quadraticCurveTo(0, 26, 0, -24);
  ctx.moveTo(18, 56); ctx.quadraticCurveTo(0, 26, 0, -24);
  ctx.moveTo(0, 18); ctx.quadraticCurveTo(-24, 6, -42, -16);
  ctx.moveTo(0, 14); ctx.quadraticCurveTo(26, 2, 42, -20);
  ctx.moveTo(0, -2); ctx.lineTo(-22, -40);
  ctx.moveTo(0, -4); ctx.lineTo(24, -42);
  ctx.stroke();

  ctx.fillStyle = "#f8d98f";
  for (const [lx, ly, r] of [
    [0, -54, 11], [-24, -42, 9], [24, -44, 9],
    [-42, -18, 8], [42, -20, 8], [-18, -20, 6], [20, -22, 6],
  ]) {
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Brand typography
  ctx.textAlign = "center";
  ctx.fillStyle = "#f6cf7f";
  ctx.font = "700 84px Cinzel, Georgia, serif";
  ctx.fillText("AUDAMBAR", 512, 344);

  ctx.fillStyle = "#dec188";
  ctx.font = "500 30px Inter, Arial, sans-serif";
  ctx.fillText("BEYOND LAND · A LEGACY", 512, 398);

  ctx.fillStyle = "#b59a62";
  ctx.font = "500 22px Inter, Arial, sans-serif";
  ctx.fillText("SURVEY NO. 77 · MAUJE MAAN, PUNE", 512, 444);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createPlotLabelTexture(plotNo, netSqm, status) {
  const [c, ctx] = makeCanvas(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  const bg = status === "sold"
    ? "rgba(80, 10, 14, 0.72)"
    : status === "on_hold"
      ? "rgba(82, 46, 6, 0.78)"
      : "rgba(6, 56, 42, 0.76)";
  const border = status === "sold"
    ? "#ff7582"
    : status === "on_hold"
      ? "#fcd34d"
      : "#6ee7b7";

  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 12, 232, 104, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "700 44px Inter, Arial, sans-serif";
  ctx.fillText(String(plotNo).padStart(2, "0"), 128, 62);

  ctx.fillStyle = border;
  ctx.font = "600 22px Inter, Arial, sans-serif";
  const rText = Math.round(netSqm) === 200 ? "2.R · 200m²" : `${(netSqm / 101.17).toFixed(2)}.R · ${Math.round(netSqm)}m²`;
  ctx.fillText(rText, 128, 96);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWaterNormalTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#8080ff";
  ctx.fillRect(0, 0, 256, 256);
  const rng = seededRand(123);
  for (let i = 0; i < 420; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const w = 14 + rng() * 44;
    const h = 3 + rng() * 8;
    const shade = 110 + Math.floor(rng() * 55);
    ctx.fillStyle = `rgba(${shade}, ${shade + 10}, 255, 0.25)`;
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
