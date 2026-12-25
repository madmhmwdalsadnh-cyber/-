import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDrawerPoints,
  calculateGuesserPoints,
  calculateMatchFinishCoins,
  calculateRoundCoins,
  checkGuess,
  formatTimer,
  generateWordHint,
  normalizeArabic,
  validateRoomCode,
} from './rules';

test('normalizeArabic strips diacritics, tatweel, and normalizes hamza/taa marbuta/alef maqsura', () => {
  assert.equal(normalizeArabic('قِطَّةٌ'), 'قطه');
  assert.equal(normalizeArabic('أَسَــــد'), 'اسد');
  assert.equal(normalizeArabic('مستشفى'), 'مستشفي');
  assert.equal(normalizeArabic('إبراهيم!'), 'ابراهيم');
});

test('checkGuess matches exact Arabic words ignoring variations and leading ال', () => {
  assert.equal(checkGuess('القطة', 'قطة'), 'exact');
  assert.equal(checkGuess('قطه', 'قطة'), 'exact');
  assert.equal(checkGuess('اسد', 'أسد'), 'exact');
  assert.equal(checkGuess('آيس كريم', 'ايس كريم'), 'exact');
  assert.equal(checkGuess('سيار', 'سيارة'), 'close');
  assert.equal(checkGuess('فرافة', 'زرافة'), 'close');
  assert.equal(checkGuess('طائرة', 'قطة'), 'miss');
  assert.equal(checkGuess('', 'قطة'), 'miss');
});

test('calculateGuesserPoints awards strictly decreasing points by rank', () => {
  const first = calculateGuesserPoints(1, 45, 60);
  const second = calculateGuesserPoints(2, 45, 60);
  const third = calculateGuesserPoints(3, 45, 60);
  const fourth = calculateGuesserPoints(4, 45, 60);

  assert.ok(first > second, `1st (${first}) must beat 2nd (${second})`);
  assert.ok(second > third, `2nd (${second}) must beat 3rd (${third})`);
  assert.ok(third > fourth, `3rd (${third}) must beat 4th (${fourth})`);

  const fastFirst = calculateGuesserPoints(1, 58, 60);
  const slowFirst = calculateGuesserPoints(1, 5, 60);
  assert.ok(fastFirst > slowFirst, 'faster guess earns higher bonus');
});

test('calculateDrawerPoints rewards correct guesses and full-room bonus', () => {
  assert.equal(calculateDrawerPoints(0, 3), 0);
  assert.equal(calculateDrawerPoints(1, 3), 45);
  assert.equal(calculateDrawerPoints(3, 3), 3 * 45 + 80);
});

test('calculateRoundCoins and calculateMatchFinishCoins reward ranking cleanly', () => {
  assert.ok(
    calculateRoundCoins({ role: 'guesser', rank: 1 }) >
      calculateRoundCoins({ role: 'guesser', rank: 2 }),
  );
  assert.ok(
    calculateRoundCoins({ role: 'guesser', rank: 2 }) >
      calculateRoundCoins({ role: 'guesser', rank: 3 }),
  );
  assert.ok(
    calculateRoundCoins({ role: 'drawer', correctCount: 3 }) >
      calculateRoundCoins({ role: 'drawer', correctCount: 1 }),
  );
  assert.equal(calculateRoundCoins({ role: 'drawer', correctCount: 0 }), 0);

  assert.ok(
    calculateMatchFinishCoins(1, 4) > calculateMatchFinishCoins(2, 4),
  );
  assert.ok(
    calculateMatchFinishCoins(2, 4) > calculateMatchFinishCoins(3, 4),
  );
});

test('generateWordHint hides unrevealed Arabic letters and preserves spaces', () => {
  const hint = generateWordHint('قوس قزح', []);
  assert.equal(hint, '_ _ _    _ _ _');
  const partial = generateWordHint('تفاحة', [0, 4]);
  assert.equal(partial, 'ت _ _ _ ة');
});

test('validateRoomCode and formatTimer handle valid and edge inputs', () => {
  assert.equal(validateRoomCode('AB34K'), true);
  assert.equal(validateRoomCode('a1b2c'), true);
  assert.equal(validateRoomCode('AB'), false);
  assert.equal(validateRoomCode('AB$%1'), false);
  assert.equal(formatTimer(75), '01:15');
  assert.equal(formatTimer(-5), '00:00');
});
