const axios = require('axios');
const cheerio = require('cheerio');

/**
 * Função para capturar os dados do produto no Mercado Livre
 * @param {string} url O link do produto no ML
 */
async function extractMercadoLivreData(url) {
    try {
        // Disfarçando o Axios para parecer um navegador de verdade (evita bloqueios básicos)
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const html = response.data;
        const $ = cheerio.load(html);

        // 1. Pegar o Título (normalmente na tag <h1> com classe de título)
        let title = $('h1.ui-pdp-title').text().trim();
        if (!title) {
            // Fallback para o Meta Title
            title = $('meta[property="og:title"]').attr('content') || 'Produto sem título';
        }

        // 2. Pegar o Preço Promocional (A classe andes-money-amount do ML)
        let price = $('meta[itemprop="price"]').attr('content');
        if (!price) {
            // Fallback procurando texto
            price = $('.andes-money-amount__fraction').first().text().trim();
            if (price) price = 'R$ ' + price;
        } else {
            price = 'R$ ' + parseFloat(price).toFixed(2).replace('.', ',');
        }

        // 3. Pegar a Imagem Principal
        let imageUrl = $('meta[property="og:image"]').attr('content');
        if (!imageUrl) {
            // Tenta pegar a primeira imagem grande da galeria
            imageUrl = $('.ui-pdp-gallery__figure__image').attr('src');
        }

        return {
            success: true,
            data: {
                originalUrl: url,
                title: title,
                price: price || 'Preço indisponível',
                imageUrl: imageUrl || ''
            }
        };

    } catch (error) {
        console.error('Erro ao fazer scraping do link:', error.message);
        return {
            success: false,
            error: 'Não foi possível ler os dados desse link. Verifique se a URL está correta.'
        };
    }
}

module.exports = { extractMercadoLivreData };
