 // Configurações
        const API_BASE_URL = 'http://localhost:3001/api';
        
        // Dados do sistema
        const systemData = {
            integrations: {
                wellhub: { connected: false, apiKey: '', students: [], lastSync: null },
                totalpass: { connected: false, apiKey: '', students: [], lastSync: null }
            },
            checkins: {
                wellhub: { today: 0, week: 0, month: 0, history: [] },
                totalpass: { today: 0, week: 0, month: 0, history: [] }
            },
            history: []
        };
        
        // Elementos DOM
        const elements = {
            wellhubCheckinBtn: document.getElementById('wellhubCheckinBtn'),
            totalpassCheckinBtn: document.getElementById('totalpassCheckinBtn'),
            connectWellHubBtn: document.getElementById('connectWellHubBtn'),
            connectTotalPassBtn: document.getElementById('connectTotalPassBtn'),
            refreshStudentsBtn: document.getElementById('refreshStudentsBtn'),
            successAlert: document.getElementById('successAlert'),
            errorAlert: document.getElementById('errorAlert'),
            infoAlert: document.getElementById('infoAlert'),
            successMessage: document.getElementById('successMessage'),
            errorMessage: document.getElementById('errorMessage'),
            infoMessage: document.getElementById('infoMessage'),
            checkinHistory: document.getElementById('checkinHistory'),
            autoCheckinToggle: document.getElementById('autoCheckinToggle'),
            integrationModal: document.getElementById('integrationModal'),
            closeModal: document.getElementById('closeModal'),
            saveIntegrationBtn: document.getElementById('saveIntegrationBtn'),
            lastUpdate: document.getElementById('lastUpdate')
        };
        
        // Variáveis de controle
        let currentPlatform = '';
        let autoCheckinInterval;
        
        // Inicialização
        document.addEventListener('DOMContentLoaded', function() {
            // Atualizar ano no footer
            document.getElementById('currentYear').textContent = new Date().getFullYear();
            
            // Carregar dados salvos localmente (fallback)
            loadSavedData();
            
            // Configurar eventos
            setupEventListeners();
            
            // Atualizar interface com dados locais
            updateInterface();
            
            // Tentar carregar dados do banco
            loadInitialData();
            
            // Atualizar timestamp
            updateLastUpdateTime();
            
            // Atualizar timestamp a cada minuto
            setInterval(updateLastUpdateTime, 60000);
            
            // Adicionar animação de entrada
            setTimeout(() => {
                document.querySelectorAll('.step-card, .platform-card').forEach((el, index) => {
                    setTimeout(() => {
                        el.style.animation = 'fadeInUp 0.6s ease forwards';
                    }, index * 100);
                });
            }, 300);
        });
        
        // Configurar eventos
        function setupEventListeners() {
            // Check-in Well Hub
            elements.wellhubCheckinBtn.addEventListener('click', async function() {
                const student = document.getElementById('wellhubStudent').value;
                const classType = document.getElementById('wellhubClass').value;
                
                if (!student || !classType) {
                    showError('Por favor, selecione um aluno e uma aula.');
                    return;
                }
                
                await processCheckin('Well Hub', student, classType);
            });
            
            // Check-in TotalPass
            elements.totalpassCheckinBtn.addEventListener('click', async function() {
                const student = document.getElementById('totalpassStudent').value;
                const classType = document.getElementById('totalpassClass').value;
                
                if (!student || !classType) {
                    showError('Por favor, selecione um aluno e uma aula.');
                    return;
                }
                
                await processCheckin('TotalPass', student, classType);
            });
            
            // Conectar Well Hub
            elements.connectWellHubBtn.addEventListener('click', function() {
                currentPlatform = 'wellhub';
                showIntegrationModal('Well Hub');
            });
            
            // Conectar TotalPass
            elements.connectTotalPassBtn.addEventListener('click', function() {
                currentPlatform = 'totalpass';
                showIntegrationModal('TotalPass');
            });
            
            // Atualizar alunos
            elements.refreshStudentsBtn.addEventListener('click', function() {
                refreshStudents();
            });
            
            // Toggle automático
            elements.autoCheckinToggle.addEventListener('change', function() {
                if (this.checked) {
                    localStorage.setItem('autoCheckinEnabled', 'true');
                    startAutoCheckin();
                    showSuccess('Modo automático ativado.');
                } else {
                    localStorage.setItem('autoCheckinEnabled', 'false');
                    stopAutoCheckin();
                    showSuccess('Modo automático desativado.');
                }
            });
            
            // Modal
            elements.closeModal.addEventListener('click', function() {
                hideModal();
            });
            
            elements.saveIntegrationBtn.addEventListener('click', async function() {
                await saveIntegration();
            });
            
            window.addEventListener('click', function(event) {
                if (event.target === elements.integrationModal) {
                    hideModal();
                }
            });
        }
        
        // Funções de UI
        function showModal() {
            elements.integrationModal.classList.add('show');
        }
        
        function hideModal() {
            elements.integrationModal.classList.remove('show');
            setTimeout(() => {
                document.getElementById('apiKey').value = '';
                document.getElementById('apiSecret').value = '';
                document.getElementById('studioId').value = '';
            }, 300);
        }
        
        function showIntegrationModal(platformName) {
            document.querySelector('.modal-header h3').innerHTML = `<i class="fas fa-link"></i> Configurar ${platformName}`;
            showModal();
        }
        
        function updateLastUpdateTime() {
            const now = new Date();
            const timeString = now.toLocaleTimeString('pt-BR');
            elements.lastUpdate.textContent = `Última atualização: ${timeString}`;
        }
        
        // Funções de alerta
        function showAlert(alertElement, message) {
            const messageElement = alertElement.querySelector('span');
            messageElement.textContent = message;
            alertElement.classList.add('show');
            
            setTimeout(() => {
                alertElement.classList.remove('show');
            }, 5000);
        }
        
        function showSuccess(message) {
            showAlert(elements.successAlert, message);
        }
        
        function showError(message) {
            showAlert(elements.errorAlert, message);
        }
        
        function showInfo(message) {
            showAlert(elements.infoAlert, message);
        }
        
        // Operações de dados
        function loadSavedData() {
            const savedData = localStorage.getItem('pilatesCheckSystem');
            if (savedData) {
                try {
                    Object.assign(systemData, JSON.parse(savedData));
                } catch (e) {
                    console.error('Erro ao carregar dados:', e);
                }
            }
        }
        
        function saveData() {
            localStorage.setItem('pilatesCheckSystem', JSON.stringify(systemData));
        }
        
        // 🔄 FUNÇÃO PRINCIPAL - Carregar dados do banco
        async function loadInitialData() {
            try {
                // Testar conexão com backend
                const healthRes = await fetch(`${API_BASE_URL}/health`);
                if (!healthRes.ok) throw new Error('Backend não disponível');
                
                console.log('✅ Backend conectado');
                
                // Carregar integrações
                const integrationsRes = await fetch(`${API_BASE_URL}/integrations`);
                if (integrationsRes.ok) {
                    const integrationsData = await integrationsRes.json();
                    if (integrationsData.success) {
                        integrationsData.data.forEach(integration => {
                            if (integration.platform === 'wellhub') {
                                systemData.integrations.wellhub.connected = integration.is_connected;
                                systemData.integrations.wellhub.apiKey = integration.api_key;
                                systemData.integrations.wellhub.lastSync = integration.last_sync;
                            } else if (integration.platform === 'totalpass') {
                                systemData.integrations.totalpass.connected = integration.is_connected;
                                systemData.integrations.totalpass.apiKey = integration.api_key;
                                systemData.integrations.totalpass.lastSync = integration.last_sync;
                            }
                        });
                    }
                }
                
                // Carregar alunos do Well Hub
                await loadStudents('wellhub');
                
                // Carregar alunos do TotalPass
                await loadStudents('totalpass');
                
                // Carregar estatísticas
                await loadStats();
                
                // Carregar histórico
                await loadHistory();
                
                // Atualizar interface
                updateInterface();
                
                console.log('✅ Dados carregados do banco de dados');
                
                // Esconder alerta info se as integrações estiverem conectadas
                if (systemData.integrations.wellhub.connected && systemData.integrations.totalpass.connected) {
                    elements.infoAlert.style.display = 'none';
                }
                
            } catch (error) {
                console.log('⚠️ Usando modo offline:', error.message);
                // Mostrar alerta informativo
                if (!systemData.integrations.wellhub.connected || !systemData.integrations.totalpass.connected) {
                    showInfo('Conecte suas contas do Well Hub e TotalPass para começar a usar o sistema.');
                }
            }
        }
        
        // Função para carregar alunos
        async function loadStudents(platform) {
            try {
                const response = await fetch(`${API_BASE_URL}/students/${platform}`);
                if (response.ok) {
                    const data = await response.json();
                    if (data.success) {
                        const students = data.data.map(student => student.name);
                        
                        if (platform === 'wellhub') {
                            systemData.integrations.wellhub.students = students;
                        } else {
                            systemData.integrations.totalpass.students = students;
                        }
                        
                        updateStudentLists();
                    }
                }
            } catch (error) {
                console.error(`Erro ao carregar alunos ${platform}:`, error);
            }
        }
        
        // Função para carregar estatísticas
        async function loadStats() {
            try {
                // Well Hub stats
                const wellhubRes = await fetch(`${API_BASE_URL}/stats/wellhub`);
                if (wellhubRes.ok) {
                    const wellhubData = await wellhubRes.json();
                    if (wellhubData.success) {
                        systemData.checkins.wellhub.today = wellhubData.data.today || 0;
                        systemData.checkins.wellhub.week = wellhubData.data.week || 0;
                        systemData.checkins.wellhub.month = wellhubData.data.month || 0;
                    }
                }
                
                // TotalPass stats
                const totalpassRes = await fetch(`${API_BASE_URL}/stats/totalpass`);
                if (totalpassRes.ok) {
                    const totalpassData = await totalpassRes.json();
                    if (totalpassData.success) {
                        systemData.checkins.totalpass.today = totalpassData.data.today || 0;
                        systemData.checkins.totalpass.week = totalpassData.data.week || 0;
                        systemData.checkins.totalpass.month = totalpassData.data.month || 0;
                    }
                }
                
                updateStats();
                
            } catch (error) {
                console.error('Erro ao carregar estatísticas:', error);
            }
        }
        
        // Função para carregar histórico
        async function loadHistory() {
            try {
                const response = await fetch(`${API_BASE_URL}/checkins?limit=50`);
                if (response.ok) {
                    const data = await response.json();
                    if (data.success) {
                        // Converter para o formato esperado
                        systemData.history = data.data.map(item => ({
                            student: item.student_name,
                            platform: item.platform === 'wellhub' ? 'Well Hub' : 'TotalPass',
                            class: item.class_type,
                            time: new Date(item.checkin_time).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}),
                            date: item.checkin_time,
                            status: item.status || 'Concluído'
                        }));
                        
                        updateHistory();
                    }
                }
            } catch (error) {
                console.error('Erro ao carregar histórico:', error);
            }
        }
        
        // Atualizar interface
        function updateInterface() {
            updateIntegrationStatus();
            updateStudentLists();
            updateStats();
            updateHistory();
            
            const wellhubConnected = systemData.integrations.wellhub.connected;
            const totalpassConnected = systemData.integrations.totalpass.connected;
            
            document.getElementById('wellhubStudent').disabled = !wellhubConnected;
            elements.wellhubCheckinBtn.disabled = !wellhubConnected;
            document.getElementById('totalpassStudent').disabled = !totalpassConnected;
            elements.totalpassCheckinBtn.disabled = !totalpassConnected;
            
            // Restaurar modo automático
            if (localStorage.getItem('autoCheckinEnabled') === 'true') {
                elements.autoCheckinToggle.checked = true;
                startAutoCheckin();
            }
        }
        
        function updateIntegrationStatus() {
            const wellhubStatus = document.getElementById('wellhubIntegrationStatus');
            const totalpassStatus = document.getElementById('totalpassIntegrationStatus');
            const wellhubCardStatus = document.getElementById('wellhubStatus');
            const totalpassCardStatus = document.getElementById('totalpassStatus');
            
            if (systemData.integrations.wellhub.connected) {
                wellhubStatus.className = 'status-badge connected';
                wellhubStatus.innerHTML = `
                    <i class="fas fa-plug"></i>
                    <div class="status-text">
                        <span class="platform">Well Hub</span>
                        <span class="status">Conectado</span>
                    </div>
                `;
                wellhubCardStatus.textContent = 'Conectado';
                wellhubCardStatus.className = 'platform-status status-connected';
            }
            
            if (systemData.integrations.totalpass.connected) {
                totalpassStatus.className = 'status-badge connected';
                totalpassStatus.innerHTML = `
                    <i class="fas fa-plug"></i>
                    <div class="status-text">
                        <span class="platform">TotalPass</span>
                        <span class="status">Conectado</span>
                    </div>
                `;
                totalpassCardStatus.textContent = 'Conectado';
                totalpassCardStatus.className = 'platform-status status-connected';
            }
        }
        
        function updateStudentLists() {
            const wellhubSelect = document.getElementById('wellhubStudent');
            const totalpassSelect = document.getElementById('totalpassStudent');
            
            // Well Hub
            wellhubSelect.innerHTML = '';
            if (systemData.integrations.wellhub.connected && systemData.integrations.wellhub.students.length > 0) {
                wellhubSelect.innerHTML = '<option value="">Selecione um aluno</option>';
                systemData.integrations.wellhub.students.forEach(student => {
                    const option = document.createElement('option');
                    option.value = student;
                    option.textContent = student;
                    wellhubSelect.appendChild(option);
                });
                document.getElementById('wellhubStudentCount').textContent = `(${systemData.integrations.wellhub.students.length} alunos)`;
            }
            
            // TotalPass
            totalpassSelect.innerHTML = '';
            if (systemData.integrations.totalpass.connected && systemData.integrations.totalpass.students.length > 0) {
                totalpassSelect.innerHTML = '<option value="">Selecione um aluno</option>';
                systemData.integrations.totalpass.students.forEach(student => {
                    const option = document.createElement('option');
                    option.value = student;
                    option.textContent = student;
                    totalpassSelect.appendChild(option);
                });
                document.getElementById('totalpassStudentCount').textContent = `(${systemData.integrations.totalpass.students.length} alunos)`;
            }
        }
        
        function updateStats() {
            document.getElementById('wellhubToday').textContent = systemData.checkins.wellhub.today;
            document.getElementById('wellhubWeek').textContent = systemData.checkins.wellhub.week;
            document.getElementById('wellhubMonth').textContent = systemData.checkins.wellhub.month;
            
            document.getElementById('totalpassToday').textContent = systemData.checkins.totalpass.today;
            document.getElementById('totalpassWeek').textContent = systemData.checkins.totalpass.week;
            document.getElementById('totalpassMonth').textContent = systemData.checkins.totalpass.month;
        }
        
        function updateHistory() {
            const historyBody = elements.checkinHistory;
            
            if (systemData.history.length === 0) {
                historyBody.innerHTML = `
                    <tr>
                        <td colspan="5" class="no-data">
                            <i class="fas fa-inbox"></i>
                            <p>Nenhum check-in realizado ainda.<br>Conecte as plataformas e comece a usar o sistema.</p>
                        </td>
                    </tr>
                `;
                return;
            }
            
            historyBody.innerHTML = '';
            systemData.history.slice(0, 50).forEach(item => {
                const row = document.createElement('tr');
                const platformClass = item.platform === 'Well Hub' ? 'wellhub-badge' : 'totalpass-badge';
                
                row.innerHTML = `
                    <td>${item.student}</td>
                    <td><span class="platform-badge ${platformClass}">${item.platform}</span></td>
                    <td>${item.class}</td>
                    <td>${item.time || new Date(item.date).toLocaleTimeString('pt-BR')}</td>
                    <td><span class="status-badge status-success">${item.status || 'Concluído'}</span></td>
                `;
                
                historyBody.appendChild(row);
            });
        }
        
        // Funções de integração
        async function saveIntegration() {
            const apiKey = document.getElementById('apiKey').value.trim();
            const apiSecret = document.getElementById('apiSecret').value.trim();
            const studioId = document.getElementById('studioId').value.trim();
            
            if (!apiKey || !apiSecret || !studioId) {
                showError('Por favor, preencha todos os campos.');
                return;
            }
            
            const originalText = elements.saveIntegrationBtn.innerHTML;
            elements.saveIntegrationBtn.innerHTML = '<div class="loading"></div> Conectando...';
            elements.saveIntegrationBtn.disabled = true;
            
            try {
                // Enviar para API
                const response = await fetch(`${API_BASE_URL}/integrations`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        platform: currentPlatform,
                        api_key: apiKey,
                        api_secret: apiSecret,
                        studio_id: studioId,
                        is_connected: true
                    })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    const platformName = currentPlatform === 'wellhub' ? 'Well Hub' : 'TotalPass';
                    
                    // Atualizar dados locais
                    if (currentPlatform === 'wellhub') {
                        systemData.integrations.wellhub.connected = true;
                        systemData.integrations.wellhub.apiKey = apiKey;
                        systemData.integrations.wellhub.lastSync = new Date().toISOString();
                    } else {
                        systemData.integrations.totalpass.connected = true;
                        systemData.integrations.totalpass.apiKey = apiKey;
                        systemData.integrations.totalpass.lastSync = new Date().toISOString();
                    }
                    
                    // Carregar alunos da plataforma
                    await loadStudents(currentPlatform);
                    
                    updateInterface();
                    saveData();
                    hideModal();
                    showSuccess(`${platformName} conectado com sucesso!`);
                    
                } else {
                    showError('Erro ao conectar: ' + (result.error || 'Desconhecido'));
                }
                
            } catch (error) {
                console.error('Erro:', error);
                showError('Falha na comunicação com o servidor');
            } finally {
                elements.saveIntegrationBtn.innerHTML = originalText;
                elements.saveIntegrationBtn.disabled = false;
            }
        }
        
        async function refreshStudents() {
            const originalText = elements.refreshStudentsBtn.innerHTML;
            elements.refreshStudentsBtn.innerHTML = '<div class="loading"></div> Atualizando...';
            elements.refreshStudentsBtn.disabled = true;
            
            try {
                // Recarregar alunos de ambas as plataformas
                if (systemData.integrations.wellhub.connected) {
                    await loadStudents('wellhub');
                }
                if (systemData.integrations.totalpass.connected) {
                    await loadStudents('totalpass');
                }
                
                showSuccess('Lista de alunos atualizada!');
                
            } catch (error) {
                console.error('Erro ao atualizar alunos:', error);
                showError('Erro ao atualizar lista de alunos');
            } finally {
                elements.refreshStudentsBtn.innerHTML = originalText;
                elements.refreshStudentsBtn.disabled = false;
            }
        }
        
        // Funções de check-in
        async function processCheckin(platform, student, classType) {
            const isWellHub = platform === 'Well Hub';
            const platformKey = isWellHub ? 'wellhub' : 'totalpass';
            const button = isWellHub ? elements.wellhubCheckinBtn : elements.totalpassCheckinBtn;
            const originalText = button.innerHTML;
            
            button.innerHTML = '<div class="loading"></div> Processando...';
            button.disabled = true;
            
            try {
                // 1. Buscar ID do aluno
                const studentId = await getStudentIdByName(student, platformKey);
                
                if (!studentId) {
                    showError(`Aluno "${student}" não encontrado no banco de dados.`);
                    return;
                }
                
                // 2. Registrar check-in na API
                const response = await fetch(`${API_BASE_URL}/checkins`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        student_id: studentId,
                        student_name: student,
                        platform: platformKey,
                        class_type: classType,
                        class_time: extractTimeFromClass(classType),
                        is_automatic: false
                    })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    showSuccess(`Check-in de ${student} para ${classType} realizado!`);
                    
                    // Atualizar dados localmente
                    systemData.checkins[platformKey].today++;
                    systemData.checkins[platformKey].week++;
                    systemData.checkins[platformKey].month++;
                    
                    // Adicionar ao histórico local
                    systemData.history.unshift({
                        student,
                        platform,
                        class: classType,
                        time: new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}),
                        date: new Date().toISOString(),
                        status: 'Concluído'
                    });
                    
                    // Atualizar interface
                    updateStats();
                    updateHistory();
                    
                    // Limpar formulário
                    if (isWellHub) {
                        document.getElementById('wellhubStudent').value = '';
                        document.getElementById('wellhubClass').value = '';
                    } else {
                        document.getElementById('totalpassStudent').value = '';
                        document.getElementById('totalpassClass').value = '';
                    }
                    
                    // Salvar dados locais
                    saveData();
                    
                } else {
                    showError('Erro ao registrar check-in: ' + (result.error || 'Desconhecido'));
                }
                
            } catch (error) {
                console.error('Erro:', error);
                showError('Falha na comunicação com o servidor');
            } finally {
                button.innerHTML = originalText;
                button.disabled = false;
            }
        }
        
        // Função auxiliar para extrair horário da aula
        function extractTimeFromClass(classType) {
            const match = classType.match(/\(([^)]+)\)/);
            return match ? match[1] : '';
        }
        
        // Função auxiliar para buscar ID do aluno
        async function getStudentIdByName(name, platform) {
            try {
                const response = await fetch(`${API_BASE_URL}/students/${platform}`);
                if (response.ok) {
                    const data = await response.json();
                    if (data.success) {
                        const student = data.data.find(s => s.name === name);
                        return student ? student.id : null;
                    }
                }
                return null;
            } catch (error) {
                console.error('Erro ao buscar aluno:', error);
                return null;
            }
        }
        
        // Modo automático
        function startAutoCheckin() {
            autoCheckinInterval = setInterval(() => {
                if (Math.random() > 0.7 && systemData.history.length > 0) {
                    let platform, student, platformKey;
                    
                    if (Math.random() > 0.5 && systemData.integrations.wellhub.students.length > 0) {
                        platform = 'Well Hub';
                        platformKey = 'wellhub';
                        const students = systemData.integrations.wellhub.students;
                        student = students[Math.floor(Math.random() * students.length)];
                    } else if (systemData.integrations.totalpass.students.length > 0) {
                        platform = 'TotalPass';
                        platformKey = 'totalpass';
                        const students = systemData.integrations.totalpass.students;
                        student = students[Math.floor(Math.random() * students.length)];
                    } else {
                        return;
                    }
                    
                    const classes = [
                        'Pilates Mat (10:00)', 
                        'Pilates Reformer (14:00)', 
                        'Pilates Avançado (18:00)',
                        'Pilates Iniciante (09:00)',
                        'Pilates Intermediário (16:00)'
                    ];
                    
                    const classType = classes[Math.floor(Math.random() * classes.length)];
                    
                    // Processar check-in automático
                    processAutoCheckin(platform, platformKey, student, classType);
                }
            }, 30000);
        }
        
        function stopAutoCheckin() {
            if (autoCheckinInterval) {
                clearInterval(autoCheckinInterval);
            }
        }
        
        async function processAutoCheckin(platform, platformKey, student, classType) {
            try {
                const studentId = await getStudentIdByName(student, platformKey);
                
                if (!studentId) return;
                
                // Registrar check-in automático via API
                const response = await fetch(`${API_BASE_URL}/checkins`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        student_id: studentId,
                        student_name: student,
                        platform: platformKey,
                        class_type: classType,
                        class_time: extractTimeFromClass(classType),
                        is_automatic: true
                    })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    // Atualizar dados localmente
                    systemData.checkins[platformKey].today++;
                    systemData.checkins[platformKey].week++;
                    systemData.checkins[platformKey].month++;
                    
                    // Adicionar ao histórico local
                    systemData.history.unshift({
                        student,
                        platform,
                        class: classType,
                        time: new Date().toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'}),
                        date: new Date().toISOString(),
                        status: 'Automático'
                    });
                    
                    // Atualizar interface
                    updateStats();
                    updateHistory();
                    
                    // Salvar dados locais
                    saveData();
                    
                    // Mostrar notificação
                    showSuccess(`Check-in automático: ${student} para ${classType}`);
                }
                
            } catch (error) {
                console.error('Erro no check-in automático:', error);
            }
        }