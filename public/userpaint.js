import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getDatabase, ref, onValue, update, serverTimestamp, push, set, onDisconnect } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js";
const app = initializeApp({
  apiKey: "AIzaSyD3lAluGaI60pvu7qNYYSNtslLrxu8Dx8s",
  authDomain: "ledmatrix-d5989.firebaseapp.com",
  databaseURL: "https://ledmatrix-d5989-default-rtdb.firebaseio.com",
  projectId: "ledmatrix-d5989",
  appId: "1:750671955632:web:ff32823bc6f6545533dd75",
});

const auth = getAuth(app);
const db = getDatabase(app);
let userId = null;





const paletteColors = [
  "#000000", "#808080", "#800000", "#808000",
  "#008000", "#008080", "#000080", "#800080",
  "#ffffff", "#c0c0c0", "#ff0000", "#ffff00",
  "#00ff00", "#00ffff", "#0000ff", "#ff00ff",
  "#ffffff", "#c0c0c0", "#ff0000", "#ffff00",
];

const palette = document.getElementById("grid");
const primary = document.getElementById("primary");

let selected = "#ffffff";
primary.style.backgroundColor = selected;

function selectColor(color) {
  selected = color;
  primary.style.backgroundColor = color;
  refresh();
}

for (let index = 0; index < paletteColors.length; index++) {
  const color = paletteColors[index];

  const swatch = document.createElement("button");
  swatch.type = "button";
  swatch.className = "swatch";
  swatch.style.backgroundColor = color;

  swatch.addEventListener("click", function () {
    selectColor(color);
  });

  palette.appendChild(swatch);
}






const userpaint = document.getElementById("userpaint");
const ctx = userpaint.getContext("2d");

userpaint.width = 146;
userpaint.height = 146;

const s = 8;
const sqsize = userpaint.width / s;

let pendingSquare = null;
let savedgrid = {};




function drawAt(y, x, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * sqsize, y * sqsize, sqsize, sqsize);
}


/*
function refresh() {
  ctx.clearRect(0, 0, userpaint.width, userpaint.height);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      drawAt(y, x, colorgrid[y][x]);
    }
  }

  if (pendingSquare !== null) {
    drawAt(pendingSquare.y, pendingSquare.x, selected);
  }
}*/

function refresh() {
  const startOfToday = new Date().setUTCHours(0, 0, 0, 0);

  ctx.clearRect(0, 0, userpaint.width, userpaint.height);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const cellName = "c" + (y * s + x);
      const savedCell = savedgrid[cellName];

      let color = "#000000";
      if (savedCell !== undefined && savedCell.at >= startOfToday) {
        color = savedCell.color;
      }

      drawAt(y, x, color);
    }
  }

  // keep our preview
  if (pendingSquare) {
    drawAt(pendingSquare.y, pendingSquare.x, selected);
  }
}

const cooldownLength = 10 * 60 * 1000;
let cooldownEnd = 0;

function resetCountdown(timePlaced) {
  cooldownEnd = timePlaced + cooldownLength;
}

function tick() {
  const timeLeft = Math.max(0, cooldownEnd - Date.now());
  const totalSeconds = Math.ceil(timeLeft / 1000);

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  document.getElementById("countdown-text").textContent =
    minutes + ":" + String(seconds).padStart(2, "0");

  document.getElementById("countdown-bar").style.width =
    (timeLeft / cooldownLength) * 100 + "%";



  showResetTime();
}

setInterval(tick, 250);





function loadCanvas(snapshot) {
  savedgrid = snapshot.val() || {};
  refresh();
}

function loadCooldown(snapshot) {
  if (snapshot.exists()) {
    resetCountdown(snapshot.val());
  } else {
    cooldownEnd = 0;
  }
}

function showResetTime() {
  const day = 24 * 60 * 60 * 1000;
  const nextReset = new Date().setUTCHours(0, 0, 0, 0) + day;
  
  const totalMinutes = Math.ceil((nextReset - Date.now()) / (60 * 1000));

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  document.getElementById("reset-text").textContent =
   hours + " hours " + minutes + " minutes";
}

function afterSignIn(result) {
  userId = result.user.uid;
  onValue(ref(db, "cooldowns/" + userId + "/time"), loadCooldown);

  onValue(ref(db, ".info/connected"), markMeOnline);
  onValue(ref(db, "presence"), showUsersOnline);
}

onValue(ref(db, "canvas/cells"), loadCanvas);
signInAnonymously(auth).then(afterSignIn);


function clickToCoordinates(event) {
  const rect = userpaint.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * s);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * s);
  return { y, x };
}

function chooseSquare(event) {
  pendingSquare = clickToCoordinates(event);
  refresh();
}

function placeSquare() {
  const signedIn = userId !== null;
  const cooledDown = Date.now() >= cooldownEnd;
  const squareChosen = pendingSquare !== null;

  if (!signedIn || !cooledDown || !squareChosen) {
    return;
  }

  const cellName = "c" + (pendingSquare.y * s + pendingSquare.x);

  // both of these are saved together, or not at all
  const changes = {};
  changes["canvas/cells/" + cellName] = { color: selected, at: serverTimestamp() };
  changes["cooldowns/" + userId] = { cell: cellName, time: serverTimestamp() };

  pendingSquare = null;
  update(ref(db), changes);
}

userpaint.addEventListener("click", chooseSquare);
document.getElementById("place").addEventListener("click", placeSquare);

refresh();

setInterval(refresh, 60 * 1000);







function markMeOnline(snapshot) {
  const isConnected = snapshot.val() === true;

  if (isConnected) {
    const myConnection = push(ref(db, "presence/" + userId));

    // tell Firebase what to do when we leave, then say we're here
    onDisconnect(myConnection).remove();
    set(myConnection, true);
  }
}

function showUsersOnline(snapshot) {
  const userCount = snapshot.size;
  const usersText = document.getElementById("users-online");
  usersText.textContent = userCount;
}