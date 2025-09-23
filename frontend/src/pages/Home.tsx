import { motion } from "framer-motion";
import Header from "../components/common/Header";
// 1. useNavigate 훅을 import 합니다.
import { useNavigate } from "react-router-dom";

export default function TestHome() {
  // 2. navigate 함수를 생성합니다.
  const navigate = useNavigate();

  const sidebarItems = [
    { id: 1, title: "SYSTEM A", status: "ONLINE", color: "emerald" },
    { id: 2, title: "NETWORK B", status: "STABLE", color: "cyan" },
    { id: 3, title: "MODULE C", status: "ACTIVE", color: "purple" },
    { id: 4, title: "CORE D", status: "READY", color: "orange" },
  ];

  const gridItems = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    title: `MODULE ${String.fromCharCode(65 + (i % 26))}`,
    status: Math.random() > 0.3 ? "ACTIVE" : "STANDBY",
    value: Math.floor(Math.random() * 100),
    color: ["emerald", "cyan", "purple", "orange", "blue"][i % 5],
  }));

  const getStatusDot = (status: string) => {
    const colors = {
      ONLINE: "bg-green-400",
      STABLE: "bg-cyan-400",
      ACTIVE: "bg-emerald-400",
      READY: "bg-orange-400",
      STANDBY: "bg-gray-400",
    };
    return colors[status as keyof typeof colors] || "bg-gray-400";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 relative overflow-hidden">
      {/* 3. Header에 onGoHome prop을 전달합니다. */}
      <Header onGoHome={() => navigate("/")} />

      {/* 실험실 배경 효과 */}
      <div className="absolute inset-0 opacity-10">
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
      </div>

      <div className="px-4 py-6" style={{ paddingTop: "120px" }}>
        {/* 중앙 대형 상태 패널 */}
        <motion.div
          className="w-full max-w-[1306px] h-[318px] mx-auto mb-6 bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-8 shadow-2xl"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-emerald-400 font-mono text-3xl font-bold">
              GENESIS CONTROL MATRIX
            </h2>
            <div className="flex items-center space-x-4">
              <motion.div
                className="w-4 h-4 bg-emerald-400 rounded-full"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span className="text-emerald-400 font-mono text-lg">
                OPERATIONAL
              </span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-6 h-48">
            {["POWER CORE", "NEURAL NET", "QUANTUM PROC", "BIO MATRIX"].map(
              (system, index) => (
                <motion.div
                  key={system}
                  className="bg-slate-900/40 border border-emerald-400/30 rounded-lg p-4 flex flex-col justify-between"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.6 }}
                >
                  <div className="text-center">
                    <div className="text-emerald-400 font-mono text-sm mb-2">
                      {system}
                    </div>
                    <div className="text-emerald-400 font-mono text-2xl font-bold">
                      {Math.floor(85 + Math.random() * 15)}%
                    </div>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                    <motion.div
                      className="h-full bg-emerald-400 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${85 + Math.random() * 15}%` }}
                      transition={{ delay: 0.5 + index * 0.1, duration: 1 }}
                    />
                  </div>
                </motion.div>
              )
            )}
          </div>
        </motion.div>

        <div className="flex gap-6 max-w-[1306px] mx-auto">
          {/* 좌측 사이드바 */}
          <motion.div
            className="w-[233px] space-y-4"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            {sidebarItems.map((item, index) => (
              <motion.div
                key={item.id}
                className="h-[254px] bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-4 shadow-xl hover:border-emerald-400/60 transition-all duration-300"
                whileHover={{ scale: 1.02, y: -2 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + index * 0.1 }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-3 h-3 ${getStatusDot(
                      item.status
                    )} rounded-full animate-pulse`}
                  />
                  <div className="text-emerald-400 font-mono text-xs">
                    {item.status}
                  </div>
                </div>

                <div className="text-center mb-6">
                  <div className="text-emerald-400 font-mono text-lg font-bold mb-2">
                    {item.title}
                  </div>
                  <div className="text-emerald-300/60 font-mono text-sm">
                    Control Node
                  </div>
                </div>

                <div className="space-y-3">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div
                      key={i}
                      className="flex justify-between text-xs font-mono"
                    >
                      <span className="text-emerald-300/60">PARAM {i + 1}</span>
                      <span className="text-emerald-400">
                        {Math.floor(Math.random() * 100)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6">
                  <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                    <motion.div
                      className={`h-full bg-${item.color}-400 rounded-full`}
                      initial={{ width: 0 }}
                      animate={{ width: `${60 + Math.random() * 40}%` }}
                      transition={{ delay: 0.8 + index * 0.1, duration: 1 }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* 메인 그리드 (5x4) */}
          <motion.div
            className="flex-1 grid grid-cols-5 gap-4"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            {gridItems.map((item, index) => (
              <motion.div
                key={item.id}
                className="h-[254px] bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-4 shadow-xl hover:border-emerald-400/60 transition-all duration-300 cursor-pointer group"
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 + index * 0.05 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-2 h-2 ${getStatusDot(
                      item.status
                    )} rounded-full animate-pulse`}
                  />
                  <div className="text-emerald-400 font-mono text-xs">
                    {item.status}
                  </div>
                </div>

                <div className="text-center mb-4">
                  <div className="text-emerald-400 font-mono text-sm font-bold mb-1">
                    {item.title}
                  </div>
                  <div className="text-emerald-300/60 font-mono text-xs">
                    Node #{item.id.toString().padStart(2, "0")}
                  </div>
                </div>

                {/* 중앙 아이콘 영역 */}
                <div className="flex items-center justify-center mb-4">
                  <motion.div
                    className="w-16 h-16 border border-emerald-400/40 rounded-lg bg-slate-900/40 flex items-center justify-center group-hover:border-emerald-400/80 transition-colors"
                    animate={{ rotate: [0, 360] }}
                    transition={{
                      duration: 8,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  >
                    <div className="text-emerald-400 text-2xl">⬢</div>
                  </motion.div>
                </div>

                {/* 하단 값 표시 */}
                <div className="text-center mb-3">
                  <div className="text-emerald-400 font-mono text-xl font-bold">
                    {item.value}%
                  </div>
                </div>

                {/* 진행 바 */}
                <div className="w-full bg-slate-700 rounded-full h-1 overflow-hidden">
                  <motion.div
                    className={`h-full bg-${item.color}-400 rounded-full`}
                    initial={{ width: 0 }}
                    animate={{ width: `${item.value}%` }}
                    transition={{
                      delay: 0.8 + index * 0.02,
                      duration: 1,
                    }}
                  />
                </div>

                {/* 글로우 효과 */}
                <motion.div className="absolute inset-0 bg-emerald-400/5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* 배경 파티클 */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 15 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-emerald-400/20 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1, 0],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 5,
            }}
          />
        ))}
      </div>
    </div>
  );
}

