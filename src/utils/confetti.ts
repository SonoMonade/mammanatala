import confetti from 'canvas-confetti';

const FESTIVE_COLORS = ['#D9383A', '#1B4332', '#D4AF37', '#F4E4B7', '#FFFFFF'];

/**
 * Celebrates a completed draw with dual festive confetti cannons.
 */
export function fireDrawConfetti(): void {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  confetti({
    particleCount: 55,
    angle: 60,
    spread: 58,
    origin: { x: 0.1, y: 0.72 },
    colors: FESTIVE_COLORS,
    disableForReducedMotion: true,
  });

  confetti({
    particleCount: 55,
    angle: 120,
    spread: 58,
    origin: { x: 0.9, y: 0.72 },
    colors: FESTIVE_COLORS,
    disableForReducedMotion: true,
  });
}

/**
 * Celebrates unwrapping a gift / revealing the recipient name.
 */
export function fireRevealConfetti(): void {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  confetti({
    particleCount: 80,
    spread: 74,
    startVelocity: 34,
    origin: { x: 0.5, y: 0.52 },
    colors: FESTIVE_COLORS,
    disableForReducedMotion: true,
  });
}
