import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

/* =====================================
   GRUNDLAGEN
===================================== */

const mount = document.querySelector("#scene");

if (!mount) {
  throw new Error("Das Element #scene wurde nicht gefunden.");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc4d1);
scene.fog = new THREE.Fog(0x9bc4d1, 180, 900);

const camera = new THREE.PerspectiveCamera(
  70,
  window.innerWidth / window.innerHeight,
  0.1,
  3000
);

const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
mount.appendChild(renderer.domElement);


/* =====================================
   LICHT
===================================== */

const ambientLight = new THREE.HemisphereLight(
  0xd9efff,
  0x526044,
  2
);

scene.add(ambientLight);

const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
sunlight.position.set(-100, 180, 80);
sunlight.castShadow = true;
scene.add(sunlight);


/* =====================================
   LANDSCHAFT
===================================== */

const terrainGeometry = new THREE.PlaneGeometry(
  3000,
  3000,
  100,
  100
);

terrainGeometry.rotateX(-Math.PI / 2);

const terrainMaterial = new THREE.MeshStandardMaterial({
  color: 0x66834d,
  roughness: 1
});

const terrain = new THREE.Mesh(
  terrainGeometry,
  terrainMaterial
);

terrain.position.y = -5;
terrain.receiveShadow = true;
scene.add(terrain);


/* =====================================
   BERGE
===================================== */

const mountainMaterial = new THREE.MeshStandardMaterial({
  color: 0x71817e,
  roughness: 1
});

const snowMaterial = new THREE.MeshStandardMaterial({
  color: 0xe5edf0,
  roughness: 1
});

function createMountain(x, z, height, width) {
  const mountain = new THREE.Group();

  const baseGeometry = new THREE.ConeGeometry(
    width,
    height,
    7
  );

  const base = new THREE.Mesh(
    baseGeometry,
    mountainMaterial
  );

  base.position.y = height / 2 - 5;
  base.castShadow = true;
  mountain.add(base);

  const snow = new THREE.Mesh(
    new THREE.ConeGeometry(
      width * 0.35,
      height * 0.35,
      7
    ),
    snowMaterial
  );

  snow.position.y = height * 0.78 - 5;
  mountain.add(snow);

  mountain.position.set(x, 0, z);
  scene.add(mountain);
}

for (let i = 0; i < 45; i++) {
  const x = (Math.random() - 0.5) * 1800;
  const z = (Math.random() - 0.5) * 1800;

  const height = 80 + Math.random() * 220;
  const width = 35 + Math.random() * 80;

  createMountain(x, z, height, width);
}


/* =====================================
   WOLKEN
===================================== */

const cloudMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1
});

function createCloud(x, y, z) {
  const cloud = new THREE.Group();

  for (let i = 0; i < 6; i++) {
    const size = 5 + Math.random() * 7;

    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(size, 12, 12),
      cloudMaterial
    );

    puff.position.set(
      (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 5,
      (Math.random() - 0.5) * 12
    );

    cloud.add(puff);
  }

  cloud.position.set(x, y, z);
  scene.add(cloud);
}

for (let i = 0; i < 35; i++) {
  createCloud(
    (Math.random() - 0.5) * 1600,
    80 + Math.random() * 100,
    (Math.random() - 0.5) * 1600
  );
}


/* =====================================
   FLUGZEUG
===================================== */

const aircraft = new THREE.Group();
scene.add(aircraft);

const fuselageMaterial = new THREE.MeshStandardMaterial({
  color: 0x52616b,
  metalness: 0.45,
  roughness: 0.45
});

const darkMaterial = new THREE.MeshStandardMaterial({
  color: 0x202a32,
  metalness: 0.3,
  roughness: 0.5
});

const glassMaterial = new THREE.MeshStandardMaterial({
  color: 0x183c52,
  metalness: 0.6,
  roughness: 0.15
});

// Rumpf
const fuselage = new THREE.Mesh(
  new THREE.CylinderGeometry(0.65, 0.9, 10, 12),
  fuselageMaterial
);

fuselage.rotation.x = Math.PI / 2;
fuselage.position.z = -1;
aircraft.add(fuselage);

// Nase
const nose = new THREE.Mesh(
  new THREE.ConeGeometry(0.65, 3, 12),
  darkMaterial
);

nose.rotation.x = -Math.PI / 2;
nose.position.z = -7;
aircraft.add(nose);

// Flügel
const wing = new THREE.Mesh(
  new THREE.BoxGeometry(17, 0.25, 3),
  fuselageMaterial
);

wing.position.z = -1;
aircraft.add(wing);

// Höhenleitwerk
const tailWing = new THREE.Mesh(
  new THREE.BoxGeometry(6, 0.2, 1.8),
  fuselageMaterial
);

tailWing.position.z = 3.5;
aircraft.add(tailWing);

// Seitenleitwerk
const fin = new THREE.Mesh(
  new THREE.BoxGeometry(0.25, 2.8, 2),
  fuselageMaterial
);

fin.position.set(0, 1.4, 3.4);
aircraft.add(fin);

// Cockpit
const cockpit = new THREE.Mesh(
  new THREE.SphereGeometry(1.05, 16, 12),
  glassMaterial
);

cockpit.scale.set(0.8, 0.65, 1.9);
cockpit.position.set(0, 0.8, -2.4);
aircraft.add(cockpit);

// Triebwerk
const engine = new THREE.Mesh(
  new THREE.CylinderGeometry(0.55, 0.7, 2, 12),
  darkMaterial
);

engine.rotation.x = Math.PI / 2;
engine.position.z = 4.5;
aircraft.add(engine);

aircraft.position.set(0, 18, 0);


/* =====================================
   FLUGZUSTAND
===================================== */

const flight = {
  speed: 350,
  altitude: 1200,
  throttle: 65,

  heading: 0,
  pitch: 0,
  roll: 0,

  pitchRate: 0,
  rollRate: 0
};

const input = {
  x: 0,
  y: 0,
  rudder: 0
};

let paused = false;
let cockpitView = false;


/* =====================================
   ELEMENTE
===================================== */

const speedDisplay = document.getElementById("speed");
const altitudeDisplay = document.getElementById("altitude");
const throttleDisplay = document.getElementById("throttle");
const throttleValue = document.getElementById("throttleValue");
const headingDisplay = document.getElementById("heading");
const flightStatus = document.getElementById("flightStatus");

const throttleLever = document.getElementById("throttleLever");

const pauseButton = document.getElementById("pauseButton");
const pauseMenu = document.getElementById("pauseMenu");
const resumeButton = document.getElementById("resumeButton");

const menuControlMode = document.getElementById("menuControlMode");
const cameraToggle = document.getElementById("cameraToggle");

const rudderLeft = document.getElementById("rudderLeft");
const rudderRight = document.getElementById("rudderRight");

const joystick = document.getElementById("joystick");
const joystickBase = document.getElementById("joystickBase");
const joystickKnob = document.getElementById("joystickKnob");

const controlMode = menuControlMode;


/* =====================================
   HILFSFUNKTIONEN
===================================== */

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getComplexMode() {
  return controlMode?.value === "complex";
}

function updateHUD() {
  if (speedDisplay) {
    speedDisplay.textContent = Math.round(flight.speed);
  }

  if (altitudeDisplay) {
    altitudeDisplay.textContent = Math.round(flight.altitude);
  }

  if (throttleDisplay) {
    throttleDisplay.textContent = Math.round(flight.throttle) + "%";
  }

  if (throttleValue) {
    throttleValue.textContent = Math.round(flight.throttle) + "%";
  }

  if (headingDisplay) {
    headingDisplay.textContent =
      String(Math.round(flight.heading + 360) % 360).padStart(3, "0") + "°";
  }

  if (flightStatus) {
    flightStatus.textContent = paused ? "PAUSIERT" : "FLUG AKTIV";
  }
}


/* =====================================
   PAUSE-MENÜ
===================================== */

function pauseGame() {
  paused = true;

  if (pauseMenu) {
    pauseMenu.classList.remove("hidden");
  }

  updateHUD();
}

function resumeGame() {
  paused = false;

  if (pauseMenu) {
    pauseMenu.classList.add("hidden");
  }

  updateHUD();
}

pauseButton?.addEventListener("click", pauseGame);
resumeButton?.addEventListener("click", resumeGame);

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (paused) {
      resumeGame();
    } else {
      pauseGame();
    }
  }
});


/* =====================================
   KAMERA UMSCHALTEN
===================================== */

function toggleCamera() {
  cockpitView = !cockpitView;

  if (cameraToggle) {
    cameraToggle.textContent = cockpitView
      ? "Außenkamera"
      : "Cockpitkamera";
  }
}

cameraToggle?.addEventListener("click", toggleCamera);


/* =====================================
   JOYSTICK
===================================== */

let joystickPointer = null;

function resetJoystick() {
  input.x = 0;
  input.y = 0;

  if (joystickKnob) {
    joystickKnob.style.transform = "translate(0px, 0px)";
  }
}

function moveJoystick(event) {
  if (joystickPointer !== event.pointerId || paused) {
    return;
  }

  const rect = joystickBase.getBoundingClientRect();

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const maxDistance = rect.width * 0.35;

  let dx = event.clientX - centerX;
  let dy = event.clientY - centerY;

  const distance = Math.sqrt(dx * dx + dy * dy);

  if (distance > maxDistance) {
    dx = (dx / distance) * maxDistance;
    dy = (dy / distance) * maxDistance;
  }

  input.x = clamp(dx / maxDistance, -1, 1);
  input.y = clamp(dy / maxDistance, -1, 1);

  if (joystickKnob) {
    joystickKnob.style.transform =
      `translate(${dx}px, ${dy}px)`;
  }
}

joystick?.addEventListener("pointerdown", (event) => {
  if (paused) return;

  joystickPointer = event.pointerId;
  joystick.setPointerCapture(event.pointerId);

  moveJoystick(event);
});

joystick?.addEventListener("pointermove", moveJoystick);

joystick?.addEventListener("pointerup", (event) => {
  if (joystickPointer === event.pointerId) {
    joystickPointer = null;
    resetJoystick();
  }
});

joystick?.addEventListener("pointercancel", () => {
  joystickPointer = null;
  resetJoystick();
});


/* =====================================
   SEITENRUDER
===================================== */

function setupRudder(button, direction) {
  if (!button) return;

  button.addEventListener("pointerdown", (event) => {
    if (paused) return;

    event.preventDefault();
    input.rudder = direction;
    button.setPointerCapture(event.pointerId);
  });

  const release = () => {
    if (input.rudder === direction) {
      input.rudder = 0;
    }
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

setupRudder(rudderLeft, -1);
setupRudder(rudderRight, 1);


/* =====================================
   SCHUBHEBEL
===================================== */

function setThrottle(value) {
  flight.throttle = clamp(Number(value), 0, 100);

  if (throttleLever) {
    throttleLever.value = flight.throttle;
  }

  updateHUD();
}

throttleLever?.addEventListener("input", (event) => {
  setThrottle(event.target.value);
});


/* =====================================
   FLUGPHYSIK
===================================== */

function updateFlight(dt) {
  if (paused) return;

  const complex = getComplexMode();

  const controlPower = clamp(flight.speed / 350, 0.35, 1.15);

  /*
    SCHUB UND GESCHWINDIGKEIT
  */

  const targetSpeed = 80 + flight.throttle * 6.5;

  flight.speed +=
    (targetSpeed - flight.speed) * 0.12 * dt;

  flight.speed = clamp(flight.speed, 80, 750);

  const speedMs = Math.max(flight.speed / 3.6, 20);


  /*
    VEREINFACHTE STEUERUNG
  */

  if (!complex) {
    flight.heading += input.x * 65 * dt;

    flight.pitch += -input.y * 35 * dt;
    flight.roll = -input.x * 25;

    flight.pitch = clamp(flight.pitch, -45, 45);

    flight.pitchRate = 0;
    flight.rollRate = 0;
  }


  /*
    KOMPLEXE STEUERUNG

    Stick nach unten:
    Nase geht nach oben.

    Stick nach oben:
    Nase geht nach unten.

    Stick links/rechts:
    Flugzeug rollt.

    Keine automatische Rückstellung
    der Fluglage.
  */

  if (complex) {
    const pitchInput = input.y;
    const rollInput = input.x;

    // Steuerbewegung verändert die Drehrate.
    flight.pitchRate +=
      pitchInput * 75 * controlPower * dt;

    flight.rollRate +=
      rollInput * 110 * controlPower * dt;

    // Drehraten klingen ab, die Fluglage bleibt erhalten.
    flight.pitchRate *= Math.pow(0.94, dt * 60);
    flight.rollRate *= Math.pow(0.94, dt * 60);

    // Fluglage aktualisieren.
    flight.pitch += flight.pitchRate * dt;
    flight.roll += flight.rollRate * dt;

    flight.pitch = clamp(flight.pitch, -85, 85);
    flight.roll = clamp(flight.roll, -180, 180);

    /*
      KURVENFLUG

      Die Schräglage erzeugt eine Kurve.
      Der Kurvenradius hängt von der Geschwindigkeit ab.
    */

    const bankAngle = THREE.MathUtils.degToRad(-flight.roll);

    const rawTurnRate =
      (9.81 * Math.tan(bankAngle)) / speedMs;

    const turnRate = clamp(rawTurnRate, -0.8, 0.8);

    flight.heading += THREE.MathUtils.radToDeg(turnRate) * dt;

    // Seitenruder beeinflusst zusätzlich den Kurs.
    flight.heading += input.rudder * 20 * controlPower * dt;
  }


  /*
    KURS NORMALISIEREN
  */

  flight.heading = (flight.heading + 360) % 360;


  /*
    FLUGZEUG AUSRICHTEN
  */

  aircraft.rotation.order = "YXZ";

  aircraft.rotation.set(
    THREE.MathUtils.degToRad(flight.pitch),
    THREE.MathUtils.degToRad(-flight.heading),
    THREE.MathUtils.degToRad(flight.roll)
  );


  /*
    BEWEGUNG

    Die Flugrichtung ergibt sich aus
    der tatsächlichen Ausrichtung.
  */

  const forward = new THREE.Vector3(0, 0, -1);

  forward.applyQuaternion(aircraft.quaternion);

  const movementSpeed = speedMs * 0.035;

  aircraft.position.addScaledVector(
    forward,
    movementSpeed * dt
  );

  // Höhe folgt der Flugrichtung.
  flight.altitude += forward.y * speedMs * 3.6 * dt;

  flight.altitude = Math.max(0, flight.altitude);

  aircraft.position.y =
    18 + (flight.altitude - 1000) * 0.02;

  updateHUD();
}


/* =====================================
   KAMERA
===================================== */

const cameraPosition = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();

function updateCamera(dt) {
  if (cockpitView) {
    // Kamera sitzt im Cockpit.
    cameraPosition.set(0, 1.1, -1.5);
    aircraft.localToWorld(cameraPosition);

    cameraTarget.set(0, 1, -100);
    aircraft.localToWorld(cameraTarget);

    camera.position.lerp(cameraPosition, 0.18);
    camera.lookAt(cameraTarget);

  } else {
    // Verfolgerkamera hinter dem Flugzeug.
    const behind = new THREE.Vector3(0, 5, 22);
    behind.applyQuaternion(aircraft.quaternion);

    cameraPosition.copy(aircraft.position).add(behind);

    cameraTarget.copy(aircraft.position);
    cameraTarget.add(
      new THREE.Vector3(0, 0, -15)
        .applyQuaternion(aircraft.quaternion)
    );

    camera.position.lerp(cameraPosition, 0.08);
    camera.lookAt(cameraTarget);
  }
}


/* =====================================
   ANIMATION
===================================== */

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);

  updateFlight(dt);
  updateCamera(dt);

  renderer.render(scene, camera);
}

animate();


/* =====================================
   FENSTERGRÖSSE
===================================== */

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});


/* =====================================
   START
===================================== */

updateHUD();
resetJoystick();
