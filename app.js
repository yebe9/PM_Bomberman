import createCore from './game-core.js';
import { Renderer } from './render.js';
import { GameAudio } from './audio.js';
import { GameSession } from './session.js';

const canvas = document.querySelector('#board'), renderer = new Renderer(canvas), audio = new GameAudio();
const status = document.querySelector('#status');
let session, previous = 0, announcement = '';
const handled = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Escape',
  'KeyQ', 'KeyE', 'KeyN', 'KeyM', 'KeyP', 'KeyR', 'KeyH', 'Digit1', 'F1', 'F2', 'F3', 'F4', 'F5']);
document.querySelector('#retry').addEventListener('click', () => location.reload());
function resize() {
  const host = canvas.parentElement, box = host.getBoundingClientRect(), style = getComputedStyle(host);
  renderer.resize(box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
    box.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
}
new ResizeObserver(resize).observe(canvas.parentElement);
function screenshot() {
  const link = document.createElement('a'); link.download = 'bomberman.png'; link.href = canvas.toDataURL('image/png'); link.click();
}
function activate(code) {
  if (!session) return;
  void audio.unlock();
  if (code === 'F5') { screenshot(); return; }
  session.press(code); audio.setMuted(session.view.muted); syncUI();
}
function release(code) { session?.release(code); }
document.addEventListener('keydown', event => {
  if (!session || event.ctrlKey || event.metaKey || event.altKey || !handled.has(event.code) || event.target.matches('input, textarea, select')) return;
  // Keep native Enter/Space activation for focused toolbar buttons.
  if (event.target.closest('button') && (event.code === 'Enter' || event.code === 'Space')) return;
  event.preventDefault(); if (!event.repeat) activate(event.code);
});
document.addEventListener('keyup', event => { if (handled.has(event.code)) release(event.code); });
canvas.addEventListener('pointerdown', () => { canvas.focus({ preventScroll: true }); void audio.unlock(); });
window.addEventListener('blur', () => { session?.suspend(); syncUI(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { session?.suspend(); syncUI(); } });
for (const button of document.querySelectorAll('[data-key]')) {
  const key = button.dataset.key;
  button.addEventListener('pointerdown', event => {
    event.preventDefault(); button.setPointerCapture(event.pointerId); button.classList.add('held'); activate(key);
  });
  const end = () => { button.classList.remove('held'); release(key); };
  button.addEventListener('pointerup', end); button.addEventListener('pointercancel', end); button.addEventListener('lostpointercapture', end);
}
for (const button of document.querySelectorAll('[data-action]')) button.addEventListener('click', async () => {
  if (!session) return;
  void audio.unlock();
  const action = button.dataset.action;
  if (action === 'fullscreen') {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.querySelector('#game').requestFullscreen(); } catch { /* Unsupported embedding. */ }
  } else {
    if (action === 'start') {
      // Ranking's return action also works with touch controls.
      if (session.view.ranking) session.command('Enter'); else session.newGame();
    } else if (action === 'ranking') session.command(session.view.ranking ? 'Enter' : 'KeyR');
    else if (action === 'pause') session.command('KeyP');
    else if (action === 'help') session.command('KeyH');
    else if (action === 'sound') session.command(session.view.muted ? 'KeyN' : 'KeyM');
    audio.setMuted(session.view.muted); syncUI(); canvas.focus({ preventScroll: true });
  }
});
function syncUI() {
  if (!session) return;
  const { view: v, state: s } = session;
  document.querySelector('#start').textContent = v.ranking ? 'Back (Enter)' : v.menu ? 'Start' : 'New game';
  document.querySelector('#ranking').textContent = v.ranking ? 'Close ranking' : 'Ranking';
  document.querySelector('#pause').textContent = s.phase === 1 ? 'Resume' : 'Pause';
  document.querySelector('#pause').disabled = v.menu || v.help || v.ranking || v.readyTime > 0 || (s.phase !== 0 && s.phase !== 1);
  document.querySelector('#sound').textContent = `Sound: ${v.muted ? 'off' : 'on'}`;
  document.querySelector('#sound').setAttribute('aria-pressed', String(!v.muted));
  document.querySelector('#help').setAttribute('aria-pressed', String(v.help));
  const message = v.ranking ? 'Ranking. Loading. Coming soon. Press Enter to exit.' : v.help ? 'How to play. Press H to return.' : v.menu ? 'Press Space to start.' :
    s.phase === 1 ? 'Paused. Press P to resume.' : s.phase === 2 ? 'Stage clear. Press Space for next stage.' : s.phase === 3 ? 'Game over. Press Space to retry.' : s.phase === 4 ? 'Final stage clear.' : `Stage ${s.stage}. ${s.lives} lives.`;
  if (message !== announcement) { status.textContent = message; announcement = message; }
}
function frame(time) {
  session.tick(previous ? (time - previous) / 1000 : 0); previous = time;
  audio.events(session.events.splice(0));
  audio.tick(!session.view.menu && !session.view.help && !session.view.ranking && session.state.phase === 0);
  renderer.draw(session.state, session.view); syncUI(); requestAnimationFrame(frame);
}
try {
  const [core] = await Promise.all([createCore(), renderer.init()]);
  session = new GameSession(core); resize(); document.querySelector('#boot').hidden = true;
  syncUI(); canvas.focus({ preventScroll: true }); requestAnimationFrame(frame);
} catch (error) {
  console.error('Game initialization failed:', error);
  document.querySelector('.spinner').hidden = true;
  document.querySelector('#boot-message').textContent = 'Unable to load the game. Reload this page or check your connection.';
  document.querySelector('#retry').hidden = false; status.textContent = 'Unable to load the game.';
}
