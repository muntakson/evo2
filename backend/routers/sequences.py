"""
Sequences API Router

Handles CRUD operations for saved sequences within projects.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional

from database import get_db
from .auth import get_current_user

router = APIRouter(prefix="/api/sequences", tags=["sequences"])


class SequenceSaveRequest(BaseModel):
    project_id: int
    name: str
    sequence: str
    length: int
    gc_content: float
    prompt: Optional[str] = None
    temperature: Optional[float] = None
    top_k: Optional[int] = None
    generation_time_ms: Optional[int] = None


class SavedSequenceResponse(BaseModel):
    id: int
    project_id: int
    user_id: int
    name: str
    sequence: str
    length: int
    gc_content: float
    prompt: Optional[str]
    temperature: Optional[float]
    top_k: Optional[int]
    generation_time_ms: Optional[int]
    created_at: str


class SavedSequenceListItem(BaseModel):
    id: int
    project_id: int
    name: str
    length: int
    gc_content: float
    prompt: Optional[str]
    temperature: Optional[float]
    created_at: str


def _row_to_list_item(row) -> dict:
    return {
        "id": row["id"],
        "project_id": row["project_id"],
        "name": row["name"],
        "length": row["length"],
        "gc_content": row["gc_content"],
        "prompt": row["prompt"],
        "temperature": row["temperature"],
        "created_at": str(row["created_at"]),
    }


def _row_to_full(row) -> dict:
    return {
        "id": row["id"],
        "project_id": row["project_id"],
        "user_id": row["user_id"],
        "name": row["name"],
        "sequence": row["sequence"],
        "length": row["length"],
        "gc_content": row["gc_content"],
        "prompt": row["prompt"],
        "temperature": row["temperature"],
        "top_k": row["top_k"],
        "generation_time_ms": row["generation_time_ms"],
        "created_at": str(row["created_at"]),
    }


@router.post("", response_model=SavedSequenceResponse, status_code=status.HTTP_201_CREATED)
async def save_sequence(
    data: SequenceSaveRequest,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Save a sequence to a project."""
    # Verify project ownership
    cursor = await db.execute(
        "SELECT id FROM projects WHERE id = ? AND user_id = ?",
        (data.project_id, current_user["id"]),
    )
    if not await cursor.fetchone():
        raise HTTPException(status_code=404, detail="Project not found")

    cursor = await db.execute(
        """
        INSERT INTO saved_sequences
            (project_id, user_id, name, sequence, length, gc_content, prompt, temperature, top_k, generation_time_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            data.project_id,
            current_user["id"],
            data.name,
            data.sequence,
            data.length,
            data.gc_content,
            data.prompt,
            data.temperature,
            data.top_k,
            data.generation_time_ms,
        ),
    )
    await db.execute(
        "UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        (data.project_id,),
    )
    await db.commit()
    seq_id = cursor.lastrowid

    row_cursor = await db.execute(
        "SELECT * FROM saved_sequences WHERE id = ?", (seq_id,)
    )
    row = await row_cursor.fetchone()
    return _row_to_full(row)


@router.get("", response_model=list[SavedSequenceListItem])
async def list_sequences(
    project_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """List sequences in a project (without full sequence text)."""
    # Verify project ownership
    cursor = await db.execute(
        "SELECT id FROM projects WHERE id = ? AND user_id = ?",
        (project_id, current_user["id"]),
    )
    if not await cursor.fetchone():
        raise HTTPException(status_code=404, detail="Project not found")

    cursor = await db.execute(
        """
        SELECT id, project_id, name, length, gc_content, prompt, temperature, created_at
        FROM saved_sequences
        WHERE project_id = ? AND user_id = ?
        ORDER BY created_at DESC
        """,
        (project_id, current_user["id"]),
    )
    rows = await cursor.fetchall()
    return [_row_to_list_item(r) for r in rows]


@router.get("/{sequence_id}", response_model=SavedSequenceResponse)
async def get_sequence(
    sequence_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Get a full saved sequence by ID."""
    cursor = await db.execute(
        "SELECT * FROM saved_sequences WHERE id = ? AND user_id = ?",
        (sequence_id, current_user["id"]),
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Sequence not found")
    return _row_to_full(row)


@router.delete("/{sequence_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sequence(
    sequence_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Delete a saved sequence."""
    cursor = await db.execute(
        "SELECT id, project_id FROM saved_sequences WHERE id = ? AND user_id = ?",
        (sequence_id, current_user["id"]),
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Sequence not found")

    await db.execute("DELETE FROM saved_sequences WHERE id = ?", (sequence_id,))
    await db.execute(
        "UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        (row["project_id"],),
    )
    await db.commit()
