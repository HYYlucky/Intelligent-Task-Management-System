# SPEC — Phase 2: Backend Core Task System

## 1. 阶段目标
实现完整任务管理后端能力，确保不依赖 AI 时系统也能独立工作，满足挑战文档的基础要求与后续 AI 功能的数据基础。

---

## 2. 本阶段必须完成的功能

### 2.1 Task CRUD
- 创建任务
- 获取单个任务
- 获取任务列表
- 更新任务
- 删除任务

### 2.2 列表查询
- 按状态筛选
- 按优先级筛选
- 按标签筛选
- 关键词搜索（标题 / 描述）
- 分页
- 排序（created_at / updated_at / priority / status）

### 2.3 数据校验
- title 必填
- status 枚举校验
- priority 枚举校验
- tags 格式校验
- due_date 合法性校验

### 2.4 子任务能力（建议）
- 为任务新增 subtasks
- 更新 subtask 状态
- 删除 subtask
- 查询任务详情时返回 subtasks

### 2.5 统一响应与错误处理
- 404 资源不存在
- 422 输入错误
- 409 冲突错误（如重复标签）
- 500 服务异常

---

## 3. API 设计

### 3.1 创建任务
`POST /api/tasks`

#### Request
```json
{
  "title": "Prepare interview notes",
  "description": "Summarize project highlights",
  "status": "pending",
  "priority": "high",
  "tags": ["interview", "career"],
  "category": "work",
  "due_date": "2026-04-20T15:00:00"
}
```

### 3.2 获取任务列表
`GET /api/tasks?status=pending&priority=high&page=1&page_size=10&sort_by=created_at&sort_order=desc`

### 3.3 获取任务详情
`GET /api/tasks/{id}`

### 3.4 更新任务
`PATCH /api/tasks/{id}`

### 3.5 删除任务
`DELETE /api/tasks/{id}`

---

## 4. 服务层职责
- `TaskService`：业务规则
- `TaskRepository`：数据库读写
- `TagService`：标签规范化
- `SubtaskService`：子任务管理
- `SearchService`：列表过滤与关键词搜索

---

## 5. 数据库与性能
- 对 `status`、`priority`、`created_at` 建索引
- 对任务标题支持简单搜索索引
- 列表查询避免 N+1
- 大列表默认分页

---

## 6. 输出物
- 完整 CRUD API
- Swagger 可访问接口文档
- ORM 模型与 schema
- Alembic migration
- Postman / curl 示例（可写入 README）

---

## 7. 验收标准
- 所有 CRUD 接口可用
- 列表接口支持筛选 / 排序 / 分页
- 任务详情返回标签与子任务
- 错误输入能返回明确错误
- Swagger 文档可演示

---

## 8. 风险与降级方案
### 风险
- 过滤与标签关系查询写复杂
- 子任务设计拖慢节奏

### 降级
- 子任务先做嵌套数组返回，不先做独立复杂排序
- 搜索先做 ILIKE / contains，语义搜索放到 AI 阶段

---

## 9. 完成定义
- 不连接 LLM 时，任务系统仍是完整可用产品后端
- 能支撑下一阶段 AI 字段写入与查询
