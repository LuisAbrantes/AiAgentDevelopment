import { LiveTape } from "./LiveTape";
import { getLiveSnapshot } from "@/lib/live-snapshot";

/** Faixa de cotações ao vivo (BCB, Yahoo Finance, CoinGecko). Só mostra dados que vieram das fontes. */
export async function LiveTapeSection() {
  const snap = await getLiveSnapshot().catch(() => null);
  if (!snap || snap.tape.length === 0) return null;
  return (
    <div className="cotacoes" role="region" aria-label="Cotações e indicadores">
      <div className="container">
        <LiveTape initial={snap} />
        <p className="dim">Sincroniza com as fontes a cada 15 segundos. Câmbio e cripto em tempo real; ações e Ibovespa com o atraso de 15 minutos que a B3 exige para dados gratuitos.</p>
      </div>
    </div>
  );
}
