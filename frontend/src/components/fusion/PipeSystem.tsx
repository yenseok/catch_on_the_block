// import { motion } from "framer-motion";
// import { AnimationStage } from "../../types/animal";

// interface PipeSystemProps{
//   animationStage: AnimationStage;
// }

// export const PipeSystem = ({animationStage}:PipeSystemProps) => {
//   const isFlowing = animationStage === AnimationStage.FLOWING ||
//   animationStage === AnimationStage.MIXING ||
//   animationStage === AnimationStage.CREATING;

// return (
// <svg
// className="absolute inset-0 w-full h-full pointer-events-none"
// style={{ zIndex: 5 }}
// viewBox="0 0 800 600"
// >
// {/* 왼쪽 파이프 */}
// <motion.path
// d="M 280 180 Q 320 180 320 220 L 320 280 Q 320 320 360 320 L 380 320"
// stroke="#666"
// strokeWidth="12"
// fill="none"
// strokeLinecap="round"
// strokeDasharray="20 10"
// initial={{ pathLength: 0, opacity: 0 }}
// animate={{
// pathLength: isFlowing ? 1 : 0,
// opacity: isFlowing ? 1 : 0
// }}
// transition={{ duration: 1, delay: 0.5 }}
// />

// {/* 오른쪽 파이프 */}
// <motion.path
// d="M 520 180 Q 480 180 480 220 L 480 280 Q 480 320 440 320 L 420 320"
// stroke="#666"
// strokeWidth="12"
// fill="none"
// strokeLinecap="round"
// strokeDasharray="20 10"
// initial={{ pathLength: 0, opacity: 0 }}
// animate={{
// pathLength: isFlowing ? 1 : 0,
// opacity: isFlowing ? 1 : 0
// }}
// transition={{ duration: 1, delay: 0.5 }}
// />

// {/* 파이프 내부 흐름 효과 */}
// {isFlowing && (
// <>
// <motion.circle
// r="4"
// fill="#4ECDC4"
// initial={{ opacity: 0 }}
// animate={{ opacity: [0, 1, 0] }}
// transition={{ duration: 0.8, repeat: Infinity, delay: 1 }}
// >
// <animateMotion dur="2s" repeatCount="indefinite">
// <mpath href="#leftPipe" />
// </animateMotion>
// </motion.circle>

// <motion.circle
// r="4"
// fill="#FF6B6B"
// initial={{ opacity: 0 }}
// animate={{ opacity: [0, 1, 0] }}
// transition={{ duration: 0.8, repeat: Infinity, delay: 1.2 }}
// >
// <animateMotion dur="2s" repeatCount="indefinite">
// <mpath href="#rightPipe" />
// </animateMotion>
// </motion.circle>
// </>
// )}

// {/* 숨겨진 경로 (애니메이션용) */}
// <defs>
// <path id="leftPipe" d="M 280 180 Q 320 180 320 220 L 320 280 Q 320 320 360 320 L 380 320" />
// <path id="rightPipe" d="M 520 180 Q 480 180 480 220 L 480 280 Q 480 320 440 320 L 420 320" />
// </defs>
// </svg>
// );
// };
