import { AlertCircle, RefreshCw } from "lucide-react";
import NetworkLogo from "@/components/vtu/NetworkLogo";

/* Grid of network tiles (MTN, MTN AWUF, Airtel, Glo, 9mobile ...).
   Whatever the backend returns is listed, so new variants show up on their own. */
export default function ProviderTiles({ providers, selected, onSelect, loading, error, onRetry }) {
  if (loading) {
    return (
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl border border-border bg-muted/40 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/20">
        <div className="flex items-center gap-2 text-sm text-red-500">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:underline"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  if (providers.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground rounded-2xl border border-border">
        No networks are available right now.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
      {providers.map((p) => {
        const active = selected === p.code;
        return (
          <button
            key={p.code}
            type="button"
            onClick={() => onSelect(p.code)}
            aria-pressed={active}
            className={`relative flex flex-col items-center gap-2.5 rounded-2xl border px-2 py-4 transition-all
              ${
                active
                  ? "border-primary bg-primary/10 shadow-[0_0_0_3px_hsl(var(--primary)/0.15)]"
                  : "border-border bg-card hover:border-primary/40 hover:-translate-y-0.5"
              }`}
          >
            <NetworkLogo name={p.name} size={48} />
            <span className="text-xs font-semibold text-foreground text-center leading-tight">
              {p.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}