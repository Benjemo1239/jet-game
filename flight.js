
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// ELEMENTE
const sceneElement = document.getElementById("scene");
const speedDisplay = document.getElementById("speed");
const altitudeDisplay = document.getElementById("altitude");
const throttleDisplay = document.getElementById("throttle");
const throttleValue = document.getElementById("throttleValue");
const headingDisplay = document.getElementById("heading");
const statusDisplay = document.getElementById("flightStatus");

const throttleLever = document.getElementById("throttleLever");
const controlMode = document.getElementById("controlMode");
const rudderButtons = document.getElementById("rudderButtons");
const cameraToggle = document.getElementById("cameraToggle");

const joystick = document.getElementById("joystick");
const joystickBase = document.getElementById("joystickBase");
const joystickKnob = document.getElementById("joystickKnob");

// 3D-SZENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x82b9df);
scene.fog = new THREE.Fog(0x82b9df, 180, 1100);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  3000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

sceneElement.style.position = "fixed";
sceneElement.style.inset = "0";
sceneElement.style.zIndex = "0";
sceneElement.appendChild(renderer.domElement);

// LICHT
const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
sunlight.position.set(-100, 200, -100);
scene.add(sunlight);

scene.add(new THREE.HemisphereLight(0xc9e7ff, 0x526044, 1.5));

// LANDSCHAFT
const terrainGeometry = new THREE.PlaneGeometry(1800, 1800, 100, 100);
terrainGeometry.rotateX(-Math.PI / 2);

const positions = terrainGeometry.attributes.position;

for (let i = 0; i < positions.count; i++) {
  const x = positions.getX(i);
  const z = positions.getZ(i);

  const hills =
    Math.sin(x * 0.012) * 9 +
    Math.cos(z * 0.009) * 12 +
    Math.sin((x + z) * 0.018) * 5;

  positions.setY(i, hills - 12);
}

terrainGeometry.computeVertexNormals();

const terrain = new THREE.Mesh(
  terrainGeometry,
  new THREE.MeshStandardMaterial({
    color: 0x527c48,
    roughness: 1
  })
);

terrain.position.z = -350;
scene.add(terrain);

// BERGE
const mountainMaterial = new THREE.MeshStandardMaterial({
  color: 0x71818c,
  roughness: 1
});

for (let i = 0; i < 32; i++) {
  const height = 45 + Math.random() * 100;
  const radius = 35 + Math.random() * 65;

  const mountain = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 7),
    mountainMaterial
  );

  mountain.position.set(
    (Math.random() - 0.5) * 1400,
    height / 2 - 8,
    -200 - Math.random() * 1100
  );

  scene.add(mountain);
}

// WOLKEN
const cloudMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1
});

for (let i = 0; i < 45; i++) {
  const cloud = new THREE.Group();

  for (let j = 0; j < 5; j++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(5 + Math.random() * 5, 10, 8),
      cloudMaterial
    );

    puff.position.set(
      (j - 2) * 7,
      Math.random() * 3,
      Math.random() * 5
    );

    cloud.add(puff);
  }

  cloud.position.set(
    (Math.random() - 0.5) * 1200,
    65 + Math.random() * 100,
    -Math.random() * 1200
  );

  scene.add(cloud);
}

// EIGENES 3D-JETMODELL
const aircraft = new THREE.Group();
scene.add(aircraft);

const metal = new THREE.MeshStandardMaterial({
  color: 0x89949e,
  metalness: 0.7,
  roughness: 0.35
});

const darkMetal = new THREE.MeshStandardMaterial({
  color: 0x303b47,
  metalness: 0.5,
  roughness: 0.4
});

const canopyMaterial = new THREE.MeshStandardMaterial({
  color: 0x173b55,
  metalness: 0.5,
  roughness: 0.15
});

// Rumpf
const fuselage = new THREE.Mesh(
  new THREE.CylinderGeometry(0.65, 0.9, 10, 12),
  metal
);
fuselage.rotation.x = Math.PI / 2;
aircraft.add(fuselage);

// Nase
const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.65, 3, 12),
  metal
);
nose.rotation.x = -Math.PI / 2;
nose.position.z = -6.3;
aircraft.add(nose);

// Tragflächen
const wings = new THREE.Mesh(
  new THREE.BoxGeometry(13, 0.22, 3.2),
  metal
);
wings.position.z = 0.1;
aircraft.add(wings);

// Heckflügel
const tailWings = new THREE.Mesh(
  new THREE.BoxGeometry(5, 0.18, 1.5),
  metal
);
tailWings.position.set(0, 0.1, 4);
aircraft.add(tailWings);

// Seitenleitwerk
const fin = new THREE.Mesh(
  new THREE.BoxGeometry(0.25, 2.4, 2),
  darkMetal
);
fin.position.set(0, 1.1, 3.5);
aircraft.add(fin);

// Cockpit
const canopy = new THREE.Mesh(
  new THREE.SphereGeometry(0.85, 16, 10),
  canopyMaterial
);
canopy.scale.set(0.85, 0.65, 1.9);
canopy.position.set(0, 0.72, -1.5);
aircraft.add(canopy);

// Triebwerköffnung
const engine = new THREE.Mesh(
  new THREE.CylinderGeometry(0.55, 0.7, 0.5, 16),
  darkMetal
);
engine.rotation.x = Math.PI / 2;
engine.position.z = 5.1;
aircraft.add(engine);

aircraft.position.set(0, 18, 0);

// FLUGDATEN
const flight = {
  speed: 0,
  altitude: 1000,
  throttle: 0,
  heading: 0,
  pitch: 0,
  roll: 0
};

const input = {
  x: 0,
  y: 0,
  rudder: 0
};

let joystickPointer = null;
let cameraMode = "external";

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// KAMERA UMSCHALTEN
cameraToggle.addEventListener("click", () => {
  cameraMode = cameraMode === "external" ? "cockpit" : "external";

  cameraToggle.textContent =
    cameraMode === "external"
      ? "KAMERA: AUSSENANSICHT"
      : "KAMERA: COCKPIT";
});

// STEUERUNGSMODUS
controlMode.addEventListener("change", () => {
  rudderButtons.hidden = controlMode.value !== "complex";

  input.x = 0;
  input.y = 0;
  input.rudder = 0;

  joystickKnob.style.transform = "translate(0px, 0px)";
});

// JOYSTICK
function moveJoystick(event) {
  const rect = joystickBase.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const maxDistance = rect.width * 0.29;

  const dx = event.clientX - centerX;
  const dy = event.clientY - centerY;

  const distance = Math.sqrt(dx * dx + dy * dy);
  const factor = distance > maxDistance
    ? maxDistance / distance
    : 1;

  const x = dx * factor;
  const y = dy * factor;

  input.x = x / maxDistance;
  input.y = y / maxDistance;

  joystickKnob.style.transform = `translate(${x}px, ${y}px)`;
}

joystick.addEventListener("pointerdown", event => {
  event.preventDefault();
  joystickPointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);
  moveJoystick(event);
});

joystick.addEventListener("pointermove", event => {
  if (event.pointerId !== joystickPointer) return;
  event.preventDefault();
  moveJoystick(event);
});

function releaseJoystick(event) {
  if (event.pointerId !== joystickPointer) return;

  joystickPointer = null;
  input.x = 0;
  input.y = 0;
  joystickKnob.style.transform = "translate(0px, 0px)";
}

joystick.addEventListener("pointerup", releaseJoystick);
joystick.addEventListener("pointercancel", releaseJoystick);

// RUDER
function bindRudder(id, direction) {
  const button = document.getElementById(id);

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    input.rudder = direction;
    button.setPointerCapture(event.pointerId);
  });

  const release = () => {
    input.rudder = 0;
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

bindRudder("rudderLeft", -1);
bindRudder("rudderRight", 1);

// SCHUB
throttleLever.addEventListener("input", () => {
  flight.throttle = Number(throttleLever.value);
});

// FLUGSIMULATION
let previousTime = performance.now();

function update(now) {
  const dt = Math.min((now - previousTime) / 1000, 0.05);
  previousTime = now;

  const thrust = flight.throttle * 0.13;
  const drag = flight.speed * 0.018;

  flight.speed += (thrust - drag) * dt;
  flight.speed = clamp(flight.speed, 0, 1100);

  const controlPower = clamp(flight.speed / 180, 0.15, 1);

  let pitchInput = 0;
  let rollInput = 0;
  let turnInput = 0;

  if (controlMode.value === "simple") {
    pitchInput = -input.y;
    rollInput = input.x;
    turnInput = input.x;
  } else {
    pitchInput = input.y;
    rollInput = input.x;
    turnInput = input.rudder;
  }

  flight.roll += (
    rollInput * 75 * controlPower -
    flight.roll * 2.3
  ) * dt;

  flight.roll = clamp(flight.roll, -85, 85);

  const bankTurn = controlMode.value === "simple"
    ? turnInput * 40
    : Math.sin(flight.roll * Math.PI / 180) * 55 + turnInput * 30;

  flight.heading += bankTurn * controlPower * dt;
  flight.heading = (flight.heading + 360) % 360;

  flight.pitch += (
    pitchInput * 55 -
    flight.pitch * 1.8
  ) * dt;

  flight.pitch = clamp(flight.pitch, -40, 40);

  const climb = Math.sin(flight.pitch * Math.PI / 180);
  flight.altitude += climb * flight.speed * 0.22 * dt;
  flight.altitude = clamp(flight.altitude, 0, 20000);

  // JET BEWEGEN
  aircraft.rotation.order = "YXZ";
  aircraft.rotation.y = -flight.heading * Math.PI / 180;
  aircraft.rotation.x = flight.pitch * Math.PI / 180;
  aircraft.rotation.z = -flight.roll * Math.PI / 180;

  // FLUGANZEIGE
  speedDisplay.textContent = Math.round(flight.speed);
  altitudeDisplay.textContent = Math.round(flight.altitude);
  throttleDisplay.textContent = Math.round(flight.throttle);
  throttleValue.textContent = Math.round(flight.throttle) + "%";

  headingDisplay.textContent =
    "KURS: " +
    String(Math.round(flight.heading)).padStart(3, "0") +
    "°";

  statusDisplay.textContent =
    flight.speed > 50 ? "FLIGHT ACTIVE" : "READY";

  // KAMERA
  if (cameraMode === "external") {
    const cameraOffset = new THREE.Vector3(0, 5, 17);
    cameraOffset.applyQuaternion(aircraft.quaternion);

    camera.position.copy(aircraft.position).add(cameraOffset);
    camera.lookAt(aircraft.position);
  } else {
    const cockpitPosition = new THREE.Vector3(0, 0.85, -1.5);
    cockpitPosition.applyQuaternion(aircraft.quaternion);
    camera.position.copy(aircraft.position).add(cockpitPosition);

    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyQuaternion(aircraft.quaternion);

    camera.lookAt(
      camera.position.clone().add(forward.multiplyScalar(100))
    );
  }

  renderer.render(scene, camera);
  requestAnimationFrame(update);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(update);

console.log("JET GAME 3D SYSTEM ONLINE");
