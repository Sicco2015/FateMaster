"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export function HeroActions() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;

  return (
    <div className="cta-row">
      <Link href="/workspace/bazi" className="btn btn-primary">
        开始八字排盘
      </Link>
      {isPending ? null : user ? (
        <span className="btn btn-ghost" style={{ cursor: "default" }}>
          已登录 · {user.name || user.email}
        </span>
      ) : (
        <Link href="/login" className="btn btn-ghost">
          登录账号
        </Link>
      )}
    </div>
  );
}
