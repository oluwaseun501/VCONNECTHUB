import { useState, useEffect } from "react";
import { Link } from "wouter";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import FundWalletModal from "@/components/FundWalletModal";
import { Card } from "@/components/ui/card";
import {
  Phone, Zap, Briefcase, Coins, Megaphone, GraduationCap, Receipt, ShoppingBag,
  Lock, Wallet as WalletIcon, ArrowRightLeft, ArrowUpRight, ArrowDownRight,
  Eye, EyeOff, Loader2, Sparkles, X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/axios";

/* ─────────────────────────────────────────────────────────────
   Turn this on once the activation backend and /activate page exist.
   Until then the banner stays hidden, so nobody is sent to a dead page.
───────────────────────────────────────────────────────────── */
const ACTIVATION_LIVE = false;
const ACTIVATION_FEE  = 1000;

/* ─────────────────────────────────────────────────────────────
   Services shown on the hub.
   To launch a service later: change its status from "soon" to "live".
   requiresActivation = needs the one-time activation fee.
───────────────────────────────────────────────────────────── */
const SERVICES = [
  { key: "numbers",   title: "Virtual Numbers",  desc: "Get SMS numbers for 50+ countries at the cheapest price", path: "/purchase-number", icon: Phone,   status: "live" },
  { key: "boost",     title: "Boost Account",    desc: "Grow your followers, likes and views",                    path: "/boosting",  icon: Zap,           status: "live" },
  { key: "freelance", title: "Freelance & Gigs", desc: "Post your work or hire someone, payments protected",      path: "/freelance", icon: Briefcase,     status: "soon", requiresActivation: true },
  { key: "earn",      title: "Earn Money",       desc: "Complete simple online tasks and get paid",               path: "/earn",      icon: Coins,         status: "soon", requiresActivation: true },
  { key: "ads",       title: "Advertise",        desc: "Promote your business to people ready to engage",         path: "/ads",       icon: Megaphone,     status: "soon", requiresActivation: true },
  { key: "learn",     title: "Learn",            desc: "AI, marketing and trending skills",                       path: "/learn",     icon: GraduationCap, status: "soon" },
  { key: "bills",     title: "Bills & Airtime",  desc: "Airtime, data, electricity and TV",                       path: "/bills",     icon: Receipt,       status: "soon" },
  { key: "products",  title: "Digital Products", desc: "Templates, logos and tools",                              path: "/products",  icon: ShoppingBag,   status: "soon" },
];

/* ── Helpers ── */
const fmtMoney = (n) =>
  Number(n || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

/* ── One service card ── */
function ServiceCard({ service, index, activated }) {
  const Icon   = service.icon;
  const isSoon = service.status === "soon";
  const locked = !isSoon && service.requiresActivation && !activated;
  const accent = index % 2 === 0 ? "bg-primary/15 text-primary" : "bg-secondary/15 text-secondary";

  const body = (
    <div
      className={`glass-card h-full rounded-2xl p-5 flex flex-col gap-3 transition-all ${
        isSoon
          ? "opacity-70"
          : "cursor-pointer hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-lg"
      }`}
    >
      <div className="flex items-start justify-between">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
        {isSoon && (
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
            Coming soon
          </span>
        )}
      </div>

      <div className="flex-1">
        <h3 className="font-semibold text-sm text-foreground">{service.title}</h3>
        <p className="text-xs text-muted-foreground mt-1 leading-snug">{service.desc}</p>
      </div>

      {locked && (
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="w-3.5 h-3.5" /> Activate to unlock
        </div>
      )}
    </div>
  );

  if (isSoon) {
    return <div aria-disabled="true">{body}</div>;
  }

  return (
    <Link href={locked ? "/activate" : service.path}>
      {body}
    </Link>
  );
}

/* ══════════════════════════════════════════════════════ */

export default function Dashboard() {
  const { user, refreshUser } = useAuth();

  const [isFundOpen, setIsFundOpen]       = useState(false);
  const [showBalance, setShowBalance]     = useState(true);
  const [bannerHidden, setBannerHidden]   = useState(false);
  const [transactions, setTransactions]   = useState([]);
  const [loadingTx, setLoadingTx]         = useState(true);

  useEffect(() => {
    refreshUser();
    api.get("/api/wallet/transactions?page=1&limit=5")
      .then(({ data }) => {
        const list = data?.transactions || (Array.isArray(data) ? data : []);
        setTransactions(list.slice(0, 5));
      })
      .catch(() => setTransactions([]))
      .finally(() => setLoadingTx(false));
  }, []);

  const firstName = (user?.name || "").split(" ")[0] || "there";
  const balance   = user?.balance ?? user?.walletBalance ?? 0;
  const activated = !!user?.isActivated;

  const showActivationBanner = ACTIVATION_LIVE && user && !activated && !bannerHidden;

  return (
    <DashboardLayout>
      {/* PIN reminder */}
      {user && !user.hasPin && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-sm mb-6">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <span className="text-base">🔐</span>
            <span>Haven't set your PIN yet?</span>
          </div>
          <Link href="/set-pin">
            <span className="text-primary font-semibold hover:underline cursor-pointer">
              Set it now →
            </span>
          </Link>
        </div>
      )}

      {/* Greeting */}
      <div className="mb-6">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
          {greeting()}, {firstName} 👋
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Everything you need, in one place.
        </p>
      </div>

      {/* Wallet card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-primary p-6 md:p-8 mb-6 text-white shadow-xl">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-16 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />

        <div className="relative">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white/80">Wallet Balance</span>
            <button
              onClick={() => setShowBalance((v) => !v)}
              aria-label={showBalance ? "Hide balance" : "Show balance"}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white/80 hover:bg-white/15 transition-colors"
            >
              {showBalance ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          <div className="text-4xl md:text-5xl font-bold mt-2 tracking-tight">
            {showBalance ? `₦${fmtMoney(balance)}` : "₦ ••••••"}
          </div>

          <div className="flex flex-wrap gap-3 mt-6">
            <button
              onClick={() => setIsFundOpen(true)}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white text-primary font-semibold text-sm hover:bg-white/90 transition-colors"
            >
              <WalletIcon className="w-4 h-4" /> Fund Wallet
            </button>
            <Link href="/transfer">
              <span className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white/20 text-white font-semibold text-sm hover:bg-white/30 transition-colors cursor-pointer">
                <ArrowRightLeft className="w-4 h-4" /> Transfer
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Activation banner (hidden until ACTIVATION_LIVE is true) */}
      {showActivationBanner && (
        <div className="relative flex items-start gap-4 rounded-2xl border border-primary/25 bg-primary/5 p-4 md:p-5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Activate your account for ₦{ACTIVATION_FEE.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Unlock freelancing, earning, ads and more. Earnings are not guaranteed.
            </p>
            <Link href="/activate">
              <span className="inline-flex mt-3 h-9 items-center px-4 rounded-lg bg-gradient-primary text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer">
                Activate Now
              </span>
            </Link>
          </div>
          <button
            onClick={() => setBannerHidden(true)}
            aria-label="Dismiss"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Services */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Our Services</h2>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4 mb-8">
        {SERVICES.map((service, i) => (
          <ServiceCard key={service.key} service={service} index={i} activated={activated} />
        ))}
      </div>

      {/* Recent activity */}
      <Card className="glass-card">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold text-lg">Recent Activity</h2>
          <Link href="/wallet">
            <span className="text-xs font-medium text-primary hover:underline cursor-pointer">View all</span>
          </Link>
        </div>

        {loadingTx ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">No transactions yet.</div>
        ) : (
          transactions.map((tx, i) => {
            const isCredit = (tx.type || "").toLowerCase() === "credit";
            return (
              <div
                key={tx._id || tx.id || i}
                className={`p-4 flex items-center justify-between gap-3 hover:bg-white/5 transition-colors ${
                  i === transactions.length - 1 ? "" : "border-b border-border"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      isCredit ? "bg-emerald-500/10 text-emerald-500" : "bg-primary/10 text-primary"
                    }`}
                  >
                    {isCredit ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownRight className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-sm truncate">{tx.description || "Transaction"}</div>
                    <div className="text-xs text-muted-foreground capitalize">
                      {new Date(tx.createdAt || tx.date).toLocaleDateString("en-NG")} • {tx.status === "review" ? "under review" : tx.status}
                    </div>
                  </div>
                </div>
                <div className={`font-bold text-sm whitespace-nowrap ${isCredit ? "text-emerald-500" : ""}`}>
                  {isCredit ? "+" : "-"}₦{fmtMoney(tx.amount)}
                </div>
              </div>
            );
          })
        )}
      </Card>

      <FundWalletModal isOpen={isFundOpen} onClose={() => setIsFundOpen(false)} />
    </DashboardLayout>
  );
}