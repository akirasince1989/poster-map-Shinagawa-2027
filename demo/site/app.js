import { boards, googleMapsUrl, searchBoards } from './boards.js';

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
    item.append(button, detail(board));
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
