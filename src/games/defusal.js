import { sounds } from '../audio.js';
import { fx } from '../particles.js';

export class DefusalGame {
  constructor(onGameOver, onVictory) {
    this.onGameOver = onGameOver;
    this.onVictory = onVictory;

    this.timerEl = document.getElementById('defusal-timer');
    this.statusLightEl = document.getElementById('status-light');
    this.statusTextEl = document.getElementById('status-text');
    this.gridEl = document.getElementById('modules-grid');
    this.strike1El = document.getElementById('strike-1');
    this.strike2El = document.getElementById('strike-2');
    this.diffSelectEl = document.getElementById('defusal-diff-select');
    this.startBtn = document.getElementById('defusal-start-btn');

    this.timeRemaining = 90; // seconds
    this.timerInterval = null;
    this.strikes = 0;
    this.maxStrikes = 2;
    this.modules = [];
    this.isGameActive = false;

    this.diffSelectEl.addEventListener('change', () => this.startNewGame());
    this.startBtn.addEventListener('click', () => this.startNewGame());
  }

  startNewGame() {
    clearInterval(this.timerInterval);
    this.isGameActive = true;
    this.strikes = 0;
    this.updateStrikesUI();

    const diff = this.diffSelectEl.value;
    let moduleCount = 4;
    let duration = 90;

    if (diff === 'easy') {
      moduleCount = 3;
      duration = 120;
    } else if (diff === 'hard') {
      moduleCount = 5;
      duration = 60;
    }

    this.timeRemaining = duration;
    this.updateTimerDisplay();

    this.statusLightEl.className = 'status-light red blinking';
    this.statusTextEl.textContent = 'ARMED';
    this.timerEl.classList.remove('warning');

    this.generateModules(moduleCount);

    const startTime = Date.now();
    const endTime = startTime + this.timeRemaining * 1000;

    this.timerInterval = setInterval(() => {
      if (!this.isGameActive) return;
      const now = Date.now();
      const remainingMs = Math.max(0, endTime - now);
      this.timeRemaining = remainingMs / 1000;

      this.updateTimerDisplay();

      if (this.timeRemaining <= 15 && !this.timerEl.classList.contains('warning')) {
        this.timerEl.classList.add('warning');
        sounds.playWarningBeep();
      } else if (Math.floor(this.timeRemaining) % 2 === 0) {
        sounds.playTick(this.timeRemaining < 15);
      }

      if (this.timeRemaining <= 0) {
        this.triggerDetonation('時間切れ！時限爆弾が爆発しました。');
      }
    }, 50);

    sounds.playClick();
  }

  updateTimerDisplay() {
    const mins = Math.floor(this.timeRemaining / 60);
    const secs = Math.floor(this.timeRemaining % 60);
    const ms = Math.floor((this.timeRemaining % 1) * 100);
    const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
    this.timerEl.textContent = formatted;
  }

  updateStrikesUI() {
    this.strike1El.classList.toggle('active', this.strikes >= 1);
    this.strike2El.classList.toggle('active', this.strikes >= 2);
  }

  addStrike() {
    this.strikes++;
    this.updateStrikesUI();
    sounds.playWarningBeep();

    // Time penalty
    this.timeRemaining = Math.max(0, this.timeRemaining - 10);

    if (this.strikes >= this.maxStrikes) {
      this.triggerDetonation('ミス上限到達！爆発トラップが作動しました。');
    }
  }

  generateModules(count) {
    this.gridEl.innerHTML = '';
    this.modules = [];

    const types = ['wires', 'keypad', 'memory', 'dial'];
    for (let i = 0; i < count; i++) {
      const type = types[i % types.length];
      let mod = null;
      if (type === 'wires') mod = new WiresModule(i + 1, this);
      else if (type === 'keypad') mod = new KeypadModule(i + 1, this);
      else if (type === 'memory') mod = new MemoryModule(i + 1, this);
      else if (type === 'dial') mod = new DialModule(i + 1, this);

      this.modules.push(mod);
      this.gridEl.appendChild(mod.render());
    }
  }

  checkVictory() {
    const allDisarmed = this.modules.every(m => m.disarmed);
    if (allDisarmed) {
      this.isGameActive = false;
      clearInterval(this.timerInterval);

      this.statusLightEl.className = 'status-light green';
      this.statusTextEl.textContent = 'DISARMED';
      this.timerEl.classList.remove('warning');

      sounds.playVictory();
      fx.triggerVictoryConfetti();
      if (this.onVictory) this.onVictory(`解除成功！残り時間: ${this.timerEl.textContent}`);
    }
  }

  triggerDetonation(reason) {
    this.isGameActive = false;
    clearInterval(this.timerInterval);

    sounds.playExplosion();
    fx.triggerExplosion();

    if (this.onGameOver) this.onGameOver(reason);
  }
}


/* --- MODULE 1: WIRES MODULE --- */
class WiresModule {
  constructor(id, game) {
    this.id = id;
    this.game = game;
    this.disarmed = false;

    // Generate random 4 wires
    const colorOptions = ['red', 'blue', 'yellow', 'black', 'white'];
    this.wires = [];
    for (let i = 0; i < 4; i++) {
      this.wires.push(colorOptions[Math.floor(Math.random() * colorOptions.length)]);
    }

    // Determine correct wire to cut based on rules
    this.correctWireIndex = this.calculateCorrectWire();
  }

  calculateCorrectWire() {
    const redCount = this.wires.filter(c => c === 'red').length;
    const blueCount = this.wires.filter(c => c === 'blue').length;
    const yellowCount = this.wires.filter(c => c === 'yellow').length;

    if (redCount >= 2) {
      // If 2 or more red wires, cut the 2nd wire
      return 1;
    } else if (blueCount === 1) {
      // If exactly 1 blue wire, cut the 1st wire
      return 0;
    } else if (yellowCount >= 1) {
      // If yellow wire exists, cut the last wire
      return 3;
    } else {
      // Otherwise cut 3rd wire
      return 2;
    }
  }

  render() {
    const card = document.createElement('div');
    card.className = 'module-card';
    card.id = `mod-wires-${this.id}`;

    let ruleHint = '';
    const redCount = this.wires.filter(c => c === 'red').length;
    const blueCount = this.wires.filter(c => c === 'blue').length;
    const yellowCount = this.wires.filter(c => c === 'yellow').length;

    if (redCount >= 2) ruleHint = '📜 ルール: 赤線が2本以上なら【2番目の線】を切断';
    else if (blueCount === 1) ruleHint = '📜 ルール: 青線が1本だけなら【1番目の線】を切断';
    else if (yellowCount >= 1) ruleHint = '📜 ルール: 黄線が含まれていれば【最後の線】を切断';
    else ruleHint = '📜 ルール: それ以外なら【3番目の線】を切断';

    card.innerHTML = `
      <div class="module-header">
        <span class="module-title">✂️ 配線切断 (MOD ${this.id})</span>
        <div class="module-led" id="led-wires-${this.id}"></div>
      </div>
      <div class="module-instructions">${ruleHint}</div>
      <div class="wires-list">
        ${this.wires.map((color, idx) => `
          <div class="wire-item" data-idx="${idx}">
            <div class="wire-strand ${color}"></div>
          </div>
        `).join('')}
      </div>
    `;

    const wireItems = card.querySelectorAll('.wire-item');
    wireItems.forEach(item => {
      item.addEventListener('click', (e) => {
        if (this.disarmed || item.classList.contains('cut') || !this.game.isGameActive) return;

        const idx = parseInt(item.getAttribute('data-idx'));
        item.classList.add('cut');

        const rect = item.getBoundingClientRect();
        fx.triggerSparks(rect.left + rect.width / 2, rect.top + rect.height / 2);
        sounds.playCutSound();

        if (idx === this.correctWireIndex) {
          this.disarmed = true;
          card.classList.add('disarmed');
          card.querySelector('.module-led').classList.add('on');
          sounds.playSuccessSound();
          this.game.checkVictory();
        } else {
          this.game.addStrike();
        }
      });
    });

    return card;
  }
}


/* --- MODULE 2: KEYPAD MODULE --- */
class KeypadModule {
  constructor(id, game) {
    this.id = id;
    this.game = game;
    this.disarmed = false;

    this.codeLength = 4;
    this.secretCode = '';
    for (let i = 0; i < this.codeLength; i++) {
      this.secretCode += Math.floor(Math.random() * 9 + 1).toString();
    }
    this.inputCode = '';
  }

  render() {
    const card = document.createElement('div');
    card.className = 'module-card';
    card.id = `mod-keypad-${this.id}`;

    card.innerHTML = `
      <div class="module-header">
        <span class="module-title">🔢 暗号入力 (MOD ${this.id})</span>
        <div class="module-led" id="led-keypad-${this.id}"></div>
      </div>
      <div class="module-instructions">💡 ヒント暗号コード: <strong style="color:var(--accent-cyan); font-family:var(--font-digital); font-size:1.1rem;">${this.secretCode}</strong></div>
      <div class="keypad-display" id="keypad-disp-${this.id}">____</div>
      <div class="keypad-grid">
        ${[1,2,3,4,5,6,7,8,9].map(n => `<button class="key-btn" data-val="${n}">${n}</button>`).join('')}
        <button class="key-btn" data-val="C" style="color:var(--accent-magenta);">C</button>
        <button class="key-btn" data-val="0">0</button>
        <button class="key-btn" data-val="OK" style="color:var(--accent-green);">OK</button>
      </div>
    `;

    const disp = card.querySelector(`#keypad-disp-${this.id}`);
    const btns = card.querySelectorAll('.key-btn');

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.disarmed || !this.game.isGameActive) return;
        sounds.playKeypress();

        const val = btn.getAttribute('data-val');
        if (val === 'C') {
          this.inputCode = '';
        } else if (val === 'OK') {
          if (this.inputCode === this.secretCode) {
            this.disarmed = true;
            card.classList.add('disarmed');
            card.querySelector('.module-led').classList.add('on');
            sounds.playSuccessSound();
            this.game.checkVictory();
          } else {
            this.inputCode = '';
            this.game.addStrike();
          }
        } else {
          if (this.inputCode.length < 4) {
            this.inputCode += val;
          }
        }

        disp.textContent = this.inputCode.padEnd(4, '_');
      });
    });

    return card;
  }
}


/* --- MODULE 3: MEMORY BUTTONS --- */
class MemoryModule {
  constructor(id, game) {
    this.id = id;
    this.game = game;
    this.disarmed = false;

    this.displayVal = Math.floor(Math.random() * 4 + 1);
    this.btnValues = [1, 2, 3, 4].sort(() => Math.random() - 0.5);
  }

  render() {
    const card = document.createElement('div');
    card.className = 'module-card';
    card.id = `mod-mem-${this.id}`;

    card.innerHTML = `
      <div class="module-header">
        <span class="module-title">🧠 メモリスイッチ (MOD ${this.id})</span>
        <div class="module-led"></div>
      </div>
      <div class="memory-stage-display">画面に表示された数字【${this.displayVal}】と同じ数字のボタンを押せ</div>
      <div class="memory-display-screen">${this.displayVal}</div>
      <div class="memory-buttons-grid">
        ${this.btnValues.map(v => `<button class="mem-btn" data-val="${v}">${v}</button>`).join('')}
      </div>
    `;

    const btns = card.querySelectorAll('.mem-btn');
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.disarmed || !this.game.isGameActive) return;

        const val = parseInt(btn.getAttribute('data-val'));
        if (val === this.displayVal) {
          this.disarmed = true;
          card.classList.add('disarmed');
          card.querySelector('.module-led').classList.add('on');
          sounds.playSuccessSound();
          this.game.checkVictory();
        } else {
          this.game.addStrike();
        }
      });
    });

    return card;
  }
}


/* --- MODULE 4: DIAL CALIBRATION --- */
class DialModule {
  constructor(id, game) {
    this.id = id;
    this.game = game;
    this.disarmed = false;

    this.targetValue = Math.floor(Math.random() * 60 + 20); // 20 - 80
    this.currentValue = 50;
  }

  render() {
    const card = document.createElement('div');
    card.className = 'module-card';
    card.id = `mod-dial-${this.id}`;

    const targetStart = this.targetValue - 5;
    const targetWidth = 10;

    card.innerHTML = `
      <div class="module-header">
        <span class="module-title">🎛️ 周波数チューニング (MOD ${this.id})</span>
        <div class="module-led"></div>
      </div>
      <div class="module-instructions">目標周波数 [${this.targetValue} Hz] にゲージを合わせてLOCKを押せ</div>
      <div class="dial-container">
        <div class="dial-meter-bar">
          <div class="dial-target-zone" style="left: ${targetStart}%; width: ${targetWidth}%;"></div>
          <div class="dial-current-pointer" id="dial-pointer-${this.id}" style="left: ${this.currentValue}%;"></div>
        </div>
        <div class="dial-controls">
          <button class="dial-btn" id="dial-dec-${this.id}">◀</button>
          <span class="dial-value-text" id="dial-val-${this.id}">${this.currentValue}</span>
          <button class="dial-btn" id="dial-inc-${this.id}">▶</button>
          <button class="cyber-btn primary sm" id="dial-lock-${this.id}">LOCK</button>
        </div>
      </div>
    `;

    const ptr = card.querySelector(`#dial-pointer-${this.id}`);
    const valText = card.querySelector(`#dial-val-${this.id}`);
    const decBtn = card.querySelector(`#dial-dec-${this.id}`);
    const incBtn = card.querySelector(`#dial-inc-${this.id}`);
    const lockBtn = card.querySelector(`#dial-lock-${this.id}`);

    const update = () => {
      ptr.style.left = `${this.currentValue}%`;
      valText.textContent = this.currentValue;
    };

    decBtn.addEventListener('click', () => {
      if (this.disarmed || !this.game.isGameActive) return;
      this.currentValue = Math.max(0, this.currentValue - 2);
      update();
      sounds.playClick();
    });

    incBtn.addEventListener('click', () => {
      if (this.disarmed || !this.game.isGameActive) return;
      this.currentValue = Math.min(100, this.currentValue + 2);
      update();
      sounds.playClick();
    });

    lockBtn.addEventListener('click', () => {
      if (this.disarmed || !this.game.isGameActive) return;

      if (Math.abs(this.currentValue - this.targetValue) <= 5) {
        this.disarmed = true;
        card.classList.add('disarmed');
        card.querySelector('.module-led').classList.add('on');
        sounds.playSuccessSound();
        this.game.checkVictory();
      } else {
        this.game.addStrike();
      }
    });

    return card;
  }
}
