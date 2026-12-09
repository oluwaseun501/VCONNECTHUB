import { useState, useEffect } from "react";
import AdminSidebar from "./adminSidebar";
import AdminTopbar from "./adminTopbar";
import {
  Loader2, AlertCircle, CheckCircle2, Eye, EyeOff, Trash2,
  Search, History, Save, Smartphone, Wifi,
} from "lucide-react";
import adminApi from "./adminApi";
import NetworkLogo from "@/components/vtu/NetworkLogo";

const PRICING = "/api/admin/bill-pricing";
const CATALOG = "/api/admin/bill-catalog";

const naira = (n) =>
  n === null || n === undefined || Number.isNaN(Number(n))
    ? "—"
    : `₦${Number(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const errMsg = (e, fallback) => e?.response?.data?.message || fallback;

const showVal = (v) => {
  if (v === null || v === undefined) return "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};

const inputCls =
  "h-9 px-3 rounded-lg text-sm bg-muted border border-border text-foreground outline-none focus:border-violet-500 transition-colors";

/* ─────────────────────────── One data plan row ─────────────────────────── */
function PackageRow({ pkg, busy, onSetOverride, onRemoveOverride, onToggleHide }) {
  const [value, setValue] = useState(pkg.overridePrice ?? "");

  // Keep the box in sync after a save or refresh
  useEffect(() => {
    setValue(pkg.overridePrice ?? "");
  }, [pkg.overridePrice]);

  const isBusy = busy === `pkg:${pkg.code}`;
  const profitColor =
    pkg.profit === null ? "text-muted-foreground"
      : pkg.profit > 0 ? "text-emerald-400"
      : "text-amber-400";

  return (
    <div className={`px-3 py-3 rounded-xl space-y-2 ${pkg.hidden ? "bg-muted/20 opacity-70" : "bg-muted/40"}`}>
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={`text-sm font-medium ${pkg.hidden ? "line-through text-muted-foreground" : "text-foreground"}`}>
              {pkg.name}
            </p>
            {pkg.hidden && (
              <span className="text-[10px] px-1.5 py-0.5 rounded border bg-red-500/10 text-red-400 border-red-500/30 font-medium">
                Hidden
              </span>
            )}
            {pkg.overridden && (
              <span className="text-[10px] px-1.5 py-0.5 rounded border bg-violet-500/10 text-violet-400 border-violet-500/30 font-medium">
                Override
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5 break-all">{pkg.code}</p>
        </div>

        <div className="text-right text-xs leading-5">
          <p className="text-muted-foreground">Cost: <span className="text-foreground">{naira(pkg.cost)}</span></p>
          <p className="text-muted-foreground">Sells at: <span className="text-foreground font-semibold">{naira(pkg.price)}</span></p>
          <p className="text-muted-foreground">Profit: <span className={`font-semibold ${profitColor}`}>{naira(pkg.profit)}</span></p>
        </div>
      </div>

      {pkg.problem && (
        <p className="text-xs text-red-400 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {pkg.problem}
        </p>
      )}
      {pkg.overrideBelowCost && (
        <p className="text-xs text-amber-400 flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          Your override is below cost, so it was raised to cost ({naira(pkg.cost)}). You make no profit on this plan.
        </p>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <input
          type="number" min="0" step="0.01" value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Override price"
          className={`${inputCls} w-36`}
        />
        <button
          onClick={() => onSetOverride(pkg, value)}
          disabled={isBusy || value === ""}
          className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 text-xs font-medium transition-colors disabled:opacity-50"
        >
          {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          {pkg.overridden ? "Update" : "Set price"}
        </button>
        {pkg.overridden && (
          <button
            onClick={() => onRemoveOverride(pkg)}
            disabled={isBusy}
            title="Remove override (use the markup instead)"
            className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={() => onToggleHide(pkg)}
          disabled={isBusy}
          className={`ml-auto flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
            pkg.hidden
              ? "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400"
              : "bg-red-500/10 hover:bg-red-500/20 text-red-400"
          }`}
        >
          {pkg.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {pkg.hidden ? "Show" : "Hide"}
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────── The page ──────────────────────────────── */
export default function AdminBillPricing() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [error, setError]   = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy]     = useState(null);

  // Global settings
  const [pricing, setPricing]                 = useState(null);
  const [defaultMarkupInput, setDefaultInput] = useState("");
  const [cashbackInput, setCashbackInput]     = useState(""); // shown as a percent

  // Catalog
  const [tab, setTab]                 = useState("data"); // airtime | data | history
  const [providers, setProviders]     = useState([]);
  const [selected, setSelected]       = useState(null);   // provider code
  const [loadingProviders, setLoadingProviders] = useState(false);
  const [pkgData, setPkgData]         = useState(null);
  const [loadingPkgs, setLoadingPkgs] = useState(false);
  const [search, setSearch]           = useState("");
  const [markupInput, setMarkupInput] = useState("");

  // History
  const [logs, setLogs]               = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const provider = providers.find((p) => p.code === selected) || null;

  function applyPricing(p) {
    setPricing(p);
    setDefaultInput(String(p.defaultMarkup ?? 0));
    setCashbackInput(
      p.cashbackShare === null || p.cashbackShare === undefined
        ? ""
        : String(Math.round(p.cashbackShare * 10000) / 100)
    );
  }

  async function loadPricing() {
    try {
      const { data } = await adminApi.get(PRICING);
      applyPricing(data);
    } catch (e) {
      setError(errMsg(e, "Could not load pricing settings."));
    }
  }

  async function loadProviders(type) {
    setLoadingProviders(true);
    try {
      const { data } = await adminApi.get(`${CATALOG}/providers/${type}`);
      setProviders(data);
      setSelected((prev) => (data.some((p) => p.code === prev) ? prev : data[0]?.code ?? null));
    } catch (e) {
      setProviders([]);
      setError(errMsg(e, "Could not load networks from the provider."));
    } finally {
      setLoadingProviders(false);
    }
  }

  async function loadPackages(code) {
    setLoadingPkgs(true);
    try {
      const { data } = await adminApi.get(`${CATALOG}/packages/${encodeURIComponent(code)}`);
      setPkgData(data);
    } catch (e) {
      setPkgData(null);
      setError(errMsg(e, "Could not load plans from the provider."));
    } finally {
      setLoadingPkgs(false);
    }
  }

  async function loadLogs() {
    setLoadingLogs(true);
    try {
      const { data } = await adminApi.get(`${PRICING}/logs`);
      setLogs(data ?? []);
    } catch (e) {
      setError(errMsg(e, "Could not load the change history."));
    } finally {
      setLoadingLogs(false);
    }
  }

  // First load
  useEffect(() => { loadPricing(); }, []);

  // Tab change
  useEffect(() => {
    setError(""); setNotice(""); setSearch("");
    if (tab === "history") { loadLogs(); return; }
    setProviders([]); setSelected(null); setPkgData(null);
    loadProviders(tab);
  }, [tab]);

  // Selected network change (data only has plans)
  useEffect(() => {
    setPkgData(null);
    if (tab === "data" && selected) loadPackages(selected);
  }, [selected, tab]);

  // Fill the network-markup box when the network changes
  useEffect(() => {
    setMarkupInput(provider?.networkMarkup ?? "");
  }, [selected, providers]);

  // Re-read everything after a change
  async function refreshCatalog() {
    await loadProviders(tab);
    if (tab === "data" && selected) await loadPackages(selected);
  }

  // One wrapper for every save: busy flag, error message, refresh
  async function run(key, fn, okMsg) {
    setBusy(key); setError(""); setNotice("");
    try {
      const res = await fn();
      if (res?.data && res.data.defaultMarkup !== undefined) applyPricing(res.data);
      await refreshCatalog();
      if (okMsg) setNotice(okMsg);
    } catch (e) {
      setError(errMsg(e, "Something went wrong. Please try again."));
    } finally {
      setBusy(null);
    }
  }

  /* ── Global settings ── */
  const saveDefaultMarkup = () => {
    if (defaultMarkupInput === "") return setError("Enter a default markup (0 or more).");
    run("default", () => adminApi.put(`${PRICING}/default-markup`, { value: defaultMarkupInput }), "Default markup saved.");
  };

  const saveCashback = () => {
    let value = null;
    if (cashbackInput !== "") {
      const pct = Number(cashbackInput);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) return setError("Cashback must be between 0 and 100 percent.");
      value = pct / 100;
    }
    run("cashback", () => adminApi.put(`${PRICING}/cashback-share`, { value }), "Cashback share saved.");
  };

  /* ── Network ── */
  const saveNetworkMarkup = () => {
    if (markupInput === "") return setError("Enter a markup (0 or more), or use Remove.");
    run("network", () => adminApi.put(`${PRICING}/network-markup`, { providerCode: selected, value: markupInput }), "Network markup saved.");
  };

  const removeNetworkMarkup = () =>
    run("network", () => adminApi.delete(`${PRICING}/network-markup/${encodeURIComponent(selected)}`), "Network markup removed.");

  const toggleProvider = () =>
    run("hide-provider", () => adminApi.put(`${PRICING}/hidden-providers`, { providerCode: selected, hidden: !provider.hidden }),
      provider.hidden ? "Network is visible to users again." : "Network hidden from users.");

  /* ── Plans ── */
  const setOverride = (pkg, price) => {
    const n = Number(price);
    if (!Number.isFinite(n) || n <= 0) return setError("Enter a price above 0.");
    run(`pkg:${pkg.code}`, () => adminApi.put(`${PRICING}/plan-override`, {
      providerCode: selected, packageCode: pkg.code, packageName: pkg.name, price: n,
    }), `Price saved for ${pkg.name}.`);
  };

  const removeOverride = (pkg) =>
    run(`pkg:${pkg.code}`, () => adminApi.delete(`${PRICING}/plan-override`, {
      params: { providerCode: selected, packageCode: pkg.code },
    }), `Override removed for ${pkg.name}.`);

  const togglePackage = (pkg) =>
    run(`pkg:${pkg.code}`, () => adminApi.put(`${PRICING}/hidden-packages`, {
      providerCode: selected, packageCode: pkg.code, hidden: !pkg.hidden,
    }), pkg.hidden ? `${pkg.name} is visible again.` : `${pkg.name} hidden from users.`);

  const packages = (pkgData?.packages ?? []).filter((p) => {
    const q = search.trim().toLowerCase();
    return !q || p.name?.toLowerCase().includes(q) || p.code?.toLowerCase().includes(q);
  });

  const tabBtn = (id, label, Icon) => (
    <button
      onClick={() => setTab(id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors ${
        tab === id
          ? "bg-violet-500/10 text-violet-400 border-violet-500/30"
          : "bg-muted/40 text-muted-foreground border-border hover:bg-muted"
      }`}
    >
      <Icon className="w-4 h-4" /> {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-background flex">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        <AdminTopbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 p-6 space-y-6 overflow-auto">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Airtime &amp; Data Pricing</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Control what users pay for data plans, which networks and plans they can see, and the cashback they earn.
              Prices can never go below the provider's cost.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </div>
          )}
          {notice && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> {notice}
            </div>
          )}

          {/* Global settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Default data markup</p>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">₦</span>
                <input type="number" min="0" step="0.01" value={defaultMarkupInput}
                  onChange={(e) => setDefaultInput(e.target.value)} className={`${inputCls} w-32`} />
                <button onClick={saveDefaultMarkup} disabled={busy === "default" || !pricing}
                  className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium transition-colors disabled:opacity-60">
                  {busy === "default" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Added to the provider's cost for every data plan that has no network markup or plan price.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-4 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cashback share</p>
              <div className="flex items-center gap-2">
                <input type="number" min="0" max="100" step="1" value={cashbackInput}
                  onChange={(e) => setCashbackInput(e.target.value)} placeholder="Default"
                  className={`${inputCls} w-32`} />
                <span className="text-sm text-muted-foreground">%</span>
                <button onClick={saveCashback} disabled={busy === "cashback" || !pricing}
                  className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium transition-colors disabled:opacity-60">
                  {busy === "cashback" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Share of your profit paid back to users. Leave empty to use the server default.
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-2 flex-wrap">
            {tabBtn("data", "Data", Wifi)}
            {tabBtn("airtime", "Airtime", Smartphone)}
            {tabBtn("history", "Change history", History)}
          </div>

          {/* ───────────── History ───────────── */}
          {tab === "history" && (
            <div className="glass-card rounded-2xl p-4 space-y-2">
              {loadingLogs ? (
                <div className="flex items-center justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-violet-400" /></div>
              ) : logs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No changes recorded yet.</p>
              ) : (
                logs.map((l) => (
                  <div key={l._id} className="px-3 py-2.5 rounded-xl bg-muted/40 space-y-0.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-sm font-medium text-foreground capitalize">{l.action.replace(/_/g, " ")}</p>
                      <p className="text-[11px] text-muted-foreground">{new Date(l.createdAt).toLocaleString()}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">by {l.adminEmail || "unknown"}</p>
                    <p className="text-xs text-muted-foreground break-all">
                      <span className="text-red-400">{showVal(l.before)}</span>
                      {" → "}
                      <span className="text-emerald-400">{showVal(l.after)}</span>
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ───────────── Airtime / Data ───────────── */}
          {tab !== "history" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Networks */}
              <div className="lg:col-span-4 glass-card rounded-2xl p-4 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Networks</p>
                {loadingProviders ? (
                  <div className="flex items-center justify-center py-8"><Loader2 className="w-4 h-4 animate-spin text-violet-400" /></div>
                ) : providers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No networks found.</p>
                ) : (
                  <div className="space-y-1.5">
                    {providers.map((p) => (
                      <button key={p.code} onClick={() => setSelected(p.code)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                          selected === p.code ? "bg-violet-500/10 border border-violet-500/30" : "bg-muted/40 hover:bg-muted border border-transparent"
                        } ${p.hidden ? "opacity-60" : ""}`}>
                        <NetworkLogo name={p.name} size={32} variant={tab === "data" ? "data" : ""} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{p.code}</p>
                        </div>
                        {p.hidden && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded border bg-red-500/10 text-red-400 border-red-500/30 font-medium">Hidden</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Network detail */}
              <div className="lg:col-span-8 space-y-4">
                {!provider ? (
                  <div className="glass-card rounded-2xl p-8 text-center text-sm text-muted-foreground">Select a network.</div>
                ) : (
                  <>
                    <div className="glass-card rounded-2xl p-4 space-y-4">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-3">
                          <NetworkLogo name={provider.name} size={40} variant={tab === "data" ? "data" : ""} />
                          <div>
                            <p className="font-semibold text-foreground">{provider.name}</p>
                            {tab === "airtime" && (
                              <p className="text-xs text-muted-foreground">Limits: {naira(provider.min)} – {naira(provider.max)}</p>
                            )}
                          </div>
                        </div>
                        <button onClick={toggleProvider} disabled={busy === "hide-provider"}
                          className={`flex items-center gap-1.5 px-3 h-9 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 ${
                            provider.hidden
                              ? "bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400"
                              : "bg-red-500/10 hover:bg-red-500/20 text-red-400"
                          }`}>
                          {busy === "hide-provider" ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            : provider.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          {provider.hidden ? "Show network" : "Hide network"}
                        </button>
                      </div>

                      {tab === "airtime" ? (
                        <p className="text-xs text-muted-foreground">
                          Airtime is sold at face value, so markups and plan prices do not apply here.
                          You earn from the provider's commission, and cashback is paid out of that.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Network markup</p>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm text-muted-foreground">₦</span>
                            <input type="number" min="0" step="0.01" value={markupInput}
                              onChange={(e) => setMarkupInput(e.target.value)} placeholder="Use default"
                              className={`${inputCls} w-32`} />
                            <button onClick={saveNetworkMarkup} disabled={busy === "network"}
                              className="flex items-center gap-1.5 px-3 h-9 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-medium transition-colors disabled:opacity-60">
                              {busy === "network" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
                            </button>
                            {provider.networkMarkup !== null && (
                              <button onClick={removeNetworkMarkup} disabled={busy === "network"}
                                className="px-3 h-9 rounded-lg border border-border text-muted-foreground hover:bg-muted text-xs font-medium transition-colors disabled:opacity-50">
                                Remove
                              </button>
                            )}
                          </div>
                          {pkgData && (
                            <p className="text-xs text-muted-foreground">
                              Currently adding <span className="text-foreground font-semibold">{naira(pkgData.appliedMarkup)}</span> to
                              each plan on this network
                              {pkgData.networkMarkup === null ? " (the default markup)." : "."}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Data plans */}
                    {tab === "data" && (
                      <div className="glass-card rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Plans {pkgData ? `(${pkgData.packages.length})` : ""}
                          </p>
                          <div className="relative">
                            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search plans…"
                              className="h-8 pl-8 pr-3 rounded-lg text-xs bg-muted border border-border text-foreground outline-none focus:border-violet-500 w-44" />
                          </div>
                        </div>

                        {loadingPkgs ? (
                          <div className="flex items-center justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-violet-400" /></div>
                        ) : packages.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-8">No plans found.</p>
                        ) : (
                          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                            {packages.map((p) => (
                              <PackageRow key={p.code} pkg={p} busy={busy}
                                onSetOverride={setOverride} onRemoveOverride={removeOverride} onToggleHide={togglePackage} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}