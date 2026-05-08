import { Injectable } from '@angular/core';
import confetti from 'canvas-confetti';

@Injectable({ providedIn: 'root' })
export class ConfettiService {
  burstWinner() {
    const colors = ['#d4af37', '#f5d978', '#b91c1c', '#ffffff'];
    const end = Date.now() + 1200;
    const fire = () => {
      confetti({
        particleCount: 6,
        startVelocity: 35,
        spread: 70,
        origin: { x: Math.random(), y: Math.random() * 0.4 },
        colors,
        scalar: 1.1,
        ticks: 200,
      });
      if (Date.now() < end) requestAnimationFrame(fire);
    };
    fire();
    confetti({
      particleCount: 120,
      spread: 100,
      origin: { y: 0.5 },
      colors,
      scalar: 1.4,
    });
  }

  burstPodium() {
    confetti({
      particleCount: 200,
      spread: 160,
      origin: { y: 0.4 },
      colors: ['#d4af37', '#f5d978', '#fff7d6'],
      scalar: 1.3,
    });
  }

  burstAllIn() {
    const colors = ['#d4af37', '#f5d978', '#b91c1c', '#ef4444', '#ffffff', '#0f7a47'];
    // Two side-cannons firing inward
    confetti({
      particleCount: 90,
      angle: 60,
      spread: 70,
      origin: { x: 0, y: 0.7 },
      colors,
      scalar: 1.4,
      startVelocity: 55,
    });
    confetti({
      particleCount: 90,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.7 },
      colors,
      scalar: 1.4,
      startVelocity: 55,
    });
    confetti({
      particleCount: 60,
      spread: 360,
      origin: { y: 0.45 },
      colors,
      scalar: 1.6,
      startVelocity: 25,
      ticks: 250,
    });
  }
}
