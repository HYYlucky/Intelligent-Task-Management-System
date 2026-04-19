from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.subtask import Subtask
from app.models.task import Task
from app.repositories.task_repository import TaskListQuery, TaskRepository
from app.services.subtask_service import SubtaskService
from app.services.tag_service import TagService
from app.services.embedding_service import EmbeddingService


class TaskService:
    def __init__(
        self,
        repo: TaskRepository | None = None,
        tag_service: TagService | None = None,
        subtask_service: SubtaskService | None = None,
    ) -> None:
        self.repo = repo or TaskRepository()
        self.tag_service = tag_service or TagService()
        self.subtask_service = subtask_service or SubtaskService(self.repo)
        self.embedding_service = EmbeddingService()

    def create_task(self, db: Session, payload) -> Task:
        title = payload.title.strip()
        if not title:
            raise HTTPException(status_code=422, detail="Title is required")
        existing = self.repo.find_by_title_ci(db, title)
        if existing is not None:
            raise HTTPException(
                status_code=409,
                detail=f"Task already exists (id={existing.id})",
            )

        tags = self._validate_tags_conflict(payload.tags)
        tag_models = self.tag_service.ensure_tags(db, tags)
        values: dict = {
            "title": title,
            "description": payload.description,
            "priority": payload.priority.value,
            "category": payload.category,
            "due_date": payload.due_date,
        }
        if payload.status is not None:
            values["status"] = payload.status.value
        task = Task(**values)
        self.repo.create(db, task)
        self.repo.replace_tags(db, task.id, tag_models)
        db.commit()
        self._try_update_embedding(db, task_id=task.id)
        return self.get_task(db, task.id)

    def get_task(self, db: Session, task_id: int) -> Task:
        task = self.repo.get_by_id(db, task_id)
        if task is None:
            raise HTTPException(status_code=404, detail="Task not found")
        return task

    def list_tasks(self, db: Session, query: TaskListQuery) -> tuple[list[Task], int]:
        return self.repo.list(db, query)

    def update_task(self, db: Session, task_id: int, payload) -> Task:
        values: dict = {}
        fields_set = getattr(payload, "model_fields_set", set())

        if "title" in fields_set:
            title = payload.title.strip() if payload.title is not None else ""
            if not title:
                raise HTTPException(status_code=422, detail="Title is required")
            if title:
                existing = self.repo.find_by_title_ci(db, title, exclude_id=task_id)
                if existing is not None:
                    raise HTTPException(
                        status_code=409,
                        detail=f"Task already exists (id={existing.id})",
                    )
            values["title"] = title
        if "description" in fields_set:
            values["description"] = payload.description
        if "status" in fields_set and payload.status is not None:
            values["status"] = payload.status.value
        if "priority" in fields_set and payload.priority is not None:
            values["priority"] = payload.priority.value
        if "category" in fields_set:
            values["category"] = payload.category
        if "due_date" in fields_set:
            values["due_date"] = payload.due_date

        ok = self.repo.update_fields(db, task_id, values)
        if not ok:
            raise HTTPException(status_code=404, detail="Task not found")

        if "tags" in fields_set and payload.tags is not None:
            tags = self._validate_tags_conflict(payload.tags)
            tag_models = self.tag_service.ensure_tags(db, tags)
            self.repo.replace_tags(db, task_id, tag_models)
            self.repo.touch(db, task_id)

        db.commit()
        # Update embeddings if core text fields might have changed.
        self._try_update_embedding(db, task_id=task_id)
        return self.get_task(db, task_id)

    def delete_task(self, db: Session, task_id: int) -> None:
        ok = self.repo.delete(db, task_id)
        if not ok:
            raise HTTPException(status_code=404, detail="Task not found")
        db.commit()

    def _try_update_embedding(self, db: Session, *, task_id: int) -> None:
        try:
            task = self.repo.get_by_id(db, task_id)
            if not task:
                return
            text = self.embedding_service.build_text(
                title=task.title,
                description=task.description,
                tags=[tt.tag.name for tt in task.tags if tt.tag is not None],
                category=task.category,
            )
            vec = self.embedding_service.embed(text)
            if not vec:
                return
            from app.repositories.task_embedding_repository import TaskEmbeddingRepository

            repo = TaskEmbeddingRepository()
            repo.upsert(db, task_id, vec)
            db.commit()
        except Exception:
            db.rollback()

    def add_subtask(self, db: Session, task_id: int, payload) -> Subtask:
        self.get_task(db, task_id)
        subtask = Subtask(
            task_id=task_id,
            title=payload.title,
            status=payload.status.value,
            sort_order=payload.sort_order,
        )
        self.subtask_service.add(db, task_id, subtask)
        db.commit()
        db.refresh(subtask)
        return subtask

    def update_subtask(self, db: Session, task_id: int, subtask_id: int, payload) -> None:
        values = {}
        if payload.title is not None:
            values["title"] = payload.title
        if payload.status is not None:
            values["status"] = payload.status.value
        if payload.sort_order is not None:
            values["sort_order"] = payload.sort_order
        self.subtask_service.update(db, task_id, subtask_id, values)
        db.commit()

    def delete_subtask(self, db: Session, task_id: int, subtask_id: int) -> None:
        self.subtask_service.delete(db, task_id, subtask_id)
        db.commit()

    @staticmethod
    def _validate_tags_conflict(tags: list[str]) -> list[str]:
        normalized = [t.strip().lower() for t in tags if t.strip()]
        if len(set(normalized)) != len(normalized):
            raise HTTPException(status_code=409, detail="Duplicate tags")
        return normalized
