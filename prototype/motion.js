// T motion curves. See MOTION.md for the macro and micro transition patterns.
export const curve = Object.freeze({
  productiveStandard: 'cubic-bezier(0.2, 0, 0.4, 0.9)',
  productiveEntrance: 'cubic-bezier(0, 0, 0.4, 0.9)',
  productiveExit: 'cubic-bezier(0.2, 0, 1, 1)',
  expressiveStandard: 'cubic-bezier(0.4, 0.1, 0.2, 1)',
  expressiveEntrance: 'cubic-bezier(0.35, 1.3, 0.25, 1)',
  expressiveExit: 'cubic-bezier(0.4, 0, 1, 1)',
});

// Prototype timings in milliseconds at 1×. The guide names these tiers.
export const time = Object.freeze({ fastest: 100, fast: 160, moderate: 260, slow: 420 });

export function installMotion(root = document.documentElement) {
  for (const [name, value] of Object.entries(curve)) {
    const token = name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
    root.style.setProperty('--' + token, value);
  }
  for (const [name, ms] of Object.entries(time)) {
    root.style.setProperty('--' + name, ms + 'ms');
  }
}
