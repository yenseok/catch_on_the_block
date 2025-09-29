import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Header from "../components/common/Header";
import { MarketGLBViewer } from "../utils/MarketGLBViewer";
import FusionBanner from "../components/home/FusionBanner";
import { itemApi } from "../api/itemApi";
// import { fetchAssets } from "../utils/mockAssets";
import { purchaseApi } from "../api/purchaseApi";
import { checkAuthAndNavigate, checkAuthForAction } from "../utils/authUtils";

// API 응답 인터페이스
interface ItemListResponse {
  id: number;
  name: string;
  price: string;
  available: boolean;
  sellerId: number;
  sellerName: string;
  registeredAt: string;
  salesCount: number;
  modelFileUrl: string;
}

// 실제 ui에 필요한 필드만 가진 asset
interface Asset {
  id: number;
  name: string;
  price: string;
  sellerName: string;
  salesCount: number;
  modelFileUrl: string;
  registeredAt: string;
}

export default function Home() {
  const navigate = useNavigate();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("NEW");
  // 필터용
  const [minPrice, setMinPrice] = useState<number>();
  const [maxPrice, setMaxPrice] = useState<number>();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredAsset, setHoveredAsset] = useState<number | null>(null);

  const filterCategories = [
    { id: 1, title: "NEW" },
    { id: 2, title: "HOT" },
  ];

  const transformApiToAsset = (item: ItemListResponse): Asset => {
    // console.log("🔍 Home.tsx - 원본 modelFileUrl:", item.modelFileUrl);

    // modelFileUrl이 이미 완전한 URL인지 확인
    const fullUrl =
      item.modelFileUrl && item.modelFileUrl.startsWith("http")
        ? item.modelFileUrl
        : item.modelFileUrl
        ? `${import.meta.env.VITE_FILE_BASE_URL}/${item.modelFileUrl}`
        : "";

    // console.log("🔍 Home.tsx - 변환된 fullUrl:", fullUrl);

    return {
      id: item.id,
      name: item.name,
      price: item.price,
      sellerName: item.sellerName,
      salesCount: item.salesCount,
      modelFileUrl: fullUrl,
      registeredAt: item.registeredAt,
    };
  };

  const fetchItemFromApi = async (
    sortBy: "latest" | "sales" = "latest"
  ): Promise<Asset[]> => {
    try {
      // // 목업 데이터 사용
      // const category = selectedCategory === "HOT" ? "HOT" : "NEW";
      // const mockAssets = await fetchAssets(category, minPrice, maxPrice);

      // // 목업 데이터를 Asset 인터페이스로 변환
      // return mockAssets.map(
      //   (mockAsset): Asset => ({
      //     id: mockAsset.id,
      //     name: mockAsset.name,
      //     price: mockAsset.price.toString(),
      //     sellerName: mockAsset.creator,
      //     salesCount: Math.floor(Math.random() * 100), // 랜덤 판매량
      //     modelFileUrl: mockAsset.glbPath,
      //     registeredAt: mockAsset.createdAt.toISOString(),
      //   })
      // );

      // 실제 API 호출 (주석 처리)
      const response = await itemApi.getAllItem(sortBy);
      console.log("상품 목록 조회입니다:", response);
      if (response.result && Array.isArray(response.result)) {
        return response.result.map(transformApiToAsset);
      } else {
        console.warn("Invalid API response:", response);
        return [];
      }
    } catch (error) {
      console.error("fetchItemFromApi 함수에서 에러 발생", error);
      return [];
    }
  };

  useEffect(() => {
    loadAssets();
  }, [selectedCategory]);

  const loadAssets = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const sortBy = selectedCategory === "HOT" ? "sales" : "latest";
      const fetchedAssets = await fetchItemFromApi(sortBy);
      setAssets(fetchedAssets);
    } catch (error) {
      console.error("Failed to load assets:", error);
      setError("상품 목록을 불러오는데 실패했습니다.");
      setAssets([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async (itemId: number, e: React.MouseEvent) => {
    e.stopPropagation();

    await checkAuthForAction(navigate, async () => {
      try {
        const data = await purchaseApi.purchaseItem(itemId);

        console.log("Data입니다.", data);

        if (data?.success || data?.result) {
          alert("구매가 완료되었습니다.");
          navigate("/inventory");
        } else {
          throw new Error("구매 처리에 실패했습니다.");
        }
      } catch (error) {
        console.error("구매 실패:", error);
        alert("구매에 실패했습니다.");
      }
    });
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
                  <label className="text-emerald-400/60 font-mono text-xs mb-2 block">
                    MIN
                  </label>
                  <input
                    type="number"
                    value={minPrice || ""}
                    onChange={(e) =>
                      setMinPrice(
                        e.target.value ? Number(e.target.value) : undefined
                      )
                    }
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-3 py-2 text-emerald-400 font-mono text-sm focus:border-emerald-400 focus:outline-none"
                    placeholder="0 CTB"
                  />
                </div>
                <div>
                  <label className="text-emerald-400/60 font-mono text-xs mb-2 block">
                    MAX
                  </label>
                  <input
                    type="number"
                    value={maxPrice || ""}
                    onChange={(e) =>
                      setMaxPrice(
                        e.target.value ? Number(e.target.value) : undefined
                      )
                    }
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-3 py-2 text-emerald-400 font-mono text-sm focus:border-emerald-400 focus:outline-none"
                    placeholder="1000 CTB"
                  />
                </div>
              </div>
            </div>

            {/* 상품 등록 버튼 */}
            <motion.div
              className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-6 shadow-xl"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.6 }}
            >
              <motion.button
                onClick={() =>
                  checkAuthAndNavigate(navigate, "/market/register")
                }
                className="w-full p-4 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm font-bold transition-all duration-300 group"
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-center justify-center space-x-2">
                  <span>+</span>
                  <span>REGISTER ITEM</span>
                </div>
              </motion.button>
            </motion.div>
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
                <p className="text-emerald-400 font-mono mt-4">
                  LOADING ASSETS...
                </p>
              </div>
            ) : error ? (
              <div className="col-span-3 text-center py-20">
                <p className="text-red-400 font-mono mb-4">{error}</p>
                <button
                  onClick={loadAssets}
                  className="px-4 py-2 bg-emerald-600/20 border border-emerald-400/60     
  hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg
  text-emerald-400 font-mono text-sm transition-all duration-300"
                >
                  RETRY
                </button>
              </div>
            ) : assets.length === 0 ? (
              <div className="col-span-3 text-center py-20">
                <p className="text-emerald-400/60 font-mono">NO ASSETS FOUND</p>
              </div>
            ) : (
              assets.map((asset, index) => {
                return (
                  <motion.div
                    key={asset.id}
                    onClick={() =>
                      checkAuthAndNavigate(navigate, `/market/item/${asset.id}`)
                    }
                    className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl overflow-hidden shadow-xl hover:border-emerald-400/80 transition-all duration-300 cursor-pointer group"
                    whileHover={{ y: -8 }}
                    whileTap={{ scale: 0.98 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 + index * 0.05 }}
                    onMouseEnter={() => setHoveredAsset(asset.id)}
                    onMouseLeave={() => setHoveredAsset(null)}
                  >
                    {/* GLB 뷰어 영역 */}
                    <div className="h-48 bg-slate-900/60 relative overflow-hidden">
                      <MarketGLBViewer
                        glbUrl={asset.modelFileUrl || ""}
                        width="100%"
                        height="100%"
                        autoRotate={hoveredAsset === asset.id}
                      />
                    </div>

                    {/* 정보 영역 */}
                    <div className="p-4">
                      <h4 className="text-emerald-400 font-mono text-lg font-bold mb-2">
                        {asset.name}
                      </h4>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-emerald-400/60 font-mono text-sm">
                          by {asset.sellerName}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-emerald-400/20">
                        <span className="text-emerald-400 font-mono text-xl font-bold">
                          {asset.price} CTB
                        </span>
                        <motion.button
                          onClick={(e) => handlePurchase(asset.id, e)}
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
