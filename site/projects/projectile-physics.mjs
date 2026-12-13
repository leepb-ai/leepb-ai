const AIR_DENSITY_KG_M3 = 1.225;
const MAX_STEPS = 1_000_000;

export const DEFAULT_PROJECTILE = Object.freeze({
  speedMps: 35,
  angleDegrees: 45,
  gravityMps2: 9.81,
  massKg: 1.2,
  dragCoefficient: 0.47,
  areaM2: 0.01,
  timeStepS: 0.02,
  maxTimeS: 200,
});

function validate(parameters) {
  const values = Object.values(parameters);
  if (!values.every(Number.isFinite)) {
    throw new RangeError("Simulation parameters must be finite numbers.");
  }
  if (parameters.speedMps <= 0) {
    throw new RangeError("Launch speed must be greater than zero.");
  }
  if (!(parameters.angleDegrees > 0 && parameters.angleDegrees < 90)) {
    throw new RangeError("Launch angle must be between 0 and 90 degrees.");
  }
  if (parameters.gravityMps2 <= 0 || parameters.massKg <= 0) {
    throw new RangeError("Gravity and mass must be greater than zero.");
  }
  if (parameters.dragCoefficient < 0 || parameters.areaM2 <= 0) {
    throw new RangeError("Drag must be non-negative and area must be positive.");
  }
  if (parameters.timeStepS <= 0 || parameters.maxTimeS <= 0) {
    throw new RangeError("Time step and maximum time must be greater than zero.");
  }
  if (parameters.maxTimeS / parameters.timeStepS > MAX_STEPS) {
    throw new RangeError(`Simulation is limited to ${MAX_STEPS} integration steps.`);
  }
}

function simulateInVacuum(parameters) {
  const angle = (parameters.angleDegrees * Math.PI) / 180;
  const vx = parameters.speedMps * Math.cos(angle);
  const initialVy = parameters.speedMps * Math.sin(angle);
  const flightTimeS = (2 * initialVy) / parameters.gravityMps2;
  const rangeM = vx * flightTimeS;
  const maxHeightM = initialVy ** 2 / (2 * parameters.gravityMps2);
  const steps = Math.max(1, Math.ceil(flightTimeS / parameters.timeStepS));
  const points = [];

  for (let index = 0; index < steps; index += 1) {
    const timeS = index * parameters.timeStepS;
    points.push({
      timeS,
      xM: vx * timeS,
      yM: initialVy * timeS - 0.5 * parameters.gravityMps2 * timeS ** 2,
    });
  }
  points.push({ timeS: flightTimeS, xM: rangeM, yM: 0 });
  return { points, flightTimeS, rangeM, maxHeightM };
}

function derivative(state, parameters) {
  const [, , vx, vy] = state;
  const relativeSpeed = Math.hypot(vx, vy);
  const dragScale =
    (0.5 *
      AIR_DENSITY_KG_M3 *
      parameters.dragCoefficient *
      parameters.areaM2) /
    parameters.massKg;

  return [
    vx,
    vy,
    -dragScale * relativeSpeed * vx,
    -parameters.gravityMps2 - dragScale * relativeSpeed * vy,
  ];
}

function offset(state, change, scale) {
  return state.map((value, index) => value + change[index] * scale);
}

function rk4Step(state, timeStepS, parameters) {
  const k1 = derivative(state, parameters);
  const k2 = derivative(offset(state, k1, timeStepS / 2), parameters);
  const k3 = derivative(offset(state, k2, timeStepS / 2), parameters);
  const k4 = derivative(offset(state, k3, timeStepS), parameters);

  return state.map(
    (value, index) =>
      value +
      (timeStepS *
        (k1[index] + 2 * k2[index] + 2 * k3[index] + k4[index])) /
        6,
  );
}

function simulateWithDrag(parameters) {
  const angle = (parameters.angleDegrees * Math.PI) / 180;
  let state = [
    0,
    0,
    parameters.speedMps * Math.cos(angle),
    parameters.speedMps * Math.sin(angle),
  ];
  const points = [{ timeS: 0, xM: 0, yM: 0 }];
  let previous = { timeS: 0, xM: 0, yM: 0 };
  let maxHeightM = 0;
  const stepCount = Math.ceil(parameters.maxTimeS / parameters.timeStepS);

  for (let index = 1; index <= stepCount; index += 1) {
    const timeS = Math.min(index * parameters.timeStepS, parameters.maxTimeS);
    const stepS = timeS - previous.timeS;
    state = rk4Step(state, stepS, parameters);
    const current = { timeS, xM: state[0], yM: state[1] };

    if (current.yM <= 0) {
      const fraction = previous.yM / (previous.yM - current.yM);
      const landing = {
        timeS: previous.timeS + fraction * stepS,
        xM: previous.xM + fraction * (current.xM - previous.xM),
        yM: 0,
      };
      points.push(landing);
      return {
        points,
        flightTimeS: landing.timeS,
        rangeM: landing.xM,
        maxHeightM,
      };
    }

    points.push(current);
    maxHeightM = Math.max(maxHeightM, current.yM);
    previous = current;
  }

  throw new RangeError("Projectile did not reach the ground before maximum time.");
}

export function simulateProjectile(overrides = {}) {
  const parameters = { ...DEFAULT_PROJECTILE, ...overrides };
  validate(parameters);
  return parameters.dragCoefficient === 0
    ? simulateInVacuum(parameters)
    : simulateWithDrag(parameters);
}
