const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');

// Load isolated copies of the real TypeScript store with a disposable localStorage.
function loadStore(saved, storageBlocked = false) {
  const storage = new Map(saved ? [['pocket_neon_save_v2', JSON.stringify(saved)]] : []);
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename);
    const exports = {};
    cache.set(filename, exports);
    const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    vm.runInNewContext(output, {
      exports, require: name => load(path.resolve(path.dirname(filename), `${name}.ts`)),
      localStorage: {
        getItem: key => { if (storageBlocked) throw Error('Blocked'); return storage.get(key) ?? null; },
        setItem: (key, value) => { if (storageBlocked) throw Error('Blocked'); storage.set(key, value); },
      },
    }, { filename });
    return exports;
  }
  return { ...load(path.resolve('src/utils/progression.ts')), storage };
}

test('shop badge checks next tier prices and locked chassis, excluding maxed and owned items', () => {
  const { progression } = loadStore({ shards: 39 });
  assert.equal(progression.canAffordUpgrade(), false);
  progression.addShards(1);
  assert.equal(progression.canAffordUpgrade(), true);
  progression.upgradeTier('magnetField');
  progression.addShards(40);
  assert.equal(progression.canAffordUpgrade(), false);

  const upgrades = Object.fromEntries(Object.keys(progression.getData().upgrades).map(id => [id, { tier: 5 }]));
  const maxed = loadStore({ shards: 250, upgrades }).progression;
  assert.equal(maxed.canAffordUpgrade(), true);
  maxed.unlockChassis('phantom');
  maxed.addShards(250);
  assert.equal(maxed.canAffordUpgrade(), false);
});

test('migrates an existing wallet, upgrades and leaderboard without resetting them', () => {
  const { progression } = loadStore({ shards: 321, highScore: 54000, highScoreEntries: [{ score: 54000, initials: 'ACE' }], settings: { crtEnabled: false } });
  const data = progression.getData();
  assert.equal(data.shards, 321);
  assert.equal(data.highScore, 54000);
  assert.equal(data.highScoreEntries[0].initials, 'ACE');
  assert.equal(data.settings.crtEnabled, false);
  assert.equal(data.settings.masterMuted, false);
  assert.equal(data.schemaVersion, 3);
  assert.equal(data.selectedPalette, 'tokyo');
});

test('palette purchases charge once and selection survives a reload', () => {
  const { progression, storage } = loadStore({ shards: 400 });
  assert.equal(progression.selectPalette('sunset'), true);
  assert.equal(progression.getData().shards, 250);
  assert.equal(progression.selectPalette('tokyo'), true);
  assert.equal(progression.selectPalette('sunset'), true);
  assert.equal(progression.getData().shards, 250);
  const reloaded = loadStore(JSON.parse(storage.get('pocket_neon_save_v2'))).progression.getData();
  assert.equal(reloaded.selectedPalette, 'sunset');
  assert.equal(reloaded.palettesUnlocked.includes('sunset'), true);
  assert.equal(reloaded.shards, 250);
});

test('insufficient currency cannot unlock a palette or debit the wallet', () => {
  const { progression } = loadStore({ shards: 10 });
  assert.equal(progression.selectPalette('matrix'), false);
  assert.equal(progression.getData().shards, 10);
  assert.equal(progression.getData().selectedPalette, 'tokyo');
});

test('new upgrades and leaderboard entries retain existing progression behavior', () => {
  const { progression } = loadStore({ shards: 400 });
  assert.equal(progression.upgradeTier('magnetField'), true);
  assert.equal(progression.getData().shards, 360);
  assert.equal(progression.getData().upgrades.magnetField.tier, 1);
  const board = progression.addLeaderboardEntry('b0b!?', 100000, 6, 'phantom');
  assert.equal(board.length, 5);
  assert.equal(board[0].initials, 'BBA');
  assert.equal(board[0].wave, 6);
  assert.equal(progression.getData().highScore, 100000);
});

test('blocked storage remains playable and defaults are not mutated by purchases', () => {
  const { progression, DEFAULT_PROGRESSION } = loadStore(null, true);
  progression.upgradeTier('magnetField');
  assert.equal(progression.getData().upgrades.magnetField.tier, 1);
  assert.equal(DEFAULT_PROGRESSION.upgrades.magnetField.tier, 0);
});

test('a partial or malformed upgrade does not reset valid wallet, settings or achievements', () => {
  const { progression } = loadStore({
    shards: 789, highScore: 98765, selectedChassis: '__proto__',
    upgrades: { emergencyBarrier: { tier: 3 }, magnetField: { tier: 999, costs: null }, comboCapacitor: null },
    settings: { soundFxEnabled: false, crtEnabled: 'false', bloomMode: 'broken' },
    achievements: { first_blood: true, combo_10: false },
    highScoreEntries: [null, { initials: 'ACE', score: 98765, wave: 6 }, { score: 'bad' }],
  });
  const data = progression.getData();
  assert.equal(data.shards, 789); assert.equal(data.highScore, 98765);
  assert.equal(data.selectedChassis, 'vanguard');
  assert.equal(data.upgrades.emergencyBarrier.tier, 3);
  assert.equal(data.upgrades.emergencyBarrier.costs[3], 600);
  assert.equal(data.upgrades.magnetField.tier, 5); assert.equal(data.upgrades.comboCapacitor.tier, 0);
  assert.equal(data.settings.soundFxEnabled, false); assert.equal(data.settings.crtEnabled, true);
  assert.equal(data.settings.bloomMode, 'high'); assert.equal(data.achievements.first_blood, true);
  assert.equal(data.highScoreEntries.length, 1); assert.equal(data.highScoreEntries[0].initials, 'ACE');
});

test('valid chassis and palette unlocks survive migration and invalid selections cannot crash a run', () => {
  const { progression, storage } = loadStore({
    shards: 1000, selectedChassis: 'phantom', chassisUnlocked: { vanguard: false, phantom: true },
    selectedPalette: 'matrix', palettesUnlocked: ['tokyo', 'matrix', 'matrix', 'invalid'],
  });
  const data = progression.getData();
  assert.equal(data.selectedChassis, 'phantom'); assert.equal(data.chassisUnlocked.vanguard, true);
  assert.equal(data.selectedPalette, 'matrix'); assert.equal(data.palettesUnlocked.length, 2);
  assert.equal(JSON.parse(storage.get('pocket_neon_save_v2')).schemaVersion, 3);
  const locked = loadStore({ selectedChassis: 'titan', chassisUnlocked: { titan: false } }).progression.getData();
  assert.equal(locked.selectedChassis, 'vanguard');
});

test('a record survives reloading without submitting initials; invalid transactions cannot corrupt the wallet', () => {
  const { progression, storage } = loadStore({ shards: 321 });
  assert.equal(progression.recordHighScore(76543), 76543);
  const reloaded = loadStore(JSON.parse(storage.get('pocket_neon_save_v2'))).progression;
  assert.equal(reloaded.getData().highScore, 76543);
  assert.equal(reloaded.recordHighScore(Infinity), 76543);
  assert.equal(reloaded.spendShards(-50), false); assert.equal(reloaded.spendShards(NaN), false);
  assert.equal(reloaded.addShards(NaN), 321);
});

test('Cambodia palettes and Angkor Garuda chassis unlock and persist cleanly', () => {
  const { progression, storage } = loadStore({ shards: 500 });
  assert.equal(progression.selectPalette('angkor'), true);
  assert.equal(progression.getData().shards, 500, 'Angkor Wat Gold is free to unlock');
  assert.equal(progression.selectPalette('bayon'), true);
  assert.equal(progression.getData().shards, 380);
  assert.equal(progression.unlockChassis('garuda'), true);
  assert.equal(progression.getData().shards, 30);
  assert.equal(progression.getData().selectedChassis, 'garuda');
  const reloaded = loadStore(JSON.parse(storage.get('pocket_neon_save_v2'))).progression.getData();
  assert.equal(reloaded.selectedPalette, 'bayon');
  assert.equal(reloaded.palettesUnlocked.includes('angkor'), true);
  assert.equal(reloaded.selectedChassis, 'garuda');
  assert.equal(reloaded.chassisUnlocked.garuda, true);
});
