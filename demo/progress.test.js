import assert from 'node:assert/strict';
import test from 'node:test';
import { changeProgress, progressKey, readProgress } from './site/progress.js';

test('貼付けと取消に別々のニックネームと時刻を記録する', () => {
  const initial = changeProgress({}, 'D-01', 'さくら', new Date('2027-04-18T05:00:00Z'));
  const progress = changeProgress(initial, 'D-01', 'かえで', new Date('2027-04-18T05:05:00Z'));
  assert.deepEqual(progress['D-01'], [
    { nickname: 'かえで', posted: false, at: '2027-04-18T05:05:00.000Z' },
    { nickname: 'さくら', posted: true, at: '2027-04-18T05:00:00.000Z' },
  ]);
  assert.equal(initial['D-01'].length, 1);
  assert.equal(progress['D-02'], undefined);
});

test('保存した履歴を読み込める。保存できないブラウザーや破損時は空の履歴を使う', () => {
  const progress = changeProgress({}, 'D-01', 'さくら');
  assert.deepEqual(readProgress(new MapStorage(progress)), progress);
  assert.deepEqual(readProgress({ getItem: () => '{' }), {});
  assert.deepEqual(readProgress(undefined), {});
});

class MapStorage {
  constructor(data) { this.data = data; }
  getItem(key) { return key === progressKey ? JSON.stringify(this.data) : null; }
}
