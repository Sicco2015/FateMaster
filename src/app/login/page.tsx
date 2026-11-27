"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") || "").trim();
    const password = String(fd.get("password") || "");
    const name = String(fd.get("name") || "User").trim();

    try {
      if (mode === "signup") {
        const { error: err } = await authClient.signUp.email({
          email,
          password,
          name,
        });
        if (err) throw new Error(err.message || "注册失败");
        setMessage("注册成功，正在进入…");
      } else {
        const { error: err } = await authClient.signIn.email({
          email,
          password,
        });
        if (err) throw new Error(err.message || "登录失败");
        setMessage("登录成功，正在进入…");
      }
      router.replace("/");
      router.refresh();
    } catch (err) {
      const text = err instanceof Error ? err.message : "操作失败";
      setError(
        text === "Failed to fetch"
          ? "无法连接认证服务。请确认打开的是本应用地址（当前多为 http://localhost:3001），不要用被 Grafana 占用的 3000 端口。"
          : text,
      );
    } finally {
      setLoading(false);
    }
  }

  async function signInGoogle() {
    setError(null);
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google 登录未配置。请在 .env 填写 GOOGLE_CLIENT_ID / SECRET。",
      );
    }
  }

  return (
    <main className="page">
      <section className="panel" style={{ maxWidth: 480 }}>
        <h1>{mode === "signin" ? "登录" : "注册"}</h1>
        <p className="muted">邮箱密码可用；Google 需配置 OAuth 客户端。</p>

        <form className="stack" onSubmit={onSubmit} style={{ marginTop: "1.25rem" }}>
          {mode === "signup" ? (
            <label>
              昵称
              <input name="name" required placeholder="你的名字" autoComplete="name" />
            </label>
          ) : null}
          <label>
            邮箱
            <input
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>
          <label>
            密码
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </label>

          <div className="cta-row">
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "处理中…" : mode === "signin" ? "登录" : "注册"}
            </button>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
                setMessage(null);
              }}
            >
              {mode === "signin" ? "去注册" : "去登录"}
            </button>
          </div>
        </form>

        <div className="cta-row" style={{ marginTop: "1rem" }}>
          <button className="btn btn-ghost" type="button" onClick={signInGoogle}>
            使用 Google 登录
          </button>
        </div>

        {message ? <p style={{ color: "var(--ok)" }}>{message}</p> : null}
        {error ? <p className="error">{error}</p> : null}
      </section>
    </main>
  );
}
