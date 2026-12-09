import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

/* Banner at the top of each Bills page: back button, title, short hint. */
export default function ServiceHeader({ title, subtitle, backTo = "/bills", icon: Icon, right }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/25 via-primary/10 to-transparent p-5 mb-5">
      <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={backTo}>
            <span
              aria-label="Back"
              className="w-10 h-10 rounded-xl bg-muted/70 hover:bg-muted flex items-center justify-center text-foreground transition-colors cursor-pointer mb-4"
            >
              <ArrowLeft className="w-5 h-5" />
            </span>
          </Link>
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-foreground leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
        </div>
        {right}
      </div>
    </div>
  );
}