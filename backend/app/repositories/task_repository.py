from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import Select, and_, case, delete, func, or_, select, update
from sqlalchemy.orm import Session, selectinload

from app.models.subtask import Subtask
from app.models.tag import Tag
from app.models.task import Task
from app.models.task_tag import TaskTag


@dataclass(frozen=True)
class TaskListQuery:
    status: str | None
    priority: str | None
    tags: list[str] | None
    keyword: str | None
    page: int
    page_size: int
    sort_by: str
    sort_order: str


def _priority_sort_expr() -> case:
    return case(
        (Task.priority == "high", 3),
        (Task.priority == "medium", 2),
        (Task.priority == "low", 1),
        else_=0,
    )


def _status_sort_expr() -> case:
    return case(
        (Task.status == "in_progress", 3),
        (Task.status == "pending", 2),
        (Task.status == "completed", 1),
        (Task.status == "canceled", 0),
        else_=-1,
    )


class TaskRepository:
    def get_by_id(self, db: Session, task_id: int) -> Task | None:
        stmt = (
            select(Task)
            .where(Task.id == task_id)
            .options(
                selectinload(Task.tags).selectinload(TaskTag.tag),
                selectinload(Task.subtasks),
            )
        )
        return db.execute(stmt).scalar_one_or_none()

    def create(self, db: Session, task: Task) -> Task:
        db.add(task)
        db.flush()
        return task

    def find_by_title_ci(self, db: Session, title: str, *, exclude_id: int | None = None) -> Task | None:
        """
        Find a task by title, case-insensitive.

        Note: This is an application-level constraint (no DB unique index yet).
        """
        normalized = title.strip().lower()
        if not normalized:
            return None
        stmt = select(Task).where(func.lower(Task.title) == normalized)
        if exclude_id is not None:
            stmt = stmt.where(Task.id != exclude_id)
        return db.execute(stmt.limit(1)).scalar_one_or_none()

    def delete(self, db: Session, task_id: int) -> bool:
        result = db.execute(delete(Task).where(Task.id == task_id))
        return result.rowcount > 0

    def update_fields(self, db: Session, task_id: int, values: dict) -> bool:
        if not values:
            return True
        values = dict(values)
        values["updated_at"] = func.now()
        result = db.execute(update(Task).where(Task.id == task_id).values(**values))
        return result.rowcount > 0

    def touch(self, db: Session, task_id: int) -> None:
        db.execute(update(Task).where(Task.id == task_id).values(updated_at=func.now()))

    def replace_tags(self, db: Session, task_id: int, tags: list[Tag]) -> None:
        db.execute(delete(TaskTag).where(TaskTag.task_id == task_id))
        db.flush()
        for tag in tags:
            db.add(TaskTag(task_id=task_id, tag_id=tag.id))

    def list(self, db: Session, query: TaskListQuery) -> tuple[list[Task], int]:
        base_stmt: Select = select(Task).options(selectinload(Task.tags).selectinload(TaskTag.tag))
        conditions = []
        if query.status:
            conditions.append(Task.status == query.status)
        if query.priority:
            conditions.append(Task.priority == query.priority)
        if query.keyword:
            pattern = f"%{query.keyword}%"
            conditions.append(or_(Task.title.ilike(pattern), Task.description.ilike(pattern)))

        if query.tags:
            tag_subq = (
                select(TaskTag.task_id)
                .join(Tag, Tag.id == TaskTag.tag_id)
                .where(Tag.name.in_(query.tags))
                .distinct()
            )
            conditions.append(Task.id.in_(tag_subq))

        if conditions:
            base_stmt = base_stmt.where(and_(*conditions))

        total_ids_stmt = select(Task.id)
        if conditions:
            total_ids_stmt = total_ids_stmt.where(and_(*conditions))
        total_stmt = select(func.count()).select_from(total_ids_stmt.subquery())

        sort_order_desc = query.sort_order.lower() == "desc"
        if query.sort_by == "created_at":
            sort_expr = Task.created_at
        elif query.sort_by == "updated_at":
            sort_expr = Task.updated_at
        elif query.sort_by == "priority":
            sort_expr = _priority_sort_expr()
        elif query.sort_by == "status":
            sort_expr = _status_sort_expr()
        else:
            sort_expr = Task.created_at

        base_stmt = base_stmt.order_by(
            sort_expr.desc() if sort_order_desc else sort_expr.asc()
        )
        base_stmt = base_stmt.offset((query.page - 1) * query.page_size).limit(query.page_size)

        items = list(db.execute(base_stmt).scalars().all())
        total = int(db.execute(total_stmt).scalar_one())
        return items, total

    def get_many_by_ids(self, db: Session, ids: list[int]) -> list[Task]:
        if not ids:
            return []
        stmt = (
            select(Task)
            .where(Task.id.in_(ids))
            .options(selectinload(Task.tags).selectinload(TaskTag.tag))
        )
        tasks = list(db.execute(stmt).scalars().all())
        order = {task_id: i for i, task_id in enumerate(ids)}
        tasks.sort(key=lambda t: order.get(t.id, 10**9))
        return tasks

    def create_subtask(self, db: Session, task_id: int, subtask: Subtask) -> Subtask:
        subtask.task_id = task_id
        db.add(subtask)
        db.flush()
        return subtask

    def update_subtask(self, db: Session, task_id: int, subtask_id: int, values: dict) -> bool:
        if not values:
            return True
        result = db.execute(
            update(Subtask).where(Subtask.id == subtask_id, Subtask.task_id == task_id).values(**values)
        )
        return result.rowcount > 0

    def delete_subtask(self, db: Session, task_id: int, subtask_id: int) -> bool:
        result = db.execute(delete(Subtask).where(Subtask.id == subtask_id, Subtask.task_id == task_id))
        return result.rowcount > 0
