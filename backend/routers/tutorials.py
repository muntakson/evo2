"""
Tutorials API Router

Handles tutorial prompt examples for educational demonstrations.
"""
import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from pydantic import BaseModel

from database import get_db
from routers.auth import get_optional_user

router = APIRouter(prefix="/api/tutorials", tags=["tutorials"])


class PromptResponse(BaseModel):
    id: int
    title: str
    description: str
    detailed_description: Optional[str] = None
    detailed_description_ko: Optional[str] = None
    category: str
    prompt_type: str
    prompt_sequence: str
    prompt_params: dict
    expected_output: str
    difficulty: str
    learning_objectives: str
    display_order: int
    created_at: str


class PromptListResponse(BaseModel):
    id: int
    title: str
    category: str
    difficulty: str
    display_order: int


@router.get("", response_model=list[PromptListResponse])
async def list_tutorials(
    category: Optional[str] = Query(None, description="Filter by category"),
    difficulty: Optional[str] = Query(None, description="Filter by difficulty"),
    db=Depends(get_db),
    current_user: dict = Depends(get_optional_user)
):
    """
    List all tutorial prompts.

    Supports filtering by category and difficulty level.
    """
    query = "SELECT id, title, category, difficulty, display_order FROM prompts WHERE is_active = 1"
    params = []

    if category:
        query += " AND category = ?"
        params.append(category)

    if difficulty:
        query += " AND difficulty = ?"
        params.append(difficulty)

    query += " ORDER BY display_order ASC"

    cursor = await db.execute(query, params)
    rows = await cursor.fetchall()

    return [
        PromptListResponse(
            id=row[0],
            title=row[1],
            category=row[2],
            difficulty=row[3],
            display_order=row[4]
        )
        for row in rows
    ]


@router.get("/{prompt_id}", response_model=PromptResponse)
async def get_tutorial(
    prompt_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_optional_user)
):
    """Get detailed information about a specific tutorial prompt."""
    cursor = await db.execute(
        """
        SELECT id, title, description, detailed_description, detailed_description_ko,
               category, prompt_type, prompt_sequence, prompt_params, expected_output,
               difficulty, learning_objectives, display_order, created_at
        FROM prompts
        WHERE id = ? AND is_active = 1
        """,
        (prompt_id,)
    )
    row = await cursor.fetchone()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tutorial prompt not found"
        )

    # Parse JSON params
    try:
        prompt_params = json.loads(row[8]) if row[8] else {}
    except json.JSONDecodeError:
        prompt_params = {}

    return PromptResponse(
        id=row[0],
        title=row[1],
        description=row[2],
        detailed_description=row[3],
        detailed_description_ko=row[4],
        category=row[5],
        prompt_type=row[6],
        prompt_sequence=row[7],
        prompt_params=prompt_params,
        expected_output=row[9],
        difficulty=row[10],
        learning_objectives=row[11],
        display_order=row[12],
        created_at=row[13]
    )


@router.get("/categories/list")
async def list_categories(
    db=Depends(get_db)
):
    """Get list of available tutorial categories."""
    cursor = await db.execute(
        """
        SELECT DISTINCT category, COUNT(*) as count
        FROM prompts
        WHERE is_active = 1
        GROUP BY category
        ORDER BY category
        """
    )
    rows = await cursor.fetchall()

    return [
        {"category": row[0], "count": row[1]}
        for row in rows
    ]
