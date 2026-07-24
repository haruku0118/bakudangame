import { sounds } from './audio.js';
import { DefusalGame } from './games/defusal.js';
import { RouletteGame } from './games/roulette.js';
import { MinesweeperGame } from './games/minesweeper.js';

class AppManager {
  constructor() {
    this.soundBtn = document.getElementById('sound-btn');
    this.soundLabel = document.getElementById('sound-label');
    this.tabBtns = document.querySelectorAll('.tab-btn');
    this.modeViews = document.querySelectorAll('.mode-view');

    // Modal elements
    this.modal = document.getElementById('game-modal');
    this.modalBox = this.modal.querySelector('.modal-box');
    this.modalIcon = document.getElementById('modal-icon');
    this.modalTitle = document.getElementById('modal-title');
    this.modalDesc = document.getElementById('modal-desc');
    this.modalCloseBtn = document.getElementById('modal-close-btn');

    this.initEvents();
    this.initGames();
  }

  initEvents() {
    // Mute toggle
    this.soundBtn.addEventListener('click', () => {
      const isMuted = sounds.toggleMute();
      this.soundLabel.textContent = isMuted ? 'SOUND OFF' : 'SOUND ON';
      this.soundBtn.querySelector('.icon').textContent = isMuted ? '🔇' : '🔊';
    });

    // Tab Navigation
    this.tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode');
        this.switchMode(mode);
        sounds.playClick();
      });
    });

    // Modal close
    this.modalCloseBtn.addEventListener('click', () => {
      this.modal.classList.add('hidden');
    });
  }

  switchMode(mode) {
    this.tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });

    this.modeViews.forEach(view => {
      view.classList.toggle('active', view.id === `${mode}-mode`);
    });
  }

  initGames() {
    const handleGameOver = (reason) => {
      this.showModal({
        icon: '💥',
        title: 'DETONATED!',
        desc: reason,
        victory: false
      });
    };

    const handleVictory = (message) => {
      this.showModal({
        icon: '🎉',
        title: 'BOMB DISARMED!',
        desc: message,
        victory: true
      });
    };

    // Instantiate games
    this.defusalGame = new DefusalGame(handleGameOver, handleVictory);
    this.rouletteGame = new RouletteGame(handleGameOver);
    this.minesweeperGame = new MinesweeperGame(handleGameOver, handleVictory);
  }

  showModal({ icon, title, desc, victory }) {
    this.modalIcon.textContent = icon;
    this.modalTitle.textContent = title;
    this.modalDesc.textContent = desc;

    if (victory) {
      this.modalBox.classList.add('victory');
    } else {
      this.modalBox.classList.remove('victory');
    }

    this.modal.classList.remove('hidden');
  }
}

// Start App when DOM ready
window.addEventListener('DOMContentLoaded', () => {
  new AppManager();
});
