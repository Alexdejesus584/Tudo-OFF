---
name: save-game-git
description: Versionamento Git padrão 'save game' (main=estável, dev=trabalho). Ativar ao pedir salvar/save/checkpoint, criar repo, status, restaurar/voltar versão, ou ajuda com Git nesse fluxo.
---

# Save Game Git — Workflow de Versionamento Seguro

## Filosofia

O usuário trabalha com o padrão **"save game"**:

- **`main`** = produção estável (o "save game") — sempre testado e funcionando
- **`dev`** = branch de trabalho — onde tudo é editado livremente

"Salvar" = promover `dev` para `main` por fast-forward, depois **sempre voltar a `dev`** para continuar trabalhando.

## Regras invioláveis

1. **NUNCA** `git push --force`, `--force-with-lease`, nem reescrever história remota
2. **NUNCA** mergear sem `--ff-only`. Se o FF falhar, **PARE** e reporte
3. **SEMPRE** terminar em `dev` após operações bem-sucedidas
4. **NUNCA** pedir, armazenar ou logar tokens/senhas — usar Git Credential Manager
5. **SEMPRE** exigir confirmação textual antes de operações destrutivas
6. Mensagens de commit em **português livre** (não Conventional Commits)
7. **NUNCA** commitar direto em `main` — sempre via merge FF de `dev`

## Quando ativar (detectar intenção)

| Frase do usuário | Workflow |
|---|---|
| "salva no git", "save game", "checkpoint", "salva versão", "subir pro git" | **Salvar** |
| "criar repo", "inicializa projeto", "começa do zero", "novo repositório" | **Setup** |
| "como tá o git", "status do projeto", "diagnóstico" | **Status** |
| "deu ruim", "perdi tudo", "voltar pro último save", "restaura dev" | **Restaurar** |

---

## Workflow 1: Salvar (promover dev → main)

### Pré-checagens
1. `git rev-parse --git-dir` — se falhar, diga que não é repo git e sugira Setup. Pare.
2. `git branch --show-current`:
   - `dev` → continue
   - `main` → **pergunte**: "Está em main. Mudar para dev antes de salvar? (sim/não)" — se sim, `git checkout dev`
   - outra → confirme se quer usar essa branch como origem
3. `git branch --list main dev` — ambas devem existir. Se faltar, sugira Setup.

### Passo 1 — Commit em dev
- `git status --porcelain`
- Se vazio → pule pro Passo 2
- Se houver mudanças → mostre `git status --short` e **pergunte**: "Que mensagem usar pro commit?"
- `git add -A && git commit -m "<mensagem>"`
- Se commit falhar (hooks etc), pare e reporte erro exato

### Passo 2 — Push de dev
- `git remote get-url origin` — se sem remote, avise e pule pro Passo 3 (modo local)
- `git push origin dev`
- Se "non-fast-forward": **NÃO force**. Pare. Sugira `git pull --rebase origin dev` manual.

### Passo 3 — Promover para main
- `git checkout main`
- Se há remote: `git pull --ff-only origin main` — se não-FF, **pare**, volte para `dev` (`git checkout dev`), reporte
- **`git merge --ff-only dev`** — só fast-forward
- Se falhar (divergência): volte para `dev`, pare, reporte sem mexer em mais nada

### Passo 4 — Push de main
- Se há remote: `git push origin main`
- Se falhar: reporte. **Não force.**

### Passo 5 — Voltar para dev
- `git checkout dev` — **sempre**
- Confirme com `git branch --show-current`

### Reporte final
Save concluído / Branch atual: `dev` / Último commit em `main` (`git log main -1 --oneline`) / Estado do remote (`git status -sb`)

---

## Workflow 2: Setup (inicializar repo novo)

### Passo 1 — Verificar se já é repo
- `git rev-parse --git-dir 2>/dev/null` — se já é, pule pro Passo 3

### Passo 2 — Inicializar
- `git init -b main`
- Se não há `.gitignore`, **pergunte** o tipo de projeto e crie:
  - **Node**: `node_modules/`, `dist/`, `build/`, `.env`, `.env.local`, `.DS_Store`, `Thumbs.db`, `*.log`, `.vscode/`, `.idea/`
  - **Python**: `__pycache__/`, `*.pyc`, `*.pyo`, `.venv/`, `venv/`, `env/`, `.env`, `dist/`, `build/`, `*.egg-info/`, `.pytest_cache/`
  - **Genérico**: `.env`, `.DS_Store`, `Thumbs.db`, `*.log`, `.idea/`, `.vscode/`, `tmp/`, `temp/`
- Commit inicial: `git add -A && git commit -m "commit inicial"` (ou `git commit --allow-empty -m "commit inicial"` se vazio)

### Passo 3 — Garantir branches main + dev
- Se a branch padrão é `master`, **pergunte** se quer renomear: `git branch -m master main`
- `git checkout main`
- Se `dev` não existe: `git checkout -b dev`

### Passo 4 — Remote (opcional)
- `git remote get-url origin 2>/dev/null` — se já tem, pule
- **Pergunte**: "URL HTTPS do repo no GitHub? (ex: `https://github.com/usuario/projeto.git`) — enter pra pular"
- **NUNCA** peça token nem senha
- Se URL fornecida: `git remote add origin <url>` + `git push -u origin main` + `git push -u origin dev`
- Se push falhar por credencial: instrua `git config --global credential.helper manager` e tentar de novo

### Passo 5 — Terminar em dev
- `git checkout dev`
- Reporte: projeto pronto, branches main+dev, remote configurado (ou local), está em dev

---

## Workflow 3: Status (diagnóstico, read-only)

**Não modifique nada.** Coletar e reportar:

1. `git rev-parse --git-dir 2>/dev/null` — se falhar, reporte e pare
2. `git branch --show-current` — branch atual
3. `git status -sb` — estado de arquivos + sync
4. `git branch --list main dev` — confirma estrutura
5. `git remote get-url origin 2>/dev/null` — URL do remote
6. Se main e dev existem: `git rev-list --left-right --count main...dev` — diferença (saída: `<atrás>\t<à frente>`)
7. `git log -1 --oneline main` e `git log -1 --oneline dev` — último commit de cada

### Reporte (português, formato curto)
```
Branch atual: <branch>
Remote: <url ou "(nenhum)">
Branches: main + dev (ou ⚠️ se faltar)

Mudanças não commitadas: <X arquivos / nenhuma>

dev vs main:
  dev está N commits à frente de main
  (ou) sincronizados
  (ou) ⚠️ divergiu (N atrás, M à frente)

Último save (main): <hash> <msg>
Trabalho atual (dev): <hash> <msg>

Sugestão: <baseada no estado>
```

### Sugestões automáticas
- Mudanças não commitadas em `dev` → "rode Salvar"
- `dev` à frente de `main` (0 atrás) → "rode Salvar para promover"
- Divergência (à frente E atrás) → "atenção manual antes de salvar"
- Em `main` com mudanças → "mude para dev (`git checkout dev`)"
- Tudo sincronizado → "tudo em ordem"
- Sem remote → "configure com `git remote add origin <URL>` se quiser backup no GitHub"

---

## Workflow 4: Restaurar (rollback de emergência)

⚠️ **DESTRUTIVO** — descarta commits e mudanças em `dev`. Use só se `dev` ficou ruim.

### Passo 1 — Mostrar o que será perdido
- `git status -sb` — mudanças não commitadas
- `git log main..dev --oneline` — commits em `dev` que não estão em `main`
- Mostre claramente: "Vou resetar `dev` local para `origin/main`. Vai descartar permanentemente: commits acima + mudanças não commitadas em arquivos rastreados."

### Passo 2 — Confirmação obrigatória
**Pergunte**: "Digite **`sim, restaurar`** para confirmar (qualquer outra resposta cancela)."

**Só prossiga se a resposta for exatamente `sim, restaurar`** (case-insensitive, espaços nas pontas ok). Qualquer outra resposta → "Operação cancelada. Nada foi alterado." Pare.

### Passo 3 — Executar
1. `git fetch origin`
2. `git checkout dev`
3. `git reset --hard origin/main`
4. Reporte: dev restaurada, aponta para `git log -1 --oneline`, está em dev

### Fallbacks
- Sem rede / fetch falha: `git reset --hard main` (main local). **Avise**: "Sem acesso ao remote — usei main local."
- Não é repo git: pare e reporte
- Não há `main`: sugira Setup

### Restrições
- **Nunca** `git push --force` aqui (só altera estado local)
- Arquivos não rastreados (untracked) **não** são apagados — `git clean -fd` é manual do usuário
- Nunca pule a confirmação textual exata

---

## Notas finais

- Em qualquer falha, **pare e reporte** com o erro exato e o passo onde falhou. Não improvise correções.
- Em ambientes Claude Code, há slash commands equivalentes (`/salvar`, `/setup-projeto`, `/status-projeto`, `/restaurar`) em `~/.claude/commands/` para invocação direta.
