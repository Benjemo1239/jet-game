
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// ==========================================
// JET GAME - 3D FLIGHT PROTOTYPE
// ==========================================

const game = document.getElementById("game");

const speedDisplay = document.getElementById("speed");
const altitudeDisplay = document.getElementById("altitude");
const throttleDisplay = document.getElementById("throttle");
const throttleValue = document.getElementById("throttleValue");
const headingDisplay = document.getElementById("heading");
const statusDisplay = document.getElementById("flightStatus");

const throttleLever = document.getElementById("throttleLever");
const controlMode = document.getElementById("controlMode");
const rudderButtons = document.getElementById("rudderButtons");

const joystick = document.getElementById("joystick");
const joystickBase = document.getElementById("joystickBase");
const joystickKnob = document.getElementById("joystickKnob");

// ==========================================
// FLUGZUSTAND
// ==========================================

const flight = {
  speed: 0,
  altitude: 1000,
  throttle: 0,
  heading: 0,
  pitch: 0,
  roll: 0,
  verticalSpeed: 0,
  x: 0,
  z: 0
};

const input = {
  x: 0,
  y: 0,
  rudder: 0
};

let joystickPointer = null;
let cameraMode = "outside";

// ==========================================
// THREE.JS GRUNDLAGEN
// ==========================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87bce0);
scene.fog = new THREE.Fog(0x87bce0, 900, 4200);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  8000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.domElement.style.position = "absolute";
renderer.domElement.style.inset = "0";
renderer.domElement.style.width = "100%";
renderer.domElement.style.height = "100%";
renderer.domElement.style.zIndex = "1";

game.prepend(renderer.domElement);

// Alte Platzhalter ausblenden
document.getElementById("sky").style.display = "none";
document.getElementById("aircraft").style.display = "none";
document.querySelector(".horizon").style.display = "none";

// ==========================================
// LICHT
// ==========================================

const hemisphereLight = new THREE.HemisphereLight(
  0xd8efff,
  0x526047,
  2.0
);

scene.add(hemisphereLight);

const sun = new THREE.DirectionalLight(0xfff0d5, 2.5);
sun.position.set(-500, 1000, -300);
scene.add(sun);

// ==========================================
// LANDSCHAFT
// ==========================================

function createTerrain() {
  const geometry = new THREE.PlaneGeometry(
    6000,
    6000,
    180,
    180
  );

  const positions = geometry.attributes.position;
  const colors = [];

  const green = new THREE.Color(0x537b48);
  const darkGreen = new THREE.Color(0x344c35);
  const rock = new THREE.Color(0x85877e);
  const snow = new THREE.Color(0xe4edf0);

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);

    const hills =
      Math.sin(x * 0.002) * 55 +
      Math.cos(y * 0.0025) * 45 +
      Math.sin((x + y) * 0.0015) * 35;

    const mountains =
      Math.pow(
        Math.max(0, Math.sin(x * 0.001 + y * 0.0007)),
        2
      ) * 150;

    const height = Math.max(0, hills + mountains);

    positions.setZ(i, height);

    const color = new THREE.Color();

    if (height > 180) {
      color.copy(snow);
    } else if (height > 100) {
      color.copy(rock);
    } else if (height > 50) {
      color.copy(green);
    } else {
      color.copy(darkGreen);
    }

    colors.push(color.r, color.g, color.b);
  }

  geometry.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(colors, 3)
  );

  geometry.computeVertexNormals();
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1
  });

  const terrain = new THREE.Mesh(geometry, material);
  terrain.position.y = -10;
  terrain.receiveShadow = true;

  scene.add(terrain);
}

createTerrain();

// ==========================================
// WOLKEN
// ==========================================

function createCloud(x, y, z, scale) {
  const cloud = new THREE.Group();

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1
  });

  for (let i = 0; i < 5; i++) {
    const size = 25 + Math.random() * 20;

    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(size, 10, 8),
      material
    );

    puff.position.set(
      (Math.random() - 0.5) * 90,
      Math.random() * 15,
      (Math.random() - 0.5) * 60
    );

    cloud.add(puff);
  }

  cloud.position.set(x, y, z);
  cloud.scale.setScalar(scale);

  scene.add(cloud);
}

for (let i = 0; i < 35; i++) {
  createCloud(
    (Math.random() - 0.5) * 4500,
    180 + Math.random() * 180,
    (Math.random() - 0.5) * 4500,
    0.7 + Math.random() * 1.3
  );
}

// ==========================================
// MIG-21 MODELL
// ==========================================

const jet = new THREE.Group();
scene.add(jet);

const aircraftMaterial = new THREE.MeshStandardMaterial({
  color: 0x7d8588,
  metalness: 0.65,
  roughness: 0.42
});

const darkMaterial = new THREE.MeshStandardMaterial({
  color: 0x26323b,
  metalness: 0.5,
  roughness: 0.5
});

const canopyMaterial = new THREE.MeshStandardMaterial({
  color: 0x183e58,
  metalness: 0.7,
  roughness: 0.18
});

// Rumpf
const fuselage = new THREE.Mesh(
  new THREE.CylinderGeometry(0.35, 0.48, 7.5, 16),
  aircraftMaterial
);

fuselage.rotation.x = -Math.PI / 2;
jet.add(fuselage);

// Bug
const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.35, 2.0, 16),
  aircraftMaterial
);

nose.rotation.x = -Math.PI / 2;
nose.position.z = -4.7;
jet.add(nose);

// Tragflächen
const wings = new THREE.Mesh(
  new THREE.BoxGeometry(7.5, 0.16, 2.1),
  aircraftMaterial
);

wings.position.z = -0.5;
jet.add(wings);

// Heckflügel
const tailWings = new THREE.Mesh(
  new THREE.BoxGeometry(3.2, 0.13, 1.0),
  aircraftMaterial
);

tailWings.position.z = 2.7;
jet.add(tailWings);

// Seitenleitwerk
const tailFin = new THREE.Mesh(
  new THREE.BoxGeometry(0.16, 1.5, 1.4),
  aircraftMaterial
);

tailFin.position.set(0, 0.7, 2.5);
jet.add(tailFin);

// Cockpit
const canopy = new THREE.Mesh(
  new THREE.SphereGeometry(0.58, 16, 12),
  canopyMaterial
);

canopy.scale.set(0.85, 0.65, 1.9);
canopy.position.set(0, 0.48, -1.0);
jet.add(canopy);

// Triebwerksauslass
const exhaust = new THREE.Mesh(
  new THREE.CylinderGeometry(0.3, 0.4, 0.8, 16),
  darkMaterial
);

exhaust.rotation.x = -Math.PI / 2;
exhaust.position.z = 4;
jet.add(exhaust);

// Cockpit-Innenraum
const cockpitInterior = new THREE.Mesh(
  new THREE.BoxGeometry(0.7, 0.35, 0.7),
  darkMaterial
);

cockpitInterior.position.set(0, 0.35, -0.8);
jet.add(cockpitInterior);

// ==========================================
// KAMERA
// ==========================================

const cameraButton = document.createElement("button");

cameraButton.textContent = "KAMERA: AUSSEN";

Object.assign(cameraButton.style, {
  position: "absolute",
  top: "132px",
  right: "12px",
  zIndex: "15",
  padding: "11px 14px",
  border: "1px solid rgba(255,255,255,.5)",
  borderRadius: "8px",
  background: "rgba(5,12,22,.85)",
  color: "white",
  fontSize: "11px",
  fontWeight: "bold"
});

game.appendChild(cameraButton);

cameraButton.addEventListener("click", () => {
  cameraMode = cameraMode === "outside"
    ? "cockpit"
    : "outside";

  cameraButton.textContent =
    cameraMode === "outside"
      ? "KAMERA: AUSSEN"
      : "KAMERA: COCKPIT";
});

const cameraTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();

function updateCamera(dt) {
  if (cameraMode === "outside") {
    const desiredPosition = jet.localToWorld(
      new THREE.Vector3(0, 4.5, 13)
    );

    cameraPosition.lerp(desiredPosition, 1 - Math.exp(-4 * dt));
    camera.position.copy(cameraPosition);

    const lookTarget = jet.localToWorld(
      new THREE.Vector3(0, 0, -15)
    );

    camera.lookAt(lookTarget);
  } else {
    const cockpitPosition = jet.localToWorld(
      new THREE.Vector3(0, 0.85, -1.0)
    );

    camera.position.copy(cockpitPosition);

    const lookTarget = jet.localToWorld(
      new THREE.Vector3(0, 0.8, -100)
    );

    camera.lookAt(lookTarget);
  }
}

// ==========================================
// JOYSTICK
// ==========================================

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

  joystickKnob.style.transform =
    `translate(${x}px, ${y}px)`;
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
joystick.addEventListener("lostpointercapture", releaseJoystick);

// ==========================================
// RUDER
// ==========================================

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

// ==========================================
// STEUERUNGSMODUS
// ==========================================

controlMode.addEventListener("change", () => {
  rudderButtons.hidden = controlMode.value !== "complex";

  input.x = 0;
  input.y = 0;
  input.rudder = 0;

  joystickKnob.style.transform = "translate(0px, 0px)";
});

// ==========================================
// SCHUB
// ==========================================

throttleLever.addEventListener("input", () => {
  flight.throttle = Number(throttleLever.value);
});

// ==========================================
// FLUGPHYSIK
// ==========================================

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

let previousTime = performance.now();

function updateFlight(dt) {
  // Triebwerk und Luftwiderstand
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
    : Math.sin(flight.roll * Math.PI / 180) * 55 +
      turnInput * 30;

  flight.heading += bankTurn * controlPower * dt;
  flight.heading = (flight.heading + 360) % 360;

  flight.pitch += (
    pitchInput * 55 -
    flight.pitch * 1.8
  ) * dt;

  flight.pitch = clamp(flight.pitch, -40, 40);

  const climbPower = Math.sin(flight.pitch * Math.PI / 180);
  const turnLift = Math.cos(flight.roll * Math.PI / 180);

  flight.verticalSpeed =
    climbPower * flight.speed * 0.22 +
    (turnLift - 1) * flight.speed * 0.025;

  flight.altitude += flight.verticalSpeed * dt;
  flight.altitude = clamp(flight.altitude, 0, 20000);

  // Flugzeugbewegung
  const headingRadians = flight.heading * Math.PI / 180;

  const worldSpeed = flight.speed * 0.08;

  flight.x -= Math.sin(headingRadians) * worldSpeed * dt;
  flight.z -= Math.cos(headingRadians) * worldSpeed * dt;

  // 3D-Modell positionieren
  jet.position.set(
    flight.x,
    flight.altitude * 0.12,
    flight.z
  );

  jet.rotation.order = "YXZ";
  jet.rotation.y = headingRadians;
  jet.rotation.x = flight.pitch * Math.PI / 180;
  jet.rotation.z = -flight.roll * Math.PI / 180;
}

// ==========================================
// ANZEIGEN
// ==========================================

function updateHUD() {
  speedDisplay.textContent = Math.round(flight.speed);
  altitudeDisplay.textContent = Math.round(flight.altitude);
  throttleDisplay.textContent = Math.round(flight.throttle);

  throttleValue.textContent =
    Math.round(flight.throttle) + "%";

  headingDisplay.textContent =
    "KURS: " +
    String(Math.round(flight.heading)).padStart(3, "0") +
    "°";

  statusDisplay.textContent =
    flight.speed > 50 ? "FLIGHT ACTIVE" : "READY";
}

// ==========================================
// FENSTERGRÖSSE
// ==========================================

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );
});

// ==========================================
// HAUPTSCHLEIFE
// ==========================================

function animate(now) {
  requestAnimationFrame(animate);

  const dt = Math.min((now - previousTime) / 1000, 0.05);
  previousTime = now;

  updateFlight(dt);
  updateHUD();
  updateCamera(dt);

  renderer.render(scene, camera);
}

jet.position.set(0, flight.altitude * 0.12, 0);

camera.position.set(0, 124, 13);
camera.lookAt(0, 120, -15);

requestAnimationFrame(animate);

console.log("JET GAME 3D FLIGHT SYSTEM ONLINE");
