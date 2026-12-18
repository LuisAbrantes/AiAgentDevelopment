/**
 * Destino interno seguro para o redirecionamento depois do login (parâmetro `next`).
 *
 * Conferir só "começa com / e não com //" não basta: o parser de URL (WHATWG) trata "\" como "/" e descarta
 * TAB, CR e LF. Assim "/\site.com" e "/<TAB>/site.com" passam nessa conferência e viram "//site.com", que é
 * outro site. Aqui o caminho é resolvido contra uma origem fictícia e só vale se continuar nela.
 *
 * Devolve o texto original (sem normalizar): devolver o caminho já resolvido reabriria o problema, porque
 * "/.//site.com" resolve para o caminho "//site.com", que relido como destino é outro site.
 */
const BASE = "https://interno.invalid";

export function safeNextPath(raw: string | null | undefined, fallback = "/conta"): string {
  if (typeof raw !== "string" || raw[0] !== "/" || raw[1] === "/") return fallback;
  // Barra invertida e caracteres de controle nunca aparecem num caminho legítimo do site
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return fallback;
  try {
    const u = new URL(raw, BASE);
    if (u.origin !== BASE || u.pathname.startsWith("//")) return fallback;
    return raw;
  } catch {
    return fallback;
  }
}
