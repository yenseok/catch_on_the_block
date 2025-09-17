import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 relative overflow-hidden">
      {/* 배경 효과 */}
      <div className="absolute inset-0 opacity-20">
        {/* 격자 패턴 */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
            linear-gradient(rgba(34, 197, 94, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(34, 197, 94, 0.1) 1px, transparent 1px)
          `,
            backgroundSize: "50px 50px",
          }}
        ></div>

        {/* 원형 스캔 라인 */}
        <div className="absolute top-20 left-20 w-96 h-96 border border-emerald-400/30 rounded-full animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-64 h-64 border border-cyan-400/30 rounded-full animate-pulse delay-500"></div>

        {/* 수직 라인들 */}
        <div className="absolute left-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-emerald-400/20 to-transparent"></div>
        <div className="absolute right-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent"></div>
      </div>

      {/* 메인 콘텐츠 */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4">
        {/* 타이틀 섹션 */}
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
        >
          <motion.h1
            className="text-6xl md:text-8xl font-mono font-bold bg-gradient-to-r from-emerald-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent mb-6"
            animate={{
              backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "linear",
            }}
            style={{ backgroundSize: "200% 200%" }}
          >
            GENESIS LAB
          </motion.h1>
          <motion.p
            className="text-emerald-300/80 text-xl md:text-2xl font-mono tracking-wide"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
          >
            ADVANCED GENETIC FUSION FACILITY
          </motion.p>
          <motion.div
            className="mt-4 flex items-center justify-center space-x-2 text-emerald-400/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
          >
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-sm font-mono">SYSTEM OPERATIONAL</span>
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
          </motion.div>
        </motion.div>

        {/* 버튼 섹션 */}
        <motion.div
          className="flex flex-col md:flex-row gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 1 }}
        >
          {/* 융합 실험실 버튼 */}
          <motion.button
            onClick={() => navigate("/fusion")}
            className="px-8 py-4 bg-gradient-to-r from-emerald-600 to-cyan-600 text-white rounded-xl font-mono text-lg border border-emerald-400/50 shadow-lg shadow-emerald-400/20"
            whileHover={{
              scale: 1.05,
              y: -2,
              boxShadow: "0 20px 40px rgba(34, 197, 94, 0.3)",
            }}
            whileTap={{ scale: 0.98 }}
            animate={{
              boxShadow: [
                "0 0 0px rgba(34, 197, 94, 0)",
                "0 0 30px rgba(34, 197, 94, 0.4)",
                "0 0 0px rgba(34, 197, 94, 0)",
              ],
            }}
            transition={{
              boxShadow: {
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              },
              scale: { type: "spring", stiffness: 400, damping: 17 },
              y: { type: "spring", stiffness: 400, damping: 17 },
            }}
          >
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-emerald-300 rounded-full animate-pulse"></div>
              <span>ENTER FUSION LAB</span>
            </div>
          </motion.button>

          {/* 인벤토리 버튼 */}
          <motion.button
            onClick={() => navigate("/inventory")}
            className="px-8 py-4 bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-xl font-mono text-lg border border-cyan-400/50 hover:from-cyan-500 hover:to-blue-500 transition-all duration-200"
            whileHover={{
              scale: 1.05,
              y: -2,
              boxShadow: "0 20px 40px rgba(6, 182, 212, 0.3)",
            }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-cyan-300 rounded-full"></div>
              <span>VIEW INVENTORY</span>
            </div>
          </motion.button>

          {/* 거래소 버튼 */}
          <motion.button
            onClick={() => navigate("/marketplace")}
            className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-mono text-lg border border-purple-400/50 hover:from-purple-500 hover:to-pink-500 transition-all duration-200"
            whileHover={{
              scale: 1.05,
              y: -2,
              boxShadow: "0 20px 40px rgba(147, 51, 234, 0.3)",
            }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 bg-purple-300 rounded-full animate-pulse"></div>
              <span>DIGITAL MARKETPLACE</span>
            </div>
          </motion.button>
        </motion.div>

        {/* 상태 정보 */}
        <motion.div
          className="mt-16 bg-slate-800/40 backdrop-blur-sm rounded-xl border border-emerald-400/30 p-6 max-w-2xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 1 }}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="text-emerald-400 text-sm font-mono">FACILITY STATUS</span>
            </div>
            <span className="text-emerald-300/60 text-xs font-mono">CLEARANCE LEVEL: ALPHA</span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm font-mono">
            <div>
              <span className="text-slate-400">Fusion Chambers:</span>
              <span className="text-emerald-400 ml-2">ONLINE</span>
            </div>
            <div>
              <span className="text-slate-400">Security Systems:</span>
              <span className="text-emerald-400 ml-2">ACTIVE</span>
            </div>
            <div>
              <span className="text-slate-400">Specimen Storage:</span>
              <span className="text-cyan-400 ml-2">STABLE</span>
            </div>
            <div>
              <span className="text-slate-400">Environmental Controls:</span>
              <span className="text-emerald-400 ml-2">OPTIMAL</span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}