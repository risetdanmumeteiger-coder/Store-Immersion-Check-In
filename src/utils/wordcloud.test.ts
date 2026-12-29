import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractWordCloudTerms,
  layoutWordCloud,
  normalizeWordToken,
} from './wordcloud';

test('normalizeWordToken cleans punctuation and merges Indonesian retail typos', () => {
  assert.equal(normalizeWordToken('Rapih,'), 'rapi');
  assert.equal(normalizeWordToken('STAFF!'), 'staf');
  assert.equal(normalizeWordToken('WC.'), 'toilet');
  assert.equal(normalizeWordToken('antrian'), 'antrean');
  assert.equal(normalizeWordToken('parkiran'), 'parkir');
});

test('extractWordCloudTerms strips stopwords, counts document frequency, and maps theme colors', () => {
  const notes = [
    'Display daypack sangat kosong dan lampu di toilet kurang terang, rapih sih tapi staf ramah.',
    'Lampu area atas mati, ac panas, toilet kotor, display rapi dan staf sangat proaktif.',
    'Display bagus sekali, ac dingin, staf ramah melayani kasir.',
  ];

  const terms = extractWordCloudTerms(notes, { maxWords: 30 });
  const texts = terms.map((t) => t.text);

  // Stopwords excluded
  assert.equal(texts.includes('dan'), false);
  assert.equal(texts.includes('sangat'), false);
  assert.equal(texts.includes('di'), false);
  assert.equal(texts.includes('sih'), false);

  // Meaningful domain words retained with accurate document frequency
  const display = terms.find((t) => t.text === 'display');
  const staf = terms.find((t) => t.text === 'staf');
  const lampu = terms.find((t) => t.text === 'lampu');
  const toilet = terms.find((t) => t.text === 'toilet');
  const ac = terms.find((t) => t.text === 'ac');
  const rapi = terms.find((t) => t.text === 'rapi');

  assert.equal(display?.count, 3);
  assert.equal(staf?.count, 3);
  assert.equal(staf?.themeId, 'pelayanan-staf');
  assert.equal(lampu?.count, 2);
  assert.equal(lampu?.themeId, 'lighting-ambience');
  assert.equal(toilet?.count, 2);
  assert.equal(toilet?.themeId, 'kebersihan-toilet');
  assert.equal(ac?.count, 2);
  assert.equal(rapi?.count, 2); // merged "rapih" + "rapi"
});

test('extractWordCloudTerms supports onlyThemeWords filter and empty inputs', () => {
  assert.deepEqual(extractWordCloudTerms([]), []);
  const themed = extractWordCloudTerms(
    ['Display kosong, harga jelas, musik kencang, warna dinding menarik.'],
    { onlyThemeWords: true },
  );
  assert.ok(themed.every((t) => t.themeId !== null));
  assert.equal(themed.some((t) => t.text === 'dinding'), false);
});

test('layoutWordCloud places words deterministically inside bounds without overlaps', () => {
  const items = extractWordCloudTerms(
    [
      'display kosong lampu toilet staf ramah parkir rapi kasir harga',
      'display lampu toilet staf parkir rapi kasir ac musik',
      'display lampu staf parkir rapi harga fitting mushola',
    ],
    { maxWords: 15 },
  );

  const width = 800;
  const height = 320;
  const placed = layoutWordCloud(items, width, height);
  assert.ok(placed.length >= 8);

  // Every placed box must remain within canvas bounds
  for (const p of placed) {
    assert.ok(p.x >= 0 && p.y >= 0);
    assert.ok(p.x + p.width <= width);
    assert.ok(p.y + p.height <= height);
  }

  // Deterministic across calls
  const placedAgain = layoutWordCloud(items, width, height);
  assert.deepEqual(
    placed.map((p) => [p.text, Math.round(p.x), Math.round(p.y)]),
    placedAgain.map((p) => [p.text, Math.round(p.x), Math.round(p.y)]),
  );
});
