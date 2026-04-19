from __future__ import annotations

import time
from typing import Any

from fastapi import HTTPException
from fastapi.encoders import jsonable_encoder
from pydantic import ValidationError

from app.ai.factory import get_provider
from app.core.config import get_settings
from app.services.ai_log_service import AILogService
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


class AIService:
    def __init__(self) -> None:
        self.log_service = AILogService()

    def parse_task(self, *, req: ParseTaskRequest, db=None) -> ParseTaskResponse:
        provider = get_provider()
        started = time.perf_counter()
        try:
            data = provider.parse_task_from_text(req.text)
            parsed = ParseTaskResponse.model_validate(data)
            # if db is not None:
            #     self.log_service.log(
            #         db,
            #         action_type="parse_task",
            #         input_payload=req.model_dump(),
            #         output_payload=parsed.model_dump(),
            #         provider=provider.info,
            #         started_at=started,
            #         success=True,
            #     )
            #     db.commit()
            if db is not None:
                try:
                    self.log_service.log(
                        db,
                        action_type="parse_task",
                        input_payload=jsonable_encoder(req),
                        output_payload=jsonable_encoder(parsed),
                        provider=provider.info,
                        started_at=started,
                        success=True,
                    )
                    db.commit()
                except Exception:
                    db.rollback()
                    # 建议日志失败不要影响主流程
                    # 可以换成 logger.exception("failed to write ai log")
            return parsed
        except ValidationError as e:
            settings = get_settings()
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="parse_task",
                    input_payload=req.model_dump(),
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            detail: object = "AI output validation failed"
            if settings.app_env.lower() != "prod":
                detail = {"message": "AI output validation failed", "errors": e.errors()}
            raise HTTPException(status_code=500, detail=detail) from e
        except HTTPException:
            raise
        except Exception as e:
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="parse_task",
                    input_payload=req.model_dump(),
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            raise HTTPException(status_code=503, detail="AI temporarily unavailable") from e
        finally:
            _ = time.perf_counter() - started

    def suggest_metadata(self, *, req: SuggestMetadataRequest, db=None) -> SuggestMetadataResponse:
        provider = get_provider()
        started = time.perf_counter()
        try:
            data = provider.suggest_task_metadata(req.model_dump())
            out = SuggestMetadataResponse.model_validate(data)
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="suggest_metadata",
                    input_payload=req.model_dump(),
                    output_payload=out.model_dump(),
                    provider=provider.info,
                    started_at=started,
                    success=True,
                )
                db.commit()
            return out
        except ValidationError as e:
            settings = get_settings()
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="suggest_metadata",
                    input_payload=req.model_dump(),
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            detail: object = "AI output validation failed"
            if settings.app_env.lower() != "prod":
                detail = {"message": "AI output validation failed", "errors": e.errors()}
            raise HTTPException(status_code=500, detail=detail) from e
        except HTTPException:
            raise
        except Exception as e:
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="suggest_metadata",
                    input_payload=req.model_dump(),
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            raise HTTPException(status_code=503, detail="AI temporarily unavailable") from e
        finally:
            _ = time.perf_counter() - started

    def breakdown(self, *, payload: dict[str, Any], db=None) -> BreakdownResponse:
        provider = get_provider()
        started = time.perf_counter()
        try:
            data = provider.breakdown_task(payload)
            out = BreakdownResponse.model_validate(data)
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="breakdown",
                    input_payload=payload,
                    output_payload=out.model_dump(),
                    provider=provider.info,
                    started_at=started,
                    success=True,
                )
                db.commit()
            return out
        except ValidationError as e:
            settings = get_settings()
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="breakdown",
                    input_payload=payload,
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            detail: object = "AI output validation failed"
            if settings.app_env.lower() != "prod":
                detail = {"message": "AI output validation failed", "errors": e.errors()}
            raise HTTPException(status_code=500, detail=detail) from e
        except HTTPException:
            raise
        except Exception as e:
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="breakdown",
                    input_payload=payload,
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            raise HTTPException(status_code=503, detail="AI temporarily unavailable") from e
        finally:
            _ = time.perf_counter() - started

    def summarize(self, *, payload: dict[str, Any], db=None) -> SummarizeResponse:
        provider = get_provider()
        started = time.perf_counter()
        try:
            data = provider.summarize_tasks(payload)
            out = SummarizeResponse.model_validate(data)
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="summarize",
                    input_payload=payload,
                    output_payload=out.model_dump(),
                    provider=provider.info,
                    started_at=started,
                    success=True,
                )
                db.commit()
            return out
        except ValidationError as e:
            settings = get_settings()
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="summarize",
                    input_payload=payload,
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            detail: object = "AI output validation failed"
            if settings.app_env.lower() != "prod":
                detail = {"message": "AI output validation failed", "errors": e.errors()}
            raise HTTPException(status_code=500, detail=detail) from e
        except HTTPException:
            raise
        except Exception as e:
            if db is not None:
                self.log_service.log(
                    db,
                    action_type="summarize",
                    input_payload=payload,
                    output_payload=None,
                    provider=provider.info,
                    started_at=started,
                    success=False,
                    error_message=str(e),
                )
                db.commit()
            raise HTTPException(status_code=503, detail="AI temporarily unavailable") from e
        finally:
            _ = time.perf_counter() - started
