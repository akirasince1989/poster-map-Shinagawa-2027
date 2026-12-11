export const boards = [
  { number: 'D-01', address: '東京都品川区大井 デモ1番地', name: '架空の大井みどり広場', lat: 35.6065, long: 139.7317 },
  { number: 'D-02', address: '東京都品川区戸越 デモ2番地', name: '架空の戸越ふれあい広場', lat: 35.6140, long: 139.7172 },
  { number: 'D-03', address: '東京都品川区北品川 デモ3番地', name: '架空の北品川遊歩道入口', lat: 35.6214, long: 139.7414 },
  { number: 'D-04', address: '東京都品川区西五反田 デモ4番地', name: '架空の西五反田交流広場', lat: 35.6253, long: 139.7163 },
  { number: 'D-05', address: '東京都品川区八潮 デモ5番地', name: '架空の八潮おひさま広場', lat: 35.6014, long: 139.7506 },
  { number: 'D-06', address: '東京都品川区旗の台 デモ6番地', name: '架空の旗の台ひろば入口', lat: 35.6061, long: 139.7045 },
  { number: 'D-07', address: '東京都品川区南品川 デモ7番地', name: '架空の南品川まちかど広場', lat: 35.6121, long: 139.7423 },
  { number: 'D-08', address: '東京都品川区荏原 デモ8番地', name: '架空の荏原さくら広場', lat: 35.6174, long: 139.7072 },
];

function normalize(value) {
  return value.normalize('NFKC').toLowerCase();
}

export function searchBoards(query) {
  const terms = normalize(query).trim().split(/\s+/u).filter(Boolean);
  return boards.filter(({ number, address, name }) => {
    const text = normalize([number, address, name].join(' '));
    return terms.every(term => text.includes(term));
  });
}

export function googleMapsUrl({ lat, long }) {
  const url = new URL('https://www.google.com/maps/search/');
  url.search = new URLSearchParams({ api: '1', query: `${lat},${long}` });
  return url.href;
}
