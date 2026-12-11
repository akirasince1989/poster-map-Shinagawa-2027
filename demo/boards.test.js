import assert from 'node:assert/strict';
import test from 'node:test';
import { boards, googleMapsUrl, searchBoards } from './site/boards.js';

test('全件の番号は一意で、住所・設置場所・品川区周辺の座標がある', () => {
  assert.equal(boards.length, 8);
  assert.equal(new Set(boards.map(board => board.number)).size, boards.length);
  for (const { number, address, name, lat, long } of boards) {
    assert.match(number, /^D-\d{2}$/u);
    assert.match(address, /^東京都品川区.+デモ/u);
    assert.match(name, /^架空の/u);
    assert.ok(lat > 35.58 && lat < 35.65);
    assert.ok(long > 139.68 && long < 139.77);
  }
});

test('全角・半角と大文字・小文字を区別せず、番号で検索できる', () => {
  assert.deepEqual(searchBoards('　ｄ－０１　'), [boards[0]]);
});

test('住所と設置場所を組み合わせて検索できる', () => {
  assert.deepEqual(searchBoards('戸越 ふれあい'), [boards[1]]);
  assert.deepEqual(searchBoards('八潮'), [boards[4]]);
  assert.deepEqual(searchBoards('さくら'), [boards[7]]);
});

test('空白だけの検索は全件、該当なしは空配列になる', () => {
  assert.deepEqual(searchBoards('　 '), boards);
  assert.deepEqual(searchBoards('D-99'), []);
});

test('外部地図には選択した架空の掲示場の座標を渡す', () => {
  const url = new URL(googleMapsUrl(boards[0]));
  assert.equal(url.origin + url.pathname, 'https://www.google.com/maps/search/');
  assert.equal(url.searchParams.get('api'), '1');
  assert.equal(url.searchParams.get('query'), '35.6065,139.7317');
});
