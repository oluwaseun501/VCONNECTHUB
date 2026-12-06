import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Loader2, Clock, ShieldAlert } from "lucide-react";
import api from "@/lib/axios";
import { useAuth } from "@/contexts/AuthContext";

const GLIDE = { duration: 0.9, ease: [0.22, 1, 0.36, 1] };
const SUCCESS_REDIRECT_SECONDS = 5;
const ERROR_REDIRECT_SECONDS   = 8;

// Bank transfers can take a moment to confirm, so we ask the server a few times
const MAX_ATTEMPTS   = 6;
const RETRY_DELAY_MS = 5000;

// Which backend route verifies which provider
const VERIFY_URL = {
  korapay:  (ref) => `/api/wallet/verify/korapay/${ref}`,
  bachs:    (ref) => `/api/wallet/verify/bachs/${ref}`,
  paystack: (ref) => `/api/wallet/verify/${ref}`,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function WalletVerify() {
  const [, navigate]    = useLocation();
  const { refreshUser } = useAuth();

  // loading | success | pending | review | error
  const [status, setStatus]       = useState("loading");
  const [message, setMessage]     = useState("");
  const [balance, setBalance]     = useState(null);
  const [reference, setReference] = useState("");
  const [countdown, setCountdown] = useState(SUCCESS_REDIRECT_SECONDS);

  /* ── Verify on mount ── */
  useEffect(() => {
    let cancelled = false;

    const params   = new URLSearchParams(window.location.search);
    const ref      = params.get("reference");
    // Bachs adds ?checkout_id=... to the return URL, so ignore anything after a stray "?"
    const provider = (params.get("provider") || "korapay").toLowerCase().split("?")[0];
    const buildUrl = VERIFY_URL[provider];

    setReference(ref || "");

    if (!ref || !buildUrl) {
      setStatus("error");
      setMessage("Missing or invalid payment details. Please try funding your wallet again.");
      setCountdown(ERROR_REDIRECT_SECONDS);
      return;
    }

    const verify = async () => {
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        try {
          const res = await api.get(buildUrl(encodeURIComponent(ref)));
          if (cancelled) return;

          // 202 = payment received but flagged for a manual check
          if (res.status === 202) {
            setStatus("review");
            setMessage(
              "Your payment was received and is being reviewed by our team. Your wallet will be credited once it is confirmed."
            );
            return;
          }

          setBalance(res.data?.balance ?? null);
          setStatus("success");
          setMessage("Your wallet has been funded successfully.");
          setCountdown(SUCCESS_REDIRECT_SECONDS);
          await refreshUser();
          return;
        } catch (err) {
          if (cancelled) return;
          const code = err?.response?.status;

          // 400 = the provider says it is not paid (yet). Wait and ask again.
          if (code === 400 && attempt < MAX_ATTEMPTS) {
            await sleep(RETRY_DELAY_MS);
            if (cancelled) return;
            continue;
          }

          if (code === 400) {
            setStatus("pending");
            setMessage(
              "We have not received confirmation of your payment yet. If you have already paid, please do not pay again. Your wallet will be credited automatically, usually within a few minutes."
            );
            return;
          }

          setStatus("error");
          setMessage(
            err?.response?.data?.message ||
              "We could not verify your payment. If money was deducted, contact support with your reference."
          );
          setCountdown(ERROR_REDIRECT_SECONDS);
          return;
        }
      }
    };

    verify();
    return () => { cancelled = true; };
  }, []);

  /* ── Auto-redirect for success AND error only ── */
  useEffect(() => {
    if (status !== "success" && status !== "error") return;
    if (countdown <= 0) {
      navigate("/dashboard");
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [status, countdown, navigate]);

  /* Small reference line, handy when contacting support */
  const ReferenceLine = () =>
    reference ? (
      <p className="text-xs text-muted-foreground break-all">
        Reference: <span className="font-mono text-foreground">{reference}</span>
      </p>
    ) : null;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={GLIDE}
        className="bg-card border border-border rounded-2xl p-8 text-center space-y-5 shadow-xl max-w-sm w-full"
      >

        {/* ── Loading ── */}
        {status === "loading" && (
          <>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
              style={{ background: "rgba(124,58,237,0.12)", border: "1px solid rgba(124,58,237,0.28)" }}
            >
              <Loader2 className="w-10 h-10 animate-spin" style={{ color: "#7c3aed" }} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Verifying Payment…</h2>
              <p className="text-muted-foreground text-sm mt-1">
                Please wait while we confirm your transaction. Bank transfers can take up to 30 seconds.
              </p>
            </div>
          </>
        )}

        {/* ── Success ── */}
        {status === "success" && (
          <>
            <motion.div
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
              style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.28)" }}
            >
              <CheckCircle2 className="w-10 h-10" style={{ color: "#10b981" }} />
            </motion.div>

            <div>
              <h2 className="text-xl font-bold text-foreground">Payment Successful! 🎉</h2>
              <p className="text-muted-foreground text-sm mt-1">{message}</p>
              {balance !== null && (
                <p className="text-sm mt-3 font-medium text-foreground">
                  New balance:{" "}
                  <span className="font-bold" style={{ color: "#10b981" }}>
                    ₦{Number(balance).toLocaleString("en-NG", { minimumFractionDigits: 2 })}
                  </span>
                </p>
              )}
            </div>

            <button
              onClick={() => navigate("/dashboard")}
              className="w-full h-11 rounded-xl text-white font-semibold text-sm transition-all hover:opacity-90 bg-gradient-primary"
            >
              Go to Dashboard
            </button>

            <p className="text-xs text-muted-foreground">
              Redirecting automatically in <span className="font-semibold text-foreground">{countdown}s</span>…
            </p>
          </>
        )}

        {/* ── Pending (not confirmed yet) ── */}
        {status === "pending" && (
          <>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
              style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.28)" }}
            >
              <Clock className="w-10 h-10" style={{ color: "#f59e0b" }} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Payment Not Confirmed Yet</h2>
              <p className="text-muted-foreground text-sm mt-1">{message}</p>
            </div>
            <ReferenceLine />
            <div className="flex gap-3">
              <button
                onClick={() => navigate("/wallet")}
                className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-all"
              >
                View Wallet
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                className="flex-1 h-11 rounded-xl text-white text-sm font-semibold transition-all hover:opacity-90 bg-gradient-primary"
              >
                Dashboard
              </button>
            </div>
          </>
        )}

        {/* ── Under review ── */}
        {status === "review" && (
          <>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
              style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.28)" }}
            >
              <ShieldAlert className="w-10 h-10" style={{ color: "#f59e0b" }} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">Payment Under Review</h2>
              <p className="text-muted-foreground text-sm mt-1">{message}</p>
            </div>
            <ReferenceLine />
            <p className="text-xs text-muted-foreground">
              If it takes long, contact support and quote the reference above.
            </p>
            <button
              onClick={() => navigate("/dashboard")}
              className="w-full h-11 rounded-xl text-white font-semibold text-sm transition-all hover:opacity-90 bg-gradient-primary"
            >
              Go to Dashboard
            </button>
          </>
        )}

        {/* ── Error ── */}
        {status === "error" && (
          <>
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
              style={{ background: "rgba(239,68,68,0.12)", border: "1px solid rgba(239,68,68,0.28)" }}
            >
              <XCircle className="w-10 h-10" style={{ color: "#ef4444" }} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-foreground">Verification Failed</h2>
              <p className="text-muted-foreground text-sm mt-1">{message}</p>
            </div>

            <ReferenceLine />

            <div className="flex gap-3">
              <button
                onClick={() => navigate("/wallet")}
                className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-all"
              >
                Try Again
              </button>
              <button
                onClick={() => navigate("/dashboard")}
                className="flex-1 h-11 rounded-xl text-sm font-semibold text-foreground transition-all hover:opacity-80"
                style={{ background: "rgba(100,100,100,0.15)" }}
              >
                Dashboard
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Redirecting to dashboard in <span className="font-semibold text-foreground">{countdown}s</span>…
            </p>
          </>
        )}

      </motion.div>
    </div>
  );
}