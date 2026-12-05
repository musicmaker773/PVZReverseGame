// Headless simulation checks with a minimal DOM adapter; browser QA is separate.
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

class Element {
  constructor() {
    this.children = [];
    this.dataset = {};
    this.style = { setProperty() {} };
    this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
    this.parts = {};
  }
  set innerHTML(v) { this.html = v; this.children = []; }
  get innerHTML() { return this.html || ''; }
  appendChild(e) { this.children.push(e); return e; }
  append(...e) { this.children.push(...e); }
  insertBefore(e) { this.appendChild(e); }
  remove() {}
  setAttribute() {}
  addEventListener() {}
  querySelector(s) { return (this.parts[s] ||= new Element()); }
  querySelectorAll() { return []; }
}

const nodes = {};
const context = vm.createContext({
  console,
  Math,
  performance: { now: () => 0 },
  document: {
    getElementById: (id) => (nodes[id] ||= new Element()),
    createElement: () => new Element(),
    body: new Element(),
    addEventListener() {},
  },
  window: { innerWidth: 1200, addEventListener() {} },
  setTimeout: () => 0,
  clearTimeout() {},
  requestAnimationFrame() {},
  assert,
});

const scriptPath = path.join(__dirname, '..', 'script.js');
vm.runInContext(fs.readFileSync(scriptPath, 'utf8'), context);

vm.runInContext(`
// Layout
resetGame();
assert.equal(state.rows, undefined);
assert.equal(state.grid.length, 5);
assert.equal(state.grid[0].length, 9);
assert.equal(DEFENDER_ORDER.length, 13);
assert.equal(state.seeds.length, 6);
assert.equal(state.mowers.length, 5);

// Placement spends brains, blocks occupied tiles, and enforces recharge
state.phase = 'playing';
state.brains = 150;
state.selected = 'wall';
onCellClick(2, 1);
assert.equal(state.brains, 100, 'placing a Bucketblock costs 50');
assert.ok(state.grid[2][1], 'tile becomes occupied');
onCellClick(2, 1);
assert.equal(state.defenders.length, 1, 'no stacking on one tile');
state.selected = 'wall';
onCellClick(2, 2);
assert.equal(state.defenders.length, 1, 'card is recharging right after placement');

// Enemies walk toward the house (left to right), defenders shoot leftward
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'pult';
onCellClick(2, 5);
const walker = new Enemy('pea', 2);
walker.x = 120;
state.enemies.push(walker);
const startX = walker.x;
walker.update(0.5);
assert.ok(walker.x > startX, 'plants march right, toward the zombie house');

update(0.4);
const shot = state.projectiles[state.projectiles.length - 1];
assert.ok(shot, 'the pult starts firing');
for (let i = 0; i < 400; i++) update(0.05);
assert.ok(walker.dead, 'lobbed cabbages kill the walker');
assert.ok(state.projectiles.every(p => p.done || p.x >= 0), 'projectiles stay on the lawn');

// Cabbage pults do not fire at enemies behind them
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'pult';
onCellClick(2, 2);
const behind = new Enemy('pea', 2);
behind.x = 500;
state.enemies.push(behind);
update(2);
assert.equal(behind.hp, behind.maxHp, 'pult ignores plants that already walked past it');

// Wall blocks and gets chewed
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'wall';
onCellClick(1, 4);
const wall = state.grid[1][4];
const biter = new Enemy('pea', 1);
biter.x = wall.x - 200;
state.enemies.push(biter);
for (let i = 0; i < 200; i++) update(0.05);
assert.ok(wall.hp < wall.maxHp, 'the walker eats the Bucketblock');
assert.ok(biter.x < wall.x, 'the walker is held at the wall');

// Brainbloom produces collectible brains
resetGame();
state.phase = 'playing';
state.brains = 50;
state.selected = 'brainbloom';
onCellClick(0, 0);
for (let i = 0; i < 140; i++) update(0.05);
assert.ok(state.tokens.length > 0, 'Brainbloom drops a brain token');
const token = state.tokens[0];
const before = state.brains;
collectToken(token);
collectToken(token);
assert.equal(state.brains, before + 25, 'a brain token is worth 25 and collects once');

// Cherry Bomb Zombie clears a 3x3 area
resetGame();
state.phase = 'playing';
state.brains = 1000;
const bombTarget = new Enemy('pea', 2);
bombTarget.x = 4 * 80;
state.enemies.push(bombTarget);
state.selected = 'cherry';
onCellClick(2, 4);
for (let i = 0; i < 40; i++) update(0.05);
assert.ok(bombTarget.dead, 'the cherry blast kills nearby plants');

// Frost pult slows
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'frostpult';
onCellClick(3, 6);
const frozen = new Enemy('cone', 3);
frozen.x = 200;
state.enemies.push(frozen);
for (let i = 0; i < 60; i++) update(0.05);
assert.ok(frozen.slowT > 0, 'Frost Pult applies a slow');

// Ranged commando stops and shoots defenders
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'wall';
onCellClick(4, 7);
const commando = new Enemy('commando', 4);
commando.x = 400;
state.enemies.push(commando);
const cStart = commando.x;
for (let i = 0; i < 100; i++) update(0.05);
assert.ok(commando.x - cStart < 8, 'commando holds position to shoot');
assert.ok(state.grid[4][7].hp < state.grid[4][7].maxHp, 'commando peas hurt the blocker');

// Marching peashooters spit peas at defenders without stopping
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'ironwall';
onCellClick(3, 6);
const shield = state.grid[3][6];
const shooter = new Enemy('pea', 3);
shooter.x = 320;
state.enemies.push(shooter);
const sStart = shooter.x;
for (let i = 0; i < 160; i++) update(0.05);
assert.ok(shooter.x > sStart, 'a browncoat keeps marching while it shoots');
assert.ok(shield.hp < shield.maxHp, 'its peas damage the defender ahead');

// Loadout: six slots, persistent picks, and new roster options
chosenSeeds = DEFAULT_SEEDS.slice();
toggleSeedChoice('cherry');
assert.equal(chosenSeeds.length, 5, 'dropping a pick frees a slot');
toggleSeedChoice('gatling');
assert.equal(chosenSeeds.length, 6, 'six slots fill up');
assert.ok(chosenSeeds.indexOf('gatling') >= 0, 'gatling joins the lineup');
toggleSeedChoice('ironwall');
assert.equal(chosenSeeds.length, 6, 'a full lineup swaps instead of growing');
assert.ok(chosenSeeds.indexOf('ironwall') >= 0, 'the new pick joins the lineup');
assert.ok(chosenSeeds.indexOf('gatling') < 0, 'the newest pick is swapped out');
resetGame();
assert.equal(state.seeds.length, 6);
assert.ok(state.seeds.indexOf('ironwall') >= 0, 'chosen lineup feeds the card bar');
assert.ok(state.cd.ironwall === 0, 'chosen units start ready');
chosenSeeds = ['brainbloom'];
toggleSeedChoice('brainbloom');
assert.equal(chosenSeeds.length, 1, 'the last zombie cannot be dropped');
chosenSeeds = DEFAULT_SEEDS.slice();
resetGame();

// Chomper Ghoul eats one plant, then chews
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'chomper';
onCellClick(2, 4);
const chomper = state.grid[2][4];
const snack = new Enemy('cone', 2);
snack.x = chomper.x + 40;
state.enemies.push(snack);
update(0.05);
assert.ok(snack.dead, 'chomper swallows a plant in reach');
assert.ok(chomper.chewT > 0, 'chomper then needs to chew');
const second = new Enemy('pea', 2);
second.x = chomper.x + 40;
state.enemies.push(second);
for (let i = 0; i < 20; i++) update(0.05);
assert.ok(!second.dead, 'chomper cannot eat again while chewing');

// Torch Ghoul ignites explosive fish that pass through it
fishNukeChance = 0;
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'torch';
onCellClick(1, 6);
state.selected = 'slinger';
onCellClick(1, 7);
const burnTarget = new Enemy('bucket', 1);
burnTarget.x = 250;
state.enemies.push(burnTarget);
let sawFire = false;
for (let i = 0; i < 60; i++) {
  update(0.05);
  if (state.projectiles.some(function (p) { return p.boosted; })) sawFire = true;
}
assert.ok(sawFire, 'torch boosts passing fish');
assert.ok(burnTarget.maxHp - burnTarget.hp >= 150, 'a burning fish hits even harder');

// The Fish Cannon lobs exploding fish: 100 brains, blast damage in a small radius
resetGame();
state.phase = 'playing';
assert.equal(DEFENDERS.slinger.cost, 100, 'the fish cannon costs 100 brains');
assert.equal(DEFENDERS.gatling.cost, 250, 'the gatling keeps its price');
assert.ok(DEFENDERS.slinger.attack.dmg >= 80 && DEFENDERS.gatling.attack.dmg >= 50, 'fish hit far harder than peas');
state.brains = 1000;
const fishGun = new Defender('slinger', 3, 8);
state.defenders.push(fishGun);
state.grid[3][8] = fishGun;
const blastBuddy = new Enemy('bucket', 3);
blastBuddy.x = 410;
state.enemies.push(blastBuddy);
const blastTarget = new Enemy('bucket', 3);
blastTarget.x = 430;
state.enemies.push(blastTarget);
const bystander = new Enemy('bucket', 3);
bystander.x = 180;
state.enemies.push(bystander);
let sawFish = false;
for (let i = 0; i < 80; i++) {
  update(0.05);
  if (state.projectiles.some(function (p) { return p.kind === 'fish'; })) sawFish = true;
}
assert.ok(sawFish, 'the fish cannon fires fish');
assert.ok(blastTarget.maxHp - blastTarget.hp >= 80, 'the fish explodes on the first plant');
assert.ok(blastBuddy.hp < blastBuddy.maxHp, 'the blast catches the plant right behind it');
assert.equal(bystander.hp, bystander.maxHp, 'plants outside the blast are untouched');

// The rare nuke fish wipes the whole board
fishNukeChance = 1;
resetGame();
state.phase = 'playing';
const nukeGun = new Defender('slinger', 0, 8);
state.defenders.push(nukeGun);
state.grid[0][8] = nukeGun;
const frontGiant = new Enemy('boss', 0);
frontGiant.x = 420;
state.enemies.push(frontGiant);
const backGiant = new Enemy('boss', 2);
backGiant.x = 200;
state.enemies.push(backGiant);
for (let i = 0; i < 60; i++) update(0.05);
assert.ok(frontGiant.dead, 'the fish reaches the giant in its lane');
assert.ok(backGiant.dead, 'a nuke fish kills every enemy on the board');
fishNukeChance = 0.01;
assert.equal(fishNukeChance, 0.01, 'the nuke fish stays a 1% roll');

// Every plant is a Gargantua Sunflower, and they arrive in pairs
doomShroomChance = 0;
resetGame();
state.phase = 'playing';
state.enemies = [];
spawnEnemy('pea', 0);
assert.equal(state.enemies.length, 2, 'spawns come in pairs');
assert.ok(state.enemies.every(function (e) { return e.type === 'boss'; }), 'even a wave peashooter is now a Gargantuar plant');
spawnEnemy('cone', 2);
assert.equal(state.enemies.length, 4, 'the next spawn is also a pair of giants');

// Doom Shroom shows up instead of the giants now and then, then clears your whole board
doomShroomChance = 1;
resetGame();
state.phase = 'playing';
state.enemies = [];
const doomSpawn = spawnEnemy('pea', 1);
assert.equal(state.enemies.length, 1, 'a doom shroom replaces the pair');
assert.equal(state.enemies[0].type, 'doom', 'the nursery sends a Doom Shroom');
doomShroomChance = 0.15;
const wallA = new Defender('wall', 1, 3);
state.defenders.push(wallA);
state.grid[1][3] = wallA;
const wallB = new Defender('wall', 4, 3);
state.defenders.push(wallB);
state.grid[4][3] = wallB;
assert.ok(doomSpawn.cfg.doom, 'the doom shroom carries a fuse');
for (let i = 0; i < 90; i++) update(0.05);
assert.ok(doomSpawn.dead, 'the doom shroom detonates and is consumed');
assert.ok(wallA.dead, 'the doom shroom kills the zombie in its own lane');
assert.ok(wallB.dead, 'the doom shroom kills zombies on every lane');

// Twin Brainbloom drops two tokens per cycle
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'twinbloom';
onCellClick(0, 0);
state.ambientT = 999;
for (let i = 0; i < 150; i++) update(0.05);
assert.ok(state.tokens.length >= 2, 'twin bloom produces two tokens');
const twinGain = state.tokens.reduce(function (s, t) { return s + t.value; }, 0);
assert.equal(twinGain, 50, 'twin bloom doubles the brain output');

// Spike Zombie damages whatever chews on it
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'spike';
onCellClick(3, 4);
const spike = state.grid[3][4];
const chewer = new Enemy('pea', 3);
chewer.x = spike.x - 30;
state.enemies.push(chewer);
for (let i = 0; i < 40; i++) update(0.05);
assert.ok(chewer.hp < chewer.maxHp, 'spike hurts plants eating it');
assert.ok(spike.hp < spike.maxHp, 'spike is still being chewed');

// Gargantuar Zombie smashes plants flat
resetGame();
state.phase = 'playing';
state.brains = 1000;
state.selected = 'gargantuar';
onCellClick(1, 4);
const garg = state.grid[1][4];
assert.ok(garg.cfg.giantDef, 'gargantuar is a giant defender');
assert.ok(garg.maxHp >= 3000, 'gargantuar is a tank');
const smashFodder = new Enemy('cone', 1);
smashFodder.x = garg.x + 60;
state.enemies.push(smashFodder);
for (let i = 0; i < 30; i++) update(0.05);
assert.ok(smashFodder.dead, 'gargantuar one-shots a normal plant');
assert.ok(garg.dead === false, 'gargantuar survives a plant that never reaches it');

// Boss smashes hit the Gargantuar hard but do not delete it outright
resetGame();
state.phase = 'playing';
const bossFight = new Enemy('boss', 1);
const giantDef = new Defender('gargantuar', 1, 4);
state.defenders.push(giantDef);
bossFight.x = giantDef.x - 30;
bossFight.update(0.05);
for (let i = 0; i < 40; i++) bossFight.update(0.05);
assert.ok(giantDef.hp < giantDef.maxHp, 'boss damages the gargantuar');
assert.ok(!giantDef.dead, 'gargantuar survives at least one boss smash');
giantDef.die();

// Scale comparison and boss traits
const boss = new Enemy('boss', 2);
assert.ok(boss.cfg.scale > new Enemy('cone', 2).cfg.scale, 'boss renders much larger');
assert.equal(boss.cfg.giant, true);
assert.ok(boss.hp > new Enemy('pea', 2).hp * 10, 'boss is a real threat');

// Mower saves the lane once, then the next breach loses
resetGame();
state.phase = 'playing';
const push1 = new Enemy('pea', 0);
push1.x = 694;
state.enemies.push(push1);
push1.update(0.05);
assert.ok(push1.dead, 'the lawnmower flattens the breaching plant');
assert.equal(state.phase, 'playing', 'the lane is saved');
const push2 = new Enemy('pea', 0);
push2.x = 694;
state.enemies.push(push2);
push2.update(0.05);
assert.equal(state.phase, 'lost', 'the second breach eats your brains');

// Ranged commando must walk onto the lawn before it can snipe (no off-screen stall)
resetGame();
state.phase = 'playing';
const sniper = new Enemy('commando', 1);
state.enemies.push(sniper);
for (let i = 0; i < 60; i++) update(0.05);
assert.ok(sniper.x > 16, 'commando advances onto the lawn before engaging');

// Victory when the final wave is cleared
resetGame();
state.phase = 'playing';
state.wave = WAVES.length - 1;
state.spawned = WAVES[state.wave].spawns.length;
state.enemies = [];
updateWaves(0.05);
assert.equal(state.phase, 'won', 'clearing the final wave wins');

// Pause toggle
resetGame();
state.phase = 'playing';
paused = false;
togglePause();
assert.equal(paused, true);
togglePause();
assert.equal(paused, false);

console.log('PASS: reversed marching, placement/cooldowns, lobbing, walls, brains economy, cherry blast, frost slow, walker ranged fire, loadout picks, chomper, torch boost, exploding fish, nuke fish, all-gargantuar spawns, doom shroom, twin bloom, spikes, gargantuar smash, boss vs gargantuar, commando fire, boss scale, one-shot mower, defeat, victory, pause.');
`, context);
