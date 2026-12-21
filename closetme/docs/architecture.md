# Arquitetura de Software - ClosetMe

O ClosetMe adota uma arquitetura modular que separa claramente rotas, regras de negócio e identidade visual. O backend é o Supabase (Auth, Postgres, Storage e Edge Functions).

---

## 1. Organização das Pastas

* **`src/app/`**: Contém apenas as telas e rotas de navegação do app (Expo Router).
  * `(auth)/`: Telas de login e cadastro.
  * `(app)/(tabs)/`: As 3 abas principais (Guarda-roupa, Looks, Perfil).
  * `garment/`: Telas de cadastro e detalhe da peça.
  * `outfit/`: Telas de look sugerido e looks salvos.

* **`src/features/`**: Contém a lógica de negócio e o acesso ao backend.
  * `auth/`: Serviços de login e contexto de usuário.
  * `wardrobe/`: Cadastro de peças, exclusão e fotos (câmera/galeria).
  * `outfits/`: Algoritmo de combinação e looks salvos.

* **`src/components/ui/`**: Componentes reutilizáveis (botões estilizados, campos de texto).
* **`src/theme/`**: Design Tokens centralizados (todas as cores, fontes, tamanhos e raios).
* **`src/lib/`**: Cliente do Supabase. No celular, a sessão fica cifrada (AES-256) no AsyncStorage, com a chave no SecureStore (Keychain/Keystore); na web, no localStorage.
* **`src/types/`**: Tipos do domínio (Garment, Outfit, User) e do banco (`database.ts`).
* **`src/constants/`**: Categorias, cores, estilos e regras de recomendação.

* **`supabase/migrations/`**: Esquema do banco em SQL (tabelas, regras RLS, funções e bucket de fotos).
* **`supabase/functions/`**: Edge Functions: IA (`analyze-garment`, que também diz quanto girar a foto, e `remove-garment-background`, que tira o fundo com a Poof e melhora a luz com o Cloudinary) e exclusão de conta (`delete-account`).

---

## 2. Banco de Dados

| Tabela | Conteúdo |
| :--- | :--- |
| `garments` | Peças do usuário. A foto fica no Storage; a tabela guarda só `photo_path`. |
| `outfits` | Looks salvos (ocasião e estilo). Com ocasião personalizada, guarda também o nome dela (`occasion_name`). |
| `outfit_garments` | Peças de cada look, na ordem (`position`). |
| `user_preferences` | Estilos e cores favoritos, cores evitadas e aviso semanal (uma linha por usuário). |
| `custom_occasions` | Ocasiões criadas pelo usuário, com os estilos que combinam (até 20). |
| `private.ai_usage` | Contador diário de chamadas de IA por usuário (não acessível pelo app). |

Funções chamadas pelo app (`supabase.rpc`):

* `save_outfit`: grava o look e suas peças numa única transação.
* `garment_deletion_impact`: prévia de quantos looks serão atualizados ou apagados ao excluir uma peça.
* `delete_garment`: exclui a peça numa única transação; looks que ficariam incompletos (sem calçado, ou sem peça inteira / parte de cima + parte de baixo) são apagados.

Excluir o usuário em `auth.users` apaga em cascata todas as peças, looks, preferências, ocasiões e contadores dele. A Edge Function `delete-account` confere a senha, apaga as fotos do Storage e então exclui o usuário (RF28 / LGPD).

### Looks da semana (RF25)

`weeklyLooksService` monta um look por dia (segunda a domingo) a partir das peças, das
preferências e das ocasiões do usuário. A escolha usa um sorteio com semente
(usuário + semana): os looks ficam iguais durante a semana e mudam na seguinte, sem precisar
de tabela no banco. O aviso é uma notificação local (`expo-notifications`) agendada toda
segunda às 9h quando "Looks da semana" está ligado nas preferências; tocar nela abre
`/outfit/weekly`. Não há servidor de push, e no navegador (web) não há aviso.

### Provador virtual (RF20–RF24)

A tela `/tryon` coloca as fotos das peças (já sem fundo) sobre uma foto do usuário, que arrasta,
redimensiona e gira cada peça (`OverlayCanvas`, com Reanimated e Gesture Handler). Funciona com
qualquer categoria, sem custo e sem limite. A foto pessoal **não sai do aparelho**: não é enviada
nem guardada, então não há consentimento a registrar no banco.

O modo com IA (modelo IDM-VTON no Hugging Face) foi retirado em dezembro de 2026: só vestia peças
de cima. A migração `20261222000000_remove_ai_try_on.sql` apaga a autorização e a cota que ele
usava.

---

## 3. Princípios de Desenvolvimento

1. **Telas Finas:** Nenhuma tela acessa o Supabase diretamente. As telas apenas chamam os serviços da pasta `features/`.
2. **Serviços Isolados:** Todo o acesso ao banco, ao Storage e às Edge Functions fica em arquivos de serviço, que convertem as linhas do banco (snake_case) para os tipos do app (camelCase).
3. **Design Tokens:** Nenhuma cor ou espaçamento é escrito direto na tela. Tudo vem de `src/theme/`.
4. **Segurança no Banco (RLS):** Cada tabela tem Row Level Security: o usuário só lê e altera as próprias linhas. Valores inválidos (categoria, cor, estilo etc.) são barrados por `check` no banco.
5. **Segredos no Servidor:** Chaves de APIs pagas (Gemini, remoção de fundo) ficam apenas como segredos das Edge Functions. O app chama as funções com o usuário logado e nunca recebe as chaves. Cada usuário tem um limite diário de chamadas de IA.
6. **Fotos Privadas:** As fotos ficam no bucket privado `garment-photos`, em `<user_id>/<garment_id>.<ext>`. O app exibe as fotos por URLs assinadas temporárias.
7. **Esquema Versionado:** Toda mudança no banco vira um novo arquivo em `supabase/migrations/`.
