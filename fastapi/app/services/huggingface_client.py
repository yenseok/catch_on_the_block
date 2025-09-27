# app/services/huggingface_client.py
import httpx
import base64
from typing import Dict, Any
import asyncio
from app.core.config import settings

class HuggingFaceClient:
    def __init__(self):
        self.api_url = "https://kg2224-genesis-lab.hf.space"
        # Public 모델이므로 token 불필요
        
    async def convert_2d_to_3d(self, image1_base64: str, image2_base64: str) -> Dict[str, str]:
        """
        2D 이미지 2장을 3D로 변환
        """
        # 두 이미지를 동시에 처리
        async with httpx.AsyncClient(timeout=300.0) as client:
            tasks = [
                self._convert_single_image(client, image1_base64),
                self._convert_single_image(client, image2_base64)
            ]
            
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # 예외 처리
            for i, result in enumerate(results):
                if isinstance(result, Exception):
                    raise Exception(f"Image {i+1} conversion failed: {str(result)}")
            
            return {
                "glb1_base64": results[0],
                "glb2_base64": results[1]
            }
    
    async def _convert_single_image(self, client: httpx.AsyncClient, image_base64: str) -> str:
        """
        단일 이미지를 3D GLB로 변환
        """
        try:
            # Base64 디코딩하여 바이너리 데이터로 변환
            image_bytes = base64.b64decode(image_base64)
            
            # multipart/form-data로 전송
            files = {
                "file": ("image.jpg", image_bytes, "image/jpeg")
            }
            
            response = await client.post(
                f"{self.api_url}/generate",
                files=files,
                timeout=120.0
            )
            
            if response.status_code != 200:
                raise Exception(f"HuggingFace API error: {response.status_code} - {response.text}")
            
            # 응답이 GLB 파일이라고 가정하고 base64로 인코딩
            glb_bytes = response.content
            glb_base64 = base64.b64encode(glb_bytes).decode('utf-8')
            
            return glb_base64
            
        except Exception as e:
            raise Exception(f"Single image conversion failed: {str(e)}")

    async def health_check(self) -> bool:
        """
        HuggingFace API 연결 상태 확인
        """
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                # health check 엔드포인트가 있는지 확인
                response = await client.get(f"{self.api_url}/")
                return response.status_code == 200
        except:
            return False

huggingface_client = HuggingFaceClient()