# AI 智能简历分析平台部署文档

## 1. 部署目标

本项目采用免费或免费额度内的云服务完成线上演示部署：

- 前端部署到 Vercel Hobby。
- 后端部署到 Render Free Web Service。
- 数据库使用 Supabase Free Postgres。
- PDF 文件和缩略图使用 Supabase Storage。
- AI 能力通过 OpenAI API 调用。
- 默认演示账号为 `daiyingheng / daiyingheng`。

该部署方案适合笔试演示，不作为生产环境 SLA 承诺。

## 2. 部署架构

```text
Browser
  ↓
Vercel Frontend: Next.js
  ↓ HTTPS + Cookie
Render Backend: NestJS API
  ↓
Supabase Postgres + Supabase Storage
  ↓
OpenAI API
```

## 3. 服务选择

### 3.1 前端

- 平台：Vercel
- 方案：Hobby
- 用途：部署 Next.js 前端应用

### 3.2 后端

- 平台：Render
- 方案：Free Web Service
- 用途：部署 NestJS API、SSE、PDF 解析、AI 调用

### 3.3 数据库

- 平台：Supabase
- 方案：Free
- 类型：Postgres
- ORM：Prisma

### 3.4 文件存储

- 平台：Supabase Storage
- Bucket：`resumes`
- 权限：私有 bucket
- 用途：保存 PDF 原文件和首页缩略图

## 4. Supabase 配置

### 4.1 创建项目

1. 登录 Supabase。
2. 创建新项目。
3. 记录 Project URL。
4. 记录 anon key。
5. 记录 service role key。
6. 进入数据库连接设置，获取 Postgres 连接串。

### 4.2 数据库连接

后端需要两个数据库连接：

- `DATABASE_URL`：应用运行时连接，优先使用 Supabase pooler 连接串。
- `DIRECT_URL`：Prisma migration 使用的直连连接串。

要求：

- 密码中如果包含特殊字符，需要 URL encode。
- `DATABASE_URL` 和 `DIRECT_URL` 只配置在后端环境变量中。
- 不允许在前端暴露数据库连接串。

### 4.3 Storage Bucket

创建私有 bucket：

```text
resumes
```

用途：

- 保存上传的 PDF。
- 保存 PDF 首页缩略图。
- 后端通过 service role key 写入文件。
- 前端通过后端接口获取受控访问 URL。

安全要求：

- bucket 不公开。
- 前端不能直接持有 `SUPABASE_SERVICE_ROLE_KEY`。
- 下载或预览文件必须经过后端鉴权。

## 5. 数据迁移与默认账号

部署后需要执行 Prisma migration 和 seed。

目标：

- 创建数据库表结构。
- 创建默认用户：
  - 用户名：`daiyingheng`
  - 密码：`daiyingheng`

安全要求：

- seed 时使用 bcrypt 生成密码哈希。
- 数据库只保存 `passwordHash`。
- 不保存明文密码。

建议命令：

```bash
pnpm --filter api prisma:migrate
pnpm --filter api prisma:seed
```

如果项目脚本命名不同，以 `package.json` 中脚本为准。

## 6. 后端部署到 Render

### 6.1 创建 Web Service

1. 登录 Render。
2. 选择 New Web Service。
3. 连接 GitHub 仓库。
4. Root Directory 建议选择仓库根目录，后端构建通过 pnpm workspace filter 指向 `apps/api`。
5. Runtime 选择 Node.js。
6. Instance Type 选择 Free。

### 6.2 构建配置

建议配置：

```text
Build Command: pnpm install --frozen-lockfile && pnpm --filter api build
Start Command: pnpm --filter api start:prod
```

不建议把 Root Directory 直接设为 `apps/api`，因为后端依赖根目录 `prisma/schema.prisma` 和 `packages/shared`。

### 6.3 后端环境变量

```text
NODE_ENV=production
PORT=10000

DATABASE_URL=
DIRECT_URL=

JWT_SECRET=
COOKIE_DOMAIN=
CORS_ORIGIN=

SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=resumes

OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

说明：

- `CORS_ORIGIN` 填 Vercel 前端域名，例如 `https://your-app.vercel.app`。
- `COOKIE_DOMAIN` 可在前后端不同主域时谨慎配置；如果不确定，先不配置 domain，只设置 secure cookie。
- `JWT_SECRET` 使用随机长字符串。
- `PORT` 使用 Render 注入端口时，也可由代码读取 `process.env.PORT`。

### 6.4 CORS 与 Cookie

后端必须允许跨域 Cookie：

```text
origin: CORS_ORIGIN
credentials: true
```

生产环境 Cookie 建议：

```text
httpOnly: true
secure: true
sameSite: none
```

本地开发 Cookie 可使用：

```text
httpOnly: true
secure: false
sameSite: lax
```

### 6.5 SSE 注意事项

SSE 接口需要：

- 保持 HTTP 连接不提前关闭。
- 返回 `Content-Type: text/event-stream`。
- 禁用响应缓存。
- 每个事件使用稳定事件名和 JSON payload。
- 前端在完成或失败后主动关闭连接。

Render Free 服务存在冷启动，首次访问 SSE 可能较慢，文档和 README 中需要说明。

## 7. 前端部署到 Vercel

### 7.1 创建项目

1. 登录 Vercel。
2. Import GitHub Repository。
3. 选择前端应用目录：`apps/web`。
4. Framework Preset 选择 Next.js。
5. 部署环境选择 Production。

如果 Vercel 没有自动识别 pnpm workspace，可使用：

```text
Build Command: pnpm --filter web build
Output Directory: apps/web/.next
```

### 7.2 前端环境变量

```text
NEXT_PUBLIC_API_BASE_URL=https://your-api.onrender.com
```

要求：

- URL 不要以 `/` 结尾。
- 前端请求登录态接口时必须携带 Cookie。

前端 fetch/SWR 请求要求：

```text
credentials: include
```

### 7.3 部署后检查

部署完成后检查：

- 登录页是否能打开。
- 使用 `daiyingheng / daiyingheng` 是否能登录。
- 登录后刷新页面是否保持登录态。
- 前端是否能访问 Render API。
- 上传接口是否能访问 Supabase Storage。
- SSE 是否能正常流式返回。

## 8. OpenAI 配置

后端通过环境变量读取 OpenAI Key：

```text
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

要求：

- Key 只存在后端。
- 前端不直接调用 OpenAI。
- AI 调用失败时，后端返回业务错误，不暴露原始密钥或完整堆栈。
- 如果 OpenAI 额度不足，前端需要展示“AI 服务暂不可用”。

## 9. 本地开发配置

### 9.1 本地环境变量

后端 `.env` 示例：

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

前端 `.env.local` 示例：

```text
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

### 9.2 本地启动顺序

```bash
pnpm install
pnpm --filter api prisma:migrate
pnpm --filter api prisma:seed
pnpm --filter api dev
pnpm --filter web dev
```

默认访问：

- 前端：http://localhost:3000
- 后端：http://localhost:3001

## 10. 免费方案限制

### 10.1 Supabase Free

需要在 README 和部署文档中说明：

- 免费方案适合演示和小型项目。
- 免费项目数量有限。
- 数据库和 Storage 有免费额度限制。
- 免费项目闲置后可能暂停。
- 超出免费额度或长期运行不应作为生产承诺。

### 10.2 Render Free

需要说明：

- Free Web Service 闲置后会休眠。
- 休眠后首次请求会有冷启动。
- 免费服务本地文件系统是临时的。
- 因此不能把 PDF 或 SQLite 数据库长期保存在 Render 本地。
- 本项目使用 Supabase Postgres 和 Supabase Storage 规避持久化问题。

### 10.3 Vercel Hobby

需要说明：

- 适合个人和笔试项目部署。
- 受 Hobby 计划额度限制。
- 后端 API 不部署到 Vercel，而是部署到 Render，避免长连接和后端任务限制影响 SSE。

## 11. 部署验收清单

### 11.1 Supabase

- 已创建 Supabase 项目。
- 已配置 Postgres 连接串。
- 已创建 `resumes` 私有 bucket。
- Prisma migration 执行成功。
- seed 默认账号成功。

### 11.2 Render

- 后端服务部署成功。
- 环境变量完整。
- `/api/auth/me` 未登录返回未授权。
- `/api/auth/login` 可成功登录。
- SSE 接口不会被立即断开。

### 11.3 Vercel

- 前端部署成功。
- `NEXT_PUBLIC_API_BASE_URL` 指向 Render API。
- 登录态 Cookie 能跨域生效。
- 刷新页面后仍能识别当前用户。

### 11.4 业务链路

- 默认账号可登录。
- 可上传 PDF。
- PDF 文件写入 Supabase Storage。
- 简历数据写入 Supabase Postgres。
- AI 信息提取可返回流式状态。
- JD 创建成功。
- 候选人评分成功。
- 候选人详情和对比页可访问。

## 12. 提交前线上核验

提交给面试官前，按以下顺序检查：

- GitHub 仓库为公开状态，README 位于仓库根目录。
- README 中的本地启动、部署方式、线上地址和关键技术决策与实际实现一致。
- Vercel 前端地址可公开访问。
- Render 后端服务已部署成功，冷启动后 API 可访问。
- Supabase 项目未暂停，数据库表结构和默认账号 seed 已完成。
- Supabase Storage 私有 bucket `resumes` 已创建，上传文件能被后端写入和读取。
- 默认账号 `daiyingheng / daiyingheng` 可以登录线上系统。
- 至少准备一组脱敏演示简历和一条 JD，确保评审时能直接展示完整链路。
- 仓库中没有提交 `.env`、OpenAI Key、Supabase service role key、数据库连接串或真实简历。
- 提交给面试官的信息包含 GitHub 仓库地址、线上演示地址、姓名和联系方式。

## 13. 常见问题

### 13.1 登录成功但刷新后变成未登录

检查：

- 前端请求是否设置 `credentials: include`。
- 后端 CORS 是否设置 `credentials: true`。
- Cookie 是否设置 `SameSite=None` 和 `Secure=true`。
- `CORS_ORIGIN` 是否精确匹配 Vercel 域名。

### 13.2 Render 首次访问很慢

这是 Render Free Web Service 冷启动导致。等待服务唤醒后再次访问即可。

### 13.3 PDF 上传后文件丢失

不要把文件只保存在 Render 本地目录。Render Free 的本地文件系统不适合持久化文件，必须上传到 Supabase Storage。

### 13.4 Prisma 连接 Supabase 失败

检查：

- `DATABASE_URL` 是否使用 pooler 连接串。
- `DIRECT_URL` 是否使用 migration 可用的直连连接串。
- 数据库密码是否正确 URL encode。
- Supabase 项目是否处于暂停状态。

### 13.5 SSE 无返回或中断

检查：

- 后端是否正确设置 `text/event-stream`。
- 反向代理或平台是否提前超时。
- 前端是否在请求中携带登录 Cookie。
- AI 调用是否抛错但未转换为 SSE `error` 事件。

## 14. 参考资料

- Supabase Pricing：https://supabase.com/pricing
- Supabase Billing：https://supabase.com/docs/guides/platform/billing-on-supabase
- Supabase Prisma：https://supabase.com/docs/guides/database/prisma
- Render Free Deploy：https://render.com/docs/free
- Vercel Pricing：https://vercel.com/pricing
