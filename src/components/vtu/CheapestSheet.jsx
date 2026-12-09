import { useEffect, useMemo, useState } from "react";
import { Loader2, AlertCircle, Sparkles } from "lucide-react";
import Sheet from "@/components/vtu/Sheet";
import NetworkLogo from "@/components/vtu/NetworkLogo";
import { fmtNaira } from "@/lib/vtu";

/*
  "Find cheapest": pick a data size, see the same size on every network,
  lowest price first. Tap one to jump straight to it.

  Props
    providers      [{ name, code }]
    loadPackages   (code) => Promise<decorated plans>   (the page caches these)
    onPick         (providerCode, planCode) => void
*/
export default function CheapestSheet({ open, onClose, providers, loadPackages, onPick }) {
  const [loading, setLoading] = useState(false);
  const [failedCount, setFailedCount] = useState(0);
  const [all, setAll] = useState([]); // [{ ...plan, provider }]
  const [sizeKey, setSizeKey] = useState(null);

  useEffect(() => {
    if (!open || providers.length === 0) return undefined;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setFailedCount(0);
      const settled = await Promise.allSettled(
        providers.map((p) => loadPackages(p.code).then((plans) => ({ p, plans }))),
      );
      if (cancelled) return;

      const rows = [];
      let failed = 0;
      settled.forEach((s) => {
        if (s.status === "fulfilled") {
          s.value.plans.forEach((plan) => {
            if (plan.sizeMB != null) rows.push({ ...plan, provider: s.value.p });
          });
        } else {
          failed += 1;
        }
      });
      setAll(rows);
      setFailedCount(failed);
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [open, providers]);

  // Distinct sizes, smallest first
  const sizes = useMemo(() => {
    const map = new Map();
    all.forEach((r) => {
      const key = Math.round(r.sizeMB);
      if (!map.has(key)) map.set(key, r.sizeLabel);
    });
    return [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([key, label]) => ({ key, label }));
  }, [all]);

  // Start on the first size more than one network sells, otherwise the first size
  useEffect(() => {
    if (sizes.length === 0) {
      setSizeKey(null);
      return;
    }
    if (sizeKey != null && sizes.some((s) => s.key === sizeKey)) return;
    const shared = sizes.find(
      (s) =>
        new Set(all.filter((r) => Math.round(r.sizeMB) === s.key).map((r) => r.provider.code)).size > 1,
    );
    setSizeKey((shared ?? sizes[0]).key);
  }, [sizes]);

  const rows = useMemo(
    () =>
      all
        .filter((r) => Math.round(r.sizeMB) === sizeKey)
        .sort((a, b) => a.price - b.price),
    [all, sizeKey],
  );
  const lowest = rows.length ? rows[0].price : null;

  return (
    <Sheet open={open} onClose={onClose} title="Find cheapest data">
      <div className="p-5 space-y-4">
        {loading ? (
          <div className="flex flex-col items-center gap-2 py-12">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Comparing networks…</p>
          </div>
        ) : sizes.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No plans to compare right now.
          </div>
        ) : (
          <>
            <div>
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-2">
                Data size
              </p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSizeKey(s.key)}
                    className={`px-3.5 py-2 rounded-full border text-xs font-semibold transition-all ${
                      sizeKey === s.key
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted/50 text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border divide-y divide-border/60 overflow-hidden">
              {rows.map((r) => (
                <button
                  key={`${r.provider.code}-${r.code}`}
                  type="button"
                  onClick={() => {
                    onPick(r.provider.code, r.code);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-primary/5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <NetworkLogo name={r.provider.name} size={36} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground truncate">
                        {r.provider.name}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {r.sizeLabel}
                        {r.validity ? ` · ${r.validity}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-sm font-bold text-foreground">{fmtNaira(r.price)}</div>
                    {r.price === lowest && rows.length > 1 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                        <Sparkles className="w-3 h-3" /> Cheapest
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <p className="text-[11px] text-muted-foreground leading-snug">
              Same data size, but plans can last different lengths of time. Check the validity before you pick.
            </p>
          </>
        )}

        {failedCount > 0 && !loading && (
          <div className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
            <span>
              {failedCount} {failedCount === 1 ? "network" : "networks"} could not be loaded, so they are not in this list.
            </span>
          </div>
        )}
      </div>
    </Sheet>
  );
}