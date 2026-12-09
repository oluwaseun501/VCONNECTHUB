import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Smartphone, CheckCircle2, X, ChevronRight } from "lucide-react";
import api from "@/lib/axios";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import WalletCard from "@/components/vtu/WalletCard";
import ServiceHeader from "@/components/vtu/ServiceHeader";
import ProviderTiles from "@/components/vtu/ProviderTiles";
import PurchaseSheet from "@/components/vtu/PurchaseSheet";
import { PHONE_RE, cleanPhone, fmtNaira } from "@/lib/vtu";

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000, 5000];

export default function BillsAirtime() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [providerCode, setProviderCode] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadProviders = () => {
    setLoading(true);
    setLoadError("");
    api
      .get("/api/bills/providers/airtime")
      .then(({ data }) => setProviders(Array.isArray(data) ? data : []))
      .catch(() => setLoadError("Could not load networks."))
      .finally(() => setLoading(false));
  };

  useEffect(loadProviders, []);

  const provider = useMemo(
    () => providers.find((p) => p.code === providerCode) ?? null,
    [providers, providerCode],
  );

  // Same limits the server enforces
  const min = Math.max(50, Number(provider?.min) || 50);
  const max = Number(provider?.max) || 50000;

  const amt = Number(amount);
  const phoneValid = PHONE_RE.test(phone);
  const amountValid = Number.isInteger(amt) && amt >= min && amt <= max;
  const amountError =
    amount && !amountValid
      ? !Number.isInteger(amt)
        ? "Enter a whole amount in naira"
        : `Amount must be between ${fmtNaira(min)} and ${fmtNaira(max)}`
      : "";
  const canBuy = provider && phoneValid && amountValid;

  const reset = () => {
    setPhone("");
    setAmount("");
  };

  const submit = (pin) =>
    api
      .post(
        "/api/bills/airtime",
        { providerCode, recipient: phone, amount: amt },
        { headers: { "x-transaction-pin": pin } },
      )
      .then((res) => res.data);

  return (
    <DashboardLayout>
      <div className="max-w-xl mx-auto pb-28">
        <ServiceHeader
          title="Airtime top-up"
          subtitle={provider ? provider.name : "Choose a network to continue"}
          icon={Smartphone}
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
              onSelect={setProviderCode}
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
                  htmlFor="airtime-phone"
                  className="block text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-2"
                >
                  Phone number
                </label>
                <div className="relative">
                  <input
                    id="airtime-phone"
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

              <section>
                <h2 className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest mb-2">
                  Amount
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  {QUICK_AMOUNTS.filter((a) => a >= min && a <= max).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAmount(String(a))}
                      aria-pressed={amt === a}
                      className={`h-12 rounded-xl border text-sm font-bold transition-all ${
                        amt === a
                          ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/20"
                          : "bg-card border-border text-foreground hover:border-primary/40"
                      }`}
                    >
                      {fmtNaira(a)}
                    </button>
                  ))}
                </div>
                <div className="relative mt-3">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">
                    ₦
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={min}
                    max={max}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
                    placeholder={`Or enter amount (min ${fmtNaira(min)})`}
                    className={`w-full h-12 pl-9 pr-4 rounded-xl bg-muted/50 border text-base text-foreground
                      placeholder:text-muted-foreground outline-none transition-all
                      ${amountError ? "border-red-500/50 focus:border-red-500" : "border-border focus:border-primary"}`}
                  />
                </div>
                {amountError && <p className="text-xs text-red-500 mt-2">{amountError}</p>}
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
            {canBuy ? `Buy airtime · ${fmtNaira(amt)}` : "Continue"}
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <PurchaseSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        rows={[
          { label: "Service", value: "Airtime" },
          { label: "Network", value: provider?.name ?? "—" },
          { label: "Phone number", value: phone },
          { label: "Amount", value: fmtNaira(amt) },
        ]}
        total={amt}
        onSubmit={submit}
        onDone={reset}
      />
    </DashboardLayout>
  );
}