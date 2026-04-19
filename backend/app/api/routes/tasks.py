from __future__ import annotations

import time

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.subtask import SubtaskCreate, SubtaskUpdate
from app.schemas.ai import SemanticSearchRequest, SemanticSearchResponse
from app.schemas.task import TaskCreate, TaskListResponse, TaskPriority, TaskRead, TaskStatus, TaskUpdate
from app.ai.factory import get_provider
from app.services.ai_log_service import AILogService
from app.services.search_service import SearchService
from app.services.semantic_search_service import SemanticSearchService
from app.services.task_service import TaskService

router = APIRouter(prefix="/tasks")

task_service = TaskService()
search_service = SearchService()
semantic_service = SemanticSearchService()
ai_log_service = AILogService()


def _to_task_read(task) -> TaskRead:
    return TaskRead(
        id=task.id,
        title=task.title,
        description=task.description,
        status=task.status,
        priority=task.priority,
        category=task.category,
        due_date=task.due_date,
        created_at=task.created_at,
        updated_at=task.updated_at,
        tags=[tt.tag.name for tt in task.tags if tt.tag is not None],
        subtasks=[
            {
                "id": s.id,
                "title": s.title,
                "status": s.status,
                "sort_order": s.sort_order,
            }
            for s in (task.subtasks or [])
        ],
    )


@router.post("", response_model=TaskRead)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)) -> TaskRead:
    task = task_service.create_task(db, payload)
    return _to_task_read(task)


@router.get("/{task_id}", response_model=TaskRead)
def get_task(task_id: int, db: Session = Depends(get_db)) -> TaskRead:
    task = task_service.get_task(db, task_id)
    return _to_task_read(task)


@router.get("", response_model=TaskListResponse)
def list_tasks(
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    tag: str | None = None,
    tags: list[str] | None = Query(default=None),
    keyword: str | None = None,
    q: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    sort_by: str = Query(default="created_at", pattern="^(created_at|updated_at|priority|status)$"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
) -> TaskListResponse:
    tags_value = [t.strip().lower() for t in tags] if tags else None
    if tag:
        tags_value = (tags_value or []) + [tag.strip().lower()]

    keyword_value = keyword or q
    query = search_service.build_query(
        status=status.value if status else None,
        priority=priority.value if priority else None,
        tags=tags_value,
        keyword=keyword_value.strip() if keyword_value else None,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    items, total = task_service.list_tasks(db, query)
    return TaskListResponse(
        items=[
            {
                "id": t.id,
                "title": t.title,
                "description": t.description,
                "status": t.status,
                "priority": t.priority,
                "category": t.category,
                "due_date": t.due_date,
                "created_at": t.created_at,
                "updated_at": t.updated_at,
                "tags": [tt.tag.name for tt in t.tags if tt.tag is not None],
            }
            for t in items
        ],
        page=page,
        page_size=page_size,
        total=total,
    )


@router.patch("/{task_id}", response_model=TaskRead)
def update_task(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db)) -> TaskRead:
    task = task_service.update_task(db, task_id, payload)
    return _to_task_read(task)


@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)) -> dict[str, bool]:
    task_service.delete_task(db, task_id)
    return {"ok": True}


@router.post("/{task_id}/subtasks")
def add_subtask(task_id: int, payload: SubtaskCreate, db: Session = Depends(get_db)) -> dict:
    subtask = task_service.add_subtask(db, task_id, payload)
    return {
        "id": subtask.id,
        "task_id": subtask.task_id,
        "title": subtask.title,
        "status": subtask.status,
        "sort_order": subtask.sort_order,
    }


@router.patch("/{task_id}/subtasks/{subtask_id}")
def update_subtask(task_id: int, subtask_id: int, payload: SubtaskUpdate, db: Session = Depends(get_db)) -> dict[str, bool]:
    task_service.update_subtask(db, task_id, subtask_id, payload)
    return {"ok": True}


@router.delete("/{task_id}/subtasks/{subtask_id}")
def delete_subtask(task_id: int, subtask_id: int, db: Session = Depends(get_db)) -> dict[str, bool]:
    task_service.delete_subtask(db, task_id, subtask_id)
    return {"ok": True}


@router.post("/semantic-search", response_model=SemanticSearchResponse)
def semantic_search(req: SemanticSearchRequest, db: Session = Depends(get_db)) -> SemanticSearchResponse:
    provider = get_provider()
    started = time.perf_counter()
    result = semantic_service.semantic_search(db, query=req.query, top_k=req.top_k)
    tasks = task_service.repo.get_many_by_ids(db, result.task_ids)
    items = [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "status": t.status,
            "priority": t.priority,
            "category": t.category,
            "due_date": t.due_date,
            "created_at": t.created_at,
            "updated_at": t.updated_at,
            "tags": [tt.tag.name for tt in t.tags if tt.tag is not None],
        }
        for t in tasks
    ]
    try:
        ai_log_service.log(
            db,
            action_type="semantic_search",
            input_payload=req.model_dump(),
            output_payload={"mode": result.mode, "task_ids": result.task_ids, "note": result.note},
            provider=provider.info,
            started_at=started,
            success=True,
        )
        db.commit()
    except Exception:
        db.rollback()
    return SemanticSearchResponse(mode=result.mode, items=items, note=result.note)


@router.get("/similar/{task_id}", response_model=SemanticSearchResponse)
def similar_tasks(task_id: int, top_k: int = 5, db: Session = Depends(get_db)) -> SemanticSearchResponse:
    provider = get_provider()
    started = time.perf_counter()
    result = semantic_service.similar_tasks(db, task_id=task_id, top_k=top_k)
    tasks = task_service.repo.get_many_by_ids(db, result.task_ids)
    items = [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "status": t.status,
            "priority": t.priority,
            "category": t.category,
            "due_date": t.due_date,
            "created_at": t.created_at,
            "updated_at": t.updated_at,
            "tags": [tt.tag.name for tt in t.tags if tt.tag is not None],
        }
        for t in tasks
    ]
    try:
        ai_log_service.log(
            db,
            action_type="similar_tasks",
            input_payload={"task_id": task_id, "top_k": top_k},
            output_payload={"mode": result.mode, "task_ids": result.task_ids, "note": result.note},
            provider=provider.info,
            started_at=started,
            success=True,
        )
        db.commit()
    except Exception:
        db.rollback()
    return SemanticSearchResponse(mode=result.mode, items=items, note=result.note)
