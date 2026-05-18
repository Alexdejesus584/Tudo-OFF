# Documentação do Sistema - Tudo Off

## 1. Visão Geral
O sistema **Tudo Off** é uma plataforma SaaS interna focada em automação de afiliados. Ele permite gerenciar links de produtos (com foco inicial no Mercado Livre), transformá-los em copys de alta conversão usando Inteligência Artificial e dispará-los de forma agendada para grupos de WhatsApp através da Evolution API.

---

## 2. Diferenciais & Novas Funcionalidades Premium 🚀

### 📄 2.1 Encurtamento e Tracking Automático com Substituição Dinâmica
O sistema possui seu próprio encurtador de links interno (`/r/:shortId`).
- Na geração de uma oferta, o backend **pré-gera** um identificador único de 6 caracteres (`shortId`).
- A Inteligência Artificial escreve a copy persuasiva com o marcador de posição `[SEU LINK AQUI]`.
- Antes de exibir a oferta no preview, o sistema **varre a copy** e substitui automaticamente o marcador pelo link encurtado real da sua plataforma.
- Quando o usuário final clica no link, o sistema conta o clique no banco de dados SQLite e realiza o redirecionamento instantâneo.

### 📦 2.2 Geração e Agendamento em Lote (Staggering Inteligente)
O painel suporta a programação de múltiplos links de uma só vez (um por linha):
- O backend processa cada link de forma estritamente sequencial (para evitar bloqueios ou rate limit).
- Faz o scraping individual de cada produto, gera a copy respectiva com IA e cria o link encurtado exclusivo daquele produto.
- **Escalonamento automático de horário:** Se configurado um horário inicial (ex: 12:00h) e intervalo de 10 minutos, o sistema programa os disparos em ordem cronológica (Produto 1 às 12:00h, Produto 2 às 12:10h, Produto 3 às 12:20h).

### ⚙️ 2.3 SDKs Independentes e Gateways Flexíveis (URLs Base)
Para garantir máxima modularidade e independência, a tela de **Configurações** permite ajustar os SDKs de IA individualmente:
- **OpenAI & Gemini:** Permitem definir uma **Base URL personalizada** (útil para quem utiliza proxies, gateways locais ou redirecionadores).
- **Kimi K2 (Moonshot AI):** Configurado nativamente com base URL padrão.
- **OpenRouter:** Integrado ao sistema! Permite utilizar dezenas de modelos de linguagem (como DeepSeek, Llama e Gemini) enviando os cabeçalhos obrigatórios da API de forma profissional.
- **Instanciação Dinâmica:** Qualquer alteração de chaves ou URLs nas configurações passa a valer imediatamente sem necessidade de reiniciar o servidor.

### 🛠️ 2.4 Controle do Histórico e Painel
- **Compartilhamento Direto no WhatsApp:** Na Dashboard, ao lado de cada oferta gerada, há um botão verde **"Compartilhar"** que codifica a copy e abre diretamente a página de envio do WhatsApp, facilitando compartilhamentos manuais imediatos.
- **Remoção em Lote (Bulk Delete):** Para evitar uma fila infinita e bagunça no banco de dados, o usuário pode selecionar múltiplas (ou todas) as ofertas da tabela e removê-las com um único clique.

---

## 3. Estrutura de Diretórios
- `/src` - Código fonte principal.
  - `/controllers` - Lógica de negócios.
  - `/services` - Scraping (`scraperService.js`), Inteligências Artificiais (`aiService.js`), WhatsApp (`evolutionService.js`), Fila e Agendamento (`cronService.js`).
  - `/models` - Lógica do SQLite (`db.js`).
- `/views` - Arquivos de visualização EJS (`dashboard.ejs`, `index.ejs`, `configuracoes.ejs`, `login.ejs`).
- `/docs` - Manuais de arquitetura e do Kimi K2.

---

## 4. Instruções de Teste Local
1. Suba o servidor: `node src/server.js` (ou use a tela preta dedicada do Node).
2. Acesse: `http://localhost:3000`
3. Entre com o e-mail: `alexdejesussantos30@gmail.com` | Senha: `admin123`.
4. Configure as chaves de API na tela de Configurações.
5. Divirta-se criando ofertas em lote!
