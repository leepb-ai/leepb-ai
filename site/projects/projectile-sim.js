import {
  DEFAULT_PROJECTILE,
  simulateProjectile,
} from "./projectile-physics.mjs";

const canvas = document.querySelector("#trajectory-canvas");
const context = canvas.getContext("2d");
const controls = {
  speedMps: document.querySelector("#speed"),
  angleDegrees: document.querySelector("#angle"),
  gravityMps2: document.querySelector("#gravity"),
  massKg: document.querySelector("#mass"),
  dragCoefficient: document.querySelector("#drag"),
};
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let idealTrajectory;
let dragTrajectory;
let animationFrame = 0;

if (!context) {
  throw new Error("This browser does not support the trajectory canvas.");
}

function currentParameters() {
  return Object.fromEntries(
    Object.entries(controls).map(([name, input]) => [name, Number(input.value)]),
  );
}

function formatMeters(value) {
  return `${value.toFixed(1)} m`;
}

function fitCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function drawGrid(width, height, plot) {
  const { left, top, width: plotWidth, height: plotHeight, maxX, maxY } = plot;
  context.font = "11px system-ui, sans-serif";
  context.lineWidth = 1;
  context.strokeStyle = "rgba(215, 232, 220, 0.1)";
  context.fillStyle = "#819087";

  for (let index = 0; index <= 4; index += 1) {
    const x = left + (plotWidth * index) / 4;
    const y = top + (plotHeight * index) / 4;
    const xValue = (maxX * index) / 4;
    const yValue = maxY * (1 - index / 4);

    context.beginPath();
    context.moveTo(x, top);
    context.lineTo(x, top + plotHeight);
    context.stroke();
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(left + plotWidth, y);
    context.stroke();
    context.textAlign = "center";
    context.fillText(xValue.toFixed(0), x, height - 12);
    context.textAlign = "right";
    context.fillText(yValue.toFixed(0), left - 9, y + 4);
  }

  context.textAlign = "center";
  context.fillStyle = "#aebbb3";
  context.fillText("horizontal distance (m)", left + plotWidth / 2, height - 1);
  context.save();
  context.translate(14, top + plotHeight / 2);
  context.rotate(-Math.PI / 2);
  context.fillText("height (m)", 0, 0);
  context.restore();
}

function drawPath(points, plot, color, dashed, progress) {
  const count = Math.max(2, Math.ceil(points.length * progress));
  const visible = points.slice(0, count);
  context.beginPath();
  context.setLineDash(dashed ? [7, 7] : []);
  context.lineWidth = dashed ? 2 : 3;
  context.strokeStyle = color;

  visible.forEach((point, index) => {
    const x = plot.left + (point.xM / plot.maxX) * plot.width;
    const y = plot.top + plot.height - (point.yM / plot.maxY) * plot.height;
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.stroke();
  context.setLineDash([]);
}

function drawProjectileMarker(points, plot, progress) {
  if (progress >= 1) return;

  const index = Math.min(points.length - 1, Math.floor((points.length - 1) * progress));
  const point = points[index];
  const x = plot.left + (point.xM / plot.maxX) * plot.width;
  const y = plot.top + plot.height - (point.yM / plot.maxY) * plot.height;

  context.save();
  context.beginPath();
  context.arc(x, y, 5, 0, Math.PI * 2);
  context.fillStyle = "#cbf27a";
  context.shadowColor = "#cbf27a";
  context.shadowBlur = 16;
  context.fill();
  context.restore();
}

function draw(progress = 1) {
  const bounds = canvas.getBoundingClientRect();
  if (bounds.width === 0 || !idealTrajectory || !dragTrajectory) return;

  fitCanvas();
  const width = bounds.width;
  const height = bounds.height;
  context.clearRect(0, 0, width, height);

  const left = 58;
  const top = 14;
  const right = 18;
  const bottom = 40;
  const plot = {
    left,
    top,
    width: Math.max(1, width - left - right),
    height: Math.max(1, height - top - bottom),
    maxX: Math.max(1, idealTrajectory.rangeM, dragTrajectory.rangeM) * 1.12,
    maxY: Math.max(1, idealTrajectory.maxHeightM, dragTrajectory.maxHeightM) * 1.18,
  };

  drawGrid(width, height, plot);
  drawPath(idealTrajectory.points, plot, "#9aa8a0", true, progress);
  drawPath(dragTrajectory.points, plot, "#cbf27a", false, progress);
  drawProjectileMarker(dragTrajectory.points, plot, progress);
}

function updateOutputs(parameters) {
  document.querySelector("#speed-value").textContent = `${parameters.speedMps} m/s`;
  document.querySelector("#angle-value").textContent = `${parameters.angleDegrees}°`;
  document.querySelector("#gravity-value").textContent =
    `${parameters.gravityMps2.toFixed(2)} m/s²`;
  document.querySelector("#mass-value").textContent = `${parameters.massKg.toFixed(1)} kg`;
  document.querySelector("#drag-value").textContent =
    parameters.dragCoefficient.toFixed(2);
  document.querySelector("#ideal-range").textContent =
    formatMeters(idealTrajectory.rangeM);
  document.querySelector("#drag-range").textContent =
    formatMeters(dragTrajectory.rangeM);
  document.querySelector("#drag-height").textContent =
    formatMeters(dragTrajectory.maxHeightM);
  document.querySelector("#trajectory-description").textContent =
    `The ideal path travels ${formatMeters(idealTrajectory.rangeM)}. ` +
    `With quadratic drag it travels ${formatMeters(dragTrajectory.rangeM)} ` +
    `and reaches ${formatMeters(dragTrajectory.maxHeightM)} high.`;
}

function update() {
  cancelAnimationFrame(animationFrame);
  const parameters = currentParameters();
  idealTrajectory = simulateProjectile({
    ...parameters,
    dragCoefficient: 0,
  });
  dragTrajectory = simulateProjectile(parameters);
  updateOutputs(parameters);
  draw();
}

function animate() {
  cancelAnimationFrame(animationFrame);
  if (reducedMotion.matches) {
    draw();
    return;
  }

  const start = performance.now();
  const duration = 1600;
  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    draw(progress);
    if (progress < 1) animationFrame = requestAnimationFrame(step);
  };
  animationFrame = requestAnimationFrame(step);
}

function revealPage() {
  if (reducedMotion.matches || !("IntersectionObserver" in window)) return;

  const targets = document.querySelectorAll([
    ".projectile-hero-copy",
    ".projectile-cover",
    ".section-heading",
    ".simulator-card",
    ".simulator-note",
    ".projectile-story > div",
    ".story-step",
    ".limits-section > .eyebrow",
    ".limits-section > h2",
    ".limits-grid > p",
    ".safety-note",
    ".limits-section > .text-link",
  ].join(", "));
  let hasPlayedTrajectory = false;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);

      if (entry.target.matches(".simulator-card") && !hasPlayedTrajectory) {
        hasPlayedTrajectory = true;
        animate();
      }
    });
  }, { threshold: 0.16 });

  targets.forEach((target) => {
    target.classList.add("motion-reveal");
    observer.observe(target);
  });
}

document.querySelector("#animate").addEventListener("click", animate);
document.querySelector("#reset").addEventListener("click", () => {
  Object.entries(controls).forEach(([name, input]) => {
    input.value = String(DEFAULT_PROJECTILE[name]);
  });
  update();
});
Object.values(controls).forEach((input) => input.addEventListener("input", update));
window.addEventListener("resize", () => draw());

update();
revealPage();
