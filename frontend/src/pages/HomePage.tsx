import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
      {/* 우주선 대시보드 배경 */}
      <div className="absolute inset-0">
        {/* 메인 그리드 */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
            radial-gradient(circle at 2px 2px, rgba(34, 197, 94, 0.3) 1px, transparent 0),
            linear-gradient(rgba(34, 197, 94, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(34, 197, 94, 0.1) 1px, transparent 1px)
          `,
            backgroundSize: "50px 50px, 50px 50px, 50px 50px",
          }}
        ></div>

        {/* 레이더 스캔 원 */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <motion.div
            className="w-96 h-96 border border-emerald-400/20 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          >
            <motion.div
              className="absolute top-0 left-1/2 w-px h-1/2 bg-gradient-to-b from-emerald-400/60 to-transparent origin-bottom"
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
            ></motion.div>
          </motion.div>
        </div>

        {/* HUD 스캔 라인들 */}
        <div className="absolute inset-0">
          <motion.div
            className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
            animate={{ y: ["0vh", "100vh"] }}
            transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
          ></motion.div>
          <motion.div
            className="absolute top-0 left-0 w-px h-full bg-gradient-to-b from-transparent via-emerald-400/60 to-transparent"
            animate={{ x: ["0vw", "100vw"] }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: "linear",
              delay: 2,
            }}
          ></motion.div>
        </div>
      </div>

      {/* 상단 미니멀 상태바 */}
      <motion.div
        className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-slate-900/60 to-transparent"
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="flex items-center space-x-3">
          <motion.div
            className="w-2 h-2 bg-emerald-400 rounded-full"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          ></motion.div>
          <span className="text-emerald-400 text-lg font-mono tracking-widest">
            GENESIS-LAB
          </span>
        </div>

        <div className="flex items-center space-x-4 text-emerald-300/60 font-mono text-xs">
          <span className="text-emerald-400">OPERATIONAL</span>
        </div>
      </motion.div>

      {/* 메인 대시보드 */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-12">
        {/* 중앙 홀로그램 로고 */}
        <motion.div
          className="text-center mb-16"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, duration: 1.5, type: "spring" }}
        ></motion.div>

        {/* 원형 대시보드 버튼들 - 확대 */}
        <div className="relative w-[600px] h-[600px]">
          {/* 중앙 허브 - 확대 */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-32 h-32 rounded-full border-3 border-emerald-400/60 bg-slate-800/80 backdrop-blur-sm flex items-center justify-center">
            <motion.div
              className="text-emerald-400 font-mono text-sm text-center"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              COMMAND
              <br />
              HUB
            </motion.div>
          </div>

          {/* 융합 실험실 - 12시 방향, 더 큰 크기 */}
          <motion.div
            className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 0.8 }}
          >
            <motion.button
              onClick={() => navigate("/fusion")}
              className="w-48 h-48 rounded-full border-3 border-emerald-400/60 bg-gradient-to-br from-slate-800/90 to-slate-700/90 backdrop-blur-sm hover:border-emerald-400 transition-all duration-300 group relative overflow-hidden shadow-2xl hover:shadow-emerald-400/30"
              whileHover={{ scale: 1.05, y: -10 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex flex-col items-center justify-center h-full text-emerald-400">
                <motion.div
                  className="text-5xl mb-4"
                  animate={{ rotateY: [0, 360] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                >
                  🧬
                </motion.div>
                <div className="font-mono text-lg text-center font-bold">
                  FUSION
                  <br />
                  LABORATORY
                </div>
                <div className="font-mono text-xs text-emerald-300/60 mt-2">
                  Genetic Engineering
                </div>
              </div>
              {/* 원형 진행 바 효과 */}
              <motion.div
                className="absolute inset-0 rounded-full border-3 border-transparent border-t-emerald-400/80 opacity-0 group-hover:opacity-100"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              ></motion.div>
              {/* 내부 글로우 */}
              <motion.div className="absolute inset-4 rounded-full bg-emerald-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></motion.div>
            </motion.button>
          </motion.div>

          {/* 인벤토리 - 4시 방향, 더 큰 크기 */}
          <motion.div
            className="absolute top-1/4 right-0 transform translate-x-1/2"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
          >
            <motion.button
              onClick={() => navigate("/inventory")}
              className="w-48 h-48 rounded-full border-3 border-cyan-400/60 bg-gradient-to-br from-slate-800/90 to-slate-700/90 backdrop-blur-sm hover:border-cyan-400 transition-all duration-300 group relative overflow-hidden shadow-2xl hover:shadow-cyan-400/30"
              whileHover={{ scale: 1.05, y: -10 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex flex-col items-center justify-center h-full text-cyan-400">
                <motion.div
                  className="text-5xl mb-4"
                  animate={{ rotateZ: [0, 360] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                >
                  🗄️
                </motion.div>
                <div className="font-mono text-lg text-center font-bold">
                  SPECIMEN
                  <br />
                  INVENTORY
                </div>
                <div className="font-mono text-xs text-cyan-300/60 mt-2">
                  Collection Manager
                </div>
              </div>
              <motion.div
                className="absolute inset-0 rounded-full border-3 border-transparent border-r-cyan-400/80 opacity-0 group-hover:opacity-100"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              ></motion.div>
              <motion.div className="absolute inset-4 rounded-full bg-cyan-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></motion.div>
            </motion.button>
          </motion.div>

          {/* 거래소 - 8시 방향, 더 큰 크기 */}
          <motion.div
            className="absolute bottom-1/4 left-0 transform -translate-x-1/2"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.4, duration: 0.8 }}
          >
            <motion.button
              onClick={() => navigate("/marketplace")}
              className="w-48 h-48 rounded-full border-3 border-purple-400/60 bg-gradient-to-br from-slate-800/90 to-slate-700/90 backdrop-blur-sm hover:border-purple-400 transition-all duration-300 group relative overflow-hidden shadow-2xl hover:shadow-purple-400/30"
              whileHover={{ scale: 1.05, y: -10 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex flex-col items-center justify-center h-full text-purple-400">
                <motion.div
                  className="text-5xl mb-4"
                  animate={{
                    scale: [1, 1.2, 1],
                    opacity: [0.7, 1, 0.7],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  📡
                </motion.div>
                <div className="font-mono text-lg text-center font-bold">
                  QUANTUM
                  <br />
                  MARKETPLACE
                </div>
                <div className="font-mono text-xs text-purple-300/60 mt-2">
                  Digital Exchange
                </div>
              </div>
              <motion.div
                className="absolute inset-0 rounded-full border-3 border-transparent border-l-purple-400/80 opacity-0 group-hover:opacity-100"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              ></motion.div>
              <motion.div className="absolute inset-4 rounded-full bg-purple-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></motion.div>
            </motion.button>
          </motion.div>

          {/* 연결 라인들 - 강화 */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <motion.line
              x1="50%"
              y1="50%"
              x2="50%"
              y2="15%"
              stroke="rgba(34, 197, 94, 0.4)"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 1.6, duration: 0.8 }}
            />
            <motion.line
              x1="50%"
              y1="50%"
              x2="85%"
              y2="35%"
              stroke="rgba(6, 182, 212, 0.4)"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 1.8, duration: 0.8 }}
            />
            <motion.line
              x1="50%"
              y1="50%"
              x2="15%"
              y2="65%"
              stroke="rgba(168, 85, 247, 0.4)"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 2, duration: 0.8 }}
            />

            {/* 에너지 흐름 파티클 */}
            <motion.circle
              r="4"
              fill="rgba(34, 197, 94, 0.8)"
              animate={{
                cx: [300, 300, 300],
                cy: [300, 90, 300],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            />
            <motion.circle
              r="4"
              fill="rgba(6, 182, 212, 0.8)"
              animate={{
                cx: [300, 510, 300],
                cy: [300, 210, 300],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "linear",
                delay: 1,
              }}
            />
            <motion.circle
              r="4"
              fill="rgba(168, 85, 247, 0.8)"
              animate={{
                cx: [300, 90, 300],
                cy: [300, 390, 300],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "linear",
                delay: 2,
              }}
            />
          </svg>
        </div>

        {/* 하단 시스템 정보 */}
        <motion.div
          className="mt-16 grid grid-cols-3 gap-8 w-full max-w-4xl"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.2, duration: 1 }}
        >
          {[
            { label: "POWER CORE", value: "98.7%", color: "emerald" },
            { label: "NETWORK", value: "STABLE", color: "cyan" },
            { label: "SECURITY", value: "ALPHA", color: "purple" },
          ].map((item, index) => (
            <div
              key={index}
              className="bg-slate-800/40 backdrop-blur-sm border border-slate-600/40 rounded-lg p-4 text-center"
            >
              <div className={`text-${item.color}-400 font-mono text-sm mb-2`}>
                {item.label}
              </div>
              <div
                className={`text-${item.color}-400 font-mono text-lg font-bold`}
              >
                {item.value}
              </div>
              <motion.div
                className={`w-full h-1 bg-slate-700 rounded-full mt-2 overflow-hidden`}
              >
                <motion.div
                  className={`h-full bg-${item.color}-400 rounded-full`}
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ delay: 2.5 + index * 0.2, duration: 1 }}
                ></motion.div>
              </motion.div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
