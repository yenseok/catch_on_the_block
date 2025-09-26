import httpx
import base64
import logging
from typing import Dict, Any, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)


class GmsClient:
    """GMS (Generative Modeling Service) API 클라이언트"""

    def __init__(self, base_url: Optional[str] = None, timeout: int = 300):
        self.base_url = base_url or getattr(settings, 'GMS_API_URL', 'http://localhost:8001')
        self.timeout = timeout

    async def generate_image_from_glb(
        self,
        glb_base64: str,
        image1_base64: str,
        image2_base64: str,
        prompt_text: str
    ) -> Dict[str, Any]:
        """
        GLB 파일과 2D 이미지 2장, 프롬프트를 받아서 새로운 이미지 생성

        Args:
            glb_base64: GLB 파일의 base64 인코딩 데이터
            image1_base64: 첫 번째 2D 이미지의 base64 인코딩 데이터
            image2_base64: 두 번째 2D 이미지의 base64 인코딩 데이터
            prompt_text: GMS에 전달할 프롬프트 텍스트

        Returns:
            Dict with generated image data
            {
                "generated_image_base64": "base64 encoded image",
                "status": "success",
                "processing_time": 123.45
            }
        """
        try:
            request_data = {
                "glb_data": glb_base64,
                "image1_data": image1_base64,
                "image2_data": image2_base64,
                "prompt": prompt_text,
                "generation_params": {
                    "quality": "high",
                    "style": "realistic"
                }
            }

            async with httpx.AsyncClient(timeout=self.timeout) as client:
                logger.info(f"Calling GMS API: {self.base_url}/api/generate-image")

                response = await client.post(
                    f"{self.base_url}/api/generate-image",
                    json=request_data,
                    headers={
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    }
                )

                response.raise_for_status()
                result = response.json()

                logger.info("GMS image generation completed successfully")
                return result

        except httpx.HTTPStatusError as e:
            logger.error(f"GMS API HTTP error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"GMS API error: {e.response.status_code}")

        except httpx.TimeoutException:
            logger.error("GMS API timeout")
            raise Exception("GMS API timeout")

        except Exception as e:
            logger.error(f"GMS API call failed: {str(e)}")
            raise Exception(f"GMS API call failed: {str(e)}")

    async def chat_completion(
        self,
        prompt: str,
        model: str = "gpt-4o",
        temperature: float = 0
    ) -> Dict[str, Any]:
        """
        GMS를 통한 GPT 채팅 완료 API 호출

        Args:
            prompt: 전달할 프롬프트
            model: 사용할 모델 (기본값: gpt-4o)
            temperature: 온도 설정 (기본값: 0)

        Returns:
            GPT 응답 결과
        """
        try:
            if not settings.GMS_API_KEY:
                raise ValueError("GMS_API_KEY is not configured")

            request_data = {
                "model": model,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": temperature
            }

            async with httpx.AsyncClient(timeout=self.timeout) as client:
                logger.info(f"Calling GMS chat completion API: {self.base_url}/chat/completions")

                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.GMS_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json=request_data
                )

                response.raise_for_status()
                result = response.json()

                logger.info("GMS chat completion completed successfully")
                return result

        except httpx.HTTPStatusError as e:
            logger.error(f"GMS chat completion HTTP error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"GMS chat completion error: {e.response.status_code}")

        except httpx.TimeoutException:
            logger.error("GMS chat completion timeout")
            raise Exception("GMS chat completion timeout")

        except Exception as e:
            logger.error(f"GMS chat completion failed: {str(e)}")
            raise Exception(f"GMS chat completion failed: {str(e)}")

    async def health_check(self) -> bool:
        """GMS 서비스 상태 확인"""
        try:
            async with httpx.AsyncClient(timeout=10) as client:
                response = await client.get(f"{self.base_url}/health")
                return response.status_code == 200
        except Exception as e:
            logger.warning(f"GMS health check failed: {e}")
            return False


# 전역 인스턴스
gms_client = GmsClient()