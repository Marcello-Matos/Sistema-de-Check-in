const express = require('express');
const router = express.Router();
const integrationController = require('../controllers/integrationController');

// GET /api/integrations - Obter todas as integrações
router.get('/', integrationController.getIntegrations);

// GET /api/integrations/:platform - Obter integração por plataforma
router.get('/:platform', integrationController.getIntegrationByPlatform);

// POST /api/integrations - Salvar/atualizar integração
router.post('/', integrationController.saveIntegration);

// POST /api/integrations/:platform/sync - Sincronizar alunos
router.post('/:platform/sync', integrationController.syncStudents);

module.exports = router;