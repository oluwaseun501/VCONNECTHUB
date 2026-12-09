import { useEffect, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, AlertCircle, Loader2, Lock, Clock, HelpCircle } from "lucide-react";
import api from "@/lib/axios";
import { useAuth } from "@/contexts/AuthContext";
import Sheet from "@/components/vtu/Sheet";
import PinInput from "@/components/vtu/PinInput";
import { fmtNaira, isPollable } from "@/lib/vtu";

const FAILED_MESSAGE = "Purchase could not be completed. You have not been charged.";
const UNKNOWN_MESSAGE =
  "We could not confirm this purchase. Please check your history before trying again so you are not charged twice.";

/*
  Confirm → PIN → send → result.

  Props
    open, onClose
    rows        [{ label, value }]     what the user is about to buy
    total       number                 amount that leaves the wallet
    onSubmit    (pin) => Promise<{ status, message, reference, cashback }>
                Throw the axios error as-is; this sheet reads err.response.
    onPriceChange (newPrice)           called when the server says the plan price changed (409)
    onDone      ()                     called when the user taps Done after a result
*/
export default function PurchaseSheet({
  open,
  onClose,
  title = "Confirm purchase",
  rows = [],
  total = 0,
  onSubmit,
  onPriceChange,
  onDone,
}) {
  const { user, refreshUser } = useAuth();
  const balance = Number(user?.balance ?? user?.walletBalance ?? 0);
  const short = Number(total) > balance;

  const [pin, setPin] = useState("");
  const [phase, setPhase] = useState("confirm"); // confirm | sending | result
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // Fresh start every time the sheet opens
  useEffect(() => {
    if (open) {
      setPin("");
      setPhase("confirm");
      setError("");
      setResult(null);
    }
  }, [open]);

  // If the order is still pending/processing, check its status until it settles
  useEffect(() => {
    if (phase !== "result" || !result?.reference || !isPollable(result.status)) {
      return undefined;
    }
    let tries = 0;
    const timer = window.setInterval(async () => {
      tries += 1;
      try {
        const { data } = await api.get(`/api/bills/orders/${result.reference}`);
        if (data?.status && data.status !== result.status) {
          setResult((prev) => ({
            ...prev,
            status: data.status,
            cashback: data.cashback ?? prev?.cashback ?? 0,
            message:
              data.status === "successful"
                ? "Purchase successful"
                : data.status === "failed"
                  ? FAILED_MESSAGE
                  : prev?.message,
          }));
          refreshUser?.();
        }
      } catch {
        // keep waiting
      }
      if (tries >= 30) window.clearInterval(timer);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [phase, result?.reference, result?.status]);

  const submit = async () => {
    if (phase !== "confirm" || pin.length !== 4 || short) return;
    setPhase("sending");
    setError("");
    try {
      const res = await onSubmit(pin);
      setResult(res);
      setPhase("result");
    } catch (err) {
      const data = err?.response?.data;
      const code = err?.response?.status;

      if (data?.status === "failed") {
        // Backend refunded the wallet
        setResult({ status: "failed", message: data.message || FAILED_MESSAGE });
        setPhase("result");
      } else if (code === 409 && data?.price != null) {
        // Plan price changed since the user looked at it
        onPriceChange?.(Number(data.price));
        setError(`${data.message} New price: ${fmtNaira(data.price)}.`);
        setPin("");
        setPhase("confirm");
      } else if (!err?.response || code >= 500) {
        // The money may already have left the wallet. Do not invite a blind retry.
        setResult({ status: "unknown", message: UNKNOWN_MESSAGE });
        setPhase("result");
      } else {
        // Wrong PIN, insufficient balance, validation ...
        setError(data?.message || "Something went wrong. Please try again.");
        setPin("");
        setPhase("confirm");
      }
    } finally {
      refreshUser?.();
    }
  };

  const finish = () => {
    onClose?.();
    onDone?.();
  };

  const status = result?.status;

  return (
    <Sheet
      open={open}
      onClose={phase === "result" ? finish : onClose}
      title={phase === "result" ? "Purchase status" : title}
      locked={phase === "sending"}
    >
      {/* ── Confirm + PIN ── */}
      {phase !== "result" && (
        <div className="p-5 space-y-5">
          <div className="rounded-2xl border border-border divide-y divide-border/60">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-xs text-muted-foreground">{r.label}</span>
                <span className="text-sm font-semibold text-foreground text-right break-words min-w-0">
                  {r.value}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between gap-4 px-4 py-3 bg-primary/5">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
                You pay
              </span>
              <span className="text-lg font-bold text-primary">{fmtNaira(total)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>Wallet balance</span>
            <span className={`font-semibold ${short ? "text-red-500" : "text-foreground"}`}>
              {fmtNaira(balance)}
            </span>
          </div>

          {short && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-500">
                Your balance is too low for this purchase. Fund your wallet and try again.
              </p>
            </div>
          )}

          {!user?.hasPin ? (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-sm">
              <span className="text-amber-600 dark:text-amber-400">Set a transaction PIN to buy.</span>
              <Link href="/set-pin">
                <span className="text-primary font-semibold hover:underline cursor-pointer whitespace-nowrap">
                  Set PIN →
                </span>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2 text-muted-foreground">
                <Lock className="w-3.5 h-3.5" />
                <span className="text-[11px] font-bold uppercase tracking-widest">
                  Transaction PIN
                </span>
              </div>
              <PinInput value={pin} onChange={setPin} disabled={phase === "sending"} autoFocus />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-500">{error}</p>
            </div>
          )}

          <button
            type="button"
            onClick={submit}
            disabled={phase === "sending" || pin.length !== 4 || short || !user?.hasPin}
            className="w-full h-12 rounded-xl bg-gradient-primary text-white text-sm font-bold
              hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-all
              flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
          >
            {phase === "sending" ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Processing…
              </>
            ) : (
              `Pay ${fmtNaira(total)}`
            )}
          </button>
        </div>
      )}

      {/* ── Result ── */}
      {phase === "result" && result && (
        <div className="p-6 text-center space-y-5">
          <div
            className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center border ${
              status === "successful"
                ? "bg-emerald-500/15 border-emerald-500/30"
                : status === "failed"
                  ? "bg-red-500/15 border-red-500/30"
                  : "bg-amber-500/15 border-amber-500/30"
            }`}
          >
            {status === "successful" && <CheckCircle2 className="w-10 h-10 text-emerald-500" />}
            {status === "failed" && <AlertCircle className="w-10 h-10 text-red-500" />}
            {status === "unknown" && <HelpCircle className="w-10 h-10 text-amber-500" />}
            {isPollable(status) || status === "review" ? (
              <Clock className="w-10 h-10 text-amber-500" />
            ) : null}
          </div>

          <div>
            <h3 className="text-lg font-bold text-foreground">
              {status === "successful"
                ? "Successful"
                : status === "failed"
                  ? "Not completed"
                  : status === "unknown"
                    ? "We could not confirm it"
                    : "Processing"}
            </h3>
            <p className="text-sm text-muted-foreground mt-1.5 leading-snug">
              {result.message}
            </p>
            {isPollable(status) && (
              <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground mt-3">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking for an update…
              </p>
            )}
          </div>

          {status === "successful" && Number(result.cashback) > 0 && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 py-3 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
              You earned {fmtNaira(result.cashback)} cashback
            </div>
          )}

          {result.reference && (
            <p className="text-[11px] text-muted-foreground break-all">Ref: {result.reference}</p>
          )}

          <div className="flex gap-3">
            <Link href="/bills/history" className="flex-1">
              <span
                onClick={onClose}
                className="flex h-11 items-center justify-center rounded-xl border border-border text-sm font-semibold text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                View history
              </span>
            </Link>
            <button
              type="button"
              onClick={finish}
              className="flex-1 h-11 rounded-xl bg-gradient-primary text-white text-sm font-bold hover:opacity-90 transition-opacity"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}