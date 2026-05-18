const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Conexão com o banco de dados (será criado na pasta raiz)
const dbPath = path.resolve(__dirname, '../../database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Erro ao conectar ao banco SQLite:', err.message);
    } else {
        console.log('✅ Conectado ao banco de dados SQLite.');
    }
});

// Criar tabelas se não existirem
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS ofertas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            imageUrl TEXT,
            message TEXT,
            finalLink TEXT,
            shortId TEXT,
            clicks INTEGER DEFAULT 0,
            scheduleTime DATETIME,
            status TEXT DEFAULT 'PENDENTE',
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS configuracoes (
            chave TEXT PRIMARY KEY,
            valor TEXT
        )
    `);
});

/**
 * Salvar uma nova oferta para agendamento
 */
const saveOffer = (data) => {
    return new Promise((resolve, reject) => {
        const { imageUrl, message, finalLink, scheduleTime } = data;
        const shortId = data.shortId || Math.random().toString(36).substr(2, 6); // Usa o pré-gerado ou cria um novo
        const query = `INSERT INTO ofertas (imageUrl, message, finalLink, shortId, clicks, scheduleTime, status) VALUES (?, ?, ?, ?, 0, ?, 'PENDENTE')`;
        
        db.run(query, [imageUrl, message, finalLink, shortId, scheduleTime], function(err) {
            if (err) reject(err);
            else resolve(this.lastID);
        });
    });
};

/**
 * Buscar ofertas que já passaram do horário e estão pendentes
 */
const getPendingOffersToProcess = () => {
    return new Promise((resolve, reject) => {
        // Pega as ofertas cujo scheduleTime é <= agora (no fuso GMT)
        const query = `SELECT * FROM ofertas WHERE status = 'PENDENTE' AND datetime(scheduleTime) <= datetime('now', 'localtime')`;
        db.all(query, [], (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

/**
 * Marcar oferta como enviada
 */
const markOfferAsSent = (id) => {
    return new Promise((resolve, reject) => {
        db.run(`UPDATE ofertas SET status = 'ENVIADO' WHERE id = ?`, [id], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
};

/**
 * Buscar link por shortId e registrar clique
 */
const registerClick = (shortId) => {
    return new Promise((resolve, reject) => {
        db.get(`SELECT finalLink FROM ofertas WHERE shortId = ?`, [shortId], (err, row) => {
            if (err) return reject(err);
            if (!row) return resolve(null);
            
            // Incrementa clique assincronamente
            db.run(`UPDATE ofertas SET clicks = clicks + 1 WHERE shortId = ?`, [shortId]);
            resolve(row.finalLink);
        });
    });
};

/**
 * Buscar resumo da dashboard
 */
const getDashboardMetrics = () => {
    return new Promise((resolve, reject) => {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'ENVIADO' THEN 1 ELSE 0 END) as sent,
                SUM(CASE WHEN status = 'PENDENTE' THEN 1 ELSE 0 END) as pending,
                SUM(clicks) as clicks
            FROM ofertas
        `;
        db.get(query, [], (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

const getRecentOffers = () => {
    return new Promise((resolve, reject) => {
        db.all(`SELECT id, shortId, clicks, status, message FROM ofertas ORDER BY id DESC LIMIT 50`, [], (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

/**
 * Apagar ofertas em lote por seus IDs
 */
const deleteOffers = (ids) => {
    return new Promise((resolve, reject) => {
        if (!ids || ids.length === 0) return resolve(0);
        const placeholders = ids.map(() => '?').join(',');
        const query = `DELETE FROM ofertas WHERE id IN (${placeholders})`;
        db.run(query, ids, function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
};

/**
 * Salvar uma configuração/credencial no banco de dados
 */
const saveSetting = (chave, valor) => {
    return new Promise((resolve, reject) => {
        db.run(`INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)`, [chave, valor], function(err) {
            if (err) reject(err);
            else resolve(this.changes);
        });
    });
};

/**
 * Carregar todas as configurações/credenciais do banco de dados
 */
const getSettings = () => {
    return new Promise((resolve, reject) => {
        db.all(`SELECT * FROM configuracoes`, [], (err, rows) => {
            if (err) reject(err);
            else {
                const settings = {};
                rows.forEach(row => {
                    settings[row.chave] = row.valor;
                });
                resolve(settings);
            }
        });
    });
};

module.exports = {
    db,
    saveOffer,
    getPendingOffersToProcess,
    markOfferAsSent,
    registerClick,
    getDashboardMetrics,
    getRecentOffers,
    deleteOffers,
    saveSetting,
    getSettings
};
