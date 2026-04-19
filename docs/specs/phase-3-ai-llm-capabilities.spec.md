# SPEC — Phase 3: AI / LLM Capabilities

## 1. 阶段目标
围绕 AI/LLM Developer Track 的核心要求，完成“自然语言理解 + 智能组织 + AI Assistant 功能”的落地，实现真正能展示模型能力的后端智能层。

---

## 2. 本阶段必须完成的 AI 功能

### 2.1 自然语言任务创建（P0）
用户输入一句自然语言，系统解析并返回结构化任务：

输入示例：
> 明天下午三点提醒我买 groceries，并整理一下这周的面试材料，优先级高

输出目标字段：
- title
- description
- due_date
- priority
- tags
- category

### 2.2 智能元数据建议（P0）
对于普通任务或自然语言解析结果，自动生成：
- tags 建议
- category 建议
- priority 推荐
- 简短推荐理由

### 2.3 任务拆解（P1）
针对复杂任务生成 3~7 条可执行 subtasks。

示例：
- “准备算法面试”  
  → 刷题计划、项目复盘、简历优化、模拟面试等

### 2.4 任务摘要（P1）
支持生成：
- 今日待办摘要
- 本周任务摘要
- pending / completed 进展总结

### 2.5 语义搜索 / 相似任务发现（P1）
- 将任务标题 + 描述向量化
- 支持语义搜索
- 支持根据任务查找相似任务

---

## 3. 技术设计

## 3.1 LLM 抽象层
定义统一接口：
- `parse_task_from_text()`
- `suggest_task_metadata()`
- `breakdown_task()`
- `summarize_tasks()`

Provider 可替换：
- OpenAI
- DashScope
- DeepSeek（如兼容 OpenAI 格式）
- Mock provider（本地开发）

## 3.2 Prompt 设计原则
- 强制结构化 JSON 输出
- 限制字段范围，避免幻觉
- 明确缺失字段允许返回 null
- 添加 few-shot 示例（如时间表达、优先级映射、标签规范）

## 3.3 Embedding 设计
向量文本建议拼接：
- title
- description
- tags
- category

示例：
```text
Title: Prepare interview notes
Description: summarize project highlights and practice questions
Tags: interview, career
Category: work
```

---

## 4. API 设计

### 4.1 解析自然语言任务
`POST /api/ai/parse-task`

#### Request
```json
{
  "text": "Remind me to buy groceries tomorrow at 3pm and prepare interview notes, high priority"
}
```

#### Response
```json
{
  "title": "Buy groceries and prepare interview notes",
  "description": "User wants to buy groceries and prepare interview materials.",
  "due_date": "2026-04-19T15:00:00",
  "priority": "high",
  "tags": ["personal", "shopping", "interview"],
  "category": "personal",
  "confidence": 0.86
}
```

### 4.2 元数据建议
`POST /api/ai/suggest-metadata`

### 4.3 任务拆解
`POST /api/ai/breakdown`

### 4.4 摘要生成
`POST /api/ai/summarize`

### 4.5 语义搜索
`POST /api/tasks/semantic-search`

### 4.6 相似任务
`GET /api/tasks/similar/{id}`

---

## 5. 数据与索引

### 5.1 向量化策略
- 新建任务时可异步 / 同步写入向量
- 更新任务时重建向量
- 删除任务时删除向量索引

### 5.2 AI 调用日志
记录：
- action_type
- input_payload
- output_payload
- provider
- model_name
- latency_ms
- success / failure

---

## 6. 降级策略
当 LLM / embedding 服务不可用时：
- `parse-task` 返回明确错误与建议手动创建
- `suggest-metadata` 可退化为规则引擎
- `semantic-search` 退化为关键词搜索
- 页面上展示 “AI temporarily unavailable”

---

## 7. 输出物
- AI service 层
- Prompt 模板
- Provider 抽象
- 向量库接入
- AI API 接口
- 失败与降级处理
- 示例数据与调用截图（建议）

---

## 8. 验收标准
- 能从自然语言正确抽取任务字段
- 能给出至少 tags / category / priority 建议
- 至少 2 项 AI Assistant 功能可演示
- 语义搜索能返回合理结果
- LLM 出错时系统不会拖垮主流程

---

## 9. 风险与降级方案
### 风险
- LLM 输出不稳定
- 时间解析不准确
- embedding 检索结果弱
- 第三方 API 成本或速率限制

### 降级
- 用 schema 校验 + 重试修正输出
- 时间字段允许用户二次确认
- 语义搜索只做 top-k 辅助，不替代传统搜索
- 引入 mock provider 做本地联调

---

## 10. 完成定义
- 项目已经明显体现 AI/LLM 方向而不只是“普通 todo app + 一个调用接口”
- 面试演示时能连续展示 3~4 个智能能力
