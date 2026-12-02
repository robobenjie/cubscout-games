import { boardRows, boardColumns, createArena } from "./arena.js";
import {
  buyLife, buyShield, coinsPerRow, lifeCost, readWallet, settleRow, shieldCapacity, shieldCost, walletKey
} from "./wallet.js";

const canvas = document.getElementById("game");
const scoreLabel = document.getElementById("score");
const bestLabel = document.getElementById("best");
const fpsLabel = document.getElementById("fps");
const status = document.getElementById("status");
const statusText = document.getElementById("status-text");
const announcement = document.getElementById("announcement");
const meter = document.getElementById("meter");
const countdown = document.getElementById("countdown");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startButton = document.getElementById("start");
const homeText = document.getElementById("home-text");
const homePanel = document.getElementById("home-panel");
const shopPanel = document.getElementById("shop-panel");
const resultPanel = document.getElementById("result-panel");
const openShopButton = document.getElementById("open-shop");
const shopBackButton = document.getElementById("shop-back");
const replayButton = document.getElementById("replay");
const homeButton = document.getElementById("go-home");
const coinsLabel = document.getElementById("coins");
const livesLabel = document.getElementById("lives");
const shieldStatus = document.getElementById("shield-status");
const shieldLabel = document.getElementById("shield-hits");
const shieldUnit = document.getElementById("shield-hit-unit");
const shopCoins = document.getElementById("shop-coins");
const shopMessage = document.getElementById("shop-message");
const lifeButton = document.getElementById("buy-life");
const shieldButton = document.getElementById("buy-shield");
const shopButtons = [lifeButton, shieldButton];

const lossChance = 0.3;
const traps = [
  { kind: "explosion", warning: "Explosions incoming!", impact: "Boom!", hit: "An explosion caught you!" },
  { kind: "laser", warning: "Lasers incoming!", impact: "Zap!", hit: "A laser caught you!" },
  { kind: "arrows", warning: "Arrows incoming!", impact: "Thunk!", hit: "An arrow caught you!" }
];
const directions = {
  arrowleft: -1, a: -1, arrowright: 1, d: 1
};
const firstRow = boardRows - 1;
const centerCol = Math.floor(boardColumns / 2);
const bestScoreKey = "tile-trap-course-best";
const game = {
  phase: "menu", row: firstRow, col: centerCol, dangerCol: null, trap: traps[0],
  impactProgress: 0, hit: false, shieldActive: false
};
const warningDuration = 1;
const impactDuration = 0.85;
const advancePhase = {
  ready: beginWarning,
  warning: landTrap,
  impact: finishImpact,
  between: startRound,
  finishing: winCourse
};
let timeLeft = 0;
let score = 0;
let best = 0;
let trapBag = [];
let previousTime = 0;
let fpsTime = 0;
let fpsFrames = 0;
let padDirection = 0;
let padRepeatAt = 0;
let padConfirm = false;
let padShop = false;
let padBack = false;
let shopChoice = 0;
let shopBusy = false;
let arena;

try { best = Math.min(boardRows, Number(localStorage.getItem(bestScoreKey)) || 0); }
catch { /* A blocked score save should not interrupt the game. */ }

function updateScores() {
  scoreLabel.textContent = score + "/" + boardRows;
  bestLabel.textContent = best + "/" + boardRows;
}

function updateInventory(wallet) {
  coinsLabel.textContent = shopCoins.textContent = wallet.coins;
  livesLabel.textContent = wallet.lives;
  shieldLabel.textContent = wallet.shieldHits;
  shieldUnit.textContent = wallet.shieldHits === 1 ? "hit" : "hits";
  shieldStatus.hidden = wallet.shieldHits === 0;
  game.shieldActive = wallet.shieldHits > 0;
  lifeButton.dataset.affordable = String(wallet.coins >= lifeCost);
  shieldButton.dataset.affordable = String(wallet.coins >= shieldCost && !game.shieldActive);
  shieldButton.textContent = game.shieldActive ? "Equipped" : shieldCost + " coins";
  shieldButton.setAttribute("aria-label", game.shieldActive
    ? "Shield equipped, " + remainingHits(wallet.shieldHits)
    : "Buy a shield for " + shieldCost + " coins");
}

function remainingHits(hits) {
  return hits + (hits === 1 ? " hit left" : " hits left");
}

function showOverlay(screen) {
  homePanel.hidden = screen !== "home";
  shopPanel.hidden = screen !== "shop";
  resultPanel.hidden = screen !== "result";
  overlay.dataset.screen = screen;
  if (screen !== "result") delete overlay.dataset.result;
  overlay.hidden = false;
}

function showHome() {
  game.phase = "menu";
  game.row = firstRow;
  game.col = centerCol;
  game.dangerCol = null;
  game.hit = false;
  score = 0;
  arena.reset(game.row, game.col);
  status.hidden = true;
  updateScores();
  updateInventory(readWallet());
  showOverlay("home");
  startButton.focus({ preventScroll: true });
}

function selectShopItem(index) {
  shopChoice = index;
  shopButtons.forEach((button, choice) => { button.dataset.selected = String(choice === index); });
}

function openShop() {
  if (game.phase !== "menu") return;
  game.phase = "shop";
  shopChoice = 0;
  shopButtons.forEach((button) => { delete button.dataset.selected; });
  shopMessage.textContent = "";
  updateInventory(readWallet());
  showOverlay("shop");
  shopBackButton.focus({ preventScroll: true });
}

async function purchase(shield) {
  if (game.phase !== "shop" || shopBusy) return;
  shopBusy = true;
  try {
    const { wallet, result } = await (shield ? buyShield() : buyLife());
    updateInventory(wallet);
    if (result === "short") {
      const missing = (shield ? shieldCost : lifeCost) - wallet.coins;
      shopMessage.textContent = "You need " + missing + " more coins.";
    } else if (result === "equipped") {
      shopMessage.textContent = "Your shield has " + remainingHits(wallet.shieldHits) + ".";
    } else {
      shopMessage.textContent = shield ? "Shield ready for " + shieldCapacity + " hits." : "Extra life added.";
    }
  } finally {
    shopBusy = false;
  }
}

function announce(message) {
  const warning = game.phase === "warning";
  statusText.textContent = message;
  status.dataset.phase = game.phase;
  meter.hidden = !warning;
  if (warning) countdown.style.transform = "scaleX(1)";
  announcement.textContent = message;
}

function canStart() {
  return ["menu", "lost", "won"].includes(game.phase);
}

function startGame() {
  if (!canStart()) return;
  game.row = firstRow;
  game.col = centerCol;
  game.hit = false;
  game.impactProgress = 0;
  trapBag = [];
  score = 0;
  arena.reset(game.row, game.col);
  updateScores();
  updateInventory(readWallet());
  overlay.hidden = true;
  status.hidden = false;
  startRound();
}

function startRound() {
  game.phase = "ready";
  game.dangerCol = null;
  const nextRow = firstRow - score;
  if (game.row !== nextRow) {
    game.row = nextRow;
    arena.step(game.row, game.col);
  }
  timeLeft = Math.max(0.6, 1.55 - 0.075 * score);
  announce("Pick a tile.");
}

function nextTrap() {
  // Draw from a shuffled bag so all three traps appear every three rounds.
  if (!trapBag.length) trapBag = [...traps];
  const index = Math.floor(Math.random() * trapBag.length);
  return trapBag.splice(index, 1)[0];
}

function beginWarning() {
  game.phase = "warning";
  game.trap = nextTrap();
  timeLeft = warningDuration;
  announce(game.trap.warning);
}

function landTrap() {
  game.phase = "impact";
  timeLeft = impactDuration;
  game.impactProgress = 0;
  // Roll once when the timer ends to see if the trap catches the player.
  game.hit = Math.random() < lossChance;
  const offset = game.hit ? 0 : 1 + Math.floor(Math.random() * (boardColumns - 1));
  game.dangerCol = (game.col + offset) % boardColumns;
  arena.impact(game.row, game.col);
  announce(game.trap.impact);
}

function showResult(result, title, message) {
  game.phase = result;
  status.hidden = true;
  overlay.dataset.result = result;
  overlayTitle.textContent = title;
  overlayText.textContent = message;
  showOverlay("result");
  announcement.textContent = title + ". " + message;
  replayButton.focus({ preventScroll: true });
}

async function finishImpact() {
  game.phase = "settling";
  const { wallet, result } = await settleRow(game.hit);
  updateInventory(wallet);
  if (result === "lost") {
    showResult("lost", "YOU LOSE", game.trap.hit + " You cleared " + score + " of " + boardRows + " rows.");
    return;
  }

  game.hit = false;
  score += 1;
  if (score > best) {
    best = score;
    try { localStorage.setItem(bestScoreKey, String(best)); }
    catch { /* Play continues even if the browser blocks storage. */ }
  }
  updateScores();
  if (score === boardRows) {
    game.phase = "finishing";
    game.row = -1;
    timeLeft = 0.38;
    arena.step(game.row, game.col);
    announce("Finish! +" + coinsPerRow + " coins");
    return;
  }
  game.phase = "between";
  timeLeft = result === "safe" ? 0.44 : 0.8;
  const message = { safe: "Safe!", shield: "Shield blocked it!", life: "Extra life saved you!" }[result];
  announce(message + " +" + coinsPerRow + " coins");
}

function winCourse() {
  showResult("won", "YOU WIN!", "You made it past all " + boardRows + " rows.");
}

function selectColumn(col) {
  if (game.phase !== "ready" && game.phase !== "warning") return;
  col = Math.max(0, Math.min(boardColumns - 1, col));
  if (col === game.col) return;
  game.col = col;
  arena.step(game.row, col);
}

function getPad() {
  try { return Array.from(navigator.getGamepads?.() ?? []).find(Boolean); }
  catch { return null; }
}

function readGamepad(now) {
  const pad = getPad();
  const stickX = pad?.axes[0] ?? 0;
  const pressed = (button) => Boolean(pad?.buttons[button]?.pressed);
  const side = pressed(15) - pressed(14);
  const direction = side || (Math.abs(stickX) > 0.55 ? Math.sign(stickX) : 0);
  const confirm = pressed(0);
  const shop = pressed(3);
  const back = pressed(1);
  if (shop && !padShop && game.phase === "menu") {
    openShop();
    selectShopItem(0);
  }
  if (back && !padBack && ["shop", "lost", "won"].includes(game.phase)) showHome();
  padShop = shop;
  padBack = back;

  if (direction && (direction !== padDirection || now >= padRepeatAt)) {
    if (game.phase === "shop") selectShopItem(direction < 0 ? 0 : 1);
    else selectColumn(game.col + direction);
    padRepeatAt = now + (direction === padDirection ? 160 : 265);
  }
  padDirection = direction;

  if (confirm && !padConfirm) {
    if (game.phase === "shop") purchase(shopChoice === 1);
    else startGame();
  }
  padConfirm = confirm;
}

function frame(now) {
  const elapsed = previousTime ? now - previousTime : 0;
  previousTime = now;
  const dt = Math.min(0.05, elapsed / 1000);
  readGamepad(now);

  const advance = advancePhase[game.phase];
  if (advance) {
    timeLeft -= dt;
    if (game.phase === "warning") {
      countdown.style.transform = "scaleX(" + Math.max(0, timeLeft / warningDuration) + ")";
    }
    if (game.phase === "impact") game.impactProgress = Math.min(1, 1 - timeLeft / impactDuration);
    if (timeLeft <= 0.000001) advance();
  }

  arena.draw(game, now, dt);
  if (elapsed > 0 && elapsed < 250) {
    fpsTime += elapsed;
    fpsFrames++;
    if (fpsTime >= 950) {
      fpsLabel.textContent = Math.round(fpsFrames * 1000 / fpsTime) + " FPS";
      fpsLabel.hidden = false;
      fpsTime = 0;
      fpsFrames = 0;
    }
  }

  requestAnimationFrame(frame);
}

function enableControls() {
  startButton.disabled = false;
  openShopButton.disabled = false;
  startButton.addEventListener("click", startGame);
  replayButton.addEventListener("click", startGame);
  openShopButton.addEventListener("click", openShop);
  shopBackButton.addEventListener("click", showHome);
  homeButton.addEventListener("click", showHome);
  lifeButton.addEventListener("click", () => purchase(false));
  shieldButton.addEventListener("click", () => purchase(true));
  window.addEventListener("storage", (event) => {
    if (event.key === walletKey) updateInventory(readWallet());
  });
  canvas.addEventListener("pointerdown", (event) => {
    const tile = arena.pick(event.clientX, event.clientY);
    if (tile?.row === game.row) selectColumn(tile.col);
  });
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "escape" && game.phase === "shop") {
      showHome();
    } else if ([" ", "enter"].includes(key) && canStart() && event.target?.tagName !== "BUTTON") {
      event.preventDefault();
      if (!event.repeat) startGame();
    } else if (Object.hasOwn(directions, key)) {
      event.preventDefault();
      if (!event.repeat) selectColumn(game.col + directions[key]);
    } else if (["1", "2", "3"].includes(key)) {
      selectColumn(Number(key) - 1);
    }
  });
}

updateScores();
updateInventory(readWallet());
try {
  arena = createArena(canvas);
  arena.resize();
  arena.reset(game.row, game.col);
  arena.draw(game, 0, 0);
  new ResizeObserver(arena.resize).observe(canvas);
  enableControls();
  requestAnimationFrame(frame);
} catch (error) {
  console.error(error);
  homeText.textContent = "This browser could not start 3D graphics. Try opening Tile Trap in another browser.";
  startButton.hidden = true;
  openShopButton.hidden = true;
}
