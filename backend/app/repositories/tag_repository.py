from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.tag import Tag


class TagRepository:
    def get_by_names(self, db: Session, names: list[str]) -> list[Tag]:
        if not names:
            return []
        stmt = select(Tag).where(Tag.name.in_(names))
        return list(db.execute(stmt).scalars().all())

    def create(self, db: Session, tag: Tag) -> Tag:
        db.add(tag)
        db.flush()
        return tag

