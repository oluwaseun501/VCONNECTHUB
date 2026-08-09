import { useState, useEffect, useCallback } from "react";
import AdminSidebar from "./adminSidebar";
import AdminTopbar from "./adminTopbar";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  getAdminBoostOrders,
  refreshAdminBoostOrder,
  cancelAdminBoostOrder,
} from "./adminApi";

const STATUS_STYLES = {
  pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  processing: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  completed: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  partial: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  failed: "bg-red-500/10 text-red-400 border-red-500/20",
  cancelled: "bg-red-500/10 text-red-400 border-red-500/20",
};

const STATUS_ICON = {
  pending: <Clock className="w-3 h-3" />,
  processing: <AlertCircle className="w-3 h-3" />,
  completed: <CheckCircle2 className="w-3 h-3" />,
  partial: <AlertCircle className="w-3 h-3" />,
  failed: <XCircle className="w-3 h-3" />,
  cancelled: <XCircle className="w-3 h-3" />,
};

const TERMINAL_STATUSES = new Set([
  "completed",
  "partial",
  "failed",
  "cancelled",
]);

const statusKey = (status) => String(status || "pending").toLowerCase();

export default function AdminBoostOrders() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      const res = await getAdminBoostOrders({ limit: 100 });
      setOrders(res.data?.orders ?? []);
      setError("");
    } catch {
      setError("Failed to load boost orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const timer = window.setInterval(loadOrders, 30_000);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  const refreshOrder = async (id) => {
    setBusyId(id);
    try {
      const res = await refreshAdminBoostOrder(id);
      const updated = res.data?.order;
      if (updated) {
        setOrders((prev) =>
          prev.map((order) => (order._id === id ? updated : order)),
        );
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to refresh order.");
    } finally {
      setBusyId("");
    }
  };

  const cancelOrder = async (order) => {
    if (
      !window.confirm(
        "Cancel this provider order? The customer will be refunded only after the provider confirms cancellation.",
      )
    ) {
      return;
    }

    setBusyId(order._id);
    try {
      const res = await cancelAdminBoostOrder(order._id);
      const updated = res.data?.order;
      if (updated) {
        setOrders((prev) =>
          prev.map((item) => (item._id === order._id ? updated : item)),
        );
      } else {
        await loadOrders();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to cancel order.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        <AdminTopbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-6 space-y-6 overflow-auto pb-20">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Boost Orders</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                All customer social media boosting orders.
              </p>
            </div>
            <button
              type="button"
              onClick={loadOrders}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-muted text-sm text-foreground hover:bg-muted/80"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {error && (
            <div className="px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-6 h-6 animate-spin text-violet-400" />
            </div>
          ) : (
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                {orders.length === 0 ? (
                  <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                    No boost orders yet.
                  </p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted-foreground uppercase tracking-wider">
                        <th className="text-left px-6 py-3 font-medium">User</th>
                        <th className="text-left px-4 py-3 font-medium">Service</th>
                        <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Link</th>
                        <th className="text-left px-4 py-3 font-medium">Qty</th>
                        <th className="text-left px-4 py-3 font-medium">Amount</th>
                        <th className="text-left px-4 py-3 font-medium">Progress</th>
                        <th className="text-left px-4 py-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order, index) => {
                        const key = statusKey(order.status);
                        const progress = Number(order.progressPercent);
                        const hasProgress = Number.isFinite(progress);
                        const active = !TERMINAL_STATUSES.has(key);

                        return (
                          <tr
                            key={order._id}
                            className={`border-b border-border/50 hover:bg-white/5 transition-colors ${
                              index === orders.length - 1 ? "border-b-0" : ""
                            }`}
                          >
                            <td className="px-6 py-3.5 font-medium text-foreground">
                              <div>{order.user?.name ?? "—"}</div>
                              <div className="text-xs text-muted-foreground">
                                {order.user?.email}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-muted-foreground max-w-[190px] truncate">
                              {order.service?.name ?? "—"}
                            </td>
                            <td className="px-4 py-3.5 hidden lg:table-cell">
                              <a
                                href={order.link}
                                target="_blank"
                                rel="noreferrer"
                                className="text-violet-400 hover:underline text-xs truncate max-w-[170px] block"
                              >
                                {order.link}
                                <ExternalLink className="inline w-3 h-3 ml-1" />
                              </a>
                            </td>
                            <td className="px-4 py-3.5 text-foreground">
                              {Number(order.quantity || 0).toLocaleString()}
                              {order.remains !== undefined && (
                                <div className="text-[10px] text-muted-foreground">
                                  {Number(order.remains).toLocaleString()} remaining
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-foreground">
                              ₦{Number(order.amount || 0).toLocaleString()}
                            </td>
                            <td className="px-4 py-3.5 min-w-[150px]">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide border ${
                                  STATUS_STYLES[key] ?? ""
                                }`}
                              >
                                {STATUS_ICON[key]}
                                {order.status}
                              </span>
                              {hasProgress && active && (
                                <div className="mt-2">
                                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500"
                                      style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                                    />
                                  </div>
                                  <div className="text-[10px] text-muted-foreground mt-1">
                                    {progress}% complete
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap gap-2">
                                {active && order.providerOrderId && (
                                  <button
                                    type="button"
                                    onClick={() => refreshOrder(order._id)}
                                    disabled={busyId === order._id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground disabled:opacity-50 text-xs"
                                  >
                                    {busyId === order._id ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <RefreshCw className="w-3 h-3" />
                                    )}
                                    Check
                                  </button>
                                )}
                                {active && order.providerOrderId && (
                                  <button
                                    type="button"
                                    onClick={() => cancelOrder(order)}
                                    disabled={busyId === order._id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-50 text-xs"
                                  >
                                    <Ban className="w-3 h-3" />
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}