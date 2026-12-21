# ClosetMe

**Seu guarda-roupa no celular, com sugestões de looks feitas com as roupas que você já tem.**

Você fotografa a peça, e o app tira o fundo, ajusta a luz e preenche categoria, cores, estilo e
estações com IA. Depois, monta looks para cada ocasião e deixa você provar as peças sobre uma foto sua.

App mobile em **React Native (Expo)** e **TypeScript**, com backend no **Supabase**.

## Telas

| Guarda-roupa | Nova peça | Look sugerido |
| :---: | :---: | :---: |
| <img src="closetme/docs/imagens/guarda-roupa.png" width="240" alt="Guarda-roupa com as peças cadastradas"> | <img src="closetme/docs/imagens/nova-peca.png" width="240" alt="Cadastro de peça com a foto sem fundo e os campos preenchidos"> | <img src="closetme/docs/imagens/look-sugerido.png" width="240" alt="Look sugerido com as peças uma embaixo da outra"> |
| **Looks da semana** | **Provador virtual** | **Tutorial de fotos** |
| <img src="closetme/docs/imagens/looks-da-semana.png" width="240" alt="Um look para cada dia da semana"> | <img src="closetme/docs/imagens/provador.png" width="240" alt="Peças colocadas sobre a foto da pessoa"> | <img src="closetme/docs/imagens/tutorial-fotos.png" width="240" alt="Dicas ilustradas para fotografar as roupas"> |

*Telas reais do app, com um guarda-roupa de demonstração: as roupas e a pessoa são ilustrações.*

## O que o app faz

- **Cadastro por foto:** remove o fundo, melhora luz e nitidez, coloca a peça em pé e sugere os
  atributos. A pessoa confere e corrige o que quiser.
- **Guarda-roupa organizado:** busca sem depender de acentos e filtros por categoria, cor, estilo e estação.
- **Looks por ocasião:** combina peças pela ocasião, pelo estilo e pelas cores, respeitando as
  cores favoritas e as evitadas.
- **Looks da semana:** um look para cada dia, com aviso no celular toda segunda-feira.
- **Provador virtual:** as peças ficam sobre uma foto da pessoa, que arrasta, redimensiona e gira
  cada uma com os dedos. Essa foto não sai do celular.
- **Do seu jeito:** preferências, ocasiões personalizadas, ajuda dentro do app e um tutorial
  ilustrado de como fotografar as roupas.

## Tecnologias

| Área | O que foi usado |
| --- | --- |
| App | React Native, Expo, TypeScript, Expo Router |
| Animações e gestos | Reanimated, Gesture Handler |
| Backend | Supabase: Auth, Postgres, Storage e Edge Functions (Deno) |
| Fotos e IA | Google Gemini (análise da peça), Poof (remoção de fundo), Cloudinary (luz e nitidez) |
| Qualidade | Vitest, PGlite, ESLint, GitHub Actions |

## Como funciona

```mermaid
flowchart LR
  App["App (Expo)"] -->|login e dados| DB["Supabase: Auth e Postgres"]
  App -->|fotos por link temporário| Storage["Storage privado"]
  App -->|foto da peça| Edge["Edge Functions"]
  Edge --> Gemini["Gemini: atributos e posição"]
  Edge --> Poof["Poof: remove o fundo"]
  Edge --> Cloudinary["Cloudinary: luz e nitidez"]
```

As chaves das APIs ficam só nas Edge Functions: o app nunca as recebe.

## Desafios e decisões

- **Deixar a peça em pé.** Pedir à IA quantos graus girar a foto dava erro em algumas peças. Agora
  ela localiza o cós, a gola ou a etiqueta, e o código calcula o giro. Para os casos em que ela
  ainda errar, há um botão **Girar**.
- **Tirar a IA do provador.** A primeira versão usava um modelo gratuito que só vestia peças de
  cima. Troquei por um provador manual, que aceita qualquer peça, responde na hora e não envia a
  foto da pessoa a ninguém.
- **Segurança no banco, e testada.** Cada usuário só acessa os próprios dados, por Row Level
  Security. Os testes aplicam todas as migrações num Postgres em memória e tentam ler e alterar
  dados de outra conta.
- **Sessão protegida.** No celular, a sessão fica cifrada (AES-256), e a chave fica no
  Keychain/Keystore do aparelho.
- **Looks da semana sem tabela extra.** Um sorteio com semente (usuário + semana) mantém os mesmos
  looks durante a semana e muda na seguinte.
- **Privacidade.** As fotos ficam num espaço privado, e excluir a conta apaga fotos e dados.

## Rodar o projeto

Você precisa de Node.js 22, de uma conta gratuita no Supabase e das chaves das APIs. O
[Guia de Instalação](closetme/docs/guia-de-instalacao.md) mostra como criar o banco, publicar as
funções e preencher o `.env`. Com isso pronto:

```bash
cd closetme
npm install
npx expo start
```

Os testes rodam sem conta e sem internet:

```bash
cd closetme
npm install
npm test
```

## Documentação

- [Guia técnico](closetme/README.md): estrutura, configuração, scripts e problemas conhecidos
- [Arquitetura](closetme/docs/architecture.md): organização do código, banco e fluxos
- [Requisitos](closetme/docs/requisitos.md): cada requisito e onde está implementado
- [Manual do Usuário](closetme/docs/manual-do-usuario.md): cada funcionalidade, passo a passo
- [Desempenho](closetme/docs/desempenho.md): como a abertura do app é medida

---

Projeto de portfólio de **Alice Xavier**.
