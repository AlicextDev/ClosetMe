import type { Feather } from "@expo/vector-icons";
import type React from "react";

/**
 * Conteúdo da Ajuda On-line. Os mesmos tópicos aparecem no Manual do
 * Usuário (docs/manual-do-usuario.md), com mais detalhes.
 */
export type HelpTopicId =
  | "account"
  | "add-garment"
  | "wardrobe"
  | "looks"
  | "weekly"
  | "try-on"
  | "preferences"
  | "occasions"
  | "privacy";

export interface HelpTopic {
  id: HelpTopicId;
  title: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  /** Uma frase sobre para que serve. */
  summary: string;
  /** Passo a passo. */
  steps: string[];
  /** Dúvidas comuns e cuidados. */
  tips?: string[];
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "add-garment",
    title: "Cadastrar uma peça",
    icon: "plus-square",
    summary: "Guarde suas roupas no app para receber sugestões de looks.",
    steps: [
      "Na aba Guarda-roupa, toque no botão + no canto de cima.",
      "Toque em Câmera para fotografar a peça ou em Galeria para escolher uma foto.",
      "Aguarde alguns segundos: o app tira o fundo, ajusta a luz, deixa a peça em pé e sugere categoria, cor, estilo e estação.",
      "Confira o que foi preenchido e corrija se precisar. O tamanho é opcional.",
      "Toque em Salvar peça.",
    ],
    tips: [
      "Fotografe a peça esticada, sobre uma superfície lisa e com boa luz. Pode ser de qualquer lado: o app deixa a peça em pé sozinho.",
      "Enquadre a peça inteira: a foto não é recortada.",
      "Uma peça pode ter mais de um estilo (ex.: Casual e Elegante).",
      "Se a análise automática falhar, é só preencher os campos à mão.",
    ],
  },
  {
    id: "wardrobe",
    title: "Encontrar, editar e excluir peças",
    icon: "search",
    summary: "Ache rápido qualquer peça e mantenha o guarda-roupa em dia.",
    steps: [
      "Digite no campo Buscar pelo nome. Não precisa de acento nem de letra maiúscula.",
      "Toque no ícone de filtros para escolher categoria, cor, estilo ou estação.",
      "Toque numa peça para ver os detalhes.",
      "Nos detalhes, use o lápis para editar ou a lixeira para excluir.",
    ],
    tips: [
      "Dentro de um mesmo filtro, as opções somam (ex.: azul OU preta). Filtros diferentes se combinam (ex.: azul E inverno).",
      "Ao filtrar por uma estação, as peças de Todo ano também aparecem.",
      "Antes de excluir, o app avisa quantos looks salvos usam a peça; esses looks são apagados junto.",
    ],
  },
  {
    id: "looks",
    title: "Pedir uma sugestão de look",
    icon: "star",
    summary: "O app combina suas peças de acordo com a ocasião e o estilo.",
    steps: [
      "Abra a aba Looks.",
      "Em Para qual ocasião?, escolha Trabalho, Passeio, Estudo ou uma ocasião sua.",
      "Em Qual estilo?, escolha o estilo do look.",
      "Toque em Gerar look.",
      "Gostou? Toque em Salvar look. Seus looks salvos ficam no coração, no topo da aba Looks.",
    ],
    tips: [
      "Para montar um look, você precisa de um calçado e de uma peça de cima com uma de baixo (ou uma peça inteira), no estilo escolhido. Se faltar algo, o app avisa o quê.",
      "As cores e estilos das suas Preferências influenciam a escolha.",
      "Para excluir um look salvo, toque na lixeira do cartão. As peças continuam no guarda-roupa.",
    ],
  },
  {
    id: "weekly",
    title: "Looks da semana",
    icon: "calendar",
    summary: "Uma sugestão para cada dia, de segunda a domingo.",
    steps: [
      "Na aba Looks, toque em Looks da semana.",
      "Veja o look de cada dia: trabalho ou estudo nos dias úteis, passeio no fim de semana.",
      "Toque num dia para abrir o look e salvá-lo, se quiser.",
    ],
    tips: [
      "Os looks ficam iguais durante a semana e mudam toda segunda.",
      "O aviso de segunda às 9h pode ser ligado ou desligado em Perfil > Preferências.",
      "O aviso semanal não funciona na versão para navegador.",
    ],
  },
  {
    id: "try-on",
    title: "Provador virtual",
    icon: "user",
    summary: "Veja como as peças ficam em você antes de se vestir.",
    steps: [
      "Na aba Looks, toque em Provador virtual (ou em Provar este look numa sugestão).",
      "Na primeira vez, leia e aceite a autorização de uso da sua imagem.",
      "Escolha uma foto sua: de frente, com boa luz, corpo inteiro ou da cintura para cima.",
      "Com IA: escolha uma peça de cima e toque em Provar com IA. Aguarde cerca de 30 segundos; as etapas aparecem na tela. No resultado, arraste a alça para comparar com a foto original.",
      "Sem IA: marque as peças e arraste cada uma até o lugar certo. Faça pinça para mudar o tamanho e gire com dois dedos, ou toque na peça e use os botões de tamanho, giro e voltar ao lugar.",
    ],
    tips: [
      "O modo com IA veste só peças de cima e permite 5 provas por dia.",
      "O serviço de IA é gratuito e compartilhado; se estiver ocupado, tente mais tarde ou use o modo sem IA.",
      "Sua foto e o resultado não são guardados pelo ClosetMe.",
    ],
  },
  {
    id: "preferences",
    title: "Preferências",
    icon: "sliders",
    summary: "Conte ao app do que você gosta para receber sugestões melhores.",
    steps: [
      "Abra Perfil > Preferências.",
      "Marque seus estilos e cores favoritos e as cores que prefere evitar.",
      "Ligue ou desligue o aviso dos looks da semana.",
      "Toque em Salvar preferências.",
    ],
    tips: [
      "Uma cor não pode ser favorita e evitada ao mesmo tempo.",
      "Cores evitadas só entram num look quando não há outra opção.",
      "Aqui também dá para retirar a autorização de uso da imagem do provador.",
    ],
  },
  {
    id: "occasions",
    title: "Minhas ocasiões",
    icon: "bookmark",
    summary: "Crie ocasiões além de trabalho, passeio e estudo.",
    steps: [
      "Abra Perfil > Minhas ocasiões (ou toque em + Nova ocasião na aba Looks).",
      "Dê um nome, como Academia ou Festa, e escolha os estilos que combinam com ela.",
      "Toque em Criar ocasião. Ela passa a aparecer na aba Looks.",
    ],
    tips: [
      "Você pode ter até 20 ocasiões.",
      "Excluir uma ocasião não apaga os looks salvos com ela.",
    ],
  },
  {
    id: "account",
    title: "Conta e acesso",
    icon: "log-in",
    summary: "Criar conta, entrar, sair e excluir a conta.",
    steps: [
      "Para criar conta, toque em Criar conta e informe nome, e-mail e uma senha de 8 caracteres ou mais.",
      "Esqueceu a senha? Na tela de entrada, toque em Esqueci minha senha e siga o código enviado por e-mail.",
      "Se o app pedir, confirme o cadastro pelo link enviado ao seu e-mail.",
      "Para sair, vá em Perfil > Sair da conta.",
      "Para excluir a conta, vá em Perfil > Excluir conta e confirme com sua senha.",
    ],
    tips: [
      "A exclusão da conta apaga para sempre suas peças, fotos, looks, ocasiões e preferências.",
    ],
  },
  {
    id: "privacy",
    title: "Privacidade e segurança",
    icon: "shield",
    summary: "Como o ClosetMe cuida dos seus dados.",
    steps: [
      "Só você vê suas peças, fotos e looks.",
      "As fotos das peças ficam guardadas de forma privada.",
      "A foto pessoal do provador não é guardada e só é usada com a sua autorização.",
      "Você pode excluir a conta e todos os dados a qualquer momento.",
    ],
  },
];

export function getHelpTopic(id: string | undefined): HelpTopic | undefined {
  return HELP_TOPICS.find((t) => t.id === id);
}
