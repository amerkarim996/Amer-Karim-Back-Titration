# Amer Karim · Back Titration

A weighed carbonate is dissolved in a measured excess of acid, and the acid left over is titrated with a base. The difference is the sample's, and this page turns it into the mass of carbonate and its percentage purity. In Arabic.

**Live:** https://amerkarim996.github.io/Amer-Karim-Back-Titration/

## What it does

1. **The acid the sample used.** Acid added, minus the acid the base reading accounts for, gives the acid that reacted. The carbonate takes two acid per formula, so half of that is the carbonate in millimoles. From there: the mass in grams and the percentage of the weighed sample.
2. **The reading to expect.** For a sample of known purity, the base volume the experiment should read, and the acid that would be left over. A sample that needs more acid than was added is refused rather than given a negative volume.
3. **The carbonate molar masses.** `CaCO3`, `Na2CO3`, `MgCO3` and `BaCO3`, computed from their formulas.

## The library

`lib.js` is a UMD module: the page loads it with a `<script>` tag and the tests import the same file.

```js
BackTitration.analyse({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, baseVolMl: 12.5, sampleMass: 0.08, carbonate: 'caco3' })
// reacted 1.25 mmol, carbonate 0.625 mmol, 0.06255 g, purity 78.19 %
BackTitration.expectedBaseMl({ acidConc: 0.1, acidVolMl: 25, baseConc: 0.1, sampleMass: 0.08, purityPercent: 100 })
// 9.0137 mL of base
BackTitration.molarMass('CaCO3')   // 100.086
```

Concentrations are mol/L and volumes are mL, so the mole counts come out in millimoles throughout.

Every refusal throws with an Arabic message the page shows as it is: a zero concentration, a zero volume, a zero sample mass, a base reading larger than the acid added, a purity above 100 percent, a result above 100 percent, a sample that needs more acid than was added, and an unknown carbonate.

## Tests

```bash
npm test
```

Ten tests with the built-in `node:test` runner: the carbonate molar masses, the acid and base millimoles, the full worked back titration, the expected base reading for a pure sample, the purity and the reading agreeing in both directions, a sodium carbonate sample, the molar mass table, eight refusals with their Arabic messages, the library in a bare `vm` context, and the page loading that same library without a second copy of the atomic masses.

CI runs the suite on Node 18, 20 and 22 on every push.

MIT © Amer Karim
