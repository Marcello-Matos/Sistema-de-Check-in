const db = require('../config/database').connection;

// Obter todas as integrações
exports.getIntegrations = (req, res) => {
    const sql = 'SELECT * FROM integrations ORDER BY platform';
    
    db.query(sql, (err, results) => {
        if (err) {
            console.error('❌ Erro ao buscar integrações:', err);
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
};

// Obter integração por plataforma
exports.getIntegrationByPlatform = (req, res) => {
    const { platform } = req.params;
    const sql = 'SELECT * FROM integrations WHERE platform = ?';
    
    db.query(sql, [platform], (err, results) => {
        if (err) {
            console.error(`❌ Erro ao buscar integração ${platform}:`, err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao buscar integração' 
            });
        }
        
        if (results.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Integração não encontrada' 
            });
        }
        
        res.json({ 
            success: true, 
            data: results[0] 
        });
    });
};

// Criar/atualizar integração
exports.saveIntegration = (req, res) => {
    const { platform, api_key, api_secret, studio_id, is_connected } = req.body;
    
    if (!platform || !api_key || !api_secret || !studio_id) {
        return res.status(400).json({ 
            success: false, 
            error: 'Dados incompletos' 
        });
    }
    
    const sql = `
        INSERT INTO integrations 
        (platform, api_key, api_secret, studio_id, is_connected, last_sync)
        VALUES (?, ?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
        api_key = VALUES(api_key),
        api_secret = VALUES(api_secret),
        studio_id = VALUES(studio_id),
        is_connected = VALUES(is_connected),
        last_sync = NOW(),
        updated_at = NOW()
    `;
    
    db.query(sql, [platform, api_key, api_secret, studio_id, is_connected || true], (err, result) => {
        if (err) {
            console.error(`❌ Erro ao salvar integração ${platform}:`, err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao salvar integração' 
            });
        }
        
        res.json({ 
            success: true, 
            message: `Integração ${platform} salva com sucesso`,
            data: { id: result.insertId, platform }
        });
    });
};

// Sincronizar alunos da plataforma (simulação)
exports.syncStudents = async (req, res) => {
    const { platform } = req.params;
    
    try {
        // Aqui você implementaria a chamada real à API da plataforma
        // Por enquanto, vamos simular
        
        console.log(`🔄 Sincronizando alunos da plataforma: ${platform}`);
        
        // Simular delay de API
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Atualizar last_sync
        const updateSql = 'UPDATE integrations SET last_sync = NOW() WHERE platform = ?';
        db.query(updateSql, [platform]);
        
        res.json({ 
            success: true, 
            message: `Alunos da plataforma ${platform} sincronizados`,
            data: { 
                platform,
                last_sync: new Date().toISOString(),
                students_synced: Math.floor(Math.random() * 20) + 10
            }
        });
        
    } catch (error) {
        console.error(`❌ Erro ao sincronizar ${platform}:`, error);
        res.status(500).json({ 
            success: false, 
            error: 'Erro ao sincronizar alunos' 
        });
    }
};