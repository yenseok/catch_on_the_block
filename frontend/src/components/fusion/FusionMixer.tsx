// import { motion } from "framer-motion";
// import { AnimationStage } from "../../types/animal";
// interface FusionMixerProps{
//   animationStage: AnimationStage;
// }

// export const FusionMixer = ({
//   animationStage,
// }: FusionMixerProps) => {
//   const isMixing = animationStage === AnimationStage.MIXING;
//   const isActive = animationStage === AnimationStage.FLOWING ||
//                   animationStage === AnimationStage.MIXING ||
//                   animationStage === AnimationStage.CREATING;

//   return (
//     <motion.div
//       className="absolute left-1/2 transform -translate-x-1/2"
//       style={{ top: '300px', zIndex: 20 }}
//       initial={{ scale: 0, opacity: 0 }}
//       animate={{
//         scale: isActive ? 1 : 0,
//         opacity: isActive ? 1 : 0,
//         rotate: isMixing ? 360 : 0
//       }}
//       transition={{
//         scale: { duration: 0.5 },
//         opacity: { duration: 0.5 },
//         rotate: {
//           duration: 2,
//           repeat: isMixing ? Infinity : 0,
//           ease: "linear"
//         }
//       }}
//     >
//       {/* 깔때기 SVG */}
//       <svg width="100" height="100" viewBox="0 0 100 100">
//         {/* 깔때기 상단 */}
//         <motion.polygon
//           points="15,15 85,15 65,45 35,45"
//           fill="url(#funnelGradient)"
//           stroke="#7C3AED"
//           strokeWidth="3"
//           initial={{ fill: "#E5E7EB" }}
//           animate={{
//             fill: isMixing ? "url(#funnelGradientActive)" : "url(#funnelGradient)"
//           }}
//         />

//         {/* 깔때기 하단 (파이프) */}
//         <motion.rect
//           x="45"
//           y="45"
//           width="10"
//           height="35"
//           fill="url(#pipeGradient)"
//           stroke="#7C3AED"
//           strokeWidth="2"
//           initial={{ fill: "#E5E7EB" }}
//           animate={{
//             fill: isMixing ? "url(#pipeGradientActive)" : "url(#pipeGradient)"
//           }}
//         />

//         {/* 그라디언트 정의 */}
//         <defs>
//           <linearGradient id="funnelGradient" x1="0%" y1="0%" x2="100%" y2="100%">
//             <stop offset="0%" stopColor="#8B5CF6" />
//             <stop offset="100%" stopColor="#A78BFA" />
//           </linearGradient>

//           <linearGradient id="funnelGradientActive" x1="0%" y1="0%" x2="100%" y2="100%">
//             <stop offset="0%" stopColor="#7C3AED" />
//             <stop offset="50%" stopColor="#F59E0B" />
//             <stop offset="100%" stopColor="#EF4444" />
//           </linearGradient>

//           <linearGradient id="pipeGradient" x1="0%" y1="0%" x2="0%" y2="100%">
//             <stop offset="0%" stopColor="#8B5CF6" />
//             <stop offset="100%" stopColor="#6D28D9" />
//           </linearGradient>

//           <linearGradient id="pipeGradientActive" x1="0%" y1="0%" x2="0%" y2="100%">
//             <stop offset="0%" stopColor="#F59E0B" />
//             <stop offset="100%" stopColor="#DC2626" />
//           </linearGradient>
//         </defs>
//       </svg>

//       {/* 믹싱 이펙트 (파티클 소용돌이) */}
//       {isMixing && (
//         <div className="absolute inset-0 flex items-center justify-center">
//           {/* 소용돌이 효과 */}
//           {[...Array(8)].map((_, i) => (
//             <motion.div
//               key={i}
//               className="absolute w-2 h-2 rounded-full"
//               style={{
//                 backgroundColor: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'][i % 4],
//               }}
//               animate={{
//                 x: [0, 20 * Math.cos(i * Math.PI / 4), 0],
//                 y: [0, 20 * Math.sin(i * Math.PI / 4), 0],
//                 scale: [1, 0.5, 1],
//                 opacity: [1, 0.3, 1]
//               }}
//               transition={{
//                 duration: 1,
//                 repeat: Infinity,
//                 delay: i * 0.1,
//                 ease: "easeInOut"
//               }}
//             />
//           ))}
//         </div>
//       )}

//       {/* 마법 반짝임 효과 */}
//       {isMixing && (
//         <motion.div
//           className="absolute inset-0 rounded-full"
//           style={{
//             background: 'radial-gradient(circle, rgba(139,92,246,0.4) 0%, transparent 70%)'
//           }}
//           animate={{
//             scale: [1, 1.5, 1],
//             opacity: [0.7, 0.2, 0.7]
//           }}
//           transition={{
//             duration: 1,
//             repeat: Infinity,
//             ease: "easeInOut"
//           }}
//         />
//       )}
//     </motion.div>
//   );
// };
