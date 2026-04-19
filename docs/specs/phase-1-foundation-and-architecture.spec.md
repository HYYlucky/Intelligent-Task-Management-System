# SPEC — Phase 1: Foundation & Architecture

## 1. 阶段目标
完成项目初始化、技术选型落地、基础目录搭建、数据库 schema 设计、环境配置与开发规范，保证后续阶段能稳定并行推进。

---

## 2. 本阶段必须完成的功能

### 2.1 Monorepo / 多目录结构初始化
- 创建 `frontend/`、`backend/`、`docs/`
- 初始化 git
- 配置 `.gitignore`
- 创建基础 README 骨架

### 2.2 后端工程初始化
- FastAPI 项目骨架
- 配置管理（环境变量）
- 路由注册
- 全局异常处理
- 健康检查接口

### 2.3 前端工程初始化
- React + TypeScript + Vite
- Tailwind CSS
- 基础布局系统
- 路由框架
- 主题 token 初稿

### 2.4 数据层初始化
- PostgreSQL 连接
- SQLAlchemy / Alembic 初始化
- 创建首版任务表结构
- 标签关联表设计

### 2.5 AI 能力接口预留
- 预留 `ai/` 模块目录
- 定义 provider 配置接口
- 约定统一的 LLM client 抽象

---

## 3. 数据模型（首版）
至少创建以下表：

### tasks
- id
- title
- description
- status
- priority
- category
- due_date
- created_at
- updated_at

### tags
- id
- name

### task_tags
- task_id
- tag_id

### subtasks（可选但建议建好）
- id
- task_id
- title
- status
- sort_order

---

## 4. 接口规范（至少预留）
- `GET /health`
- `GET /api/tasks`
- `POST /api/tasks`
- `GET /api/tasks/{id}`
- `PATCH /api/tasks/{id}`
- `DELETE /api/tasks/{id}`

---

## 5. 非功能要求
- 统一 API 前缀
- 统一返回错误格式
- 后端支持本地热更新
- 前端支持本地热更新
- 所有时间字段统一时区策略
- 配置项写入 `.env.example`

---

## 6. 输出物
- 前后端初始化代码
- 数据库迁移文件
- 基础目录结构
- `.env.example`
- `README.md` 初稿
- `docs/Overview.md`
- 本阶段 SPEC 文件

---

## 7. 验收标准
- 项目能本地启动
- 前端能展示基础空白首页 / layout
- 后端 `/health` 返回 200
- 数据库迁移可执行
- 代码目录结构清晰
- 环境变量说明完整

---

## 8. 风险与降级方案
### 风险
- 工程初始化耗时过多
- 前后端配置冲突
- 数据库连接未稳定

### 降级
- 先用 SQLite 验证 ORM 与接口
- 后续再切换 PostgreSQL
- 首版只保留最小主题系统，不纠结视觉细节

---

## 9. 完成定义（Definition of Done）
- 开发环境 1 条命令启动前端
- 开发环境 1 条命令启动后端
- 数据库能建表
- 文档与目录结构可供下一阶段直接开发
