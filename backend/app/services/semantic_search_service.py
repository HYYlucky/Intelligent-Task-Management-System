from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.repositories.task_embedding_repository import TaskEmbeddingRepository
from app.repositories.task_repository import TaskListQuery, TaskRepository
from app.services.embedding_service import EmbeddingService, cosine_similarity


@dataclass(frozen=True)
class SearchResult:
    mode: str  # semantic | keyword_fallback
    task_ids: list[int]
    note: str | None = None


class SemanticSearchService:
    def __init__(
        self,
        *,
        task_repo: TaskRepository | None = None,
        embedding_repo: TaskEmbeddingRepository | None = None,
        embedding_service: EmbeddingService | None = None,
    ) -> None:
        self.task_repo = task_repo or TaskRepository()
        self.embedding_repo = embedding_repo or TaskEmbeddingRepository()
        self.embedding_service = embedding_service or EmbeddingService(self.embedding_repo)

    def semantic_search(self, db: Session, *, query: str, top_k: int) -> SearchResult:
        similarity_threshold = 0.4
        qvec = self.embedding_service.embed(query)
        if not qvec:
            return self._keyword_fallback(db, query=query, top_k=top_k, note="Embedding unavailable; fell back to keyword search.")

        embeddings = self.embedding_repo.list_all(db, limit=500)
        scored: list[tuple[int, float]] = []
        for row in embeddings:
            sim = cosine_similarity(qvec, row.embedding)
            if sim >= similarity_threshold:
                scored.append((row.task_id, sim))

        scored.sort(key=lambda x: x[1], reverse=True)
        ids = [task_id for task_id, _ in scored[:top_k] if task_id is not None]
        if not ids:
            return self._keyword_fallback(
                db,
                query=query,
                top_k=top_k,
                note=f"No semantic matches above similarity threshold ({similarity_threshold}); fell back to keyword search.",
            )
        return SearchResult(mode="semantic", task_ids=ids)

    def similar_tasks(self, db: Session, *, task_id: int, top_k: int) -> SearchResult:
        target = self.embedding_repo.get(db, task_id)
        if not target:
            return SearchResult(mode="keyword_fallback", task_ids=[], note="Task embedding not found.")

        embeddings = self.embedding_repo.list_all(db, limit=500)
        scored: list[tuple[int, float]] = []
        for row in embeddings:
            if row.task_id == task_id:
                continue
            sim = cosine_similarity(target.embedding, row.embedding)
            scored.append((row.task_id, sim))
        scored.sort(key=lambda x: x[1], reverse=True)
        ids = [tid for tid, _ in scored[:top_k]]
        return SearchResult(mode="semantic", task_ids=ids)

    def _keyword_fallback(self, db: Session, *, query: str, top_k: int, note: str) -> SearchResult:
        list_query = TaskListQuery(
            status=None,
            priority=None,
            tags=None,
            keyword=query,
            page=1,
            page_size=top_k,
            sort_by="updated_at",
            sort_order="desc",
        )
        items, _ = self.task_repo.list(db, list_query)
        return SearchResult(mode="keyword_fallback", task_ids=[t.id for t in items], note=note)
