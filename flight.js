
const speedDisplay = document.getElementById("speed");
const altitudeDisplay = document.getElementById("altitude");
const throttleDisplay = document.getElementById("throttle");
const headingDisplay = document.getElementById("heading");
const aircraft = document.getElementById("aircraft");
const statusDisplay = document.getElementById("flightStatus");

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
  left: false,
  right: false,
  up: false,
  down: false,
  gas: false,
  brake: false
};

function bindButton(id, key) {
  const button = document.getElementById(id);

  if (!button) return;

  const start = event => {
    event.preventDefault();
    input[key] = true;
  };

  const stop = event => {
    event.preventDefault();
    input[key] = false;
  };

  button.addEventListener("pointerdown", start);
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointerleave", stop);
  button.addEventListener("pointercancel", stop);
  button.addEventListener("contextmenu", event => event.preventDefault());
}

bindButton("left", "left");
bindButton("right", "right");
bindButton("up", "up");
bindButton("down", "down");
bindButton("gas", "gas");
bindButton("brake", "brake");

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

let previousTime = performance.now();

function update(now) {
  const dt = Math.min((now - previousTime) / 1000, 0.05);
  previousTime = now;

  // Triebwerk
  if (input.gas) flight.throttle += 35 * dt;
  if (input.brake) flight.throttle -= 45 * dt;

  flight.throttle = clamp(flight.throttle, 0, 100);

  // Beschleunigung und Luftwiderstand
  const thrust = flight.throttle * 0.13;
  const drag = flight.speed * 0.018;

  flight.speed += (thrust - drag) * dt;
  flight.speed = clamp(flight.speed, 0, 1100);

  // Steuerung
  let turn = 0;
  if (input.left) turn -= 1;
  if (input.right) turn += 1;

  let pitchInput = 0;
  if (input.up) pitchInput += 1;
  if (input.down) pitchInput -= 1;

  const controlPower = clamp(flight.speed / 180, 0.15, 1);

  flight.roll += (turn * 65 * controlPower - flight.roll * 2.5) * dt;
  flight.roll = clamp(flight.roll, -75, 75);

  flight.heading += turn * controlPower * 45 * dt;
  flight.heading = (flight.heading + 360) % 360;

  flight.pitch += (pitchInput * 35 - flight.pitch * 1.8) * dt;
  flight.pitch = clamp(flight.pitch, -35, 35);

  // Flugbewegung
  const climbPower = Math.sin(flight.pitch * Math.PI / 180);
  const turnLift = Math.cos(flight.roll * Math.PI / 180);

  flight.verticalSpeed =
    climbPower * flight.speed * 0.22 +
    (turnLift - 1) * flight.speed * 0.025;

  flight.altitude += flight.verticalSpeed * dt;
  flight.altitude = clamp(flight.altitude, 0, 20000);

  // Anzeige
  speedDisplay.textContent = Math.round(flight.speed);
  altitudeDisplay.textContent = Math.round(flight.altitude);
  throttleDisplay.textContent = Math.round(flight.throttle);

  headingDisplay.textContent =
    "KURS: " + String(Math.round(flight.heading)).padStart(3, "0") + "°";

  // Flugzeugdarstellung
  aircraft.style.transform =
    `translate(-50%, -50%) rotate(${flight.roll}deg) rotateX(${flight.pitch}deg)`;

  statusDisplay.textContent =
    flight.speed > 50 ? "FLIGHT ACTIVE" : "READY";

  requestAnimationFrame(update);
}

requestAnimationFrame(update);

console.log("JET GAME FLIGHT SYSTEM ONLINE");
