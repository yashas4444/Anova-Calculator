const { jStat } = require('jstat');

function mean(arr) {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function variance(arr, ddof = 1) {
  const m = mean(arr);
  return arr.reduce((s, v) => s + (v - m) * (v - m), 0) / (arr.length - ddof);
}

// Tukey's HSD Test
function tukeyHSD(groups, msError, alpha = 0.05) {
  const k = groups.length;
  const ns = groups.map(g => g.length);
  const dfError = ns.reduce((s, n) => s + n - 1, 0);
  const groupMeans = groups.map(g => mean(g));

  // Approximate studentized range critical value
  // For simplicity, using a lookup table approximation
  const criticalValues = {
    2: { 0.05: 2.77, 0.01: 3.64 },
    3: { 0.05: 3.31, 0.01: 4.50 },
    4: { 0.05: 3.63, 0.01: 4.89 },
    5: { 0.05: 3.86, 0.01: 5.15 },
    6: { 0.05: 4.03, 0.01: 5.35 }
  };

  const qCritical = criticalValues[k] ? criticalValues[k][alpha] : 3.5;
  const hsd = qCritical * Math.sqrt(msError / 2);

  const comparisons = [];
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const meanDiff = Math.abs(groupMeans[i] - groupMeans[j]);
      const significant = meanDiff > hsd;
      comparisons.push({
        group1: i + 1,
        group2: j + 1,
        meanDifference: meanDiff,
        hsd: hsd,
        significant: significant,
        interpretation: significant ? `Groups ${i + 1} and ${j + 1} differ significantly` : 'Not significant'
      });
    }
  }

  return {
    method: "Tukey's HSD",
    qCritical,
    hsd: hsd,
    comparisons,
    summary: `${comparisons.filter(c => c.significant).length} of ${comparisons.length} pairwise comparisons significant`
  };
}

// Scheffe's Test
function scheffeTest(groups, msError, dfBetween, alpha = 0.05) {
  const k = groups.length;
  const ns = groups.map(g => g.length);
  const dfError = ns.reduce((s, n) => s + n - 1, 0);
  const groupMeans = groups.map(g => mean(g));

  // Scheffe critical value
  const fCritical = jStat.centralF.inv(1 - alpha, dfBetween, dfError);
  const scheffeCritical = Math.sqrt(dfBetween * fCritical);

  const comparisons = [];
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const meanDiff = Math.abs(groupMeans[i] - groupMeans[j]);
      const ni = ns[i];
      const nj = ns[j];
      const se = Math.sqrt(msError * (1 / ni + 1 / nj));
      const scheffeCI = scheffeCritical * se;
      const significant = meanDiff > scheffeCI;

      comparisons.push({
        group1: i + 1,
        group2: j + 1,
        meanDifference: meanDiff,
        scheffeCI: scheffeCI,
        significant: significant,
        interpretation: significant ? `Groups ${i + 1} and ${j + 1} differ significantly` : 'Not significant'
      });
    }
  }

  return {
    method: 'Scheffe',
    fCritical,
    scheffeCritical,
    comparisons,
    summary: `${comparisons.filter(c => c.significant).length} of ${comparisons.length} pairwise comparisons significant`
  };
}

// Bonferroni Correction
function bonferroniTest(groups, alpha = 0.05) {
  const k = groups.length;
  const numComparisons = (k * (k - 1)) / 2;
  const adjustedAlpha = alpha / numComparisons;
  const groupMeans = groups.map(g => mean(g));
  const groupVars = groups.map(g => (g.length > 1 ? variance(g, 1) : 0));
  const ns = groups.map(g => g.length);

  const comparisons = [];
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const meanDiff = Math.abs(groupMeans[i] - groupMeans[j]);
      const se = Math.sqrt(groupVars[i] / ns[i] + groupVars[j] / ns[j]);
      const tStat = meanDiff / se;
      // Rough p-value approximation using t-distribution
      const pValue = 2 * (1 - jStat.studentt.cdf(Math.abs(tStat), Math.min(ns[i], ns[j]) - 1));
      const significant = pValue < adjustedAlpha;

      comparisons.push({
        group1: i + 1,
        group2: j + 1,
        meanDifference: meanDiff,
        pValue: pValue,
        adjustedAlpha: adjustedAlpha,
        significant: significant,
        interpretation: significant ? `Groups ${i + 1} and ${j + 1} differ significantly` : 'Not significant'
      });
    }
  }

  return {
    method: 'Bonferroni',
    originalAlpha: alpha,
    adjustedAlpha: adjustedAlpha,
    numComparisons: numComparisons,
    comparisons,
    summary: `${comparisons.filter(c => c.significant).length} of ${comparisons.length} pairwise comparisons significant (α adjusted to ${adjustedAlpha.toFixed(4)})`
  };
}

module.exports = {
  tukeyHSD,
  scheffeTest,
  bonferroniTest
};
