import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../../components/common/Header";
import { MarketGLBViewer } from "../../utils/MarketGLBViewer";
import { itemApi } from "../../api/itemApi";
import { purchaseApi } from "../../api/purchaseApi";
import { authApi } from "../../api/authApi";

interface ItemDetail {
  id: number;
  name: string;
  explanation: string;
  price: string;
  available: boolean;
  sellerId: number;
  sellerName: string;
  registeredAt: string;
  salesCount: number;
  modelFileUrl: string;
}

export default function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    loadItemDetail();
    loadCurrentUser();
  }, [id]);

  const loadCurrentUser = async () => {
    try {
      const user = await authApi.getCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      console.error("Failed to load current user:", error);
      setCurrentUser(null);
    }
  };

  const loadItemDetail = async () => {
    if (!id) {
      setError("Invalid item ID");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await itemApi.getItemById(Number(id));

      if (response?.result) {
        const itemData = response.result;
        // URL이 이미 http/https로 시작하는 완전한 URL인지 확인
        // console.log(
        //   "🔍 ItemDetailPage - 원본 modelFileUrl:",
        //   itemData.modelFileUrl
        // );
        const fullUrl = itemData.modelFileUrl
          ? itemData.modelFileUrl.startsWith("http")
            ? itemData.modelFileUrl // 이미 완전한 URL
            : `${import.meta.env.VITE_FILE_BASE_URL}/${itemData.modelFileUrl}` // 상대 경로인 경우만 base URL 추가
          : "";
        // console.log("🔍 ItemDetailPage - 변환된 fullUrl:", fullUrl);

        setItem({
          ...itemData,
          modelFileUrl: fullUrl,
        });
      } else {
        throw new Error("Item not found");
      }
    } catch (error) {
      console.error("Failed to load item:", error);
      setError("Failed to load item details");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!item) return;

    try {
      const data = await purchaseApi.purchaseItem(item.id);

      console.log("Purchase data:", data);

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
  };

  const handleDelete = async () => {
    if (
      !item ||
      !window.confirm("Are you sure you want to delete this item?")
    ) {
      return;
    }

    try {
      setIsDeleting(true);

      const response = await itemApi.deleteItem(item.id);

      if (response) {
        alert("Item deleted successfully!");
        navigate("/");
      } else {
        throw new Error("Delete failed");
      }
    } catch (error) {
      console.error("Failed to delete item:", error);
      alert("Failed to delete item. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const canDelete = item?.sellerId === currentUser?.id;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 flex items-center justify-center">
        <Header />
        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.div
            className="w-16 h-16 border-4 border-emerald-400 border-t-transparent rounded-full mx-auto mb-4"
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          />
          <p className="text-emerald-400 font-mono text-lg">LOADING ITEM...</p>
        </motion.div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 flex items-center justify-center">
        <Header />
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <p className="text-red-400 font-mono text-lg mb-4">
            {error || "Item not found"}
          </p>
          <motion.button
            onClick={() => navigate("/")}
            className="px-6 py-3 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            BACK TO HOME
          </motion.button>
        </motion.div>
      </div>
    );
  }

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
        <div className="max-w-6xl mx-auto">
          {/* 상품 상세 정보 */}
          <motion.div
            className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            {/* 좌측: 3D 모델 뷰어 */}
            <motion.div
              className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-6 shadow-2xl"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <div className="aspect-square bg-slate-900/60 rounded-lg overflow-hidden">
                <MarketGLBViewer
                  glbUrl={item.modelFileUrl || ""}
                  width="100%"
                  height="100%"
                  autoRotate={true}
                />
              </div>
            </motion.div>

            {/* 우측: 상품 정보 */}
            <motion.div
              className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-8 shadow-2xl"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
            >
              <div className="space-y-6">
                {/* 상품명 */}
                <div>
                  <h1 className="text-4xl font-mono font-bold text-emerald-400 mb-2">
                    {item.name}
                  </h1>
                  <div className="flex items-center space-x-4 text-emerald-400/60 font-mono text-sm">
                    <span>by {item.sellerName}</span>
                    <span>•</span>
                    <span>Sales: {item.salesCount}</span>
                  </div>
                </div>

                {/* 가격 */}
                <div className="bg-emerald-400/10 border border-emerald-400/30 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-400/60 font-mono text-sm">
                      Price
                    </span>
                    <span className="text-emerald-400 font-mono text-3xl font-bold">
                      {item.price} CTB
                    </span>
                  </div>
                </div>

                {/* 설명 */}
                <div>
                  <h3 className="text-emerald-400 font-mono text-lg font-bold mb-3">
                    DESCRIPTION
                  </h3>
                  <p className="text-emerald-400/80 font-mono text-sm leading-relaxed bg-slate-900/40 p-4 rounded-lg">
                    {item.explanation}
                  </p>
                </div>

                {/* 등록 정보 */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-900/40 p-3 rounded-lg">
                    <span className="text-emerald-400/60 font-mono text-xs block mb-1">
                      REGISTERED
                    </span>
                    <span className="text-emerald-400 font-mono text-sm">
                      {new Date(item.registeredAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="bg-slate-900/40 p-3 rounded-lg">
                    <span className="text-emerald-400/60 font-mono text-xs block mb-1">
                      STATUS
                    </span>
                    <span
                      className={`font-mono text-sm ${
                        item.available ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {item.available ? "AVAILABLE" : "SOLD OUT"}
                    </span>
                  </div>
                </div>

                {/* 버튼들 */}
                <div className="flex gap-4 pt-6">
                  <motion.button
                    onClick={() => navigate("/")}
                    className="flex-1 py-3 bg-slate-700/60 border border-slate-500/60 hover:border-slate-400 rounded-lg text-slate-400 font-mono text-sm transition-all duration-300"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    BACK TO HOME
                  </motion.button>

                  {item.available && (
                    <motion.button
                      onClick={handlePurchase}
                      className="flex-1 py-3 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      BUY NOW
                    </motion.button>
                  )}

                  {canDelete && (
                    <motion.button
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="flex-1 py-3 bg-red-600/20 border border-red-400/60 hover:border-red-400 hover:bg-red-600/30 rounded-lg text-red-400 font-mono text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      whileHover={{ scale: isDeleting ? 1 : 1.02 }}
                      whileTap={{ scale: isDeleting ? 1 : 0.98 }}
                    >
                      {isDeleting ? "DELETING..." : "DELETE"}
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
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
