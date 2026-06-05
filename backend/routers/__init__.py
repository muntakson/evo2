"""
EVO2 API Routers package
"""
from .auth import router as auth_router
from .variants import router as variants_router
from .predictions import router as predictions_router
from .genes import router as genes_router
from .phage import router as phage_router
from .phage_annotations import router as phage_annotations_router
from .tutorials import router as tutorials_router
from .generation import router as generation_router
from .projects import router as projects_router
from .sequences import router as sequences_router

__all__ = [
    'auth_router',
    'variants_router',
    'predictions_router',
    'genes_router',
    'phage_router',
    'phage_annotations_router',
    'tutorials_router',
    'generation_router',
    'projects_router',
    'sequences_router',
]
