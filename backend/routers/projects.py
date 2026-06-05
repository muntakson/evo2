"""
Projects API Router

Handles CRUD operations for user projects that organize saved sequences.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import Optional

from database import get_db
from .auth import get_current_user

router = APIRouter(prefix="/api/projects", tags=["projects"])


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: str
    sequence_count: int
    created_at: str
    updated_at: str


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    data: ProjectCreate,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Create a new project."""
    cursor = await db.execute(
        "INSERT INTO projects (user_id, name, description) VALUES (?, ?, ?)",
        (current_user["id"], data.name, data.description or ""),
    )
    await db.commit()
    project_id = cursor.lastrowid

    row = await db.execute(
        """
        SELECT p.*, 0 as sequence_count
        FROM projects p WHERE p.id = ?
        """,
        (project_id,),
    )
    project = await row.fetchone()
    return {
        "id": project["id"],
        "user_id": project["user_id"],
        "name": project["name"],
        "description": project["description"],
        "sequence_count": 0,
        "created_at": str(project["created_at"]),
        "updated_at": str(project["updated_at"]),
    }


@router.get("", response_model=list[ProjectResponse])
async def list_projects(
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """List all projects for the current user."""
    cursor = await db.execute(
        """
        SELECT p.*, COALESCE(sq.cnt, 0) as sequence_count
        FROM projects p
        LEFT JOIN (
            SELECT project_id, COUNT(*) as cnt FROM saved_sequences GROUP BY project_id
        ) sq ON sq.project_id = p.id
        WHERE p.user_id = ?
        ORDER BY p.updated_at DESC
        """,
        (current_user["id"],),
    )
    rows = await cursor.fetchall()
    return [
        {
            "id": r["id"],
            "user_id": r["user_id"],
            "name": r["name"],
            "description": r["description"],
            "sequence_count": r["sequence_count"],
            "created_at": str(r["created_at"]),
            "updated_at": str(r["updated_at"]),
        }
        for r in rows
    ]


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Get a project by ID (must be owned by current user)."""
    cursor = await db.execute(
        """
        SELECT p.*, COALESCE(sq.cnt, 0) as sequence_count
        FROM projects p
        LEFT JOIN (
            SELECT project_id, COUNT(*) as cnt FROM saved_sequences GROUP BY project_id
        ) sq ON sq.project_id = p.id
        WHERE p.id = ? AND p.user_id = ?
        """,
        (project_id, current_user["id"]),
    )
    row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Project not found")
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "name": row["name"],
        "description": row["description"],
        "sequence_count": row["sequence_count"],
        "created_at": str(row["created_at"]),
        "updated_at": str(row["updated_at"]),
    }


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: int,
    data: ProjectUpdate,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Update a project's name and/or description."""
    # Verify ownership
    cursor = await db.execute(
        "SELECT * FROM projects WHERE id = ? AND user_id = ?",
        (project_id, current_user["id"]),
    )
    project = await cursor.fetchone()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    name = data.name if data.name is not None else project["name"]
    description = data.description if data.description is not None else project["description"]

    await db.execute(
        "UPDATE projects SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
        (name, description, project_id),
    )
    await db.commit()

    return await get_project(project_id, db, current_user)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int,
    db=Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """Delete a project and all its sequences."""
    cursor = await db.execute(
        "SELECT id FROM projects WHERE id = ? AND user_id = ?",
        (project_id, current_user["id"]),
    )
    if not await cursor.fetchone():
        raise HTTPException(status_code=404, detail="Project not found")

    await db.execute("DELETE FROM saved_sequences WHERE project_id = ?", (project_id,))
    await db.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    await db.commit()
