
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

import { EffectComposer } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/OutputPass.js";
import { SSAOPass } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/SSAOPass.js";

const sceneElement = document.getElementById("scene");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x82b9df);
scene.fog = new THREE.FogExp2(0x91b9d1, 0.000035);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  50000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

sceneElement.appendChild(renderer.domElement);

// POSTPROCESSING

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const ssaoPass = new SSAOPass(
  scene,
  camera,
  window.innerWidth,
  window.innerHeight
);
ssaoPass.kernelRadius = 8;
ssaoPass.minDistance = 0.003;
ssaoPass.maxDistance = 0.08;
composer.addPass(ssaoPass);

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.35,
  0.5,
  0.85
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// LIGHTING

const ambient = new THREE.HemisphereLight(
  0xc9e7ff,
  0x384353,
  2.0
);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffedcf, 3.2);
sun.position.set(-500, 1000, -400);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -1200;
sun.shadow.camera.right = 1200;
sun.shadow.camera.top = 1200;
sun.shadow.camera.bottom = -1200;
sun.shadow.bias = -0.0002;
scene.add(sun);

// PROCEDURAL TEXTURES

function makeNoiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);

  for (let i = 0; i < size * size; i++) {
    const value = 100 + Math.random() * 155;
    const index = i * 4;

    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
    data[index + 3] = 255;
  }

  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat
  );

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.needsUpdate = true;

  return texture;
}

const noiseTexture = makeNoiseTexture();

function makeNormalTexture(size = 128) {
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;

      const waveX = Math.sin(x * 0.25) * 18;
      const waveY = Math.cos(y * 0.25) * 18;

      data[index] = 128 + waveX;
      data[index + 1] = 128 + waveY;
      data[index + 2] = 245;
      data[index + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(
    data,
    size,
    size,
    THREE.RGBAFormat
  );

  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;

  return texture;
}

const normalTexture = makeNormalTexture();

// SKY

const skyGeometry = new THREE.SphereGeometry(20000, 32, 16);

const skyMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: {
    topColor: { value: new THREE.Color(0x14517e) },
    bottomColor: { value: new THREE.Color(0xc9e6f4) },
    offset: { value: 100 },
    exponent: { value: 0.7 }
  },
  vertexShader: `
    varying vec3 vWorldPosition;

    void main() {
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 bottomColor;
    uniform float offset;
    uniform float exponent;

    varying vec3 vWorldPosition;

    void main() {
      float h = normalize(vWorldPosition + offset).y;
      float factor = max(pow(max(h, 0.0), exponent), 0.0);
      gl_FragColor = vec4(mix(bottomColor, topColor, factor), 1.0);
    }
  `
});

const sky = new THREE.Mesh(skyGeometry, skyMaterial);
scene.add(sky);

// TERRAIN

const terrainGeometry = new THREE.PlaneGeometry(
  12000,
  12000,
  180,
  180
);

terrainGeometry.rotateX(-Math.PI / 2);

const positions = terrainGeometry.attributes.position;

for (let i = 0; i < positions.count; i++) {
  const x = positions.getX(i);
  const z = positions.getZ(i);

  const hills =
    Math.sin(x * 0.002) * 90 +
    Math.cos(z * 0.0025) * 75 +
    Math.sin((x + z) * 0.0015) * 55;

  positions.setY(i, hills - 100);
}

terrainGeometry.computeVertexNormals();

const terrainMaterial = new THREE.MeshStandardMaterial({
  color: 0x607b61,
  map: noiseTexture,
  roughness: 0.95,
  roughnessMap: noiseTexture,
  normalMap: normalTexture,
  normalScale: new THREE.Vector2(0.25, 0.25)
});

const terrain = new THREE.Mesh(
  terrainGeometry,
  terrainMaterial
);
terrain.receiveShadow = true;
scene.add(terrain);

// MOUNTAINS

function createMountain(x, z, radius, height, color) {
  const geometry = new THREE.ConeGeometry(
    radius,
    height,
    7,
    4
  );

  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    flatShading: true
  });

  const mountain = new THREE.Mesh(geometry, material);
  mountain.position.set(x, height / 2 - 30, z);
  mountain.rotation.y = Math.random() * Math.PI;
  mountain.castShadow = true;
  mountain.receiveShadow = true;

  scene.add(mountain);
}

for (let i = 0; i < 75; i++) {
  const angle = Math.random() * Math.PI * 2;
  const distance = 1500 + Math.random() * 4500;

  createMountain(
    Math.cos(angle) * distance,
    Math.sin(angle) * distance,
    250 + Math.random() * 350,
    500 + Math.random() * 1000,
    i % 3 === 0 ? 0x7d8b91 : 0x687a80
  );
}

// WATER

const waterGeometry = new THREE.PlaneGeometry(12000, 12000);

const waterMaterial = new THREE.ShaderMaterial({
  transparent: false,
  uniforms: {
    time: { value: 0 },
    waterColor: { value: new THREE.Color(0x075b83) },
    lightColor: { value: new THREE.Color(0x65c5dc) }
  },
  vertexShader: `
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    void main() {
      vUv = uv;
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorldPosition = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: `
    uniform float time;
    uniform vec3 waterColor;
    uniform vec3 lightColor;

    varying vec2 vUv;
    varying vec3 vWorldPosition;

    void main() {
      float wave1 = sin(vUv.x * 180.0 + time * 1.2);
      float wave2 = cos(vUv.y * 150.0 - time * 0.9);

      float pattern = wave1 * wave2;
      float caustic = smoothstep(0.55, 0.95, pattern);

      vec3 color = waterColor + lightColor * caustic * 0.22;

      gl_FragColor = vec4(color, 1.0);
    }
  `
});

const water = new THREE.Mesh(waterGeometry, waterMaterial);
water.rotation.x = -Math.PI / 2;
water.position.y = -90;
scene.add(water);

// CLOUDS

const cloudMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1,
  transparent: true,
  opacity: 0.8
});

const clouds = [];

for (let i = 0; i < 65; i++) {
  const cloud = new THREE.Group();

  const pieces = 4 + Math.floor(Math.random() * 5);

  for (let j = 0; j < pieces; j++) {
    const radius = 70 + Math.random() * 100;
    const geometry = new THREE.SphereGeometry(radius, 12, 8);
    const part = new THREE.Mesh(geometry, cloudMaterial);

    part.position.set(
      (Math.random() - 0.5) * 250,
      Math.random() * 55,
      (Math.random() - 0.5) * 150
    );

    cloud.add(part);
  }

  cloud.position.set(
    (Math.random() - 0.5) * 10000,
    500 + Math.random() * 1400,
    (Math.random() - 0.5) * 10000
  );

  scene.add(cloud);
  clouds.push(cloud);
}

// GOD RAYS

const rayGroup = new THREE.Group();

const rayMaterial = new THREE.MeshBasicMaterial({
  color: 0xffe8b3,
  transparent: true,
  opacity: 0.045,
  depthWrite: false,
  side: THREE.DoubleSide
});

for (let i = 0; i < 9; i++) {
  const ray = new THREE.Mesh(
    new THREE.ConeGeometry(100 + i * 30, 1800, 12, 1, true),
    rayMaterial
  );

  ray.position.set(
    -800 + i * 170,
    800,
    -1500
  );

  ray.rotation.x = Math.PI;
  rayGroup.add(ray);
}

scene.add(rayGroup);

// AIRCRAFT

const aircraft = new THREE.Group();
scene.add(aircraft);

const darkMaterial = new THREE.MeshStandardMaterial({
  color: 0x586776,
  metalness: 0.65,
  roughness: 0.35
});

const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x163f5d,
  metalness: 0.25,
  roughness: 0.12,
  transparent: true,
  opacity: 0.7,
  clearcoat: 1
});

function createPart(geometry, material, position, rotation) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);

  if (rotation) {
    mesh.rotation.set(...rotation);
  }

  mesh.castShadow = true;
  mesh.receiveShadow = true;
  aircraft.add(mesh);

  return mesh;
}

// Fuselage
createPart(
  new THREE.CylinderGeometry(0.65, 0.85, 11, 12),
  darkMaterial,
  [0, 0, 0],
  [Math.PI / 2, 0, 0]
);

// Nose
createPart(
  new THREE.ConeGeometry(0.65, 3, 12),
  darkMaterial,
  [0, 0, -7],
  [-Math.PI / 2, 0, 0]
);

// Wings
createPart(
  new THREE.BoxGeometry(15, 0.22, 3.5),
  darkMaterial,
  [0, 0, 0.5],
  [0, 0, -0.08]
);

// Tail wings
createPart(
  new THREE.BoxGeometry(6, 0.2, 1.7),
  darkMaterial,
  [0, 0.1, 4]
);

// Vertical tail
createPart(
  new THREE.BoxGeometry(0.25, 2.5, 2.8),
  darkMaterial,
  [0, 1.2, 4]
);

// Cockpit
createPart(
  new THREE.SphereGeometry(0.85, 16, 12),
  glassMaterial,
  [0, 0.65, -2.5],
  [0, 0, 0]
);

// Engine
createPart(
  new THREE.CylinderGeometry(0.48, 0.55, 1.5, 16),
  new THREE.MeshStandardMaterial({
    color: 0x222a31,
    metalness: 0.8,
    roughness: 0.3
  }),
  [0, 0, 5],
  [Math.PI / 2, 0, 0]
);

// FRESNEL RIM LIGHT

const rimMaterial = new THREE.ShaderMaterial({
  transparent: true,
  side: THREE.BackSide,
  uniforms: {
    color: { value: new THREE.Color(0x58b9ff) },
    intensity: { value: 0.55 }
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vView;

    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vNormal = normalize(normalMatrix * normal);
      vView = normalize(-mvPosition.xyz);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    uniform vec3 color;
    uniform float intensity;
    varying vec3 vNormal;
    varying vec3 vView;

    void main() {
      float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.0);
      gl_FragColor = vec4(color, fresnel * intensity);
    }
  `
});

const rim = new THREE.Mesh(
  new THREE.SphereGeometry(0.9, 20, 12),
  rimMaterial
);
rim.scale.set(8, 2.5, 13);
aircraft.add(rim);

// AFTERBURNER

const burnerMaterial = new THREE.MeshBasicMaterial({
  color: 0x44baff,
  transparent: true,
  opacity: 0.85
});

const burner = new THREE.Mesh(
  new THREE.ConeGeometry(0.55, 3.5, 16),
  burnerMaterial
);

burner.position.set(0, 0, 7.3);
burner.rotation.x = Math.PI / 2;
aircraft.add(burner);

// CONTRAILS

const trailGeometry = new THREE.BufferGeometry();
const trailCount = 100;

const trailPositions = new Float32Array(trailCount * 3);
const trailAlpha = new Float32Array(trailCount);

for (let i = 0; i < trailCount; i++) {
  trailAlpha[i] = 1 - i / trailCount;
}

trailGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(trailPositions, 3)
);

const trailMaterial = new THREE.PointsMaterial({
  color: 0xd9f0ff,
  size: 2.5,
  transparent: true,
  opacity: 0.35,
  depthWrite: false
});

const contrails = new THREE.Points(
  trailGeometry,
  trailMaterial
);

scene.add(contrails);

// FLIGHT STATE

const flight = {
  speed: 350,
  altitude: 1200,
  throttle: 65,
  heading: 0,
  pitch: 0,
  roll: 0,
  pitchRate: 0,
  rollRate: 0,
  paused: false,
  cameraMode: "external"
};

const input = {
  x: 0,
  y: 0,
  rudder: 0
};

let controlMode = "simple";
let cameraShake = 0;
let elapsed = 0;

// HELPERS

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// JOYSTICK

const joystickArea = document.getElementById("joystickArea");
const joystickKnob = document.getElementById("joystickKnob");

let joystickPointer = null;

function updateJoystick(event) {
  const rect = joystickArea.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const dx = event.clientX - centerX;
  const dy = event.clientY - centerY;

  const maxDistance = 45;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const factor = distance > maxDistance ? maxDistance / distance : 1;

  const x = dx * factor;
  const y = dy * factor;

  joystickKnob.style.transform = `translate(${x}px, ${y}px)`;

  input.x = x / maxDistance;
  input.y = y / maxDistance;
}

joystickArea.addEventListener("pointerdown", event => {
  joystickPointer = event.pointerId;
  joystickArea.setPointerCapture(event.pointerId);
  updateJoystick(event);
});

joystickArea.addEventListener("pointermove", event => {
  if (event.pointerId === joystickPointer) {
    updateJoystick(event);
  }
});

function releaseJoystick(event) {
  if (event.pointerId !== joystickPointer) return;

  joystickPointer = null;
  input.x = 0;
  input.y = 0;
  joystickKnob.style.transform = "translate(0, 0)";
}

joystickArea.addEventListener("pointerup", releaseJoystick);
joystickArea.addEventListener("pointercancel", releaseJoystick);

// RUDDER

const rudderLeft = document.getElementById("rudderLeft");
const rudderRight = document.getElementById("rudderRight");

rudderLeft.addEventListener("pointerdown", () => {
  input.rudder = -1;
});

rudderRight.addEventListener("pointerdown", () => {
  input.rudder = 1;
});

for (const button of [rudderLeft, rudderRight]) {
  button.addEventListener("pointerup", () => {
    input.rudder = 0;
  });

  button.addEventListener("pointercancel", () => {
    input.rudder = 0;
  });

  button.addEventListener("pointerleave", () => {
    input.rudder = 0;
  });
}

// THROTTLE

const throttleLever = document.getElementById("throttleLever");

throttleLever.addEventListener("input", () => {
  flight.throttle = Number(throttleLever.value);
});

// CAMERA

function switchCamera() {
  flight.cameraMode =
    flight.cameraMode === "external" ? "cockpit" : "external";
}

document.getElementById("cameraButton").addEventListener(
  "click",
  switchCamera
);

document.getElementById("cameraToggle").addEventListener(
  "click",
  switchCamera
);

// PAUSE MENU

const pauseMenu = document.getElementById("pauseMenu");

function pauseGame() {
  flight.paused = true;
  pauseMenu.classList.remove("hidden");
  document.getElementById("flightStatus").textContent = "PAUSED";
}

function resumeGame() {
  flight.paused = false;
  pauseMenu.classList.add("hidden");
  document.getElementById("flightStatus").textContent = "IN FLIGHT";
}

document.getElementById("pauseButton").addEventListener(
  "click",
  pauseGame
);

document.getElementById("resumeButton").addEventListener(
  "click",
  resumeGame
);

document.getElementById("menuControlMode").addEventListener(
  "change",
  event => {
    controlMode = event.target.value;
  }
);

// KEYBOARD

const keys = {};

window.addEventListener("keydown", event => {
  keys[event.key.toLowerCase()] = true;

  if (event.key === "Escape") {
    flight.paused ? resumeGame() : pauseGame();
  }
});

window.addEventListener("keyup", event => {
  keys[event.key.toLowerCase()] = false;
});

// FLIGHT PHYSICS

function updateFlight(dt) {
  if (flight.paused) return;

  const speedMs = Math.max(50, flight.speed / 3.6);

  if (keys["w"]) flight.throttle += 25 * dt;
  if (keys["s"]) flight.throttle -= 25 * dt;

  flight.throttle = clamp(flight.throttle, 0, 100);
  throttleLever.value = flight.throttle;

  const targetSpeed = 180 + flight.throttle * 5.2;

  flight.speed +=
    (targetSpeed - flight.speed) * 0.12 * dt;

  flight.speed = clamp(flight.speed, 120, 720);

  const keyboardX =
    (keys["d"] ? 1 : 0) - (keys["a"] ? 1 : 0);

  const keyboardY =
    (keys["arrowdown"] ? 1 : 0) -
    (keys["arrowup"] ? 1 : 0);

  const rollInput = clamp(input.x + keyboardX, -1, 1);
  const pitchInput = clamp(input.y + keyboardY, -1, 1);

  if (controlMode === "simple") {
    flight.heading += rollInput * 55 * dt;
    flight.pitch = clamp(-pitchInput * 25, -35, 35);
    flight.roll = -rollInput * 40;
  } else {
    // COMPLEX FLIGHT CONTROL:
    // Stick nach unten = Nase hoch.
    // Stick nach oben = Nase runter.
    // Keine automatische Rückstellung.

    const complexPower = clamp(
      flight.speed / 300,
      0.65,
      1.35
    );

    flight.pitchRate +=
      pitchInput * 150 * complexPower * dt;

    flight.rollRate -=
      rollInput * 240 * complexPower * dt;

    // Trägheit und leichte aerodynamische Dämpfung
    flight.pitchRate *= Math.pow(0.94, dt * 60);
    flight.rollRate *= Math.pow(0.94, dt * 60);

    flight.pitch += flight.pitchRate * dt;
    flight.roll += flight.rollRate * dt;

    flight.pitch = clamp(flight.pitch, -85, 85);
    flight.roll = clamp(flight.roll, -180, 180);

    const bankAngle = THREE.MathUtils.degToRad(-flight.roll);

    const rawTurnRate =
      (9.81 * Math.tan(bankAngle)) / speedMs;

    const turnRate = clamp(rawTurnRate, -0.8, 0.8);

    flight.heading +=
      THREE.MathUtils.radToDeg(turnRate) * dt;

    flight.heading +=
      input.rudder * 20 * complexPower * dt;
  }

  // Keyboard rudder
  if (keys["q"]) flight.heading -= 25 * dt;
  if (keys["e"]) flight.heading += 25 * dt;

  // Altitude
  flight.altitude +=
    Math.sin(THREE.MathUtils.degToRad(flight.pitch)) *
    speedMs *
    dt;

  flight.altitude = clamp(flight.altitude, 100, 15000);

  // Aircraft position and orientation
  aircraft.position.set(
    0,
    flight.altitude,
    0
  );

  aircraft.rotation.order = "YXZ";
  aircraft.rotation.y =
    THREE.MathUtils.degToRad(flight.heading);

  aircraft.rotation.x =
    THREE.MathUtils.degToRad(-flight.pitch);

  aircraft.rotation.z =
    THREE.MathUtils.degToRad(-flight.roll);

  // Afterburner
  burner.visible = flight.throttle > 85;
  burner.scale.z = 0.8 + Math.random() * 0.4;

  // Camera shake at high speed
  cameraShake = flight.speed > 550
    ? (flight.speed - 550) / 5000
    : 0;
}

// CAMERA

function updateCamera(dt) {
  const heading = THREE.MathUtils.degToRad(flight.heading);
  const pitch = THREE.MathUtils.degToRad(flight.pitch);

  const forward = new THREE.Vector3(
    -Math.sin(heading),
    Math.sin(pitch),
    -Math.cos(heading)
  ).normalize();

  if (flight.cameraMode === "cockpit") {
    const cockpitOffset = new THREE.Vector3(0, 1.1, -2.5);
    cockpitOffset.applyQuaternion(aircraft.quaternion);

    camera.position.copy(aircraft.position).add(cockpitOffset);

    camera.lookAt(
      camera.position.clone().add(forward.multiplyScalar(500))
    );
  } else {
    const offset = new THREE.Vector3(0, 7, 24);
    offset.applyQuaternion(aircraft.quaternion);

    camera.position.copy(aircraft.position).add(offset);

    camera.lookAt(
      aircraft.position.clone().add(
        forward.multiplyScalar(80)
      )
    );
  }

  if (cameraShake > 0) {
    camera.position.x +=
      (Math.random() - 0.5) * cameraShake;

    camera.position.y +=
      (Math.random() - 0.5) * cameraShake;
  }
}

// CONTRAIL UPDATE

function updateContrails() {
  const positions = trailGeometry.attributes.position.array;

  for (let i = trailCount - 1; i > 0; i--) {
    positions[i * 3] = positions[(i - 1) * 3];
    positions[i * 3 + 1] = positions[(i - 1) * 3 + 1];
    positions[i * 3 + 2] = positions[(i - 1) * 3 + 2];
  }

  const leftWing = new THREE.Vector3(-5, 0, 1);
  leftWing.applyQuaternion(aircraft.quaternion);

  const rightWing = new THREE.Vector3(5, 0, 1);
  rightWing.applyQuaternion(aircraft.quaternion);

  leftWing.add(aircraft.position);
  rightWing.add(aircraft.position);

  positions[0] = leftWing.x;
  positions[1] = leftWing.y;
  positions[2] = leftWing.z;

  positions[3] = rightWing.x;
  positions[4] = rightWing.y;
  positions[5] = rightWing.z;

  trailGeometry.attributes.position.needsUpdate = true;

  contrails.visible = flight.speed > 420;
}

// HUD

function updateHUD() {
  document.getElementById("speed").textContent =
    Math.round(flight.speed);

  document.getElementById("altitude").textContent =
    Math.round(flight.altitude);

  document.getElementById("heading").textContent =
    String(Math.round((flight.heading % 360 + 360) % 360)).padStart(3, "0");

  document.getElementById("throttleValue").textContent =
    Math.round(flight.throttle);
}

// ANIMATION LOOP

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.04);
  elapsed += dt;

  waterMaterial.uniforms.time.value = elapsed;

  for (const cloud of clouds) {
    cloud.position.x += dt * 7;

    if (cloud.position.x > 6000) {
      cloud.position.x = -6000;
    }
  }

  updateFlight(dt);
  updateCamera(dt);
  updateContrails();
  updateHUD();

  composer.render();
}

animate();

// RESIZE

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
});

// START

document.getElementById("flightStatus").textContent = "IN FLIGHT";
