import { cn } from "@/lib/utils";

/* ─── نوع رنگ کارت ─── */
type ColorVariant = "blue" | "green" | "purple" | "orange";

/* ─── تنظیمات رنگی هر نوع ─── */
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
};

/* ═══════════════════ کارت آمار ═══════════════════ */
interface StatCardProps {
  title: string;
  icon: React.ReactNode;
  color: ColorVariant;
  /** مقدار نمایشی — اگر نباشد «—» نشان داده می‌شود */
  value?: string;
  /** توضیح کوتاه زیر مقدار — اگر نباشد متن پیش‌فرض */
  description?: string;
}

export default function StatCard({
  title,
  icon,
  color,
  value,
  description,
}: StatCardProps) {
  const c = colorStyles[color];
  const hasValue = !!value;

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

      {/* مقدار — opacity کامل وقتی داده واقعی هست */}
      <p
        className={cn(
          "text-2xl font-bold",
          hasValue ? "text-foreground" : "text-foreground/20"
        )}
      >
        {value ?? "\u2014"}
      </p>

      {/* توضیح */}
      <p className="text-xs text-muted mt-1.5">
        {description ?? "در انتظار ثبت هزینه"}
      </p>
    </div>
  );
}