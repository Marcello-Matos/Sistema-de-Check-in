const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');

// GET /api/students - Obter todos os alunos
router.get('/', studentController.getStudents);

// GET /api/students/platform/:platform - Obter alunos por plataforma
router.get('/platform/:platform', studentController.getStudentsByPlatform);

// GET /api/students/:id - Obter aluno por ID
router.get('/:id', studentController.getStudentById);

// GET /api/students/:name/:platform - Buscar aluno por nome e plataforma
router.get('/:name/:platform', studentController.getStudentByNameAndPlatform);

module.exports = router;