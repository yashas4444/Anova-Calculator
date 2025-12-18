const { jStat } = require('jstat');

function mean(arr) {
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function variance(arr, ddof = 1) {
  const m = mean(arr);
  return arr.reduce((s, v) => s + (v - m) * (v - m), 0) / (arr.length - ddof);
}

module.exports = function computeTwoWayANOVA(data, options = {}) {
  const { alpha = 0.05, includeInteraction = true } = options;
  const a = data.length; // levels of factor A
  const b = data[0].length; // levels of factor B
  const n = data[0][0].length; // observations per cell
  const N = a * b * n; // total observations

  // Flatten all data and compute grand mean
  const allData = data.flat(2);
  const grandMean = mean(allData);

  // Compute cell means
  const cellMeans = data.map(aLevel => aLevel.map(cell => mean(cell)));

  // Compute factor means
  const factorAMeans = data.map(aLevel => {
    const cellData = aLevel.flat();
    return mean(cellData);
  });

  const factorBMeans = Array.from({ length: b }, (_, j) => {
    const cellData = data.map(aLevel => aLevel[j]).flat();
    return mean(cellData);
  });

  // Compute sum of squares
  const ssTotal = allData.reduce((s, v) => s + Math.pow(v - grandMean, 2), 0);

  const ssA = b * n * factorAMeans.reduce((s, m) => s + Math.pow(m - grandMean, 2), 0);
  const ssB = a * n * factorBMeans.reduce((s, m) => s + Math.pow(m - grandMean, 2), 0);

  const ssAB = n * data.reduce((s, aLevel, i) => {
    return s + aLevel.reduce((s2, cell, j) => {
      const predicted = factorAMeans[i] + factorBMeans[j] - grandMean;
      return s2 + Math.pow(cellMeans[i][j] - predicted, 2);
    }, 0);
  }, 0);

  const ssError = ssTotal - ssA - ssB - ssAB;

  // Degrees of freedom
  const dfA = a - 1;
  const dfB = b - 1;
  const dfAB = (a - 1) * (b - 1);
  const dfError = a * b * (n - 1);

  // Mean squares
  const msA = ssA / dfA;
  const msB = ssB / dfB;
  const msAB = includeInteraction ? ssAB / dfAB : 0;
  const msError = ssError / dfError;

  // F statistics
  const fA = msA / msError;
  const fB = msB / msError;
  const fAB = includeInteraction ? msAB / msError : 0;

  // p-values
  let pA = null, pB = null, pAB = null;
  try {
    pA = 1 - jStat.centralF.cdf(fA, dfA, dfError);
    pB = 1 - jStat.centralF.cdf(fB, dfB, dfError);
    if (includeInteraction) pAB = 1 - jStat.centralF.cdf(fAB, dfAB, dfError);
  } catch (e) {
    // handle error
  }

  const stepByStep = [];
  stepByStep.push(`Two-Way ANOVA: ${a} levels of Factor A × ${b} levels of Factor B`);
  stepByStep.push(`Observations per cell: ${n}`);
  stepByStep.push(`Grand mean = ${grandMean.toFixed(6)}`);
  stepByStep.push(`Factor A means: ${factorAMeans.map(m => m.toFixed(4)).join(', ')}`);
  stepByStep.push(`Factor B means: ${factorBMeans.map(m => m.toFixed(4)).join(', ')}`);
  stepByStep.push(`SS_A = ${ssA.toFixed(6)}, SS_B = ${ssB.toFixed(6)}`);
  if (includeInteraction) stepByStep.push(`SS_AB = ${ssAB.toFixed(6)}`);
  stepByStep.push(`SS_Error = ${ssError.toFixed(6)}, SS_Total = ${ssTotal.toFixed(6)}`);

  return {
    descriptiveStats: cellMeans.map((aLevel, i) => ({
      factorA: i + 1,
      cells: aLevel.map((m, j) => ({
        factorB: j + 1,
        mean: m,
        n: n
      }))
    })),
    anovaTable: {
      sources: includeInteraction ? ['Factor A', 'Factor B', 'Interaction', 'Error', 'Total'] : ['Factor A', 'Factor B', 'Error', 'Total'],
      SS: includeInteraction ? [ssA, ssB, ssAB, ssError, ssTotal] : [ssA, ssB, ssError, ssTotal],
      df: includeInteraction ? [dfA, dfB, dfAB, dfError, a * b * n - 1] : [dfA, dfB, dfError, a * b * n - 1],
      MS: includeInteraction ? [msA, msB, msAB, msError] : [msA, msB, msError],
      F: includeInteraction ? [fA, fB, fAB] : [fA, fB],
      pValue: includeInteraction ? [pA, pB, pAB] : [pA, pB]
    },
    mainEffects: {
      factorA: {
        fStatistic: fA,
        pValue: pA,
        decision: pA !== null && pA < alpha ? `Reject H0 at α=${alpha}` : `Fail to reject H0 at α=${alpha}`
      },
      factorB: {
        fStatistic: fB,
        pValue: pB,
        decision: pB !== null && pB < alpha ? `Reject H0 at α=${alpha}` : `Fail to reject H0 at α=${alpha}`
      }
    },
    interaction: includeInteraction ? {
      fStatistic: fAB,
      pValue: pAB,
      decision: pAB !== null && pAB < alpha ? `Reject H0 at α=${alpha}` : `Fail to reject H0 at α=${alpha}`
    } : null,
    warnings: [],
    stepByStep
  };
};
