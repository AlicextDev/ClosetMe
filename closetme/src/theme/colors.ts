export const colors = {
  // Amarelo Manteiga (Ação principal e botões da Cher)
  primary: {
    default: "#FEE36E",
    pressed: "#F5D13B",
    subtle: "#FFF8D9",
  },
  // Lavanda Pastel (Identidade e fundos)
  secondary: {
    default: "#C7B8EA",
    pressed: "#B4A2DE",
    subtle: "#EDE5FD",
  },
  // Rosa Chiclete (Destaques, corações e badges)
  accent: {
    default: "#FF8EB3",
    pressed: "#E8759B",
    subtle: "#FFEBF2",
  },
  // Fundos e Superfícies
  background: "#EDE5FD", // Lavanda suave que descansa a vista
  surface: "#FDFBF7", // Creme marfim para cartões limpos
  surfaceAlt: "#F4EEFB", // Lavanda ultra claro para áreas secundárias

  // Linhas e Contornos
  line: "#DDD2F2",
  outline: "#C8BAE5",
  borderRetro: "#2B2B2B",

  // Cores da Moldura Xadrez Tartan (Amarelo & Creme da Cher)
  tartan: {
    base: "#FEE36E",
    whiteLine: "#FFFFFF",
    darkLine: "rgba(43, 43, 43, 0.12)",
  },

  // Tipografia (Grafite Carvão para leitura nítida e confortável)
  text: {
    primary: "#2B2B2B",
    secondary: "#5C5470",
    tertiary: "#8C82A6",
    inverse: "#2B2B2B", // Texto escuro no botão amarelo garante contraste perfeito
  },

  // Semânticas Pastéis
  semantic: {
    success: {
      text: "#1F7A4D",
      background: "#E1F5EC",
    },
    warning: {
      text: "#8A5A00",
      background: "#FFF3D6",
    },
    error: {
      text: "#B3261E",
      background: "#FDE7E5",
    },
  },

  // Gradiente Sutil com Brilho 3D dos Anos 90
  gradient: {
    primary: ["#FFF08A", "#FEE36E"] as const,
    accent: ["#FFB4D1", "#FF8EB3"] as const,
  },
} as const;
