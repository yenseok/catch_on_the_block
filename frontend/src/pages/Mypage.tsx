import { useState } from "react";
import Header from "../components/common/Header";
import { motion } from "framer-motion";
import MarketInventoryContent from "../components/inventory/MarketInventoryContent";
import FusionInventoryContent from "../components/inventory/FusionInventoryContent";

export default function MyPage() {
  const [activeTab, setActiveTab] = useState("market");

  const tabs = [
    { id: "market", title: "구매한 아이템" },
    { id: "fusion", title: "조합한 아이템" },
  ];

  return (
    <div
      className="min-h-screen bg-gradient-to-b from-slate-900
    via-slate-800 to-emerald-900 relative overflow-hidden"
    >
      <Header />

      {/* 실험실 배경 효과 */}
      <div className="absolute inset-0 opacity-10">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
                linear-gradient(rgba(34, 197, 94, 0.1) 1px, transparent 1px),        
                linear-gradient(90deg, rgba(34, 197, 94, 0.1) 1px, transparent       
    1px)
              `,
            backgroundSize: "50px 50px",
          }}
        ></div>
      </div>

      <div className="px-4 py-6" style={{ paddingTop: "120px" }}>
        {/* 페이지 헤더 */}
        <motion.div
          className="max-w-[1306px] mx-auto mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-4xl font-bold text-emerald-400 font-mono mb-4">
            MYPAGE
          </h1>
          <p className="text-emerald-400/60 font-mono">
            구매한 아이템과 조합한 아이템을 관리하세요
          </p>
        </motion.div>

        <div className="max-w-[1306px] mx-auto">
          {/* 탭 네비게이션 */}
          <motion.div
            className="flex space-x-4 mb-8"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 rounded-lg font-mono text-sm font-bold transition-all duration-300 cursor-pointer z-10 relative ${
                  activeTab === tab.id
                    ? "bg-emerald-600/30 border-2 border-emerald-400 text-emerald-400"
                    : "bg-slate-800/60 border-2 border-emerald-400/40 text-emerald-400/60 hover:border-emerald-400/60 hover:text-emerald-400"
                }`}
                style={{ pointerEvents: 'auto' }}
              >
                {tab.title}
              </button>
            ))}
          </motion.div>

          {/* 탭 콘텐츠 */}
          <motion.div
            className="bg-slate-800/30 backdrop-blur-sm border
    border-emerald-400/40 rounded-xl p-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            {activeTab === "market" && <MarketInventoryContent />}

            {activeTab === "fusion" && (
              <div className="text-emerald-400 font-mono">
                <h2 className="text-2xl font-bold mb-4">조합한 아이템</h2>
                <p className="text-emerald-400/60">
                  조합으로 만든 아이템들이 여기에 표시됩니다.
                </p>
                <FusionInventoryContent></FusionInventoryContent>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
