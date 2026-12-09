import { Smartphone, Wifi, Receipt } from "lucide-react";
import { fmtNaira, formatDateTime, statusMeta } from "@/lib/vtu";

const ICONS = { airtime: Smartphone, data: Wifi };

/* One purchase in a list (hub "Recent purchases" and the history page). */
export default function OrderRow({ order, last = false }) {
  const Icon = ICONS[order.type] ?? Receipt;
  const meta = statusMeta(order.status);
  const failed = String(order.status).toLowerCase() === "failed";

  return (
    <div
      className={`p-4 flex items-center justify-between gap-3 hover:bg-white/5 transition-colors ${
        last ? "" : "border-b border-border"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="font-medium text-sm truncate">{order.description || "Purchase"}</div>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${meta.cls}`}
            >
              {meta.label}
            </span>
            <span className="text-xs text-muted-foreground">{formatDateTime(order.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="text-right flex-shrink-0">
        <div className={`font-bold text-sm whitespace-nowrap ${failed ? "text-muted-foreground line-through" : ""}`}>
          -{fmtNaira(order.amount)}
        </div>
        {Number(order.cashback) > 0 && (
          <div className="text-[11px] font-medium text-emerald-500 mt-0.5">
            +{fmtNaira(order.cashback)} cashback
          </div>
        )}
      </div>
    </div>
  );
}