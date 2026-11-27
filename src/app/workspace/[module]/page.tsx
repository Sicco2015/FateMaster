import Link from "next/link";

const titles: Record<string, { title: string; desc: string }> = {
  liuyao: {
    title: "六爻",
    desc: "一事一占模块脚手架。后续接入起卦与动爻解读。",
  },
  meihua: {
    title: "梅花易数",
    desc: "日常决策模块脚手架。后续接入体用与卦象推演。",
  },
  qimen: {
    title: "奇门遁甲",
    desc: "奇门起局模块脚手架。后续接入九宫与用神分析。",
  },
  tarot: {
    title: "塔罗",
    desc: "抽牌与多风格解读脚手架。独立于 Agent 工具链。",
  },
  huangli: {
    title: "黄历择日",
    desc: "宜忌与择日模块脚手架。",
  },
  agent: {
    title: "命理 AI Agent",
    desc: "编排层脚手架：选术数 → 调计算引擎 → AI 解读与追问。",
  },
};

export default async function ModuleStubPage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;
  const meta = titles[module];

  if (!meta) {
    return (
      <main className="page">
        <section className="panel">
          <h1>模块不存在</h1>
          <Link href="/" className="btn btn-ghost">
            返回首页
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <section className="panel stack">
        <h1>{meta.title}</h1>
        <p className="muted">{meta.desc}</p>
        <div className="cta-row">
          <Link href="/workspace/bazi" className="btn btn-primary">
            先体验八字排盘
          </Link>
          <Link href="/" className="btn btn-ghost">
            返回首页
          </Link>
        </div>
      </section>
    </main>
  );
}
