import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import Header from "../../components/common/Header";
import { itemApi } from "../../api/itemApi";

// interface ItemRegisterForm {
//   name: string;
//   explanation: string;
//   sellerId: number;
//   price: number;
//   modelFileUrl: string;
// }

export default function ItemRegisterPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    explanation: "",
    price: 0,
  });
  const [glbFile, setGlbFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "price" ? Number(value) : value,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith(".glb")) {
        setError("GLB 파일만 업로드 가능합니다.");
        return;
      }
      setGlbFile(file);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.name ||
      !formData.explanation ||
      !glbFile ||
      formData.price <= 0
    ) {
      setError("모든 필수 항목을 올바르게 입력해주세요.");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // FormData 생성
      const submitData = new FormData();
      submitData.append("name", formData.name);
      submitData.append("explanation", formData.explanation);
      submitData.append("price", formData.price.toString());
      submitData.append("file", glbFile);

      const response = await itemApi.registerItem(submitData);

      if (response && response.success) {
        navigate("/");
      } else {
        throw new Error("상품 등록에 실패했습니다.");
      }
    } catch (error) {
      console.error("Item registration failed:", error);
      setError("상품 등록에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 relative overflow-hidden">
      <Header />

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
        <div className="max-w-2xl mx-auto">
          <motion.div
            className="text-center mb-8"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl font-mono font-bold text-emerald-400 mb-2">
              REGISTER ITEM
            </h1>
            <p className="text-emerald-400/60 font-mono">
              Upload your 3D asset to the marketplace
            </p>
          </motion.div>

          <motion.div
            className="bg-slate-800/60 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-8 shadow-2xl"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  ITEM NAME *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono text-sm focus:border-emerald-400 focus:outline-none transition-colors"
                  placeholder="Enter item name..."
                  required
                />
              </div>

              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  DESCRIPTION *
                </label>
                <textarea
                  name="explanation"
                  value={formData.explanation}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono text-sm focus:border-emerald-400 focus:outline-none transition-colors resize-none"
                  placeholder="Describe your 3D asset..."
                  required
                />
              </div>

              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  PRICE (CTB) *
                </label>
                <input
                  type="number"
                  name="price"
                  value={formData.price || ""}
                  onChange={handleInputChange}
                  min="1"
                  className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono text-sm focus:border-emerald-400 focus:outline-none transition-colors"
                  placeholder="Enter price in CTB..."
                  required
                />
              </div>

              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  GLB FILE *
                </label>
                <div className="relative">
                  <input
                    type="file"
                    accept=".glb"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    required
                  />
                  <div className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono text-sm focus:border-emerald-400 transition-colors cursor-pointer hover:border-emerald-400/60">
                    {glbFile ? (
                      <span className="text-emerald-400">
                        📁 {glbFile.name}
                      </span>
                    ) : (
                      <span className="text-emerald-400/60">
                        📁 GLB 파일을 선택하세요...
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <motion.div
                  className="bg-red-900/20 border border-red-400/40 rounded-lg p-4"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <p className="text-red-400 font-mono text-sm">{error}</p>
                </motion.div>
              )}

              <div className="flex gap-4 pt-6">
                <motion.button
                  type="button"
                  onClick={() => navigate("/")}
                  className="flex-1 py-3 bg-slate-700/60 border border-slate-500/60 hover:border-slate-400 rounded-lg text-slate-400 font-mono text-sm transition-all duration-300"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  CANCEL
                </motion.button>

                <motion.button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 py-3 bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg text-emerald-400 font-mono text-sm transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={{ scale: isLoading ? 1 : 1.02 }}
                  whileTap={{ scale: isLoading ? 1 : 0.98 }}
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center">
                      <motion.div
                        className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full mr-2"
                        animate={{ rotate: 360 }}
                        transition={{
                          duration: 1,
                          repeat: Infinity,
                          ease: "linear",
                        }}
                      />
                      UPLOADING...
                    </span>
                  ) : (
                    "REGISTER ITEM"
                  )}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      </div>

      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 10 }).map((_, i) => (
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
