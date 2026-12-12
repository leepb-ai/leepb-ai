const inputs = [...document.querySelectorAll("[data-vector-input]")];
const vectorOutput = document.querySelector("#vector-output");

function scaled(value, min, max) {
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

function updateVector() {
  const urgency = Number(document.querySelector("#urgency").value);
  const specialty = Number(document.querySelector("#specialty").value);
  const time = Number(document.querySelector("#time").value);
  const stability = Number(document.querySelector("#stability").value);
  const distance = Number(document.querySelector("#distance").value);

  const specialtyVector = [0, 0, 0, 0];
  specialtyVector[specialty] = 1;

  const vector = [
    scaled(urgency, 1, 10),
    ...specialtyVector,
    scaled(time, 0, 24),
    scaled(stability, -10, 10),
    scaled(distance, 0, 100),
  ];

  document.querySelector("#urgency-value").textContent = String(urgency);
  document.querySelector("#specialty-value").textContent =
    document.querySelector("#specialty").selectedOptions[0].textContent;
  document.querySelector("#time-value").textContent = `${time} h`;
  document.querySelector("#stability-value").textContent = String(stability);
  document.querySelector("#distance-value").textContent = `${distance} km`;

  vectorOutput.replaceChildren(
    ...vector.map((value) => {
      const cell = document.createElement("span");
      cell.className = "vector-cell";
      cell.textContent = value.toFixed(2);
      return cell;
    }),
  );

  const magnitude = Math.hypot(...vector);
  document.querySelector("#vector-magnitude").textContent = magnitude.toFixed(2);
  document.querySelector("#vector-dimension").textContent =
    `${vector.length} dimensions`;
}

inputs.forEach((input) => {
  input.addEventListener("input", updateVector);
  input.addEventListener("change", updateVector);
});

updateVector();
