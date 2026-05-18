require('dotenv').config();
const { OpenAI } = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Função para gerar a Copy usando a IA selecionada
 * @param {string} rawTitle O título original do Mercado Livre
 * @param {string} price O preço do produto
 * @param {string} provider 'openai' | 'gemini' | 'kimi' | 'openrouter'
 */
async function generateSalesCopy(rawTitle, price, provider = 'gemini') {
    const prompt = `Você é um Copywriter profissional especialista em vendas e conversões pelo WhatsApp.
Eu tenho um produto com o título: "${rawTitle}" e o preço: "${price}".

Crie uma mensagem promocional extremamente persuasiva, magnética e irresistível otimizada para grupos de WhatsApp.
Siga as regras de ouro:
1. Comece com uma chamada muito forte contendo emojis chamativos (ex: 💥 *OFERTA IMPERDÍVEL!*, 🚨 *URGENTE!*).
2. Use formatação de WhatsApp: use asteriscos para deixar palavras importantes em NEGRITO (ex: *nome do produto*, *preço*, *frete grátis*).
3. Crie seções limpas com quebras de linha duplas para que a leitura fique escaneável e agradável (não crie parágrafos gigantes).
4. Aplique gatilhos mentais fortes (ex: escassez, urgência, desconto exclusivo de hoje).
5. Termine com uma chamada para ação clara direcionando o usuário a clicar no link para comprar.
6. A mensagem deve ser curta, direta ao ponto e vendedora.
7. ATENÇÃO CRÍTICA: No final da mensagem, onde deve ir o link, escreva EXATAMENTE a tag: "[SEU LINK AQUI]". Não crie outros links fictícios.`;

    try {
        if (provider === 'openai') {
            // Instanciação dinâmica com URLs personalizadas
            const clientOptions = {
                apiKey: process.env.OPENAI_API_KEY || 'dummy_key'
            };
            if (process.env.OPENAI_BASE_URL) {
                clientOptions.baseURL = process.env.OPENAI_BASE_URL;
            }
            const openaiClient = new OpenAI(clientOptions);

            const response = await openaiClient.chat.completions.create({
                model: 'gpt-4o-mini', 
                messages: [{ role: 'user', content: prompt }]
            });
            return response.choices[0].message.content;

        } else if (provider === 'kimi') {
            // Moonshot AI (Kimi K2)
            const kimiClient = new OpenAI({
                apiKey: process.env.KIMI_API_KEY || 'dummy_key',
                baseURL: process.env.KIMI_BASE_URL || 'https://api.moonshot.ai/v1'
            });

            const response = await kimiClient.chat.completions.create({
                model: 'moonshot-v1-8k', 
                messages: [{ role: 'user', content: prompt }]
            });
            return response.choices[0].message.content;

        } else if (provider === 'openrouter') {
            // OpenRouter SDK
            const openRouterClient = new OpenAI({
                apiKey: process.env.OPENROUTER_API_KEY || 'dummy_key',
                baseURL: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
                defaultHeaders: {
                    "HTTP-Referer": "http://localhost:3000",
                    "X-Title": "Tudo Off PRO",
                }
            });

            const response = await openRouterClient.chat.completions.create({
                model: process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash', 
                messages: [{ role: 'user', content: prompt }]
            });
            return response.choices[0].message.content;

        } else if (provider === 'gemini') {
            // Google Gemini com apiEndpoint opcional
            const clientOptions = {};
            if (process.env.GEMINI_BASE_URL) {
                clientOptions.apiEndpoint = process.env.GEMINI_BASE_URL;
            }
            const geminiClient = new GoogleGenerativeAI(
                process.env.GEMINI_API_KEY || 'dummy_key',
                clientOptions
            );

            const model = geminiClient.getGenerativeModel({ model: "gemini-1.5-flash" });
            const result = await model.generateContent(prompt);
            return result.response.text();
            
        } else {
            throw new Error("Provedor de IA desconhecido.");
        }
    } catch (error) {
        console.error(`Erro ao gerar copy com ${provider}:`, error.message);
        throw error; // Propaga o erro para ser capturado no backend/frontend
    }
}

module.exports = { generateSalesCopy };
