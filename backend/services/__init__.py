"""
EVO2 Services package
"""
from .auth_service import AuthService, get_auth_service
from .ucsc_service import UCSCService, get_ucsc_service
from .clinvar_service import ClinVarService, get_clinvar_service

__all__ = [
    'AuthService', 'get_auth_service',
    'UCSCService', 'get_ucsc_service',
    'ClinVarService', 'get_clinvar_service'
]
