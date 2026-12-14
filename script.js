
const PASSWORD = "KAEDE";

const startScreen = document.getElementById("startScreen");
const passwordScreen = document.getElementById("passwordScreen");
const homeScreen = document.getElementById("homeScreen");
const passwordInput = document.getElementById("passwordInput");
const passwordError = document.getElementById("passwordError");

const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const modalContent = document.getElementById("modalContent");

let cameraStream = null;

// 時計・日付
function updateClock() {
  const now = new Date();

  const time = now.toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });

  const seconds = now.toLocaleTimeString("ja-JP", {
    second: "2-digit"
  });

  const date = now.toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  });

  document.getElementById("startClock").textContent = time;
  document.getElementById("homeClock").textContent = time;
  document.getElementById("homeSeconds").textContent =
    seconds + "秒";

  document.getElementById("startDate").textContent = date;
  document.getElementById("homeDate").textContent = date;
}

updateClock();
setInterval(updateClock, 1000);

// 画面切り替え
function showPassword() {
  startScreen.classList.add("hidden");
  passwordScreen.classList.remove("hidden");
  passwordError.textContent = "";
  passwordInput.value = "";

  setTimeout(() => passwordInput.focus(), 250);
}

function showHome() {
  passwordScreen.classList.add("hidden");
  startScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
  getWeather();
}

function lockHome() {
  stopCamera();
  homeScreen.classList.add("hidden");
  passwordScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
}

// 下から上へのスワイプ
let touchStartY = 0;
let touchStartX = 0;

startScreen.addEventListener("touchstart", (event) => {
  touchStartY = event.changedTouches[0].clientY;
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });

startScreen.addEventListener("touchend", (event) => {
  const endY = event.changedTouches[0].clientY;
  const endX = event.changedTouches[0].clientX;

  const distanceY = touchStartY - endY;
  const distanceX = Math.abs(touchStartX - endX);

  if (distanceY > 60 && distanceY > distanceX) {
    showPassword();
  }
}, { passive: true });

// パスワード認証
document.getElementById("passwordForm")
  .addEventListener("submit", (event) => {
    event.preventDefault();

    const enteredPassword =
      passwordInput.value.trim().toUpperCase();

    if (enteredPassword === PASSWORD) {
      showHome();
    } else {
      passwordError.textContent =
        "パスワードが違います。もう一度入力してください。";
      passwordInput.value = "";
      passwordInput.focus();
    }
  });

document.getElementById("backButton")
  .addEventListener("click", () => {
    passwordScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
  });

document.getElementById("lockButton")
  .addEventListener("click", lockHome);

// モーダル
function openModal(title, content) {
  stopCamera();
  modalTitle.textContent = title;
  modalContent.innerHTML = content;
  modal.classList.remove("hidden");
}

function closeModal() {
  stopCamera();
  modal.classList.add("hidden");
  modalContent.innerHTML = "";
}

document.getElementById("closeModal")
  .addEventListener("click", closeModal);

modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});

// 機能メニュー
document.querySelectorAll("[data-action]")
  .forEach(button => {
    button.addEventListener("click", () => {
      runAction(button.dataset.action);
    });
  });

function runAction(action) {
  switch (action) {
    case "line":
      window.location.href = "https://line.me/R/";
      break;

    case "calendar":
      window.location.href = "calshow://";
      break;

    case "maps":
      window.location.href = "maps://";
      break;

    case "camera":
      openCamera();
      break;

    case "memo":
      openMemo();
      break;

    case "qr":
      openQR();
      break;

    case "weather":
      getWeather();
      openWeather();
      break;

    case "settings":
      openSettings();
      break;
  }
}

// メモ
function openMemo() {
  const savedMemo = localStorage.getItem("kaedeMemo") || "";

  openModal("📝 KAEDE MEMO", `
    <p class="modal-note">メモはこのブラウザに保存されます。</p>
    <textarea id="memoText" class="modal-textarea"
      placeholder="ここにメモを入力してください..."></textarea>
    <button id="saveMemo" class="modal-action">保存する</button>
    <p id="memoStatus" class="modal-note"></p>
  `);

  document.getElementById("memoText").value = savedMemo;

  document.getElementById("saveMemo").onclick = () => {
    const value = document.getElementById("memoText").value;
    localStorage.setItem("kaedeMemo", value);
    document.getElementById("memoStatus").textContent =
      "保存しました！";
  };
}

// QRコード
function openQR() {
  openModal("▦ QR CODE GENERATOR", `
    <p class="modal-note">文字やURLを入力するとQRコードを作成します。</p>
    <textarea id="qrText" class="modal-textarea"
      placeholder="URLや文字を入力してください"></textarea>
    <button id="makeQR" class="modal-action">QRコードを作成</button>
    <div id="qrResult"></div>
  `);

  document.getElementById("makeQR").onclick = () => {
    const value = document.getElementById("qrText").value.trim();
    const result = document.getElementById("qrResult");

    if (!value) {
      result.textContent = "文字を入力してください。";
      return;
    }

    const image = document.createElement("img");
    image.className = "qr-result";
    image.alt = "作成したQRコード";
    image.src =
      "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=" +
      encodeURIComponent(value);

    result.replaceChildren(image);
  };
}

// カメラ
async function openCamera() {
  openModal("📷 KAEDE CAMERA", `
    <p class="modal-note">
      カメラの使用を許可すると、撮影画面が開きます。
    </p>
    <video id="cameraVideo" class="camera-preview"
      autoplay playsinline muted></video>
    <p id="cameraStatus" class="modal-note"></p>
    <button id="startCamera" class="modal-action">
      カメラを起動
    </button>
    <button id="stopCameraButton" class="modal-action">
      カメラを停止
    </button>
  `);

  document.getElementById("startCamera").onclick =
    startCamera;

  document.getElementById("stopCameraButton").onclick =
    stopCamera;
}

async function startCamera() {
  const status = document.getElementById("cameraStatus");
  const video = document.getElementById("cameraVideo");

  if (!navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia) {
    status.textContent =
      "カメラを使うにはHTTPSで開いてください。";
    return;
  }

  try {
    stopCamera();

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    video.srcObject = cameraStream;
    status.textContent = "カメラが起動しました。";
  } catch (error) {
    status.textContent =
      "カメラを起動できませんでした。設定やアクセス許可を確認してください。";
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  const video = document.getElementById("cameraVideo");
  if (video) video.srcObject = null;
}

// 天気
let currentWeather = "天気情報はまだ取得していません。";

async function getWeather() {
  const weatherText = document.getElementById("weatherText");

  if (!navigator.geolocation) {
    currentWeather = "位置情報に対応していません。";
    weatherText.textContent = currentWeather;
    return;
  }

  weatherText.textContent = "位置情報を取得中...";

  navigator.geolocation.getCurrentPosition(
    async position => {
      try {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`;

        const response = await fetch(url);
        if (!response.ok) throw new Error("Weather error");

        const data = await response.json();
        const current = data.current;

        const description =
          weatherDescription(current.weather_code);

        currentWeather =
          `${description}　${Math.round(current.temperature_2m)}℃`;

        weatherText.textContent = currentWeather;
      } catch (error) {
        currentWeather = "天気を取得できませんでした。";
        weatherText.textContent = currentWeather;
      }
    },
    () => {
      currentWeather = "位置情報を許可すると天気を表示できます。";
      weatherText.textContent = currentWeather;
    },
    { enableHighAccuracy: false, timeout: 12000 }
  );
}

function weatherDescription(code) {
  if (code === 0) return "快晴";
  if ([1, 2].includes(code)) return "晴れ";
  if (code === 3) return "くもり";
  if ([45, 48].includes(code)) return "霧";
  if ([51, 53, 55, 56, 57].includes(code)) return "霧雨";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "雨";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "雪";
  if ([95, 96, 99].includes(code)) return "雷雨";
  return "天気情報";
}

function openWeather() {
  openModal("🌤 WEATHER", `
    <p class="modal-note">現在地の天気</p>
    <h2 id="modalWeather">${currentWeather}</h2>
    <button id="refreshWeather" class="modal-action">
      天気を更新
    </button>
  `);

  document.getElementById("refreshWeather").onclick = () => {
    getWeather();
    document.getElementById("modalWeather").textContent =
      "取得中...";
    setTimeout(() => {
      const target = document.getElementById("modalWeather");
      if (target) target.textContent = currentWeather;
    }, 1800);
  };
}

// 設定
function openSettings() {
  openModal("⚙️ SETTINGS", `
    <p class="modal-note">
      KAEDE COMMANDの設定
    </p>
    <p>バージョン：1.0</p>
    <p>パスワード：設定済み</p>
    <p class="modal-note">
      メモはこのブラウザの保存領域に保存されます。
    </p>
    <button id="clearMemo" class="modal-action">
      保存したメモを削除
    </button>
    <p id="settingsStatus" class="modal-note"></p>
  `);

  document.getElementById("clearMemo").onclick = () => {
    localStorage.removeItem("kaedeMemo");
    document.getElementById("settingsStatus").textContent =
      "メモを削除しました。";
  };
}
