import { motion } from "framer-motion";
import { AnimationStage } from "../../types/animal";
import { FUSION_STYLES } from "../../constants/fusion";

interface FusionButtonProps {
  isComplete: boolean;
  isFusing: boolean;
  animationStage: AnimationStage;
  buttonText: string;
  onComplete: () => void;
  onStart: () => void;
}

export const FusionButton = ({
  isComplete,
  isFusing,
  animationStage,
  buttonText,
  onComplete,
  onStart,
}: FusionButtonProps) => {
  const isIdle = animationStage === AnimationStage.IDLE;
  const isDisabled = isFusing && !isComplete;

  return (
    <motion.button
      className={FUSION_STYLES.BUTTON_BASE}
      onClick={isComplete ? onComplete : onStart}
      disabled={isDisabled}
      whileHover={{
        scale: 1.05,
        y: -2,
        boxShadow: "0 20px 40px rgba(139, 92, 246, 0.4)",
      }}
      whileTap={{
        scale: 0.98,
        y: 0,
      }}
      animate={{
        boxShadow: isIdle
          ? [
              "0 0 0px rgba(139, 92, 246, 0)",
              "0 0 30px rgba(139, 92, 246, 0.6)",
              "0 0 0px rgba(139, 92, 246, 0)",
            ]
          : "0 0 0px rgba(139, 92, 246, 0)",
        opacity: isDisabled ? 0.7 : 1,
      }}
      transition={{
        boxShadow: {
          duration: 2,
          repeat: isIdle ? Infinity : 0,
          ease: "easeInOut",
        },
        scale: { type: "spring", stiffness: 400, damping: 17 },
        y: { type: "spring", stiffness: 400, damping: 17 },
      }}
    >
      <motion.span
        animate={{
          opacity: isDisabled ? [1, 0.5, 1] : 1,
        }}
        transition={{
          duration: 1.5,
          repeat: isDisabled ? Infinity : 0,
          ease: "easeInOut",
        }}
      >
        {buttonText}
      </motion.span>
    </motion.button>
  );
};