from fastapi import APIRouter, HTTPException, BackgroundTasks
import uuid
import json
import logging
from pathlib import Path

from app.models.dto import AiFusionRequest, AiImageTo3dResponse, Ai3dFusionRequest, AiFusionResponse
from app.models.dto_extended import (
    ImageTo3dWithStorageRequest,
    FinalPipelineRequest,
    PipelineStatusResponse
)
from app.services.huggingface_client import huggingface_client
from app.services.ai_model_client import ai_model_client
from app.services.gms_client import gms_client
from app.services.painting_client import painting_client
from app.services.blender_client import blender_client
from app.storage.temp_manager import temp_manager
from app.utils.session_manager import session_manager

logger = logging.getLogger(__name__)

router = APIRouter()

# 파이프라인 상태 저장소 (실제 운영에서는 Redis 등 사용 권장)
pipeline_status = {}


def load_prompt_template() -> str:
    """프롬프트 템플릿 파일 로드"""
    try:
        prompt_file = Path("prompt_template.txt")
        if prompt_file.exists():
            return prompt_file.read_text(encoding='utf-8')
        else:
            # 기본 프롬프트
            return "Generate a high-quality realistic image based on the provided 3D model and reference images."
    except Exception as e:
        logger.warning(f"Failed to load prompt template: {e}")
        return "Generate a high-quality realistic image based on the provided 3D model and reference images."


async def update_pipeline_status(job_id: str, status: str, step: str, progress: int, message: str = None):
    """파이프라인 상태 업데이트"""
    pipeline_status[job_id] = {
        "jobId": job_id,
        "status": status,
        "currentStep": step,
        "progress": progress,
        "message": message
    }
    logger.info(f"Pipeline {job_id}: {status} - {step} ({progress}%)")


@router.get("/health")
async def ai_health():
    return {"status": "AI endpoints ready"}


@router.post("/image-to-3d", response_model=AiImageTo3dResponse)
async def convert_image_to_3d(request: AiFusionRequest):
    """
    2D 이미지를 3D로 변환하고 임시 저장 (기존 엔드포인트 + 파이프라인 로직)
    Spring에서 jobId 없이 호출할 경우 자동 생성
    """
    try:
        # jobId 생성 (기존 호환성을 위해 자동 생성)
        job_id = str(uuid.uuid4())

        # 2D 이미지 데이터 검증
        if not request.imageData1 or not request.imageData2:
            raise HTTPException(status_code=400, detail="imageData1 and imageData2 are required")

        # 2D 이미지를 임시 저장소에 저장
        temp_manager.save_image(job_id, request.imageData1, "image1.jpg")
        temp_manager.save_image(job_id, request.imageData2, "image2.jpg")
        logger.info(f"Saved 2D images for job {job_id}")

        # HuggingFace를 통해 2D -> 3D 변환
        conversion_result = await huggingface_client.convert_2d_to_3d(
            request.imageData1,
            request.imageData2
        )

        # 기존 형식으로 응답 반환 (Spring 호환성)
        return AiImageTo3dResponse(
            glb1Base64=conversion_result["glb1_base64"],
            glb2Base64=conversion_result["glb2_base64"]
        )

    except Exception as e:
        logger.error(f"Image to 3D conversion with storage failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Image to 3D conversion failed: {str(e)}")


# 새로운 저장 기능이 포함된 엔드포인트 (기존과 동일한 기능이지만 jobId를 명시적으로 받음)
@router.post("/image-to-3d-with-storage", response_model=AiImageTo3dResponse)
async def convert_image_to_3d_with_storage(request: ImageTo3dWithStorageRequest):
    """
    2D 이미지를 3D로 변환하고 임시 저장 (jobId 명시적 전달)
    """
    try:
        job_id = request.jobId

        # 2D 이미지 데이터 검증
        if not request.imageData1 or not request.imageData2:
            raise HTTPException(status_code=400, detail="imageData1 and imageData2 are required")

        # 2D 이미지를 임시 저장소에 저장
        temp_manager.save_image(job_id, request.imageData1, "image1.jpg")
        temp_manager.save_image(job_id, request.imageData2, "image2.jpg")
        logger.info(f"Saved 2D images for job {job_id}")

        # HuggingFace를 통해 2D -> 3D 변환
        conversion_result = await huggingface_client.convert_2d_to_3d(
            request.imageData1,
            request.imageData2
        )

        # 응답 반환 (기존 형식 유지)
        return AiImageTo3dResponse(
            glb1Base64=conversion_result["glb1_base64"],
            glb2Base64=conversion_result["glb2_base64"]
        )

    except Exception as e:
        logger.error(f"Image to 3D conversion with storage failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Image to 3D conversion failed: {str(e)}")


@router.post("/fusion", response_model=AiFusionResponse)
async def fuse_3d_models(request: Ai3dFusionRequest, background_tasks: BackgroundTasks):
    """
    전체 파이프라인 실행 (기존 엔드포인트 + 파이프라인 로직)
    Spring에서 3D 이미지 2장과 JSON 파일 2개를 받아서 최종 GLB, FBX 생성
    """
    job_id = str(uuid.uuid4())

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

        # 파이프라인 상태 초기화
        await update_pipeline_status(job_id, "PROCESSING", "Starting fusion pipeline", 10)

        # 1. 저장된 2D 이미지 로드 (jobId가 없으므로 기본값 사용 또는 건너뛰기)
        # 기존 호환성을 위해 이미지 로드는 선택적으로 처리
        image1_base64 = None
        image2_base64 = None

        # 임시로 더미 이미지를 사용하거나 이미지 없이 진행
        logger.info(f"Running fusion pipeline for job {job_id} without stored images")

        # 2. AI Model을 통한 3D 모델 융합
        await update_pipeline_status(job_id, "PROCESSING", "Fusing 3D models", 25)

        fusion_result = await ai_model_client.fuse_3d_models_with_json(
            request.glb1Base64,
            request.glb2Base64,
            request.json1,
            request.json2
        )

        fused_glb_base64 = fusion_result["fused_glb_base64"]
        logger.info("AI model fusion completed")

        # 3. GMS를 통한 이미지 생성 (이미지가 없으면 스킵)
        if image1_base64 and image2_base64:
            await update_pipeline_status(job_id, "CALLING_GMS", "Generating image with GMS", 45)

            prompt_text = load_prompt_template()
            gms_result = await gms_client.generate_image_from_glb(
                fused_glb_base64,
                image1_base64,
                image2_base64,
                prompt_text
            )

            generated_image_base64 = gms_result["generated_image_base64"]
            logger.info("GMS image generation completed")
        else:
            await update_pipeline_status(job_id, "SKIPPING_GMS", "Skipping GMS (no reference images)", 45)
            generated_image_base64 = None
            logger.info("GMS step skipped - no reference images available")

        # 4. Painting Model을 통한 3D 메쉬 페인팅 (임시 스킵)
        await update_pipeline_status(job_id, "PAINTING", "Skipping painting step (not implemented)", 70)
        logger.info("Painting step skipped - using fused GLB as final result")

        # 5. Blender를 통한 GLB → FBX 변환 (임시 스킵)
        await update_pipeline_status(job_id, "BLENDING", "Skipping FBX conversion (not implemented)", 90)
        logger.info("Blender conversion skipped - using AI Model result")

        # 6. 파이프라인 완료
        await update_pipeline_status(job_id, "COMPLETED", "Pipeline completed successfully", 100)

        # 백그라운드에서 임시 파일 정리 (jobId가 있는 경우만)
        # background_tasks.add_task(temp_manager.cleanup_job, job_id)

        # Spring이 기대하는 형식으로 응답 (기존 AI Model 결과 사용)
        return AiFusionResponse(
            fusedGlbBase64=fusion_result["fused_glb_base64"],
            fusedFbxBase64=fusion_result["fused_fbx_base64"]
        )

    except HTTPException:
        raise
    except Exception as e:
        await update_pipeline_status(job_id, "FAILED", f"Pipeline failed: {str(e)}", 0, str(e))
        logger.error(f"Fusion pipeline execution failed for job {job_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"3D model fusion failed: {str(e)}")


# 새로운 전체 파이프라인 엔드포인트 (jobId 명시적 전달)
@router.post("/final-pipeline", response_model=AiFusionResponse)
async def execute_final_pipeline(request: FinalPipelineRequest, background_tasks: BackgroundTasks):
    """
    최종 파이프라인 실행 (jobId 명시적 전달)
    """
    job_id = request.jobId

    try:
        # 파이프라인 상태 초기화
        await update_pipeline_status(job_id, "PROCESSING", "Starting final pipeline", 10)

        # 1. 저장된 2D 이미지 로드
        image1_base64 = temp_manager.load_image_as_base64(job_id, "image1.jpg")
        image2_base64 = temp_manager.load_image_as_base64(job_id, "image2.jpg")

        if not image1_base64 or not image2_base64:
            raise HTTPException(status_code=404, detail=f"Stored images not found for job {job_id}")

        logger.info(f"Loaded stored 2D images for job {job_id}")

        # 2. AI Model을 통한 3D 모델 융합
        await update_pipeline_status(job_id, "PROCESSING", "Fusing 3D models", 25)

        fusion_result = await ai_model_client.fuse_3d_models_with_json(
            request.glb1Base64,
            request.glb2Base64,
            request.json1,
            request.json2
        )

        fused_glb_base64 = fusion_result["fused_glb_base64"]
        logger.info("AI model fusion completed")

        # 3. GMS를 통한 이미지 생성
        await update_pipeline_status(job_id, "CALLING_GMS", "Generating image with GMS", 45)

        prompt_text = load_prompt_template()
        gms_result = await gms_client.generate_image_from_glb(
            fused_glb_base64,
            image1_base64,
            image2_base64,
            prompt_text
        )

        generated_image_base64 = gms_result["generated_image_base64"]
        logger.info("GMS image generation completed")

        # 4. Painting Model을 통한 3D 메쉬 페인팅 (임시 스킵)
        await update_pipeline_status(job_id, "PAINTING", "Skipping painting step (not implemented)", 70)
        logger.info("Painting step skipped - using fused GLB as final result")

        # 5. Blender를 통한 GLB → FBX 변환 (임시 스킵)
        await update_pipeline_status(job_id, "BLENDING", "Skipping FBX conversion (not implemented)", 90)
        logger.info("Blender conversion skipped - GLB only")

        # 최종 결과는 융합된 GLB 사용
        final_glb_base64 = fused_glb_base64
        final_fbx_base64 = fusion_result["fused_fbx_base64"]  # AI Model에서 제공하는 FBX 사용

        # 6. 파이프라인 완료
        await update_pipeline_status(job_id, "COMPLETED", "Pipeline completed successfully", 100)

        # 백그라운드에서 임시 파일 정리
        background_tasks.add_task(temp_manager.cleanup_job, job_id)

        # Spring이 기대하는 형식으로 응답
        return AiFusionResponse(
            fusedGlbBase64=final_glb_base64,
            fusedFbxBase64=final_fbx_base64
        )

    except HTTPException:
        raise
    except Exception as e:
        await update_pipeline_status(job_id, "FAILED", f"Pipeline failed: {str(e)}", 0, str(e))
        logger.error(f"Final pipeline execution failed for job {job_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Final pipeline execution failed: {str(e)}")


@router.get("/pipeline-status/{job_id}", response_model=PipelineStatusResponse)
async def get_pipeline_status(job_id: str):
    """파이프라인 진행 상태 조회"""
    if job_id not in pipeline_status:
        raise HTTPException(status_code=404, detail="Pipeline status not found")

    status_data = pipeline_status[job_id]
    return PipelineStatusResponse(**status_data)


@router.delete("/pipeline-cleanup/{job_id}")
async def cleanup_pipeline_data(job_id: str):
    """파이프라인 데이터 수동 정리"""
    try:
        # 임시 파일 정리
        temp_manager.cleanup_job(job_id)

        # 상태 데이터 정리
        if job_id in pipeline_status:
            del pipeline_status[job_id]

        return {"message": f"Pipeline data cleaned up for job {job_id}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Cleanup failed: {str(e)}")


@router.get("/storage-info")
async def get_storage_info():
    """임시 저장소 정보 조회"""
    return temp_manager.get_storage_info()