import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";

export const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <motion.header
      className="relative z-20 bg-slate-800/80 backdrop-blur-sm border-b border-emerald-400/30"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* 로고 섹션 */}
          <motion.div
            className="flex items-center space-x-4 cursor-pointer"
            onClick={() => navigate("/")}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <div className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse"></div>
            <h1 className="text-emerald-400 text-2xl font-mono tracking-wider font-bold">
              GENESIS LAB
            </h1>
            <div className="text-emerald-300/60 text-sm font-mono hidden md:block">
              v2.1.0
            </div>
          </motion.div>

          {/* 네비게이션 */}
          <nav className="flex items-center space-x-6">
            <motion.button
              onClick={() => navigate("/")}
              className={`px-4 py-2 rounded-lg font-mono text-sm transition-all duration-200 ${
                isActive("/")
                  ? "bg-emerald-400/20 text-emerald-400 border border-emerald-400/50"
                  : "text-emerald-300/80 hover:text-emerald-400 hover:bg-emerald-400/10"
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex items-center space-x-2">
                <div className={`w-1.5 h-1.5 rounded-full ${
                  isActive("/") ? "bg-emerald-400" : "bg-emerald-300/60"
                }`}></div>
                <span>HOME</span>
              </div>
            </motion.button>

            <motion.button
              onClick={() => navigate("/fusion")}
              className={`px-4 py-2 rounded-lg font-mono text-sm transition-all duration-200 ${
                isActive("/fusion")
                  ? "bg-emerald-400/20 text-emerald-400 border border-emerald-400/50"
                  : "text-emerald-300/80 hover:text-emerald-400 hover:bg-emerald-400/10"
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex items-center space-x-2">
                <div className={`w-1.5 h-1.5 rounded-full ${
                  isActive("/fusion") ? "bg-emerald-400" : "bg-emerald-300/60"
                }`}></div>
                <span>FUSION LAB</span>
              </div>
            </motion.button>

            <motion.button
              onClick={() => navigate("/inventory")}
              className={`px-4 py-2 rounded-lg font-mono text-sm transition-all duration-200 ${
                isActive("/inventory")
                  ? "bg-emerald-400/20 text-emerald-400 border border-emerald-400/50"
                  : "text-emerald-300/80 hover:text-emerald-400 hover:bg-emerald-400/10"
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="flex items-center space-x-2">
                <div className={`w-1.5 h-1.5 rounded-full ${
                  isActive("/inventory") ? "bg-emerald-400" : "bg-emerald-300/60"
                }`}></div>
                <span>INVENTORY</span>
              </div>
            </motion.button>
          </nav>

          {/* 상태 표시 */}
          <div className="flex items-center space-x-3 text-emerald-300/60 text-sm font-mono">
            <div className="hidden md:flex items-center space-x-2">
              <span>STATUS:</span>
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span>ONLINE</span>
            </div>
          </div>
        </div>
      </div>
    </motion.header>
  );
};