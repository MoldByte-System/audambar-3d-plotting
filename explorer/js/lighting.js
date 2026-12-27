// 4 cinematic lighting modes: Night (default), Sunset (Golden Hour), Day, Dawn.
// Includes gradient sky dome shader, starfield, moon/sun disc, fog & light rig.
import * as THREE from "three";

const MODE_CONFIGS = {
  night: {
    zenith: 0x050a18,
    horizon: 0x132240,
    fog: 0x0b1528,
    fogDensity: 0.00018,
    hemiSky: 0x3b5998,
    hemiGround: 0x141b26,
    hemiInt: 0.72,
    keyColor: 0x93c5fd,
    keyInt: 0.85,
    keyPos: [-280, 320, 260],
    exposure: 1.05,
    starsOpacity: 0.9,
    orbColor: 0xf1f5f9,
    orbPos: [-2800, 4200, 3800],
    orbScale: 120,
  },
  sunset: {
    zenith: 0x1e2c52,
    horizon: 0xe6844b,
    fog: 0x7a5146,
    fogDensity: 0.00022,
    hemiSky: 0xffb380,
    hemiGround: 0x3b2d26,
    hemiInt: 0.95,
    keyColor: 0xffa652,
    keyInt: 2.0,
    keyPos: [-650, 180, 380],
    exposure: 1.0,
    starsOpacity: 0.22,
    orbColor: 0xffcf7d,
    orbPos: [-4800, 2600, 2400],
    orbScale: 190,
  },
  day: {
    zenith: 0x2563a8,
    horizon: 0xc8e1f5,
    fog: 0xc2d9ed,
    fogDensity: 0.00008,
    hemiSky: 0xdbeafe,
    hemiGround: 0x6b7c5c,
    hemiInt: 1.25,
    keyColor: 0xfff8e6,
    keyInt: 2.45,
    keyPos: [380, 560, -280],
    exposure: 0.95,
    starsOpacity: 0.0,
    orbColor: 0xfff7cc,
    orbPos: [3200, 5400, -2800],
    orbScale: 140,
  },
  dawn: {
    zenith: 0x2f3b69,
    horizon: 0xd9a7a7,
    fog: 0x7c748c,
    fogDensity: 0.00018,
    hemiSky: 0xf4c6c6,
    hemiGround: 0x363e4a,
    hemiInt: 0.9,
    keyColor: 0xffd2b8,
    keyInt: 1.45,
    keyPos: [620, 170, 120],
    exposure: 1.02,
    starsOpacity: 0.35,
    orbColor: 0xffe4d0,
    orbPos: [4800, 2800, 1200],
    orbScale: 170,
  },
};

export function createLightingSystem(scene, renderer) {
  const skyUniforms = {
    topColor: { value: new THREE.Color(MODE_CONFIGS.night.zenith) },
    bottomColor: { value: new THREE.Color(MODE_CONFIGS.night.horizon) },
  };
  const skyGeo = new THREE.SphereGeometry(8400, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPosition = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        float t = pow(clamp(h, 0.0, 1.0), 0.55);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Starfield for Night / Dawn / Sunset
  const starCount = 1400;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.12 + Math.random() * 0.88);
    const r = 7400;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6eeff,
    size: 7.5,
    sizeAttenuation: true,
    transparent: true,
    opacity: MODE_CONFIGS.night.starsOpacity,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Moon / Sun Orb
  const orbMat = new THREE.MeshBasicMaterial({ color: MODE_CONFIGS.night.orbColor });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 20), orbMat);
  orb.position.set(...MODE_CONFIGS.night.orbPos);
  orb.scale.setScalar(MODE_CONFIGS.night.orbScale);
  scene.add(orb);

  // Fog
  scene.fog = new THREE.FogExp2(MODE_CONFIGS.night.fog, MODE_CONFIGS.night.fogDensity);

  // Main lights
  const hemi = new THREE.HemisphereLight(
    MODE_CONFIGS.night.hemiSky,
    MODE_CONFIGS.night.hemiGround,
    MODE_CONFIGS.night.hemiInt
  );
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(MODE_CONFIGS.night.keyColor, MODE_CONFIGS.night.keyInt);
  keyLight.position.set(...MODE_CONFIGS.night.keyPos);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 20;
  keyLight.shadow.camera.far = 1400;
  const d = 360;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  function applyMode(mode) {
    const c = MODE_CONFIGS[mode] || MODE_CONFIGS.night;
    skyUniforms.topColor.value.setHex(c.zenith);
    skyUniforms.bottomColor.value.setHex(c.horizon);
    scene.fog.color.setHex(c.fog);
    scene.fog.density = c.fogDensity;
    hemi.color.setHex(c.hemiSky);
    hemi.groundColor.setHex(c.hemiGround);
    hemi.intensity = c.hemiInt;
    keyLight.color.setHex(c.keyColor);
    keyLight.intensity = c.keyInt;
    keyLight.position.set(...c.keyPos);
    renderer.toneMappingExposure = c.exposure;
    starMat.opacity = c.starsOpacity;
    orbMat.color.setHex(c.orbColor);
    orb.position.set(...c.orbPos);
    orb.scale.setScalar(c.orbScale);
    document.documentElement.setAttribute("data-theme", mode);
  }

  return { applyMode };
}
