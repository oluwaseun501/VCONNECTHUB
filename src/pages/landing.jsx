import React, { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { PublicNavbar, Footer } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck,
  Zap,
  ArrowRight,
  Check,
  RefreshCw,
  Copy,
  CreditCard,
  Wallet,
  Phone,
  TrendingUp,
  Smartphone,
  Briefcase,
  Coins,
  Megaphone,
  GraduationCap,
  ShoppingBag,
  MessageCircle,
  X,
} from "lucide-react";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { services, countries } from "@/lib/mock-data";
import SEOHead from "@/components/SEOHead";

const GLIDE = { duration: 1.1, ease: [0.22, 1, 0.36, 1] };
const GLIDE_FAST = { duration: 0.8, ease: [0.22, 1, 0.36, 1] };

const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 32 },
  show: { opacity: 1, y: 0, transition: GLIDE },
};

function GlideSection({ children, className = "", delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 40 }}
      transition={{ ...GLIDE, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Services shown in the globe, "Live today" and "Coming next".
   To launch a service later, change live: false to live: true.
───────────────────────────────────────────────────────────── */
const ORBIT_SERVICES = [
  {
    key: "numbers",
    short: "Numbers",
    title: "Virtual Numbers",
    desc: "Get SMS verification numbers for WhatsApp, Telegram, TikTok and more, from countries around the world.",
    icon: Phone,
    live: true,
  },
  {
    key: "boost",
    short: "Boost",
    title: "Social Boost",
    desc: "Grow your followers, likes and views on Instagram, TikTok, YouTube and more.",
    icon: TrendingUp,
    live: true,
  },
  {
    key: "airtime",
    short: "Airtime",
    title: "Airtime & Data",
    desc: "Top up airtime and buy data bundles for Nigerian networks in seconds.",
    icon: Smartphone,
    live: true,
  },
  {
    key: "freelance",
    short: "Freelance",
    title: "Freelance & Gigs",
    desc: "Hire talent or find work, with payments held safely in escrow.",
    icon: Briefcase,
    live: false,
  },
  {
    key: "earn",
    short: "Earn",
    title: "Earn Money",
    desc: "Complete simple online tasks.",
    icon: Coins,
    live: false,
  },
  {
    key: "ads",
    short: "Ads",
    title: "Advertise",
    desc: "Promote your business to people ready to engage.",
    icon: Megaphone,
    live: false,
  },
  {
    key: "learn",
    short: "Learn",
    title: "Learn",
    desc: "AI, marketing and other in-demand skills.",
    icon: GraduationCap,
    live: false,
  },
  {
    key: "products",
    short: "Products",
    title: "Digital Products",
    desc: "Templates, logos, CVs and more.",
    icon: ShoppingBag,
    live: false,
  },
];

const LIVE_SERVICES = ORBIT_SERVICES.filter((s) => s.live);
const SOON_SERVICES = ORBIT_SERVICES.filter((s) => !s.live);

/* ─────────────────────────────────────────────────────────────
   Globe animation: CSS only, no images, light on mobile data.
   Rotation stops on hover, when a service is open, and for people
   who prefer reduced motion.
───────────────────────────────────────────────────────────── */
const GLOBE_CSS = `
@keyframes vch-spin { to { transform: rotate(360deg); } }
@keyframes vch-spin-rev { to { transform: rotate(-360deg); } }
@keyframes vch-merid { 0%, 100% { transform: scaleX(1); } 50% { transform: scaleX(0.04); } }
@keyframes vch-ping { 0% { transform: scale(1); opacity: 0.55; } 80%, 100% { transform: scale(1.7); opacity: 0; } }
.vch-spin { animation: vch-spin 70s linear infinite; }
.vch-spin-rev { animation: vch-spin-rev 70s linear infinite; }
.vch-merid { transform-box: fill-box; transform-origin: center; animation: vch-merid 9s ease-in-out infinite; }
.vch-ping { animation: vch-ping 2.4s ease-out infinite; }
.vch-globe:hover .vch-spin,
.vch-globe:hover .vch-spin-rev,
.vch-paused .vch-spin,
.vch-paused .vch-spin-rev { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) {
  .vch-spin, .vch-spin-rev, .vch-merid, .vch-ping { animation: none; }
}
`;

function ServiceGlobe() {
  const [active, setActive] = useState(null);
  const activeService = ORBIT_SERVICES.find((s) => s.key === active) || null;
  const step = 360 / ORBIT_SERVICES.length;

  const meridians = [0, 1, 2, 3, 4, 5];
  const parallels = [-64, -32, 0, 32, 64];

  return (
    <div className="relative w-full max-w-[520px] mx-auto">
      <style>{GLOBE_CSS}</style>

      <div className={`vch-globe relative aspect-square ${active ? "vch-paused" : ""}`}>
        {/* Glow and guide rings */}
        <div className="absolute inset-[12%] rounded-full bg-primary/25 blur-3xl pointer-events-none" />
        <div className="absolute inset-[7%] rounded-full border border-dashed border-primary/30 pointer-events-none" />
        <div className="absolute inset-[18%] rounded-full border border-primary/15 pointer-events-none" />

        {/* Globe */}
        <div
          className="absolute inset-[25%] rounded-full overflow-hidden"
          style={{
            background:
              "radial-gradient(circle at 30% 28%, hsl(var(--primary) / 0.95), hsl(var(--primary) / 0.55) 48%, hsl(var(--secondary) / 0.55) 100%)",
            boxShadow:
              "inset -18px -18px 50px rgba(0,0,0,0.28), 0 0 60px hsl(var(--primary) / 0.35)",
          }}
        >
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full text-white"
            aria-hidden="true"
          >
            <circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
            {parallels.map((dy) => {
              const w = Math.sqrt(96 * 96 - dy * dy);
              return (
                <line
                  key={dy}
                  x1={100 - w}
                  x2={100 + w}
                  y1={100 + dy}
                  y2={100 + dy}
                  stroke="currentColor"
                  strokeWidth="0.7"
                  opacity="0.28"
                />
              );
            })}
            {meridians.map((i) => (
              <ellipse
                key={i}
                className="vch-merid"
                cx="100"
                cy="100"
                rx="96"
                ry="96"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.8"
                opacity="0.32"
                style={{ animationDelay: `${-i * 1.5}s` }}
              />
            ))}
          </svg>

          {/* Shine */}
          <div className="absolute left-[14%] top-[10%] w-[34%] h-[22%] rounded-full bg-white/25 blur-xl" />

          {/* One wallet in the middle */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-[26%] aspect-square rounded-full bg-white/20 backdrop-blur-sm border border-white/40 flex items-center justify-center shadow-lg">
              <Wallet className="w-1/2 h-1/2 text-white" />
            </div>
          </div>
        </div>

        {/* Rotating ring of services */}
        <div className="vch-spin absolute inset-[7%]">
          {ORBIT_SERVICES.map((s, i) => {
            const Icon = s.icon;
            const isActive = active === s.key;
            return (
              <div
                key={s.key}
                className="absolute inset-0"
                style={{ transform: `rotate(${i * step}deg)` }}
              >
                {/* Line from the icon towards the globe */}
                <div className="absolute left-1/2 top-0 w-px h-[20%] -translate-x-1/2 bg-gradient-to-b from-primary/50 to-transparent pointer-events-none" />

                <div className="absolute left-1/2 top-0 w-0 h-0">
                  <div className="absolute -translate-x-1/2 -translate-y-1/2">
                    {/* Two counter-rotations keep every icon upright */}
                    <div style={{ transform: `rotate(${-i * step}deg)` }}>
                      <div className="vch-spin-rev relative">
                        <button
                          type="button"
                          onClick={() => setActive(isActive ? null : s.key)}
                          aria-label={`${s.title}, ${s.live ? "live" : "coming soon"}`}
                          aria-expanded={isActive}
                          className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center border transition-all duration-300 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                            s.live
                              ? "bg-gradient-primary text-white border-white/30 shadow-lg shadow-primary/40"
                              : "bg-card text-muted-foreground border-border"
                          } ${isActive ? "scale-110 ring-2 ring-primary" : ""}`}
                        >
                          {s.live && (
                            <span className="vch-ping absolute inset-0 rounded-full border border-primary pointer-events-none" />
                          )}
                          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                        </button>
                        <span
                          className={`absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap text-xs font-medium ${
                            s.live ? "text-foreground" : "text-muted-foreground"
                          }`}
                        >
                          {s.short}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Details card for the tapped service */}
        <AnimatePresence>
          {activeService && (
            <motion.div
              key={activeService.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-x-0 bottom-0 mx-auto w-[92%] max-w-sm rounded-2xl border border-border bg-card/95 backdrop-blur-md p-4 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setActive(null)}
                aria-label="Close"
                className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-start gap-3 pr-6">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    activeService.live
                      ? "bg-gradient-primary text-white"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <activeService.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-foreground">{activeService.title}</h3>
                    {activeService.live ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Live
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        Coming soon
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{activeService.desc}</p>
                  {activeService.live && (
                    <Link href="/register">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary mt-2 cursor-pointer hover:underline">
                        Get started <ArrowRight className="w-3 h-3" />
                      </span>
                    </Link>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Virtual number order preview (animated walkthrough)
───────────────────────────────────────────────────────────── */
const DEMO_STEPS = ["country", "service", "confirm", "active", "otp"];
const DEMO_DELAY = 2800;
const demoCountry = { name: "United States", code: "+1", flag: "https://flagcdn.com/w40/us.png" };
const demoService = services[0];
const demoNumber = "+1 849 201 9934";
const demoOtp = "591152";

function LiveOrderDemo() {
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (step >= DEMO_STEPS.length - 1) return;
    const t = setTimeout(() => setStep((s) => s + 1), DEMO_DELAY);
    return () => clearTimeout(t);
  }, [step]);

  useEffect(() => {
    if (step !== DEMO_STEPS.length - 1) return;
    const t = setTimeout(() => {
      setStep(0);
      setCopied(false);
    }, 4000);
    return () => clearTimeout(t);
  }, [step]);

  const handleCopy = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const stepLabel = ["1. Select Country", "2. Select Service", "3. Confirm Order", "Number Active", "SMS Received!"];

  return (
    <motion.div
      className="relative w-full max-w-sm mx-auto"
      animate={{ y: [0, -8, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
    >
      <div className="absolute -inset-4 bg-primary/20 rounded-3xl blur-2xl opacity-40 pointer-events-none" />
      <div className="relative bg-card border border-card-border rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
            </span>
            <span className="text-sm font-semibold text-foreground">Order preview</span>
          </div>
          {step > 0 && (
            <button
              onClick={() => {
                setStep(0);
                setCopied(false);
              }}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <RefreshCw className="w-3 h-3" /> Start Over
            </button>
          )}
        </div>

        <div className="px-5 pt-4 pb-2">
          <AnimatePresence mode="wait">
            <motion.p
              key={step}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.25 }}
              className="text-xs font-semibold text-muted-foreground uppercase tracking-widest"
            >
              {stepLabel[step]}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="px-5 pb-5 min-h-[240px]">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <motion.div
                key="country"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={GLIDE_FAST}
                className="space-y-2 mt-2"
              >
                {countries.slice(0, 5).map((c, i) => (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07 }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${
                      c.id === "us" ? "border-primary bg-primary/10" : "border-border bg-muted/40"
                    }`}
                  >
                    <img src={c.flag} alt={c.name} className="w-6 h-4 rounded-sm object-cover" />
                    <span className="text-sm text-foreground flex-1">{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.code}</span>
                    {c.id === "us" && <Check className="w-4 h-4 text-primary" />}
                  </motion.div>
                ))}
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="service"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={GLIDE_FAST}
                className="mt-2"
              >
                <div className="flex items-center gap-2 mb-3 px-1">
                  <img src={demoCountry.flag} alt="US" className="w-5 h-3 rounded-sm object-cover" />
                  <span className="text-xs text-muted-foreground">{demoCountry.name}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {services.slice(0, 6).map((s, i) => (
                    <motion.div
                      key={s.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.06 }}
                      className={`flex items-center gap-2 px-3 py-3 rounded-xl border transition-all ${
                        s.id === "telegram" ? "border-primary bg-primary/10" : "border-border bg-muted/40"
                      }`}
                    >
                      <img src={s.icon} alt={s.name} className="w-5 h-5 object-contain" />
                      <div className="text-xs text-foreground font-medium">{s.name}</div>
                      {s.id === "telegram" && <Check className="w-3 h-3 text-primary ml-auto" />}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="confirm"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={GLIDE_FAST}
                className="mt-3 space-y-3"
              >
                <div className="bg-muted/50 border border-border rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                      <img src={demoCountry.flag} alt="" className="w-5 h-3 object-cover rounded-sm" />
                    </div>
                    <div>
                      <div className="text-[10px] text-muted-foreground uppercase tracking-wide">Country</div>
                      <div className="text-sm text-foreground font-medium">{demoCountry.name}</div>
                    </div>
                  </div>
                  <div className="h-px bg-border" />
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                      <img src={demoService.icon} alt="" className="w-5 h-5 object-contain" />
                    </div>
                    <div className="flex-1">
                      <div className="text-[10px] text-muted-foreground uppercase tracking-wide">Service</div>
                      <div className="text-sm text-foreground font-medium">{demoService.name}</div>
                    </div>
                  </div>
                </div>
                <motion.div
                  whileTap={{ scale: 0.97 }}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-semibold text-center shadow-lg shadow-primary/25"
                >
                  Get Number
                </motion.div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="active"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.35, type: "spring" }}
                className="flex flex-col items-center justify-center py-6 gap-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
                  className="w-16 h-16 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center"
                >
                  <img src={demoCountry.flag} alt="" className="w-8 h-5 rounded object-cover" />
                </motion.div>
                <div className="text-center">
                  <div className="text-foreground font-bold text-lg">Number Active</div>
                  <div className="text-muted-foreground text-xs mt-1">
                    Your number is ready. Send the SMS from {demoService.name} now.
                  </div>
                </div>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-muted border border-border rounded-xl px-6 py-3 text-center"
                >
                  <div className="text-xl font-mono font-bold text-foreground tracking-widest">{demoNumber}</div>
                </motion.div>
                <div className="flex items-center gap-2 text-muted-foreground text-xs animate-pulse">
                  <div className="w-3 h-3 rounded-full border-2 border-border border-t-primary animate-spin" />
                  Waiting for SMS…
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="otp"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, type: "spring" }}
                className="flex flex-col items-center justify-center py-6 gap-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: "spring", stiffness: 220 }}
                  className="w-16 h-16 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center"
                >
                  <Check className="w-8 h-8 text-primary" />
                </motion.div>
                <div className="text-center">
                  <div className="text-foreground font-bold text-lg">SMS Received!</div>
                  <div className="text-muted-foreground text-xs mt-1">From {demoService.name}</div>
                </div>
                <div className="w-full bg-muted border border-border rounded-xl p-4 text-center">
                  <div className="text-[10px] text-muted-foreground uppercase tracking-widest mb-2">Your OTP Code</div>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-3xl font-mono font-bold text-foreground tracking-[0.3em]"
                  >
                    {demoOtp}
                  </motion.div>
                  <button
                    onClick={handleCopy}
                    className="mt-3 flex items-center gap-1.5 mx-auto text-xs text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Copy className="w-3 h-3" />
                    {copied ? "Copied!" : "Copy code"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-center gap-1.5 pb-4">
          {DEMO_STEPS.map((_, i) => (
            <motion.div
              key={i}
              animate={{ width: i === step ? 20 : 6, opacity: i <= step ? 1 : 0.3 }}
              transition={{ duration: 0.4 }}
              className={`h-1.5 rounded-full ${i === step ? "bg-primary" : i < step ? "bg-primary/50" : "bg-border"}`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Small building blocks
───────────────────────────────────────────────────────────── */
function SectionHeading({ badge, title, subtitle }) {
  return (
    <GlideSection className="text-center mb-14">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-muted text-muted-foreground text-xs font-medium mb-4">
        {badge}
      </div>
      <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{title}</h2>
      {subtitle && <p className="text-muted-foreground text-lg max-w-xl mx-auto">{subtitle}</p>}
    </GlideSection>
  );
}

function LiveCard({ service }) {
  const Icon = service.icon;
  return (
    <motion.div
      variants={itemVariants}
      className="group relative bg-card border border-card-border rounded-2xl p-6 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 hover:-translate-y-1 transition-all duration-300 flex flex-col"
    >
      <div className="flex items-start justify-between mb-5">
        <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center shadow-lg shadow-primary/25">
          <Icon className="w-6 h-6 text-white" />
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Live
        </span>
      </div>
      <h3 className="text-foreground font-semibold text-lg mb-2">{service.title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed flex-1">{service.desc}</p>
      <Link href="/register">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary mt-5 cursor-pointer group-hover:gap-2.5 transition-all">
          Get started <ArrowRight className="w-4 h-4" />
        </span>
      </Link>
    </motion.div>
  );
}

function SoonCard({ service }) {
  const Icon = service.icon;
  return (
    <motion.div
      variants={itemVariants}
      className="bg-card/60 border border-dashed border-border rounded-2xl p-5"
    >
      <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center mb-4">
        <Icon className="w-5 h-5 text-muted-foreground" />
      </div>
      <h3 className="text-foreground font-semibold text-sm mb-1.5">{service.title}</h3>
      <p className="text-muted-foreground text-xs leading-relaxed mb-3">{service.desc}</p>
      <span className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
        Coming soon
      </span>
    </motion.div>
  );
}

function FeatureCard({ icon: Icon, title, description }) {
  return (
    <motion.div
      variants={itemVariants}
      className="group bg-card border border-card-border rounded-2xl p-6 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1 transition-all duration-300"
    >
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
        <Icon className="w-6 h-6 text-primary" />
      </div>
      <h3 className="text-foreground font-semibold text-base mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
    </motion.div>
  );
}

function StepCard({ number, title, description }) {
  return (
    <motion.div variants={itemVariants} className="flex flex-col items-center text-center">
      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-primary/25 mb-4">
        {number}
      </div>
      <h3 className="text-foreground font-semibold text-base mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed max-w-[240px]">{description}</p>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════ */

export default function LandingPage() {
  useEffect(() => {
    if (window.location.hash === "#how-it-works") {
      const el = document.getElementById("how-it-works");
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 100);
      }
    }
  }, []);

  const scrollToServices = () => {
    document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <SEOHead
        title="VConnectHub | One wallet for every digital service"
        description="Buy virtual numbers, grow your social media, top up airtime and data, and more, all from one wallet."
        url="https://www.vconnecthub.com/"
      />

      <PublicNavbar />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden pt-28 pb-16 md:pt-36 md:pb-24">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px] pointer-events-none -translate-y-1/2" />
        <div className="absolute top-1/2 right-0 w-[400px] h-[400px] bg-secondary/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...GLIDE_FAST, delay: 0.1 }}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-primary/30 bg-primary/5 text-primary text-xs font-medium mb-6"
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                </span>
                ALL-IN-ONE DIGITAL SERVICES
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...GLIDE, delay: 0.2 }}
                className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-foreground leading-[1.08] mb-6"
              >
                One wallet.{" "}
                <span className="text-gradient">Every digital service.</span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...GLIDE, delay: 0.35 }}
                className="text-muted-foreground text-lg leading-relaxed mb-8 max-w-md"
              >
                Virtual numbers, social media growth, airtime and data, and more, all in one place.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...GLIDE, delay: 0.45 }}
                className="flex flex-wrap gap-3 mb-8"
              >
                <Link href="/register">
                  <Button
                    size="lg"
                    className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white border-0 shadow-lg shadow-primary/25 px-6"
                  >
                    Get Started <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Button size="lg" variant="outline" className="px-6" onClick={scrollToServices}>
                  See Services
                </Button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ ...GLIDE, delay: 0.55 }}
                className="flex flex-wrap items-center gap-x-5 gap-y-2"
              >
                {[
                  { icon: Zap, label: "Instant delivery" },
                  { icon: ShieldCheck, label: "Secure payments" },
                  { icon: MessageCircle, label: "Live chat help" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Icon className="w-4 h-4 text-primary" />
                    {label}
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...GLIDE, delay: 0.3 }}
            >
              <ServiceGlobe />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Live today ── */}
      <section id="services" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Live today"
          title={
            <>
              Three services you can use <span className="text-gradient">right now</span>
            </>
          }
          subtitle="Create one account, fund one wallet, and use them all."
        />
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
          className="grid md:grid-cols-3 gap-5"
        >
          {LIVE_SERVICES.map((s) => (
            <LiveCard key={s.key} service={s} />
          ))}
        </motion.div>
      </section>

      {/* ── Coming next ── */}
      <section className="pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <GlideSection className="mb-8">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">What&apos;s coming next</h2>
          <p className="text-muted-foreground">Your wallet will work for all of these as they launch.</p>
        </GlideSection>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
          className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4"
        >
          {SOON_SERVICES.map((s) => (
            <SoonCard key={s.key} service={s} />
          ))}
        </motion.div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="py-24 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            badge="How it works"
            title={
              <>
                Up and running in <span className="text-gradient">minutes</span>
              </>
            }
          />
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-60px" }}
            className="relative grid sm:grid-cols-3 gap-10"
          >
            <div className="hidden sm:block absolute top-6 left-[calc(16.6%+1.5rem)] right-[calc(16.6%+1.5rem)] h-px bg-gradient-to-r from-transparent via-border to-transparent" />
            <StepCard
              number="1"
              title="Create your account"
              description="Sign up with your email or Google. It's free."
            />
            <StepCard
              number="2"
              title="Fund your wallet"
              description="Pay by card or bank transfer. Minimum ₦100 to get going."
            />
            <StepCard
              number="3"
              title="Use any service"
              description="Buy numbers, boost your pages or top up airtime, all from the same balance."
            />
          </motion.div>
        </div>
      </section>

      {/* ── Virtual numbers in action ── */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <GlideSection>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-muted text-muted-foreground text-xs font-medium mb-4">
              Virtual Numbers
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Get a verification code in <span className="text-gradient">a few taps</span>
            </h2>
            <p className="text-muted-foreground text-lg mb-6 max-w-md">
              Need a number to verify an app or website? Pick it, pay from your wallet, and your SMS code appears right on the page.
            </p>
            <ul className="space-y-3 mb-8">
              {[
                "Choose a country and the app you need",
                "Pay from your wallet",
                "Receive your SMS code on the page",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-foreground">
                  <span className="w-5 h-5 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                    <Check className="w-3 h-3 text-primary" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/register">
              <Button
                size="lg"
                className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white border-0 shadow-lg shadow-primary/25 px-6"
              >
                Try it free <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </GlideSection>

          <LiveOrderDemo />
        </div>
      </section>

      {/* ── Supported apps ── */}
      <section className="pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          badge="Supported apps"
          title="Works with the apps you use"
          subtitle="Verification numbers for popular apps and websites."
        />
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3"
        >
          {services.slice(0, 12).map((s) => (
            <motion.div
              key={s.id}
              variants={itemVariants}
              whileHover={{ y: -4, scale: 1.03 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-card hover:border-primary/40 hover:bg-primary/5 transition-colors group cursor-default"
            >
              <img src={s.icon} alt={s.name} className="w-8 h-8 object-contain" />
              <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors font-medium">
                {s.name}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── Why VConnectHub ── */}
      <section className="py-24 bg-muted/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeading
            badge="Why VConnectHub"
            title={
              <>
                Everything you need, <span className="text-gradient">in one place</span>
              </>
            }
            subtitle="One account and one balance for all your digital services."
          />
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-60px" }}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            <FeatureCard
              icon={Zap}
              title="Instant delivery"
              description="Numbers, boosts and top-ups start the moment you pay."
            />
            <FeatureCard
              icon={ShieldCheck}
              title="Secure payments"
              description="Payments go through trusted payment partners. We never see your card details."
            />
            <FeatureCard
              icon={Wallet}
              title="One wallet for everything"
              description="Fund once and use the same balance across every service."
            />
            <FeatureCard
              icon={CreditCard}
              title="Pay as you go"
              description="Top up and pay only for what you use. No subscriptions."
            />
          </motion.div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-4">
        <GlideSection>
          <div className="max-w-2xl mx-auto text-center bg-gradient-to-br from-primary/10 to-secondary/10 border border-primary/20 rounded-3xl p-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Ready to get started?</h2>
            <p className="text-muted-foreground text-lg mb-8">
              Create your free account and use every service from one wallet.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link href="/register">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-white border-0 shadow-lg shadow-primary/25 px-8"
                >
                  Get Started Free <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="px-8">
                  View Pricing
                </Button>
              </Link>
            </div>
          </div>
        </GlideSection>
      </section>

      <Footer />
    </div>
  );
}