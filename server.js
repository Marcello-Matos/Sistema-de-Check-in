const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Configuração do banco de dados
const { connectToDatabase, testConnection, checkTables } = require('./config/database');

// Importar rotas
const integrationRoutes = require('./routes/integrationRoutes');
const studentRoutes = require('./routes/studentRoutes');
const checkinRoutes = require('./routes/checkinRoutes');
const statsRoutes = require('./routes/statsRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rotas da API
app.use('/api/integrations', integrationRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/checkins', checkinRoutes);
app.use('/api/stats', statsRoutes);

// Rota de saúde do sistema
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'online',
        service: 'Pilates Check-in System API',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
            integrations: '/api/integrations',
            students: '/api/students',
            checkins: '/api/checkins',
            stats: '/api/stats/:platform'
        }
    });
});

// Rota de teste do banco de dados
app.get('/api/database/status', async (req, res) => {
    try {
        const isConnected = await testConnection();
        const tablesExist = await checkTables();
        
        res.json({
            success: true,
            database: {
                connected: isConnected,
                tables_ok: tablesExist,
                status: isConnected && tablesExist ? 'healthy' : 'unhealthy'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: 'Erro ao verificar status do banco de dados'
        });
    }
});

// Inicialização do servidor
async function startServer() {
    try {
        // Conectar ao banco de dados
        await connectToDatabase();
        
        // Testar conexão
        await testConnection();
        
        // Verificar tabelas
        await checkTables();
        
        // Iniciar servidor
        app.listen(PORT, () => {
            console.log('='.repeat(50));
            console.log('🚀 SERVIDOR INICIADO COM SUCESSO!');
            console.log('='.repeat(50));
            console.log(`📡 URL: http://localhost:${PORT}`);
            console.log(`🩺 Health Check: http://localhost:${PORT}/api/health`);
            console.log(`🗄️  Database Status: http://localhost:${PORT}/api/database/status`);
            console.log('='.repeat(50));
            console.log('📊 Endpoints disponíveis:');
            console.log(`  GET  /api/integrations          - Listar integrações`);
            console.log(`  POST /api/integrations          - Salvar integração`);
            console.log(`  GET  /api/students/platform/:platform - Listar alunos por plataforma`);
            console.log(`  POST /api/checkins              - Registrar check-in`);
            console.log(`  GET  /api/checkins              - Histórico de check-ins`);
            console.log(`  GET  /api/stats/:platform       - Estatísticas`);
            console.log('='.repeat(50));
        });
        
    } catch (error) {
        console.error('❌ Falha ao iniciar o servidor:', error);
        console.log('💡 Verifique se:');
        console.log('   1. O MySQL está rodando');
        console.log('   2. O banco "pilates" existe');
        console.log('   3. As credenciais estão corretas no arquivo .env');
        process.exit(1);
    }
}

// Criar arquivo .env se não existir
const fs = require('fs');
if (!fs.existsSync('.env')) {
    fs.writeFileSync('.env', 
`# Configuração do Banco de Dados MySQL
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=pilates
DB_PORT=3306

# Configuração do Servidor
PORT=3001
NODE_ENV=development`
    );
    console.log('📄 Arquivo .env criado. Configure suas credenciais MySQL.');
}

startServer();