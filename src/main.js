/* Harpoon Clepsydra — Entry point */
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  window.game = new window.HC.Game(canvas);
});
