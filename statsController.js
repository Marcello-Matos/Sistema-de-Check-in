const db = require('../config/database').connection;

// Obter estatísticas por plataforma
exports.getStatsByPlatform = (req, res) => {
    const { platform } = req.params;
    
    // Query para estatísticas de hoje
    const todayQuery = `
        SELECT COUNT(*) as today 
        FROM checkins 
        WHERE platform = ? 
        AND DATE(checkin_time) = CURDATE()
    `;
    
    // Query para estatísticas da semana
    const weekQuery = `
        SELECT COUNT(*) as week 
        FROM checkins 
        WHERE platform = ? 
        AND YEARWEEK(checkin_time, 1) = YEARWEEK(CURDATE(), 1)
    `;
    
    // Query para estatísticas do mês
    const monthQuery = `
        SELECT COUNT(*) as month 
        FROM checkins 
        WHERE platform = ? 
        AND MONTH(checkin_time) = MONTH(CURDATE())
        AND YEAR(checkin_time) = YEAR(CURDATE())
    `;
    
    // Executar todas as queries em paralelo
    db.promise().query(todayQuery, [platform])
        .then(([todayResults]) => {
            return db.promise().query(weekQuery, [platform])
                .then(([weekResults]) => {
                    return db.promise().query(monthQuery, [platform])
                        .then(([monthResults]) => {
                            const stats = {
                                today: todayResults[0]?.today || 0,
                                week: weekResults[0]?.week || 0,
                                month: monthResults[0]?.month || 0
                            };
                            
                            res.json({ 
                                success: true, 
                                data: stats 
                            });
                        });
                });
        })
        .catch(err => {
            console.error(`❌ Erro ao buscar estatísticas da plataforma ${platform}:`, err);
            res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar estatísticas' 
            });
        });
};

// Obter estatísticas detalhadas
exports.getDetailedStats = (req, res) => {
    const { platform } = req.params;
    const { days = 7 } = req.query;
    
    const sql = `
        SELECT 
            DATE(checkin_time) as date,
            COUNT(*) as total_checkins,
            COUNT(DISTINCT student_id) as unique_students
        FROM checkins
        WHERE platform = ?
        AND checkin_time >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        GROUP BY DATE(checkin_time)
        ORDER BY date DESC
    `;
    
    db.query(sql, [platform, parseInt(days)], (err, results) => {
        if (err) {
            console.error(`❌ Erro ao buscar estatísticas detalhadas ${platform}:`, err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar estatísticas' 
            });
        }
        
        res.json({ 
            success: true, 
            data: results 
        });
    });
};

// Atualizar cache de estatísticas
exports.updateStatsCache = (req, res) => {
    const { platform } = req.params;
    
    // Esta função atualizaria o cache de estatísticas
    // Por enquanto, vamos apenas simular
    
    console.log(`📊 Atualizando cache de estatísticas para: ${platform}`);
    
    res.json({ 
        success: true, 
        message: 'Cache de estatísticas atualizado',
        data: { platform, updated_at: new Date().toISOString() }
    });
};