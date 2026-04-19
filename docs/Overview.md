# Overview.md

## 1. 项目定位

**项目名称：** Intelligent Task Management System  
**目标方向：** Option D: AI / LLM Developer Track（同时覆盖前后端完整交付）  
**项目目标：** 在完成任务管理系统基础 CRUD 的前提下，突出“语言模型驱动的智能任务理解与组织能力”，做成一个可演示、可扩展、可继续迭代的全栈项目。

本项目不只满足编码挑战中的基础任务管理能力，还会重点实现以下 AI 方向能力：

- 自然语言创建任务
- 自动标签建议 / 分类 / 优先级推荐
- 智能任务拆解
- 日报 / 周报摘要
- 语义检索与相似任务发现

---

## 2. 为什么这样设计

根据挑战文档，所有候选人都必须完成任务 CRUD、任务属性建模、数据持久化、代码质量与基础文档；而 AI/LLM 方向需要重点体现：
1. 自然语言任务生成
2. 智能组织能力（标签、优先级、分类）
3. 至少 2 项 AI Assistant 功能
4. 可使用 LLM、embedding、向量数据库或本地模型等方案

因此本项目采用“**后端稳定 + AI 能力突出 + 前端可演示**”的策略：

- **后端**负责稳定的任务数据管理、检索、过滤、权限边界与 AI 编排入口
- **AI 层**负责自然语言理解、结构化抽取、任务拆解、摘要、语义搜索
- **前端**负责把 AI 能力“产品化”，让面试官能快速看到价值，而不是只看到 API

---

## 3. 总体范围（Scope）

### 3.1 In Scope
- Task CRUD
- 状态 / 优先级 / 标签管理
- 任务筛选、排序、分页
- 自然语言任务创建
- 自动标签建议 / 分类 / 优先级推荐
- 智能任务拆解
- 每日 / 每周任务摘要
- 语义搜索 / 相似任务发现
- 现代化前端工作台
- FastAPI 后端
- PostgreSQL 持久化
- Redis 缓存（建议）
- 向量索引（ChromaDB 或 pgvector 二选一）

### 3.2 Out of Scope（首版不做）
- 多租户企业权限系统
- 实时协同编辑
- 文件附件系统
- 复杂工作流审批
- 真正的多 Agent 编排平台
- 生产级监控告警平台

---

## 4. 推荐技术栈

## 4.1 Frontend
- React + TypeScript + Vite
- Tailwind CSS
- shadcn/ui
- Zustand（轻量状态管理）
- TanStack Query（服务端状态）
- Framer Motion（适量动效）

## 4.2 Backend
- FastAPI
- SQLAlchemy + Alembic
- PostgreSQL
- Redis（缓存 / 幂等 / 限流预留）
- Pydantic Settings

## 4.3 AI / Search
- LLM Provider：OpenAI-compatible API（可对接 OpenAI / DashScope / DeepSeek）
- Embedding：可配置（如 text-embedding-3-small / bge-m3）
- Vector Store：ChromaDB（更快落地）或 pgvector（更一体化）
- Prompt 管理：模板化 prompt + 结构化输出 schema
- 观测：记录 prompt、输入、输出、延迟、失败原因

---

## 5. 前端设计原则（遵循 ui-ux-pro-max 风格）

前端设计遵循“**专业产品 UI、轻量高级感、强调信息层级与可操作性**”的方向。首版界面按以下原则落地：

- Light-first，优先浅色界面
- 使用清晰的信息层级：Dashboard → List → Detail / AI Panel
- 组件具备柔和阴影、适度圆角、克制的动效
- hover / focus / loading / empty state 都必须完整
- 响应式断点至少覆盖 mobile / tablet / desktop
- 图标统一使用 SVG 图标集，不使用风格不统一的装饰元素
- 不使用刺眼霓虹色、夸张渐变、无意义重动画

建议落地的视觉关键词：
- clean
- intelligent
- calm
- productivity
- professional SaaS

---

## 6. 核心用户流程

### 6.1 流程 A：传统任务管理
1. 用户进入 Dashboard
2. 查看任务列表 / 统计卡片
3. 创建 / 编辑 / 删除任务
4. 按状态、优先级、标签筛选
5. 查看任务详情

### 6.2 流程 B：AI 创建任务
1. 用户输入自然语言，例如：  
   “明天下午三点提醒我准备面试材料，并整理项目亮点，优先级高”
2. 系统调用解析接口
3. LLM 返回结构化任务字段
4. 用户确认后保存
5. 系统自动补全标签、分类、推荐优先级

### 6.3 流程 C：AI 辅助执行
1. 用户打开某个复杂任务
2. 点击“Break Down”
3. 系统生成 3~7 个可执行子任务
4. 用户可一键采纳为 subtasks

### 6.4 流程 D：智能检索 / 摘要
1. 用户搜索“和面试准备类似的任务”
2. 系统走 embedding 检索
3. 返回语义相关任务  
或：
1. 用户点击“本周摘要”
2. 系统汇总 pending / in progress / completed 任务并生成摘要

---

## 7. 系统架构

```text
[ React Frontend ]
   ├─ Dashboard / Task List / Task Detail / AI Panel
   ├─ Query Layer (TanStack Query)
   └─ State Layer (Zustand)

                ↓ HTTP / JSON

[ FastAPI Backend ]
   ├─ Task API
   ├─ AI API
   ├─ Search API
   ├─ Auth / Config / Validation
   ├─ Service Layer
   └─ Repository Layer

        ├──────────────┬───────────────┬───────────────┐
        ↓              ↓               ↓
 [ PostgreSQL ]   [ Redis ]    [ Vector Store ]
   Tasks/Tags       Cache        Embeddings/Search

                          ↓
                    [ LLM Provider ]
```

---

## 8. 领域模型（首版）

### 8.1 Task
- id
- title
- description
- status: pending / in_progress / completed
- priority: low / medium / high
- category
- due_date（AI 解析时可选）
- created_at
- updated_at

### 8.2 Tag
- id
- name

### 8.3 TaskTag
- task_id
- tag_id

### 8.4 Subtask（可选，但建议支持）
- id
- task_id
- title
- status
- sort_order

### 8.5 AIJobLog（建议）
- id
- task_id（可空）
- action_type
- prompt_version
- input_payload
- output_payload
- latency_ms
- status
- created_at

---

## 9. API 模块划分

### 9.1 Task API
- `POST /api/tasks`
- `GET /api/tasks`
- `GET /api/tasks/{id}`
- `PATCH /api/tasks/{id}`
- `DELETE /api/tasks/{id}`

### 9.2 Search / Filter API
- `GET /api/tasks?status=&priority=&tag=&q=&page=&page_size=`
- `GET /api/tasks/similar/{id}`
- `POST /api/tasks/semantic-search`

### 9.3 AI API
- `POST /api/ai/parse-task`
- `POST /api/ai/suggest-metadata`
- `POST /api/ai/breakdown`
- `POST /api/ai/summarize`
- `POST /api/ai/reindex-task/{id}`

---

## 10. 迭代方式：Overview + SPEC + 实现

项目采用“**Overview 定义全局目标，SPEC 拆分阶段交付**”的推进方式。

### Phase 1
基础架构与领域建模

### Phase 2
后端核心任务系统

### Phase 3
AI/LLM 能力落地

### Phase 4
前端工作台与 AI 交互体验

### Phase 5
联调、测试、文档、演示交付

每个阶段都必须输出：
- 功能清单
- 接口约束
- 数据模型变更
- 验收标准
- 风险与降级方案

---

## 11. 优先级策略（非常重要）

### P0（必须完成）
- 基础 CRUD
- 过滤 / 排序 / 分页
- 自然语言任务创建
- 标签 / 优先级 / 分类建议
- 至少 2 个 AI Assistant 功能
- 基础前端可演示
- README 与本地运行说明

### P1（强烈建议）
- 语义搜索
- 任务拆解
- 周报摘要
- 缓存与日志
- Docker / docker-compose

### P2（加分项）
- 用户认证
- Prompt 评测脚本
- 任务相似性聚类
- 反馈闭环（用户接受 / 拒绝 AI 建议）

---

## 12. AI 能力设计原则

### 12.1 结构化优先
LLM 返回必须尽量结构化，避免自由文本直接写库。

### 12.2 可回退
当 LLM 不可用时：
- CRUD 仍然可用
- 搜索退化为关键词搜索
- AI 功能给出明确错误提示

### 12.3 可解释
AI 返回中应包含：
- 解析出的字段
- 推荐原因（简短）
- 置信度（可选）

### 12.4 可观测
至少记录：
- 调用类型
- 模型名
- token / latency（如果可得）
- 失败原因
- 是否被用户采纳

---

## 13. 目录建议

```text
project/
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── features/tasks/
│   │   ├── features/ai/
│   │   ├── components/
│   │   ├── lib/
│   │   └── hooks/
│   └── package.json
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── ai/
│   ├── alembic/
│   └── requirements.txt
├── docs/
│   ├── Overview.md
│   └── specs/
└── README.md
```

---

## 14. 演示路径（面试时怎么讲）

建议按以下顺序演示：

1. 先展示 Task Dashboard（说明这是一个完整产品而不是一堆 API）
2. 演示传统 CRUD
3. 演示自然语言创建任务
4. 演示 AI 标签 / 优先级 / 分类建议
5. 演示复杂任务拆解
6. 演示周报摘要或语义搜索
7. 最后展示后端架构和 prompt / embedding 设计

---

## 15. 成功标准

如果项目完成以下内容，就能比较好地命中 AI/LLM Developer Track：

- 面试官能看到完整前后端产品
- AI 不是“装饰功能”，而是核心交互能力
- 结构化抽取、prompt 设计、embedding 检索都有体现
- 代码组织清晰，后端边界明确，前端体验专业
- README、SPEC、架构说明完整

---

## 16. 对应 SPEC 文件

- `specs/phase-1-foundation-and-architecture.spec.md`
- `specs/phase-2-backend-core-task-system.spec.md`
- `specs/phase-3-ai-llm-capabilities.spec.md`
- `specs/phase-4-frontend-workbench-and-ai-ux.spec.md`
- `specs/phase-5-integration-testing-and-delivery.spec.md`
