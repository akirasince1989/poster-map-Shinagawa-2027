import { boards, googleMapsUrl, searchBoards } from './boards.js';
import { changeProgress, demoMembers, progressKey, readProgress } from './progress.js';

let storage;
try { storage = window.localStorage; } catch { /* Browser storage can be disabled. */ }
let progress = readProgress(storage);
const member = document.querySelector('#demo-member');
const progressCount = document.querySelector('#demo-progress-count');
const saveStatus = document.querySelector('#demo-save-status');
const displayTime = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
});
for (const nickname of demoMembers) member.add(new Option(nickname, nickname));

function updateProgressCount() {
  const posted = boards.filter(board => progress[board.number]?.[0]?.posted).length;
  progressCount.textContent = `貼付け済み ${posted} / ${boards.length}件（${Math.round(posted / boards.length * 100)}%）`;
}
updateProgressCount();

window.addEventListener('storage', event => {
  if (event.key === progressKey || event.key === null) {
    progress = readProgress(storage);
    updateProgressCount();
    render();
  }
});

const map = L.map('map', { scrollWheelZoom: false });
const bounds = L.latLngBounds(boards.map(({ lat, long }) => [lat, long])).pad(0.18);
const pins = L.layerGroup().addTo(map);
const locations = L.layerGroup().addTo(map);

const search = document.querySelector('#search');
const count = document.querySelector('#count');
const results = document.querySelector('#results');
const locate = document.querySelector('#locate');
const locationStatus = document.querySelector('#location-status');
const tileStatus = document.querySelector('#tile-status');

function resetView() {
  map.fitBounds(bounds, { maxZoom: 14 });
}

const tiles = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
  maxNativeZoom: 18,
  maxZoom: 18,
  attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院</a>',
});
tiles.on('tileerror', () => {
  tileStatus.textContent = '背景地図の一部を読み込めませんでした。掲示場は一覧から確認できます。';
});
tiles.on('loading', () => { tileStatus.textContent = ''; });
tiles.addTo(map);
resetView();
document.querySelector('#reset-map').addEventListener('click', resetView);

function externalLink(board) {
  const link = document.createElement('a');
  link.href = googleMapsUrl(board);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Google マップで開く';
  return link;
}

function detail(board) {
  const name = document.createElement('strong');
  name.textContent = board.name;
  const address = document.createElement('span');
  address.className = 'address';
  address.textContent = board.address;
  const content = document.createElement('div');
  content.className = 'details';
  content.append(name, address, externalLink(board));
  return content;
}

function progressControls(board) {
  const panel = document.createElement('div');
  panel.className = 'posting';
  const status = document.createElement('p');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  const historyDetails = document.createElement('details');
  const heading = document.createElement('summary');
  heading.textContent = '変更履歴';
  const entries = document.createElement('ol');
  historyDetails.append(heading, entries);
  panel.append(status, toggle, historyDetails);

  function renderProgress() {
    const history = progress[board.number] ?? [];
    const latest = history[0];
    const state = latest?.posted ? '貼付け済み' : '未貼付け';
    status.textContent = latest ? `${state} · ${latest.nickname} · ${displayTime.format(new Date(latest.at))}` : state;
    toggle.textContent = latest?.posted ? '未貼付けに戻す' : '貼付け済みにする';
    toggle.setAttribute('aria-label', `${board.number} を${toggle.textContent}`);
    historyDetails.hidden = !latest;
    entries.replaceChildren(...history.map(entry => {
      const item = document.createElement('li');
      const transition = entry.posted ? '未貼付け → 貼付け済み' : '貼付け済み → 未貼付け';
      item.textContent = `${displayTime.format(new Date(entry.at))} · ${entry.nickname} · ${transition}`;
      return item;
    }));
  }

  toggle.addEventListener('click', () => {
    progress = changeProgress(progress, board.number, member.value);
    try {
      storage.setItem(progressKey, JSON.stringify(progress));
      saveStatus.textContent = '';
    } catch {
      saveStatus.textContent = 'ブラウザーに保存できません。変更はこの画面を閉じるまで有効です。';
    }
    updateProgressCount();
    renderProgress();
  });
  renderProgress();
  return panel;
}

function render() {
  map.closePopup();
  pins.clearLayers();
  const matches = searchBoards(search.value);
  count.textContent = matches.length ? `${matches.length}件` : '該当する掲示場はありません。';

  results.replaceChildren(...matches.map(board => {
    const icon = L.divIcon({
      className: 'board-pin',
      html: board.number,
      iconSize: [48, 32],
      iconAnchor: [24, 16],
      popupAnchor: [0, -16],
    });
    const popup = detail(board);
    const heading = document.createElement('p');
    heading.textContent = `掲示場 ${board.number}`;
    popup.prepend(heading);
    const marker = L.marker([board.lat, board.long], { icon, autoPanOnFocus: false })
      .bindPopup(popup)
      .addTo(pins);
    marker.getElement().setAttribute('aria-label', `掲示場 ${board.number} ${board.name}`);

    const item = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pin-link';
    button.textContent = `${board.number} を地図で見る`;
    button.addEventListener('click', () => {
      if (window.matchMedia('(max-width: 46rem)').matches) {
        document.querySelector('.map-panel').scrollIntoView({ block: 'start' });
      }
      map.setView(marker.getLatLng(), Math.max(map.getZoom(), 15));
      marker.openPopup();
      marker.getElement().focus({ preventScroll: true });
    });
    item.append(button, detail(board), progressControls(board));
    return item;
  }));
}

search.addEventListener('input', render);
render();

locate.addEventListener('click', () => {
  if (!window.isSecureContext || !navigator.geolocation) {
    locationStatus.textContent = '現在地の表示には、対応ブラウザーとHTTPS（またはlocalhost）が必要です。';
    return;
  }
  locate.disabled = true;
  locationStatus.textContent = '現在地を取得しています…';
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    locate.disabled = false;
    locations.clearLayers();
    const point = [coords.latitude, coords.longitude];
    L.circle(point, { radius: coords.accuracy, color: '#2563a6', interactive: false }).addTo(locations);
    L.circleMarker(point, { radius: 8, color: '#fff', weight: 2, fillColor: '#2563a6', fillOpacity: 1 })
      .bindTooltip('現在地').addTo(locations);
    map.setView(point, 15);
    locationStatus.textContent = '現在地を表示しました。';
  }, error => {
    locate.disabled = false;
    locationStatus.textContent = error.code === 1
      ? '位置情報の利用が許可されていません。ブラウザーの設定を確認してください。'
      : '現在地を取得できませんでした。時間をおいて再試行してください。';
  }, { timeout: 10000, maximumAge: 30000 });
});
