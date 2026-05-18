# Manual do Tudo Off PRO: Funcionamento, Avanço do Projeto e Guia do Desenvolvedor

Este documento serve como a **Central de Conhecimento e Transferência de Contexto** do sistema **Tudo Off PRO**. Ele detalha toda a arquitetura da plataforma, o progresso construído nas últimas implementações e os direcionamentos recomendados para futuras evoluções.

---

## 🗺️ 1. Visão Geral do Sistema

O **Tudo Off PRO** é uma plataforma SaaS interna focada em **automação e gestão de afiliados**. O sistema permite a curadoria ágil de ofertas (especialmente do Mercado Livre), enriquece essas ofertas com copys persuasivas geradas por Inteligência Artificial de alto desempenho, gerencia o agendamento em lote (fila de envio) e automatiza os disparos em grupos de WhatsApp através da Evolution API.

```mermaid
graph TD
    A[Link do Produto ML / meli.la] --> B[Scraper Service]
    B -->|Dados Extraídos| C[AI Service]
    C -->|Gera Copy Persuasiva| D[Visualização / Edição]
    D -->|Agendar Fila| E[Banco SQLite - ofertas]
    D -->|Disparar Agora| F[Evolution API]
    E -->|Fila do Cron Job| F
    F -->|Disparo com Imagem e Copy| G[Grupos/Contatos de WhatsApp]
```

---

## 🛠️ 2. Arquitetura Técnica e Fluxo de Funcionamento

O sistema é construído sobre uma pilha modular, performática e fácil de manter localmente:

### 2.1 Backend (Node.js & Express)
* **Estrutura:** Servidor MVC leve rodando em `src/server.js`.
* **Banco de Dados:** **SQLite3** (`database.sqlite` na raiz), gerenciado via `src/models/db.js`.
* **Fila de Disparos:** Mecanismo de Cron integrado (`src/services/cronService.js`) que varre as ofertas pendentes a cada minuto e executa os envios automatizados.

### 2.2 Frontend (EJS & Tailwind/CSS Vanilla)
* Páginas renderizadas no lado do servidor em `/views` usando **EJS** para renderização dinâmica rápida.
* Interface polida e premium com foco em Dark Mode elegante, cards de informações claras e micro-animações.

### 2.3 Tabelas do Banco de Dados SQLite
O banco de dados armazena as seguintes estruturas essenciais:
1. **Tabela `ofertas`:** Guarda os registros de cada oferta criada, incluindo URL da imagem, texto da copy, link original do produto, número de cliques, data/hora de agendamento e o status (`PENDENTE` ou `ENVIADO`).
2. **Tabela `configuracoes`:** Tabela de chave-valor (`chave` TEXT PRIMARY KEY, `valor` TEXT). Armazena dinamicamente todas as credenciais cadastradas na interface (tokens, chaves de API de IA e URLs de gateways).

---

## 📈 3. Avanço do Projeto: O que foi Construído Recentemente

Nas últimas sessões, focamos em resolver os principais pontos críticos de experiência do usuário, integridade de comissões e estabilidade de IA. O progresso detalhado engloba:

### 3.1 Substituição de Links Dinâmicos por Links Originais
* **Como era:** O sistema tentava substituir o marcador `[SEU LINK AQUI]` por um link do encurtador local (`http://localhost:3000/r/:shortId`). Esse link não funcionava nos telefones de clientes finais porque o servidor roda em `localhost`.
* **Como está:** O sistema agora substitui dinamicamente o marcador pelo **link original do produto** colado por você no input (inclusive links curtos como `https://meli.la/2qHDump`). Isso garante que as suas comissões de afiliado funcionem de forma direta e universal.

### 3.2 Correção e Ativação do Kimi K2 (Moonshot AI)
* **Como era:** A geração com o Kimi K2 falhava silenciosamente com erro de autenticação 401 devido ao uso do endpoint doméstico da China (`https://api.moonshot.cn/v1`).
* **Como está:** Identificamos que a sua chave de API é internacional. Atualizamos o endpoint padrão em todo o sistema para o correto internacional **`https://api.moonshot.ai/v1`**. Os testes de conexão direta agora retornam **Sucesso Imediato** e respostas em altíssima velocidade.

### 3.3 Persistência Dinâmica de Credenciais no SQLite
* **Como era:** Qualquer configuração de credenciais era salva apenas em memória ou reescrevendo o arquivo `.env`.
* **Como está:** Desenvolvemos a persistência completa das configurações diretamente na tabela `configuracoes` do banco SQLite. No início da aplicação, o sistema carrega tudo automaticamente para a memória (`process.env`). Você pode reconfigurar chaves de IA e credenciais diretamente no painel web, sem necessidade de editar manualmente arquivos no seu código.

### 3.4 Transparência de Falhas de IA na UI
* **Como era:** O sistema capturava erros de IA silenciosamente e exibia o template padrão de copy sem avisar o usuário.
* **Como está:** O backend agora expõe o erro detalhado da API de IA (`aiError`). Caso a IA falhe (por falta de saldo, chave inválida, etc.), um **alerta amarelo explicativo** é exibido diretamente na tela do usuário, com o erro exato e orientações para correção de forma limpa.

### 3.5 Disparos Imediatos via WhatsApp
* **Como era:** O usuário dependia estritamente da fila cronológica do Cron para realizar disparos.
* **Como está:** Adicionamos o botão **⚡ Disparar Agora** tanto na tela de pré-visualização da criação de ofertas quanto no painel do Dashboard. O sistema envia a imagem e o texto simultaneamente e marca o status da oferta como `ENVIADO` no SQLite de forma instantânea.

### 3.6 Cópia Inteligente no Clipboard
* **Como era:** Compartilhar pelo link nativo do WhatsApp enviava apenas o texto, perdendo a imagem do produto.
* **Como está:** Adicionamos botões dedicados de cópia sob a caixa de texto:
  * **Copiar Texto:** Copia a copy com um clique.
  * **Copiar Imagem:** Baixa a imagem do produto e a copia como bitmap para a área de transferência do sistema operacional. O usuário só precisa clicar no botão e usar o **Ctrl+V** em qualquer janela de conversa do WhatsApp Web para enviar a imagem e colar a copy!

---

## 🔮 4. Próximos Passos e Evolução Recomendada

Para continuar expandindo o **Tudo Off PRO**, as seguintes funcionalidades são recomendadas para desenvolvimento futuro:

1. **Suporte Multi-Scraping:** Expandir o `src/services/scraperService.js` para além do Mercado Livre, dando suporte a scraping automático de plataformas como Shopee, Amazon e Magalu.
2. **Histórico de Logs de Envio:** Criar uma aba ou modal no painel para exibir o histórico de respostas e possíveis erros de disparo da Evolution API de forma detalhada.
3. **Múltiplos Templates de Copy por IA:** Permitir que o usuário escolha o tom da copy na interface (ex: *Agressivo*, *Engraçado*, *Focado em Desconto*, *Focado em Características Técnicas*) antes de gerar a mensagem.
4. **Verificador de Conexão na Evolution API:** Na tela de configurações, incluir um botão "Testar Conexão" para verificar o status e o nível de bateria do WhatsApp conectado na instância da Evolution.

---

## 🧑‍💻 5. Guia Rápido para Próximos Agentes AI/Desenvolvedores

Olá! Se você é um novo desenvolvedor ou agente de IA assumindo o projeto, aqui está um mapa das principais localizações que você precisará acessar:

* **Ponto de Entrada do Servidor:** `src/server.js` (Configurações do Express, inicialização das tabelas de banco, rotas de API `/api/gerar-oferta`, `/api/agendar` e `/api/disparar-agora`).
* **Lógica das IAs:** `src/services/aiService.js` (Função `generateSalesCopy` que integra OpenAI, Gemini, OpenRouter e Kimi K2 Moonshot).
* **Conexão SQLite:** `src/models/db.js` (Comandos SQLite3, salvamento de ofertas, incremento de cliques, deleção em lote e leitura/escrita de configurações na tabela `configuracoes`).
* **Serviço Scraper:** `src/services/scraperService.js` (Usa `cheerio` e `axios` com User-Agent para extrair título, preço e imagem de links de produtos, suportando redirecionamentos).
* **Interface Visual (HTML/CSS/JS):** 
  * `views/index.ejs` (Aba de geração individual, tratamento de respostas de erros de IA, cópia nativa de imagens, botão de disparo imediato).
  * `views/dashboard.ejs` (Lista de ofertas agendadas, ações de disparo manual a partir da tabela e deleção em lote).
  * `views/configuracoes.ejs` (Formulário dinâmico de chaves e endpoints).

### Como Iniciar o Projeto Localmente
1. Certifique-se de ter o Node.js instalado (v18+ recomendado).
2. Execute o comando `npm install` para instalar as dependências.
3. Inicie o servidor em segundo plano ou no terminal usando:
   ```bash
   npm start
   ```
4. Acesse: `http://localhost:3000` (Login: `admin` | Senha: `admin123`).
