import { redirect } from "next/navigation";

/** /admin is the platform super-admin (it replaced the old admin.ventrapos.com app). */
export default function AdminIndexPage() {
    redirect("/admin/catalog");
}
