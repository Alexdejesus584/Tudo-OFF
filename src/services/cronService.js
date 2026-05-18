const cron = require('node-cron');
const dbModels = require('../models/db');
const { sendWhatsAppMessage } = require('./evolutionService');

function initCronJobs() {
    // Roda a cada minuto para checar se há ofertas atrasadas ou prontas para enviar
    cron.schedule('* * * * *', async () => {
        console.log('⏳ [Cron] Verificando ofertas agendadas...');
        
        try {
            const pendingOffers = await dbModels.getPendingOffersToProcess();
            
            if (pendingOffers.length > 0) {
                console.log(`🎯 Encontradas ${pendingOffers.length} ofertas para enviar agora.`);
                
                for (const offer of pendingOffers) {
                    console.log(`📤 Enviando oferta ID ${offer.id} para o WhatsApp...`);
                    
                    // Dispara a Evolution API
                    const result = await sendWhatsAppMessage(offer.message, offer.imageUrl);
                    
                    if (result.success) {
                        console.log(`✅ Oferta ID ${offer.id} enviada com sucesso!`);
                        await dbModels.markOfferAsSent(offer.id);
                    } else {
                        console.error(`❌ Falha no envio da oferta ID ${offer.id}. Será tentado de novo depois.`);
                    }
                    
                    // Pequeno delay entre mensagens se houver mais de uma (evita ban)
                    await new Promise(resolve => setTimeout(resolve, 5000));
                }
            }
        } catch (error) {
            console.error('Erro na rotina do Cron:', error.message);
        }
    });

    console.log('🕒 Cron Job Iniciado: O relógio interno está rodando!');
}

module.exports = { initCronJobs };
