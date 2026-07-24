import { sounds } from '../audio.js';
import { fx } from '../particles.js';

export class RouletteGame {
  constructor(onGameOver) {
    this.onGameOver = onGameOver;

    this.streakEl = document.getElementById('roulette-streak');
    this.bestEl = document.getElementById('roulette-best');
    this.safeLeftEl = document.getElementById('roulette-safe-left');
    this.msgEl = document.getElementById('roulette-status-msg');
    this.wiresContainer = document.getElementById('roulette-wires-container');
    this.resetBtn = document.getElementById('roulette-reset-btn');

    this.streak = 0;
    this.bestStreak = parseInt(localStorage.getItem('cyber_roulette_best') || '0');
    this.bestEl.textContent = this.bestStreak;

    this.totalWires = 6;
    this.bombWireIdx = -1;
    this.cutCount = 0;
    this.wires = [];

    this.resetBtn.addEventListener('click', () => {
      this.streak = 0;
      this.streakEl.textContent = '0';
      this.startNewBomb();
    });

    this.startNewBomb();
  }

  startNewBomb() {
    this.wiresContainer.innerHTML = '';
    this.totalWires = Math.min(8, 5 + Math.floor(this.streak / 2));
    this.bombWireIdx = Math.floor(Math.random() * this.totalWires);
    this.cutCount = 0;
    this.wires = [];

    this.safeLeftEl.textContent = `${this.totalWires - 1 - this.cutCount} / ${this.totalWires - 1}`;
    this.msgEl.textContent = `【STAGE ${this.streak + 1}】危険な爆発コードが1本潜んでいます...`;

    for (let i = 0; i < this.totalWires; i++) {
      const btn = document.createElement('button');
      btn.className = 'roulette-wire-btn';
      btn.innerHTML = `
        <span class="wire-num">#${i + 1}</span>
        <div class="wire-core color-${i % 6}"></div>
        <span class="wire-num">✂️</span>
      `;

      btn.addEventListener('click', (e) => {
        if (btn.classList.contains('cut')) return;

        btn.classList.add('cut');
        sounds.playCutSound();

        const rect = btn.getBoundingClientRect();
        fx.triggerSparks(rect.left + rect.width / 2, rect.top + rect.height / 2);

        if (i === this.bombWireIdx) {
          // Explode!
          sounds.playExplosion();
          fx.triggerExplosion();

          this.msgEl.textContent = '💥 爆発！！トラップコードを切断しました！';
          if (this.onGameOver) {
            this.onGameOver(`配線 #${i + 1} が爆発トラップでした！\n到達ステージ: ${this.streak}`);
          }

          this.streak = 0;
          this.streakEl.textContent = '0';
        } else {
          // Safe cut
          this.cutCount++;
          const remainingSafe = (this.totalWires - 1) - this.cutCount;
          this.safeLeftEl.textContent = `${remainingSafe} / ${this.totalWires - 1}`;

          if (remainingSafe === 0) {
            // Stage cleared!
            this.streak++;
            this.streakEl.textContent = this.streak;
            if (this.streak > this.bestStreak) {
              this.bestStreak = this.streak;
              this.bestEl.textContent = this.bestStreak;
              localStorage.setItem('cyber_roulette_best', this.bestStreak.toString());
            }

            sounds.playVictory();
            fx.triggerVictoryConfetti();
            this.msgEl.textContent = '🎉 STAGE CLEAR! 爆弾を完全に安全化しました！';

            setTimeout(() => this.startNewBomb(), 1500);
          } else {
            sounds.playSuccessSound();
            this.msgEl.textContent = `✨ セーフ！残り安全コード: ${remainingSafe}本`;
          }
        }
      });

      this.wiresContainer.appendChild(btn);
    }
  }
}
