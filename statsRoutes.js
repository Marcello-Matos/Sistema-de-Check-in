const express = require('express');
const router = express.Router();
const statsController = require('../controllers/statsController');

// GET /api/stats/:platform - Obter estatísticas por plataforma
router.get('/:platform', statsController.getStatsByPlatform);

// GET /api/stats/:platform/detailed - Obter estatísticas detalhadas
router.get('/:platform/detailed', statsController.getDetailedStats);

// POST /api/stats/:platform/cache - Atualizar cache de estatísticas
router.post('/:platform/cache', statsController.updateStatsCache);

module.exports = router;