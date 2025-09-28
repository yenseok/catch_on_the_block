import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { GLBViewer } from "../../utils/GLBViewer";

const animalModels = [
  { name: "CAMEL", glbPath: "/assets/camel.glb", color: "blue" },
  { name: "RTA", glbPath: "/assets/RTA.glb", color: "green" },
];

export default function FusionBanner() {
  const [fusionStep, setFusionStep] = useState<
    "select" | "fusing" | "colliding" | "result"
  >("select");
  const [selectedAnimals, setSelectedAnimals] = useState<number[]>([]);
  const [fusionProgress, setFusionProgress] = useState(0);

  // 자동 퓨전 애니메이션
  useEffect(() => {
    const interval = setInterval(
      () => {
        if (fusionStep === "select" && selectedAnimals.length === 0) {
          // 왼쪽에 CAMEL (index 0) 고정
          setSelectedAnimals([0]);
        } else if (fusionStep === "select" && selectedAnimals.length === 1) {
          // 오른쪽에 RTA (index 1) 추가
          setSelectedAnimals([0, 1]);
        } else if (fusionStep === "select" && selectedAnimals.length === 2) {
          setFusionStep("fusing");
          setFusionProgress(0);
        } else if (fusionStep === "fusing" && fusionProgress < 100) {
          setFusionProgress((prev) => Math.min(prev + 5, 100));
        } else if (fusionStep === "fusing" && fusionProgress === 100) {
          setFusionStep("colliding");
        } else if (fusionStep === "colliding") {
          setFusionStep("result");
        } else if (fusionStep === "result") {
          setTimeout(() => {
            setFusionStep("select");
            setSelectedAnimals([]);
            setFusionProgress(0);
          }, 4000);
        }
      },
      fusionStep === "fusing" ? 100 : 1000
    );

    return () => clearInterval(interval);
  }, [fusionStep, selectedAnimals, fusionProgress]);

  return (
    <div className="relative w-full h-full">
      {/* 레이더 펄스 */}
      <motion.div
        className="absolute inset-4 pointer-events-none border border-emerald-400/30 rounded-lg"
        animate={{
          borderColor: [
            "rgba(34, 197, 94, 0.3)",
            "rgba(34, 197, 94, 0.8)",
            "rgba(34, 197, 94, 0.3)",
          ],
          boxShadow: [
            "0 0 0px rgba(34, 197, 94, 0)",
            "0 0 20px rgba(34, 197, 94, 0.5)",
            "0 0 0px rgba(34, 197, 94, 0)",
          ],
        }}
        transition={{ duration: 2, repeat: Infinity }}
      />

      {/* 배경 그리드 */}
      <div className="absolute inset-0 opacity-20">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(34, 197, 94, 0.2) 1px, transparent 1px),
              linear-gradient(90deg, rgba(34, 197, 94, 0.2) 1px, transparent 1px)
            `,
            backgroundSize: "30px 30px",
          }}
        ></div>
      </div>

      {/* 상단 타이틀 */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between z-10 px-8 py-4">
        <div>
          <h2 className="text-emerald-400 font-mono text-2xl font-bold">
            FUSION GENESIS LAB
          </h2>
          <p className="text-emerald-300/60 font-mono text-sm mt-1">
            Real-time Asset Fusion System
          </p>
        </div>

        <div className="flex items-center space-x-4">
          <motion.div
            className="w-3 h-3 bg-emerald-400 rounded-full"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="text-emerald-400 font-mono text-sm">
            {fusionStep === "select" && "SELECTING"}
            {fusionStep === "fusing" && "FUSING"}
            {fusionStep === "colliding" && "COLLIDING"}
            {fusionStep === "result" && "COMPLETE"}
          </span>
        </div>
      </div>

      {/* 동물 카드 영역 */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex items-center space-x-8 w-full max-w-4xl px-16">
          {/* 왼쪽 동물 */}
          <motion.div
            className="w-80 h-80 relative"
            style={{ marginTop: "170px" }}
            animate={{
              x:
                fusionStep === "colliding" || fusionStep === "result" ? 350 : 0,
            }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            <motion.div
              className="w-full h-full"
              animate={{
                scale: fusionStep === "result" ? 0 : 1,
                z: fusionStep === "result" ? -500 : 0,
                opacity:
                  fusionStep === "colliding" || fusionStep === "result" ? 0 : 1,
              }}
              transition={{
                duration: 0.1,
                ease: "easeInOut",
                delay: fusionStep === "colliding" ? 0.3 : 0,
              }}
            >
              {selectedAnimals[0] !== undefined && (
                <div className="w-full h-full flex flex-col items-center justify-center relative">
                  <GLBViewer
                    glbUrl={animalModels[selectedAnimals[0]].glbPath}
                    width="100%"
                    height="100%"
                    autoRotate={true}
                  />
                </div>
              )}
            </motion.div>
          </motion.div>

          {/* 중앙 퓨전 이펙트 */}
          <div className="flex-1 flex items-center justify-center relative">
            {fusionStep === "colliding" && (
              <>
                {/* 충돌 순간 입자 폭발 이펙트 */}
                <motion.div
                  className="absolute w-64 h-64 bg-emerald-400 rounded-full"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 3, opacity: [0, 1, 0] }}
                  transition={{ duration: 0.6, delay: 0.3 }}
                />
                {Array.from({ length: 20 }).map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-2 h-2 bg-emerald-400 rounded-full"
                    initial={{ x: 0, y: 0, opacity: 0 }}
                    animate={{
                      x: Math.cos((i * 18 * Math.PI) / 180) * 150,
                      y: Math.sin((i * 18 * Math.PI) / 180) * 150,
                      opacity: [0, 1, 0],
                    }}
                    transition={{ duration: 0.8, delay: 0.4 }}
                  />
                ))}
              </>
            )}

            {fusionStep === "select" && (
              <div className="text-emerald-400/40 text-5xl font-bold">+</div>
            )}

            {/* 결과물 중앙 출현 */}
            {fusionStep === "result" && (
              <motion.div
                className="absolute w-80 h-80"
                style={{
                  left: "50%",
                  top: "5%",
                  transform: "translate(-50%, -50%)",
                  marginBottom: "150px",
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <GLBViewer
                  glbUrl="/assets/camel_RTA_mix.glb"
                  width="100%"
                  height="100%"
                  autoRotate={true}
                />
              </motion.div>
            )}
          </div>

          {/* 오른쪽 동물 */}
          <motion.div
            className="w-80 h-80 relative"
            style={{ marginTop: "100px" }}
            animate={{
              x:
                fusionStep === "colliding" || fusionStep === "result"
                  ? -350
                  : 0,
              opacity:
                fusionStep === "select" && selectedAnimals.length < 2 ? 0.3 : 1,
            }}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            <motion.div
              className="w-full h-full"
              animate={{
                opacity:
                  fusionStep === "colliding" || fusionStep === "result" ? 0 : 1,
              }}
              transition={{
                duration: 0.1,
                ease: "easeInOut",
                delay: fusionStep === "colliding" ? 0.3 : 0,
              }}
            >
              {selectedAnimals[1] !== undefined && (
                <div className="w-full h-full flex flex-col items-center justify-center relative">
                  <GLBViewer
                    glbUrl={animalModels[selectedAnimals[1]].glbPath}
                    width="100%"
                    height="100%"
                    autoRotate={true}
                  />
                </div>
              )}
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* 하단 진행 바 */}
      {fusionStep === "fusing" && (
        <div className="absolute bottom-8 left-8 right-8">
          <div className="mb-2 flex justify-between items-center">
            <span className="text-emerald-400 font-mono text-sm">
              FUSION PROGRESS
            </span>
            <span className="text-emerald-400 font-mono text-sm">
              {fusionProgress}%
            </span>
          </div>
          <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
            <motion.div
              className="h-full bg-emerald-400 rounded-full"
              style={{ width: `${fusionProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* 스캔 라인 효과 */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, transparent 0%, rgba(34, 197, 94, 0.3) 50%, transparent 100%)",
          height: "2px",
        }}
        animate={{ y: [0, 318, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
      />

      {/* 글리치 효과 */}
      {Array.from({ length: 8 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute pointer-events-none"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            width: `${Math.random() * 100 + 50}px`,
            height: "1px",
            background: "rgba(34, 197, 94, 0.8)",
            boxShadow: "0 0 10px rgba(34, 197, 94, 0.5)",
          }}
          animate={{
            opacity: [0, 1, 0, 1, 0],
            scaleX: [0, 1, 0.5, 1, 0],
          }}
          transition={{
            duration: 0.1,
            repeat: Infinity,
            repeatDelay: Math.random() * 3 + 1,
            delay: Math.random() * 2,
          }}
        />
      ))}
    </div>
  );
}
