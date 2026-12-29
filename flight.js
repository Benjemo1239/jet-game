
const speedDisplay = document.getElementById("speed");
const altitudeDisplay = document.getElementById("altitude");
const throttleDisplay = document.getElementById("throttle");
const throttleValue = document.getElementById("throttleValue");
const headingDisplay = document.getElementById("heading");
const aircraft = document.getElementById("aircraft");
const statusDisplay = document.getElementById("flightStatus");

const throttleLever = document.getElementById("throttleLever");
const controlMode = document.getElementById("controlMode");
const rudderButtons = document.getElementById("rudderButtons");

const joystick = document.getElementById("joystick");
const joystickBase = document.getElementById("joystickBase");
const joystickKnob = document.getElementById("joystickKnob");

const flight = {
  speed: 0,
  altitude: 1000,
  throttle: 0,
  heading: 0,
  pitch: 0,
  roll: 0,
  verticalSpeed: 0
};

const input = {
  x: 0,
  y: 0,
  rudder: 0
};

let joystickPointer = null;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Steuerungsmodus
controlMode.addEventListener("change", () => {
  rudderButtons.hidden = controlMode.value !== "complex";
  input.x = 0;
  input.y = 0;
  input.rudder = 0;
  joystickKnob.style.transform = "translate(0px, 0px)";
});

// Joystick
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

// Ruderbuttons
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

// Schubhebel
throttleLever.addEventListener("input", () => {
  flight.throttle = Number(throttleLever.value);
});

// Flugberechnung
let previousTime = performance.now();

function update(now) {
  const dt = Math.min((now - previousTime) / 1000, 0.05);
  previousTime = now;

  // Triebwerk
  const thrust = flight.throttle * 0.13;
  const drag = flight.speed * 0.018;

  flight.speed += (thrust - drag) * dt;
  flight.speed = clamp(flight.speed, 0, 1100);

  const controlPower = clamp(flight.speed / 180, 0.15, 1);

  let pitchInput = 0;
  let rollInput = 0;
  let turnInput = 0;

  if (controlMode.value === "simple") {
    // Vereinfacht: Hoch = steigen.
    // Links/rechts = gleichzeitig rollen und drehen.
    pitchInput = -input.y;
    rollInput = input.x;
    turnInput = input.x;
  } else {
    // Komplex: Joystick nach hinten = steigen.
    // Links/rechts = rollen.
    pitchInput = input.y;
    rollInput = input.x;
    turnInput = input.rudder;
  }

  // Rollen
  flight.roll += (
    rollInput * 75 * controlPower -
    flight.roll * 2.3
  ) * dt;

  flight.roll = clamp(flight.roll, -85, 85);

  // Kursänderung
  const bankTurn = controlMode.value === "simple"
    ? turnInput * 40
    : Math.sin(flight.roll * Math.PI / 180) * 55 + turnInput * 30;

  flight.heading += bankTurn * controlPower * dt;
  flight.heading = (flight.heading + 360) % 360;

  // Steigen und Sinken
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

  // Anzeigen
  speedDisplay.textContent = Math.round(flight.speed);
  altitudeDisplay.textContent = Math.round(flight.altitude);
  throttleDisplay.textContent = Math.round(flight.throttle);
  throttleValue.textContent = Math.round(flight.throttle) + "%";

  headingDisplay.textContent =
    "KURS: " +
    String(Math.round(flight.heading)).padStart(3, "0") +
    "°";

  // Flugzeugdarstellung
  aircraft.style.transform =
    `translate(-50%, -50%) rotate(${flight.roll}deg) rotateX(${flight.pitch}deg)`;

  statusDisplay.textContent =
    flight.speed > 50 ? "FLIGHT ACTIVE" : "READY";

  requestAnimationFrame(update);
}

requestAnimationFrame(update);

console.log("JET GAME FLIGHT SYSTEM ONLINE");
