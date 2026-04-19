# SPEC — Phase 4: Frontend Workbench & AI UX

## 1. 阶段目标
把后端与 AI 能力转化为真正可演示的产品界面，体现专业 SaaS 风格与 AI-enhanced workflow，而不只是表单调用接口。

---

## 2. 页面范围

### 2.1 Dashboard
- 顶部摘要卡片
- 今日待办 / 进行中 / 已完成统计
- 快速创建入口
- 本周摘要入口

### 2.2 Task List 页面
- 任务表格或卡片列表
- 状态、优先级、标签可视化
- 筛选与排序栏
- 搜索框
- 分页

### 2.3 Task Detail Drawer / Page
- 显示完整描述
- 展示标签、分类、截止时间
- 展示 subtasks
- AI 操作按钮：Breakdown / Similar / Suggest Metadata

### 2.4 AI Quick Create Panel
- 支持自然语言输入
- 展示解析后的结构化字段预览
- 用户确认后写入任务

### 2.5 Summary / Insights 面板
- 今日 / 本周摘要
- 任务分布
- AI 生成的摘要卡片

---

## 3. 交互要求

### 3.1 基础交互
- 创建 / 编辑 / 删除任务
- 快速更新状态
- 实时筛选
- 列表 loading / empty / error state

### 3.2 AI 交互
- “一句话创建任务”
- “拆解这个任务”
- “查找相似任务”
- “生成本周摘要”

### 3.3 反馈闭环（建议）
对 AI 结果提供：
- Accept
- Retry
- Edit before save

---

## 4. 设计规范

### 4.1 视觉风格
遵循 ui-ux-pro-max 风格落地：
- 轻量高级感
- 专业 SaaS 氛围
- 克制的阴影与圆角
- 平滑但不夸张的动效
- 可访问性与响应式优先

### 4.2 建议配色
- 主色：深蓝 / 靛蓝系
- 辅色：中性灰
- 成功：绿色
- 警示：橙色
- 危险：红色

### 4.3 组件约束
- 统一按钮层级
- 统一表单反馈
- 统一 Tag / Badge 视觉
- 卡片与列表信息密度平衡
- 空状态不能空白，应提供引导

---

## 5. 前端技术要求
- React + TypeScript
- Tailwind CSS
- shadcn/ui
- Zustand
- TanStack Query
- Framer Motion（只做必要微交互）

---

## 6. 前端状态设计

### 6.1 Server State
由 TanStack Query 管理：
- 任务列表
- 任务详情
- AI 解析结果
- AI 摘要结果

### 6.2 Client State
由 Zustand 管理：
- 筛选条件
- 当前选中的任务
- Drawer / Modal 开关
- AI 草稿输入内容

---

## 7. 输出物
- 完整主界面
- 至少 4 个关键页面 / 模块
- AI 交互面板
- 样式 token / 组件封装
- API client 封装

---

## 8. 验收标准
- 用户无需看 Swagger 也能完成核心流程
- 页面风格统一，不像临时拼凑 demo
- AI 结果展示清晰，用户能确认后保存
- 有 loading / error / empty / success 完整状态
- 移动端不崩坏，桌面端体验完整

---

## 9. 风险与降级方案
### 风险
- 页面过多导致开发时间爆炸
- UI 细节耗时
- AI 接口耗时导致体验差

### 降级
- 把 Task Detail 做成 Drawer 而不是完整独立页面
- 优先做 List + AI Quick Create + Summary 3 个关键面板
- AI 操作加 skeleton / spinner / optimistic feedback

---

## 10. 完成定义
- 面试官打开页面就能感知这是“AI task copilot”而不是普通待办列表
- 界面足以承载后端与 AI 的价值展示
