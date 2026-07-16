import { cn } from "@/lib/utils";
import { formatToman } from "@/lib/utils";

/* ─── نوع رنگ کارت — هماهنگ با dashboard/stat-card.tsx ─── */
type ColorVariant = "blue" | "green" | "purple" | "orange" | "red" | "cyan";

const colorStyles: Record<
  ColorVariant,
  { bg: string; icon: string; border: string }
> = {
  blue: {
    bg: "bg-blue-50",
    icon: "text-blue-600",
    border: "border-blue-100",
  },
  green: {
    bg: "bg-emerald-50",
    icon: "text-emerald-600",
    border: "border-emerald-100",
  },
  purple: {
    bg: "bg-violet-50",
    icon: "text-violet-600",
    border: "border-violet-100",
  },
  orange: {
    bg: "bg-amber-50",
    icon: "text-amber-600",
    border: "border-amber-100",
  },
  red: {
    bg: "bg-rose-50",
    icon: "text-rose-600",
    border: "border-rose-100",
  },
  cyan: {
    bg: "bg-cyan-50",
    icon: "text-cyan-600",
    border: "border-cyan-100",
  },
};

/* ═══════════════════ کارت آماری گزارش ═══════════════════ */
interface ReportSummaryCardProps {
  title: string;
  icon: React.ReactNode;
  color: ColorVariant;
  /** مقدار عددی — اگر 0 باشد «—» نمایش داده می‌شود */
  amount?: number;
  /** آیا مقدار را با formatToman نمایش دهیم؟ */
  asToman?: boolean;
  /** متن جایگزین مقدار (مثلاً تعداد) */
  text?: string;
  /** توضیح کوتاه زیر مقدار */
  description?: string;
}

export default function ReportSummaryCard({
  title,
  icon,
  color,
  amount,
  asToman = true,
  text,
  description,
}: ReportSummaryCardProps) {
  const c = colorStyles[color];

  // مقدار نمایشی
  let displayValue: string;
  if (text !== undefined) {
    displayValue = text;
  } else if (amount !== undefined && amount > 0) {
    displayValue = asToman
      ? formatToman(amount)
      : new Intl.NumberFormat("fa-IR").format(amount);
  } else {
    displayValue = "\u2014";
  }

  const hasValue =
    (text !== undefined && text !== "") ||
    (amount !== undefined && amount > 0);

  return (
    <div
      className={cn(
        "bg-white rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md",
        c.border
      )}
    >
      {/* عنوان و آیکون */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm font-medium text-muted">{title}</p>
        <div
          className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
            c.bg,
            c.icon
          )}
        >
          {icon}
        </div>
      </div>

      {/* مقدار */}
      <p
        className={cn(
          "text-xl font-bold leading-tight",
          hasValue ? "text-foreground" : "text-foreground/20"
        )}
        dir="ltr"
        style={{ textAlign: "right" }}
      >
        {displayValue}
      </p>

      {/* توضیح */}
      {description && (
        <p className="text-xs text-muted mt-1.5">{description}</p>
      )}
    </div>
  );
}
