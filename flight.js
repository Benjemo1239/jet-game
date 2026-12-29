
// FLUGSIMULATION
let previousTime = performance.now();

function update(now) {
  requestAnimationFrame(update);

  if (paused) {
    renderer.render(scene, camera);
    return;
  }

  const dt = Math.min((now - previousTime) / 1000, 0.04);
  previousTime = now;

  // GESCHWINDIGKEIT
  const thrust = flight.throttle * 0.13;
  const drag = flight.speed * 0.018;

  flight.speed += (thrust - drag) * dt;
  flight.speed = clamp(flight.speed, 0, 1100);

  const controlPower = clamp(flight.speed / 180, 0.15, 1);

  // STEUERUNG
  if (controlMode.value === "complex") {

    // REALISTISCHERE KOMPLEXE STEUERUNG
    // Stick nach unten = ziehen = Nase hoch
    // Stick nach oben = drücken = Nase runter
    // Neutralstellung hält die aktuelle Fluglage.

    flight.pitch += input.y * 40 * controlPower * dt;

    // Rollen ohne automatische Rückstellung
    flight.roll += input.x * 65 * controlPower * dt;

    // Ruder steuert die Gierbewegung
    flight.heading += input.rudder * 30 * controlPower * dt;

  } else {

    // VEREINFACHTE STEUERUNG
    flight.pitch += input.y * 45 * controlPower * dt;
    flight.roll += input.x * 55 * controlPower * dt;

    // Direkte Kurvensteuerung
    flight.heading += input.x * 40 * controlPower * dt;
  }

  // BEGRENZUNG DER FLUGLAGE
  flight.pitch = clamp(flight.pitch, -85, 85);
  flight.roll = clamp(flight.roll, -180, 180);

  // KURVENFLUG DURCH SCHRÄGLAGE
  if (controlMode.value === "complex") {
    const bankAngle = flight.roll * Math.PI / 180;

    const speedMs = Math.max(flight.speed / 3.6, 20);

    const turnRate =
      (9.81 * Math.tan(bankAngle)) / speedMs;

    flight.heading += turnRate * (180 / Math.PI) * dt;
  }

  flight.heading = (flight.heading + 360) % 360;

  // FLUGZEUG AUSRICHTEN
  aircraft.rotation.order = "YXZ";

  aircraft.rotation.y = -flight.heading * Math.PI / 180;
  aircraft.rotation.x = flight.pitch * Math.PI / 180;
  aircraft.rotation.z = -flight.roll * Math.PI / 180;

  // FLUGRICHTUNG BERECHNEN
  const forward = new THREE.Vector3(0, 0, -1);
  forward.applyQuaternion(aircraft.quaternion);

  const speedMs = flight.speed / 3.6;

  // BEWEGUNG
  aircraft.position.addScaledVector(
    forward,
    speedMs * dt * 0.035
  );

  // HÖHENÄNDERUNG
  flight.altitude += forward.y * speedMs * dt;

  flight.altitude = clamp(flight.altitude, 0, 20000);

  aircraft.position.y =
    18 + (flight.altitude - 1000) * 0.02;

  // ANZEIGEN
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

  // AUSSENKAMERA
  if (cameraMode === "external") {
    const offset = new THREE.Vector3(0, 5, 17);

    offset.applyQuaternion(aircraft.quaternion);

    camera.position.copy(aircraft.position).add(offset);
    camera.lookAt(aircraft.position);

  } else {

    // COCKPITKAMERA
    const cockpitPosition = new THREE.Vector3(0, 0.85, -1.5);

    cockpitPosition.applyQuaternion(aircraft.quaternion);

    camera.position.copy(aircraft.position).add(cockpitPosition);

    const viewDirection = new THREE.Vector3(0, 0, -1);

    viewDirection.applyQuaternion(aircraft.quaternion);

    camera.lookAt(
      camera.position.clone().add(
        viewDirection.multiplyScalar(100)
      )
    );
  }

  renderer.render(scene, camera);
}
