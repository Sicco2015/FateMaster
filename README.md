# FateMaster

本地命理工作台（独立实现，**非** [fatemaster.ai](https://fatemaster.ai) 官方源码）。核心思路对齐公开产品形态：**确定性排盘引擎先算盘，AI 再解读与追问**。

在线仓库：[https://github.com/Sicco2015/FateMaster](https://github.com/Sicco2015/FateMaster)

## 功能概览

| 模块 | 说明 | 状态 |
| --- | --- | --- |
| 八字排盘 | 真太阳时四柱、刑冲会合、五行、十神、神煞、大运/流年/流月；SiliconFlow 流式 AI 解读与模块追问 | 可用 |
| 紫微斗数 | 十二宫安星（iztro）、生年四化、本命盘/运势盘；AI 命盘分析与紫微问答；本地历史记录与导出 | 可用 |
| 登录注册 | Better Auth 邮箱密码（可选 Google OAuth） | 可用 |
| 六爻 / 梅花 / 奇门 / 塔罗 / 黄历 / Agent | 路由占位，后续扩展 | 脚手架 |

出生地支持本地城市库 + Open-Meteo / Photon / Nominatim 检索，用于真太阳时经纬度校正。

## 技术栈

- **前端 / 全栈**：Next.js 15（App Router）· React 19 · TypeScript · Tailwind CSS 4
- **数据库**：MySQL + Prisma
- **认证**：Better Auth
- **历法 / 八字**：`lunar-typescript`
- **紫微**：`iztro`
- **AI**：SiliconFlow（OpenAI 兼容接口，流式输出）

## 环境要求

- Node.js 20+
- 本机 MySQL（或兼容服务）
- SiliconFlow API Key（AI 功能需要）

## 快速启动

### 1. 克隆仓库

```bash
git clone https://github.com/Sicco2015/FateMaster.git
cd FateMaster
```

### 2. 安装依赖

```bash
npm install --legacy-peer-deps
```

### 3. 配置环境变量

复制示例文件并按本机情况修改：

```bash
cp .env.example .env
```

关键项说明：

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | MySQL 连接串，例如 `mysql://root:12345@localhost:3306/fatemaster` |
| `BETTER_AUTH_SECRET` | 认证密钥（生产环境请更换） |
| `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` | 应用访问地址，开发默认 `http://localhost:3001` |
| `SILICONFLOW_API_KEY` | [SiliconFlow](https://cloud.siliconflow.cn/account/ak) API Key |
| `SILICONFLOW_BASE_URL` | 默认 `https://api.siliconflow.cn/v1` |
| `SILICONFLOW_MODEL` | 默认如 `deepseek-ai/DeepSeek-V3.2` |

请先在 MySQL 中创建数据库，例如：

```sql
CREATE DATABASE fatemaster CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. 同步数据库表

```bash
npx prisma db push
```

### 5. 启动开发服务

本机若 3000 端口常被占用（如 Grafana），建议指定 3001，并与 `.env` 中的 `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` 保持一致：

```bash
npm run dev -- -p 3001
```

浏览器打开：[http://localhost:3001](http://localhost:3001)

健康检查：`GET /api/health`（应返回数据库已连接）。

## 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 开发模式（Turbopack） |
| `npm run build` | 生产构建 |
| `npm start` | 启动生产服务 |
| `npm run db:push` | 推送 Prisma schema 到数据库 |
| `npm run db:studio` | 打开 Prisma Studio |
| `npm run db:generate` | 重新生成 Prisma Client |

## 主要路由

| 路径 | 说明 |
| --- | --- |
| `/` | 首页模块入口 |
| `/login` | 登录 / 注册 |
| `/workspace/bazi` | 八字排盘与 AI 解读 |
| `/workspace/ziwei` | 紫微斗数排盘与 AI 解读 |
| `/api/bazi/calculate` | 八字排盘 API |
| `/api/ziwei/calculate` | 紫微排盘 API |
| `/api/geo/lookup` | 出生地检索 |

## 项目结构（简要）

```
src/
  app/                 # Next.js App Router 页面与 API
  components/bazi/     # 八字结果与追问 UI
  components/ziwei/    # 紫微盘面与结果 UI
  lib/bazi/            # 八字引擎、刑冲、神煞、真太阳时
  lib/ziwei/           # 紫微引擎封装（基于 iztro）
  lib/geo/             # 出生地检索
  lib/ai/              # SiliconFlow 流式调用
prisma/                # 数据模型
```

## 说明与免责

- 本仓库为学习与本地实验用途的独立实现，排盘结果与 AI 解读**仅供参考**，不构成决策建议。
- 请勿将 `.env` 中的密钥提交到 Git；仓库已忽略 `.env*`（保留 `.env.example` 作为模板）。

## License

Private / 按仓库所有者约定使用。
