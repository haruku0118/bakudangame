import { sounds } from '../audio.js';
import { fx } from '../particles.js';

export class MinesweeperGame {
  constructor(onGameOver, onVictory) {
    this.onGameOver = onGameOver;
    this.onVictory = onVictory;

    this.gridEl = document.getElementById('ms-grid');
    this.minesLeftEl = document.getElementById('ms-mines-left');
    this.timerEl = document.getElementById('ms-timer');
    this.faceBtn = document.getElementById('ms-face-btn');
    this.diffSelect = document.getElementById('ms-diff-select');
    this.newGameBtn = document.getElementById('ms-new-game-btn');

    this.rows = 9;
    this.cols = 9;
    this.totalMines = 10;

    this.board = [];
    this.flagsLeft = 10;
    this.revealedCount = 0;
    this.gameStarted = false;
    this.gameOver = false;
    this.timer = 0;
    this.timerInterval = null;

    this.faceBtn.addEventListener('click', () => this.initBoard());
    this.newGameBtn.addEventListener('click', () => this.initBoard());
    this.diffSelect.addEventListener('change', () => this.initBoard());

    this.initBoard();
  }

  initBoard() {
    clearInterval(this.timerInterval);
    this.gameStarted = false;
    this.gameOver = false;
    this.timer = 0;
    this.revealedCount = 0;
    this.timerEl.textContent = '000';
    this.faceBtn.textContent = '😎';

    const diff = this.diffSelect.value;
    if (diff === 'easy') {
      this.rows = 9;
      this.cols = 9;
      this.totalMines = 10;
    } else if (diff === 'normal') {
      this.rows = 16;
      this.cols = 16;
      this.totalMines = 40;
    } else if (diff === 'hard') {
      this.rows = 16;
      this.cols = 30;
      this.totalMines = 99;
    }

    this.flagsLeft = this.totalMines;
    this.minesLeftEl.textContent = String(this.flagsLeft).padStart(3, '0');

    this.gridEl.style.gridTemplateColumns = `repeat(${this.cols}, 32px)`;
    this.gridEl.innerHTML = '';
    this.board = [];

    for (let r = 0; r < this.rows; r++) {
      const row = [];
      for (let c = 0; c < this.cols; c++) {
        const cellObj = {
          r, c,
          mine: false,
          revealed: false,
          flagged: false,
          count: 0,
          el: null
        };

        const cellEl = document.createElement('div');
        cellEl.className = 'ms-cell';
        cellEl.addEventListener('click', () => this.handleCellClick(r, c));
        cellEl.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          this.handleRightClick(r, c);
        });

        cellObj.el = cellEl;
        this.gridEl.appendChild(cellEl);
        row.push(cellObj);
      }
      this.board.push(row);
    }
  }

  startTimer() {
    this.gameStarted = true;
    this.timerInterval = setInterval(() => {
      this.timer++;
      this.timerEl.textContent = String(Math.min(999, this.timer)).padStart(3, '0');
    }, 1000);
  }

  placeMines(firstR, firstC) {
    let placed = 0;
    while (placed < this.totalMines) {
      const r = Math.floor(Math.random() * this.rows);
      const c = Math.floor(Math.random() * this.cols);

      // Don't place on first clicked cell or its immediate neighbors
      if (Math.abs(r - firstR) <= 1 && Math.abs(c - firstC) <= 1) continue;

      if (!this.board[r][c].mine) {
        this.board[r][c].mine = true;
        placed++;
      }
    }

    // Compute numbers
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.board[r][c].mine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
              if (this.board[nr][nc].mine) count++;
            }
          }
        }
        this.board[r][c].count = count;
      }
    }
  }

  handleCellClick(r, c) {
    if (this.gameOver) return;
    const cell = this.board[r][c];
    if (cell.revealed || cell.flagged) return;

    if (!this.gameStarted) {
      this.placeMines(r, c);
      this.startTimer();
    }

    if (cell.mine) {
      // Mine exploded!
      this.triggerLoss(cell);
      return;
    }

    sounds.playClick();
    this.revealCell(r, c);
    this.checkWin();
  }

  handleRightClick(r, c) {
    if (this.gameOver || !this.gameStarted) return;
    const cell = this.board[r][c];
    if (cell.revealed) return;

    cell.flagged = !cell.flagged;
    cell.el.classList.toggle('flagged', cell.flagged);
    this.flagsLeft += cell.flagged ? -1 : 1;
    this.minesLeftEl.textContent = String(Math.max(0, this.flagsLeft)).padStart(3, '0');

    sounds.playKeypress();
  }

  revealCell(r, c) {
    const cell = this.board[r][c];
    if (cell.revealed || cell.flagged) return;

    cell.revealed = true;
    cell.el.classList.add('revealed');
    this.revealedCount++;

    if (cell.count > 0) {
      cell.el.textContent = cell.count;
      cell.el.setAttribute('data-num', cell.count);
    } else {
      // Flood fill zero neighbor cells
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) {
            this.revealCell(nr, nc);
          }
        }
      }
    }
  }

  checkWin() {
    const safeCells = this.rows * this.cols - this.totalMines;
    if (this.revealedCount === safeCells) {
      this.gameOver = true;
      clearInterval(this.timerInterval);
      this.faceBtn.textContent = '🥳';

      sounds.playVictory();
      fx.triggerVictoryConfetti();
      if (this.onVictory) this.onVictory(`マインスイーパー全クリア！タイム: ${this.timer}秒`);
    }
  }

  triggerLoss(hitCell) {
    this.gameOver = true;
    clearInterval(this.timerInterval);
    this.faceBtn.textContent = '💀';

    sounds.playExplosion();
    const rect = hitCell.el.getBoundingClientRect();
    fx.triggerExplosion(rect.left + rect.width / 2, rect.top + rect.height / 2);

    // Reveal all mines
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.board[r][c];
        if (cell.mine) {
          cell.el.classList.add('mine', 'revealed');
        }
      }
    }

    if (this.onGameOver) this.onGameOver('地雷を踏んで爆発しました！');
  }
}
