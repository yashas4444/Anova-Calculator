const computeOneWayANOVA = require('../utils/statistics/anova');

const groups = [
  [2, 4, 6, 8],
  [3, 5, 7, 9],
  [1, 3, 5, 7]
];

const res = computeOneWayANOVA(groups, { alpha: 0.05 });
console.log('One-Way ANOVA test result:');
console.log(JSON.stringify(res, null, 2));
