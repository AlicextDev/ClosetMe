/** Giro, no sentido horário, que deixa a peça em pé na foto. */
export type PhotoRotation = 0 | 90 | 180 | 270;

/** Aceita só os giros conhecidos; qualquer outro valor vira 0 (não gira). */
export function normalizeRotation(value: unknown): PhotoRotation {
  const n = Number(value);
  return n === 90 || n === 180 || n === 270 ? n : 0;
}
