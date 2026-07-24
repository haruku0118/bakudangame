/**
 * HTML5 Canvas FX & Particle Engine
 */
class ParticleEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.particles = [];
    this.animId = null;

    if (this.canvas) {
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.loop();
    }
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  triggerExplosion(x = window.innerWidth / 2, y = window.innerHeight / 2) {
    if (!this.ctx) return;
    // Screen shake
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 600);

    // Spawn fire and smoke particles
    const particleCount = 180;
    const colors = ['#ff0055', '#ff4400', '#ffaa00', '#ffff00', '#333333', '#ffffff'];

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 14 + 2;
      const size = Math.random() * 12 + 4;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: size,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: Math.random() * 0.02 + 0.008,
        gravity: 0.15,
        spin: (Math.random() - 0.5) * 0.2
      });
    }
  }

  triggerSparks(x, y) {
    if (!this.ctx) return;
    const count = 30;
    const colors = ['#00f3ff', '#ffffff', '#ffd700'];

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 8 + 2;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        size: Math.random() * 4 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: Math.random() * 0.05 + 0.02,
        gravity: 0.2
      });
    }
  }

  triggerVictoryConfetti() {
    if (!this.ctx) return;
    const count = 150;
    const colors = ['#00f3ff', '#00ff66', '#ff0055', '#ffd000', '#bb00ff'];

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: -20,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 6 + 3,
        size: Math.random() * 8 + 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: Math.random() * 0.005 + 0.002,
        gravity: 0.05,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.1
      });
    }
  }

  loop() {
    if (!this.ctx) return;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.gravity) p.vy += p.gravity;
      p.alpha -= p.decay;

      if (p.rotation !== undefined) {
        p.rotation += p.vRot || 0;
      }

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, p.alpha);
      this.ctx.fillStyle = p.color;

      if (p.rotation !== undefined) {
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rotation);
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        this.ctx.fill();
      }

      this.ctx.restore();
    }

    this.animId = requestAnimationFrame(() => this.loop());
  }
}

// Add CSS screen shake dynamically
const style = document.createElement('style');
style.textContent = `
  @keyframes screen-shake {
    0% { transform: translate(0, 0) rotate(0deg); }
    15% { transform: translate(-12px, 8px) rotate(-1deg); }
    30% { transform: translate(10px, -10px) rotate(1.5deg); }
    45% { transform: translate(-8px, -6px) rotate(-1deg); }
    60% { transform: translate(6px, 10px) rotate(0.5deg); }
    75% { transform: translate(-4px, 2px) rotate(-0.5deg); }
    100% { transform: translate(0, 0) rotate(0deg); }
  }
  body.shake {
    animation: screen-shake 0.5s ease-in-out;
  }
`;
document.head.appendChild(style);

export const fx = new ParticleEngine('fx-canvas');
