import { useEffect, useMemo, useRef, useState } from "react";
import { Receipt, RefreshCw, Loader2, AlertCircle } from "lucide-react";
import api from "@/lib/axios";
import { Card } from "@/components/ui/card";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import ServiceHeader from "@/components/vtu/ServiceHeader";
import OrderRow from "@/components/vtu/OrderRow";
import { isPollable } from "@/lib/vtu";

const FILTERS = [
  ["all", "All"],
  ["airtime", "Airtime"],
  ["data", "Data"],
];

export default function BillsHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const ordersRef = useRef([]);
  ordersRef.current = orders;

  const load = () => {
    setLoading(true);
    setError("");
    api
      .get("/api/bills/orders")
      .then(({ data }) => setOrders(Array.isArray(data) ? data : []))
      .catch(() => setError("Could not load your purchases."))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  // Orders that are still pending/processing get re-checked every 15 seconds
  const hasActive = orders.some((o) => isPollable(o.status));
  useEffect(() => {
    if (!hasActive) return undefined;
    const timer = window.setInterval(() => {
      ordersRef.current
        .filter((o) => isPollable(o.status))
        .forEach(async (o) => {
          try {
            const { data } = await api.get(`/api/bills/orders/${o.ref}`);
            setOrders((prev) =>
              prev.map((x) =>
                x.ref === o.ref
                  ? { ...x, status: data.status, cashback: data.cashback ?? x.cashback }
                  : x,
              ),
            );
          } catch {
            // keep the list as it is
          }
        });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [hasActive]);

  const shown = useMemo(
    () => orders.filter((o) => filter === "all" || o.type === filter),
    [orders, filter],
  );

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto pb-12">
        <ServiceHeader
          title="Purchase history"
          subtitle="Your airtime and data orders"
          icon={Receipt}
          right={
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          }
        />

        <div className="flex gap-2 mb-4">
          {FILTERS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-4 py-2 rounded-full border text-xs font-semibold transition-all ${
                filter === key
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-muted/50 text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Card className="glass-card overflow-hidden">
          {loading && orders.length === 0 ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-red-500">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          ) : shown.length === 0 ? (
            <div className="py-16 flex flex-col items-center gap-2 text-sm text-muted-foreground">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
              No purchases yet.
            </div>
          ) : (
            shown.map((o, i) => (
              <OrderRow key={o.ref || o._id || i} order={o} last={i === shown.length - 1} />
            ))
          )}
        </Card>
        <p className="text-[11px] text-muted-foreground mt-3 text-center">
          Showing your 50 most recent purchases.
        </p>
      </div>
    </DashboardLayout>
  );
}