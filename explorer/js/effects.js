// High-impact 3D visual effects module:
// 1) Custom GLSL Water Shader (Mula River: multi-octave waves, Fresnel, caustics, foam)
// 2) GPU Instancing along MAIN ROADS ONLY (NOT inside plotting corridor):
//    poles + bracket arms + solar panels + LED heads + light pools + cat-eye studs + 2-tier trees
// 3) Soft glowing radial-sprite Particles (riverbank fireflies + rising temple diya motes)
// 4) Post-processing: UnrealBloomPass + custom GLSL ColorGradingPass + OutputPass
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CORNERS_XZ } from "./config.js";
import { createSoftParticleTexture } from "./textures.js";

// ── 1) Custom GLSL Water Shader ──────────────────────────────────────────────
export function createWaterShaderMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x061f38) },
    uShallowColor: { value: new THREE.Color(0x11527d) },
    uSkyColor: { value: new THREE.Color(0x3a6ea5) },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.55, 0.75).normalize() },
    uSunColor: { value: new THREE.Color(0xdceeff) },
    uNightFactor: { value: 1.0 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w1 = sin(wp.x * 0.045 + uTime * 1.15) * cos(wp.z * 0.038 + uTime * 0.85);
        float w2 = sin((wp.x - wp.z) * 0.09 - uTime * 1.5);
        float w3 = cos(wp.x * 0.025 + wp.z * 0.03 + uTime * 0.65);
        vWave = w1 * 0.5 + w2 * 0.3 + w3 * 0.2;
        wp.y += vWave * 0.1;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uNightFactor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        #include <logdepthbuf_fragment>
        vec2 p = vWorldPos.xz;
        // Multi-layer animated normal perturbation
        float r1 = sin(p.x * 0.12 + uTime * 1.3 + sin(p.y * 0.09));
        float r2 = cos(p.y * 0.15 - uTime * 1.1 + cos(p.x * 0.08));
        float r3 = sin((p.x + p.y) * 0.24 + uTime * 1.9);
        float r4 = cos((p.x - p.y) * 0.31 - uTime * 2.1);
        vec3 N = normalize(vec3((r1 + r3 * 0.45) * 0.09, 1.0, (r2 - r4 * 0.4) * 0.09));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        // Edge shallow blend + subtle shoreline foam line
        float bankDist = abs(vUv.x - 0.5) * 2.0;
        vec3 base = mix(uDeepColor, uShallowColor, smoothstep(0.4, 0.96, bankDist) * 0.72 + 0.16);
        vec3 col = mix(base, uSkyColor, clamp(fresnel * 0.74 + 0.08, 0.0, 0.8));

        // Animated caustic shimmer ribbons
        float caustic = pow(max(0.0, sin(p.x * 0.17 + r2 * 1.4 + uTime * 0.9) * cos(p.y * 0.19 - r1 * 1.3)), 4.0);
        col += uShallowColor * caustic * (0.28 + 0.15 * (1.0 - uNightFactor));

        // Specular moon / sun glint
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 72.0) * (1.25 + uNightFactor * 1.05);
        col += uSunColor * spec * 0.9;

        // Shoreline gentle animated foam + wave crest sparkle
        float shoreWave = smoothstep(0.84, 0.97, bankDist + sin(p.x * 0.2 + uTime * 1.8) * 0.04);
        float crest = smoothstep(0.55, 0.95, vWave) * 0.09;
        col += mix(vec3(0.52, 0.76, 0.95), uSunColor, 0.35) * (shoreWave * 0.28 + crest);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  return {
    material: mat,
    update(t) {
      uniforms.uTime.value = t;
    },
    applyMode(mode) {
      const cfg = {
        night: {
          deep: 0x051c33, shallow: 0x11527d, sky: 0x2d5b92,
          sunColor: 0xc2e2ff, sunDir: [-0.35, 0.55, 0.75], night: 1.0,
        },
        sunset: {
          deep: 0x242d46, shallow: 0x624c58, sky: 0xe6844b,
          sunColor: 0xffc680, sunDir: [-0.82, 0.28, 0.45], night: 0.45,
        },
        day: {
          deep: 0x0c5988, shallow: 0x2a95bf, sky: 0x8fc7eb,
          sunColor: 0xfff8e0, sunDir: [0.45, 0.75, -0.35], night: 0.0,
        },
        dawn: {
          deep: 0x193859, shallow: 0x3f7394, sky: 0xd1a0ad,
          sunColor: 0xffd6c2, sunDir: [0.78, 0.3, 0.2], night: 0.35,
        },
      }[mode] || {
        deep: 0x051c33, shallow: 0x11527d, sky: 0x2d5b92,
        sunColor: 0xc2e2ff, sunDir: [-0.35, 0.55, 0.75], night: 1.0,
      };
      uniforms.uDeepColor.value.setHex(cfg.deep);
      uniforms.uShallowColor.value.setHex(cfg.shallow);
      uniforms.uSkyColor.value.setHex(cfg.sky);
      uniforms.uSunColor.value.setHex(cfg.sunColor);
      uniforms.uSunDir.value.set(...cfg.sunDir).normalize();
      uniforms.uNightFactor.value = cfg.night;
    },
  };
}

// ── 2) GPU Instancing along MAIN ROADS ONLY (NOT inside plotting corridor) ──
export function createMainRoadInstancing(scene, roadCurvesMap, isMobile = false) {
  const group = new THREE.Group();
  group.name = "MainRoadInstancing";
  scene.add(group);

  const lampSpots = [];
  const treeSpots = [];
  const studSpots = [];

  function sampleCurves(curves, density, lampOffset, treeOffset, skipNearGate = false) {
    if (!curves || !curves.length) return;
    for (const curve of curves) {
      const len = curve.getLength();
      if (len < 60) continue;
      const spacing = isMobile ? density * 1.45 : density;
      const count = Math.max(2, Math.floor(len / spacing));
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const p = curve.getPoint(u);
        const t = curve.getTangent(u).normalize();
        const nx = -t.z;
        const nz = t.x;
        // Never intrude inside Audambar's plotting strip or entrance apron
        if (skipNearGate && Math.hypot(p.x + 65, p.z + 215) < 42) continue;
        const side = i % 2 === 0 ? 1 : -1;
        const yaw = Math.atan2(t.x, t.z);
        lampSpots.push({
          x: p.x + nx * side * lampOffset,
          z: p.z + nz * side * lampOffset,
          nx: -nx * side,
          nz: -nz * side,
          yaw,
        });
        if (i % 2 === 0) {
          treeSpots.push({
            x: p.x - nx * side * treeOffset,
            z: p.z - nz * side * treeOffset,
            scale: 0.9 + (i % 4) * 0.16,
          });
        }
      }
      // Reflective emissive cat-eye studs along arterial centerline
      const studCount = Math.min(isMobile ? 20 : 42, Math.max(3, Math.floor(len / (isMobile ? 55 : 32))));
      for (let i = 0; i < studCount; i++) {
        const u = (i + 0.5) / studCount;
        const p = curve.getPoint(u);
        if (skipNearGate && Math.hypot(p.x + 65, p.z + 215) < 28) continue;
        studSpots.push({ x: p.x, z: p.z });
      }
    }
  }

  sampleCurves(roadCurvesMap.thakarNagar, 72, 10.2, 14.2, true);
  sampleCurves(roadCurvesMap.thakarChowkMaan, 80, 13.4, 18.2, false);
  sampleCurves(roadCurvesMap.maanRd, 95, 10.5, 14.8, false);
  sampleCurves(roadCurvesMap.rajivGandhi, 100, 11.4, 15.8, false);
  sampleCurves(roadCurvesMap.joyville, 110, 8.6, 12.6, false);

  const dummy = new THREE.Object3D();

  // Instanced highway poles + curved bracket arms + solar panels + glowing LED heads + ground light pools
  if (lampSpots.length > 0) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3b475a, metalness: 0.72, roughness: 0.34 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.78, roughness: 0.18 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a8,
      emissive: 0xffb347,
      emissiveIntensity: 2.3,
      roughness: 0.2,
    });
    const poolTex = createSoftParticleTexture();
    const poolMat = new THREE.MeshBasicMaterial({
      map: poolTex,
      color: 0xffc66e,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.17, 8.6, 7), poleMat, lampSpots.length);
    const arms = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.14, 2.3), poleMat, lampSpots.length);
    const panels = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 0.08, 0.85), panelMat, lampSpots.length);
    const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.22, 1.05), bulbMat, lampSpots.length);
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(18, 18), poolMat, lampSpots.length);

    lampSpots.forEach((s, i) => {
      const armYaw = Math.atan2(s.nx, s.nz);
      dummy.position.set(s.x, 4.3, s.z);
      dummy.rotation.set(0, armYaw, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + s.nx * 1.1, 8.55, s.z + s.nz * 1.1);
      dummy.rotation.set(-0.14, armYaw, 0);
      dummy.updateMatrix();
      arms.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x, 8.95, s.z);
      dummy.rotation.set(0.28, armYaw, 0);
      dummy.updateMatrix();
      panels.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + s.nx * 2.05, 8.65, s.z + s.nz * 2.05);
      dummy.rotation.set(0, armYaw, 0);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + s.nx * 3.0, 0.42, s.z + s.nz * 3.0);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      pools.setMatrixAt(i, dummy.matrix);
    });
    group.add(poles, arms, panels, bulbs, pools);
    group.userData.bulbMat = bulbMat;
    group.userData.poolMat = poolMat;
  }

  // Instanced emissive road cat-eye studs
  if (studSpots.length > 0) {
    const studMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    const studs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.14, 0.45), studMat, studSpots.length);
    studSpots.forEach((s, i) => {
      dummy.position.set(s.x, 0.44, s.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      studs.setMatrixAt(i, dummy.matrix);
    });
    group.add(studs);
    group.userData.studMat = studMat;
  }

  // Instanced 2-tier organic roadside avenue trees outside Audambar plotting
  if (treeSpots.length > 0) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x245232, roughness: 0.88, flatShading: true });
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.38, 3.8, 6), trunkMat, treeSpots.length);
    const crownsLo = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.6, 1), crownMat, treeSpots.length);
    const crownsHi = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.9, 1), crownMat, treeSpots.length);

    treeSpots.forEach((s, i) => {
      dummy.position.set(s.x, 1.9 * s.scale, s.z);
      dummy.scale.setScalar(s.scale);
      dummy.rotation.set(0, i * 1.1, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x, 4.6 * s.scale, s.z);
      dummy.scale.set(s.scale * 1.2, s.scale * 0.84, s.scale * 1.2);
      dummy.updateMatrix();
      crownsLo.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + 0.35 * s.scale, 6.2 * s.scale, s.z - 0.25 * s.scale);
      dummy.scale.set(s.scale * 0.98, s.scale * 0.85, s.scale * 0.98);
      dummy.updateMatrix();
      crownsHi.setMatrixAt(i, dummy.matrix);
    });
    group.add(trunks, crownsLo, crownsHi);
    group.userData.crownMat = crownMat;
  }

  return {
    applyMode(mode) {
      const bm = group.userData.bulbMat;
      const pm = group.userData.poolMat;
      const sm = group.userData.studMat;
      const cm = group.userData.crownMat;
      if (bm) bm.emissiveIntensity = mode === "night" ? 2.5 : mode === "sunset" ? 1.65 : mode === "dawn" ? 0.95 : 0.0;
      if (pm) pm.opacity = mode === "night" ? 0.48 : mode === "sunset" ? 0.28 : mode === "dawn" ? 0.14 : 0.0;
      if (sm) sm.emissiveIntensity = mode === "night" ? 2.2 : mode === "sunset" ? 1.4 : mode === "dawn" ? 0.7 : 0.0;
      if (cm) cm.color.setHex(mode === "night" ? 0x1b3d28 : mode === "sunset" ? 0x3b5832 : 0x2f6e3a);
    },
  };
}

// ── 3) Ambient Soft Bokeh Particles (fireflies along river + temple diya motes) ──
export function createAmbientParticles(scene, isMobile = false) {
  const count = isMobile ? 150 : 340;
  const templeCount = isMobile ? 40 : 75;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    seeds[i] = Math.random() * Math.PI * 2;
    if (i < templeCount) {
      const ang = Math.random() * Math.PI * 2;
      const r = 1.5 + Math.random() * 14;
      positions[i * 3] = CORNERS_XZ.temple.x + Math.cos(ang) * r;
      positions[i * 3 + 1] = 2 + Math.random() * 22;
      positions[i * 3 + 2] = CORNERS_XZ.temple.z + Math.sin(ang) * r;
    } else {
      positions[i * 3] = (Math.random() - 0.5) * 1100 + 120;
      positions[i * 3 + 1] = 1.5 + Math.random() * 28;
      positions[i * 3 + 2] = (Math.random() - 0.3) * 950 + 80;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const spriteTex = createSoftParticleTexture();
  const mat = new THREE.PointsMaterial({
    map: spriteTex,
    color: 0xffd97d,
    size: isMobile ? 5.2 : 6.2,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.name = "AmbientParticles";
  scene.add(points);

  let baseOp = 0.78;
  return {
    update(dt, t) {
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        if (i < templeCount) {
          arr[idx + 1] += dt * (0.95 + (i % 4) * 0.25);
          if (arr[idx + 1] > 27) arr[idx + 1] = 2.0;
        } else {
          arr[idx + 1] += Math.sin(t * 1.15 + seeds[i]) * dt * 0.5;
          arr[idx] += Math.cos(t * 0.55 + seeds[i]) * dt * 0.4;
        }
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = baseOp * (0.86 + Math.sin(t * 2.1) * 0.14);
    },
    applyMode(mode) {
      baseOp = mode === "night" ? 0.85 : mode === "sunset" ? 0.58 : mode === "dawn" ? 0.45 : 0.16;
      mat.color.setHex(mode === "day" ? 0xfff5dc : mode === "sunset" ? 0xffcb78 : 0xffdd8c);
    },
  };
}

// ── 4) Custom GLSL Color Grading Shader ──────────────────────────────────────
const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.06 },
    uLift: { value: new THREE.Vector3(0.0, 0.0, 0.0) },
    uGain: { value: new THREE.Vector3(1.0, 1.0, 1.0) },
    uVignette: { value: 0.22 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform vec3 uLift;
    uniform vec3 uGain;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;
      // Lift & Gain color grading
      col = max(col * uGain + uLift, vec3(0.0));
      // Contrast around mid-grey
      col = (col - 0.5) * uContrast + 0.5;
      // Saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      // Soft cinematic vignette
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - smoothstep(0.35, 0.92, length(centered)) * uVignette;
      gl_FragColor = vec4(clamp(col * vig, 0.0, 1.0), tex.a);
    }
  `,
};

// ── 5) Post-processing: Bloom + Color Grading + OutputPass ───────────────────
export function createPostProcessing(renderer, scene, camera, isMobile = false) {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    isMobile ? 0.34 : 0.44,
    isMobile ? 0.4 : 0.52,
    0.72
  );
  const colorGradePass = new ShaderPass(ColorGradingShader);
  composer.addPass(bloomPass);
  composer.addPass(colorGradePass);
  composer.addPass(new OutputPass());

  return {
    composer,
    bloomPass,
    colorGradePass,
    resize(w, h) {
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    },
    applyMode(mode) {
      const cfg = {
        night: {
          strength: isMobile ? 0.36 : 0.46, radius: 0.54, threshold: 0.68,
          sat: 1.14, contrast: 1.08, lift: [-0.01, 0.0, 0.025], gain: [1.0, 0.98, 1.06], vig: 0.28,
        },
        sunset: {
          strength: isMobile ? 0.24 : 0.32, radius: 0.48, threshold: 0.76,
          sat: 1.16, contrast: 1.05, lift: [0.018, 0.004, -0.006], gain: [1.06, 0.99, 0.92], vig: 0.22,
        },
        day: {
          strength: 0.08, radius: 0.28, threshold: 0.96,
          sat: 1.08, contrast: 1.03, lift: [0.0, 0.0, 0.0], gain: [1.0, 1.0, 1.0], vig: 0.1,
        },
        dawn: {
          strength: 0.2, radius: 0.42, threshold: 0.82,
          sat: 1.08, contrast: 1.04, lift: [0.012, 0.004, 0.015], gain: [1.04, 0.98, 1.02], vig: 0.18,
        },
      }[mode] || {
        strength: 0.42, radius: 0.5, threshold: 0.72,
        sat: 1.12, contrast: 1.06, lift: [0, 0, 0.02], gain: [1, 1, 1.04], vig: 0.24,
      };
      bloomPass.strength = cfg.strength;
      bloomPass.radius = cfg.radius;
      bloomPass.threshold = cfg.threshold;
      colorGradePass.uniforms.uSaturation.value = cfg.sat;
      colorGradePass.uniforms.uContrast.value = cfg.contrast;
      colorGradePass.uniforms.uLift.value.set(...cfg.lift);
      colorGradePass.uniforms.uGain.value.set(...cfg.gain);
      colorGradePass.uniforms.uVignette.value = cfg.vig;
    },
    render() {
      composer.render();
    },
  };
}
