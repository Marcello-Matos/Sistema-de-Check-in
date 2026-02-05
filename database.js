const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Configuração SIMPLES do banco de dados
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'pilates',
    port: 3306
});

// Conectar ao banco
db.connect((err) => {
    if (err) {
        console.error('❌ Erro ao conectar ao MySQL:', err);
        console.log('💡 Verifique se:');
        console.log('   1. O MySQL está rodando');
        console.log('   2. O banco "pilates" existe');
        console.log('   3. As credenciais estão corretas');
        process.exit(1);
    }
    console.log('✅ Conectado ao banco de dados MySQL');
});

// Rota de saúde do sistema
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'online',
        message: 'Sistema de Check-in Pilates está funcionando!',
        timestamp: new Date().toISOString()
    });
});

// Rota para testar conexão com o banco
app.get('/api/test-db', (req, res) => {
    db.query('SELECT 1 as test', (err, results) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao conectar ao banco de dados',
                details: err.message 
            });
        }
        res.json({ 
            success: true, 
            message: 'Conexão com o banco de dados OK',
            data: results 
        });
    });
});

// Rota simples para verificar tabelas
app.get('/api/tables', (req, res) => {
    db.query('SHOW TABLES', (err, results) => {
        if (err) {
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar tabelas' 
            });
        }
        const tables = results.map(row => Object.values(row)[0]);
        res.json({ 
            success: true, 
            tables: tables,
            count: tables.length 
        });
    });
});

// Rota para obter integrações
app.get('/api/integrations', (req, res) => {
    db.query('SELECT * FROM integrations', (err, results) => {
        if (err) {
            console.error('Erro ao buscar integrações:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar integrações' 
            });
        }
        res.json({ 
            success: true, 
            data: results 
        });
    });
});

// Rota para obter alunos por plataforma
app.get('/api/students/:platform', (req, res) => {
    const platform = req.params.platform;
    db.query('SELECT * FROM students WHERE platform = ? AND is_active = TRUE', 
    [platform], (err, results) => {
        if (err) {
            console.error('Erro ao buscar alunos:', err);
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
});

// Rota para registrar check-in
app.post('/api/checkins', (req, res) => {
    const { student_id, student_name, platform, class_type, class_time } = req.body;
    
    const sql = `
        INSERT INTO checkins 
        (student_id, student_name, platform, class_type, class_time, status, checkin_time)
        VALUES (?, ?, ?, ?, ?, 'completed', NOW())
    `;
    
    db.query(sql, [student_id, student_name, platform, class_type, class_time], (err, result) => {
        if (err) {
            console.error('Erro ao registrar check-in:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao registrar check-in' 
            });
        }
        
        res.json({ 
            success: true, 
            message: 'Check-in registrado com sucesso!',
            checkin_id: result.insertId 
        });
    });
});

// Rota para obter histórico de check-ins
app.get('/api/checkins', (req, res) => {
    const limit = req.query.limit || 50;
    const sql = `
        SELECT c.*, s.email, s.phone 
        FROM checkins c
        LEFT JOIN students s ON c.student_id = s.id
        ORDER BY c.checkin_time DESC
        LIMIT ?
    `;
    
    db.query(sql, [parseInt(limit)], (err, results) => {
        if (err) {
            console.error('Erro ao buscar check-ins:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar check-ins' 
            });
        }
        res.json({ 
            success: true, 
            data: results 
        });
    });
});

// Rota para estatísticas
app.get('/api/stats/:platform', (req, res) => {
    const platform = req.params.platform;
    
    // Query para hoje
    const todayQuery = `SELECT COUNT(*) as today FROM checkins WHERE platform = ? AND DATE(checkin_time) = CURDATE()`;
    const weekQuery = `SELECT COUNT(*) as week FROM checkins WHERE platform = ? AND YEARWEEK(checkin_time) = YEARWEEK(CURDATE())`;
    const monthQuery = `SELECT COUNT(*) as month FROM checkins WHERE platform = ? AND MONTH(checkin_time) = MONTH(CURDATE()) AND YEAR(checkin_time) = YEAR(CURDATE())`;
    
    db.query(todayQuery, [platform], (errToday, resultToday) => {
        if (errToday) {
            console.error('Erro ao buscar estatísticas:', errToday);
            return res.status(500).json({ error: 'Erro ao buscar estatísticas' });
        }
        
        db.query(weekQuery, [platform], (errWeek, resultWeek) => {
            if (errWeek) {
                console.error('Erro ao buscar estatísticas:', errWeek);
                return res.status(500).json({ error: 'Erro ao buscar estatísticas' });
            }
            
            db.query(monthQuery, [platform], (errMonth, resultMonth) => {
                if (errMonth) {
                    console.error('Erro ao buscar estatísticas:', errMonth);
                    return res.status(500).json({ error: 'Erro ao buscar estatísticas' });
                }
                
                const stats = {
                    today: resultToday[0]?.today || 0,
                    week: resultWeek[0]?.week || 0,
                    month: resultMonth[0]?.month || 0
                };
                
                res.json({ 
                    success: true, 
                    data: stats 
                });
            });
        });
    });
});

// 🚀 Iniciar servidor
app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('🚀 SERVIDOR INICIADO COM SUCESSO!');
    console.log('='.repeat(50));
    console.log(`📡 URL: http://localhost:${PORT}`);
    console.log(`🩺 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`🗄️  Teste DB: http://localhost:${PORT}/api/test-db`);
    console.log(`📊 Tabelas: http://localhost:${PORT}/api/tables`);
    console.log('='.repeat(50));
});