# app/services/huggingface_client.py
import httpx
import base64
from typing import Dict
import asyncio
from app.core.config import settings

class HuggingFaceClient:
    def __init__(self):
        self.api_url = settings.HUGGINGFACE_API_URL
        
    async def convert_2d_to_3d(self, image1_base64: str, image2_base64: str) -> Dict[str, str]:
        """
        2D 이미지 2장을 각각 3D로 변환
        """
        async with httpx.AsyncClient(timeout=300.0) as client:
            tasks = [
                self._convert_single_image(client, image1_base64, "image1"),
                self._convert_single_image(client, image2_base64, "image2")
            ]
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # 예외 처리 개선
            for i, result in enumerate(results):
                if isinstance(result, Exception):
                    raise Exception(f"Image {i+1} conversion failed: {str(result)}")
            
            return {
                "glb1_base64": results[0],
                "glb2_base64": results[1]
            }
    
    async def _convert_single_image(self, client: httpx.AsyncClient, image_base64: str, image_id: str) -> str:
        """
        단일 이미지를 3D GLB로 변환
        """
        try:
            # Base64 디코딩
            image_bytes = base64.b64decode(image_base64)
            
            # multipart/form-data로 전송
            files = {
                "file": ("image.jpg", image_bytes, "image/jpeg")
            }
            
            # 팀원의 Hugging Face API 호출
            response = await client.post(
                f"{self.api_url}/generate",
                files=files,
                timeout=120.0
            )
            
            if response.status_code != 200:
                raise Exception(f"Hugging Face API error: {response.status_code} - {response.text}")
            
            # GLB 파일을 base64로 인코딩하여 반환
            glb_base64 = base64.b64encode(response.content).decode('utf-8')
            return glb_base64
            
        except httpx.ConnectError:
            raise Exception(f"Cannot connect to Hugging Face API: {self.api_url}")
        except httpx.TimeoutException:
            raise Exception(f"Hugging Face API timeout for {image_id}")
        except Exception as e:
            raise Exception(f"Failed to convert {image_id}: {str(e)}")

huggingface_client = HuggingFaceClient()