export const walletKey = "tile-trap-wallet";
export const coinsPerRow = 10;
export const lifeCost = 100;
export const shieldCost = 150;
export const shieldCapacity = 5;

let wallet = { coins: 0, lives: 0, shieldHits: 0 };
let storageAvailable = true;

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function readWallet() {
  if (storageAvailable) {
    try {
      const saved = JSON.parse(localStorage.getItem(walletKey));
      wallet = {
        coins: count(saved?.coins),
        lives: count(saved?.lives),
        shieldHits: Math.min(shieldCapacity, count(saved?.shieldHits ?? saved?.shieldRows))
      };
    } catch {
      storageAvailable = false;
    }
  }
  return { ...wallet };
}

async function changeWallet(change) {
  const commit = () => {
    wallet = readWallet();
    const result = change(wallet);
    if (storageAvailable) {
      try { localStorage.setItem(walletKey, JSON.stringify(wallet)); }
      catch { storageAvailable = false; }
    }
    return { wallet: { ...wallet }, result };
  };

  // Keep a purchase or row reward together if the game is open in several tabs.
  if (navigator.locks?.request) {
    let entered = false;
    try {
      return await navigator.locks.request(walletKey, () => {
        entered = true;
        return commit();
      });
    } catch (error) {
      if (entered) throw error;
    }
  }
  return commit();
}

export function buyLife() {
  return changeWallet((draft) => {
    if (draft.coins < lifeCost) return "short";
    draft.coins -= lifeCost;
    draft.lives++;
    return "bought";
  });
}

export function buyShield() {
  return changeWallet((draft) => {
    if (draft.shieldHits > 0) return "equipped";
    if (draft.coins < shieldCost) return "short";
    draft.coins -= shieldCost;
    draft.shieldHits = shieldCapacity;
    return "bought";
  });
}

export function settleRow(hit) {
  return changeWallet((draft) => {
    let result = "safe";
    if (hit) {
      if (draft.shieldHits > 0) {
        draft.shieldHits--;
        result = "shield";
      } else if (draft.lives > 0) {
        draft.lives--;
        result = "life";
      } else {
        return "lost";
      }
    }
    draft.coins += coinsPerRow;
    return result;
  });
}
