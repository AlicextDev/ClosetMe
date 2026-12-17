/**
 * Tokens de movimento: todas as animações do app usam estes valores, para
 * terem o mesmo ritmo. Animações curtas (até 350 ms) mantêm o app ágil.
 *
 * As animações do Reanimated respeitam a opção "reduzir movimento" do
 * sistema (ReduceMotion.System é o padrão): com ela ligada, vão direto ao fim.
 */
export const motion = {
  duration: {
    /** Resposta imediata ao toque (afundar o botão). */
    instant: 90,
    fast: 150,
    base: 250,
    slow: 350,
  },
  spring: {
    /** Volta do botão depois do toque: firme, com um leve quique. */
    press: { damping: 14, stiffness: 420, mass: 0.6 },
    /** Elementos que "saltam" (coração, chip selecionado). */
    bouncy: { damping: 11, stiffness: 260, mass: 0.7 },
    /** Entradas e mudanças de layout, sem quique perceptível. */
    gentle: { damping: 20, stiffness: 180, mass: 0.9 },
  },
  /** Atraso entre itens de uma lista que entram em cascata. */
  stagger: 45,
  /** Itens além deste índice entram sem atraso extra. */
  maxStaggerItems: 10,
} as const;

/** Atraso de entrada do item `index` de uma lista em cascata. */
export function staggerDelay(index: number): number {
  return Math.min(index, motion.maxStaggerItems) * motion.stagger;
}
