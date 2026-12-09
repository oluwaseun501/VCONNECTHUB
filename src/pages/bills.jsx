import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { Smartphone, Wifi, Zap, Tv, Receipt, Loader2 } from "lucide-react";
import api from "@/lib/axios";
import { Card } from "@/components/ui/card";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import WalletCard from "@/components/vtu/WalletCard";
import OrderRow from "@/components/vtu/OrderRow";

/* To launch Electricity or Cable TV later: set status to "live" and give it a path. */
const SERVICES = [
  {
    key: "airtime",
    title: "Airtime",
    desc: "MTN, Airtel, Glo, 9mobile",
    path: "/bills/airtime",
    icon: Smartphone,
    status: "live",
  },
  {
    key: "data",
    title: "Data",
    desc: "Daily, weekly, monthly",
    path: "/bills/data",
    icon: Wifi,
    status: "live",
    tag: { label: "Find cheapest", path: "/bills/data?cheapest=1" },
  },
  {
    key: "electricity",
    title: "Electricity",
    desc: "Prepaid and postpaid",
    path: "/bills/electricity",
    icon: Zap,
    status: "soon",
  },
  {
    key: "cable",
    title: "Cable TV",
    desc: "DStv, GOtv, Startimes",
    path: "/bills/cable",
    icon: Tv,
    status: "soon",
  },
];

function ServiceCard({ service, index }) {
  const [, navigate] = useLocation();
  const Icon = service.icon;
  const soon = service.status === "soon";
  const accent = index % 2 === 0 ? "bg-primary/15 text-primary" : "bg-secondary/15 text-secondary";

  const go = () => {
    if (!soon) navigate(service.path);
  };

  return (
    <div
      role={soon ? undefined : "link"}
      tabIndex={soon ? -1 : 0}
      aria-disabled={soon || undefined}
      onClick={go}
      onKeyDown={(e) => {
        if (!soon && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          go();
        }
      }}
      className={`glass-card h-full rounded-2xl p-5 flex flex-col gap-3 transition-all ${
        soon
          ? "opacity-70"
          : "cursor-pointer hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-primary"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${accent}`}>
          <Icon className="w-5 h-5" />
        </div>
        {soon && (
          <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
            Coming soon
          </span>
        )}
        {!soon && service.tag && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              navigate(service.tag.path);
            }}
            className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-primary/15 text-primary hover:bg-primary/25 transition-colors"
          >
            {service.tag.label}
          </button>
        )}
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-sm text-foreground">{service.title}</h3>
        <p className="text-xs text-muted-foreground mt-1 leading-snug">{service.desc}</p>
      </div>
    </div>
  );
}

export default function BillsHub() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/api/bills/orders")
      .then(({ data }) => setOrders(Array.isArray(data) ? data.slice(0, 5) : []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Bills &amp; Airtime</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Pay from your wallet. Done in seconds.
          </p>
        </div>

        <WalletCard />

        <div>
          <h2 className="text-lg font-semibold mb-3">Pay for</h2>
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            {SERVICES.map((s, i) => (
              <ServiceCard key={s.key} service={s} index={i} />
            ))}
          </div>
        </div>

        <Card className="glass-card">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold text-lg">Recent purchases</h2>
            <Link href="/bills/history">
              <span className="text-xs font-medium text-primary hover:underline cursor-pointer">
                View all
              </span>
            </Link>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2 text-sm text-muted-foreground">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
              No purchases yet.
            </div>
          ) : (
            orders.map((o, i) => (
              <OrderRow key={o.ref || o._id || i} order={o} last={i === orders.length - 1} />
            ))
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}