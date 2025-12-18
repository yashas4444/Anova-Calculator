const express = require('express');
const router = express.Router();
const validateRequest = require('../middleware/validateRequest');
const anovaController = require('../controllers/anovaController');

router.post('/one-way', validateRequest, anovaController.oneWayANOVA);
router.post('/two-way', anovaController.twoWayANOVA);

module.exports = router;

