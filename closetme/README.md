# ClosetMe

Guarda-roupa inteligente: cadastre suas peças, receba sugestões de looks e salve suas combinações.
App mobile em Expo (React Native) com Supabase (Auth, Postgres, Storage e Edge Functions).

## Documentação

| Documento | Para quem |
| --- | --- |
| [Manual do Usuário](docs/manual-do-usuario.md) | Quem usa o app: cada funcionalidade, passo a passo. Também disponível no app em **Perfil > Ajuda** e no **?** de cada tela. |
| [Guia de Instalação e Configuração](docs/guia-de-instalacao.md) | Quem vai instalar: Supabase, chaves de IA e o app no celular, com solução de problemas. |
| [Arquitetura](docs/architecture.md) | Quem desenvolve: organização do código, banco e fluxos. |
| [Requisitos](docs/requisitos.md) | Cada requisito do Documento de Visão e onde está implementado. |
| [Desempenho](docs/desempenho.md) | Como medir a abertura e o provador, e os resultados. |

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/` | App (telas em `src/app`, regras de negócio em `src/features`). Veja `docs/architecture.md`. |
| `docs/` | Arquitetura, glossário e `requisitos.md` (cada requisito do Documento de Visão e onde está implementado). |
| `supabase/migrations/` | Esquema do banco: tabelas, regras de acesso (RLS), funções e bucket de fotos. |
| `supabase/functions/` | Edge Functions: análise da peça com Gemini, remoção de fundo, provador virtual e exclusão de conta. Guardam as chaves de API. |

## Configuração

Resumo para desenvolvedores; o passo a passo detalhado está no
[Guia de Instalação](docs/guia-de-instalacao.md).

Tudo funciona no **plano gratuito** do Supabase (sem cartão). Projetos gratuitos são pausados
após 1 semana sem uso; para reativar, abra o projeto no painel e clique em *Restore*.

1. **Crie o projeto** em [supabase.com/dashboard](https://supabase.com/dashboard). Região sugerida:
   *South America (São Paulo)*.
2. **Crie o banco:** no painel, abra *SQL Editor* e rode, em ordem de nome, cada arquivo
   de `supabase/migrations/` (cole o conteúdo e clique em *Run*). Cada arquivo roda uma
   única vez; quando chegar um arquivo novo, rode só ele.
3. **Variáveis do app:** copie `.env.example` para `.env` e preencha com a URL do projeto e a
   *Publishable key* (*Project Settings > API Keys*). O `.env` não vai para o git.
4. **Segredos das APIs de IA:** em *Edge Functions > Secrets*, cadastre `GEMINI_API_KEY` e
   `POOF_API_KEY`. Opcionais: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` e
   `CLOUDINARY_API_SECRET` (conta grátis do Cloudinary) melhoram a luz e a nitidez das fotos; `HF_TOKEN` (token de leitura gratuito do Hugging Face) aumenta a
   cota diária do provador virtual com IA; sem ele, o provador funciona com a cota anônima.
5. **Publique as Edge Functions** com o Supabase CLI (não precisa instalar, roda com `npx`):

   ```bash
   npx supabase login
   npx supabase link --project-ref <id-do-projeto>
   npx supabase functions deploy analyze-garment
   npx supabase functions deploy remove-garment-background
   npx supabase functions deploy delete-account
   npx supabase functions deploy virtual-try-on
   ```

6. **Confirmação de e-mail (opcional):** por padrão o Supabase pede que o usuário confirme o
   e-mail antes do primeiro login, e o servidor de e-mail gratuito envia poucos e-mails por hora.
   Para testes, dá para desligar em *Authentication > Sign In / Providers > Email > Confirm email*.
7. **Rode o app:**

   ```bash
   npm install
   npx expo start
   ```

### Atualizar os tipos do banco

Depois de mudar o esquema, regenere `src/types/database.ts`:

```bash
npx supabase gen types typescript --project-id <id-do-projeto> > src/types/database.ts
```

## Scripts

- `npm start`: inicia o Expo.
- `npm run lint`: ESLint.
- `npm run typecheck`: checagem de tipos do TypeScript.
- `npm test`: testes automatizados (Vitest).

## Testes

`npm test` roda duas suítes, sem precisar de conta nem internet:

- **Unidade** (`tests/unit`): busca e filtros do guarda-roupa, recomendação de looks
  (preferências, cores evitadas, ocasiões personalizadas) e looks da semana.
- **Banco** (`tests/db`): aplica todas as migrações num Postgres em memória
  ([PGlite](https://pglite.dev)) e confere as regras de segurança: cada usuário só acessa os
  próprios dados, validações, limites (20 ocasiões, 5 provas com IA por dia), consentimento do
  provador e exclusão completa da conta.

Os testes também rodam no GitHub Actions a cada push e pull request.

## Problemas conhecidos

- **Provador com IA:** usa uma GPU gratuita e compartilhada do Hugging Face. Pode haver fila ou
  indisponibilidade; o app avisa e o modo sem IA continua funcionando. Veste só peças de cima,
  com limite de 5 provas por dia por usuário. O modelo (IDM-VTON) tem licença não comercial.
- **Aviso semanal:** é uma notificação local do celular; não existe na versão para navegador.
- **Projeto gratuito do Supabase:** pausa após 1 semana sem uso (reative com *Restore*).
- **Confirmação de e-mail:** o servidor de e-mail gratuito do Supabase envia poucos e-mails por hora.

## Versões

| Versão | Novidades |
| --- | --- |
| Fase 6 | Manual do Usuário, Ajuda On-line no app, Guia de Instalação, rastreabilidade dos requisitos, exclusão de look salvo. |
| Fase 5 | Provador virtual com e sem IA, com autorização de uso da imagem. |
| Fase 4 | Looks da semana e aviso semanal. |
| Fase 3 | Preferências, ocasiões personalizadas e exclusão de conta. |
| Fase 2 | Busca, filtros, edição de peça, tamanho e novas cores. |
| Fase 1 | Migração para o Supabase, segurança (RLS, fotos privadas) e base do app. |
