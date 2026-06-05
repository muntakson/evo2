"""
Sequence Generation API Router

Handles DNA sequence generation using EVO2 model.
"""
import time
import asyncio
import json
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from routers.auth import get_optional_user
from models.evo2_model import evo2_model

router = APIRouter(prefix="/api/generate", tags=["generation"])

# Global dict to track generation progress
_generation_progress = {}


class GenerationRequest(BaseModel):
    prompt: str = Field(..., min_length=4, max_length=100, description="Starting DNA sequence")
    length: int = Field(default=500, ge=100, le=50000, description="Target sequence length")
    temperature: float = Field(default=0.8, ge=0.1, le=2.0, description="Sampling temperature")
    top_k: int = Field(default=50, ge=1, le=100, description="Top-k sampling parameter")
    num_sequences: int = Field(default=1, ge=1, le=5, description="Number of sequences to generate")


class GenerationResponse(BaseModel):
    sequence: str
    prompt: str
    length: int
    generation_time_ms: int
    parameters: dict


class BatchGenerationResponse(BaseModel):
    sequences: list[GenerationResponse]
    total_time_ms: int


@router.post("", response_model=GenerationResponse)
async def generate_sequence(
    request: GenerationRequest,
    current_user: dict = Depends(get_optional_user)
):
    """
    Generate a DNA sequence using EVO2.

    The model extends the provided prompt sequence to the target length
    using learned genomic patterns.
    """
    # Validate prompt is DNA
    valid_bases = set('ACGTacgt')
    if not all(c in valid_bases for c in request.prompt):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Prompt must contain only DNA bases (A, C, G, T)"
        )

    # Check model is ready
    if not evo2_model.is_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="EVO2 model is not ready. Please try again later."
        )

    try:
        start_time = time.time()

        # Generate sequence
        generated_sequence = evo2_model.generate(
            prompt=request.prompt.upper(),
            length=request.length,
            temperature=request.temperature,
            top_k=request.top_k,
            use_kv_cache=True
        )

        generation_time_ms = int((time.time() - start_time) * 1000)

        return GenerationResponse(
            sequence=generated_sequence,
            prompt=request.prompt.upper(),
            length=len(generated_sequence),
            generation_time_ms=generation_time_ms,
            parameters={
                "temperature": request.temperature,
                "top_k": request.top_k,
                "prompt_length": len(request.prompt)
            }
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Sequence generation failed: {str(e)}"
        )


@router.post("/batch", response_model=BatchGenerationResponse)
async def generate_batch_sequences(
    request: GenerationRequest,
    current_user: dict = Depends(get_optional_user)
):
    """
    Generate multiple DNA sequences in batch.

    Useful for exploring sequence diversity at different temperatures
    or generating multiple variants for comparison.
    """
    # Validate prompt is DNA
    valid_bases = set('ACGTacgt')
    if not all(c in valid_bases for c in request.prompt):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Prompt must contain only DNA bases (A, C, G, T)"
        )

    # Check model is ready
    if not evo2_model.is_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="EVO2 model is not ready. Please try again later."
        )

    try:
        start_time = time.time()

        # Generate multiple sequences
        prompts = [request.prompt.upper()] * request.num_sequences
        generated_sequences = evo2_model.generate_batch(
            prompts=prompts,
            length=request.length,
            temperature=request.temperature,
            top_k=request.top_k
        )

        total_time_ms = int((time.time() - start_time) * 1000)

        results = [
            GenerationResponse(
                sequence=seq,
                prompt=request.prompt.upper(),
                length=len(seq),
                generation_time_ms=total_time_ms // len(generated_sequences),
                parameters={
                    "temperature": request.temperature,
                    "top_k": request.top_k,
                    "prompt_length": len(request.prompt),
                    "batch_index": i
                }
            )
            for i, seq in enumerate(generated_sequences)
        ]

        return BatchGenerationResponse(
            sequences=results,
            total_time_ms=total_time_ms
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Batch sequence generation failed: {str(e)}"
        )


@router.post("/stream", response_class=StreamingResponse)
async def generate_sequence_stream(
    request: GenerationRequest,
    current_user: dict = Depends(get_optional_user)
):
    """
    Generate a DNA sequence with real-time progress updates via Server-Sent Events (SSE).

    Returns a stream of progress events:
    - progress: Current generation status
    - complete: Final generated sequence
    - error: If generation fails
    """
    # Validate prompt is DNA
    valid_bases = set('ACGTacgt')
    if not all(c in valid_bases for c in request.prompt):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Prompt must contain only DNA bases (A, C, G, T)"
        )

    # Check model is ready
    if not evo2_model.is_ready:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="EVO2 model is not ready. Please try again later."
        )

    async def event_generator():
        """Generate SSE events for progress updates."""
        import threading

        result_container = {"sequence": None, "error": None}
        progress_data = {"current": 0, "total": request.length, "elapsed": 0}

        def progress_callback(current, total, elapsed):
            """Called by model during generation."""
            progress_data["current"] = current
            progress_data["total"] = total
            progress_data["elapsed"] = elapsed

        def run_generation():
            """Run generation in background thread."""
            try:
                start_time = time.time()
                generated_sequence = evo2_model.generate(
                    prompt=request.prompt.upper(),
                    length=request.length,
                    temperature=request.temperature,
                    top_k=request.top_k,
                    use_kv_cache=True,
                    progress_callback=progress_callback
                )
                result_container["sequence"] = generated_sequence
                result_container["generation_time"] = time.time() - start_time
            except Exception as e:
                result_container["error"] = str(e)

        # Start generation in background thread
        thread = threading.Thread(target=run_generation, daemon=True)
        thread.start()

        # Stream progress updates
        last_current = 0
        while thread.is_alive():
            await asyncio.sleep(0.5)  # Update every 500ms

            current = progress_data["current"]
            total = progress_data["total"]
            elapsed = progress_data["elapsed"]

            # Only send update if progress changed
            if current > last_current:
                percent = (current / total * 100) if total > 0 else 0
                speed = current / elapsed if elapsed > 0 else 0
                eta = (total - current) / speed if speed > 0 else 0

                event_data = {
                    "current": current,
                    "total": total,
                    "percent": round(percent, 1),
                    "speed": round(speed, 1),
                    "eta_seconds": round(eta, 1),
                    "elapsed": round(elapsed, 1)
                }
                yield f"event: progress\ndata: {json.dumps(event_data)}\n\n"
                last_current = current

        # Wait for thread to complete
        thread.join()

        # Send final result or error
        if result_container["error"]:
            error_data = {"message": result_container["error"]}
            yield f"event: error\ndata: {json.dumps(error_data)}\n\n"
        else:
            complete_data = {
                "sequence": result_container["sequence"],
                "length": len(result_container["sequence"]),
                "generation_time_ms": int(result_container["generation_time"] * 1000),
                "prompt": request.prompt.upper(),
                "parameters": {
                    "temperature": request.temperature,
                    "top_k": request.top_k,
                    "prompt_length": len(request.prompt)
                }
            }
            yield f"event: complete\ndata: {json.dumps(complete_data)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # Disable nginx buffering
        }
    )
