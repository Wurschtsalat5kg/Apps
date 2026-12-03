const video = document.querySelector("#camera");
const placeholder = document.querySelector("#camera-placeholder");
const cameraToggle = document.querySelector("#camera-toggle");
const scanButton = document.querySelector("#scan-button");
const cameraStatus = document.querySelector("#camera-status");
const statusMessage = document.querySelector("#status-message");
const notesList = document.querySelector("#notes-list");
const noteCount = document.querySelector("#note-count");
const emptyState = document.querySelector("#empty-state");
const downloadLink = document.querySelector("#download-link");

let cameraStream = null;
let savedNotes = 0;

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-error", isError);
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  video.srcObject = null;
  video.hidden = true;
  placeholder.hidden = false;
  cameraStatus.textContent = "KAMERA AUS";
  cameraStatus.classList.remove("is-live");
  cameraToggle.textContent = "Kamera starten";
  scanButton.disabled = true;
}

cameraToggle.addEventListener("click", async () => {
  if (cameraStream) {
    stopCamera();
    setStatus("Kamera beendet. Deine gespeicherten Scans bleiben erhalten.");
    return;
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    setStatus("Die Kamera benötigt localhost oder eine sichere HTTPS-Verbindung.", true);
    return;
  }

  cameraToggle.disabled = true;
  setStatus("Warte auf die Kamerafreigabe …");

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" } },
    });
    video.srcObject = cameraStream;
    video.hidden = false;
    placeholder.hidden = true;
    cameraStatus.textContent = "KAMERA AKTIV";
    cameraStatus.classList.add("is-live");
    cameraToggle.textContent = "Kamera beenden";
    scanButton.disabled = false;
    setStatus("Kamera bereit. Richte sie auf die Tafel und starte einen Scan.");
  } catch (error) {
    const message = error.name === "NotAllowedError"
      ? "Der Kamerazugriff wurde nicht freigegeben. Erlaube ihn in den Browsereinstellungen."
      : "Die Kamera konnte nicht gestartet werden. Prüfe, ob sie angeschlossen und verfügbar ist.";
    setStatus(message, true);
  } finally {
    cameraToggle.disabled = false;
  }
});

scanButton.addEventListener("click", async () => {
  if (!cameraStream || !video.videoWidth || !video.videoHeight) {
    setStatus("Das Kamerabild ist noch nicht bereit. Bitte kurz warten.", true);
    return;
  }

  scanButton.disabled = true;
  cameraToggle.disabled = true;
  setStatus("Bild wird gescannt. Die erste Erkennung kann einen Moment dauern …");

  try {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageBlob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error("Das Bild konnte nicht erstellt werden.")),
        "image/jpeg",
        0.9,
      );
    });
    const formData = new FormData();
    formData.append("image", imageBlob, "tafel.jpg");

    const response = await fetch("/api/scan", { method: "POST", body: formData });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || "Der Server konnte den Scan nicht verarbeiten.");
    }

    addNote(result.text, result.timestamp);
    setStatus("Scan erkannt und im Word-Dokument gespeichert.");
    downloadLink.hidden = false;
  } catch (error) {
    setStatus(error.message || "Beim Scannen ist ein Fehler aufgetreten.", true);
  } finally {
    scanButton.disabled = !cameraStream;
    cameraToggle.disabled = false;
  }
});

function addNote(text, timestamp) {
  emptyState.hidden = true;

  const article = document.createElement("article");
  article.className = "note-item";

  const date = document.createElement("p");
  date.className = "note-date";
  date.textContent = timestamp;

  const content = document.createElement("p");
  content.className = "note-text";
  content.textContent = text;

  article.append(date, content);
  notesList.prepend(article);

  savedNotes += 1;
  noteCount.textContent = String(savedNotes).padStart(2, "0");
}

window.addEventListener("pagehide", stopCamera);

const letterCanvas = document.querySelector("#letterfield");
const letterContext = letterCanvas.getContext("2d");
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789";
let columns = 0;
let rows = 0;
let glyphs = [];
let frame = 0;

function resizeLetterfield() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  letterCanvas.width = Math.floor(window.innerWidth * ratio);
  letterCanvas.height = Math.floor(window.innerHeight * ratio);
  letterContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  columns = Math.ceil(window.innerWidth / 42);
  rows = Math.ceil(window.innerHeight / 46);
  glyphs = Array.from({ length: columns * rows }, () => ({
    character: alphabet[Math.floor(Math.random() * alphabet.length)],
    phase: Math.random() * Math.PI * 2,
  }));
  drawLetterfield();
}

function drawLetterfield() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducedMotion && frame % 4 === 0) {
    const index = Math.floor(Math.random() * glyphs.length);
    glyphs[index].character = alphabet[Math.floor(Math.random() * alphabet.length)];
    glyphs[index].phase = Math.random() * Math.PI * 2;
  }

  letterContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
  letterContext.font = '10px "DM Mono", monospace';
  const time = reducedMotion ? 0 : Date.now() / 1000;

  glyphs.forEach((glyph, index) => {
    const wave = (Math.sin(time * 1.2 + glyph.phase) + 1) / 2;
    const opacity = reducedMotion ? 0.12 : 0.025 + wave * 0.12;
    letterContext.fillStyle = `rgba(255, 255, 255, ${opacity})`;
    letterContext.fillText(
      glyph.character,
      (index % columns) * 42 + 8,
      Math.floor(index / columns) * 46 + 18,
    );
  });

  frame += 1;
  if (!reducedMotion) {
    window.setTimeout(() => window.requestAnimationFrame(drawLetterfield), 90);
  }
}

window.addEventListener("resize", resizeLetterfield);
resizeLetterfield();
