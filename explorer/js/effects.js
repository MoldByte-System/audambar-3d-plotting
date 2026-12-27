// High-impact 3D visual effects module:
// 1) Custom GLSL Water Shader (Mula River)
// 2) GPU Instancing along MAIN ROADS only (street lights + avenue trees)
// 3) Ambient Particles (riverbank fireflies / temple diya motes)
// 4) Post-processing: UnrealBloomPass + OutputPass (mode-aware bloom & color grading)
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { CORNERS_XZ } from "./config.js";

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
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w1 = sin(wp.x * 0.045 + uTime * 1.15) * cos(wp.z * 0.038 + uTime * 0.85);
        float w2 = sin((wp.x - wp.z) * 0.09 - uTime * 1.5);
        vWave = (w1 * 0.65 + w2 * 0.35);
        wp.y += vWave * 0.08;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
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
        vec2 p = vWorldPos.xz;
        // Multi-layer animated normal perturbation
        float r1 = sin(p.x * 0.12 + uTime * 1.3 + sin(p.y * 0.09));
        float r2 = cos(p.y * 0.15 - uTime * 1.1 + cos(p.x * 0.08));
        float r3 = sin((p.x + p.y) * 0.22 + uTime * 1.8);
        vec3 N = normalize(vec3((r1 + r3 * 0.4) * 0.08, 1.0, (r2 - r3 * 0.4) * 0.08));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

        // Edge shallow blend based on ribbon UV across width (0..1)
        float bankDist = abs(vUv.x - 0.5) * 2.0;
        vec3 base = mix(uDeepColor, uShallowColor, smoothstep(0.45, 0.98, bankDist) * 0.65 + 0.18);
        vec3 col = mix(base, uSkyColor, clamp(fresnel * 0.72 + 0.08, 0.0, 0.78));

        // Specular moon / sun glint
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 64.0) * (1.2 + uNightFactor * 0.9);
        col += uSunColor * spec * 0.85;

        // Subtle animated foam / highlight crest
        float crest = smoothstep(0.55, 0.95, vWave) * 0.08;
        col += vec3(0.45, 0.72, 0.95) * crest;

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
          deep: 0x061f38, shallow: 0x104a73, sky: 0x2c568a,
          sunColor: 0xbfdfff, sunDir: [-0.35, 0.55, 0.75], night: 1.0,
        },
        sunset: {
          deep: 0x283044, shallow: 0x5c4752, sky: 0xd97d4c,
          sunColor: 0xffc07a, sunDir: [-0.82, 0.28, 0.45], night: 0.4,
        },
        day: {
          deep: 0x0e5d8c, shallow: 0x2890b8, sky: 0x8ec5e8,
          sunColor: 0xfff8e0, sunDir: [0.45, 0.75, -0.35], night: 0.0,
        },
        dawn: {
          deep: 0x1b3b5c, shallow: 0x3b6f8f, sky: 0xc99ca8,
          sunColor: 0xffd6c2, sunDir: [0.78, 0.3, 0.2], night: 0.3,
        },
      }[mode] || {
        deep: 0x061f38, shallow: 0x104a73, sky: 0x2c568a,
        sunColor: 0xbfdfff, sunDir: [-0.35, 0.55, 0.75], night: 1.0,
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
export function createMainRoadInstancing(scene, thakarCurve, mhalungeCurve) {
  const group = new THREE.Group();
  group.name = "MainRoadInstancing";
  scene.add(group);

  const lampSpots = [];
  const treeSpots = [];

  function sampleRoad(curve, count, lampOffset, treeOffset, skipNearGate = false) {
    if (!curve) return;
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count;
      const p = curve.getPoint(u);
      const t = curve.getTangent(u).normalize();
      const nx = -t.z;
      const nz = t.x;
      // Keep Audambar's entrance apron clear
      if (skipNearGate && Math.hypot(p.x + 65, p.z + 215) < 34) continue;

      const side = i % 2 === 0 ? 1 : -1;
      lampSpots.push({
        x: p.x + nx * side * lampOffset,
        z: p.z + nz * side * lampOffset,
        yaw: Math.atan2(t.x, t.z),
      });
      if (i % 2 === 0) {
        treeSpots.push({
          x: p.x - nx * side * treeOffset,
          z: p.z - nz * side * treeOffset,
          scale: 0.9 + (i % 4) * 0.16,
        });
      }
    }
  }

  sampleRoad(thakarCurve, 30, 10.2, 13.8, true);
  sampleRoad(mhalungeCurve, 28, 13.4, 17.6, false);

  // Instanced highway poles
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x3b475a,
    metalness: 0.72,
    roughness: 0.34,
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffb84d,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 8.4, 7);
  const bulbGeo = new THREE.BoxGeometry(1.1, 0.22, 0.48);

  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampSpots.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampSpots.length);

  const dummy = new THREE.Object3D();
  lampSpots.forEach((s, i) => {
    dummy.position.set(s.x, 4.2, s.z);
    dummy.rotation.set(0, s.yaw, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, 8.45, s.z);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  group.add(poles, bulbs);

  // Instanced roadside trees outside Audambar plotting
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x245232, roughness: 0.88, flatShading: true });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.38, 3.6, 6), trunkMat, treeSpots.length);
  const crowns = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.6, 1), crownMat, treeSpots.length);

  treeSpots.forEach((s, i) => {
    dummy.position.set(s.x, 1.8 * s.scale, s.z);
    dummy.scale.setScalar(s.scale);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(s.x, 4.8 * s.scale, s.z);
    dummy.scale.set(s.scale * 1.15, s.scale * 0.92, s.scale * 1.15);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
  });
  group.add(trunks, crowns);

  return {
    applyMode(mode) {
      bulbMat.emissiveIntensity = mode === "night" ? 2.4 : mode === "sunset" ? 1.1 : mode === "dawn" ? 0.6 : 0.0;
      crownMat.color.setHex(mode === "night" ? 0x1b3d28 : mode === "sunset" ? 0x3b5832 : 0x2f6e3a);
    },
  };
}

// ── 3) Ambient Particles (fireflies along river + warm motes at Shri Datta Mandir) ──
export function createAmbientParticles(scene) {
  const count = 260;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    seeds[i] = Math.random() * Math.PI * 2;
    if (i < 60) {
      // Rising warm diya / incense motes around Shri Datta Mandir
      const ang = Math.random() * Math.PI * 2;
      const r = 2 + Math.random() * 14;
      positions[i * 3] = CORNERS_XZ.temple.x + Math.cos(ang) * r;
      positions[i * 3 + 1] = 2 + Math.random() * 20;
      positions[i * 3 + 2] = CORNERS_XZ.temple.z + Math.sin(ang) * r;
    } else {
      // Soft fireflies drifting near Mula River & Audambar greenery
      positions[i * 3] = (Math.random() - 0.5) * 900 + 80;
      positions[i * 3 + 1] = 1.5 + Math.random() * 26;
      positions[i * 3 + 2] = (Math.random() - 0.3) * 850 + 60;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xffd97d,
    size: 2.8,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.name = "AmbientParticles";
  scene.add(points);

  return {
    update(dt, t) {
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        if (i < 60) {
          arr[idx + 1] += dt * (0.9 + (i % 4) * 0.25);
          if (arr[idx + 1] > 26) arr[idx + 1] = 2.0;
        } else {
          arr[idx + 1] += Math.sin(t * 1.1 + seeds[i]) * dt * 0.45;
          arr[idx] += Math.cos(t * 0.5 + seeds[i]) * dt * 0.35;
        }
      }
      geo.attributes.position.needsUpdate = true;
    },
    applyMode(mode) {
      mat.opacity = mode === "night" ? 0.78 : mode === "sunset" ? 0.48 : mode === "dawn" ? 0.4 : 0.14;
      mat.color.setHex(mode === "day" ? 0xfff3d4 : 0xffd97d);
    },
  };
}

// ── 4) Post-processing: Bloom + Color Grading (OutputPass) ───────────────────
export function createPostProcessing(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.42, // subtle cinematic strength
    0.52, // soft radius
    0.72 // threshold so only emissive lights, signage, temple & plots bloom
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  return {
    composer,
    bloomPass,
    resize(w, h) {
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    },
    applyMode(mode) {
      const cfg = {
        night: { strength: 0.45, radius: 0.55, threshold: 0.68 },
        sunset: { strength: 0.26, radius: 0.45, threshold: 0.82 },
        day: { strength: 0.1, radius: 0.3, threshold: 0.96 },
        dawn: { strength: 0.22, radius: 0.4, threshold: 0.84 },
      }[mode] || { strength: 0.45, radius: 0.55, threshold: 0.68 };
      bloomPass.strength = cfg.strength;
      bloomPass.radius = cfg.radius;
      bloomPass.threshold = cfg.threshold;
    },
    render() {
      composer.render();
    },
  };
}
