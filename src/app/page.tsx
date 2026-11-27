import Link from "next/link";
import { HeroActions } from "@/components/HeroActions";

const modules = [
  {
    href: "/workspace/bazi",
    title: "八字排盘",
    desc: "四柱、十神、纳音、大运。确定性引擎 + 真太阳时校正。",
    ready: true,
  },
  {
    href: "/workspace/ziwei",
    title: "紫微斗数",
    desc: "十二宫与星曜安星，宫位人生领域细读。",
    ready: true,
  },
  {
    href: "/workspace/liuyao",
    title: "六爻",
    desc: "一事一占，起卦解读当下事态。",
    ready: false,
  },
  {
    href: "/workspace/meihua",
    title: "梅花易数",
    desc: "日常决策与象意推演。",
    ready: false,
  },
  {
    href: "/workspace/qimen",
    title: "奇门遁甲",
    desc: "时机、方位与行动策略。",
    ready: false,
  },
  {
    href: "/workspace/tarot",
    title: "塔罗",
    desc: "抽牌与多风格解读（独立工具）。",
    ready: false,
  },
  {
    href: "/workspace/huangli",
    title: "黄历择日",
    desc: "宜忌查询与日期选择。",
    ready: false,
  },
  {
    href: "/workspace/agent",
    title: "命理 AI Agent",
    desc: "按问题选术数、调引擎、解读并追问。",
    ready: false,
  },
];

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <h1>FateMaster</h1>
        <p>
          确定性规则引擎先排盘，AI 再解读。本地 MySQL 持久化档案与历史，逐步还原完整命理工作台。
        </p>
        <HeroActions />
      </section>

      <section className="module-grid">
        {modules.map((m, i) => (
          <Link
            key={m.href}
            href={m.href}
            className={`module-card ${m.ready ? "" : "soon"}`}
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <h3>{m.title}</h3>
            <p>{m.desc}</p>
          </Link>
        ))}
      </section>
    </main>
  );
}
