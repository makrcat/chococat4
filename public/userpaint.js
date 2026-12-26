const paletteColors = [
  "#000000", "#808080", "#800000", "#808000",
  "#008000", "#008080", "#000080", "#800080",
  "#ffffff", "#c0c0c0", "#ff0000", "#ffff00",
  "#00ff00", "#00ffff", "#0000ff", "#ff00ff",
  "#ffffff", "#c0c0c0", "#ff0000", "#ffff00",
];

const palette = document.getElementById("grid");
const primary = document.getElementById("primary");

let selected = "#000000";

primary.style.backgroundColor = selected;

for (let index = 0; index < paletteColors.length; index++) {
  const color = paletteColors[index];

  const swatch = document.createElement("button");
  swatch.type = "button";
  swatch.className = "swatch";
  swatch.style.backgroundColor = color;

  swatch.addEventListener("click", function () {
    selected = color;
    primary.style.backgroundColor = color;
  });

  palette.appendChild(swatch);
}

// ----------------------------

const userpaint = document.getElementById("userpaint");
const ctx = userpaint.getContext("2d");

let pendingSquare = null;

userpaint.width = 146;
userpaint.height = 146;
const canvasW = userpaint.width;
const canvasH = userpaint.height;

const s = 8;
const sqsize = userpaint.width / s;

let colorgrid = Array.from({ length: 8 }, () => Array(8).fill("#000000"));

function addToGrid(y, x, color) {
  colorgrid[y][x] = color;
}

function drawAt(y, x, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * sqsize, y * sqsize, sqsize, sqsize); 
}

function refresh() {
  ctx.clearRect(0, 0, userpaint.width, userpaint.height);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      drawAt(y, x, colorgrid[y][x]);
    }
  }
}

function clickToCoordinates(event) {
  const rect = userpaint.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) / sqsize);
  const y = Math.floor((event.clientY - rect.top) / sqsize);
  return { y, x };
}

userpaint.addEventListener("click", (event) => {
  const { y, x } = clickToCoordinates(event);

  pendingSquare = { y, x };

  refresh();
  drawAt(y, x, selected);
});

document.getElementById("place").addEventListener("click", () => {
  if (pendingSquare !== null) {
    addToGrid(pendingSquare.y, pendingSquare.x, selected);
    pendingSquare = null;
    refresh();
  }
});