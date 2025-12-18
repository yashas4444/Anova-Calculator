const { v4: uuidv4 } = require('uuid');
const computeOneWayANOVA = require('../utils/statistics/anova');
const computeTwoWayANOVA = require('../utils/statistics/twoWayAnova');

exports.oneWayANOVA = (req, res) => {
  const start = Date.now();
  try {
    const { groups, alpha = 0.05, calculatePostHoc = false, metadata = {} } = req.body;

    const results = computeOneWayANOVA(groups, { alpha, calculatePostHoc });

    const calculationId = uuidv4();
    const response = {
      success: true,
      calculationId,
      timestamp: new Date().toISOString(),
      executionTime: Date.now() - start,
      parameters: {
        testType: 'one-way-anova',
        numberOfGroups: groups.length,
        totalObservations: groups.reduce((s, g) => s + g.length, 0),
        alphaLevel: alpha,
        metadata
      },
      results,
      interpretation: results.interpretation || '',
      warnings: results.warnings || [],
      stepByStep: results.stepByStep || []
    };

    return res.status(200).json(response);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

exports.twoWayANOVA = (req, res) => {
  const start = Date.now();
  try {
    const { data, alpha = 0.05, includeInteraction = true, metadata = {} } = req.body;

    const results = computeTwoWayANOVA(data, { alpha, includeInteraction });

    const calculationId = uuidv4();
    const response = {
      success: true,
      calculationId,
      timestamp: new Date().toISOString(),
      executionTime: Date.now() - start,
      parameters: {
        testType: 'two-way-anova',
        design: `${data.length}×${data[0].length} with ${data[0][0].length} replicates`,
        alphaLevel: alpha,
        includeInteraction,
        metadata
      },
      results,
      warnings: results.warnings || [],
      stepByStep: results.stepByStep || []
    };

    return res.status(200).json(response);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

