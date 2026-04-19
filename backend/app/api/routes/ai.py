from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.repositories.task_repository import TaskListQuery
from app.schemas.ai import (
    BreakdownRequest,
    BreakdownResponse,
    ParseTaskRequest,
    ParseTaskResponse,
    SuggestMetadataRequest,
    SuggestMetadataResponse,
    SummarizeRequest,
    SummarizeResponse,
)
from app.services.ai_service import AIService
from app.services.task_service import TaskService

router = APIRouter(prefix="/ai")

ai_service = AIService()
task_service = TaskService()


@router.post("/parse-task", response_model=ParseTaskResponse)
def parse_task(req: ParseTaskRequest, db: Session = Depends(get_db)) -> ParseTaskResponse:
    return ai_service.parse_task(req=req, db=db)


@router.post("/suggest-metadata", response_model=SuggestMetadataResponse)
def suggest_metadata(req: SuggestMetadataRequest, db: Session = Depends(get_db)) -> SuggestMetadataResponse:
    return ai_service.suggest_metadata(req=req, db=db)


@router.post("/breakdown", response_model=BreakdownResponse)
def breakdown(req: BreakdownRequest, db: Session = Depends(get_db)) -> BreakdownResponse:
    if req.task_id is not None:
        task = task_service.get_task(db, req.task_id)
        payload = {"title": task.title, "description": task.description}
    else:
        if not req.title:
            raise HTTPException(status_code=422, detail="title is required when task_id is not provided")
        payload = {"title": req.title, "description": req.description}
    return ai_service.breakdown(payload=payload, db=db)


@router.post("/summarize", response_model=SummarizeResponse)
def summarize(req: SummarizeRequest, db: Session = Depends(get_db)) -> SummarizeResponse:
    # MVP: fetch tasks updated in the last day/week and summarize by status.
    now = datetime.now(timezone.utc)
    cutoff = now - (timedelta(days=1) if req.scope == "today" else timedelta(days=7))

    query = TaskListQuery(
        status=req.status.value if req.status else None,
        priority=None,
        tags=None,
        keyword=None,
        page=1,
        page_size=200,
        sort_by="updated_at",
        sort_order="desc",
    )
    items, _ = task_service.list_tasks(db, query)
    recent = [t for t in items if (t.updated_at and t.updated_at >= cutoff)]

    payload = {
        "scope": req.scope,
        "cutoff": cutoff.isoformat(),
        "items": [
            {"id": t.id, "title": t.title, "status": t.status, "priority": t.priority, "updated_at": t.updated_at.isoformat()}
            for t in recent
        ],
    }
    return ai_service.summarize(payload=payload, db=db)
