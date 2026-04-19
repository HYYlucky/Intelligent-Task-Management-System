from __future__ import annotations

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.tag import Tag
from app.repositories.tag_repository import TagRepository


class TagService:
    def __init__(self, repo: TagRepository | None = None) -> None:
        self.repo = repo or TagRepository()

    def ensure_tags(self, db: Session, names: list[str]) -> list[Tag]:
        names = [n.strip().lower() for n in names if n.strip()]
        if not names:
            return []

        existing = {t.name: t for t in self.repo.get_by_names(db, names)}
        result: list[Tag] = []
        for name in names:
            if name in existing:
                result.append(existing[name])
                continue
            try:
                tag = self.repo.create(db, Tag(name=name))
                existing[name] = tag
                result.append(tag)
            except IntegrityError:
                db.rollback()
                tag = self.repo.get_by_names(db, [name])
                if tag:
                    result.append(tag[0])
                else:
                    raise
        return result

