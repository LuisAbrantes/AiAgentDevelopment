/**
 * Janela da conversa do FinAgent: o trecho que segue para a IA a cada pergunta.
 * A mesma regra vale no navegador e no servidor (uma aba aberta antes de uma mudança pode mandar outro recorte).
 */
export type ChatTurn = { role: "user" | "assistant"; content: string };

/** Mensagens que seguem com a pergunta, contando com ela. */
export const MAX_TURNS = 20;
/** Tamanho máximo de cada mensagem que segue para a IA. */
export const MAX_CHARS = 8000;
/** Tamanho máximo de uma pergunta no campo do chat. */
export const MAX_QUESTION = 4000;

const CUT = "\n[mensagem encurtada]";

/**
 * As mensagens mais recentes, começando por uma da pessoa. Mensagens antigas longas são encurtadas, com aviso;
 * a última, que é a pergunta atual, nunca é cortada: quem recebe decide se aceita o tamanho.
 */
export function chatWindow(messages: ChatTurn[]): ChatTurn[] {
  const recent = messages.slice(-MAX_TURNS);
  const start = recent.findIndex((m) => m.role === "user");
  return (start < 0 ? [] : recent.slice(start)).map(({ role, content }, i, all) =>
    ({ role, content: i < all.length - 1 && content.length > MAX_CHARS ? content.slice(0, MAX_CHARS - CUT.length) + CUT : content }));
}
