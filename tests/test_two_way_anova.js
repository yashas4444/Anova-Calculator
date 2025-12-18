const computeTwoWayANOVA = require('../utils/statistics/twoWayAnova');

// Example: 2×2 factorial design with 3 replicates
const data = [
  [ // Factor A Level 1
    [10, 12, 14], // B Level 1
    [8, 10, 12]   // B Level 2
  ],
  [ // Factor A Level 2
    [15, 17, 19], // B Level 1
    [13, 15, 17]  // B Level 2
  ]
];

const result = computeTwoWayANOVA(data, { alpha: 0.05, includeInteraction: true });
console.log('Two-Way ANOVA Test Result:');
console.log(JSON.stringify(result, null, 2));
