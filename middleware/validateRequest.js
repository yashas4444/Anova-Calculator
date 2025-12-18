module.exports = function validateRequest(req, res, next) {
  const { groups, alpha } = req.body;

  if (!Array.isArray(groups) || groups.length < 2) {
    return res.status(400).json({ success: false, error: '`groups` must be an array with at least 2 groups' });
  }

  for (const g of groups) {
    if (!Array.isArray(g) || g.length < 2) {
      return res.status(400).json({ success: false, error: 'Each group must be an array with at least 2 numeric observations' });
    }
    for (const v of g) {
      if (typeof v !== 'number' || Number.isNaN(v)) {
        return res.status(400).json({ success: false, error: 'All observations must be numeric' });
      }
    }
  }

  if (alpha !== undefined) {
    if (typeof alpha !== 'number' || alpha <= 0 || alpha >= 1) {
      return res.status(400).json({ success: false, error: '`alpha` must be a number between 0 and 1' });
    }
  }

  next();
};
