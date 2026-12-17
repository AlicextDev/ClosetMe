# Rastreabilidade dos Requisitos

Liga cada requisito do **Documento de Visão v7.0** ao que foi implementado.
Caminhos relativos à pasta `closetme/`.

## Requisitos funcionais

| Código | Requisito | Onde está | Status |
| :--- | :--- | :--- | :--- |
| RF01 | Criar conta | `src/app/(auth)/sign-up.tsx`, `features/auth/services/authService.ts` | ✅ |
| RF02 | Login | `src/app/(auth)/sign-in.tsx`, `authService.ts` | ✅ |
| RF03 | Cadastrar peça | `src/app/(app)/garment/new.tsx`, `features/wardrobe/components/GarmentForm.tsx` | ✅ |
| RF04 | Foto da peça | `features/wardrobe/services/imageService.ts` (remoção de fundo + bucket privado) | ✅ |
| RF05 | Características (categoria, cor, tamanho, estilo, estação) | `GarmentForm.tsx`; a IA sugere os valores (`supabase/functions/analyze-garment`) | ✅ |
| RF06 | Visualizar guarda-roupa | `src/app/(app)/(tabs)/wardrobe.tsx`, `src/app/(app)/garment/[id].tsx` | ✅ |
| RF07 | Pesquisar peças | `features/wardrobe/utils/garmentFilters.ts` (sem acentos, várias palavras) | ✅ |
| RF08 | Filtrar por características | `garmentFilters.ts` + painel de filtros em `wardrobe.tsx` | ✅ |
| RF09 | Editar peça | `src/app/(app)/garment/edit/[id].tsx`, `garmentService.updateGarment` | ✅ |
| RF10 | Excluir peça | `garment/[id].tsx`; função `delete_garment` no banco (looks incompletos saem juntos) | ✅ |
| RF11 | Solicitar recomendação | `src/app/(app)/(tabs)/looks.tsx`, `features/outfits/services/recommendationService.ts` | ✅ |
| RF12 | Informar ocasião | `looks.tsx` (padrão e personalizadas) | ✅ |
| RF13 | Informar estilo | `looks.tsx` | ✅ |
| RF14 | Preferências pessoais | `src/app/(app)/settings/preferences.tsx`; usadas em `recommendationService.ts` | ✅ |
| RF15 | Gerar combinações com as peças | `recommendationService.ts` | ✅ |
| RF16 | Visualizar recomendação | `src/app/(app)/outfit/suggestion.tsx` | ✅ |
| RF17 | Salvar recomendação | `suggestion.tsx`; função `save_outfit` no banco | ✅ |
| RF18 | Visualizar looks salvos | `src/app/(app)/outfit/saved.tsx` | ✅ |
| RF19 | Ocasiões personalizadas | `src/app/(app)/settings/occasions.tsx`, tabela `custom_occasions` | ✅ |
| RF20 | Usar provador virtual | `src/app/(app)/tryon.tsx` | ✅ |
| RF21 | Selecionar peças para o provador | `tryon.tsx` (1 peça de cima com IA; várias sem IA) | ✅ |
| RF22 | Selecionar imagem própria | `tryon.tsx` (câmera ou galeria, recorte 3:4) | ✅ |
| RF23 | Gerar representação do usuário | Com IA: `supabase/functions/virtual-try-on` (IDM-VTON). Sem IA: `features/tryon/components/OverlayCanvas.tsx` | ✅ |
| RF24 | Visualizar resultado | `tryon.tsx` | ✅ |
| RF25 | Looks semanais + notificação | `features/outfits/services/weeklyLooksService.ts`, `src/app/(app)/outfit/weekly.tsx`, `features/notifications/weeklyNotification.ts` | ✅ |
| RF26 | Excluir look salvo | `saved.tsx` | ✅ |
| RF27 | Logout | `src/app/(app)/(tabs)/profile.tsx` | ✅ |
| RF28 | Excluir conta e todos os dados | `src/app/(app)/settings/delete-account.tsx`, `supabase/functions/delete-account` | ✅ |

## Requisitos não funcionais

| Código | Requisito | Como é atendido |
| :--- | :--- | :--- |
| RNF01 | Proteger dados e credenciais | Supabase Auth; RLS em todas as tabelas (cada usuário só acessa as próprias linhas); chaves de API só no servidor. |
| RNF02 | Proteger imagens | Bucket privado `garment-photos` com política por pasta do usuário; URLs assinadas de 1 h. A foto pessoal do provador não é guardada. |
| RNF03 | Exigir autenticação | Rotas do app atrás do login; Edge Functions com `verify_jwt` e checagem do usuário. |
| RNF04 | Tela inicial em até 2 s | Medido pelo app (`src/lib/performance.ts`); no navegador, abaixo de 0,3 s. Medição no celular: roteiro em [desempenho.md](desempenho.md). |
| RNF05 | Mensagens de erro claras | Erros do banco e das Edge Functions traduzidos (`authService.translateAuthError`, `lib/functions.ts`, `occasionService`). |
| RNF06 | Adaptável a tamanhos de tela | Layouts em largura percentual com `maxWidth: 500`; grade de 2 colunas. |
| RNF07 | Padrão visual consistente | Design tokens em `src/theme/`; componentes `Button`, `Chip`, `Input`, `ScreenHeader`, `TartanCard`. |
| RNF08 | Disponibilidade de 99% | Depende do Supabase (o plano gratuito pausa projetos após 1 semana sem uso). |
| RNF09 | Provador em até 30 s | Com IA: ≈ 24 s nos testes, tempo mostrado ao usuário e registrado; sujeito à fila da GPU gratuita (limite de 120 s). Sem IA: instantâneo. Veja [desempenho.md](desempenho.md). |
| RNF10 | Integridade dos dados | Restrições `check` no banco; operações compostas em transação (`save_outfit`, `delete_garment`); cascata ao excluir usuário. |
| RNF11 | Uso sem treinamento | Ajuda On-line no app (`src/app/(app)/help.tsx`, botão **?** nas telas), textos de ajuda e mensagens de estado vazio; [Manual do Usuário](manual-do-usuario.md). |
| RNF12 | Informações organizadas e legíveis | Cartões com nome, cor, tamanho e estação; contador de resultados na busca. |
| RNF13 | LGPD | Consentimento explícito, exclusão completa da conta, dados mínimos (a foto pessoal não é armazenada). |
| RNF14 | Consentimento para a imagem | Pedido no primeiro uso do provador; registrado em `user_preferences.try_on_consent_at`; revogável nas Preferências; a foto só vai ao serviço do provador. |

## Documentação do produto

| Documento pedido no Documento de Visão | Onde está |
| :--- | :--- |
| Manual do Usuário | [docs/manual-do-usuario.md](manual-do-usuario.md) |
| Ajuda On-line | Tela **Perfil > Ajuda** e botão **?** nas telas (`src/features/help/helpContent.ts`) |
| Guia de Instalação e Configuração | [docs/guia-de-instalacao.md](guia-de-instalacao.md) |
| Arquivo Leia-me | [README.md](../README.md) (descrição, problemas conhecidos e versões) |

## Limitações conhecidas

* **Provador com IA:** usa uma GPU gratuita e compartilhada do Hugging Face (cota diária); pode haver fila
  ou indisponibilidade. Veste apenas peças de cima. Licença do modelo IDM-VTON não comercial.
* **Notificação semanal:** é local (agendada no aparelho); não funciona na versão web.
* **Looks da semana:** são recalculados ao abrir a tela; se o guarda-roupa mudar no meio da semana, os looks mudam.
