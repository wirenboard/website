const INPUTS = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Smooth scroll to a section of a long page, its top under the sticky header (scroll-margin-top).
 * One animation that aims at where the section is on every frame: a picture above it that loads on
 * the way moves the aim, not restarts the scroll. Reading input from the reader stops it.
 * Resolves when the scroll is over.
 */
export const scrollToSection = (id: string) => new Promise<void>((resolve) => {
  const target = document.getElementById(id);
  if (!target) {
    resolve();
    return;
  }

  const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const destination = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.min(Math.max(target.getBoundingClientRect().top + window.scrollY - margin, 0), max);
  };
  const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    jump(destination());
    resolve();
    return;
  }

  const start = window.scrollY;
  const duration = Math.min(Math.max(Math.abs(destination() - start) / 8, 400), 900);
  const began = performance.now();
  // after the animation, pictures that are still loading may move the section a little more
  const settleUntil = began + duration + 1500;
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    for (const type of INPUTS) window.removeEventListener(type, stop);
    resolve();
  };
  const step = (now: number) => {
    const progress = Math.min((now - began) / duration, 1);
    const aim = destination();
    if (progress < 1) {
      jump(start + (aim - start) * easeInOut(progress));
    } else if (Math.abs(aim - window.scrollY) > 1) {
      jump(window.scrollY + (aim - window.scrollY) * 0.3);
    }
    if (now < settleUntil) frame = requestAnimationFrame(step);
    else stop();
  };

  for (const type of INPUTS) window.addEventListener(type, stop, { passive: true });
  frame = requestAnimationFrame(step);
});
