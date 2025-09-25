import httpx
import base64
import json
from typing import Dict, Any, Optional, Tuple
import asyncio

from app.core.config import settings


class HuggingFaceClient:
    def __init__(self):
        self.api_url = settings.HUGGINGFACE_API_URL
        self.token = settings.HUGGINGFACE_TOKEN
        self.headers = {
            "Authorization": f"Bearer {self.token}" if self.token else None,
            "Content-Type": "application/json"
        }
        # Remove None headers
        self.headers = {k: v for k, v in self.headers.items() if v is not None}

    async def convert_2d_to_3d(self, image1_base64: str, image2_base64: str) -> Dict[str, str]:
        """
        2D 이미지 2장을 3D로 변환 (3D 이미지만 반환)

        Returns:
        {
            "glb1_base64": "...",
            "glb2_base64": "..."
        }
        """
        async with httpx.AsyncClient(timeout=300.0) as client:
            # 각 이미지를 개별적으로 처리
            tasks = [
                self._process_single_image_to_3d(client, image1_base64, "image1"),
                self._process_single_image_to_3d(client, image2_base64, "image2")
            ]

            results = await asyncio.gather(*tasks)

            return {
                "glb1_base64": results[0],
                "glb2_base64": results[1]
            }

    async def _process_single_image_to_3d(self, client: httpx.AsyncClient, image_base64: str, image_id: str) -> str:
        """
        단일 이미지를 3D로 변환 (GLB만 반환)
        """
        # 실제 HuggingFace 모델 엔드포인트 호출
        # 예시: depth estimation + 3D reconstruction 모델

        # 1. Depth Estimation
        depth_payload = {
            "inputs": image_base64,
            "options": {
                "wait_for_model": True,
                "use_cache": False
            }
        }

        try:
            # 실제 구현에서는 적절한 HuggingFace 모델 엔드포인트 사용
            depth_response = await client.post(
                f"{self.api_url}/models/Intel/dpt-large",  # 예시 모델
                headers=self.headers,
                json=depth_payload
            )

            if depth_response.status_code != 200:
                raise Exception(f"Depth estimation failed: {depth_response.text}")

        except Exception as e:
            # HuggingFace 연결 실패 시 mock 데이터 사용
            pass

        # 2. 3D Reconstruction (mock implementation)
        # 실제로는 depth map을 3D mesh로 변환하는 로직
        mock_glb_data = self._generate_mock_glb()
        glb_base64 = base64.b64encode(mock_glb_data).decode()

        return glb_base64

    async def _extract_keypoints(self, client: httpx.AsyncClient, image_base64: str) -> Dict[str, Any]:
        """
        이미지에서 키포인트 추출
        """
        # 실제 키포인트 detection 모델 호출
        keypoint_payload = {
            "inputs": image_base64,
            "options": {
                "wait_for_model": True
            }
        }

        # 예시: pose estimation 모델
        try:
            response = await client.post(
                f"{self.api_url}/models/microsoft/DialoGPT-medium",  # 실제로는 pose estimation 모델
                headers=self.headers,
                json=keypoint_payload
            )

            # Mock keypoints data
            return {
                "keypoints": [
                    {"x": 100, "y": 150, "confidence": 0.9},
                    {"x": 120, "y": 180, "confidence": 0.8},
                    {"x": 140, "y": 200, "confidence": 0.85}
                ],
                "bbox": {"x": 50, "y": 100, "width": 200, "height": 300}
            }
        except Exception as e:
            # Fallback to mock data
            return {
                "keypoints": [
                    {"x": 100, "y": 150, "confidence": 0.9},
                    {"x": 120, "y": 180, "confidence": 0.8}
                ],
                "bbox": {"x": 50, "y": 100, "width": 200, "height": 300}
            }

    def _generate_mock_glb(self) -> bytes:
        """
        Mock GLB 파일 생성 (실제로는 3D reconstruction 결과)
        """
        # 간단한 GLB 헤더 mock
        mock_data = b"glTF" + b"\x02\x00\x00\x00" + b"\x00" * 100
        return mock_data

    async def health_check(self) -> bool:
        """
        HuggingFace API 연결 상태 확인
        """
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.api_url}/models")
                return response.status_code == 200
        except:
            return False


huggingface_client = HuggingFaceClient()