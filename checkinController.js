const db = require('../config/database').connection;

// Registrar check-in
exports.createCheckin = (req, res) => {
    const { student_id, student_name, platform, class_type, class_time, is_automatic } = req.body;
    
    // Validação básica
    if (!student_id || !student_name || !platform || !class_type) {
        return res.status(400).json({ 
            success: false, 
            error: 'Dados incompletos para check-in' 
        });
    }
    
    const sql = `
        INSERT INTO checkins 
        (student_id, student_name, platform, class_type, class_time, is_automatic, status, checkin_time)
        VALUES (?, ?, ?, ?, ?, ?, 'completed', NOW())
    `;
    
    db.query(sql, [
        student_id, 
        student_name, 
        platform, 
        class_type, 
        class_time || null, 
        is_automatic || false
    ], (err, result) => {
        if (err) {
            console.error('❌ Erro ao registrar check-in:', err);
            return res.status(500).json({ 
                success: false, 
                error: 'Erro ao registrar check-in' 
            });
        }
        
        // Buscar dados do aluno para resposta
        const studentSql = 'SELECT email, phone FROM students WHERE id = ?';
        db.query(studentSql, [student_id], (studentErr, studentResults) => {
            const studentData = studentResults.length > 0 ? studentResults[0] : {};
            
            const responseData = {
                id: result.insertId,
                student_id,
                student_name,
                platform,
                class_type,
                class_time,
                checkin_time: new Date().toISOString(),
                status: 'completed',
                is_automatic: is_automatic || false,
                student_email: studentData.email,
                student_phone: studentData.phone
            };
            
            res.json({ 
                success: true, 
                message: 'Check-in registrado com sucesso!',
                data: responseData
            });
        });
    });
};

// Obter histórico de check-ins
exports.getCheckins = (req, res) => {
    const { limit = 50, platform, date } = req.query;
    
    let sql = `
        SELECT c.*, s.email, s.phone 
        FROM checkins c
        LEFT JOIN students s ON c.student_id = s.id
        WHERE 1=1
    `;
    const params = [];
    
    if (platform) {
        sql += ' AND c.platform = ?';
        params.push(platform);
    }
    
    if (date) {
        sql += ' AND DATE(c.checkin_time) = ?';
        params.push(date);
    }
    
    sql += ' ORDER BY c.checkin_time DESC LIMIT ?';
    params.push(parseInt(limit));
    
    db.query(sql, params, (err, results) => {
        if (err) {
            console.error('❌ Erro ao buscar check-ins:', err);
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
};

// Obter check-ins por aluno
exports.getCheckinsByStudent = (req, res) => {
    const { student_id } = req.params;
    const { limit = 20 } = req.query;
    
    const sql = `
        SELECT * FROM checkins 
        WHERE student_id = ? 
        ORDER BY checkin_time DESC 
        LIMIT ?
    `;
    
    db.query(sql, [student_id, parseInt(limit)], (err, results) => {
        if (err) {
            console.error(`❌ Erro ao buscar check-ins do aluno ${student_id}:`, err);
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
};