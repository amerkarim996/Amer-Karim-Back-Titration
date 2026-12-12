/*
 * Back titration: an excess of acid is measured back with a base, and the difference belongs to the sample.
 * Every number on the page comes from this file, and the tests run this file.
 * Amer Karim - MIT
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BackTitration = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var ATOMIC = {
    H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.99, Mg: 24.305,
    S: 32.06, Cl: 35.45, K: 39.098, Ca: 40.078, Ba: 137.327
  };

  var CARBONATES = [
    { key: 'caco3', label: 'كربونات الكالسيوم', formula: 'CaCO3', acidPer: 2 },
    { key: 'na2co3', label: 'كربونات الصوديوم', formula: 'Na2CO3', acidPer: 2 },
    { key: 'mgco3', label: 'كربونات المغنيسيوم', formula: 'MgCO3', acidPer: 2 },
    { key: 'baco3', label: 'كربونات الباريوم', formula: 'BaCO3', acidPer: 2 }
  ];

  function fail(message) {
    throw new Error(message);
  }

  function positive(value, message) {
    var v = Number(value);
    if (!isFinite(v) || v <= 0) fail(message);
    return v;
  }

  function countAtoms(formula) {
    var s = String(formula).replace(/\s+/g, '');
    if (!s) fail('الصيغة فاضية');
    var atoms = {};
    var i = 0;
    while (i < s.length) {
      if (!/[A-Z]/.test(s[i])) fail('فيه حرف مش مفهوم في الصيغة: ' + s[i]);
      var symbol = s[i];
      i += 1;
      while (i < s.length && /[a-z]/.test(s[i])) { symbol += s[i]; i += 1; }
      if (!Object.prototype.hasOwnProperty.call(ATOMIC, symbol)) {
        fail('العنصر غير معروف في الصيغة: ' + symbol);
      }
      var digits = '';
      while (i < s.length && /[0-9]/.test(s[i])) { digits += s[i]; i += 1; }
      var n = digits ? Number(digits) : 1;
      if (n <= 0) fail('عدد الذرات لازم يكون أكبر من صفر');
      atoms[symbol] = (atoms[symbol] || 0) + n;
    }
    return atoms;
  }

  function molarMass(formula) {
    var atoms = countAtoms(formula);
    var total = 0;
    Object.keys(atoms).forEach(function (el) { total += ATOMIC[el] * atoms[el]; });
    if (total <= 0) fail('الصيغة مالهاش كتلة');
    return total;
  }

  function carbonateByKey(key) {
    for (var i = 0; i < CARBONATES.length; i += 1) {
      if (CARBONATES[i].key === key) return CARBONATES[i];
    }
    fail('الكربونات غير معروفة: ' + key);
  }

  // Moles of acid put in, in millimoles (concentration in mol/L, volume in mL).
  function acidAddedMmol(acidConc, acidVolMl) {
    var c = positive(acidConc, 'تركيز الحمض لازم يكون أكبر من صفر');
    var v = positive(acidVolMl, 'حجم الحمض لازم يكون أكبر من صفر');
    return c * v;
  }

  // Moles of acid left over, from the base that was needed to neutralise it.
  function acidLeftMmol(baseConc, baseVolMl) {
    var c = positive(baseConc, 'تركيز القاعدة لازم يكون أكبر من صفر');
    var v = positive(baseVolMl, 'حجم القاعدة لازم يكون أكبر من صفر');
    return c * v;
  }

  // The whole back titration for a weighed carbonate sample.
  function analyse(options) {
    var total = acidAddedMmol(options.acidConc, options.acidVolMl);
    var left = acidLeftMmol(options.baseConc, options.baseVolMl);
    if (left >= total) fail('الحجم اللي اتقرأ أكبر من الحمض اللي اتضاف، راجع القراءة');
    var item = carbonateByKey(options.carbonate || 'caco3');
    var sample = positive(options.sampleMass, 'كتلة العينة لازم تكون أكبر من صفر');
    var reacted = total - left;
    var carbonateMmol = reacted / item.acidPer;
    var carbonateMass = carbonateMmol * molarMass(item.formula) / 1000;
    var purity = (carbonateMass / sample) * 100;
    if (purity > 100) fail('الناتج أكبر من 100%، راجع كتلة العينة أو القراءات');
    return {
      totalMmol: total,
      leftMmol: left,
      reactedMmol: reacted,
      carbonateMmol: carbonateMmol,
      carbonateMassG: carbonateMass,
      purityPercent: purity,
      molarMass: molarMass(item.formula),
      label: item.label,
      formula: item.formula
    };
  }

  // The reading the base should give for a sample of known purity.
  function expectedBaseMl(options) {
    var item = carbonateByKey(options.carbonate || 'caco3');
    var sample = positive(options.sampleMass, 'كتلة العينة لازم تكون أكبر من صفر');
    var purity = Number(options.purityPercent);
    if (!isFinite(purity) || purity < 0) fail('النسبة المئوية لازم تكون صفر أو أكبر');
    if (purity > 100) fail('النسبة المئوية مش ممكن تزيد عن 100');
    var baseConc = positive(options.baseConc, 'تركيز القاعدة لازم يكون أكبر من صفر');
    var total = acidAddedMmol(options.acidConc, options.acidVolMl);
    var carbonateMmol = (sample * purity / 100) / molarMass(item.formula) * 1000;
    var reacted = carbonateMmol * item.acidPer;
    var left = total - reacted;
    if (left <= 0) fail('الحمض المضاف مش كفاية للعينة دي، زوّد الحجم');
    return { baseVolMl: left / baseConc, leftMmol: left, carbonateMmol: carbonateMmol, reactedMmol: reacted };
  }

  // The carbonate molar mass of every carbonate in the list.
  function carbonateTable() {
    return CARBONATES.map(function (item) {
      return { key: item.key, label: item.label, formula: item.formula, molarMass: molarMass(item.formula) };
    });
  }

  return {
    ATOMIC: ATOMIC,
    carbonates: CARBONATES,
    molarMass: molarMass,
    carbonateByKey: carbonateByKey,
    acidAddedMmol: acidAddedMmol,
    acidLeftMmol: acidLeftMmol,
    analyse: analyse,
    expectedBaseMl: expectedBaseMl,
    carbonateTable: carbonateTable
  };
});
