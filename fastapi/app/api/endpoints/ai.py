from fastapi import APIRouter, HTTPException
import uuid
import json

from app.models.dto import AiFusionRequest, AiImageTo3dResponse, Ai3dFusionRequest, AiFusionResponse
from app.services.huggingface_client import huggingface_client
from app.services.ai_model_client import ai_model_client
from app.utils.session_manager import session_manager

router = APIRouter()


@router.get("/health")
async def ai_health():
    return {"status": "AI endpoints ready"}


@router.post("/image-to-3d", response_model=AiImageTo3dResponse)
async def convert_image_to_3d(request: AiFusionRequest):
    """
    Spring에서 2D 이미지 2장을 받아서 3D로 변환 (3D 이미지만 반환)
    """
    try:
        # 2D 이미지 데이터 확인
        if not request.imageData1 or not request.imageData2:
            raise HTTPException(status_code=400, detail="imageData1 and imageData2 are required")

        # HuggingFace를 통해 2D -> 3D 변환
        conversion_result = await huggingface_client.convert_2d_to_3d(
            request.imageData1,
            request.imageData2
        )

        # Spring이 기대하는 형식으로 응답 (3D 이미지만)
        return AiImageTo3dResponse(
            glb1Base64=conversion_result["glb1_base64"],
            glb2Base64=conversion_result["glb2_base64"]
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Image to 3D conversion failed: {str(e)}")


@router.post("/fusion", response_model=AiFusionResponse)
async def fuse_3d_models(request: Ai3dFusionRequest):
    """
    Spring에서 3D 이미지 2장과 JSON 파일 2개를 받아서 최종 GLB, FBX 생성
    """
    try:
        # 필수 데이터 확인
        if not request.glb1Base64 or not request.glb2Base64:
            raise HTTPException(status_code=400, detail="glb1Base64 and glb2Base64 are required")

        if not request.json1 or not request.json2:
            raise HTTPException(status_code=400, detail="json1 and json2 are required")

        # JSON 유효성 검사
        try:
            json.loads(request.json1)
            json.loads(request.json2)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid JSON format")

        # AI Model을 통해 3D 모델 + JSON 융합 수행
        fusion_result = await ai_model_client.fuse_3d_models_with_json(
            request.glb1Base64,
            request.glb2Base64,
            request.json1,
            request.json2
        )

        # Spring이 기대하는 형식으로 응답
        return AiFusionResponse(
            fusedGlbBase64=fusion_result["fused_glb_base64"],
            fusedFbxBase64=fusion_result["fused_fbx_base64"]
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"3D model fusion failed: {str(e)}")