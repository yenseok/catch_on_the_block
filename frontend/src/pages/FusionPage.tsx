import { useState, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export function FusionPage() {
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationStep, setAnimationStep] = useState(0);
  const topLeftRef = useRef<HTMLDivElement>(null);
  const topRightRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const createThreeScene = (container: HTMLElement, glbPath: string) => {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);

    const camera = new THREE.PerspectiveCamera(75, container.offsetWidth / container.offsetHeight, 0.1, 1000);
    // 동물의 옆모습이 정중앙에 보이도록 카메라 위치 조정
    camera.position.set(3, 0, 0); // 측면에서 바라보도록 설정
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.offsetWidth, container.offsetHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(3, 3, 3);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    let model: THREE.Object3D;

    const loader = new GLTFLoader();
    console.log('GLB 파일 로딩 시작:', glbPath);

    loader.load(
      glbPath,
      (gltf) => {
        console.log('GLB 파일 로딩 성공:', gltf);
        model = gltf.scene;

        const box = new THREE.Box3().setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        model.position.sub(center);
        const maxDimension = Math.max(size.x, size.y, size.z);
        const scale = 3.5 / maxDimension;
        model.scale.setScalar(scale);

        model.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        scene.add(model);
      },
      (progress) => {
        console.log('GLB 로딩 진행률:', (progress.loaded / progress.total * 100) + '%');
      },
      (error) => {
        console.error('GLB 파일 로딩 실패:', error);
        console.error('파일 경로:', glbPath);
      }
    );

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    return { scene, renderer, getModel: () => model };
  };

  const scenesRef = useRef<Array<{ scene: THREE.Scene; renderer: THREE.WebGLRenderer; getModel: () => THREE.Object3D }>>([]);

  useEffect(() => {
    if (topLeftRef.current && topRightRef.current && bottomRef.current) {
      const scenes = [
        createThreeScene(topLeftRef.current, '/assets/BabyElephant.glb'),
        createThreeScene(topRightRef.current, '/assets/horse.glb'),
        createThreeScene(bottomRef.current, '/assets/camel.glb')
      ];

      scenesRef.current = scenes;

      return () => {
        scenes.forEach(({ renderer }) => {
          renderer.dispose();
        });
      };
    }
  }, []);

  const fadeOutAnimals = () => {
    scenesRef.current.slice(0, 2).forEach(({ getModel }, index) => {
      const model = getModel();
      if (model) {
        let opacity = 1;
        const fadeSpeed = 0.015; // 더 부드러운 페이드아웃

        const fadeOut = () => {
          opacity -= fadeSpeed;

          model.traverse((child) => {
            if (child instanceof THREE.Mesh && child.material) {
              if (Array.isArray(child.material)) {
                child.material.forEach(mat => {
                  mat.transparent = true;
                  mat.opacity = Math.max(0, opacity);
                });
              } else {
                child.material.transparent = true;
                child.material.opacity = Math.max(0, opacity);
              }
            }
          });

          if (opacity > 0) {
            requestAnimationFrame(fadeOut);
          }
        };

        // 좌우 동물이 약간 다른 타이밍으로 페이드아웃
        setTimeout(() => fadeOut(), index * 200);
      }
    });
  };

  const fadeInResultAnimal = () => {
    const resultModel = scenesRef.current[2]?.getModel();
    if (resultModel) {
      let opacity = 0;
      const fadeSpeed = 0.02;

      // 초기 상태를 투명으로 설정
      resultModel.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(mat => {
              mat.transparent = true;
              mat.opacity = 0;
            });
          } else {
            child.material.transparent = true;
            child.material.opacity = 0;
          }
        }
      });

      const fadeIn = () => {
        opacity += fadeSpeed;

        resultModel.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach(mat => {
                mat.opacity = Math.min(1, opacity);
              });
            } else {
              child.material.opacity = Math.min(1, opacity);
            }
          }
        });

        if (opacity < 1) {
          requestAnimationFrame(fadeIn);
        }
      };

      fadeIn();
    }
  };

  const startFusionAnimation = () => {
    if (isAnimating) return;

    setIsAnimating(true);
    setAnimationStep(1);

    // Step 1: Fade out top animals (3D models)
    fadeOutAnimals();
    setTimeout(() => setAnimationStep(2), 1000);

    // Step 2: DNA fusion process
    setTimeout(() => setAnimationStep(3), 2000);

    // Step 3: Genetic combination
    setTimeout(() => setAnimationStep(4), 3000);

    // Step 4: Life form creation
    setTimeout(() => setAnimationStep(5), 4000);

    // Step 5: Result animal fade in
    setTimeout(() => {
      fadeInResultAnimal();
      setAnimationStep(6);
      setTimeout(() => {
        setIsAnimating(false);
        setTimeout(() => setAnimationStep(0), 3000); // 결과를 더 오래 보여줌
      }, 1000);
    }, 4500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 flex items-center justify-center p-5 font-sans">
      <div className="bg-white rounded-3xl p-8 shadow-2xl max-w-5xl w-full border border-blue-100">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-blue-600 mb-2">🧬 동물 조합 실험실</h1>
          <p className="text-blue-500 text-lg">두 마리의 동물을 선택하여 새로운 생명체를 만들어보세요!</p>
        </div>

        {/* Top Section - Animal Selection */}
        <div className="flex justify-between gap-8 mb-10">
          <div className="flex-1">
            <div className="text-center mb-3">
              <span className="inline-flex items-center space-x-2 bg-blue-100 rounded-full px-4 py-2">
                <span className="text-2xl">🦌</span>
                <span className="text-blue-600 font-semibold">첫 번째 동물</span>
              </span>
            </div>
            <div
              className={`w-full h-52 bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl relative overflow-hidden shadow-lg transition-all duration-500 ${
                isAnimating && animationStep >= 1
                  ? 'border-red-300 bg-gradient-to-br from-red-50 to-red-100'
                  : 'hover:shadow-xl hover:scale-[1.02] hover:border-blue-300'
              }`}
              ref={topLeftRef}
            >
              <div className={`absolute top-2 right-2 w-3 h-3 rounded-full ${
                isAnimating && animationStep >= 1 ? 'bg-red-400' : 'bg-green-400'
              } animate-pulse`}></div>
              {isAnimating && animationStep >= 1 && (
                <div className="absolute inset-0 bg-red-100/30 animate-pulse"></div>
              )}
            </div>
          </div>
          <div className="flex items-center justify-center px-4">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg transition-all duration-500 ${
              isAnimating && animationStep >= 2
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 animate-pulse text-3xl'
                : 'bg-blue-500 hover:bg-blue-600'
            }`}>
              {isAnimating && animationStep >= 2 ? '⚡' : '+'}
            </div>
          </div>
          <div className="flex-1">
            <div className="text-center mb-3">
              <span className="inline-flex items-center space-x-2 bg-blue-100 rounded-full px-4 py-2">
                <span className="text-2xl">🐎</span>
                <span className="text-blue-600 font-semibold">두 번째 동물</span>
              </span>
            </div>
            <div
              className={`w-full h-52 bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl relative overflow-hidden shadow-lg transition-all duration-500 ${
                isAnimating && animationStep >= 1
                  ? 'border-red-300 bg-gradient-to-br from-red-50 to-red-100'
                  : 'hover:shadow-xl hover:scale-[1.02] hover:border-blue-300'
              }`}
              ref={topRightRef}
            >
              <div className={`absolute top-2 right-2 w-3 h-3 rounded-full ${
                isAnimating && animationStep >= 1 ? 'bg-red-400' : 'bg-green-400'
              } animate-pulse`}></div>
              {isAnimating && animationStep >= 1 && (
                <div className="absolute inset-0 bg-red-100/30 animate-pulse"></div>
              )}
            </div>
          </div>
        </div>

        {/* DNA Extraction & Transformation */}
        {animationStep >= 1 && (
          <div className="mb-8">
            {/* DNA Particles from Faded Animals */}
            <div className="relative flex justify-between items-start">
              {/* Left Animal DNA Particles */}
              <div className="flex-1 flex justify-center">
                <div className="relative">
                  {animationStep >= 2 && (
                    <div className="absolute inset-0 pointer-events-none">
                      {[...Array(25)].map((_, i) => (
                        <div
                          key={`left-${i}`}
                          className="absolute w-1.5 h-1.5 rounded-full animate-bounce"
                          style={{
                            backgroundColor: `hsl(${200 + Math.random() * 60}, 80%, 70%)`,
                            left: `${Math.random() * 200 - 50}px`,
                            top: `${Math.random() * 100}px`,
                            animationDelay: `${i * 0.05}s`,
                            animationDuration: '1s',
                            boxShadow: '0 0 8px rgba(59, 130, 246, 0.6)'
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Animal DNA Particles */}
              <div className="flex-1 flex justify-center">
                <div className="relative">
                  {animationStep >= 2 && (
                    <div className="absolute inset-0 pointer-events-none">
                      {[...Array(25)].map((_, i) => (
                        <div
                          key={`right-${i}`}
                          className="absolute w-1.5 h-1.5 rounded-full animate-bounce"
                          style={{
                            backgroundColor: `hsl(${280 + Math.random() * 60}, 80%, 70%)`,
                            left: `${Math.random() * 200 - 50}px`,
                            top: `${Math.random() * 100}px`,
                            animationDelay: `${i * 0.05}s`,
                            animationDuration: '1s',
                            boxShadow: '0 0 8px rgba(147, 51, 234, 0.6)'
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DNA Pipeline System */}
        {animationStep >= 2 && (
          <div className="bg-gradient-to-b from-slate-100 to-slate-200 rounded-3xl p-8 mb-8 border-2 border-slate-300 relative overflow-hidden">
            {/* Pipeline Tubes */}
            <div className="flex justify-between items-start mb-8 relative">
              {/* Left Pipeline */}
              <div className="relative">
                <div className="w-16 h-40 bg-gradient-to-b from-blue-400 to-blue-600 rounded-full relative shadow-inner">
                  <div className="absolute inset-2 bg-gradient-to-b from-blue-300 to-blue-500 rounded-full opacity-60"></div>

                  {/* Flowing DNA Particles */}
                  {animationStep >= 2 && (
                    <div className="absolute inset-0 overflow-hidden rounded-full">
                      {[...Array(15)].map((_, i) => (
                        <div
                          key={`pipe-left-${i}`}
                          className="absolute w-2 h-2 rounded-full left-1/2 transform -translate-x-1/2"
                          style={{
                            backgroundColor: `hsl(${200 + Math.random() * 40}, 85%, 65%)`,
                            top: `${-10 + (i * 15)}px`,
                            animationDelay: `${i * 0.1}s`,
                            animation: 'flowDown 2s linear infinite',
                            boxShadow: '0 0 6px rgba(59, 130, 246, 0.8)'
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Pipeline */}
              <div className="relative">
                <div className="w-16 h-40 bg-gradient-to-b from-purple-400 to-purple-600 rounded-full relative shadow-inner">
                  <div className="absolute inset-2 bg-gradient-to-b from-purple-300 to-purple-500 rounded-full opacity-60"></div>

                  {/* Flowing DNA Particles */}
                  {animationStep >= 2 && (
                    <div className="absolute inset-0 overflow-hidden rounded-full">
                      {[...Array(15)].map((_, i) => (
                        <div
                          key={`pipe-right-${i}`}
                          className="absolute w-2 h-2 rounded-full left-1/2 transform -translate-x-1/2"
                          style={{
                            backgroundColor: `hsl(${280 + Math.random() * 40}, 85%, 65%)`,
                            top: `${-10 + (i * 15)}px`,
                            animationDelay: `${i * 0.1}s`,
                            animation: 'flowDown 2s linear infinite',
                            boxShadow: '0 0 6px rgba(147, 51, 234, 0.8)'
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* DNA Mixing Funnel */}
            <div className="flex justify-center mb-8">
              <div className="relative">
                <svg width="200" height="120" viewBox="0 0 200 120" className="drop-shadow-xl">
                  <defs>
                    <linearGradient id="funnelGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#1e40af" />
                      <stop offset="50%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                    <filter id="glow">
                      <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
                      <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                      </feMerge>
                    </filter>
                  </defs>
                  <path
                    d="M 30 20 L 170 20 L 130 100 L 70 100 Z"
                    fill="url(#funnelGrad)"
                    stroke="#1e40af"
                    strokeWidth="3"
                    filter="url(#glow)"
                  />
                  <text x="100" y="55" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">
                    DNA MIXER
                  </text>
                </svg>

                {/* Swirling DNA Effect inside funnel */}
                {animationStep >= 3 && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-24 h-16 relative">
                      {[...Array(20)].map((_, i) => (
                        <div
                          key={`swirl-${i}`}
                          className="absolute w-1 h-1 rounded-full"
                          style={{
                            backgroundColor: i % 2 === 0 ? '#60a5fa' : '#a78bfa',
                            left: '50%',
                            top: '50%',
                            transformOrigin: '0 0',
                            animation: `swirl 3s linear infinite`,
                            animationDelay: `${i * 0.15}s`,
                            transform: `rotate(${i * 18}deg) translate(${10 + Math.sin(i) * 8}px, 0)`,
                            boxShadow: '0 0 4px currentColor'
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Fusion Chamber */}
            <div className="flex justify-center">
              <div className="relative">
                <div className={`w-32 h-32 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-2xl border-4 border-white ${
                  animationStep >= 4 ? 'animate-spin-slow' : ''
                }`}>
                  <div className="w-24 h-24 bg-gradient-to-r from-white to-blue-100 rounded-full flex items-center justify-center">
                    <div className="text-2xl font-bold text-indigo-600">
                      {animationStep >= 4 ? '⚡' : '🧬'}
                    </div>
                  </div>
                </div>

                {/* Spinning Effect Rings */}
                {animationStep >= 4 && (
                  <>
                    <div className="absolute inset-0 w-32 h-32 border-4 border-yellow-400 rounded-full animate-ping opacity-30"></div>
                    <div className="absolute inset-2 w-28 h-28 border-2 border-orange-400 rounded-full animate-spin opacity-40"></div>
                  </>
                )}

                {/* Energy Particles */}
                {animationStep >= 4 && (
                  <div className="absolute inset-0 pointer-events-none">
                    {[...Array(12)].map((_, i) => (
                      <div
                        key={`energy-${i}`}
                        className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-pulse"
                        style={{
                          left: `${50 + Math.cos(i * 30 * Math.PI / 180) * 80}px`,
                          top: `${50 + Math.sin(i * 30 * Math.PI / 180) * 80}px`,
                          animationDelay: `${i * 0.1}s`,
                          boxShadow: '0 0 8px #fbbf24'
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Status Display */}
            <div className="text-center mt-6">
              <div className="inline-flex items-center space-x-3 bg-white rounded-full px-6 py-3 shadow-lg border-2 border-indigo-200">
                <div className={`w-4 h-4 rounded-full ${
                  animationStep === 2 ? 'bg-blue-500 animate-pulse' :
                  animationStep === 3 ? 'bg-purple-500 animate-pulse' :
                  animationStep >= 4 ? 'bg-yellow-500 animate-pulse' : 'bg-gray-400'
                }`}></div>
                <span className="text-indigo-700 font-bold">
                  {animationStep === 2 && "🧬 DNA 추출 및 전송 중..."}
                  {animationStep === 3 && "🌪️ DNA 혼합 중..."}
                  {animationStep === 4 && "⚡ 생명체 합성 중..."}
                  {animationStep >= 5 && "✨ 조합 완료!"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Result Section */}
        <div className="text-center mb-6">
          {animationStep >= 5 && (
            <div className="mb-4 animate-fadeIn">
              <span className="inline-flex items-center space-x-2 bg-gradient-to-r from-green-100 to-blue-100 rounded-full px-6 py-3 border border-green-200">
                <span className="text-3xl">🎉</span>
                <span className="text-green-700 font-bold text-lg">새로운 생명체 탄생!</span>
              </span>
            </div>
          )}
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div
                className={`w-80 h-64 bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl relative overflow-hidden shadow-lg transition-all duration-1000 ease-out ${
                  animationStep >= 5
                    ? 'opacity-100 translate-y-0 scale-100 border-green-300 bg-gradient-to-br from-green-50 to-blue-50'
                    : 'opacity-0 translate-y-8 scale-95'
                }`}
                ref={bottomRef}
              >
                <div className={`absolute top-2 right-2 w-3 h-3 rounded-full animate-pulse ${
                  animationStep >= 5 ? 'bg-green-400' : 'bg-blue-400'
                }`}></div>
                {animationStep >= 5 && (
                  <div className="absolute inset-0 bg-gradient-to-t from-green-100/20 to-transparent animate-pulse"></div>
                )}
              </div>

              {/* Celebration particles */}
              {animationStep >= 5 && (
                <div className="absolute inset-0 pointer-events-none">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute text-2xl animate-bounce"
                      style={{
                        left: `${20 + i * 15}%`,
                        top: `${10 + (i % 2) * 20}%`,
                        animationDelay: `${i * 0.2}s`,
                        animationDuration: '2s'
                      }}
                    >
                      {['✨', '🌟', '💫', '⭐', '🎊', '🎁'][i]}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="text-center">
          <button
            className={`inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white border-none rounded-full text-lg font-semibold cursor-pointer transition-all duration-300 shadow-lg hover:shadow-blue-200 ${
              isAnimating
                ? 'opacity-70 cursor-not-allowed bg-gradient-to-r from-blue-400 to-blue-500'
                : 'hover:-translate-y-1 hover:shadow-xl hover:from-blue-600 hover:to-blue-700 active:translate-y-0'
            }`}
            onClick={startFusionAnimation}
            disabled={isAnimating}
            style={{
              boxShadow: isAnimating ? 'initial' : '0 4px 20px rgba(59, 130, 246, 0.4)'
            }}
          >
            {isAnimating ? (
              <>
                <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                조합 진행중...
              </>
            ) : (
              <>
                🧬 동물 조합 시작하기
              </>
            )}
          </button>

          {/* Progress Indicator */}
          {isAnimating && (
            <div className="mt-6">
              <div className="w-full bg-blue-100 rounded-full h-2 mb-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-1000 ease-out"
                  style={{
                    width: `${(animationStep / 6) * 100}%`
                  }}
                ></div>
              </div>
              <div className="text-blue-600 text-sm font-medium">
                {animationStep === 1 && "DNA 추출 중..."}
                {animationStep === 2 && "DNA 전송 중..."}
                {animationStep === 3 && "DNA 조합 중..."}
                {animationStep === 4 && "새로운 생명체 생성 중..."}
                {animationStep === 5 && "조합 완료!"}
              </div>
            </div>
          )}

          {/* Help Text */}
          {!isAnimating && (
            <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-blue-700 text-sm">
                💡 <strong>팁:</strong> 버튼을 클릭하면 두 동물의 DNA가 결합하여 새로운 생명체가 탄생합니다!
              </p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes flowDown {
          0% {
            transform: translateX(-50%) translateY(-20px);
            opacity: 0;
          }
          20% {
            opacity: 1;
          }
          80% {
            opacity: 1;
          }
          100% {
            transform: translateX(-50%) translateY(180px);
            opacity: 0;
          }
        }

        @keyframes swirl {
          0% {
            transform: rotate(0deg) translate(15px, 0) rotate(0deg);
          }
          100% {
            transform: rotate(360deg) translate(15px, 0) rotate(-360deg);
          }
        }

        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        .animate-spin-slow {
          animation: spin-slow 3s linear infinite;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }

        /* Custom glow effects */
        .glow-blue {
          box-shadow: 0 0 20px rgba(59, 130, 246, 0.5);
        }

        .glow-purple {
          box-shadow: 0 0 20px rgba(147, 51, 234, 0.5);
        }
      `}</style>
    </div>
  );
}