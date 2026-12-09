import { useState } from "react";
import { Eye, EyeOff, Wallet as WalletIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import FundWalletModal from "@/components/FundWalletModal";

const money = (n) =>
  Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Gradient wallet card (same look as the dashboard card) with a Fund button. */
export default function WalletCard({ compact = false }) {
  const { user } = useAuth();
  const [show, setShow] = useState(true);
  const [fundOpen, setFundOpen] = useState(false);
  const balance = user?.balance ?? user?.walletBalance ?? 0;

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-3xl bg-gradient-primary text-white shadow-xl ${
          compact ? "p-5" : "p-6 md:p-7"
        }`}
      >
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-16 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-white/80">Wallet Balance</span>
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? "Hide balance" : "Show balance"}
                className="w-7 h-7 rounded-full flex items-center justify-center text-white/80 hover:bg-white/15 transition-colors"
              >
                {show ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="text-3xl md:text-4xl font-bold mt-1 tracking-tight truncate">
              {show ? `₦${money(balance)}` : "₦ ••••••"}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFundOpen(true)}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white text-primary font-semibold text-sm hover:bg-white/90 transition-colors flex-shrink-0"
          >
            <WalletIcon className="w-4 h-4" /> Fund
          </button>
        </div>
      </div>

      <FundWalletModal isOpen={fundOpen} onClose={() => setFundOpen(false)} />
    </>
  );
}