const video = document.getElementById("video");
const emotionLabel = document.getElementById("emotionLabel");
const container = document.getElementById("container");
const snapBtn = document.getElementById("snapBtn");
const shutterSound = document.getElementById("shutterSound");
const barsContainer = document.getElementById("bars");

let currentEmotion = "";

async function loadModels() {
  await faceapi.nets.tinyFaceDetector.loadFromUri('./models/tiny_face_detector');
  await faceapi.nets.faceExpressionNet.loadFromUri('./models/face_expression_model');
}

async function startCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  video.srcObject = stream;

  return new Promise(resolve => {
    video.onloadedmetadata = () => {
      video.play();
      resolve();
    };
  });
}

function createBars(expressions) {
  barsContainer.innerHTML = "";

  Object.keys(expressions).forEach(exp => {
    const value = (expressions[exp] * 100).toFixed(0);

    const bar = document.createElement("div");
    bar.className = "bar";

    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = value + "%";

    bar.appendChild(fill);
    barsContainer.appendChild(bar);
  });
}

function detect() {

  const canvas = faceapi.createCanvasFromMedia(video);
  container.append(canvas);

  const displaySize = {
    width: video.videoWidth,
    height: video.videoHeight
  };

  canvas.width = displaySize.width;
  canvas.height = displaySize.height;

  faceapi.matchDimensions(canvas, displaySize);

  const ctx = canvas.getContext("2d");

  async function run() {

    const detections = await faceapi
      .detectAllFaces(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceExpressions();

    const resized = faceapi.resizeResults(detections, displaySize);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (resized.length > 0) {

      const result = resized[0];
      const { x, y, width, height } = result.detection.box;

      ctx.strokeStyle = "#ff4d8d";
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, width, height);

      const expressions = result.expressions;

      const emotion = Object.keys(expressions)
        .reduce((a, b) =>
          expressions[a] > expressions[b] ? a : b
        );

      const confidence = (expressions[emotion] * 100).toFixed(1);

      emotionLabel.innerText = `${emotion.toUpperCase()} — ${confidence}%`;

      createBars(expressions);

      if (emotion !== currentEmotion) {
        shutterSound.play();
        currentEmotion = emotion;
      }

    } else {
      emotionLabel.innerText = "NO FACE DETECTED";
      barsContainer.innerHTML = "";
    }

    requestAnimationFrame(run);
  }

  run();
}

snapBtn.addEventListener("click", () => {

  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = video.videoWidth;
  tempCanvas.height = video.videoHeight;

  const tempCtx = tempCanvas.getContext("2d");

  // draw video frame
  tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

  // play shutter sound
  shutterSound.play();

  // download
  const link = document.createElement("a");
  link.download = "emotion-memory.png";
  link.href = tempCanvas.toDataURL("image/png");
  link.click();
});

async function init() {
  await loadModels();
  await startCamera();
  detect();
}

init();