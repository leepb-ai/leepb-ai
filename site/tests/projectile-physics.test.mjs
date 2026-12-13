import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_PROJECTILE,
  simulateProjectile,
} from "../projects/projectile-physics.mjs";

test("vacuum flight matches the analytic range, time, and height", () => {
  const result = simulateProjectile({
    speedMps: 10,
    angleDegrees: 45,
    gravityMps2: 10,
    dragCoefficient: 0,
  });

  assert.ok(Math.abs(result.rangeM - 10) < 1e-10);
  assert.ok(Math.abs(result.flightTimeS - Math.sqrt(2)) < 1e-10);
  assert.ok(Math.abs(result.maxHeightM - 2.5) < 1e-10);
  assert.equal(result.points.at(-1).yM, 0);
});

test("quadratic drag reduces range and peak height", () => {
  const vacuum = simulateProjectile({
    speedMps: 30,
    angleDegrees: 45,
    dragCoefficient: 0,
  });
  const withDrag = simulateProjectile({
    speedMps: 30,
    angleDegrees: 45,
    dragCoefficient: 0.47,
  });

  assert.ok(withDrag.rangeM < vacuum.rangeM);
  assert.ok(withDrag.maxHeightM < vacuum.maxHeightM);
  assert.ok(withDrag.flightTimeS > 0);
  assert.equal(withDrag.points.at(-1).yM, 0);
  assert.ok(withDrag.points.every((point) => Number.isFinite(point.xM + point.yM)));
});

test("angle-complementary vacuum launches have matching ranges", () => {
  const low = simulateProjectile({
    speedMps: 20,
    angleDegrees: 30,
    dragCoefficient: 0,
  });
  const high = simulateProjectile({
    speedMps: 20,
    angleDegrees: 60,
    dragCoefficient: 0,
  });

  assert.ok(Math.abs(low.rangeM - high.rangeM) < 1e-10);
});

test("invalid or unbounded inputs are rejected", () => {
  assert.throws(
    () => simulateProjectile({ angleDegrees: 90 }),
    /between 0 and 90/,
  );
  assert.throws(
    () => simulateProjectile({ massKg: 0 }),
    /Gravity and mass/,
  );
  assert.throws(
    () => simulateProjectile({ timeStepS: 0.000001 }),
    /integration steps/,
  );
  assert.ok(DEFAULT_PROJECTILE.dragCoefficient > 0);
});
