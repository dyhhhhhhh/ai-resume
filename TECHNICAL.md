# AI 智能简历分析平台技术文档

## 1. 技术目标

本项目采用前后端分离架构，实现一个可公开访问的 AI 简历分析系统。技术方案需要满足：

- 支持 PDF 批量上传、解析和存储。
- 支持 AI 信息提取与岗位匹配评分。
- 支持 SSE 流式返回 AI 处理过程。
- 支持注册登录和默认演示账号。
- 使用免费数据库方案完成线上部署。
- 保持代码结构清晰，便于面试时解释设计思路。

## 2. 技术选型

### 2.1 前端

- 框架：Next.js 15
- UI 运行时：React 18+
- 语言：TypeScript
- 样式：Tailwind CSS
- 状态管理：Zustand
- 数据请求：SWR
- 图表：Recharts
- PDF 预览：react-pdf 或 PDF.js
- 动画：Framer Motion

### 2.2 后端

- 框架：NestJS
- 语言：TypeScript
- API 风格：RESTful API
- 流式通信：Server-Sent Events
- ORM：Prisma
- 数据库：Supabase Postgres
- 文件存储：Supabase Storage
- PDF 解析：pdf-parse 或同类 Node.js PDF 文本解析库
- 密码加密：bcrypt 哈希格式（实现使用 `bcryptjs`，避免 native build 影响免费部署）
- 登录态：JWT + httpOnly Cookie
- AI 模型：OpenAI API

### 2.3 部署

- 前端：Vercel Hobby
- 后端：Render Free Web Service
- 数据库：Supabase Free Postgres
- 文件：Supabase Storage 私有 bucket
- 配置：环境变量注入，不在代码中硬编码密钥

### 2.4 技术选型理由

- Next.js + TypeScript 贴合前端岗位考察重点，便于展示组件拆分、类型安全、路由组织和数据请求策略。
- NestJS 比纯 Express 更适合按模块拆分认证、上传、AI、评分、候选人和文件存储逻辑，代码结构更利于面试讲解。
- Supabase Postgres 是免费可用的线上 Postgres，配合 Prisma 能清晰表达数据模型，也避免 SQLite 在免费部署平台上的持久化问题。
- Supabase Storage 用于保存 PDF 和缩略图，避免 Render Free Web Service 本地文件系统重启后丢失文件。
- SSE 适合 AI 长耗时任务的阶段反馈，比轮询更能体现流式交互和全栈联调能力。
- Zustand 负责全局 UI 状态，SWR 负责服务端数据缓存，职责分离，代码量适合 24 小时笔试。
- Recharts、react-pdf/PDF.js 和 Framer Motion 覆盖图表、PDF 预览和细节动效，能对齐原题对视觉和交互体验的评分项。

## 3. 系统架构

系统分为四层：

1. 前端应用层：负责页面渲染、交互状态、表单、上传进度、SSE 消费、图表展示。
2. 后端 API 层：负责认证、业务 API、PDF 解析、AI 调用编排、数据库读写、文件上传。
3. 数据与文件层：Supabase Postgres 保存结构化数据，Supabase Storage 保存 PDF 原文件和缩略图。
4. AI 服务层：OpenAI API 负责简历信息提取、JD 匹配评分和 AI 评语生成。

## 4. 项目结构

```text
ai-resume/
  apps/
    web/
      app/
      components/
      hooks/
      lib/
      stores/
      styles/
    api/
      src/
        auth/
        resumes/
        jobs/
        scores/
        compare/
        ai/
        storage/
        prisma/
  packages/
    shared/
      types/
      constants/
  prisma/
    schema.prisma
    migrations/
    seed.ts
  docs/
    assets/
  ALL.md
  REQUIREMENTS.md
  TECHNICAL.md
  UI_INTERACTION.md
  DEPLOYMENT.md
  AGENTS.md
```

职责说明：

- `apps/web`：Next.js 前端应用。
- `apps/api`：NestJS 后端应用。
- `packages/shared`：前后端共享类型、枚举和稳定 API 契约。
- `prisma`：数据库模型、迁移和默认账号 seed。
- 根目录 Markdown：项目需求、技术、UI、部署和协作规范。

## 5. 核心数据模型

### 5.1 User

用于自建认证。

字段：

- `id`
- `username`
- `passwordHash`
- `createdAt`
- `updatedAt`

要求：

- 默认用户为 `daiyingheng`。
- 默认密码为 `daiyingheng`。
- 数据库只保存 bcrypt 哈希，不保存明文密码。

### 5.2 Resume

保存上传文件和解析状态。

字段：

- `id`
- `userId`
- `fileName`
- `fileUrl`
- `thumbnailUrl`
- `rawText`
- `cleanedText`
- `parseStatus`
- `extractStatus`
- `uploadedAt`
- `updatedAt`

状态：

- `uploaded`
- `parsing`
- `parsed`
- `extracting`
- `extracted`
- `failed`

### 5.3 CandidateProfile

保存 AI 提取后的候选人结构化信息。

字段：

- `id`
- `resumeId`
- `name`
- `phone`
- `email`
- `city`
- `education`
- `workExperiences`
- `skills`
- `projects`
- `status`
- `manualEdited`
- `updatedAt`

候选人状态：

- `pending`
- `screen_passed`
- `interviewing`
- `hired`
- `rejected`

### 5.4 JobDescription

保存 JD 配置。

字段：

- `id`
- `userId`
- `title`
- `description`
- `requiredSkills`
- `bonusSkills`
- `createdAt`
- `updatedAt`

### 5.5 ScoreResult

保存候选人与 JD 的评分结果。

字段：

- `id`
- `resumeId`
- `jobId`
- `overallScore`
- `skillScore`
- `experienceScore`
- `educationScore`
- `aiComment`
- `strengths`
- `weaknesses`
- `createdAt`

## 6. API 设计

### 6.1 认证接口

| 方法 | 路径 | 说明 | 登录要求 |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | 注册账号 | 否 |
| POST | `/api/auth/login` | 登录并写入 Cookie | 否 |
| POST | `/api/auth/logout` | 退出登录 | 是 |
| GET | `/api/auth/me` | 获取当前用户 | 是 |

登录要求：

- 用户名和密码不能为空。
- 登录成功后写入 httpOnly Cookie。
- 生产环境 Cookie 使用 `Secure`。
- 前后端跨域部署时 Cookie 使用 `SameSite=None`。
- 本地开发可使用 `SameSite=Lax`。

### 6.2 简历接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/resumes/upload` | 批量上传 PDF |
| GET | `/api/resumes` | 获取候选人列表 |
| GET | `/api/resumes/:id` | 获取候选人详情 |
| PATCH | `/api/resumes/:id` | 更新候选人信息或状态 |
| GET | `/api/resumes/:id/file` | 鉴权后生成 PDF 预览跳转地址 |
| GET | `/api/resumes/:id/extract/stream` | SSE 返回 AI 提取过程 |

列表查询参数：

- `keyword`
- `skill`
- `status`
- `sortBy`
- `sortOrder`
- `page`
- `pageSize`
- `view`

上传限制：

- 仅允许 PDF。
- 单次至少支持 5 个文件。
- 文件上传后进入解析流程。
- 解析成功后可触发 AI 信息提取。

### 6.3 JD 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/jobs` | 创建 JD |
| GET | `/api/jobs` | 获取 JD 列表 |
| GET | `/api/jobs/:id` | 获取 JD 详情 |
| PATCH | `/api/jobs/:id` | 更新 JD |
| DELETE | `/api/jobs/:id` | 删除 JD |

### 6.4 评分接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/scores` | 发起候选人与 JD 匹配评分 |
| GET | `/api/scores/:resumeId/stream` | SSE 返回评分过程 |
| GET | `/api/scores?resumeId=&jobId=` | 查询评分结果 |

### 6.5 对比接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/compare/candidates` | 对比 2-3 位候选人 |
| POST | `/api/compare/jobs` | 同一候选人对多个 JD 评分对比 |

## 7. SSE 流式通信

### 7.1 简历信息提取事件

事件类型：

- `started`：开始提取。
- `chunk`：返回部分结构化内容或阶段说明。
- `profile`：返回完整候选人结构化信息。
- `completed`：提取完成。
- `error`：提取失败。

前端行为：

- 收到 `started` 后展示 AI 分析中状态。
- 收到 `chunk` 后逐步渲染当前阶段结果。
- 收到 `profile` 后更新候选人详情。
- 收到 `completed` 后关闭流并刷新缓存。
- 收到 `error` 后展示失败原因和重试入口。

### 7.2 评分事件

事件类型：

- `started`
- `analyzing_skills`
- `analyzing_experience`
- `analyzing_education`
- `score`
- `completed`
- `error`

前端行为：

- 按阶段展示评分进度。
- 维度分数返回后实时更新图表。
- 最终结果写入候选人详情和列表评分字段。

## 8. AI 集成方案

### 8.1 信息提取

输入：

- 简历清洗后的文本。
- 目标 JSON 字段说明。
- 缺失字段处理要求。

输出：

- 基本信息。
- 教育背景。
- 工作经历。
- 技能标签。
- 项目经历。
- 置信度或缺失字段说明。

规则：

- AI 输出必须可解析为结构化 JSON。
- 无法识别的字段返回空值，不编造。
- 技能标签需要去重。
- 工作经历按时间倒序或原文顺序保存。

### 8.2 岗位评分

输入：

- 候选人结构化信息。
- JD 描述。
- 必备技能。
- 加分技能。

输出：

- 综合评分 0-100。
- 技能匹配度。
- 经验相关性。
- 教育背景契合度。
- 优势。
- 不足。
- AI 评语。

规则：

- 综合评分不直接等于三个子评分平均值，可以由 AI 综合判断。
- 子评分用于图表展示和候选人对比。
- AI 评语需要简洁、具体，避免泛泛而谈。

## 9. 前端状态设计

### 9.1 全局状态

使用 Zustand 保存：

- 当前用户。
- 主题模式。
- 候选人列表视图模式。
- 全局 Toast。
- 对比候选人选择状态。

### 9.2 服务端数据

使用 SWR 获取和缓存：

- 当前用户。
- 候选人列表。
- 候选人详情。
- JD 列表。
- 评分结果。

### 9.3 局部状态

页面组件内部保存：

- 上传队列。
- 上传进度。
- 表单输入。
- 当前打开的弹窗。
- SSE 当前阶段文本。

## 10. 安全与权限

- 除注册、登录接口外，所有业务接口都需要登录。
- 后端通过 JWT 校验当前用户。
- 数据查询必须按 `userId` 隔离。
- 密码使用 bcrypt 哈希。
- OpenAI Key、Supabase Key、JWT Secret 只放环境变量。
- Supabase Storage bucket 默认私有。
- 后端负责生成受控访问 URL，不直接暴露 service role key。
- 上传文件需要校验 MIME 类型和扩展名。
- API 返回错误时不能泄露密钥、连接串或堆栈详情。

## 11. 错误处理

统一错误类型：

- `VALIDATION_ERROR`
- `UNAUTHORIZED`
- `FORBIDDEN`
- `NOT_FOUND`
- `UPLOAD_FAILED`
- `PDF_PARSE_FAILED`
- `AI_EXTRACT_FAILED`
- `AI_SCORE_FAILED`
- `DATABASE_ERROR`
- `UNKNOWN_ERROR`

前端展示规则：

- 表单错误就近展示。
- 上传错误展示在文件队列中。
- 页面级错误展示重试按钮。
- AI/SSE 错误展示当前阶段和失败原因。
- 全局异常使用 Toast 提示。

## 12. 性能与体验

- PDF 上传使用队列展示进度。
- 候选人列表分页，默认每页 20 条。
- 搜索和筛选参数写入 URL query，便于刷新保持状态。
- 大量候选人时使用分页优先，必要时再接入虚拟滚动。
- AI 处理通过 SSE 渐进反馈，避免长时间无响应。
- 图表组件按需加载，降低首屏体积。
- PDF 预览在详情页懒加载。

## 13. 环境变量

前端：

- `NEXT_PUBLIC_API_BASE_URL`

后端：

- `DATABASE_URL`
- `DIRECT_URL`
- `JWT_SECRET`
- `COOKIE_DOMAIN`
- `CORS_ORIGIN`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `NODE_ENV`

说明：

- `SUPABASE_SERVICE_ROLE_KEY` 只能在后端使用。
- 前端不能暴露 service role key。
- `DATABASE_URL` 使用 Supabase pooler 连接。
- `DIRECT_URL` 用于 Prisma migration。
- `pnpm --filter api prisma:generate` 在未配置数据库时会使用本地占位连接串完成 Prisma Client 类型生成；迁移和运行服务仍必须配置真实 Supabase 连接串。

## 14. 测试策略

### 14.1 前端测试

重点覆盖：

- 登录态跳转。
- 上传文件类型校验。
- 候选人列表筛选、搜索、排序。
- 状态切换。
- AI 流式状态展示。
- 对比选择最多 3 人。

### 14.2 后端测试

重点覆盖：

- 注册登录。
- 默认账号 seed。
- JWT 鉴权。
- PDF 上传校验。
- 候选人 CRUD。
- JD CRUD。
- 评分结果保存。
- 非登录访问拦截。

### 14.3 联调测试

重点覆盖：

- 登录后完整上传流程。
- 上传 5 份 PDF。
- AI 提取 SSE 是否能正常结束。
- 评分 SSE 是否能正常结束。
- Vercel 前端访问 Render 后端时 Cookie 是否生效。
- Supabase Storage 文件是否可预览。

## 15. 参考资料

- Supabase Pricing：https://supabase.com/pricing
- Supabase Billing：https://supabase.com/docs/guides/platform/billing-on-supabase
- Supabase Prisma：https://supabase.com/docs/guides/database/prisma
- Render Free Deploy：https://render.com/docs/free
- Vercel Pricing：https://vercel.com/pricing
