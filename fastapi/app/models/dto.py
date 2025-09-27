from pydantic import BaseModel
from typing import Optional


class AiFusionRequest(BaseModel):
    """Spring에서 전송하는 요청 DTO (2D 이미지용)"""
    imageData1: Optional[str] = None  # Base64 encoded image
    imageData2: Optional[str] = None  # Base64 encoded image
    glb1Base64: Optional[str] = None  # 3D 모델용 (융합 단계에서 사용)
    glb2Base64: Optional[str] = None  # 3D 모델용 (융합 단계에서 사용)


class AiImageTo3dResponse(BaseModel):
    """2D -> 3D 변환 응답 DTO (3D 이미지만 반환)"""
    glb1Base64: str
    glb2Base64: str


class Ai3dFusionRequest(BaseModel):
    """3D 이미지 + JSON 기반 융합 요청 DTO"""
    glb1Base64: str  # 3D 이미지 1
    glb2Base64: str  # 3D 이미지 2
    json1: str       # JSON 파일 1
    json2: str       # JSON 파일 2


class AiFusionResponse(BaseModel):
    """융합 결과 응답 DTO (Spring이 기대하는 형식)"""
    fusedGlbBase64: str
    fusedFbxBase64: str


class PipelineStatusResponse(BaseModel):
    """파이프라인 진행 상태 응답"""
    jobId: str
    status: str      # PROCESSING, CONVERTING_3D, CALLING_GMS, PAINTING, BLENDING, COMPLETED, FAILED
    currentStep: str # 현재 진행 단계 설명
    progress: int    # 0-100 진행률
    message: Optional[str] = None