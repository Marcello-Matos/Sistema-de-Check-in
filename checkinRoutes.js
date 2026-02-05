const express = require('express');
const router = express.Router();
const checkinController = require('../controllers/checkinController');

// POST /api/checkins - Registrar novo check-in
router.post('/', checkinController.createCheckin);

// GET /api/checkins - Obter histórico de check-ins
router.get('/', checkinController.getCheckins);

// GET /api/checkins/student/:student_id - Obter check-ins por aluno
router.get('/student/:student_id', checkinController.getCheckinsByStudent);

module.exports = router;