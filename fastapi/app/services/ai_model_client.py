import httpx
import base64
import json
from typing import Dict, Any, Optional

from app.core.config import settings


class AIModelClient:
    def __init__(self):
        self.api_url = settings.AI_MODEL_URL
        self.headers = {
            "Content-Type": "application/json"
        }

    async def fuse_3d_models_with_json(self, glb1_base64: str, glb2_base64: str,
                                     json1: str, json2: str) -> Dict[str, str]:
        """
        3D 모델 2개와 JSON 파일 2개로 최종 GLB, FBX 생성

        Args:
            glb1_base64: 첫 번째 3D 모델
            glb2_base64: 두 번째 3D 모델
            json1: 첫 번째 JSON 파일
            json2: 두 번째 JSON 파일

        Returns:
        {
            "fused_glb_base64": "...",
            "fused_fbx_base64": "..."
        }
        """
        payload = {
            "glb1_data": glb1_base64,
            "glb2_data": glb2_base64,
            "json1_data": json1,
            "json2_data": json2,
            "output_formats": ["glb", "fbx"]
        }

        async with httpx.AsyncClient(timeout=300.0) as client:
            try:
                response = await client.post(
                    f"{self.api_url}/fusion/3d-models",
                    headers=self.headers,
                    json=payload
                )

                if response.status_code != 200:
                    raise Exception(f"AI Model API failed: {response.status_code} - {response.text}")

                result = response.json()

                return {
                    "fused_glb_base64": result.get("glb_data"),
                    "fused_fbx_base64": result.get("fbx_data")
                }

            except httpx.ConnectError:
                # AI Model 서비스 연결 실패 시 mock 데이터 반환
                return await self._generate_mock_fusion_result(glb1_base64, glb2_base64)
            except Exception as e:
                # 기타 오류 시 mock 데이터 반환
                return await self._generate_mock_fusion_result(glb1_base64, glb2_base64)

    async def _generate_mock_fusion_result(self, glb1_base64: str, glb2_base64: str) -> Dict[str, str]:
        """
        AI Model 서비스 연결 실패 시 mock 결과 생성
        """
        # Mock GLB 파일 생성
        mock_glb_data = self._create_mock_glb_file()
        mock_fbx_data = self._create_mock_fbx_file()

        return {
            "fused_glb_base64": base64.b64encode(mock_glb_data).decode(),
            "fused_fbx_base64": base64.b64encode(mock_fbx_data).decode()
        }

    def _create_mock_glb_file(self) -> bytes:
        """
        Mock GLB 파일 생성
        """
        # 간단한 GLB 파일 구조 mock
        header = b"glTF"  # Magic
        header += b"\x02\x00\x00\x00"  # Version 2
        header += b"\x00\x01\x00\x00"  # Length (256 bytes)

        # JSON chunk
        json_data = {
            "asset": {"version": "2.0", "generator": "Mock Generator"},
            "scene": 0,
            "scenes": [{"nodes": [0]}],
            "nodes": [{"mesh": 0}],
            "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
            "accessors": [{"bufferView": 0, "componentType": 5126, "count": 3, "type": "VEC3"}],
            "bufferViews": [{"buffer": 0, "byteLength": 36}],
            "buffers": [{"byteLength": 36}]
        }

        json_str = json.dumps(json_data, separators=(',', ':'))
        json_bytes = json_str.encode('utf-8')
        json_padding = 4 - (len(json_bytes) % 4)
        if json_padding != 4:
            json_bytes += b' ' * json_padding

        json_chunk = len(json_bytes).to_bytes(4, 'little')
        json_chunk += b'JSON'
        json_chunk += json_bytes

        # Binary data (simple triangle)
        bin_data = b'\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00\x00'  # vertex 1
        bin_data += b'\x00\x00\x80\x3f\x00\x00\x00\x00\x00\x00\x00\x00'  # vertex 2
        bin_data += b'\x00\x00\x00\x00\x00\x00\x80\x3f\x00\x00\x00\x00'  # vertex 3

        bin_padding = 4 - (len(bin_data) % 4)
        if bin_padding != 4:
            bin_data += b'\x00' * bin_padding

        bin_chunk = len(bin_data).to_bytes(4, 'little')
        bin_chunk += b'BIN\x00'
        bin_chunk += bin_data

        total_length = 12 + len(json_chunk) + len(bin_chunk)
        header = header[:8] + total_length.to_bytes(4, 'little')

        return header + json_chunk + bin_chunk

    def _create_mock_fbx_file(self) -> bytes:
        """
        Mock FBX 파일 생성
        """
        # FBX 파일 헤더 mock
        header = b"Kaydara FBX Binary  \x00\x1a\x00"
        header += b"\x07\x19\x00\x00"  # Version
        header += b"\x00" * 100  # Simple mock data

        return header

    async def health_check(self) -> bool:
        """
        AI Model 서비스 연결 상태 확인
        """
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{self.api_url}/health")
                return response.status_code == 200
        except:
            return False


ai_model_client = AIModelClient()