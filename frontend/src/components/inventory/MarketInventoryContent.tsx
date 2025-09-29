import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { GLBViewer } from "../../utils/GLBViewer";
import { marketInventoryApi } from "../../api/marketInventoryApi";
// import { fetchAssets } from "../../utils/mockAssets";

// 백엔드 응답 인터페이스
interface PurchasedItemResponse {
  id: number;
  itemId: number;
  itemName: string;
  itemExplanation: string;
  price: number;
  sellerId: number;
  sellerName: string;
  modelFileUrl: string;
  purchasedAt: string;
}

// 구매한 아이템 인터페이스
interface PurchasedItem {
  id: number;
  name: string;
  price: number;
  sellerName: string;
  modelFileUrl: string;
  purchasedAt: string;
}

export default function MarketInventoryContent() {
  const navigate = useNavigate();
  const [purchasedItems, setPurchasedItems] = useState<PurchasedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredItem, setHoveredItem] = useState<number | null>(null);

  // 다운로드 버튼 클릭 핸들러
  const handleDownload = async (itemId: number, event: React.MouseEvent) => {
    event.stopPropagation(); // 카드 클릭 이벤트 방지

    console.log("🔍 다운로드 요청 - itemId:", itemId, "타입:", typeof itemId);

    try {
      await marketInventoryApi.downloadItem(itemId);
    } catch (error) {
      console.error("다운로드 실패:", error);
      alert("다운로드에 실패했습니다. 다시 시도해주세요.");
    }
  };

  // 구매한 아이템 목록 가져오기 (목업 데이터 사용)
  const fetchPurchasedItems = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // // 목업 데이터 사용 (처음 5개 아이템을 구매한 것으로 가정)
      // const mockAssets = await fetchAssets();
      // const purchasedMockData = mockAssets.slice(0, 5).map((asset): PurchasedItem => ({
      //   id: asset.id,
      //   name: asset.name,
      //   price: asset.price.toString(),
      //   sellerName: asset.creator,
      //   modelFileUrl: asset.glbPath,
      //   purchasedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(), // 최근 7일 내 구매
      // }));

      // setPurchasedItems(purchasedMockData);

      // 실제 API 호출 (주석 처리)
      const response = await marketInventoryApi.getMarketInventory();
      console.log("마켓인벤토리 목록 조회", response);
      if (response.success && Array.isArray(response.result)) {
        // 백엔드 응답을 프론트엔드 형식으로 변환
        const itemsWithFullUrl = response.result.map(
          (item: PurchasedItemResponse) => {
            // URL이 이미 http/https로 시작하는 완전한 URL인지 확인
            const fullUrl = item.modelFileUrl
              ? item.modelFileUrl.startsWith('http')
                ? item.modelFileUrl // 이미 완전한 URL
                : `${import.meta.env.VITE_FILE_BASE_URL}/${item.modelFileUrl}` // 상대 경로인 경우만 base URL 추가
              : "";
            return {
              id: item.id,
              name: item.itemName,
              price: item.price,
              sellerName: item.sellerName,
              modelFileUrl: fullUrl,
              purchasedAt: item.purchasedAt,
            };
          }
        );
        setPurchasedItems(itemsWithFullUrl);
      } else {
        console.warn("Invalid API response:", response);
        setPurchasedItems([]);
      }
    } catch (error) {
      console.error("Failed to load purchased items:", error);
      setError("구매한 아이템 목록을 불러오는데 실패했습니다.");
      setPurchasedItems([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchasedItems();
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
              LOADING INVENTORY...
            </p>
          </div>
        ) : error ? (
          <div className="col-span-full text-center py-20">
            <p className="text-red-400 font-mono mb-4">{error}</p>
            <button
              onClick={fetchPurchasedItems}
              className="px-4 py-2 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300"
            >
              RETRY
            </button>
          </div>
        ) : purchasedItems.length === 0 ? (
          <div className="col-span-full text-center py-20">
            <p className="text-emerald-400/60 font-mono mb-4">
              아직 구매한 아이템이 없습니다
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-6 py-3 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300"
            >
              마켓으로 이동
            </button>
          </div>
        ) : (
          purchasedItems.map((item, index) => (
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
              onClick={() => navigate(`/market/item/${item.id}`)}
            >
              {/* GLB 뷰어 영역 */}
              <div className="h-48 bg-slate-900/60 relative overflow-hidden">
                <GLBViewer
                  glbUrl={item.modelFileUrl || ""}
                  width="100%"
                  height="100%"
                  autoRotate={hoveredItem === item.id}
                />
                {/* OWNED 뱃지 */}
                <div className="absolute top-3 right-3">
                  <span className="px-3 py-1 bg-emerald-600/80 text-emerald-100 font-mono text-xs rounded-full">
                    OWNED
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
                    by {item.sellerName}
                  </span>
                  <span className="text-emerald-400/60 font-mono text-xs">
                    {new Date(item.purchasedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-emerald-400/20">
                  <span className="text-emerald-400 font-mono text-xl font-bold">
                    {item.price} CTB
                  </span>
                  <button
                    onClick={(e) => handleDownload(item.id, e)}
                    className="px-3 py-1 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-xs transition-all duration-300 flex items-center gap-1"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    다운로드
                  </button>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </motion.div>
    </div>
  );
}
