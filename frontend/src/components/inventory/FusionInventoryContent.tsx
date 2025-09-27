import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { GLBViewer } from "../../utils/GLBViewer";
// import { fusionApi } from "../../api/fusionApi";
// import { fetchAssets } from "../../utils/mockAssets";

// 조합한 아이템 인터페이스
interface FusionItem {
  id: number;
  name: string;
  modelFileUrl: string;
  createdAt: string;
  baseAnimal1?: string;
  baseAnimal2?: string;
}

export default function FusionInventoryContent() {
  const navigate = useNavigate();
  const [fusionItems, setFusionItems] = useState<FusionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredItem, setHoveredItem] = useState<number | null>(null);

  // 조합한 아이템 목록 가져오기 (목업 데이터 사용)
  const fetchFusionItems = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // // 목업 데이터 사용 (ANIMALS 카테고리에서 3개 아이템을 조합한 것으로 가정)
      // const mockAssets = await fetchAssets("ANIMALS");
      // const fusionMockData = mockAssets.slice(0, 3).map((asset, index): FusionItem => ({
      //   id: asset.id + 100, // 조합 아이템은 ID에 100을 더해서 구분
      //   name: `Fusion ${asset.name}`, // 이름 앞에 "Fusion" 추가
      //   modelFileUrl: asset.glbPath,
      //   createdAt: new Date(Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000).toISOString(), // 최근 3일 내 조합
      //   baseAnimal1: index % 2 === 0 ? "Cat" : "Dragon",
      //   baseAnimal2: index % 2 === 0 ? "Bird" : "Horse",
      // }));

      // setFusionItems(fusionMockData);

      // 실제 API 호출 (주석 처리)
      // const response = await somethingApi.getFusionItems();
      // if (response.success && Array.isArray(response.result)) {
      //   setFusionItems(response.result);
      // }
    } catch (error) {
      console.error("Failed to load fusion items:", error);
      setError("조합한 아이템 목록을 불러오는데 실패했습니다.");
      setFusionItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFusionItems();
  }, []);

  return (
    <div className="max-w-[1306px] mx-auto">
      {/* 아이템 그리드 */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.3 }}
      >
        {isLoading ? (
          <div className="col-span-full text-center py-20">
            <motion.div
              className="w-12 h-12 border-4 border-emerald-400 border-t-transparent rounded-full mx-auto"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            <p className="text-emerald-400 font-mono mt-4">
              LOADING FUSION ITEMS...
            </p>
          </div>
        ) : error ? (
          <div className="col-span-full text-center py-20">
            <p className="text-red-400 font-mono mb-4">{error}</p>
            <button
              onClick={fetchFusionItems}
              className="px-4 py-2 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300"
            >
              RETRY
            </button>
          </div>
        ) : fusionItems.length === 0 ? (
          <div className="col-span-full text-center py-20">
            <p className="text-emerald-400/60 font-mono mb-4">
              아직 조합한 아이템이 없습니다
            </p>
            <button
              onClick={() => navigate("/Fusion")}
              className="px-6 py-3 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300"
            >
              조합하러 가기
            </button>
          </div>
        ) : (
          fusionItems.map((item, index) => (
            <motion.div
              key={item.id}
              className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl overflow-hidden shadow-xl hover:border-emerald-400/80 transition-all duration-300 cursor-pointer group"
              whileHover={{ y: -8 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index }}
              onMouseEnter={() => setHoveredItem(item.id)}
              onMouseLeave={() => setHoveredItem(null)}
              onClick={() => navigate(`/fusion/item/${item.id}`)}
            >
              {/* GLB 뷰어 영역 */}
              <div className="h-48 bg-slate-900/60 relative overflow-hidden">
                <GLBViewer
                  glbUrl={item.modelFileUrl}
                  width="100%"
                  height="100%"
                  autoRotate={hoveredItem === item.id}
                />
                {/* FUSION 뱃지 */}
                <div className="absolute top-3 right-3">
                  <span className="px-3 py-1 bg-purple-600/80 text-purple-100 font-mono text-xs rounded-full">
                    FUSION
                  </span>
                </div>
              </div>

              {/* 정보 영역 */}
              <div className="p-4">
                <h4 className="text-emerald-400 font-mono text-lg font-bold mb-2">
                  {item.name}
                </h4>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-emerald-400/60 font-mono text-sm">
                    조합 생성
                  </span>
                  <span className="text-emerald-400/60 font-mono text-xs">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {item.baseAnimal1 && item.baseAnimal2 && (
                  <div className="pt-3 border-t border-emerald-400/20">
                    <span className="text-emerald-400/60 font-mono text-xs">
                      {item.baseAnimal1} + {item.baseAnimal2}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          ))
        )}
      </motion.div>
    </div>
  );
}
