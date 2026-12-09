from fastapi import APIRouter, BackgroundTasks, HTTPException, status
from sqlalchemy import select

from app.auth import CurrentUser
from app.db import DbSession
from app.models import Search
from app.pipeline.run_search import run_search
from app.schemas import SearchCreate, SearchOut

router = APIRouter(prefix="/api/searches", tags=["searches"])


@router.post("", response_model=SearchOut, status_code=status.HTTP_202_ACCEPTED)
def create_search(
    body: SearchCreate, user: CurrentUser, db: DbSession, background: BackgroundTasks
) -> Search:
    search = Search(
        user_id=user.id,
        name=body.name,
        keywords=body.keywords,
        life_event=body.life_event,
        platforms=body.platforms,
    )
    db.add(search)
    db.commit()
    db.refresh(search)  # loads the defaults the database filled in (status, created_at)

    # Runs after the response is sent: the user gets the id immediately.
    background.add_task(run_search, search.id)
    return search


@router.get("", response_model=list[SearchOut])
def list_searches(
    user: CurrentUser, db: DbSession
) -> list[Search]:  # user: login required
    return list(db.scalars(select(Search).order_by(Search.created_at.desc()).limit(50)))


@router.get("/{search_id}", response_model=SearchOut)
def get_search(
    search_id: int, user: CurrentUser, db: DbSession
) -> Search:  # user: login required
    search = db.get(Search, search_id)
    if search is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Search not found")
    return search
