import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Wifi, CheckCircle2, X, ChevronRight, Loader2, Search, AlertCircle, Sparkles } from "lucide-react";
import api from "@/lib/axios";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import WalletCard from "@/components/vtu/WalletCard";
import ServiceHeader from "@/components/vtu/ServiceHeader";
import ProviderTiles from "@/components/vtu/ProviderTiles";
import PurchaseSheet from "@/components/vtu/PurchaseSheet";
import CheapestSheet from "@/components/vtu/CheapestSheet";
import { PHONE_RE, cleanPhone, fmtNaira, decoratePlan, DURATION_LABELS } from "@/lib/vtu";

const TAB_ORDER = ["daily", "weekly", "monthly", "other"];

export default function BillsData() {
  // Links like /bills/data?cheapest=1  or  ?provider=CODE&plan=CODE
  const params = useMemo(() => new URLSearchParams(window.location.search), []);

  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [providerCode, setProviderCode] = useState("");
  const [packages, setPackages] = useState({}); // code -> decorated plans
  const [pkgLoading, setPkgLoading] = useState(false);
  const [pkgError, setPkgError] = useState("");

  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [planCode, setPlanCode] = useState("");
  const [phone, setPhone] = useState("");

  const [sheetOpen, setSheetOpen] = useState(false);
  const [cheapestOpen, setCheapestOpen] = useState(!!params.get("cheapest"));

  const cache = useRef(new Map()); // code -> Promise of plans (so each network is fetched once)
  const pendingPlan = useRef(params.get("plan") || "");

  /* ── Networks ── */
  const loadProviders = () => {
    setLoading(true);
    setLoadError("");
    api
      .get("/api/bills/providers/data")
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setProviders(list);
        const wanted = params.get("provider");
        if (wanted && list.some((p) => p.code === wanted)) setProviderCode(wanted);
      })
      .catch(() => setLoadError("Could not load networks."))
      .finally(() => setLoading(false));
  };
  useEffect(loadProviders, []);

  /* ── Plans (cached per network) ── */
  const loadPackages = useCallback((code) => {
    if (!cache.current.has(code)) {
      const request = api
        .get(`/api/bills/packages/${code}`)
        .then(({ data }) => (Array.isArray(data) ? data.map(decoratePlan) : []))
        .catch((err) => {
          cache.current.delete(code); // let a retry fetch again
          throw err;
        });
      cache.current.set(code, request);
    }
    return cache.current.get(code);
  }, []);

  useEffect(() => {
    if (!providerCode) return undefined;
    let cancelled = false;
    setPkgLoading(true);
    setPkgError("");
    loadPackages(providerCode)
      .then((plans) => {
        if (cancelled) return;
        setPackages((prev) => ({ ...prev, [providerCode]: plans }));
        if (pendingPlan.current && plans.some((p) => p.code === pendingPlan.current)) {
          setPlanCode(pendingPlan.current);
        }
        pendingPlan.current = "";
      })
      .catch(() => !cancelled && setPkgError("Could not load plans for this network."))
      .finally(() => !cancelled && setPkgLoading(false));
    return () => {
      cancelled = true;
    };
  }, [providerCode, loadPackages]);

  const provider = providers.find((p) => p.code === providerCode) ?? null;
  const plans = packages[providerCode] ?? [];

  const chooseProvider = (code) => {
    if (code === providerCode) return;
    setProviderCode(code);
    setPlanCode("");
    setTab("all");
    setSearch("");
  };

  const pickFromCheapest = (code, plan) => {
    pendingPlan.current = plan;
    if (code === providerCode) {
      setPlanCode(plan);
    } else {
      setProviderCode(code);
      setPlanCode("");
      setTab("all");
      setSearch("");
    }
  };

  /* ── Tabs + search ── */
  const tabs = useMemo(() => {
    const present = TAB_ORDER.filter((d) => plans.some((p) => p.duration === d));
    return present.length > 1 ? ["all", ...present] : [];
  }, [plans]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans
      .filter((p) => tab === "all" || p.duration === tab)
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .sort((a, b) => (a.sizeMB ?? Infinity) - (b.sizeMB ?? Infinity) || a.price - b.price);
  }, [plans, tab, search]);

  const plan = plans.find((p) => p.code === planCode) ?? null;
  const phoneValid = PHONE_RE.test(phone);
  const canBuy = provider && plan && phoneValid;

  // Server said the price changed: update it so the user reviews the new one
  const updatePrice = (price) => {
    setPackages((prev) => ({
      ...prev,
      [providerCode]: (prev[providerCode] ?? []).map((p) => (p.code === planCode ? { ...p, price } : p)),
    }));
    cache.current.delete(providerCode); // next visit loads fresh prices
  };

  const submit = (pin) =>
    api
      .post(
        "/api/bills/data",
        { providerCode, packageCode: plan.code, recipient: phone, expectedPrice: plan.price },
        { headers: { "x-transaction-pin": pin } },
      )
      .then((res) => res.data);

  const reset = () => {
    setPhone("");
    setPlanCode("");
  };

  return (
    <DashboardLayout>
      <div className="max-w-xl mx-auto pb-28">
        <ServiceHeader
          title="Buy data"
          subtitle={provider ? provider.name : "Choose a network to continue"}
          icon={Wifi}
        />

        <div className="space-y-6">
          <WalletCard compact />

          <section>
            <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-3">
              Network
            </h2>
            <ProviderTiles
              providers={providers}
              selected={providerCode}
              onSelect={chooseProvider}
              loading={loading}
              error={loadError}
              onRetry={loadProviders}
            />
          </section>

          {provider && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              <section>
                <label
                  htmlFor="data-phone"
                  className="block text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-2"
                >
                  Phone number
                </label>
                <div className="relative">
                  <input
                    id="data-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(cleanPhone(e.target.value))}
                    placeholder="08012345678"
                    className={`w-full h-12 pl-4 pr-12 rounded-xl bg-muted/50 border text-base text-foreground
                      placeholder:text-muted-foreground outline-none transition-all
                      ${
                        phone && !phoneValid
                          ? "border-red-500/50 focus:border-red-500"
                          : "border-border focus:border-primary"
                      }`}
                  />
                  {phone && (
                    <button
                      type="button"
                      onClick={() => setPhone("")}
                      aria-label="Clear number"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                {phoneValid && (
                  <p className="flex items-center gap-1.5 text-xs text-emerald-500 mt-2">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Number looks good
                  </p>
                )}
                {phone && !phoneValid && phone.length >= 11 && (
                  <p className="text-xs text-red-500 mt-2">Enter a valid Nigerian phone number</p>
                )}
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <span className="w-1 h-5 rounded-full bg-primary" />
                    Choose a plan
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCheapestOpen(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-primary/15 text-primary hover:bg-primary/25 transition-colors"
                    >
                      <Sparkles className="w-3 h-3" /> Find cheapest
                    </button>
                    {!pkgLoading && plans.length > 0 && (
                      <span className="text-xs text-muted-foreground">{plans.length} plans</span>
                    )}
                  </div>
                </div>

                {pkgLoading ? (
                  <div className="flex flex-col items-center gap-2 py-12 rounded-2xl border border-border">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Loading plans…</p>
                  </div>
                ) : pkgError ? (
                  <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-red-500/10 border border-red-500/20 text-sm text-red-500">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" /> {pkgError}
                  </div>
                ) : plans.length === 0 ? (
                  <div className="py-10 text-center text-sm text-muted-foreground rounded-2xl border border-border">
                    No plans available for this network right now.
                  </div>
                ) : (
                  <>
                    {tabs.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto hide-scrollbar -mx-1 px-1">
                        {tabs.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTab(t)}
                            className={`px-4 py-2 rounded-full border text-xs font-semibold whitespace-nowrap transition-all ${
                              tab === t
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-muted/50 text-muted-foreground border-border hover:text-foreground"
                            }`}
                          >
                            {t === "all" ? "All" : DURATION_LABELS[t]}
                          </button>
                        ))}
                      </div>
                    )}

                    {plans.length > 12 && (
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search plans, e.g. 2GB"
                          className="w-full h-10 pl-9 pr-3 rounded-xl bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-all"
                        />
                      </div>
                    )}

                    {visible.length === 0 ? (
                      <div className="py-8 text-center text-sm text-muted-foreground rounded-2xl border border-border">
                        No plans match.
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        {visible.map((p) => {
                          const active = p.code === planCode;
                          return (
                            <button
                              key={p.code}
                              type="button"
                              onClick={() => setPlanCode(p.code)}
                              aria-pressed={active}
                              className={`relative text-left rounded-2xl border p-4 transition-all ${
                                active
                                  ? "border-primary bg-primary/10 shadow-[0_0_0_3px_hsl(var(--primary)/0.15)]"
                                  : "border-border bg-card hover:border-primary/40"
                              }`}
                            >
                              {active && (
                                <CheckCircle2 className="absolute right-3 top-3 w-4 h-4 text-primary" />
                              )}
                              <div className="text-lg font-bold text-foreground leading-tight pr-5">
                                {p.sizeLabel ?? p.name}
                              </div>
                              <div className="text-xs text-muted-foreground mt-0.5 min-h-4">
                                {p.sizeLabel ? (p.validity ?? "") : ""}
                              </div>
                              <div className="text-sm font-bold text-primary mt-2">{fmtNaira(p.price)}</div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </section>
            </motion.div>
          )}
        </div>

        {/* Sticky buy bar */}
        <div className="sticky bottom-3 z-20 mt-8">
          <button
            type="button"
            disabled={!canBuy}
            onClick={() => setSheetOpen(true)}
            className="w-full h-14 rounded-2xl bg-gradient-primary text-white text-sm font-bold
              flex items-center justify-center gap-2 shadow-xl shadow-primary/25
              hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {plan ? `Buy ${plan.sizeLabel ?? plan.name} · ${fmtNaira(plan.price)}` : "Continue"}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <PurchaseSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        rows={[
          { label: "Service", value: "Data bundle" },
          { label: "Network", value: provider?.name ?? "—" },
          { label: "Plan", value: plan?.name ?? "—" },
          { label: "Phone number", value: phone },
        ]}
        total={plan?.price ?? 0}
        onSubmit={submit}
        onPriceChange={updatePrice}
        onDone={reset}
      />

      <CheapestSheet
        open={cheapestOpen}
        onClose={() => setCheapestOpen(false)}
        providers={providers}
        loadPackages={loadPackages}
        onPick={pickFromCheapest}
      />
    </DashboardLayout>
  );
}