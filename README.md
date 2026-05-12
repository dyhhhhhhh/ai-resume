# AI 智能简历分析平台

面向招聘筛选场景的全栈 Web 应用，支持 PDF 简历批量上传、AI 结构化信息提取、岗位匹配评分、候选人管理、候选人对比和多 JD 评分对比。

本项目用于 Sidereus AI 全栈工程师笔试演示，重点展示前端工程能力、全栈整合能力、SSE 流式交互、AI 集成和工程化文档完整度。

## 1. 核心功能

- 注册登录，默认演示账号密码均为 `daiyingheng`。
- PDF 简历拖拽上传、点击上传、批量上传和上传进度展示。
- PDF 文本解析、清洗和结构化预处理。
- AI 通过 SSE 流式返回简历信息提取结果。
- 支持手动修正 AI 提取出的候选人信息。
- JD 编辑器支持岗位描述、必备技能、加分技能配置。
- AI 生成综合匹配度评分、维度子评分和候选人评语。
- 候选人列表支持表格 / 卡片视图、搜索、筛选、排序和分页。
- 候选人详情页展示解析信息、评分详情和原始 PDF 预览。
- 候选人状态管理：待筛选、初筛通过、面试中、已录用、已淘汰。
- 候选人对比：选择 2-3 人并排对比评分和关键信息。
- 多 JD 对比：同一候选人在多个岗位下的评分对比。
- 亮色 / 暗色主题、骨架屏、快捷键、动画过渡。

## 2. 技术选型

### 前端

- Next.js 15
- React 18+
- TypeScript
- Tailwind CSS
- Zustand
- SWR
- Recharts
- react-pdf 或 PDF.js
- Framer Motion

### 后端

- NestJS
- TypeScript
- Prisma
- Supabase Postgres
- Supabase Storage
- JWT + httpOnly Cookie
- bcrypt
- OpenAI API
- Server-Sent Events

### 部署

- 前端：Vercel Hobby
- 后端：Render Free Web Service
- 数据库：Supabase Free Postgres
- 文件存储：Supabase Storage 私有 bucket

## 3. 技术选型理由

- Next.js 与 React/TypeScript 契合前端岗位考察重点，适合展示组件设计、路由组织、状态管理和响应式 UI。
- NestJS 具备模块化结构，适合在 24 小时笔试中快速组织认证、上传、AI、评分、候选人管理等后端能力。
- Supabase Postgres 提供免费 Postgres 数据库，配合 Prisma 能同时满足本地开发、线上演示和清晰的数据模型表达。
- Supabase Storage 避免把 PDF 文件保存在 Render 免费实例的临时文件系统中。
- SSE 比轮询更适合展示 AI 提取和评分过程，能体现全栈联调和实时交互能力。
- Zustand + SWR 分别处理全局 UI 状态和服务端数据缓存，职责清晰，代码量可控。

## 4. 项目结构

```text
ai-resume/
  apps/
    web/                 # Next.js 15 前端工作台
    api/                 # NestJS API、SSE、AI 编排
  packages/
    shared/              # 前后端共享类型、枚举、常量
  prisma/
    schema.prisma
    seed.ts
  docs/
    assets/
  ALL.md                 # 原始笔试题目
  REQUIREMENTS.md        # 需求文档
  TECHNICAL.md           # 技术文档
  UI_INTERACTION.md      # UI 交互文档
  DEPLOYMENT.md          # 部署文档
  AGENTS.md              # 协作与代码规范
  README.md
```

## 5. 本地开发

### 5.1 环境要求

- Node.js 20+
- pnpm
- Supabase 项目
- OpenAI API Key

### 5.2 后端环境变量

```text
NODE_ENV=development
PORT=3001
DATABASE_URL=
DIRECT_URL=
JWT_SECRET=local-dev-secret
CORS_ORIGIN=http://localhost:3000
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=resumes
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

### 5.3 前端环境变量

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

### 5.4 启动流程

```bash
pnpm install
pnpm --filter api prisma:generate
pnpm --filter api prisma:migrate
pnpm --filter api prisma:seed
pnpm --filter api dev
pnpm --filter web dev
```

本地访问：

- 前端：http://localhost:3000
- 后端：http://localhost:3001

常用校验命令：

```bash
pnpm --filter @ai-resume/shared test
pnpm --filter api test
pnpm --filter api build
pnpm --filter web lint
pnpm --filter web build
```

## 6. 部署方式

### 6.1 Supabase

- 创建 Supabase 项目。
- 创建私有 Storage bucket：`resumes`。
- 配置 `DATABASE_URL`、`DIRECT_URL`、`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`。
- 执行 Prisma migration 和 seed，创建默认账号 `daiyingheng / daiyingheng`。

### 6.2 Render

- 创建 Render Free Web Service。
- 连接 GitHub 仓库。
- Root Directory 建议保持仓库根目录，便于访问 `packages/shared` 和根目录 `prisma/schema.prisma`。
- 配置后端环境变量。
- 部署 NestJS API。

### 6.3 Vercel

- 创建 Vercel 项目。
- 作为 monorepo 导入仓库，前端应用位于 `apps/web`。
- 配置 `NEXT_PUBLIC_API_BASE_URL` 指向 Render 后端地址。
- 部署 Next.js 前端。

详细部署步骤见 `DEPLOYMENT.md`。

## 7. 关键技术决策

- 使用自建认证而不是 Supabase Auth：默认账号是普通用户名 `daiyingheng`，自建认证更直接，也便于展示 NestJS 鉴权、Cookie 和用户隔离设计。
- 使用 Supabase Postgres 而不是 SQLite：SQLite 适合本地开发，但线上免费平台的本地文件系统不稳定；Supabase 更适合公开演示。
- 使用 Supabase Storage 保存 PDF：Render 免费实例本地文件会在重启、休眠、重新部署后丢失。
- 使用 SSE 返回 AI 过程：让用户能实时看到 AI 提取和评分阶段，避免长时间等待无反馈。
- 业务接口按登录用户隔离数据：避免不同演示账号之间互相看到候选人和 JD。

## 8. 演示路径

建议按以下顺序演示：

1. 使用 `daiyingheng / daiyingheng` 登录。
2. 批量上传 5 份 PDF 简历，观察上传进度和状态。
3. 查看 AI 信息提取的 SSE 流式过程。
4. 手动修正候选人结构化信息。
5. 创建 JD，填写岗位描述、必备技能和加分技能。
6. 对候选人发起 AI 匹配评分。
7. 在列表页搜索、筛选、排序并切换表格 / 卡片视图。
8. 进入详情页查看 PDF 预览、评分图表和 AI 评语。
9. 更新候选人状态。
10. 对比 2-3 位候选人，并展示多 JD 对比结果。

## 9. 提交信息

最终提交给面试官的信息包括：

- GitHub 公开仓库地址。
- 线上演示地址。
- 姓名与联系方式。

提交前需要确认：

- README 信息完整。
- 前后端线上地址均可访问。
- 默认账号可以登录。
- 主要业务链路可演示。
- 仓库没有提交 `.env` 或真实密钥。

## 10. 安全与隐私

- 本项目仅用于招聘笔试评估。
- 不上传真实敏感简历作为演示数据。
- 演示用 PDF 应使用脱敏样例。
- 不在仓库中提交 OpenAI Key、Supabase service role key、数据库连接串或任何真实凭据。

## 11. 当前实现说明

- 已实现 pnpm workspace，包含 `web`、`api`、`shared` 三个 package。
- PDF 原文件通过后端写入 Supabase Storage 私有 bucket，前端预览走 `/api/resumes/:id/file` 鉴权跳转。
- AI 信息提取和岗位评分均为 SSE：缺少 `OPENAI_API_KEY` 时返回明确业务错误，测试环境使用确定性 fake provider。
- 密码使用 bcrypt 哈希格式保存，代码采用 `bcryptjs` 避免 Render/Vercel 免费环境 native build 不稳定。
