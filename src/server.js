require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const cors = require('cors');

const { extractMercadoLivreData } = require('./services/scraperService');
const { generateSalesCopy } = require('./services/aiService');
const dbModels = require('./models/db');
const { initCronJobs } = require('./services/cronService');

// Inicializar o relógio que vai monitorar o BD
initCronJobs();

const app = express();
const PORT = process.env.PORT || 3000;

// Carrega as configurações dinâmicas do banco de dados SQLite para a memória (process.env)
async function loadDynamicSettings() {
    try {
        const settings = await dbModels.getSettings();
        Object.keys(settings).forEach(key => {
            if (settings[key] !== undefined && settings[key] !== null && settings[key] !== '') {
                process.env[key] = settings[key];
            }
        });
        console.log('⚙️ Configurações dinâmicas carregadas com sucesso do banco SQLite.');
    } catch (err) {
        console.error('❌ Falha ao carregar configurações dinâmicas do SQLite:', err.message);
    }
}
loadDynamicSettings();

// Configuração do Express
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configuração de Sessão para Login Seguro
app.use(session({
    secret: 'tudo-off-super-secret-key-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 1000 * 60 * 60 * 24 } // 24 horas
}));

// Configuração do EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));
app.use(express.static(path.join(__dirname, '../public')));

// Middleware de Autenticação
const requireAuth = (req, res, next) => {
    if (req.session && req.session.user) {
        next();
    } else {
        res.redirect('/login');
    }
};

// ================= ROTAS DE ACESSO =================

// Redirecionamento da raiz
app.get('/', (req, res) => res.redirect('/dashboard'));

// Tela de Login
app.get('/login', (req, res) => {
    res.render('login');
});

// Processar Login
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    // Login Hardcoded simples para segurança imediata
    if ((username === 'admin' || username === 'alexdejesussantos30@gmail.com') && password === 'admin123') {
        req.session.user = 'admin';
        res.redirect('/dashboard');
    } else {
        res.render('login', { error: 'Usuário ou senha incorretos!' });
    }
});

// Logout
app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

// ================= ROTAS DO PAINEL =================

// Dashboard Principal
app.get('/dashboard', requireAuth, async (req, res) => {
    try {
        const metrics = await dbModels.getDashboardMetrics();
        const recentOffers = await dbModels.getRecentOffers();
        
        // Tratamento para caso metrics venha nulo no primeiro acesso
        const safeMetrics = {
            sent: metrics?.sent || 0,
            pending: metrics?.pending || 0,
            clicks: metrics?.clicks || 0
        };

        res.render('dashboard', { metrics: safeMetrics, recentOffers });
    } catch (err) {
        res.status(500).send('Erro ao carregar Dashboard.');
    }
});

// Tela de Gerar Ofertas (O antigo index.ejs)
app.get('/gerar', requireAuth, (req, res) => {
    res.render('index', { pageTitle: 'Gerar Oferta - Tudo Off' });
});

// Tela de Configurações (APIs e SDKs)
app.get('/configuracoes', requireAuth, (req, res) => {
    res.render('configuracoes', { envs: process.env, success: null });
});

const fs = require('fs');

app.post('/configuracoes', requireAuth, async (req, res) => {
    const { 
        EVOLUTION_API_URL, INSTANCE_NAME, EVOLUTION_API_TOKEN, 
        OPENAI_API_KEY, OPENAI_BASE_URL,
        GEMINI_API_KEY, GEMINI_BASE_URL,
        OPENROUTER_API_KEY, OPENROUTER_BASE_URL, OPENROUTER_MODEL,
        KIMI_API_KEY, KIMI_BASE_URL
    } = req.body;
    
    // Atualiza a memória e salva no banco de dados SQLite
    const keys = {
        EVOLUTION_API_URL, INSTANCE_NAME, EVOLUTION_API_TOKEN, 
        OPENAI_API_KEY, OPENAI_BASE_URL,
        GEMINI_API_KEY, GEMINI_BASE_URL,
        OPENROUTER_API_KEY, OPENROUTER_BASE_URL, OPENROUTER_MODEL,
        KIMI_API_KEY, KIMI_BASE_URL
    };

    for (const [key, value] of Object.entries(keys)) {
        if (value !== undefined) {
            process.env[key] = value;
            await dbModels.saveSetting(key, value);
        }
    }

    // Atualiza o arquivo .env (como contingência secundária)
    const envContent = `PORT=3000

# Evolution API
EVOLUTION_API_URL=${process.env.EVOLUTION_API_URL || 'http://localhost:8080'}
EVOLUTION_API_TOKEN=${process.env.EVOLUTION_API_TOKEN || ''}
INSTANCE_NAME=${process.env.INSTANCE_NAME || 'SuaInstancia'}

# OpenAI
OPENAI_API_KEY=${process.env.OPENAI_API_KEY || ''}
OPENAI_BASE_URL=${process.env.OPENAI_BASE_URL || ''}

# Gemini
GEMINI_API_KEY=${process.env.GEMINI_API_KEY || ''}
GEMINI_BASE_URL=${process.env.GEMINI_BASE_URL || ''}

# OpenRouter
OPENROUTER_API_KEY=${process.env.OPENROUTER_API_KEY || ''}
OPENROUTER_BASE_URL=${process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'}
OPENROUTER_MODEL=${process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash'}

# Kimi K2 (Moonshot AI)
KIMI_API_KEY=${process.env.KIMI_API_KEY || ''}
KIMI_BASE_URL=${process.env.KIMI_BASE_URL || 'https://api.moonshot.ai/v1'}
`;

    fs.writeFileSync(path.join(__dirname, '../.env'), envContent);

    // Renderiza com sucesso
    res.render('configuracoes', { envs: process.env, success: 'Configurações e credenciais salvas com sucesso no banco de dados SQLite!' });
});

// ================= ROTAS DE API =================

// Gerar Oferta
app.post('/api/gerar-oferta', requireAuth, async (req, res) => {
    const { url, aiProvider } = req.body;
    if (!url) return res.status(400).json({ error: 'URL é obrigatória' });

    const scrapedResult = await extractMercadoLivreData(url);
    if (!scrapedResult.success) {
        return res.status(500).json({ error: scrapedResult.error });
    }

    const { title, price, imageUrl } = scrapedResult.data;
    let aiCopy = '';
    let aiError = null;

    try {
        aiCopy = await generateSalesCopy(title, price, aiProvider);
    } catch (error) {
        console.error(`Erro ao gerar copy com ${aiProvider}:`, error.message);
        aiError = error.message;
        // Fallback de segurança caso a IA falhe
        aiCopy = `🔥 OFERTA: ${title}\n💰 Por apenas ${price}\n👉 Aproveite agora: [SEU LINK AQUI]`;
    }

    // Pré-gera o shortId e o link encurtado correspondente (caso necessário no banco)
    const shortId = Math.random().toString(36).substr(2, 6);
    const host = req.get('host');
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;
    const shortLink = `${protocol}://${host}/r/${shortId}`;

    // Substitui dinamicamente os placeholders pelo LINK ORIGINAL DO PRODUTO (url) que você digitou
    const messageWithLink = aiCopy.replace(/\[SEU LINK AQUI\]|\[SEU LINK\]|\[seu link aqui\]/gi, url);

    res.json({
        success: true,
        data: {
            rawTitle: title,
            price: price,
            imageUrl: imageUrl,
            messagePreview: messageWithLink,
            finalLink: url,
            shortId: shortId,
            aiError: aiError // Passa a informação do erro (se houver) para o frontend
        }
    });
});

// Agendar
app.post('/api/agendar', requireAuth, async (req, res) => {
    const { message, imageUrl, finalLink, scheduleTime, shortId } = req.body;
    if (!message || !scheduleTime) return res.status(400).json({ error: 'Faltam dados.' });

    try {
        const id = await dbModels.saveOffer({ imageUrl, message, finalLink, scheduleTime, shortId });
        res.json({ success: true, message: 'Agendado!', id });
    } catch (error) {
        res.status(500).json({ error: 'Erro no BD.' });
    }
});

// Disparar Imediatamente via Evolution API
app.post('/api/disparar-agora', requireAuth, async (req, res) => {
    const { message, imageUrl, id } = req.body;
    if (!message) return res.status(400).json({ error: 'Mensagem é obrigatória.' });

    try {
        const { sendWhatsAppMessage } = require('./services/evolutionService');
        const result = await sendWhatsAppMessage(message, imageUrl);
        
        if (result.success) {
            // Se vier com o ID da oferta, marca ela como ENVIADA no BD
            if (id) {
                await dbModels.markOfferAsSent(id);
            }
            res.json({ success: true, message: 'Disparado com sucesso!' });
        } else {
            res.status(500).json({ error: result.error });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Agendar em Lote (Processamento em Lote)
app.post('/api/agendar-lote', requireAuth, async (req, res) => {
    const { urls, aiProvider, startScheduleTime, intervalMinutes } = req.body;
    
    if (!urls || !startScheduleTime || !intervalMinutes) {
        return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
    }

    const parsedUrls = urls.split('\n').map(u => u.trim()).filter(u => u.length > 0);
    if (parsedUrls.length === 0) {
        return res.status(400).json({ error: 'Nenhum link válido inserido.' });
    }

    const interval = parseInt(intervalMinutes) || 10;
    let baseTime = new Date(startScheduleTime);
    const results = [];
    const host = req.get('host');
    const protocol = req.headers['x-forwarded-proto'] || req.protocol;

    // Processamento sequencial
    for (let i = 0; i < parsedUrls.length; i++) {
        const url = parsedUrls[i];
        try {
            const scrapedResult = await extractMercadoLivreData(url);
            if (!scrapedResult.success) {
                results.push({ url, success: false, error: scrapedResult.error });
                continue;
            }

            const { title, price, imageUrl } = scrapedResult.data;
            let aiCopy = '';
            let itemAiError = null;

            try {
                aiCopy = await generateSalesCopy(title, price, aiProvider);
            } catch (error) {
                itemAiError = error.message;
                aiCopy = `🔥 OFERTA: ${title}\n💰 Por apenas ${price}\n👉 Aproveite agora: [SEU LINK AQUI]`;
            }

            // Pré-gera o shortId individual para este produto do lote
            const shortId = Math.random().toString(36).substr(2, 6);
            const shortLink = `${protocol}://${host}/r/${shortId}`;

            // Substitui dinamicamente o link no texto específico deste produto com o LINK ORIGINAL (url)
            const messageWithLink = aiCopy.replace(/\[SEU LINK AQUI\]|\[SEU LINK\]|\[seu link aqui\]/gi, url);

            // Calcula o tempo de disparo escalonado
            const scheduleTime = new Date(baseTime.getTime() + (i * interval * 60 * 1000));
            // Converte para fuso horário local e depois ISO formatado
            const localISOTime = new Date(scheduleTime.getTime() - (scheduleTime.getTimezoneOffset() * 60000))
                .toISOString().slice(0, 16);

            const id = await dbModels.saveOffer({ 
                imageUrl, 
                message: messageWithLink, 
                finalLink: url, 
                scheduleTime: localISOTime,
                shortId
            });

            results.push({ url, success: true, id, scheduleTime: localISOTime, aiError: itemAiError });
        } catch (err) {
            results.push({ url, success: false, error: err.message });
        }
    }

    res.json({ success: true, results });
});

// Deletar Ofertas em Lote
app.post('/api/deletar-ofertas', requireAuth, async (req, res) => {
    const { ids } = req.body;
    if (!ids || ids.length === 0) {
        return res.status(400).json({ error: 'Nenhum ID fornecido.' });
    }

    try {
        const deletedCount = await dbModels.deleteOffers(ids);
        res.json({ success: true, message: `${deletedCount} ofertas apagadas com sucesso.` });
    } catch (error) {
        res.status(500).json({ error: 'Erro ao apagar ofertas no banco de dados.' });
    }
});

// ================= RASTREADOR DE CLIQUES =================
app.get('/r/:shortId', async (req, res) => {
    const { shortId } = req.params;
    try {
        const urlDestino = await dbModels.registerClick(shortId);
        if (urlDestino) {
            res.redirect(urlDestino);
        } else {
            res.status(404).send('Oferta não encontrada ou expirada.');
        }
    } catch (err) {
        res.status(500).send('Erro no servidor.');
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`🚀 Servidor "Tudo Off" rodando na porta ${PORT}`);
    console.log(`👉 Acesse: http://localhost:${PORT}`);
});
