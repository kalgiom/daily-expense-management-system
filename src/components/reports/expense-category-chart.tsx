"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatToman } from "@/lib/utils";
import type { ReportCategoryItem } from "@/lib/queries/report-queries";

/* ═══════════════════ تولتیپ سفارشی ═══════════════════ */

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ReportCategoryItem }>;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;

  return (
    <div
      className="bg-white border border-slate-200 rounded-lg px-4 py-3 shadow-lg text-sm"
      dir="rtl"
    >
      <p className="font-medium text-foreground mb-1">{d.name}</p>
      <p className="text-muted">{formatToman(d.total)}</p>
      <p className="text-xs font-medium mt-1" style={{ color: d.color }}>
        {d.percent}٪
      </p>
    </div>
  );
}

/* ═══════════════════ نمودار سهم دسته‌بندی ═══════════════════ */

interface ExpenseCategoryChartProps {
  data: ReportCategoryItem[];
}

export default function ExpenseCategoryChart({
  data,
}: ExpenseCategoryChartProps) {
  const hasData = data.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          سهم دسته‌بندی‌ها از هزینه‌ها
        </h2>
        <p className="text-xs text-muted mt-0.5">
          توزیع هزینه‌ها بر اساس دسته‌بندی در بازه انتخاب‌شده
        </p>
      </div>

      {hasData ? (
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* ستون نمودار */}
            <div className="lg:col-span-3">
              <div style={{ width: "100%", height: 280 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={95}
                      dataKey="total"
                      nameKey="name"
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {data.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ستون لیست */}
            <div className="lg:col-span-2">
              <p className="text-sm font-medium text-muted mb-4">
                جزئیات دسته‌ها
              </p>
              <div className="space-y-3 max-h-[260px] overflow-y-auto">
                {data.map((item) => (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-foreground">{item.name}</span>
                      </div>
                      <span className="text-muted text-xs">{item.percent}٪</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${item.percent}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-muted mt-1" dir="ltr" style={{ textAlign: "right" }}>
                      {formatToman(item.total)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* حالت خالی */
        <div className="p-6">
          <div className="aspect-[4/3] bg-slate-50 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-3">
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
                <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                <path d="M22 12A10 10 0 0 0 12 2v10z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-muted">
              داده‌ای برای نمایش موجود نیست
            </p>
            <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
              در بازه زمانی انتخاب‌شده هزینه‌ای ثبت نشده است. بازه را تغییر دهید.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
