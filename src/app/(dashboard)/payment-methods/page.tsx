import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { getAllCustomPaymentMethods } from "@/lib/queries/payment-method-queries";
import PaymentMethodList from "@/components/payment-methods/payment-method-list";

/* ═══════════════════ صفحه مدیریت روش‌های پرداخت ═══════════════════ */

export const metadata = {
  title: "مدیریت روش‌های پرداخت",
};

export default async function PaymentMethodsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const customMethods = await getAllCustomPaymentMethods(session.user.id);

  return (
    <div className="space-y-6">
      {/* ─── هدر صفحه ─── */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          مدیریت روش‌های پرداخت
        </h1>
        <p className="text-muted mt-1">
          روش‌های پرداخت سفارشی خود را مدیریت کنید
        </p>
      </div>

      {/* ─── لیست روش‌های پرداخت ─── */}
      <PaymentMethodList customMethods={customMethods} />
    </div>
  );
}