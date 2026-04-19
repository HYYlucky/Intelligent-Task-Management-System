from __future__ import annotations

from app.repositories.task_repository import TaskListQuery


class SearchService:
    def build_query(
        self,
        *,
        status: str | None,
        priority: str | None,
        tags: list[str] | None,
        keyword: str | None,
        page: int,
        page_size: int,
        sort_by: str,
        sort_order: str,
    ) -> TaskListQuery:
        return TaskListQuery(
            status=status,
            priority=priority,
            tags=tags,
            keyword=keyword,
            page=page,
            page_size=page_size,
            sort_by=sort_by,
            sort_order=sort_order,
        )

