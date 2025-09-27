# COB AI FastAPI Service

FastAPI service for 2D to 3D conversion and model fusion

## 구현된 엔드포인트

### 1. POST /api/ai/image-to-3d
- **목적**: Spring에서 2D 이미지 2장을 받아서 3D로 변환하고 키포인트 추출
- **요청**: AiFusionRequest (imageData1, imageData2)
- **응답**: AiImageTo3dResponse (glb1Base64, glb2Base64, keypoints1Json, keypoints2Json)

### 2. POST /api/ai/fusion
- **목적**: Spring에서 수정된 키포인트 JSON 2개를 받아서 최종 GLB, FBX 생성
- **요청**: AiKeypointFusionRequest (keypoints1Json, keypoints2Json)
- **응답**: AiFusionResponse (fusedGlbBase64, fusedFbxBase64)

### 3. GET /api/ai/health
- **목적**: AI 엔드포인트 상태 확인
- **응답**: {"status": "AI endpoints ready"}

## 실행 방법

1. 패키지 설치:
```bash
pip install -r requirements.txt
```

2. 환경 변수 설정:
```bash
# .env 파일 수정
HUGGINGFACE_TOKEN=your_token_here
```

3. 서버 실행:
```bash
python main.py
```

4. API 문서 확인:
- http://localhost:8000/docs (Swagger UI)
- http://localhost:8000/redoc (ReDoc)

## 구현된 컴포넌트

### 외부 서비스 클라이언트
- **HuggingFaceClient**: 2D -> 3D 변환 및 키포인트 추출
- **AIModelClient**: 키포인트 기반 최종 3D 모델 융합

### 세션 관리
- **SessionManager**: 중간 결과물 임시 저장 및 관리
- 세션 기반 파일 저장
- 자동 만료 및 정리

### Spring 연동
- Spring에서 호출하는 DTO 형식 완전 호환
- 기존 Spring 코드 수정 없이 연동 가능

## 데이터 플로우

1. Spring → FastAPI `/api/ai/image-to-3d`: 2D 이미지 2장
2. FastAPI → HuggingFace: 이미지 처리 요청
3. HuggingFace → FastAPI: 3D 모델 + 키포인트 반환
4. FastAPI → Spring: 3D 모델 + 키포인트 JSON 반환
5. Spring → FastAPI `/api/ai/fusion`: 수정된 키포인트 JSON 2개
6. FastAPI → AI Model: 키포인트 융합 요청
7. AI Model → FastAPI: 최종 GLB, FBX 파일 반환
8. FastAPI → Spring: 융합된 GLB, FBX 반환