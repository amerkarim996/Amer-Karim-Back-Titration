import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import b from '../lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const libSource = readFileSync(path.join(root, 'lib.js'), 'utf8');
const pageSource = readFileSync(path.join(root, 'index.html'), 'utf8');

const near = (got, want, tol) => Math.abs(got - want) <= tol;

test('the carbonate molar masses are right', () => {
  assert.ok(near(b.molarMass('CaCO3'), 100.086, 1e-3));
  assert.ok(near(b.molarMass('Na2CO3'), 105.988, 1e-3));
  assert.ok(near(b.molarMass('BaCO3'), 197.335, 1e-3));
});

test('25 mL of 0.1 M acid is 2.5 mmol', () => {
  assert.ok(near(b.acidAddedMmol(0.1, 25), 2.5, 1e-12));
  assert.ok(near(b.acidLeftMmol(0.1, 12.5), 1.25, 1e-12));
});

test('the worked back titration gives 0.625 mmol of carbonate from 0.08 g of sample', () => {
  const r = b.analyse({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, baseVolMl: 12.5, sampleMass: 0.08, carbonate: 'caco3' });
  assert.ok(near(r.totalMmol, 2.5, 1e-12));
  assert.ok(near(r.leftMmol, 1.25, 1e-12));
  assert.ok(near(r.reactedMmol, 1.25, 1e-12));
  assert.ok(near(r.carbonateMmol, 0.625, 1e-12));
  assert.ok(near(r.carbonateMassG, 0.06255375, 1e-9));
  assert.ok(near(r.purityPercent, 78.1922, 1e-3));
});

test('a pure sample of 0.08 g would read 9.0137 mL of base', () => {
  const r = b.expectedBaseMl({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, sampleMass: 0.08, purityPercent: 100, carbonate: 'caco3' });
  assert.ok(near(r.baseVolMl, 9.0137, 1e-3));
  assert.ok(near(r.carbonateMmol, 0.799313, 1e-5));
});

test('the purity and the expected reading agree in both directions', () => {
  const first = b.analyse({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, baseVolMl: 12.5, sampleMass: 0.08, carbonate: 'caco3' });
  const back = b.expectedBaseMl({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, sampleMass: 0.08, purityPercent: first.purityPercent, carbonate: 'caco3' });
  assert.ok(near(back.baseVolMl, 12.5, 1e-9));
});

test('a sodium carbonate sample works the same way with two acid per formula', () => {
  const r = b.analyse({ acidConc: 0.2, acidVolMl: 20, baseConc: 0.1, baseVolMl: 15, sampleMass: 0.15, carbonate: 'na2co3' });
  assert.ok(near(r.reactedMmol, 2.5, 1e-12));
  assert.ok(near(r.carbonateMmol, 1.25, 1e-12));
  assert.ok(near(r.carbonateMassG, 0.13248, 1e-5));
  assert.ok(near(r.purityPercent, 88.323, 1e-2));
});

test('the carbonate table carries every formula with its mass', () => {
  const rows = b.carbonateTable();
  assert.equal(rows.length, b.carbonates.length);
  rows.forEach((row) => {
    assert.ok(near(row.molarMass, b.molarMass(row.formula), 1e-12), row.key);
  });
});

test('every refusal carries its Arabic message', () => {
  assert.throws(() => b.acidAddedMmol(0, 25), /تركيز الحمض لازم يكون أكبر من صفر/);
  assert.throws(() => b.acidLeftMmol(0.1, 0), /حجم القاعدة لازم يكون أكبر من صفر/);
  assert.throws(() => b.analyse({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, baseVolMl: 30, sampleMass: 0.1 }), /أكبر من الحمض اللي اتضاف/);
  assert.throws(() => b.analyse({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, baseVolMl: 12.5, sampleMass: 0.02 }), /الناتج أكبر من 100%/);
  assert.throws(() => b.analyse({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, baseVolMl: 12.5, sampleMass: 0 }), /كتلة العينة لازم تكون أكبر من صفر/);
  assert.throws(() => b.expectedBaseMl({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, sampleMass: 0.08, purityPercent: 120 }), /مش ممكن تزيد عن 100/);
  assert.throws(() => b.expectedBaseMl({ acidConc: 0.01, acidVolMl: 5, baseConc: 0.1, sampleMass: 1, purityPercent: 100 }), /الحمض المضاف مش كفاية/);
  assert.throws(() => b.carbonateByKey('nope'), /الكربونات غير معروفة/);
});

test('the library works in a bare context with no module object', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(libSource, sandbox);
  assert.ok(sandbox.BackTitration);
  assert.ok(near(sandbox.BackTitration.acidAddedMmol(0.5, 10), 5, 1e-12));
});

test('the page loads the same library the tests run', () => {
  const tags = pageSource.match(/<script src="lib\.js[^"]*"><\/script>/g) || [];
  assert.equal(tags.length, 1);
  assert.ok(pageSource.includes('BackTitration.analyse'));
  assert.ok(pageSource.includes('BackTitration.expectedBaseMl'));
  assert.ok(pageSource.includes('BackTitration.carbonates'));
  assert.ok(pageSource.includes('BackTitration.carbonateTable'));
  assert.ok(!/40\.078/.test(pageSource), 'the page must not carry its own copy of the atomic masses');
  assert.ok(/[\u0600-\u06FF]/.test(libSource), 'the messages the page shows are Arabic');
});
