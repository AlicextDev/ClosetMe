# ClosetMe

Guarda-roupa inteligente: cadastre suas peças, receba sugestões de looks e salve suas combinações.
App mobile em Expo (React Native) com Firebase (Auth, Firestore, Storage e Cloud Functions).

## Estrutura

| Pasta | Conteúdo |
| --- | --- |
| `src/` | App (telas em `src/app`, regras de negócio em `src/features`). Veja `docs/architecture.md`. |
| `functions/` | Cloud Functions: análise da peça com Gemini e remoção de fundo. Guardam as chaves de API. |
| `firestore.rules`, `storage.rules` | Regras de segurança: cada usuário acessa apenas os próprios dados e fotos. |

## Configuração

Pré-requisitos: Node 22, um projeto no Firebase **no plano Blaze** (exigido por Cloud Functions e
Cloud Storage; o uso de um projeto acadêmico costuma ficar dentro da cota gratuita) e o Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
```

1. **Variáveis do app:** copie `.env.example` para `.env` e preencha com os dados do app Web do
   projeto (Console do Firebase > Configurações do projeto). O `.env` não vai para o git.
2. **Ative no console:** Authentication (E-mail/senha), Firestore e Storage.
3. **Vincule o projeto:** `firebase use --add` (escolha o projeto e dê o alias `default`).
4. **Segredos das APIs de IA** (ficam só no servidor):

   ```bash
   firebase functions:secrets:set GEMINI_API_KEY
   firebase functions:secrets:set POOF_API_KEY
   ```

5. **Publique regras e funções:**

   ```bash
   cd functions && npm install && cd ..
   firebase deploy --only firestore:rules,storage,functions
   ```

6. **Rode o app:**

   ```bash
   npm install
   npx expo start
   ```

## Scripts

- `npm start`: inicia o Expo.
- `npm run lint`: ESLint.
- `npm --prefix functions run build`: compila as Cloud Functions.
