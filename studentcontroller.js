const db = require('../config/database').connection;

// Obter todos os alunos
exports.getStudents = (req, res) => {
    const sql = 'SELECT * FROM students WHERE is_active = TRUE ORDER BY name';
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error('❌ Erro ao buscar alunos:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar alunos' 
            });
        }
        
        res.json({ 
            success: true, 
            data: results 
        });
    });
};

// Obter alunos por plataforma
exports.getStudentsByPlatform = (req, res) => {
    const { platform } = req.params;
    const sql = 'SELECT * FROM students WHERE platform = ? AND is_active = TRUE ORDER BY name';
    
    db.query(sql, [platform], (err, results) => {
        if (err) {
            console.error(`❌ Erro ao buscar alunos da plataforma ${platform}:`, err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar alunos' 
            });
        }
        
        res.json({ 
            success: true, 
            data: results 
        });
    });
};

// Buscar aluno por ID
exports.getStudentById = (req, res) => {
    const { id } = req.params;
    const sql = 'SELECT * FROM students WHERE id = ?';
    
    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error(`❌ Erro ao buscar aluno ID ${id}:`, err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar aluno' 
            });
        }
        
        if (results.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Aluno não encontrado' 
            });
        }
        
        res.json({ 
            success: true, 
            data: results[0] 
        });
    });
};

// Buscar aluno por nome e plataforma
exports.getStudentByNameAndPlatform = (req, res) => {
    const { name, platform } = req.params;
    const sql = 'SELECT * FROM students WHERE name = ? AND platform = ? AND is_active = TRUE';
    
    db.query(sql, [name, platform], (err, results) => {
        if (err) {
            console.error(`❌ Erro ao buscar aluno ${name} (${platform}):`, err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar aluno' 
            });
        }
        
        if (results.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Aluno não encontrado' 
            });
        }
        
        res.json({ 
            success: true, 
            data: results[0] 
        });
    });
};