import { redirect } from "next/navigation";

export default function RootPage() {
  // middleware در صورت وجود نشست فعال، کاربر را از /login به /dashboard هدایت می‌کند
  redirect("/login");
}
