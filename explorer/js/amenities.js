// Builds all requested Audambar amenities:
// Grand Entrance Gate, Shri Datta Mandir (exact GPS), Water Supply Well,
// Solar Street Lights, CCTV poles, Drinking Water pillars, Drainage grates,
// Jogging/Walking path, Underground Electricity/Transformer, and Avenue Trees.
import * as THREE from "three";
import {
  CORNERS_XZ,
  CORRIDOR_YAW,
  DIMENSIONS,
  SPINE_LENGTH,
  corridorToXZ,
} from "./config.js";
import {
  createDrainGrateTexture,
  createGateSignTexture,
  createJoggingPaverTexture,
  createStonePBRTextures,
} from "./textures.js";

export function buildAmenities(scene) {
  const group = new THREE.Group();
  group.name = "AudambarAmenities";
  scene.add(group);

  const lampBulbs = [];
  const lampGlowDiscs = [];
  const lampLights = [];
  const cctvLeds = [];
  let flagMesh = null;
  let wellWater = null;
  let templeSanctumLight = null;
  let gateLight = null;

  // 1) GRAND ENTRANCE GATE (matching Audambar brochure monolith + boom barrier)
  const gateGroup = new THREE.Group();
  const gatePos = corridorToXZ(1.5, 0);
  gateGroup.position.set(gatePos.x, 0, gatePos.z);
  gateGroup.rotation.y = CORRIDOR_YAW;

  const gateStonePBR = createStonePBRTextures("#403a32", "#221e19", 3, 6);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: gateStonePBR.map,
    normalMap: gateStonePBR.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: gateStonePBR.roughnessMap,
    roughness: 0.85,
  });
  const warmStoneMat = new THREE.MeshStandardMaterial({ color: 0xc29e6c, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b85a,
    metalness: 0.82,
    roughness: 0.25,
    emissive: 0x6b4710,
    emissiveIntensity: 0.4,
  });

  // Left grand monolith tower with backlit logo sign
  const monolith = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8.2, 1.5), stoneMat);
  monolith.position.set(-6.8, 4.1, 0);
  monolith.castShadow = true;
  gateGroup.add(monolith);

  const signTex = createGateSignTexture();
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: 0xffdf9a,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.5), signMat);
  signFront.position.set(-6.8, 5.1, -0.78);
  signFront.rotation.y = Math.PI;
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.5), signMat);
  signBack.position.set(-6.8, 5.1, 0.78);
  gateGroup.add(signFront, signBack);

  // Right pillar & steel arch portal beam over concrete road
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(2.2, 7.6, 1.5), stoneMat);
  pillarR.position.set(5.4, 3.8, 0);
  pillarR.castShadow = true;
  gateGroup.add(pillarR);

  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(14.5, 1.35, 1.75), stoneMat);
  archBeam.position.set(-0.7, 7.8, 0);
  archBeam.castShadow = true;
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.22, 1.85), goldMat);
  goldTrim.position.set(-0.7, 8.5, 0);
  const goldTrimLow = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.16, 1.85), goldMat);
  goldTrimLow.position.set(-0.7, 7.12, 0);
  gateGroup.add(archBeam, goldTrim, goldTrimLow);

  // Security cabin + boom barrier
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 2.8), warmStoneMat);
  cabin.position.set(8.3, 1.4, 2.2);
  cabin.castShadow = true;
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.25, 3.4), stoneMat);
  cabinRoof.position.set(8.3, 2.9, 2.2);
  const cabinWin = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.0, 2.9),
    new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xffa838,
      emissiveIntensity: 0.9,
    })
  );
  cabinWin.position.set(8.3, 1.8, 2.2);
  const barrierBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), goldMat);
  barrierBase.position.set(3.8, 0.55, 1.8);
  const barrierArm = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.12, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
  );
  barrierArm.position.set(0.6, 1.05, 1.8);
  gateGroup.add(cabin, cabinRoof, cabinWin, barrierBase, barrierArm);

  gateLight = new THREE.PointLight(0xffcb74, 38, 36, 1.6);
  gateLight.position.set(-1.5, 6.2, -3.5);
  gateGroup.add(gateLight);
  group.add(gateGroup);

  // 2) SHRI DATTA MANDIR at exact GPS 18.5672683, 73.7296725
  const templeGroup = new THREE.Group();
  templeGroup.position.set(CORNERS_XZ.temple.x, 0, CORNERS_XZ.temple.z);
  templeGroup.rotation.y = CORRIDOR_YAW;

  const sandstonePBR = createStonePBRTextures("#e2b782", "#a88356", 4, 8);
  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: sandstonePBR.map,
    normalMap: sandstonePBR.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: sandstonePBR.roughnessMap,
    roughness: 0.76,
    metalness: 0.04,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xa68967,
    roughness: 0.78,
  });
  const courtyardMat = new THREE.MeshStandardMaterial({
    color: 0xb99e7d,
    roughness: 0.85,
  });

  // Courtyard terrace
  const court = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 10.2, 0.35, 24), courtyardMat);
  court.position.y = 0.17;
  court.receiveShadow = true;
  templeGroup.add(court);

  // Stepped raised plinth
  const plinth1 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.8, 10.6), plinthMat);
  plinth1.position.y = 0.7;
  const plinth2 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.6, 9.4), sandstoneMat);
  plinth2.position.y = 1.35;
  templeGroup.add(plinth1, plinth2);

  // Front steps
  for (let i = 0; i < 4; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 0.75), plinthMat);
    step.position.set(0, 0.4 + i * 0.3, -5.6 + i * 0.48);
    templeGroup.add(step);
  }

  // Sanctum (garbhagriha) walls + glowing interior doorway
  const sanctum = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 5.4), sandstoneMat);
  sanctum.position.set(0, 3.8, 1.4);
  sanctum.castShadow = true;
  templeGroup.add(sanctum);

  const glowArch = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 2.9, 0.25),
    new THREE.MeshStandardMaterial({
      color: 0xffe09c,
      emissive: 0xff9d2e,
      emissiveIntensity: 1.9,
    })
  );
  glowArch.position.set(0, 3.1, -1.35);
  templeGroup.add(glowArch);

  // Mandapa open pillars
  for (const [px, pz] of [
    [-2.5, -4.0], [2.5, -4.0], [-2.5, -2.0], [2.5, -2.0],
  ]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 4.0, 12), sandstoneMat);
    col.position.set(px, 3.6, pz);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.75), sandstoneMat);
    cap.position.set(px, 5.6, pz);
    templeGroup.add(col, cap);
  }

  // Mandapa canopy roof + stepped pyramid dome
  const mandapaRoof = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.65, 4.6), sandstoneMat);
  mandapaRoof.position.set(0, 5.9, -2.9);
  const mandapaCap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.2, 4), sandstoneMat);
  mandapaCap.position.set(0, 7.3, -2.9);
  mandapaCap.rotation.y = Math.PI / 4;
  templeGroup.add(mandapaRoof, mandapaCap);

  // Tiered Nagara Shikhara tower + gilded Kalash
  const shikharaLevels = [
    { w: 5.2, h: 1.6, y: 6.8 },
    { w: 4.3, h: 1.6, y: 8.3 },
    { w: 3.4, h: 1.5, y: 9.8 },
    { w: 2.5, h: 1.4, y: 11.2 },
    { w: 1.6, h: 1.2, y: 12.4 },
  ];
  for (const lv of shikharaLevels) {
    const tier = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.w), sandstoneMat);
    tier.position.set(0, lv.y, 1.4);
    tier.castShadow = true;
    templeGroup.add(tier);
  }
  const amalaka = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.26, 8, 16), goldMat);
  amalaka.rotation.x = Math.PI / 2;
  amalaka.position.set(0, 13.3, 1.4);
  const kalash = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.35, 12), goldMat);
  kalash.position.set(0, 14.1, 1.4);
  templeGroup.add(amalaka, kalash);

  // Saffron dhwaja flag waving at shikhara peak
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8), goldMat);
  mast.position.set(0.35, 15.6, 1.4);
  const flagGeo = new THREE.PlaneGeometry(1.7, 0.95, 6, 2);
  flagGeo.translate(0.85, 0, 0);
  flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xb83800,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.65,
    })
  );
  flagMesh.position.set(0.38, 16.4, 1.4);
  templeGroup.add(mast, flagMesh);

  // Warm uplight & sanctum light
  templeSanctumLight = new THREE.PointLight(0xffa947, 52, 42, 1.5);
  templeSanctumLight.position.set(0, 5.2, -3.5);
  templeGroup.add(templeSanctumLight);
  group.add(templeGroup);

  // 3) WATER SUPPLY WELL (near river/temple end beside Plots 41–42)
  const wellPos = corridorToXZ(SPINE_LENGTH - 24, DIMENSIONS.plotOffsetFromCenter + DIMENSIONS.plotDepth + 4.4);
  const wellGroup = new THREE.Group();
  wellGroup.position.set(wellPos.x, 0, wellPos.z);

  const masonryMat = new THREE.MeshStandardMaterial({ color: 0x6c665f, roughness: 0.9 });
  const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 1.35, 24, 1, true), masonryMat);
  outerRing.position.y = 0.68;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.35, 10, 28), masonryMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.35;
  wellWater = new THREE.Mesh(
    new THREE.CircleGeometry(3.25, 24),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.8,
    })
  );
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 0.95;

  // Overhead steel pulley frame & safety grille lines
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 });
  const archL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.6, 8), steelMat);
  archL.position.set(-3.4, 2.7, 0);
  const archR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.6, 8), steelMat);
  archR.position.set(3.4, 2.7, 0);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.16, 0.16), steelMat);
  cross.position.set(0, 4.45, 0);
  wellGroup.add(outerRing, rim, wellWater, archL, archR, cross);

  // Small overhead water tank + stand supplying plot water pillars
  const tankStand = new THREE.Mesh(new THREE.BoxGeometry(2.8, 4.2, 2.8), steelMat);
  tankStand.position.set(0, 2.1, -6.2);
  const tankBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 2.6, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.45 })
  );
  tankBody.position.set(0, 5.5, -6.2);
  wellGroup.add(tankStand, tankBody);
  group.add(wellGroup);

  // Corridor-aligned group for continuous linear strips (drains & jogging path)
  const corridorStrips = new THREE.Group();
  const gateOrigin = corridorToXZ(0, 0);
  corridorStrips.position.set(gateOrigin.x, 0, gateOrigin.z);
  corridorStrips.rotation.y = CORRIDOR_YAW;
  group.add(corridorStrips);

  // 4) DRAINAGE SYSTEM (stormwater RCC grates continuously along road edges)
  const drainTex = createDrainGrateTexture();
  drainTex.repeat.set(1, 70);
  const drainMat = new THREE.MeshStandardMaterial({ map: drainTex, roughness: 0.55, metalness: 0.5 });
  for (const side of [-1, 1]) {
    const drain = new THREE.Mesh(
      new THREE.PlaneGeometry(DIMENSIONS.drainWidth, SPINE_LENGTH + 4),
      drainMat
    );
    drain.rotation.x = -Math.PI / 2;
    drain.position.set(
      side * (DIMENSIONS.internalRoadWidth * 0.5 + 0.58),
      0.155,
      SPINE_LENGTH * 0.5
    );
    corridorStrips.add(drain);
  }

  // 5) JOGGING & WALKING PATH (terracotta interlocking pavers along both edges)
  const jogTex = createJoggingPaverTexture();
  jogTex.repeat.set(1, 88);
  const jogMat = new THREE.MeshStandardMaterial({ map: jogTex, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(DIMENSIONS.joggingPathWidth, SPINE_LENGTH - 6),
      jogMat
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(side * 4.35, 0.148, SPINE_LENGTH * 0.5 + 2);
    path.receiveShadow = true;
    corridorStrips.add(path);
  }

  // 6) SOLAR STREET LIGHTS + POOLED NIGHT GLOW
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 });
  const glowDiscTex = (() => {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, "rgba(255, 214, 130, 0.52)");
    g.addColorStop(0.5, "rgba(255, 186, 86, 0.18)");
    g.addColorStop(1, "rgba(255, 186, 86, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    return t;
  })();

  const numLamps = 16;
  for (let i = 0; i < numLamps; i++) {
    const s = 18 + i * ((SPINE_LENGTH - 32) / (numLamps - 1));
    const side = i % 2 === 0 ? -1 : 1;
    const p = corridorToXZ(s, side * 3.7);
    const lampGroup = new THREE.Group();
    lampGroup.position.set(p.x, 0, p.z);
    lampGroup.rotation.y = CORRIDOR_YAW;

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 7.2, 8), poleMat);
    pole.position.y = 3.6;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.12), poleMat);
    arm.position.set(-side * 0.78, 7.1, 0);
    const solarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.06, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.7, roughness: 0.2 })
    );
    solarPanel.position.set(0, 7.4, 0);
    solarPanel.rotation.x = 0.25;

    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe4a0 });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.34), bulbMat);
    bulb.position.set(-side * 1.48, 7.0, 0);
    lampBulbs.push(bulbMat);

    // Light pool projected flat on concrete road
    const discMat = new THREE.MeshBasicMaterial({
      map: glowDiscTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.9,
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(-side * 2.2, 0.175, 0);
    lampGlowDiscs.push(discMat);

    lampGroup.add(pole, arm, solarPanel, bulb, disc);
    // Add a few real point lights evenly spaced for specular road sheen without hurting FPS
    if (i % 4 === 0) {
      const pl = new THREE.PointLight(0xffcb78, 22, 34, 1.8);
      pl.position.set(-side * 1.6, 6.4, 0);
      lampLights.push(pl);
      lampGroup.add(pl);
    }
    group.add(lampGroup);
  }

  // 7) DRINKING WATER CONNECTION PILLARS (matching brochure)
  const pillarBodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const pillarBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a13b, metalness: 0.85, roughness: 0.28 });
  for (let i = 0; i < 10; i++) {
    const s = 34 + i * 38;
    for (const side of [-1, 1]) {
      const p = corridorToXZ(s, side * 5.05);
      const wg = new THREE.Group();
      wg.position.set(p.x, 0, p.z);
      wg.rotation.y = CORRIDOR_YAW;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.42), pillarBodyMat);
      body.position.y = 0.58;
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.26, 0.34), pillarBlueMat);
      plaque.position.y = 0.92;
      const tap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), brassMat);
      tap.position.set(-side * 0.26, 0.58, 0);
      wg.add(body, plaque, tap);
      group.add(wg);
    }
  }

  // 8) CCTV SECURITY POLES (gate, midpoint, temple/river end)
  const camBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  for (const [s, side] of [
    [10, 1],
    [SPINE_LENGTH * 0.35, -1],
    [SPINE_LENGTH * 0.68, 1],
    [SPINE_LENGTH - 14, -1],
  ]) {
    const p = corridorToXZ(s, side * 4.95);
    const cg = new THREE.Group();
    cg.position.set(p.x, 0, p.z);
    cg.rotation.y = CORRIDOR_YAW;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.2, 8), poleMat);
    pole.position.y = 2.6;
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.52), camBodyMat);
    cam.position.set(-side * 0.24, 5.15, 0.15);
    cam.rotation.x = 0.3;
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), ledMat);
    led.position.set(-side * 0.24, 5.22, 0.42);
    cctvLeds.push(ledMat);
    cg.add(pole, cam, led);
    group.add(cg);
  }

  // 9) UNDERGROUND ELECTRICITY & TRANSFORMER BOX (near entrance West pocket)
  const txPos = corridorToXZ(14, -(DIMENSIONS.plotOffsetFromCenter + DIMENSIONS.plotDepth + 4.2));
  const txGroup = new THREE.Group();
  txGroup.position.set(txPos.x, 0, txPos.z);
  txGroup.rotation.y = CORRIDOR_YAW;

  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 6.2), plinthMat);
  pad.position.y = 0.18;
  const txBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.3, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.55 })
  );
  txBody.position.set(-0.5, 1.5, 0);
  const feeder = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.85, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 })
  );
  feeder.position.set(1.5, 1.28, -0.6);
  const hazardStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.64, 0.24, 1.84),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
  );
  hazardStrip.position.set(-0.5, 2.25, 0);
  txGroup.add(pad, txBody, feeder, hazardStrip);
  // Subtle insulator bushings
  for (let b = -1; b <= 1; b++) {
    const bush = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.35 })
    );
    bush.position.set(-0.5 + b * 0.55, 2.9, 0);
    txGroup.add(bush);
  }
  group.add(txGroup);

  // 10) INSTANCED AVENUE TREES + LONE BIG BANYAN TREE AT RIVER END (matching site photo!)
  const treePositions = [];
  for (let i = 0; i < 24; i++) {
    const s = 14 + i * ((SPINE_LENGTH - 24) / 23);
    treePositions.push({ p: corridorToXZ(s, -4.95), sc: 0.85 + (i % 3) * 0.16 });
    treePositions.push({ p: corridorToXZ(s, 4.95), sc: 0.82 + ((i + 1) % 3) * 0.16 });
  }
  // Riverside green buffer trees
  for (let i = -4; i <= 4; i++) {
    treePositions.push({ p: corridorToXZ(SPINE_LENGTH + 14 + Math.abs(i) * 2, i * 11), sc: 1.25 + (Math.abs(i) % 2) * 0.4 });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 3.0, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });
  const crownGeo = new THREE.DodecahedronGeometry(2.1, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x254f30, roughness: 0.88, flatShading: true });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  const dummy = new THREE.Object3D();
  treePositions.forEach((tp, idx) => {
    dummy.position.set(tp.p.x, 1.5 * tp.sc, tp.p.z);
    dummy.scale.set(tp.sc, tp.sc, tp.sc);
    dummy.rotation.y = idx * 1.3;
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.p.x, 3.8 * tp.sc, tp.p.z);
    dummy.scale.set(tp.sc * 1.12, tp.sc * 0.9, tp.sc * 1.12);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx, dummy.matrix);
  });
  trunks.castShadow = true;
  crowns.castShadow = true;
  group.add(trunks, crowns);

  // Iconic large Banyan tree straight ahead at road end (matching river-facing photo!)
  const banyanPos = corridorToXZ(SPINE_LENGTH + 12, -3.5);
  const banyanTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.45, 5.2, 10), trunkMat);
  banyanTrunk.position.set(banyanPos.x, 2.6, banyanPos.z);
  const banyanCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(7.6, 1), crownMat);
  banyanCrown.scale.set(1.25, 0.82, 1.18);
  banyanCrown.position.set(banyanPos.x, 7.6, banyanPos.z);
  banyanCrown.castShadow = true;
  group.add(banyanTrunk, banyanCrown);

  return {
    wellPos,
    txPos,
    update(dt, t) {
      // Gentle waving temple saffron flag
      if (flagMesh) {
        const pos = flagMesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          pos.setZ(i, Math.sin(t * 4.2 - x * 2.4) * 0.14 * (x / 1.7));
        }
        pos.needsUpdate = true;
      }
      // Subtle CCTV red LED blink
      const blinkOn = Math.floor(t * 2) % 2 === 0;
      cctvLeds.forEach((m) => m.color.setHex(blinkOn ? 0xff2b2b : 0x440b0b));
      // Shimmer well water
      if (wellWater) wellWater.material.emissiveIntensity = 0.45 + Math.sin(t * 2) * 0.12;
    },
    applyMode(mode) {
      const lightsOn = mode === "night" ? 1.0 : mode === "sunset" ? 0.55 : mode === "dawn" ? 0.35 : 0.0;
      lampBulbs.forEach((m) => m.color.setHex(lightsOn > 0.2 ? 0xffe4a0 : 0xd0d7e2));
      lampGlowDiscs.forEach((m) => (m.opacity = lightsOn * 0.85));
      lampLights.forEach((l) => (l.intensity = lightsOn * 24));
      if (templeSanctumLight) templeSanctumLight.intensity = 10 + lightsOn * 46;
      if (gateLight) gateLight.intensity = 8 + lightsOn * 32;
      signMat.emissiveIntensity = 0.15 + lightsOn * 0.78;
      crownMat.color.setHex(mode === "night" ? 0x1e3f2d : mode === "sunset" ? 0x3b5832 : 0x2f6e3a);
    },
  };
}
