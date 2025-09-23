import { motion } from "framer-motion";
import {
  AnimationStage,
  type Animal,
  type FusionResult,
} from "../../types/animal";
import { GLBViewer } from "../../utils/GLBViewer";

interface FusionCardsProps {
  selectedAnimals: Animal[];
  fusionResult: FusionResult | null;
  animationStage: AnimationStage;
}

const cardBase =
  "rounded-2xl border border-white/40 shadow-xl bg-white/70 backdrop-blur overflow-hidden";

export const FusionCards = ({
  selectedAnimals,
  fusionResult,
  animationStage,
}: FusionCardsProps) => {
  const left = selectedAnimals[0];
  const right = selectedAnimals[1];

  // const isMerging = [
  //   AnimationStage.PARTICLE_CONVERGENCE,
  //   AnimationStage.MACHINE_WORKING,
  //   AnimationStage.CREATING,
  // ].includes(animationStage);

  const isMerging = ([
  AnimationStage.PARTICLE_CONVERGENCE,
  AnimationStage.MACHINE_WORKING,
  AnimationStage.CREATING,
] as AnimationStage[]).includes(animationStage);

  // const showResult = [
  //   AnimationStage.ANIMAL_REVEAL,
  //   AnimationStage.COMPLETE,
  // ].includes(animationStage);
const showResult = ([
  AnimationStage.ANIMAL_REVEAL,
  AnimationStage.COMPLETE,
] as AnimationStage[]).includes(animationStage);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* 뒤쪽 슬롯 플레이스홀더 제거: 카드만 노출 */}

      {/* 좌측 카드 */}
      {left && (
        <motion.div
          className={`${cardBase} absolute w-56 h-72 left-[10%] md:left-[18%] top-28 md:top-24 z-20`}
          initial={{ x: 0, y: 0, rotate: -4, scale: 1, opacity: 1 }}
          animate={{
            x: isMerging ? 120 : 0,
            y: isMerging ? 40 : 0,
            rotate: isMerging ? -2 : -4,
            scale: isMerging ? 0.95 : 1,
            opacity: showResult ? 0 : 1,
          }}
          transition={{ type: "spring", stiffness: 220, damping: 20 }}
        >
          <div className="h-48 bg-gradient-to-br from-indigo-200/60 to-pink-200/60 overflow-hidden">
            <GLBViewer glbUrl={left.glbUrl} width="100%" height="100%" />
          </div>
          <div className="p-3">
            <div className="text-sm text-gray-500">슬롯 1</div>
            <div className="font-bold">{left.name}</div>
          </div>
        </motion.div>
      )}

      {/* 우측 카드 */}
      {right && (
        <motion.div
          className={`${cardBase} absolute w-56 h-72 right-[10%] md:right-[18%] top-28 md:top-24 z-30`}
          initial={{ x: 0, y: 0, rotate: 4, scale: 1, opacity: 1 }}
          animate={{
            x: isMerging ? -120 : 0,
            y: isMerging ? 40 : 0,
            rotate: isMerging ? 2 : 4,
            scale: isMerging ? 0.95 : 1,
            opacity: showResult ? 0 : 1,
          }}
          transition={{ type: "spring", stiffness: 220, damping: 20 }}
        >
          <div className="h-48 bg-gradient-to-br from-blue-200/60 to-emerald-200/60 overflow-hidden">
            <GLBViewer glbUrl={right.glbUrl} width="100%" height="100%" />
          </div>
          <div className="p-3">
            <div className="text-sm text-gray-500">슬롯 2</div>
            <div className="font-bold">{right.name}</div>
          </div>
        </motion.div>
      )}

      {/* 결합 플래시 효과 */}
      <motion.div
        className="absolute left-1/2 top-40 -translate-x-1/2 w-24 h-24 rounded-full bg-gradient-to-br from-white via-fuchsia-200 to-transparent"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{
          opacity: isMerging ? [0, 0.6, 0] : 0,
          scale: isMerging ? [0.5, 1.6, 2.2] : 0.5,
        }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />

      {/* 결과 카드 */}
      {fusionResult && (
        <motion.div
          className={`${cardBase} absolute w-64 h-80 left-1/2 -translate-x-1/2 top-32 z-40`}
          initial={{ scale: 0.3, opacity: 0, rotate: 0 }}
          animate={{
            scale: showResult ? 1 : 0.3,
            opacity: showResult ? 1 : 0,
            rotate: showResult ? [0, -2, 2, 0] : 0,
            boxShadow: showResult
              ? "0 20px 60px rgba(147, 51, 234, 0.35)"
              : undefined,
          }}
          transition={{ type: "spring", stiffness: 200, damping: 18 }}
        >
          <div className="h-56 bg-gradient-to-br from-purple-200/60 to-pink-200/60 relative overflow-hidden">
            <div className="absolute inset-0 rounded-2xl shadow-inner" />
            <GLBViewer
              glbUrl={fusionResult.imagePath}
              width="100%"
              height="100%"
            />
          </div>
          <div className="p-3">
            <div className="text-sm text-gray-500">새로운 발견</div>
            <div className="font-bold">실험체 #{fusionResult.userAnimalId}</div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
