/* Harpoon Clepsydra — Math & utility helpers */
(function (root) {
  const HC = (root.HC = root.HC || {});

  HC.Utils = {
    clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    },

    lerp(a, b, t) {
      return a + (b - a) * t;
    },

    rand(min, max) {
      return min + Math.random() * (max - min);
    },

    randInt(min, max) {
      return Math.floor(min + Math.random() * (max - min + 1));
    },

    dist(x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      return Math.hypot(dx, dy);
    },

    loadHighScore(key) {
      try {
        const raw = localStorage.getItem(key);
        const num = parseInt(raw, 10);
        return Number.isFinite(num) && num > 0 ? num : 0;
      } catch {
        return 0;
      }
    },

    saveHighScore(key, score) {
      try {
        localStorage.setItem(key, String(Math.floor(score)));
      } catch {
        // Ignore storage errors (private mode, etc.)
      }
    },
  };
})(window);
