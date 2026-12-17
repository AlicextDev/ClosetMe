/**
 * Medições de desempenho (RNF04: abertura em até 2 s; RNF09: provador em
 * até 30 s). Os resultados aparecem no terminal do Expo (console) e podem
 * ser lidos com getPerformanceReport().
 *
 * Este módulo é importado primeiro no layout raiz, então JS_START marca o
 * momento em que o código do app começou a rodar. O tempo nativo antes disso
 * (abrir o processo e carregar o bundle) é medido à parte: veja
 * docs/desempenho.md.
 */
const JS_START = Date.now();

export const STARTUP_TARGET_MS = 2000;
export const TRY_ON_TARGET_MS = 30_000;

interface Measurement {
  label: string;
  ms: number;
  targetMs?: number;
}

const measurements: Measurement[] = [];
let startupRecorded = false;

function record(m: Measurement) {
  measurements.push(m);
  const target = m.targetMs
    ? ` (meta: ${m.targetMs} ms, ${m.ms <= m.targetMs ? "dentro" : "ACIMA"})`
    : "";
  console.info(`[ClosetMe][desempenho] ${m.label}: ${m.ms} ms${target}`);
}

/**
 * Marca a primeira tela útil (login ou guarda-roupa carregado). Só a primeira
 * chamada conta.
 */
export function markStartupComplete(screen: string) {
  if (startupRecorded) return;
  startupRecorded = true;
  record({
    label: `Abertura até ${screen}`,
    ms: Date.now() - JS_START,
    targetMs: STARTUP_TARGET_MS,
  });
}

/** Mede uma operação assíncrona e devolve o resultado e o tempo gasto. */
export async function measureAsync<T>(
  label: string,
  operation: () => Promise<T>,
  targetMs?: number,
): Promise<{ result: T; ms: number }> {
  const start = Date.now();
  try {
    const result = await operation();
    const ms = Date.now() - start;
    record({ label, ms, targetMs });
    return { result, ms };
  } catch (err) {
    record({ label: `${label} (falhou)`, ms: Date.now() - start, targetMs });
    throw err;
  }
}

/** Todas as medições desta sessão do app. */
export function getPerformanceReport(): readonly Measurement[] {
  return measurements;
}
