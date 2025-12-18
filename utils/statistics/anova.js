const { jStat } = require('jstat');
const { tukeyHSD, scheffeTest, bonferroniTest } = require('./postHoc');

function mean(arr) {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function variance(arr, ddof = 1) {
  const m = mean(arr);
  return arr.reduce((s, v) => s + (v - m) * (v - m), 0) / (arr.length - ddof);
}

function isAllIdentical(groups) {
  return groups.every(g => g.every(v => v === g[0]));
}

module.exports = function computeOneWayANOVA(groups, options = {}) {
  const k = groups.length;
  const ns = groups.map(g => g.length);
  const Ns = ns.reduce((s, v) => s + v, 0);

  const groupMeans = groups.map(g => mean(g));
  const grandMean = groups.reduce((s, g, i) => s + groupMeans[i] * g.length, 0) / Ns;

  const ssBetween = groups.reduce((s, g, i) => s + g.length * Math.pow(groupMeans[i] - grandMean, 2), 0);

  const ssWithin = groups.reduce((s, g) => s + g.reduce((ss, x) => ss + Math.pow(x - mean(g), 2), 0), 0);

  const ssTotal = ssBetween + ssWithin;

  const dfBetween = k - 1;
  const dfWithin = Ns - k;

  const msBetween = dfBetween > 0 ? ssBetween / dfBetween : 0;
  const msWithin = dfWithin > 0 ? ssWithin / dfWithin : 0;

  const fStatistic = msWithin > 0 ? msBetween / msWithin : 0;

  let pValue = null;
  try {
    const cdf = jStat.centralF.cdf(fStatistic, dfBetween, dfWithin);
    pValue = 1 - cdf;
  } catch (e) {
    pValue = null;
  }

  const etaSquared = ssBetween / ssTotal;
  const omegaSquared = (ssBetween - dfBetween * msWithin) / (ssTotal + msWithin);

  const warnings = [];
  if (isAllIdentical(groups)) warnings.push('All values identical across groups — F will be 0');

  const variances = groups.map(g => (g.length > 1 ? variance(g, 1) : 0));
  const maxVar = Math.max(...variances);
  const minVar = Math.min(...variances.filter(v => v > 0) || [0]);
  if (minVar > 0 && maxVar / minVar > 4) warnings.push('Variance ratio > 4 — heteroscedasticity suspected');

  const stepByStep = [];
  stepByStep.push('Step 1: Compute each group mean');
  groupMeans.forEach((m, i) => stepByStep.push(`Group ${i + 1} mean = ${m.toFixed(6)}`));
  stepByStep.push(`Step 2: Compute grand mean = ${grandMean.toFixed(6)}`);
  stepByStep.push(`Step 3: Compute SS_between = ${ssBetween.toFixed(6)}`);
  stepByStep.push(`Step 4: Compute SS_within = ${ssWithin.toFixed(6)}`);
  stepByStep.push(`Step 5: Degrees of freedom: between = ${dfBetween}, within = ${dfWithin}`);
  stepByStep.push(`Step 6: Mean squares: MS_between = ${msBetween.toFixed(6)}, MS_within = ${msWithin.toFixed(6)}`);
  stepByStep.push(`Step 7: F = MS_between / MS_within = ${fStatistic.toFixed(6)}`);

  const interpretation = (() => {
    if (pValue === null) return 'p-value could not be calculated';
    const alpha = options.alpha || 0.05;
    if (pValue < alpha) return `Reject H0 at alpha=${alpha}`;
    return `Fail to reject H0 at alpha=${alpha}`;
  })();

  // Compute post-hoc tests if ANOVA is significant
  let postHocTests = null;
  const alpha = options.alpha || 0.05;
  if (k > 2 && pValue !== null && pValue < alpha) {
    postHocTests = {
      tukey: tukeyHSD(groups, msWithin, alpha),
      scheffe: scheffeTest(groups, msWithin, dfBetween, alpha),
      bonferroni: bonferroniTest(groups, alpha)
    };
  }

  return {
    descriptiveStats: groups.map((g, i) => ({
      group: i + 1,
      n: g.length,
      mean: groupMeans[i],
      variance: g.length > 1 ? variance(g, 1) : 0,
      stdDev: Math.sqrt(g.length > 1 ? variance(g, 1) : 0)
    })),
    anovaTable: {
      sources: ['Between', 'Within', 'Total'],
      SS: [ssBetween, ssWithin, ssTotal],
      df: [dfBetween, dfWithin, dfBetween + dfWithin],
      MS: dfWithin > 0 ? [msBetween, msWithin] : [msBetween],
      F: [fStatistic],
      pValue
    },
    effectSizes: {
      etaSquared,
      omegaSquared,
      interpretation: etaSquared < 0.01 ? 'Negligible' : etaSquared < 0.06 ? 'Small' : etaSquared < 0.14 ? 'Medium' : 'Large'
    },
    hypothesisTesting: {
      fStatistic,
      pValue,
      criticalF: null,
      decision: interpretation
    },
    assumptions: {
      variances,
      warnings
    },
    postHocTests,
    warnings,
    stepByStep,
    interpretation
  };
};
