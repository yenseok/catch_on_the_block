import { motion } from "framer-motion";
import { AnimationStage } from "../../types/animal";

interface FusionMachineProps {
  animationStage: AnimationStage;
  particles: any[];
}

export const FusionMachine = ({
  animationStage,
  particles,
}: FusionMachineProps) => {
  const shouldShow = animationStage === AnimationStage.PARTICLE_CONVERGENCE;
  const isWorking = shouldShow && particles.length > 0;

  return (
    <motion.div
      className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: shouldShow ? 1 : 0,
        opacity: shouldShow ? 1 : 0,
        x: isWorking ? [0, -20, 20, -15, 15, -10, 10, 0] : 0, // 좌우 흔들림
      }}
      transition={{
        scale: { duration: 0.5, ease: "backOut" },
        opacity: { duration: 0.5 },
        x: {
          duration: 2,
          ease: "easeInOut",
          delay: 1, // 파티클이 모인 후 1초 뒤 작동
        },
      }}
    >
      {/* 기계 본체 */}
      <div className="relative">
        {/* 메인 바디 */}
        <div className="w-32 h-40 bg-gradient-to-b from-gray-300 to-gray-500 rounded-lg border-4 border-gray-600 shadow-2xl">
          {/* 상단 파티클 입구 */}
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 w-16 h-6 bg-gray-800 rounded-t-lg border-2 border-gray-700">
            <div className="w-full h-full bg-gradient-to-b from-blue-400 to-purple-600 rounded-t-lg animate-pulse" />
          </div>

          {/* 중앙 처리부 */}
          <div className="absolute top-6 left-1/2 transform -translate-x-1/2 w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full border-3 border-white shadow-inner">
            <motion.div
              className="w-full h-full rounded-full"
              animate={
                isWorking
                  ? {
                      rotate: 360,
                      boxShadow: [
                        "0 0 20px rgba(59, 130, 246, 0.5)",
                        "0 0 40px rgba(147, 51, 234, 0.8)",
                        "0 0 20px rgba(59, 130, 246, 0.5)",
                      ],
                    }
                  : {}
              }
              transition={{
                rotate: { duration: 1, repeat: Infinity, ease: "linear" },
                boxShadow: {
                  duration: 0.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                },
              }}
            >
              {/* 내부 회전 부품들 */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full" />
              <div className="absolute top-2 left-2 w-2 h-2 bg-yellow-300 rounded-full animate-ping" />
              <div
                className="absolute bottom-2 right-2 w-2 h-2 bg-green-300 rounded-full animate-ping"
                style={{ animationDelay: "0.5s" }}
              />
            </motion.div>
          </div>

          {/* 사이드 패널들 */}
          <div className="absolute top-8 left-2 w-3 h-6 bg-gray-700 rounded">
            <div className="w-full h-2 bg-red-400 rounded-t animate-pulse" />
          </div>
          <div className="absolute top-8 right-2 w-3 h-6 bg-gray-700 rounded">
            <div
              className="w-full h-2 bg-green-400 rounded-t animate-pulse"
              style={{ animationDelay: "0.3s" }}
            />
          </div>

          {/* 하단 배출구 */}
          <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 w-12 h-6 bg-gray-800 rounded-b-lg border-2 border-gray-700">
            <motion.div
              className="w-full h-full bg-gradient-to-t from-green-400 to-yellow-400 rounded-b-lg"
              animate={isWorking ? { opacity: [0, 1, 0] } : { opacity: 0 }}
              transition={{ duration: 0.8, repeat: Infinity, delay: 1.5 }}
            />
          </div>
        </div>

        {/* 기계 다리 */}
        <div className="absolute -bottom-4 left-3 w-3 h-6 bg-gray-600 rounded-b" />
        <div className="absolute -bottom-4 right-3 w-3 h-6 bg-gray-600 rounded-b" />

        {/* 작동 중 이펙트 */}
        {isWorking && (
          <>
            {/* 스파크 효과 */}
            <motion.div
              className="absolute top-4 -left-2 w-1 h-1 bg-yellow-400 rounded-full"
              animate={{
                scale: [0, 1, 0],
                x: [0, -10, -20],
                y: [0, -5, -10],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 0.3,
                repeat: Infinity,
                delay: Math.random(),
              }}
            />
            <motion.div
              className="absolute top-6 -right-2 w-1 h-1 bg-blue-400 rounded-full"
              animate={{
                scale: [0, 1, 0],
                x: [0, 10, 20],
                y: [0, -8, -15],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 0.4,
                repeat: Infinity,
                delay: Math.random() + 0.5,
              }}
            />

            {/* 증기 효과 */}
            <motion.div
              className="absolute top-0 left-1/2 transform -translate-x-1/2 w-4 h-4 bg-white rounded-full opacity-70"
              animate={{
                scale: [0, 1.5, 0],
                y: [0, -20, -40],
                opacity: [0.7, 0.3, 0],
              }}
              transition={{ duration: 1.5, repeat: Infinity, delay: 0.5 }}
            />
          </>
        )}
      </div>
    </motion.div>
  );
};
