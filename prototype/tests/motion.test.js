import test from 'node:test';
import assert from 'node:assert/strict';
import { curve, installMotion, time } from '../motion.js';

test('T motion exposes matching CSS and JS tokens with durations in milliseconds', () => {
  const css = {};
  installMotion({ style: { setProperty: (name, value) => (css[name] = value) } });
  assert.deepEqual(css, {
    '--productive-standard': curve.productiveStandard,
    '--productive-entrance': curve.productiveEntrance,
    '--productive-exit': curve.productiveExit,
    '--expressive-standard': curve.expressiveStandard,
    '--expressive-entrance': curve.expressiveEntrance,
    '--expressive-exit': curve.expressiveExit,
    '--fastest': time.fastest + 'ms',
    '--fast': time.fast + 'ms',
    '--moderate': time.moderate + 'ms',
    '--slow': time.slow + 'ms',
  });
  assert.equal(css['--expressive-entrance'], 'cubic-bezier(0.35, 1.3, 0.25, 1)');
});
