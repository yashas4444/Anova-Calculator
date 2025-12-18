const { tukeyHSD, scheffeTest, bonferroniTest } = require('../utils/statistics/postHoc');

// Example data with significant differences
const groups = [
  [10, 12, 14, 16],
  [18, 20, 22, 24],
  [26, 28, 30, 32]
];

const msError = 4; // From ANOVA
const dfBetween = 2;
const alpha = 0.05;

console.log('Post-hoc Tests Results:\n');

const tukey = tukeyHSD(groups, msError, alpha);
console.log('TUKEY HSD TEST:');
console.log(JSON.stringify(tukey, null, 2));
console.log('\n---\n');

const scheffe = scheffeTest(groups, msError, dfBetween, alpha);
console.log('SCHEFFE TEST:');
console.log(JSON.stringify(scheffe, null, 2));
console.log('\n---\n');

const bonferroni = bonferroniTest(groups, alpha);
console.log('BONFERRONI TEST:');
console.log(JSON.stringify(bonferroni, null, 2));
