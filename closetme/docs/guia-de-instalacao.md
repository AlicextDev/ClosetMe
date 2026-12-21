# Guia de Instalação e Configuração: ClosetMe

Este guia explica como preparar tudo para usar o ClosetMe: o servidor (Supabase), as chaves dos
serviços de IA e o app no celular. Siga as etapas na ordem. Tudo usa **planos gratuitos**, sem
cartão de crédito.

> Para o uso do app no dia a dia, veja o [Manual do Usuário](manual-do-usuario.md).

## Sumário

1. [O que você vai precisar](#1-o-que-você-vai-precisar)
2. [Baixar o projeto](#2-baixar-o-projeto)
3. [Criar o servidor no Supabase](#3-criar-o-servidor-no-supabase)
4. [Criar o banco de dados](#4-criar-o-banco-de-dados)
5. [Ligar o app ao servidor](#5-ligar-o-app-ao-servidor)
6. [Cadastrar as chaves de IA](#6-cadastrar-as-chaves-de-ia)
7. [Publicar as funções do servidor](#7-publicar-as-funções-do-servidor)
8. [Abrir o app no celular](#8-abrir-o-app-no-celular)
9. [Conferir se está tudo certo](#9-conferir-se-está-tudo-certo)
10. [Problemas comuns](#10-problemas-comuns)

---

## 1. O que você vai precisar

| Item | Para quê | Onde conseguir |
| --- | --- | --- |
| Computador com Windows, macOS ou Linux | Rodar o projeto | — |
| **Node.js 22** ou mais novo | Executar o app em modo de desenvolvimento | [nodejs.org](https://nodejs.org) |
| **Git** | Baixar o projeto | [git-scm.com](https://git-scm.com) |
| Conta no **Supabase** | Login, banco de dados, fotos e funções do servidor | [supabase.com](https://supabase.com) |
| Chave do **Google Gemini** | Analisar a foto da peça (categoria, cor, estilo) | [aistudio.google.com](https://aistudio.google.com/apikey) |
| Chave do **Poof** | Remover o fundo das fotos | [poof.bg](https://www.poof.bg) |
| Conta no **Cloudinary** (grátis) | Melhorar luz e nitidez das fotos das peças | [cloudinary.com](https://cloudinary.com) |
| Conta no **Hugging Face** (opcional) | Mais provas por dia no provador com IA | [huggingface.co](https://huggingface.co) |
| Celular Android ou iPhone com o app **Expo Go** | Usar o ClosetMe | Play Store ou App Store |

O celular e o computador precisam estar na **mesma rede Wi-Fi**.

---

## 2. Baixar o projeto

Abra o terminal e rode:

```bash
git clone https://github.com/AlicextDev/ClosetMe.git
cd ClosetMe/closetme
npm install
```

O `npm install` baixa as bibliotecas do app e pode levar alguns minutos.

---

## 3. Criar o servidor no Supabase

1. Entre em [supabase.com/dashboard](https://supabase.com/dashboard) e clique em **New project**.
2. Dê um nome (por exemplo, `closetme`), crie uma senha para o banco e guarde-a.
3. Em **Region**, escolha **South America (São Paulo)**.
4. Clique em **Create new project** e aguarde alguns minutos.

> Projetos gratuitos são **pausados** depois de 1 semana sem uso. Para reativar, abra o projeto
> no painel e clique em **Restore**.

---

## 4. Criar o banco de dados

O banco é criado pelos arquivos da pasta `supabase/migrations/`.

1. No painel do projeto, abra **SQL Editor**.
2. Para **cada arquivo** de `supabase/migrations/`, **em ordem de nome** (do mais antigo para o
   mais novo):
   1. abra o arquivo num editor de texto e copie todo o conteúdo;
   2. clique em **New query**, cole e clique em **Run**;
   3. confira se apareceu **Success**.
3. Cada arquivo roda **uma única vez**. Quando o projeto ganhar um arquivo novo, rode só ele.

> Se o navegador oferecer traduzir a página do Supabase, **não traduza**: a tradução pode
> alterar o código SQL.

---

## 5. Ligar o app ao servidor

1. No painel, abra **Project Settings > API Keys** e copie a **Publishable key**.
2. Em **Project Settings > Data API**, copie a **Project URL**.
3. Na pasta `closetme`, copie o arquivo `.env.example` com o nome `.env`.
4. Abra o `.env` e preencha:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://<seu-projeto>.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<sua publishable key>
   ```

O `.env` fica só no seu computador e não vai para o GitHub.

---

## 6. Cadastrar as chaves de IA

As chaves ficam guardadas no servidor, nunca dentro do app.

1. No painel, abra **Edge Functions > Secrets**.
2. Adicione cada segredo com **Add new secret**:

| Nome | Valor | Obrigatório? |
| --- | --- | --- |
| `GEMINI_API_KEY` | Chave do Google Gemini | Sim, para a análise automática da foto |
| `POOF_API_KEY` | Chave do Poof | Sim, para remover o fundo das fotos |
| `CLOUDINARY_CLOUD_NAME` | *Cloud name* da conta do Cloudinary | Não. Sem os três dados do Cloudinary, as fotos ficam sem o ajuste de luz |
| `CLOUDINARY_API_KEY` | *API Key* do Cloudinary | Junto com o de cima |
| `CLOUDINARY_API_SECRET` | *API Secret* do Cloudinary | Junto com o de cima |
| `HF_TOKEN` | Token de leitura (**Read**) do Hugging Face | Não. Sem ele, o provador com IA funciona com uma cota diária menor |

Para criar a chave do Cloudinary: no painel, abra **Settings > API Keys**, clique em
**Generate New API Key**, dê o nome **ClosetMe**, escolha o papel **Master Admin** e o uso
**Standard Development**. O *Cloud name* aparece na mesma tela. A foto passa pelo Cloudinary só
durante o ajuste e é apagada logo em seguida.

Para criar o token do Hugging Face: entre em **huggingface.co/settings/tokens**, clique em
**Create new token**, escolha o tipo **Read** e copie o valor (começa com `hf_`).

---

## 7. Publicar as funções do servidor

As funções do servidor fazem as tarefas que usam chaves secretas (análise de foto, remoção de
fundo, provador virtual e exclusão de conta).

1. No painel do Supabase, abra **Account > Access Tokens** e gere um token.
2. No terminal, dentro da pasta `closetme`, rode:

   ```bash
   npx supabase login
   ```

   Cole o token quando pedir.
3. Ligue o projeto. O **id do projeto** é a parte antes de `.supabase.co` na Project URL:

   ```bash
   npx supabase link --project-ref <id-do-projeto>
   ```

4. Publique as quatro funções:

   ```bash
   npx supabase functions deploy analyze-garment
   npx supabase functions deploy remove-garment-background
   npx supabase functions deploy delete-account
   npx supabase functions deploy virtual-try-on
   ```

5. Em **Edge Functions**, confira se as quatro aparecem na lista.

---

## 8. Abrir o app no celular

1. Instale o **Expo Go** no celular.
2. No terminal, dentro da pasta `closetme`, rode:

   ```bash
   npx expo start
   ```

3. Vai aparecer um **QR code** no terminal.
   - **Android:** abra o Expo Go e toque em **Scan QR code**.
   - **iPhone:** aponte a câmera para o QR code e toque no aviso que aparecer.
4. O ClosetMe abre no celular. Deixe o terminal aberto enquanto estiver usando.

Para usar no navegador do computador, aperte `w` no terminal. Na versão para navegador, o aviso
semanal não funciona.

### Confirmação de e-mail (opcional)

Por padrão, o Supabase pede que cada pessoa confirme o e-mail antes do primeiro login, e o
servidor de e-mail gratuito envia poucos e-mails por hora. Para testes, dá para desligar em
**Authentication > Sign In / Providers > Email > Confirm email**.

### Senha mínima e recuperação de senha

1. Em **Authentication > Sign In / Providers > Email**, ajuste **Minimum password length** para
   **8**, o mesmo mínimo que o app exige.
2. Em **Authentication > Emails > Reset Password**, troque o texto do e-mail para incluir o
   código numérico (`{{ .Token }}`) que o app pede em **Esqueci minha senha**. Por exemplo:

   ```html
   <h2>ClosetMe: trocar senha</h2>
   <p>Use este código no app para criar uma senha nova:</p>
   <p style="font-size: 24px; font-weight: bold">{{ .Token }}</p>
   <p>Se não foi você, ignore este e-mail.</p>
   ```

   Sem o `{{ .Token }}`, o e-mail chega só com um link, e o app não tem como usá-lo.

---

## 9. Conferir se está tudo certo

Faça este roteiro rápido no app:

- [ ] Criar uma conta e entrar.
- [ ] Cadastrar uma peça com foto: o fundo some e os campos são preenchidos sozinhos.
- [ ] Cadastrar uma parte de cima, uma de baixo e um calçado, e pedir um look na aba **Looks**.
- [ ] Salvar o look e vê-lo no coração da aba **Looks**.
- [ ] Abrir **Looks da semana**.
- [ ] Abrir o **Provador virtual**, autorizar o uso da imagem e testar o modo **Sem IA** e o **Com IA**.
- [ ] Salvar **Preferências** e criar uma ocasião em **Minhas ocasiões**.

Para quem desenvolve: `npm test` roda os testes automatizados (veja o [README](../README.md)).

---

## 10. Problemas comuns

| Situação | Causa provável e solução |
| --- | --- |
| Nada funciona no app e o terminal mostra um aviso sobre o Supabase | O `.env` não existe ou está incompleto. Refaça a [etapa 5](#5-ligar-o-app-ao-servidor) e reinicie o `npx expo start`. |
| Ao criar conta ou salvar dados aparece "permission denied" | Faltou rodar alguma migração. Refaça a [etapa 4](#4-criar-o-banco-de-dados) a partir do arquivo que faltou. |
| No SQL Editor aparece "already exists" | Aquele arquivo já tinha sido rodado. Pule para o próximo. |
| A foto da peça não é analisada | Confira o segredo `GEMINI_API_KEY` e se a função `analyze-garment` foi publicada. |
| O fundo da foto não é removido | Confira o segredo `POOF_API_KEY` e a função `remove-garment-background`. |
| A foto fica sem ajuste de luz | Confira os três segredos `CLOUDINARY_*` e publique de novo a função `remove-garment-background`. |
| O provador com IA dá erro | Confira se a função `virtual-try-on` foi publicada. O serviço do Hugging Face é gratuito e às vezes fica ocupado: tente de novo depois. |
| O celular não abre o app pelo QR code | Celular e computador precisam estar na mesma rede Wi-Fi. Se não der, rode `npx expo start --tunnel`. |
| `npx supabase link` dá erro de permissão | O login foi feito com outra conta. Gere o token na conta dona do projeto e rode `npx supabase login` de novo. |
| O projeto parou de responder depois de alguns dias | Projetos gratuitos são pausados após 1 semana sem uso. Clique em **Restore** no painel. |
