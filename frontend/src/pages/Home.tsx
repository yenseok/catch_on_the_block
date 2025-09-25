import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Header from "../components/common/Header";
import { GLBViewer } from "../utils/GLBViewer";
import { fetchAssets } from "../utils/mockAssets";
import type { Asset } from "../utils/mockAssets";
import FusionBanner from "../components/home/FusionBanner";

export default function TestHome() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL ASSETS");
  const [minPrice, setMinPrice] = useState<number>();
  const [maxPrice, setMaxPrice] = useState<number>();
  const [isLoading, setIsLoading] = useState(true);
  const [hoveredAsset, setHoveredAsset] = useState<number | null>(null);

  const filterCategories = [
    { id: 1, title: "ALL ASSETS" },
    { id: 2, title: "NEW" },
    { id: 3, title: "HOT" },
  ];

  const getCategoryCount = (category: string) => {
    if (category === "ALL ASSETS") return assets.length;
    if (category === "NEW") return assets.filter(a => {
      const daysSinceCreated = Math.floor((Date.now() - a.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      return daysSinceCreated <= 7;
    }).length;
    if (category === "HOT") return assets.filter(a => a.price >= 300).length;
    return 0;
  };

  useEffect(() => {
    loadAssets();
  }, [selectedCategory, minPrice, maxPrice]);

  const loadAssets = async () => {
    setIsLoading(true);
    const data = await fetchAssets(selectedCategory, minPrice, maxPrice);
    setAssets(data);
    setIsLoading(false);
  };

  const getColorByCategory = (category: string) => {
    const colors: Record<string, string> = {
      ANIMALS: "emerald",
      WEAPONS: "orange",
      VEHICLES: "cyan",
      CHARACTERS: "purple",
    };
    return colors[category] || "emerald";
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 relative overflow-hidden">
      <Header />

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
        {/* 퓨전 배너 */}
        <motion.div
          className="w-full max-w-[1306px] h-[318px] mx-auto mb-6 bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl overflow-hidden shadow-2xl"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <FusionBanner />
        </motion.div>

        <div className="flex gap-6 max-w-[1306px] mx-auto">
          {/* 좌측 필터 사이드바 */}
          <motion.div
            className="w-[280px] space-y-4"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <div className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-6 shadow-xl">
              <h3 className="text-emerald-400 font-mono text-lg font-bold mb-6">
                CATEGORIES
              </h3>
              <div className="space-y-3">
                {filterCategories.map((category, index) => (
                  <motion.button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.title)}
                    className={`w-full flex items-center justify-between p-3 bg-slate-900/40 border ${
                      selectedCategory === category.title
                        ? "border-emerald-400 bg-emerald-400/10"
                        : "border-emerald-400/30 hover:border-emerald-400/60"
                    } rounded-lg transition-all duration-300 group`}
                    whileHover={{ x: 4 }}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                  >
                    <span className="text-emerald-400 font-mono text-sm">
                      {category.title}
                    </span>
                    <span className="text-emerald-400/60 font-mono text-xs">
                      {getCategoryCount(category.title)}
                    </span>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* 가격 필터 */}
            <div className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-6 shadow-xl">
              <h3 className="text-emerald-400 font-mono text-lg font-bold mb-4">
                PRICE RANGE
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-emerald-400/60 font-mono text-xs mb-2 block">MIN</label>
                  <input
                    type="number"
                    value={minPrice || ""}
                    onChange={(e) => setMinPrice(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-3 py-2 text-emerald-400 font-mono text-sm focus:border-emerald-400 focus:outline-none"
                    placeholder="0 CTB"
                  />
                </div>
                <div>
                  <label className="text-emerald-400/60 font-mono text-xs mb-2 block">MAX</label>
                  <input
                    type="number"
                    value={maxPrice || ""}
                    onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-3 py-2 text-emerald-400 font-mono text-sm focus:border-emerald-400 focus:outline-none"
                    placeholder="1000 CTB"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* 메인 에셋 그리드 (3열) */}
          <motion.div
            className="flex-1 grid grid-cols-3 gap-6"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            {isLoading ? (
              <div className="col-span-3 text-center py-20">
                <motion.div
                  className="w-12 h-12 border-4 border-emerald-400 border-t-transparent rounded-full mx-auto"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
                <p className="text-emerald-400 font-mono mt-4">LOADING ASSETS...</p>
              </div>
            ) : assets.length === 0 ? (
              <div className="col-span-3 text-center py-20">
                <p className="text-emerald-400/60 font-mono">NO ASSETS FOUND</p>
              </div>
            ) : (
              assets.map((asset, index) => {
                const color = getColorByCategory(asset.category);
                return (
                  <motion.div
                    key={asset.id}
                    className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl overflow-hidden shadow-xl hover:border-emerald-400/80 transition-all duration-300 cursor-pointer group"
                    whileHover={{ y: -8 }}
                    whileTap={{ scale: 0.98 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 + (index * 0.05) }}
                    onMouseEnter={() => setHoveredAsset(asset.id)}
                    onMouseLeave={() => setHoveredAsset(null)}
                  >
                    {/* GLB 뷰어 영역 */}
                    <div className="h-48 bg-slate-900/60 relative overflow-hidden">
                      <GLBViewer glbUrl={asset.glbPath} width="100%" height="100%" autoRotate={hoveredAsset === asset.id} />
                      {/* 글로우 효과 */}
                      <motion.div
                        className={`absolute inset-0 bg-${color}-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
                      />
                    </div>

                    {/* 정보 영역 */}
                    <div className="p-4">
                      <h4 className="text-emerald-400 font-mono text-lg font-bold mb-2">
                        {asset.name}
                      </h4>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-emerald-400/60 font-mono text-sm">
                          by {asset.creator}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-emerald-400/20">
                        <span className="text-emerald-400 font-mono text-xl font-bold">
                          {asset.price} CTB
                        </span>
                        <motion.button
                          className="px-4 py-2 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                        >
                          BUY
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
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