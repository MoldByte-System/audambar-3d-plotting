// Photo-matched surrounding colorful buildings (gate & river views),
// VTP Monarque luxury township + tower crane, Time Square Bridge,
// KrushnaSeema Villa, IT Park distant skyline, and night traffic light streaks.
import * as THREE from "three";
import { CORRIDOR_YAW, LANDMARK_COORDS, corridorToXZ } from "./config.js";
import { createBuildingFacadeTexture } from "./textures.js";

function makeApartment(w, d, h, baseColor, accentColor, cols = 4, rows = 5) {
  const { map, emissiveMap } = createBuildingFacadeTexture(baseColor, accentColor, cols, rows);
  const sideMat = new THREE.MeshStandardMaterial({
    map,
    emissiveMap,
    emissive: 0xffd794,
    emissiveIntensity: 0.75,
    roughness: 0.72,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x3f4652, roughness: 0.9 });
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]
  );
  mesh.position.y = h * 0.5;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const g = new THREE.Group();
  g.add(mesh);

  // Rooftop stairhead & white Sintex water tank (authentic Pune building silhouette!)
  const stair = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 2.8, d * 0.28), roofMat);
  stair.position.set(-w * 0.2, h + 1.4, -d * 0.2);
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
  );
  tank.position.set(-w * 0.2, h + 3.6, -d * 0.2);
  g.add(stair, tank);

  return { group: g, sideMat };
}

function makeUnderConstructionRCC(w, d, floors = 4) {
  const g = new THREE.Group();
  const rccMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.92 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x7c4a3a, roughness: 0.95 });
  const floorH = 3.2;

  for (let f = 0; f < floors; f++) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.28, d), rccMat);
    slab.position.y = (f + 1) * floorH;
    slab.castShadow = true;
    g.add(slab);

    // Corner + mid RCC columns
    for (const cx of [-w * 0.45, 0, w * 0.45]) {
      for (const cz of [-d * 0.45, d * 0.45]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, floorH, 0.45), rccMat);
        col.position.set(cx, f * floorH + floorH * 0.5, cz);
        g.add(col);
      }
    }
    // Partial masonry infill walls
    if (f < 2) {
      const infill = new THREE.Mesh(new THREE.BoxGeometry(w * 0.36, floorH - 0.3, 0.26), brickMat);
      infill.position.set(-w * 0.22, f * floorH + floorH * 0.5, d * 0.42);
      g.add(infill);
    }
  }
  return g;
}

export function buildSurroundings(scene, thakarCurve, mhalungeCurve) {
  const group = new THREE.Group();
  group.name = "Surroundings";
  scene.add(group);

  const facadeMats = [];
  const beaconMats = [];

  // ── A) Photo-Matched Neighbors flanking Audambar (West & East sides) ──
  // Facing Gate (image 2): Grey/white/blue apartment on West, beige/cream & yellow buildings on East
  // Facing River (image 1): Blue/white 5-story apartment on East, grey & RCC under-construction frame on West
  const neighborSpecs = [
    // East flank (near gate going toward river)
    { s: 58, t: 36, w: 18, d: 24, h: 17, col: "#dcd4c4", acc: "#6e4e3d", cols: 4, rows: 5 },
    { s: 96, t: 34, w: 16, d: 18, h: 11, col: "#e9d8b5", acc: "#b58b52", cols: 3, rows: 3 },
    { s: 132, t: 36, w: 15, d: 16, h: 12, col: "#e8e3da", acc: "#737c8c", cols: 3, rows: 3 },
    { s: 182, t: 36, w: 18, d: 22, h: 18, col: "#e4e8ee", acc: "#25496b", cols: 4, rows: 5 }, // iconic white/blue from river photo
    { s: 230, t: 38, w: 16, d: 22, h: 14, col: "#d9dfe5", acc: "#4c5866", cols: 4, rows: 4 },
    { s: 286, t: 36, w: 18, d: 18, h: 16, col: "#f0e6d2", acc: "#9c6244", cols: 4, rows: 4 },

    // West flank (near gate going toward river)
    { s: 64, t: -36, w: 20, d: 24, h: 19, col: "#e5e9ee", acc: "#485566", cols: 4, rows: 5 }, // tall grey/white from gate photo
    { s: 112, t: -38, w: 16, d: 18, h: 13, col: "#ebd2c4", acc: "#8d5846", cols: 3, rows: 4 },
    { s: 164, t: -37, w: 18, d: 20, h: 15, col: "#c7d4df", acc: "#354b60", cols: 4, rows: 4 },
    { s: 256, t: -38, w: 19, d: 24, h: 16, col: "#dfe3e7", acc: "#505761", cols: 4, rows: 5 },
    { s: 312, t: -37, w: 16, d: 18, h: 12, col: "#ede1c9", acc: "#947452", cols: 3, rows: 3 },
  ];

  for (const b of neighborSpecs) {
    const p = corridorToXZ(b.s, b.t);
    const { group: apt, sideMat } = makeApartment(b.w, b.d, b.h, b.col, b.acc, b.cols, b.rows);
    apt.position.set(p.x, 0, p.z);
    apt.rotation.y = CORRIDOR_YAW;
    group.add(apt);
    facadeMats.push(sideMat);
  }

  // Under-construction RCC frames seen directly in BOTH photos!
  const rcc1 = makeUnderConstructionRCC(17, 21, 5);
  const rp1 = corridorToXZ(212, -36);
  rcc1.position.set(rp1.x, 0, rp1.z);
  rcc1.rotation.y = CORRIDOR_YAW;
  group.add(rcc1);

  const rcc2 = makeUnderConstructionRCC(15, 22, 4);
  const rp2 = corridorToXZ(235, 62);
  rcc2.position.set(rp2.x, 0, rp2.z);
  rcc2.rotation.y = CORRIDOR_YAW;
  group.add(rcc2);

  // Small cluster of colorful residential houses clearly north of real Thakar Nagar Rd (z < -265)
  const northHouses = [
    { x: -155, z: -290, w: 18, d: 14, h: 11, col: "#e7d2b5", acc: "#8d5836" },
    { x: 18, z: -315, w: 18, d: 15, h: 12, col: "#efd3c9", acc: "#964f4c" },
    { x: 85, z: -335, w: 20, d: 16, h: 14, col: "#d5e0d4", acc: "#3f6246" },
  ];
  for (const nh of northHouses) {
    const { group: g, sideMat } = makeApartment(nh.w, nh.d, nh.h, nh.col, nh.acc, 4, 3);
    g.position.set(nh.x, 0, nh.z);
    g.rotation.y = -0.15;
    group.add(g);
    facadeMats.push(sideMat);
  }

  // ── B) VTP MONARQUE LUXURY TOWNSHIP (shifted cleanly west of Thakar Chowk Maan Rd so road never cuts podium!) ──
  const vtpGroup = new THREE.Group();
  vtpGroup.position.set(LANDMARK_COORDS.vtpMonarque.x - 108, 0, LANDMARK_COORDS.vtpMonarque.z);

  // Podium base
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(118, 9, 175),
    new THREE.MeshStandardMaterial({ color: 0x252d3d, roughness: 0.65 })
  );
  podium.position.set(0, 4.5, 0);
  vtpGroup.add(podium);

  const vtpTowers = [
    { x: -34, z: -56, w: 24, d: 28, h: 78 },
    { x: 26, z: -52, w: 24, d: 28, h: 82 },
    { x: -30, z: -4, w: 24, d: 28, h: 74 },
    { x: 28, z: 4, w: 24, d: 26, h: 86 },
    { x: -28, z: 54, w: 24, d: 26, h: 68 },
    { x: 26, z: 58, w: 24, d: 26, h: 72 },
  ];
  const crownGlowMat = new THREE.MeshBasicMaterial({ color: 0xa78bfa });
  for (const tw of vtpTowers) {
    const { group: tower, sideMat } = makeApartment(tw.w, tw.d, tw.h, "#cfd6e0", "#4b4e78", 6, 16);
    tower.position.set(tw.x, 9, tw.z);
    vtpGroup.add(tower);
    facadeMats.push(sideMat);

    // Modern architectural LED crown rim on each VTP tower
    const crown = new THREE.Mesh(new THREE.BoxGeometry(tw.w + 0.6, 0.9, tw.d + 0.6), crownGlowMat);
    crown.position.set(tw.x, 9 + tw.h + 0.45, tw.z);
    vtpGroup.add(crown);
  }

  // Tall construction tower crane matching the river photo skyline!
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.5, roughness: 0.45 });
  const craneMast = new THREE.Mesh(new THREE.BoxGeometry(2.2, 98, 2.2), craneMat);
  craneMast.position.set(28, 54, 4);
  const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(46, 1.8, 1.8), craneMat);
  craneBoom.position.set(42, 102, 4);
  const avBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
  const avBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), avBeaconMat);
  avBeacon.position.set(28, 104.5, 4);
  beaconMats.push(avBeaconMat);
  vtpGroup.add(craneMast, craneBoom, avBeacon);
  group.add(vtpGroup);

  // ── C) VTP BELAIR (SE across Mula River) & EXACT TIME SQUARE BRIDGE ──
  for (const [ox, oz, h] of [[0, 0, 44], [38, 24, 48], [-32, 30, 40]]) {
    const { group: bel, sideMat: belMat } = makeApartment(22, 22, h, "#e2e6ed", "#3d5a73", 5, 10);
    bel.position.set(LANDMARK_COORDS.vtpBelAir.x + ox, 0, LANDMARK_COORDS.vtpBelAir.z + oz);
    group.add(bel);
    facadeMats.push(belMat);
  }

  // Exact Time Square Bridge (Maan–Mhalunge Connector Bridge over Mula River)
  // Spans (421.6, -36.8) -> (528.6, 99.3) in OSM ENU coordinates (~173 m span)
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(LANDMARK_COORDS.timeSquareBridge.x, 0, LANDMARK_COORDS.timeSquareBridge.z);
  bridgeGroup.rotation.y = Math.atan2(107.0, 136.1); // exact OSM bridge bearing
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(27, 1.4, 178), bridgeMat);
  deck.position.y = 1.8;
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 178), bridgeMat);
  railL.position.set(-13.1, 3.1, 0);
  const railR = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.6, 178), bridgeMat);
  railR.position.set(13.1, 3.1, 0);
  bridgeGroup.add(deck, railL, railR);
  for (const pz of [-58, -20, 20, 58]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 4.5), bridgeMat);
    pier.position.set(0, -1.6, pz);
    bridgeGroup.add(pier);
  }
  // Procedural twin arch ribs + warm emissive bridge deck streetlamps over Mula River
  const archMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.38 });
  const bridgeLampMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffb347,
    emissiveIntensity: 2.2,
  });
  for (const side of [-12.6, 12.6]) {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side, 2.5, -72),
      new THREE.Vector3(side, 15.5, -24),
      new THREE.Vector3(side, 19.5, 0),
      new THREE.Vector3(side, 15.5, 24),
      new THREE.Vector3(side, 2.5, 72),
    ]);
    bridgeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 28, 0.72, 8, false), archMat));
    for (const lz of [-54, -27, 0, 27, 54]) {
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 6), archMat);
      lp.position.set(side, 5.6, lz);
      const lb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), bridgeLampMat);
      lb.position.set(side, 8.9, lz);
      bridgeGroup.add(lp, lb);
    }
  }
  group.add(bridgeGroup);

  // ── D) DISTANT HINJAWADI IT PARK SKYLINE (exact real-world GPS locations!) ──
  const skylineMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x1d3557,
    emissiveIntensity: 0.35,
    roughness: 0.55,
    metalness: 0.35,
  });
  const skylineClusters = [
    { cx: LANDMARK_COORDS.symbiosisSiib.x, cz: LANDMARK_COORDS.symbiosisSiib.z, n: 4, maxH: 34 },
    { cx: LANDMARK_COORDS.blueRidge.x, cz: LANDMARK_COORDS.blueRidge.z, n: 10, maxH: 76 },
    { cx: LANDMARK_COORDS.blissSchool.x, cz: LANDMARK_COORDS.blissSchool.z, n: 4, maxH: 30 },
    { cx: LANDMARK_COORDS.policeStation.x, cz: LANDMARK_COORDS.policeStation.z, n: 5, maxH: 38 },
    { cx: LANDMARK_COORDS.rubyHall.x, cz: LANDMARK_COORDS.rubyHall.z, n: 6, maxH: 48 },
    { cx: LANDMARK_COORDS.shivajiChowk.x, cz: LANDMARK_COORDS.shivajiChowk.z, n: 7, maxH: 52 },
    { cx: LANDMARK_COORDS.wiproCircle.x, cz: LANDMARK_COORDS.wiproCircle.z, n: 9, maxH: 66 },
    { cx: LANDMARK_COORDS.dmartHinjawadi.x, cz: LANDMARK_COORDS.dmartHinjawadi.z, n: 5, maxH: 40 },
    { cx: LANDMARK_COORDS.orchidHotel.x, cz: LANDMARK_COORDS.orchidHotel.z, n: 6, maxH: 58 },
  ];
  skylineClusters.forEach((cl, ci) => {
    for (let i = 0; i < cl.n; i++) {
      const ang = (i / cl.n) * Math.PI * 2 + ci;
      const dist = 35 + ((i * 29) % 140);
      const h = 24 + ((i * 19 + ci * 13) % cl.maxH);
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(28 + (i % 3) * 14, h, 26 + ((i + 1) % 3) * 12),
        skylineMat
      );
      b.position.set(cl.cx + Math.cos(ang) * dist, h * 0.5, cl.cz + Math.sin(ang) * dist);
      group.add(b);
    }
  });

  // ── E) MOVING NIGHT TRAFFIC ON THAKAR NAGAR & MHALUNGE–MAAN ROADS ──
  const vehicles = [];
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff0b8 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3b47 });
  const carGeo = new THREE.BoxGeometry(1.9, 1.1, 4.0);
  const carBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });

  function addTraffic(curve, count, speedScale) {
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const cg = new THREE.Group();
      const body = new THREE.Mesh(carGeo, carBodyMat);
      body.position.y = 0.7;
      const hl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.2), headMat);
      hl.position.set(0, 0.75, 2.05);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.3, 0.2), tailMat);
      tl.position.set(0, 0.75, -2.05);
      cg.add(body, hl, tl);
      group.add(cg);
      vehicles.push({
        group: cg,
        curve,
        u: i / count,
        speed: (0.018 + (i % 3) * 0.005) * speedScale * dir,
        laneOffset: dir * 3.6,
      });
    }
  }
  addTraffic(thakarCurve, 6, 1.0);
  addTraffic(mhalungeCurve, 10, 0.75);

  return {
    update(dt, t) {
      // Animate traffic vehicles smoothly along roads
      for (const v of vehicles) {
        v.u = (v.u + v.speed * dt + 1) % 1;
        const pos = v.curve.getPoint(v.u);
        const tan = v.curve.getTangent(v.u).normalize();
        const nx = -tan.z;
        const nz = tan.x;
        v.group.position.set(pos.x + nx * v.laneOffset, 0.14, pos.z + nz * v.laneOffset);
        const forward = v.speed >= 0 ? tan : tan.clone().negate();
        v.group.rotation.y = Math.atan2(forward.x, forward.z);
      }
      // Aviation warning red blink on VTP Monarque crane
      const on = Math.floor(t * 1.6) % 2 === 0;
      beaconMats.forEach((m) => m.color.setHex(on ? 0xff2233 : 0x450a0a));
    },
    applyMode(mode) {
      const em = mode === "night" ? 0.85 : mode === "sunset" ? 0.42 : mode === "dawn" ? 0.22 : 0.0;
      facadeMats.forEach((m) => (m.emissiveIntensity = em));
      skylineMat.emissiveIntensity = mode === "night" ? 0.48 : mode === "sunset" ? 0.22 : 0.04;
      skylineMat.color.setHex(mode === "night" ? 0x162032 : mode === "day" ? 0x8ea0b5 : 0x3b485c);
      crownGlowMat.color.setHex(mode === "night" ? 0xa78bfa : 0x64748b);
    },
  };
}
