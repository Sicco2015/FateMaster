"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const links = [
  { href: "/workspace/bazi", label: "八字" },
  { href: "/workspace/ziwei", label: "紫微" },
  { href: "/workspace/liuyao", label: "六爻" },
  { href: "/workspace/meihua", label: "梅花" },
  { href: "/workspace/qimen", label: "奇门" },
  { href: "/workspace/tarot", label: "塔罗" },
  { href: "/workspace/huangli", label: "黄历" },
  { href: "/workspace/agent", label: "AI Agent" },
];

export function SiteHeader() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  async function handleSignOut() {
    await authClient.signOut();
    router.refresh();
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand">
          FateMaster
        </Link>
        <nav className="nav-links">
          {links.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="auth-slot">
          {isPending ? (
            <span className="auth-pending">…</span>
          ) : user ? (
            <>
              <div className="user-chip" title={user.email}>
                <span className="user-avatar" aria-hidden>
                  {(user.name || user.email || "?").slice(0, 1).toUpperCase()}
                </span>
                <span className="user-meta">
                  <span className="user-name">{user.name || "用户"}</span>
                  <span className="user-email">{user.email}</span>
                </span>
              </div>
              <button type="button" className="login-link logout-btn" onClick={handleSignOut}>
                退出
              </button>
            </>
          ) : (
            <Link href="/login" className="login-link">
              登录
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
