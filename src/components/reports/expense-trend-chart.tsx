"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatToman } from "@/lib/utils";
import type { ReportTrendItem } from "@/lib/queries/report-queries";

/* ═══════════════════ تولتیپ سفارشی ═══════════════════ */

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload: ReportTrendItem }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;

  return (
    <div
      className="bg-white border border-slate-200 rounded-lg px-4 py-3 shadow-lg text-sm"
      dir="rtl"
    >
      <p className="font-medium text-foreground mb-1">{label}</p>
      <p className="text-muted">{formatToman(d.total)}</p>
      <p className="text-xs text-slate-500 mt-1">
        {new Intl.NumberFormat("fa-IR").format(d.count)} تراکنش
      </p>
    </div>
  );
}

/* ═══════════════════ نمودار روند هزینه در زمان ═══════════════════ */

interface ExpenseTrendChartProps {
  data: ReportTrendItem[];
  /** نوع تجمیع — برای نمایش در زیرعنوان */
  mode: "daily" | "monthly";
}

export default function ExpenseTrendChart({
  data,
  mode,
}: ExpenseTrendChartProps) {
  const hasData = data.length > 0;
  const subtitle =
    mode === "daily"
      ? "تجمیه روزانه هزینه‌ها در بازه انتخاب‌شده"
      : "تجمیه ماهانه هزینه‌ها در بازه انتخاب‌شده";

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          روند هزینه در زمان
        </h2>
        <p className="text-xs text-muted mt-0.5">{subtitle}</p>
      </div>

      {hasData ? (
        <div className="p-6">
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  // در حالت روزانه چرخش میدهیم تا فیت شود
                  angle={mode === "daily" && data.length > 10 ? -45 : 0}
                  textAnchor={
                    mode === "daily" && data.length > 10 ? "end" : "middle"
                  }
                  height={mode === "daily" && data.length > 10 ? 60 : 30}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={{ stroke: "#e2e8f0" }}
                  tickFormatter={(value: number) => {
                    // نمایش مختصر مبلغ (مثلاً ۱.۲ م، ۵۰۰ ک)
                    if (value >= 1_000_000)
                      return `${new Intl.NumberFormat("fa-IR", {
                        maximumFractionDigits: 1,
                      }).format(value / 1_000_000)} م`;
                    if (value >= 1_000)
                      return `${new Intl.NumberFormat("fa-IR", {
                        maximumFractionDigits: 0,
                      }).format(value / 1_000)} ک`;
                    return new Intl.NumberFormat("fa-IR").format(value);
                  }}
                  width={50}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ fill: "#2563eb", r: 3 }}
                  activeDot={{ r: 6, fill: "#1d4ed8" }}
                  name="هزینه"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="p-6">
          <div
            className="bg-slate-50 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-3"
            style={{ height: 300 }}
          >
            <div className="w-14 h-14 bg-white rounded-full border border-slate-200 flex items-center justify-center">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-slate-400"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            </div>
            <p className="text-sm font-medium text-muted">
              روندی برای نمایش موجود نیست
            </p>
            <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
              در بازه انتخاب‌شده هزینه‌ای ثبت نشده است.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
