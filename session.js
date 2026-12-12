// UI state and fixed-step scheduling are separate from browser APIs for regression checks.
const directions = [['ArrowUp', 1], ['ArrowDown', 2], ['ArrowLeft', 3], ['ArrowRight', 4]];
const direction = keys => directions.find(([key]) => keys.has(key))?.[1] || 0;
export class GameSession {
  constructor(core) {
    this.core = core; this.held = new Set(); this.pressed = new Set(); this.events = []; this.accumulator = 0;
    this.view = { menu: true, help: false, ranking: false, paths: false, muted: true, readyTime: 0, time: 0, recorded: false, scene: -1, highScore: 0 };
    core._web_reset(0); this.refresh();
  }
  refresh() {
    this.state = JSON.parse(this.core.UTF8ToString(this.core._web_snapshot(this.view.paths ? 1 : 0)));
    this.events.push(...this.state.events); this.view.highScore = Math.max(this.view.highScore, this.state.score);
    if (this.state.phase === 4 && this.state.stage === 3 && !this.state.practice && !this.view.recorded) {
      this.view.recorded = true; this.view.ranking = true; this.clearInput();
    }
  }
  clearInput() { this.held.clear(); this.pressed.clear(); this.accumulator = 0; this.core._web_clear_input(); }
  newGame() {
    this.core._web_reset(0); Object.assign(this.view, { menu: false, help: false, ranking: false, readyTime: 1.2, recorded: false, scene: -1 });
    this.clearInput(); this.refresh();
  }
  command(code) {
    const v = this.view, s = this.state;
    if (code === 'KeyN' || code === 'KeyM') { v.muted = code === 'KeyM'; return; }
    if (v.ranking) {
      if (code === 'Enter') { v.ranking = false; this.clearInput(); }
      return;
    }
    if (code === 'KeyR') { v.ranking = true; this.clearInput(); return; }
    if (code === 'KeyH' || code === 'F1') { v.help = !v.help; this.clearInput(); return; }
    if (v.help) { if (code === 'Escape') { v.help = false; this.clearInput(); } return; }
    if (code === 'F2') { v.paths = !v.paths; this.refresh(); return; }
    if (code === 'F4') { this.newGame(); return; }
    if (code === 'F3') {
      v.scene = (v.scene + 1) % 6; this.core._web_load_scene(v.scene);
      Object.assign(v, { menu: false, help: false, readyTime: 0, recorded: false }); this.clearInput(); this.refresh(); return;
    }
    if (code === 'Escape') { v.menu = true; v.readyTime = 0; this.clearInput(); return; }
    if (v.menu) { if (code === 'Space' || code === 'Digit1') this.newGame(); return; }
    if (v.readyTime > 0) {
      if (code === 'Space' || code === 'Enter') { v.readyTime = 0; this.clearInput(); }
      return;
    }
    if (code === 'KeyP' && (s.phase === 0 || s.phase === 1)) { this.core._web_pause(); this.clearInput(); this.refresh(); return; }
    if (s.phase === 2 && !s.practice && (code === 'Space' || code === 'Enter')) {
      this.core._web_next_stage(); v.readyTime = 1.2; this.clearInput(); this.refresh(); return;
    }
    if ((s.phase === 3 || s.phase === 4) && code === 'Space') { this.newGame(); return; }
    if (s.phase === 0 && code === 'KeyQ') { this.core._web_cycle_bomb(); this.refresh(); }
  }
  press(code) {
    if (this.held.has(code)) return;
    const wasBlocked = this.view.menu || this.view.help || this.view.ranking || this.view.readyTime > 0 || this.state.phase !== 0;
    this.held.add(code); this.command(code);
    // UI actions never leak the same Space/Enter edge into bomb placement.
    if (!wasBlocked && !this.view.menu && !this.view.help && !this.view.ranking && !this.view.readyTime && !this.state.phase &&
        (directions.some(([key]) => key === code) || code === 'Space' || code === 'KeyE')) this.pressed.add(code);
  }
  release(code) { this.held.delete(code); }
  suspend() {
    this.clearInput();
    if (!this.view.menu && this.state.phase === 0 && this.view.readyTime <= 0) { this.core._web_pause(); this.refresh(); }
  }
  tick(dt) {
    const v = this.view; dt = Math.min(Math.max(dt, 0), .1); v.time += dt;
    if (v.menu || v.help || v.ranking || this.state.phase !== 0) { this.accumulator = 0; return; }
    if (v.readyTime > 0) { v.readyTime = Math.max(0, v.readyTime - dt); this.accumulator = 0; return; }
    this.accumulator += dt; let first = true, stepped = false;
    while (this.accumulator >= 1 / 120) {
      this.core._web_step(direction(this.pressed), direction(this.held), first ? 1 : 0, this.pressed.has('Space') ? 1 : 0, this.pressed.has('KeyE') ? 1 : 0);
      this.accumulator -= 1 / 120; first = false; stepped = true;
    }
    if (stepped) { this.pressed.clear(); this.refresh(); }
  }
}
