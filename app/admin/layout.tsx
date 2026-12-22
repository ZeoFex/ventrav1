import type { ReactNode } from "react";
import "./admin-console.css";

/** Shared frame for every /admin screen: scopes the console styles in admin-console.css. */
export default function AdminLayout({ children }: { children: ReactNode }) {
    return <div className="admin-console">{children}</div>;
}
