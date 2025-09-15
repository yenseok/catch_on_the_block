import { motion } from "framer-motion";
import { AnimationStage } from "../../types/animal";

import type { FusionResult } from "../../types/animal";
import { GLBViewerByChoi } from "../../pages/GLBViewerByChoi";

interface ResultContainerProps{
  fusionResult: FusionResult | null;
  animationStage: AnimationStage;
}

export const ResultContainer = ({
  fusionResult,
  animationStage,
}: ResultContainerProps) => {
  const isRevealing = animationStage === AnimationStage.ANIMAL_REVEAL;
  const isComplete = animationStage === AnimationStage.COMPLETE;

  // Debug: 결과 데이터 확인
  console.log('ResultContainer - fusionResult:', fusionResult);
  console.log('ResultContainer - animationStage:', animationStage);

  return (
    <motion.div
      className="absolute bottom-16 left-1/2 transform -translate-x-1/2 w-80 h-80 rounded-3xl relative"
      initial={{ scale: 0, opacity: 0, y: 100, rotateY: -90 }}
      animate={{
        scale: isComplete ? 1 : isRevealing ? 1 : 0,
        opacity: isComplete ? 1 : isRevealing ? 1 : 0,
        y: isComplete ? 0 : isRevealing ? 0 : 100,
        rotateY: isComplete ? 0 : isRevealing ? 0 : -90
      }}
      transition={{
        duration: 1.2,
        delay: isRevealing ? 0.3 : 0, // 파티클 사라진 직후 바로 등장
        type: "spring",
        stiffness: 200,
        damping: 25,
        ease: [0.25, 0.1, 0.25, 1]
      }}
    >
      {/* 결과 컨테이너 배경 */}
      <motion.div
        className="w-full h-full rounded-3xl relative overflow-hidden border-4"
        style={{
          background: fusionResult
            ? 'linear-gradient(135deg, #FF6B6B 0%, #4ECDC4 25%, #45B7D1 50%, #96CEB4 75%, #FFEAA7 100%)'
            : 'linear-gradient(135deg, #E5E7EB 0%, #F3F4F6 100%)',
          borderColor: fusionResult ? '#FFD700' : '#D1D5DB'
        }}
        animate={{
          boxShadow: isComplete
            ? [
                '0 0 0px rgba(255,215,0,0)',
                '0 0 60px rgba(255,215,0,0.8)',
                '0 20px 80px rgba(255,107,107,0.4)',
                '0 0 0px rgba(255,215,0,0)'
              ]
            : '0 0 0px rgba(0,0,0,0)',
          borderColor: isComplete
            ? ['#FFD700', '#FF6B6B', '#4ECDC4', '#FFD700']
            : fusionResult ? '#FFD700' : '#D1D5DB'
        }}
        transition={{
          boxShadow: {
            duration: 3,
            repeat: isComplete ? Infinity : 0,
            ease: "easeInOut"
          },
          borderColor: {
            duration: 2,
            repeat: isComplete ? Infinity : 0,
            ease: "easeInOut"
          }
        }}
      >
        {/* 대기 중일 때 - 구체가 깨진 후 잠시 빈 상태 */}
        {isRevealing && !fusionResult && (
          <div className="w-full h-full flex flex-col items-center justify-center">
            <motion.div className="relative">
              <motion.div
                className="w-24 h-24 border-8 border-gradient-to-r from-pink-500 via-purple-500 to-blue-500 rounded-full"
                style={{
                  borderImage: 'linear-gradient(45deg, #FF6B6B, #4ECDC4, #45B7D1) 1',
                  borderTopColor: 'transparent'
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              />
              <motion.div
                className="absolute inset-0 w-24 h-24 border-4 border-yellow-400 border-b-transparent rounded-full"
                animate={{ rotate: -360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            </motion.div>
            <motion.p
              className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600 mt-4"
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
            >
              🌟 등장 준비 중... 🌟
            </motion.p>
          </div>
        )}

        {/* 결과가 있을 때 */}
        {fusionResult && (
          <>
            {fusionResult.imagePath.endsWith('.glb') ? (
              <div className="w-full h-full flex items-center justify-center relative">
                <GLBViewerByChoi
                  glbUrl={fusionResult.imagePath}
                  width="280px"
                  height="280px"
                  autoRotate={true}
                  enableControls={false}
                />
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="text-6xl mb-4">🦄</div>
                  <p className="text-lg font-semibold text-purple-800">새로운 동물!</p>
                  <p className="text-sm text-gray-600">ID: {fusionResult.userAnimalId}</p>
                </div>
              </div>
            )}
            
            {/* 새 동물 라벨 */}
            <motion.div
              className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-yellow-400 via-pink-500 to-purple-500 text-white text-lg text-center px-8 py-3 rounded-full font-bold shadow-2xl"
              initial={{ scale: 0, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{
                delay: 1.5,
                type: "spring",
                stiffness: 300,
                damping: 20
              }}
            >
              🎉 NEW ANIMAL! 🎉
            </motion.div>

            {/* NFT 배지 */}
            {fusionResult.isNft && (
              <motion.div
                className="absolute -bottom-6 right-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm px-4 py-2 rounded-full font-bold shadow-xl border-2 border-white"
                initial={{ scale: 0, rotate: -180, opacity: 0 }}
                animate={{
                  scale: 1,
                  rotate: 0,
                  opacity: 1
                }}
                transition={{
                  delay: 2,
                  type: "spring",
                  stiffness: 300,
                  damping: 15
                }}
              >
                💎 NFT 💎
              </motion.div>
            )}

            {/* 깔끔한 반짝임 효과 */}
            {isComplete && (
              <motion.div
                className="absolute inset-0 pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-2 h-2 rounded-full"
                    style={{
                      top: `${20 + Math.random() * 60}%`,
                      left: `${20 + Math.random() * 60}%`,
                      backgroundColor: ['#FFD700', '#FFFFFF', '#FFF8DC'][i % 3],
                      filter: 'blur(0.5px)',
                      boxShadow: '0 0 8px currentColor'
                    }}
                    animate={{
                      scale: [0, 1.2, 0],
                      opacity: [0, 0.8, 0],
                    }}
                    transition={{
                      duration: 1.8,
                      repeat: Infinity,
                      delay: Math.random() * 2,
                      ease: "easeInOut"
                    }}
                  />
                ))}
              </motion.div>
            )}
          </>
        )}

        {/* 대기 상태 */}
        {!fusionResult && !isRevealing && (
          <div className="w-full h-full flex items-center justify-center">
            <motion.div
              className="text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-gray-400 to-gray-600"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.3, 0.7, 0.3],
                rotateY: [0, 180, 360]
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: [0.25, 0.1, 0.25, 1]
              }}
            >
              ?
            </motion.div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};