# AGENTS.md

## 1. 基本要求

- 使用中文沟通、解释和维护项目文档。
- 代码标识符、文件名、API 字段、数据库字段、提交信息使用英文。
- 开始任何开发前，先阅读：
  - `ALL.md`
  - `README.md`
  - `REQUIREMENTS.md`
  - `TECHNICAL.md`
  - `UI_INTERACTION.md`
  - `DEPLOYMENT.md`
- `ALL.md` 是原始笔试题目，不要修改。
- 不要在代码、文档或提交记录中暴露真实密钥、数据库连接串、OpenAI Key、Supabase service role key。

## 2. 项目目标

本项目是 AI 智能简历分析平台，用于招聘笔试展示。核心能力包括：

- 注册登录，默认账号密码均为 `daiyingheng`。
- PDF 简历批量上传、解析和预览。
- AI 简历信息提取。
- JD 配置与 AI 匹配评分。
- 候选人列表、详情、状态管理和对比。
- 多 JD 评分对比。
- SSE 流式反馈。
- Supabase Postgres + Supabase Storage 免费部署方案。

## 3. 技术栈约束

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
- bcrypt
- JWT + httpOnly Cookie
- OpenAI API
- Server-Sent Events

### 部署

- 前端：Vercel Hobby
- 后端：Render Free Web Service
- 数据库：Supabase Free Postgres
- 文件存储：Supabase Storage 私有 bucket

## 4. 推荐项目结构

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
  README.md
```

## 5. 模块边界

- `apps/web` 只负责前端页面、交互、状态和请求封装。
- `apps/api` 只负责后端接口、认证、业务逻辑、数据库、文件和 AI 编排。
- `packages/shared` 只放前后端共享的稳定类型、枚举、常量。
- 不要把 UI 私有类型放进 `packages/shared`。
- 不要让前端直接访问 Supabase service role key。
- 不要让前端直接调用 OpenAI API。

## 6. 前端代码规范

- 所有 React 组件使用 TypeScript。
- 组件文件使用 PascalCase，例如 `CandidateTable.tsx`。
- Hook 使用 `use` 前缀，例如 `useCandidateFilters.ts`。
- API 请求封装在 `apps/web/lib/api`。
- Zustand store 放在 `apps/web/stores`。
- 页面级组件负责组合，不堆积复杂业务逻辑。
- 复杂交互拆成组件、Hook 或工具函数。
- SWR 用于服务端数据缓存，Zustand 用于全局 UI 状态。
- 表单、Loading、Error、Empty 状态必须完整处理。
- 不使用纯原生 HTML 样式，优先复用 Tailwind 设计规则和基础组件。

## 7. 后端代码规范

- NestJS 按业务模块组织：
  - `auth`
  - `resumes`
  - `jobs`
  - `scores`
  - `compare`
  - `ai`
  - `storage`
  - `prisma`
- Controller 只处理 HTTP 入参、鉴权上下文和响应。
- Service 负责业务逻辑。
- DTO 负责入参校验。
- Prisma 访问集中在 Service 或专门 repository 层。
- AI 调用逻辑放在 `ai` 模块，不要散落在业务模块中。
- Supabase Storage 操作放在 `storage` 模块。
- 所有业务数据查询必须按当前 `userId` 隔离。

## 8. 命名规范

- 文件和目录：kebab-case 或框架约定。
- React 组件：PascalCase。
- TypeScript 类型和接口：PascalCase。
- 函数、变量、字段：camelCase。
- 数据库表模型：PascalCase。
- 数据库字段：camelCase。
- REST API 路径：小写复数名词，例如 `/api/resumes`。
- 状态枚举使用清晰英文值，例如 `pending`、`screen_passed`、`interviewing`、`hired`、`rejected`。

## 9. 注释规范

- 默认少写注释，让命名和结构表达意图。
- 只在以下场景写注释：
  - AI prompt 或结构化输出规则比较复杂。
  - SSE 事件顺序影响前端状态。
  - Cookie、CORS、安全配置有容易踩坑的原因。
  - PDF 解析或文件处理存在非直观边界。
  - 业务规则不能从代码直接看出。
- 不写机械注释，例如“设置变量”“调用函数”“返回结果”。
- 注释使用中文或英文均可，但同一文件内保持一致。

## 10. API 约定

- API 使用 RESTful 风格。
- 除注册、登录外，所有业务接口都需要登录。
- 登录态使用 JWT + httpOnly Cookie。
- 跨域部署时前端请求必须携带 `credentials: include`。
- 后端 CORS 必须开启 `credentials: true`。
- SSE 接口返回稳定事件名和 JSON payload。
- 错误响应使用统一结构，不能暴露内部堆栈和密钥。

## 11. 数据与安全

- 默认账号：`daiyingheng`
- 默认密码：`daiyingheng`
- 数据库只保存 bcrypt 哈希，不保存明文密码。
- Supabase service role key 只能在后端使用。
- OpenAI API Key 只能在后端使用。
- PDF 文件存储在 Supabase Storage 私有 bucket。
- 文件预览和下载必须经过后端鉴权。
- 上传文件必须校验扩展名和 MIME 类型。

## 12. UI 实现约束

- 应用是工作台，不做营销落地页。
- 登录后首屏应直接进入业务能力。
- 桌面端优先适配 >=1280px。
- 候选人列表默认提供高信息密度表格视图。
- 所有异步流程必须有 Loading、成功、失败状态。
- AI 提取和评分必须展示流式进度。
- 图表旁必须保留文字分数，不能只依赖颜色。
- 支持亮色和暗色主题。
- 支持骨架屏、空状态、错误重试和 Toast。

## 13. 文档同步

修改以下内容时必须同步更新文档：

- 修改项目介绍、启动方式、部署地址、技术选型理由、演示路径：更新 `README.md`。
- 新增或删除功能：更新 `REQUIREMENTS.md`。
- 修改接口、数据模型、架构：更新 `TECHNICAL.md`。
- 修改页面、交互、状态：更新 `UI_INTERACTION.md`。
- 修改环境变量、部署流程：更新 `DEPLOYMENT.md`。
- 修改项目结构、代码规范：更新 `AGENTS.md`。

## 14. AI 辅助与可解释性

- 可以使用 AI 辅助开发，但提交前必须能解释每个模块的设计意图、关键代码路径和取舍原因。
- 不接受无法解释来源和行为的整段生成代码。
- AI 生成的代码必须经过人工审查，确认类型、错误处理、安全边界和业务语义正确。
- 面试可能围绕组件设计、状态管理、SSE、数据库模型、认证、部署和 AI prompt 细节追问，相关实现必须保持清晰。
- 对 AI prompt、结构化输出 schema、评分规则和异常处理要保留必要注释或文档说明。
- 发现 AI 输出与需求不一致时，以 `ALL.md`、需求文档和技术文档为准。

## 15. 测试要求

至少覆盖以下验证：

- 默认账号可以登录。
- 未登录访问业务页会跳转登录页。
- PDF 批量上传至少支持 5 份。
- 非 PDF 文件会被拒绝。
- AI 提取 SSE 可以开始、更新、完成和失败。
- JD 可以创建、编辑、删除。
- 候选人可以评分。
- 候选人状态可以更新。
- 候选人列表支持搜索、筛选、排序。
- 候选人对比最多选择 3 人。
- 多 JD 对比能展示评分差异。

## 16. 提交规范

使用 Conventional Commits：

- `feat:` 新功能
- `fix:` 修复问题
- `docs:` 文档更新
- `refactor:` 重构
- `test:` 测试
- `chore:` 工程配置

提交应小而清晰。不要把无关改动混在同一个提交里。

## 17. 保密与演示数据

- 笔试题目和实现过程仅用于招聘评估，不在无关渠道传播。
- 演示 PDF 使用脱敏样例，不上传真实候选人的电话、邮箱、身份证、住址等敏感信息。
- 线上演示环境不得保存真实敏感简历。
- README 和部署文档可以说明免费方案限制，但不要包含真实服务密钥或私有后台截图。

## 18. 禁止事项

- 不要修改 `ALL.md`。
- 不要提交 `.env` 或真实密钥。
- 不要在前端暴露后端密钥。
- 不要绕过登录态访问业务数据。
- 不要把 PDF 长期保存在 Render 本地文件系统。
- 不要在没有说明的情况下更换技术栈。
- 不要用临时 mock 替代核心业务链路，除非文档明确标注。
