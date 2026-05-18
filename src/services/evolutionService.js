const axios = require('axios');
require('dotenv').config();

const evolutionUrl = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
const evolutionToken = process.env.EVOLUTION_API_TOKEN || '';
const instanceName = process.env.INSTANCE_NAME || 'SuaInstancia';
const defaultPhone = process.env.WHATSAPP_GROUP_ID || '120363000000000000@g.us';

/**
 * Baixa uma imagem pública e converte para base64
 */
async function getBase64FromUrl(url) {
    try {
        const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 8000 });
        const buffer = Buffer.from(response.data, 'binary');
        const mimeType = response.headers['content-type'] || 'image/jpeg';
        return {
            base64: buffer.toString('base64'),
            mimeType
        };
    } catch (error) {
        console.error('⚠️ Falha ao baixar imagem para base64, tentando envio como texto:', error.message);
        return null;
    }
}

/**
 * Função para disparar mensagem via Evolution API
 * @param {string} text A copy da mensagem (gerada pela IA)
 * @param {string} imageUrl A imagem em alta qualidade
 */
async function sendWhatsAppMessage(text, imageUrl) {
    try {
        let response;
        const headers = {
            'apikey': evolutionToken,
            'Content-Type': 'application/json'
        };

        const base64Data = imageUrl ? await getBase64FromUrl(imageUrl) : null;

        if (base64Data) {
            // Envia como Mídia (Imagem) com a Copy na legenda
            const endpoint = `${evolutionUrl}/message/sendMedia/${instanceName}`;
            const payload = {
                number: defaultPhone,
                mediatype: "image",
                mimetype: base64Data.mimeType,
                caption: text,
                media: base64Data.base64
            };
            response = await axios.post(endpoint, payload, { headers });
        } else {
            // Envia como Texto puro
            const endpoint = `${evolutionUrl}/message/sendText/${instanceName}`;
            const payload = {
                number: defaultPhone,
                text: text,
                delay: 1000,
                linkPreview: true
            };
            response = await axios.post(endpoint, payload, { headers });
        }

        return { success: true, data: response.data };
    } catch (error) {
        console.error('❌ Erro de conexão com a Evolution API:', error.message);
        return { success: false, error: error.message };
    }
}

module.exports = { sendWhatsAppMessage };
