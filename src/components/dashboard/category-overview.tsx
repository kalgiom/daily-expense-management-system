"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { formatToman } from "@/lib/utils";

/* ─── نوع داده ─── */
export interface CategoryDataItem {
  name: string;
  total: number;
  percent: number;
  color: string;
}

/* ═══════════════════ تولتیپ سفارشی ═══════════════════ */

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: CategoryDataItem }>;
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

/* ═══════════════════ تحلیل دسته‌بندی‌ها ═══════════════════ */

interface CategoryOverviewProps {
  data: CategoryDataItem[];
}

export default function CategoryOverview({ data }: CategoryOverviewProps) {
  const hasData = data.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm">
      {/* هدر کارت */}
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="font-bold text-foreground text-base">
          تحلیل دسته‌بندی‌ها
        </h2>
        <p className="text-xs text-muted mt-0.5">
          سهم هر دسته‌بندی از کل هزینه‌ها
        </p>
      </div>

      {hasData ? (
        /* ─── محتوای واقعی ─── */
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* ستون نمودار (۳ از ۵) */}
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

            {/* ستون لیست (۲ از ۵) */}
            <div className="lg:col-span-2">
              <p className="text-sm font-medium text-muted mb-4">
                سهم دسته‌بندی‌ها
              </p>
              <div className="space-y-3">
                {data.map((item) => (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="text-foreground">{item.name}</span>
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
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ─── حالت خالی ─── */
        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className="lg:col-span-3">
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
                  نمودار سهم دسته‌بندی‌ها
                </p>
                <p className="text-xs text-slate-400 text-center max-w-xs leading-relaxed">
                  پس از ثبت هزینه و تعریف دسته‌بندی، نمودار دایره‌ای تحلیل
                  دسته‌بندی‌ها در اینجا نمایش داده می‌شود.
                </p>
              </div>
            </div>
            <div className="lg:col-span-2">
              <p className="text-sm font-medium text-muted mb-4">
                سهم دسته‌بندی‌ها
              </p>
              <div className="py-10 text-center">
                <p className="text-xs text-slate-400 leading-relaxed">
                  پس از ثبت هزینه، نام دسته‌بندی، درصد سهم و نوار پیشرفت
                  به‌صورت خودکار تکمیل می‌شوند.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}