import httpx
import base64
import logging
from typing import Dict, Any, Optional
from app.core.config import settings

logger = logging.getLogger(__name__)


class GmsClient:
    """GMS (OpenAI 호환) API 클라이언트"""

    def __init__(self):
        self.base_url = settings.GMS_API_URL
        self.api_key = settings.GMS_API_KEY
        self.timeout = 300

    async def generate_image_from_glb(
        self,
        glb_base64: str,
        image1_base64: str,
        image2_base64: str,
        prompt_text: str
    ) -> Dict[str, Any]:
        """
        GLB 파일과 2D 이미지를 기반으로 새로운 이미지 생성
        OpenAI GPT-4 Vision API를 사용하여 이미지 생성 프롬프트 생성
        """
        try:
            # GLB와 이미지 정보를 포함한 프롬프트 생성
            enhanced_prompt = f"""
            {prompt_text}
            
            Context:
            - I have a 3D model (GLB format) that needs texture generation
            - Reference Image 1: Contains style and color information
            - Reference Image 2: Contains additional material details
            
            Please generate a detailed description for creating a photorealistic texture map 
            that combines elements from both reference images and would be suitable for the 3D model.
            Focus on: colors, materials, surface patterns, lighting, and texture details.
            """

            # OpenAI 호환 API 호출
            response_data = await self.chat_completion(
                prompt=enhanced_prompt,
                model="gpt-4o",  # 또는 gpt-4-vision-preview
                temperature=0.7
            )

            # 응답에서 텍스처 설명 추출
            texture_description = response_data['choices'][0]['message']['content']
            
            # Mock 이미지 생성 (실제로는 DALL-E나 다른 이미지 생성 API 사용)
            # 현재는 텍스처 설명만 반환
            mock_image_base64 = self._create_mock_texture_image()

            return {
                "generated_image_base64": mock_image_base64,
                "texture_description": texture_description,
                "status": "success",
                "processing_time": 0
            }

        except Exception as e:
            logger.error(f"GMS image generation failed: {str(e)}")
            raise Exception(f"GMS image generation failed: {str(e)}")

    async def chat_completion(
        self,
        prompt: str,
        model: str = "gpt-4o",
        temperature: float = 0.7
    ) -> Dict[str, Any]:
        """
        GMS를 통한 OpenAI 호환 채팅 완료 API 호출
        """
        try:
            request_data = {
                "model": model,
                "messages": [
                    {
                        "role": "user", 
                        "content": prompt
                    }
                ],
                "temperature": temperature,
                "max_tokens": 1000
            }

            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }

            async with httpx.AsyncClient(timeout=self.timeout) as client:
                logger.info(f"Calling GMS chat completion: {self.base_url}/chat/completions")

                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=request_data
                )

                response.raise_for_status()
                result = response.json()

                logger.info("GMS chat completion completed successfully")
                return result

        except httpx.HTTPStatusError as e:
            logger.error(f"GMS HTTP error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"GMS API error: {e.response.status_code}")

        except httpx.TimeoutException:
            logger.error("GMS API timeout")
            raise Exception("GMS API timeout")

        except Exception as e:
            logger.error(f"GMS API call failed: {str(e)}")
            raise Exception(f"GMS API call failed: {str(e)}")

    def _create_mock_texture_image(self) -> str:
        """
        Mock 텍스처 이미지 생성 (실제로는 이미지 생성 API 사용)
        """
        # 1x1 픽셀 PNG 이미지 (base64)
        mock_png = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\x00\x00\x00\x01\x00\x01\x00\x00\x00\x00\x07\n\x00\x00\x00\x00IEND\xaeB`\x82'
        return base64.b64encode(mock_png).decode('utf-8')

    async def health_check(self) -> bool:
        """GMS 서비스 상태 확인"""
        try:
            # 간단한 chat completion으로 헬스체크
            await self.chat_completion("Hello", temperature=0)
            return True
        except Exception as e:
            logger.warning(f"GMS health check failed: {e}")
            return False


# 전역 인스턴스
gms_client = GmsClient()