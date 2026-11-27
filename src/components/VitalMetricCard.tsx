import type { ReactNode } from "react";
import { motion } from "motion/react";
import { AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";

interface VitalMetricCardProps {
  label: string;
  value: string;
  unit?: string;
  baselineText: string;
  statusNote: string;
  tone: "normal" | "warning" | "critical";
  icon: ReactNode;
  accentVariant?: "primary" | "deep" | "emerald" | "forest";
  floatDelayClass?: string;
  entranceIndex?: number;
}

export function VitalMetricCard({
  label,
  value,
  unit,
  baselineText,
  statusNote,
  tone,
  icon,
  accentVariant = "primary",
  floatDelayClass = "arova-float-delay-1",
  entranceIndex = 0,
}: VitalMetricCardProps) {
  const iconContainerClass =
    tone === "critical"
      ? "bg-red-50 border-red-200 text-red-700"
      : tone === "warning"
      ? "bg-amber-50 border-amber-200 text-amber-700"
      : accentVariant === "deep"
      ? "bg-gradient-to-br from-[#1B4332] to-[#163D2B] border-[#163D2B] text-white shadow-xs"
      : accentVariant === "emerald"
      ? "bg-[#EAF7EF] border-[#52B788]/45 text-[#163D2B]"
      : accentVariant === "forest"
      ? "bg-[#EAF7EF] border-[#BCE0CB] text-[#2E8B57]"
      : "bg-gradient-to-br from-[#52B788] to-[#2E8B57] border-[#2E8B57] text-white shadow-xs";

  const toneText =
    tone === "critical"
      ? "text-red-700"
      : tone === "warning"
      ? "text-amber-700"
      : "text-[#1B4332]";

  const cardBorderClass =
    tone === "critical"
      ? "border-red-200 hover:border-red-300"
      : tone === "warning"
      ? "border-amber-200 hover:border-amber-300"
      : "border-arova-sage hover:border-[#52B788]/75";

  const footerBgClass =
    tone === "critical"
      ? "bg-red-50/60 border-red-100"
      : tone === "warning"
      ? "bg-amber-50/60 border-amber-100"
      : "bg-gradient-to-r from-[#EAF7EF]/85 to-white border-arova-border";

  const StatusIcon =
    tone === "critical"
      ? ShieldAlert
      : tone === "warning"
      ? AlertCircle
      : CheckCircle2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.48,
        delay: entranceIndex * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="h-full"
    >
      <div
        className={`arova-float-card ${floatDelayClass} h-full bg-white border ${cardBorderClass} rounded-2xl overflow-hidden flex flex-col justify-between`}
      >
        <div className="p-5 pb-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[13px] font-semibold tracking-tight text-arova-muted leading-snug">
              {label}
            </span>
            <span
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconContainerClass}`}
              aria-hidden="true"
            >
              {icon}
            </span>
          </div>

          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-3xl sm:text-[34px] leading-none font-bold tracking-tight text-arova-text font-mono tabular-nums capitalize truncate">
              {value}
            </span>
            {unit && (
              <span className="text-sm font-semibold text-[#1B4332]/80 font-mono shrink-0">
                {unit}
              </span>
            )}
          </div>
        </div>

        <div
          className={`px-5 py-3 border-t ${footerBgClass} flex items-center justify-between gap-2 text-xs`}
        >
          <span className="text-arova-muted font-medium truncate">{baselineText}</span>
          <span
            className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${toneText}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{statusNote}</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
}
