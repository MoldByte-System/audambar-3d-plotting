// Dynamic GPS-aligned ESRI satellite ground tiles, hills, Mula River, and roads.
import * as THREE from "three";
import {
  CORNERS_XZ,
  CORRIDOR_YAW,
  DIMENSIONS,
  GATE_CENTER,
  ORIGIN,
  SPINE_LENGTH,
  corridorToXZ,
  latLngToXZ,
} from "./config.js";
import {
  createAsphaltTexture,
  createConcreteRoadTexture,
  createGroundFallbackTexture,
  createWaterNormalTexture,
} from "./textures.js";
import { OSM_ROADS } from "./osmRoads.js";

function latLngToTile(lat, lng, z) {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

function tileBoundsLatLng(tx, ty, z) {
  const n = 2 ** z;
  const lngW = (tx / n) * 360 - 180;
  const lngE = ((tx + 1) / n) * 360 - 180;
  const latN = (Math.atan(Math.sinh(Math.PI * (1 - (2 * ty) / n))) * 180) / Math.PI;
  const latS = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (ty + 1)) / n))) * 180) / Math.PI;
  return { latN, latS, lngW, lngE };
}

function buildRibbonGeometry(points, width, y = 0.08, uScale = 1, vScale = 24) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, y, p.z)));
  const segs = Math.max(40, points.length * 14);
  const totalLen = curve.getLength();
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const p = curve.getPoint(u);
    const t = curve.getTangent(u).normalize();
    const nx = -t.z;
    const nz = t.x;
    const hw = width * 0.5;
    positions.push(p.x - nx * hw, y, p.z - nz * hw);
    positions.push(p.x + nx * hw, y, p.z + nz * hw);
    const v = (u * totalLen) / vScale;
    uvs.push(0, v * uScale);
    uvs.push(1, v * uScale);

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // Upward-facing (+Y) winding
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, curve };
}

export function buildTerrainAndRoads(scene) {
  const group = new THREE.Group();
  group.name = "TerrainAndRoads";
  scene.add(group);

  // Base vast world ground (procedural fallback visible immediately / offline)
  const fallbackTex = createGroundFallbackTexture();
  const baseGroundMat = new THREE.MeshStandardMaterial({
    map: fallbackTex,
    roughness: 0.96,
    metalness: 0.02,
  });
  const baseGround = new THREE.Mesh(new THREE.PlaneGeometry(11800, 11800), baseGroundMat);
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -2.2;
  baseGround.renderOrder = 0;
  baseGround.receiveShadow = true;
  group.add(baseGround);

  // Real-world GPS Satellite imagery layers (ESRI World Imagery, 3 LOD rings covering Hinjawadi–Maan–Balewadi)
  const satelliteGroup = new THREE.Group();
  satelliteGroup.name = "SatelliteTiles";
  group.add(satelliteGroup);

  const satMaterials = [];
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");

  const tileLayers = [
    { z: 14, radius: 3, y: -1.4, order: 1 }, // ~8 km wide regional map
    { z: 16, radius: 2, y: -0.8, order: 2 }, // ~2 km mid context
    { z: 18, radius: 1, y: -0.35, order: 3 }, // ~380 m ultra-sharp Audambar footprint
  ];

  for (const layer of tileLayers) {
    const centerTile = latLngToTile(ORIGIN.lat, ORIGIN.lng, layer.z);
    for (let dx = -layer.radius; dx <= layer.radius; dx++) {
      for (let dy = -layer.radius; dy <= layer.radius; dy++) {
        const tx = centerTile.x + dx;
        const ty = centerTile.y + dy;
        const b = tileBoundsLatLng(tx, ty, layer.z);
        const nw = latLngToXZ(b.latN, b.lngW);
        const se = latLngToXZ(b.latS, b.lngE);
        const w = Math.abs(se.x - nw.x);
        const h = Math.abs(se.z - nw.z);
        const cx = (nw.x + se.x) * 0.5;
        const cz = (nw.z + se.z) * 0.5;

        const mat = new THREE.MeshStandardMaterial({
          color: 0x3b4860, // tinted dynamically by lighting mode
          roughness: 0.94,
          metalness: 0.02,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -layer.order,
          polygonOffsetUnits: -layer.order,
        });
        satMaterials.push(mat);

        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.35, h + 0.35), mat);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(cx, layer.y, cz);
        mesh.renderOrder = layer.order;
        mesh.receiveShadow = true;
        satelliteGroup.add(mesh);

        const url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${layer.z}/${ty}/${tx}`;
        loader.load(
          url,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            mat.map = tex;
            mat.opacity = 1;
            mat.needsUpdate = true;
          },
          undefined,
          () => {
            // Silently keep procedural fallback ground if offline
          }
        );
      }
    }
  }

  // Rolling Sahyadri Hills behind Mula River (smooth rounded ridge silhouettes matching river photo)
  const hillMat = new THREE.MeshStandardMaterial({
    color: 0x1b2b27,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: false,
  });
  const hillSpecs = [
    { x: 180, z: 1120, rx: 620, h: 122, rz: 290, rot: -0.22 },
    { x: -420, z: 1240, rx: 680, h: 140, rz: 310, rot: 0.14 },
    { x: 840, z: 980, rx: 560, h: 110, rz: 280, rot: -0.32 },
    { x: -1180, z: 1120, rx: 580, h: 132, rz: 320, rot: 0.18 },
    { x: 1420, z: 760, rx: 600, h: 100, rz: 340, rot: -0.36 },
  ];
  for (const hs of hillSpecs) {
    const geo = new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const ridge =
        1 +
        0.14 * Math.sin(vx * 3.8 + hs.x * 0.01) * Math.cos(vz * 3.1 + hs.z * 0.01) +
        0.06 * Math.sin(vx * 7.5 - vz * 6.2);
      pos.setY(i, vy * ridge);
    }
    geo.computeVertexNormals();
    const hill = new THREE.Mesh(geo, hillMat);
    hill.scale.set(hs.rx, hs.h, hs.rz);
    hill.position.set(hs.x, -6, hs.z);
    hill.rotation.y = hs.rot;
    group.add(hill);
  }

  // Exact real-world OSM Mula River flowing behind Shri Datta Mandir & under Time Square Bridge
  const waterNormal = createWaterNormalTexture();
  waterNormal.repeat.set(3, 22);
  const riverPtsRaw = OSM_ROADS.mulaRiver[0] || [];
  const riverPoints = riverPtsRaw.map(([x, z]) => ({ x, z }));
  const { geo: riverGeo } = buildRibbonGeometry(riverPoints, DIMENSIONS.riverWidth, 0.16, 1, 80);
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x0b3556,
    emissive: 0x071f36,
    emissiveIntensity: 0.45,
    roughness: 0.16,
    metalness: 0.65,
    normalMap: waterNormal,
    normalScale: new THREE.Vector2(0.45, 0.45),
    side: THREE.DoubleSide,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.renderOrder = 5;
  riverMesh.receiveShadow = true;
  group.add(riverMesh);

  // Subtle green river embankment borders
  const bankMat = new THREE.MeshStandardMaterial({
    color: 0x203b2a,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  const { geo: bankGeo } = buildRibbonGeometry(riverPoints, DIMENSIONS.riverWidth + 24, 0.04, 1, 80);
  const bankMesh = new THREE.Mesh(bankGeo, bankMat);
  bankMesh.renderOrder = 4;
  group.add(bankMesh);

  // Audambar Corridor Group (local +Z = Gate->River, +X = West->East)
  // Using one shared rotation.y prevents ANY Euler mismatch on planes/curbs/roads!
  const corridorGroup = new THREE.Group();
  corridorGroup.name = "AudambarCorridor";
  corridorGroup.position.set(GATE_CENTER.x, 0, GATE_CENTER.z);
  corridorGroup.rotation.y = CORRIDOR_YAW;
  group.add(corridorGroup);

  // Prepared ground pad for Survey No. 77
  const padWidth = (DIMENSIONS.plotOffsetFromCenter + DIMENSIONS.plotDepth) * 2 + 4.5;
  const padGeo = new THREE.BoxGeometry(padWidth, 0.16, SPINE_LENGTH + 18);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1a2e22,
    roughness: 0.94,
    metalness: 0.0,
  });
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.set(0, -0.04, SPINE_LENGTH * 0.5);
  padMesh.receiveShadow = true;
  corridorGroup.add(padMesh);

  // 1) Audambar Internal Concrete Road: 20 ft (6.1 m) wide x ~434 m long
  const concreteTex = createConcreteRoadTexture();
  concreteTex.repeat.set(1, 36);
  const concreteRoadMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    roughness: 0.52,
    metalness: 0.1,
  });
  const internalRoad = new THREE.Mesh(
    new THREE.PlaneGeometry(DIMENSIONS.internalRoadWidth, SPINE_LENGTH + 14),
    concreteRoadMat
  );
  internalRoad.rotation.x = -Math.PI / 2;
  internalRoad.position.set(0, 0.145, SPINE_LENGTH * 0.5);
  internalRoad.receiveShadow = true;
  corridorGroup.add(internalRoad);

  // Road concrete edge curbs
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x9aa1aa, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, SPINE_LENGTH + 10), curbMat);
    curb.position.set(
      side * (DIMENSIONS.internalRoadWidth * 0.5 + 0.14),
      0.13,
      SPINE_LENGTH * 0.5
    );
    curb.receiveShadow = true;
    corridorGroup.add(curb);
  }

  // Apron connector extending smoothly from Grand Entrance Gate to exact Thakar Nagar Rd edge
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(12, 28), concreteRoadMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, 0.15, -9.5);
  corridorGroup.add(apron);

  // ── EXACT REAL-WORLD OSM ROAD NETWORK (pixel-aligned to ESRI satellite tiles) ──
  const thakarTex = createAsphaltTexture(true);
  const blackRoadMat = new THREE.MeshStandardMaterial({
    map: thakarTex,
    roughness: 0.62,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const roadGlowMat = new THREE.LineBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
  });
  const secondaryGlowMat = new THREE.LineBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.52,
  });

  function addOSMRoadGroup(segments, width, y, glowMat = null) {
    const curves = [];
    for (const seg of segments) {
      if (!seg || seg.length < 2) continue;
      const pts = seg.map(([x, z]) => ({ x, z }));
      const { geo, curve } = buildRibbonGeometry(pts, width, y, 1, 28);
      const mesh = new THREE.Mesh(geo, blackRoadMat);
      mesh.renderOrder = 6;
      mesh.receiveShadow = true;
      group.add(mesh);
      if (glowMat) {
        const linePts = curve
          .getPoints(Math.max(16, Math.min(80, seg.length * 2)))
          .map((p) => new THREE.Vector3(p.x, y + 0.25, p.z));
        group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePts), glowMat));
      }
      curves.push(curve);
    }
    return curves;
  }

  // Primary corridors with warm amber Night guide lines matching Google Maps routes
  const thakarCurves = addOSMRoadGroup(OSM_ROADS.thakarNagar, DIMENSIONS.mainRoadWidth, 0.34, roadGlowMat);
  const mhalungeCurves = addOSMRoadGroup(OSM_ROADS.thakarChowkMaan, DIMENSIONS.arterialRoadWidth, 0.36, roadGlowMat);
  addOSMRoadGroup(OSM_ROADS.joyville, 14.0, 0.31, secondaryGlowMat);
  addOSMRoadGroup(OSM_ROADS.maanRd, 18.0, 0.33, roadGlowMat);
  addOSMRoadGroup(OSM_ROADS.mhalungeNande, 18.0, 0.32, secondaryGlowMat);
  addOSMRoadGroup(OSM_ROADS.rajivGandhi, 20.0, 0.35, secondaryGlowMat);
  addOSMRoadGroup(OSM_ROADS.blueRidge, 14.0, 0.29, secondaryGlowMat);
  addOSMRoadGroup(OSM_ROADS.phaseRoads, 15.0, 0.28, null);

  // Pick longest continuous curves for smooth moving traffic streaks
  const thakarCurve = thakarCurves.sort((a, b) => b.getLength() - a.getLength())[0];
  const mhalungeCurve = mhalungeCurves.sort((a, b) => b.getLength() - a.getLength())[0];

  // Zebra crossing at Audambar Entrance meeting Thakar Nagar Rd
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xefefef });
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 3.6), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(i * 1.15, 0.165, -14.5);
    corridorGroup.add(stripe);
  }

  // Exact GPS Corner Survey Beacons (C1..C4)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  for (const key of ["c1", "c2", "c3", "c4"]) {
    const pt = CORNERS_XZ[key];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 8), beaconMat);
    pole.position.set(pt.x, 1.1, pt.z);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), beaconMat);
    orb.position.set(pt.x, 2.35, pt.z);
    group.add(pole, orb);
  }

  return {
    group,
    satelliteGroup,
    satMaterials,
    baseGroundMat,
    hillMat,
    riverMat,
    waterNormal,
    concreteRoadMat,
    blackRoadMat,
    roadGlowMat,
    thakarCurve,
    mhalungeCurve,
    setSatelliteVisible(visible) {
      satelliteGroup.visible = visible;
    },
    update(dt, t) {
      waterNormal.offset.x += dt * 0.035;
      waterNormal.offset.y += dt * 0.018;
      riverMat.emissiveIntensity = riverMat.userData.baseEmissive
        ? riverMat.userData.baseEmissive + Math.sin(t * 1.4) * 0.08
        : 0.72;
    },
    applyMode(mode) {
      const cfg = {
        night: {
          satColor: 0x4b5e80,
          baseColor: 0x101826,
          hillColor: 0x162430,
          riverColor: 0x0f4d7a,
          riverEmissive: 0x155e8a,
          riverEmInt: 0.78,
          roadGlowOp: 0.78,
          concreteRough: 0.42,
          blackRoadColor: 0x4a5260,
        },
        sunset: {
          satColor: 0xc8a48c,
          baseColor: 0x453a30,
          hillColor: 0x3d3632,
          riverColor: 0x5c4c52,
          riverEmissive: 0x8a4722,
          riverEmInt: 0.35,
          roadGlowOp: 0.28,
          concreteRough: 0.55,
          blackRoadColor: 0x777378,
        },
        day: {
          satColor: 0xffffff,
          baseColor: 0x4c6b45,
          hillColor: 0x496649,
          riverColor: 0x1c75a8,
          riverEmissive: 0x0d3d5a,
          riverEmInt: 0.16,
          roadGlowOp: 0.0,
          concreteRough: 0.72,
          blackRoadColor: 0xffffff,
        },
        dawn: {
          satColor: 0xb7b8cc,
          baseColor: 0x354346,
          hillColor: 0x3b4a56,
          riverColor: 0x2c5c80,
          riverEmissive: 0x2a4566,
          riverEmInt: 0.26,
          roadGlowOp: 0.2,
          concreteRough: 0.62,
          blackRoadColor: 0x9fa4b2,
        },
      }[mode];
      satMaterials.forEach((m) => m.color.setHex(cfg.satColor));
      baseGroundMat.color.setHex(cfg.baseColor);
      padMat.color.setHex(mode === "night" ? 0x16261d : mode === "sunset" ? 0x3a422c : mode === "dawn" ? 0x2e3e33 : 0x3b603d);
      hillMat.color.setHex(cfg.hillColor);
      riverMat.color.setHex(cfg.riverColor);
      riverMat.emissive.setHex(cfg.riverEmissive);
      riverMat.userData.baseEmissive = cfg.riverEmInt;
      riverMat.emissiveIntensity = cfg.riverEmInt;
      roadGlowMat.opacity = cfg.roadGlowOp;
      secondaryGlowMat.opacity = cfg.roadGlowOp * 0.65;
      concreteRoadMat.roughness = cfg.concreteRough;
      blackRoadMat.color.setHex(cfg.blackRoadColor);
    },
  };
}
