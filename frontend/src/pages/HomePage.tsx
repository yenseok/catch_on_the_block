import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FeatureCard } from "../components/common/FeatureCard";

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
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-4 pt-16 pb-16">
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

        {/* 기능 카드 섹션 */}
        <motion.div
          className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl w-full"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5, duration: 1 }}
        >
          <FeatureCard
            title="FUSION LABORATORY"
            description="Combine different species to create unique hybrid creatures. Advanced genetic algorithms ensure each fusion is one-of-a-kind."
            icon="🧬"
            features={[
              "Real-time 3D visualization",
              "Advanced genetic algorithms",
              "Unique trait inheritance",
            ]}
            buttonText="ENTER LAB"
            colorTheme="emerald"
            onClick={() => navigate("/fusion")}
            delay={1.7}
          />

          <FeatureCard
            title="SPECIMEN INVENTORY"
            description="Manage your collection of digital creatures. View detailed stats, organize by traits, and track your genetic discoveries."
            icon="📦"
            features={[
              "Interactive 3D gallery",
              "Detailed trait analysis",
              "Rarity classification",
            ]}
            buttonText="VIEW INVENTORY"
            colorTheme="cyan"
            onClick={() => navigate("/inventory")}
            delay={1.9}
          />

          <FeatureCard
            title="DIGITAL EXCHANGE"
            description="Trade your creatures with other collectors. Discover rare specimens and build the ultimate genetic collection."
            icon="💎"
            features={[
              "Secure blockchain trading",
              "Live market analytics",
              "Instant verification",
            ]}
            buttonText="ENTER EXCHANGE"
            colorTheme="purple"
            onClick={() => navigate("/marketplace")}
            delay={2.1}
          />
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
              <span className="text-emerald-400 text-sm font-mono">
                FACILITY STATUS
              </span>
            </div>
            <span className="text-emerald-300/60 text-xs font-mono">
              CLEARANCE LEVEL: ALPHA
            </span>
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
