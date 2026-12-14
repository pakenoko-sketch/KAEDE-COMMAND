
const PASSWORD = "KAEDE";

const $ = id => document.getElementById(id);

const startScreen = $("startScreen");
const passwordScreen = $("passwordScreen");
const homeScreen = $("homeScreen");
const passwordInput = $("passwordInput");
const passwordError = $("passwordError");

const modal = $("modal");
const modalTitle = $("modalTitle");
const modalContent = $("modalContent");

let cameraStream = null;
let weatherData = null;

const defaultOrder = [
  "line", "calendar", "camera", "maps",
  "memo", "qr", "weather", "settings"
];

const appNames = {
  line: "LINE",
  calendar: "カレンダー",
  camera: "カメラ",
  maps: "マップ",
  memo: "メモ",
  qr: "QRコード",
  weather: "天気",
  settings: "設定"
};

const appIcons = {
  line: "L",
  calendar: "📅",
  camera: "📷",
  maps: "🗺️",
  memo: "📝",
  qr: "▦",
  weather: "🌤️",
  settings: "⚙️"
};

function getSetting(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function saveSetting(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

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

  $("startClock").textContent = time;
  $("homeClock").textContent = time;
  $("homeSeconds").textContent = seconds + "秒";
  $("startDate").textContent = date;
  $("homeDate").textContent = date;
}

updateClock();
setInterval(updateClock, 1000);

// 画面切り替え
function showPassword() {
  if (!passwordScreen.classList.contains("hidden")) return;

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
  closeModal();
  stopCamera();

  homeScreen.classList.add("hidden");
  passwordScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
}

$("passwordForm").addEventListener("submit", event => {
  event.preventDefault();

  if (passwordInput.value.trim().toUpperCase() === PASSWORD) {
    showHome();
  } else {
    passwordError.textContent =
      "パスワードが違います。もう一度入力してください。";
    passwordInput.value = "";
    passwordInput.focus();
  }
});

$("backButton").addEventListener("click", () => {
  passwordScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
});

$("lockButton").addEventListener("click", lockHome);

// 起動画面の上スワイプ
let startY = 0;
let startX = 0;

startScreen.addEventListener("touchstart", event => {
  startY = event.changedTouches[0].clientY;
  startX = event.changedTouches[0].clientX;
}, { passive: true });

startScreen.addEventListener("touchend", event => {
  const endY = event.changedTouches[0].clientY;
  const endX = event.changedTouches[0].clientX;

  if (startY - endY > 60 &&
      Math.abs(startX - endX) < startY - endY) {
    showPassword();
  }
}, { passive: true });

// ホーム画面の下スワイプでロック
let homeStartY = 0;
let homeStartX = 0;

homeScreen.addEventListener("touchstart", event => {
  homeStartY = event.changedTouches[0].clientY;
  homeStartX = event.changedTouches[0].clientX;
}, { passive: true });

homeScreen.addEventListener("touchend", event => {
  if (!modal.classList.contains("hidden")) return;

  const endY = event.changedTouches[0].clientY;
  const endX = event.changedTouches[0].clientX;

  const down = endY - homeStartY;
  const sideways = Math.abs(endX - homeStartX);

  if (homeStartY < 130 && down > 90 && sideways < down) {
    lockHome();
  }
}, { passive: true });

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

$("closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});

// アプリの並べ替え・表示設定
function renderApps() {
  const grid = $("appGrid");
  const order = getSetting("kaedeAppOrder", defaultOrder);
  const hiddenApps = getSetting("kaedeHiddenApps", []);

  grid.innerHTML = "";

  order.forEach(action => {
    if (!appNames[action] || hiddenApps.includes(action)) return;

    const button = document.createElement("button");
    button.className = "app-button";
    button.dataset.action = action;

    const icon = document.createElement("span");
    icon.className = "app-icon" +
      (action === "line" ? " line-icon" : "");
    icon.textContent = appIcons[action];

    const label = document.createElement("span");
    label.textContent = appNames[action];

    button.append(icon, label);
    button.addEventListener("click", () => runAction(action));

    grid.appendChild(button);
  });
}

function renderCards() {
  const hidden = getSetting("kaedeHiddenCards", []);

  $("weatherCard").classList.toggle(
    "hidden", hidden.includes("weather")
  );

  $("calendarCard").classList.toggle(
    "hidden", hidden.includes("calendar")
  );

  const visibleCount = 2 - hidden.length;
  $("infoGrid").classList.toggle("hidden", visibleCount <= 0);
}

renderApps();
renderCards();

// アプリ起動
function runAction(action) {
  switch (action) {
    case "line":
      location.href = "https://line.me/R/";
      break;

    case "calendar":
      location.href = "calshow://";
      break;

    case "maps":
      location.href = "maps://";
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
      openWeather();
      break;

    case "settings":
      openSettings();
      break;
  }
}

// 複数メモ
function getMemos() {
  return getSetting("kaedeMemos", []);
}

function saveMemos(memos) {
  saveSetting("kaedeMemos", memos);
}

function openMemo(editId = null) {
  const memos = getMemos();
  const memo = memos.find(item => item.id === editId);

  openModal(editId ? "📝 メモを編集" : "📝 KAEDE MEMO", `
    <input id="memoTitle" class="modal-input"
      placeholder="メモのタイトル">
    <textarea id="memoText" class="modal-textarea"
      placeholder="ここに内容を入力してください"></textarea>
    <button id="saveMemo" class="modal-action">保存する</button>
    <div id="memoStatus" class="modal-note"></div>
    <div class="memo-list" id="memoList"></div>
  `);

  if (memo) {
    $("memoTitle").value = memo.title;
    $("memoText").value = memo.text;
  }

  $("saveMemo").onclick = () => {
    const title = $("memoTitle").value.trim() || "無題のメモ";
    const text = $("memoText").value.trim();

    if (!text) {
      $("memoStatus").textContent = "内容を入力してください。";
      return;
    }

    const list = getMemos();

    if (editId !== null) {
      const index = list.findIndex(item => item.id === editId);
      if (index !== -1) {
        list[index].title = title;
        list[index].text = text;
        list[index].updated = Date.now();
      }
    } else {
      list.unshift({
        id: Date.now().toString(),
        title,
        text,
        updated: Date.now()
      });
    }

    saveMemos(list);
    openMemo();
  };

  renderMemoList();
}

function renderMemoList() {
  const list = getMemos();
  const area = $("memoList");

  if (!area) return;

  area.innerHTML = "";

  if (list.length === 0) {
    area.textContent = "保存されたメモはありません。";
    return;
  }

  list.forEach(memo => {
    const item = document.createElement("div");
    item.className = "memo-item";

    const name = document.createElement("span");
    name.className = "memo-name";
    name.textContent = memo.title;

    const edit = document.createElement("button");
    edit.textContent = "編集";
    edit.onclick = () => openMemo(memo.id);

    const remove = document.createElement("button");
    remove.textContent = "削除";
    remove.onclick = () => {
      if (!confirm("このメモを削除しますか？")) return;
      saveMemos(getMemos().filter(x => x.id !== memo.id));
      openMemo();
    };

    item.append(name, edit, remove);
    area.appendChild(item);
  });
}

// QRコード
function openQR() {
  openModal("▦ QR CODE GENERATOR", `
    <p class="modal-note">
      文字やURLを入力するとQRコードを作成します。
    </p>
    <textarea id="qrText" class="modal-textarea"
      placeholder="URLや文字を入力してください"></textarea>
    <button id="makeQR" class="modal-action">
      QRコードを作成
    </button>
    <div id="qrResult"></div>
  `);

  $("makeQR").onclick = () => {
    const value = $("qrText").value.trim();
    const result = $("qrResult");

    if (!value) {
      result.textContent = "文字を入力してください。";
      return;
    }

    const image = document.createElement("img");
    image.className = "qr-result";
    image.alt = "QRコード";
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
      カメラの使用を許可してください。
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

  $("startCamera").onclick = startCamera;
  $("stopCameraButton").onclick = stopCamera;
}

async function startCamera() {
  const status = $("cameraStatus");
  const video = $("cameraVideo");

  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = "HTTPSのページで開いてください。";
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
  } catch {
    status.textContent = "カメラを起動できませんでした。";
  }
}

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  const video = $("cameraVideo");
  if (video) video.srcObject = null;
}

// 天気・気温・降水確率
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

async function getWeather() {
  $("weatherText").textContent = "天気を取得中...";
  $("weatherExtra").textContent = "";

  if (!navigator.geolocation) {
    $("weatherText").textContent =
      "位置情報に対応していません。";
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async position => {
      try {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}` +
          `&longitude=${lon}` +
          `&current=temperature_2m,weather_code` +
          `&hourly=precipitation_probability` +
          `&forecast_days=1&timezone=auto`;

        const response = await fetch(url);
        if (!response.ok) throw new Error("Weather error");

        const data = await response.json();
        const current = data.current;

        const nowTime = new Date(current.time).getTime();
        let closestIndex = 0;
        let smallestDifference = Infinity;

        data.hourly.time.forEach((time, index) => {
          const difference = Math.abs(
            new Date(time).getTime() - nowTime
          );

          if (difference < smallestDifference) {
            smallestDifference = difference;
            closestIndex = index;
          }
        });

        const probability =
          data.hourly.precipitation_probability[closestIndex];

        weatherData = {
          description: weatherDescription(current.weather_code),
          temperature: Math.round(current.temperature_2m),
          precipitation: probability
        };

        showWeather();
      } catch {
        $("weatherText").textContent =
          "天気を取得できませんでした。";
        $("weatherExtra").textContent =
          "通信状態を確認して再度お試しください。";
      }
    },
    () => {
      $("weatherText").textContent =
        "位置情報を許可してください。";
      $("weatherExtra").textContent =
        "Safariの位置情報設定を確認してください。";
    },
    { enableHighAccuracy: false, timeout: 15000 }
  );
}

function showWeather() {
  if (!weatherData) return;

  $("weatherText").textContent =
    `${weatherData.description}　${weatherData.temperature}℃`;

  $("weatherExtra").textContent =
    weatherData.precipitation == null
      ? "降水確率：データなし"
      : `降水確率：約${weatherData.precipitation}%`;
}

$("refreshWeather").addEventListener("click", getWeather);

function openWeather() {
  openModal("🌤 WEATHER", `
    <p class="modal-note">現在地の天気</p>
    <h2 id="modalWeather">天気情報を取得中...</h2>
    <p id="modalWeatherExtra" class="modal-note"></p>
    <button id="refreshModalWeather" class="modal-action">
      天気を更新
    </button>
  `);

  updateWeatherModal();

  $("refreshModalWeather").onclick = () => {
    $("modalWeather").textContent = "取得中...";
    $("modalWeatherExtra").textContent = "";
    getWeather();
  };
}

function updateWeatherModal() {
  if (!weatherData || !$("modalWeather")) return;

  $("modalWeather").textContent =
    `${weatherData.description}　${weatherData.temperature}℃`;

  $("modalWeatherExtra").textContent =
    weatherData.precipitation == null
      ? "降水確率：データなし"
      : `降水確率：約${weatherData.precipitation}%`;
}

// カスタマイズ
function openSettings() {
  const order = getSetting("kaedeAppOrder", defaultOrder);
  const hiddenApps = getSetting("kaedeHiddenApps", []);
  const hiddenCards = getSetting("kaedeHiddenCards", []);

  openModal("⚙️ COMMAND SETTINGS", `
    <h3>カード表示</h3>
    <label class="setting-row">
      <span>天気カード</span>
      <input type="checkbox" id="showWeatherCard"
        ${hiddenCards.includes("weather") ? "" : "checked"}>
    </label>
    <label class="setting-row">
      <span>カレンダーカード</span>
      <input type="checkbox" id="showCalendarCard"
        ${hiddenCards.includes("calendar") ? "" : "checked"}>
    </label>

    <h3>アイコンの表示</h3>
    <div id="appVisibility"></div>

    <h3>アイコンの並び替え</h3>
    <p class="modal-note">上下ボタンで順番を変更できます。</p>
    <div id="appOrdering"></div>

    <button id="resetSettings" class="modal-action">
      初期設定に戻す
    </button>
    <p class="modal-note" id="settingsStatus"></p>
  `);

  $("showWeatherCard").onchange = event => {
    const cards = getSetting("kaedeHiddenCards", []);
    const next = event.target.checked
      ? cards.filter(x => x !== "weather")
      : [...cards.filter(x => x !== "weather"), "weather"];

    saveSetting("kaedeHiddenCards", next);
    renderCards();
  };

  $("showCalendarCard").onchange = event => {
    const cards = getSetting("kaedeHiddenCards", []);
    const next = event.target.checked
      ? cards.filter(x => x !== "calendar")
      : [...cards.filter(x => x !== "calendar"), "calendar"];

    saveSetting("kaedeHiddenCards", next);
    renderCards();
  };

  renderVisibilitySettings();
  renderOrderSettings();

  $("resetSettings").onclick = () => {
    saveSetting("kaedeAppOrder", defaultOrder);
    saveSetting("kaedeHiddenApps", []);
    saveSetting("kaedeHiddenCards", []);

    renderApps();
    renderCards();
    openSettings();
  };
}

function renderVisibilitySettings() {
  const area = $("appVisibility");
  if (!area) return;

  const hidden = getSetting("kaedeHiddenApps", []);
  area.innerHTML = "";

  defaultOrder.forEach(action => {
    const label = document.createElement("label");
    label.className = "setting-row";

    const name = document.createElement("span");
    name.textContent = appNames[action];

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = !hidden.includes(action);

    checkbox.onchange = () => {
      const current = getSetting("kaedeHiddenApps", []);
      const next = checkbox.checked
        ? current.filter(x => x !== action)
        : [...current.filter(x => x !== action), action];

      saveSetting("kaedeHiddenApps", next);
      renderApps();
    };

    label.append(name, checkbox);
    area.appendChild(label);
  });
}

function renderOrderSettings() {
  const area = $("appOrdering");
  if (!area) return;

  const order = getSetting("kaedeAppOrder", defaultOrder);
  area.innerHTML = "";

  order.forEach((action, index) => {
    const row = document.createElement("div");
    row.className = "setting-row";

    const name = document.createElement("span");
    name.textContent = appIcons[action] + " " + appNames[action];

    const controls = document.createElement("div");

    const up = document.createElement("button");
    up.textContent = "↑";
    up.disabled = index === 0;
    up.onclick = () => moveApp(index, -1);

    const down = document.createElement("button");
    down.textContent = "↓";
    down.disabled = index === order.length - 1;
    down.onclick = () => moveApp(index, 1);

    controls.append(up, down);
    row.append(name, controls);
    area.appendChild(row);
  });
}

function moveApp(index, direction) {
  const order = getSetting("kaedeAppOrder", defaultOrder);
  const target = index + direction;

  if (target < 0 || target >= order.length) return;

  [order[index], order[target]] =
    [order[target], order[index]];

  saveSetting("kaedeAppOrder", order);
  renderApps();
  renderOrderSettings();
}
