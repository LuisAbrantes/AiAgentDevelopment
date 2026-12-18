/**
 * Formato do código de negociação da B3: 4 caracteres (letras e dígitos, com ao menos uma letra) seguidos de
 * 1 ou 2 dígitos. A raiz pode ter dígito: B3SA3 (a própria B3), BDRs como M1TA34 e ETFs como B5P211.
 * Exigir 4 LETRAS deixava esses ativos de fora das cotações, da ficha e dos indicadores.
 */
const B3_TICKER = /^(?=[A-Z0-9]{0,3}[A-Z])[A-Z0-9]{4}\d{1,2}$/;
/** Igual, aceitando o "B" final dos fundos de balcão organizado (ex.: XXXX11B). */
const B3_TICKER_BALCAO = /^(?=[A-Z0-9]{0,3}[A-Z])[A-Z0-9]{4}\d{1,2}B?$/;

/** Espera o código já em maiúsculas e sem espaços. */
export const isB3Ticker = (t: string, opts?: { balcao?: boolean }) => (opts?.balcao ? B3_TICKER_BALCAO : B3_TICKER).test(t);
