import { cn } from "@/lib/utils";

/* ═══════════════════ کارت پیام Insight ═══════════════════ */

type InsightType = "info" | "success" | "warning" | "critical" | "tip";

const typeStyles: Record<
  InsightType,
  { bg: string; border: string; iconColor: string; iconBg: string }
> = {
  info: {
    bg: "bg-blue-50/60",
    border: "border-blue-200",
    iconColor: "text-blue-600",
    iconBg: "bg-blue-100",
  },
  success: {
    bg: "bg-emerald-50/60",
    border: "border-emerald-200",
    iconColor: "text-emerald-600",
    iconBg: "bg-emerald-100",
  },
  warning: {
    bg: "bg-amber-50/60",
    border: "border-amber-200",
    iconColor: "text-amber-600",
    iconBg: "bg-amber-100",
  },
  critical: {
    bg: "bg-rose-50/60",
    border: "border-rose-200",
    iconColor: "text-rose-600",
    iconBg: "bg-rose-100",
  },
  tip: {
    bg: "bg-violet-50/60",
    border: "border-violet-200",
    iconColor: "text-violet-600",
    iconBg: "bg-violet-100",
  },
};

const typeIcons: Record<InsightType, React.ReactNode> = {
  info: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  ),
  success: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  warning: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  ),
  critical: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
  tip: (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 18h6" />
      <path d="M10 22h4" />
      <path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14" />
    </svg>
  ),
};

interface InsightCardProps {
  type: InsightType;
  title?: string;
  children: React.ReactNode;
}

export default function InsightCard({
  type,
  title,
  children,
}: InsightCardProps) {
  const s = typeStyles[type];

  return (
    <div
      className={cn(
        "rounded-2xl border p-5 flex gap-3 items-start",
        s.bg,
        s.border
      )}
    >
      {/* آیکون */}
      <div
        className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
          s.iconBg,
          s.iconColor
        )}
      >
        {typeIcons[type]}
      </div>

      {/* محتوا */}
      <div className="flex-1 min-w-0">
        {title && (
          <p className="font-bold text-foreground text-sm mb-1">{title}</p>
        )}
        <div className="text-sm text-foreground/80 leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
}
