import type { Metadata } from "next";
import { isAdminAuthenticated, isUsingDefaultDevPassword } from "@/lib/auth";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quản trị",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  return (
    <AdminDashboard
      initialAuthed={authed}
      usingDefaultPassword={isUsingDefaultDevPassword()}
    />
  );
}
