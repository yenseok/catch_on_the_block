from pydantic import BaseModel
from typing import Optional


class ImageTo3dWithStorageRequest(BaseModel):
    """2D -> 3D 변환 요청 (저장 기능 포함)"""
    imageData1: str  # Base64 encoded image
    imageData2: str  # Base64 encoded image
    jobId: str       # Spring에서 전달받은 job ID


class FinalPipelineRequest(BaseModel):
    """최종 파이프라인 요청 DTO"""
    jobId: str       # 임시 저장된 2D 이미지 참조용
    glb1Base64: str  # 3D 이미지 1
    glb2Base64: str  # 3D 이미지 2
    json1: str       # JSON 파일 1
    json2: str       # JSON 파일 2


class PipelineStatusResponse(BaseModel):
    """파이프라인 진행 상태 응답"""
    jobId: str
    status: str      # PROCESSING, CONVERTING_3D, CALLING_GMS, PAINTING, BLENDING, COMPLETED, FAILED
    currentStep: str # 현재 진행 단계 설명
    progress: int    # 0-100 진행률
    message: Optional[str] = None