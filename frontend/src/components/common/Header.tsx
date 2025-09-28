import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { authApi } from "../../api/authApi";
import { checkAuthAndNavigate } from "../../utils/authUtils";

interface HeaderProps {
  onGoHome?: () => void;
}

export default function Header({ onGoHome }: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);

  // useEffect(() => {
  //   const fetchUser = async () => {
  //     try {
  //       const user = await authApi.getCurrentUser();
  //       setCurrentUser(user);
  //     } catch (error) {
  //       // 로그인되지 않은 상태이므로 null로 설정
  //       setCurrentUser(null);
  //     }
  //   };

  //   // 로그인/회원가입 페이지가 아닐 때만 사용자 정보를 가져옴
  //   if (location.pathname !== '/login' && location.pathname !== '/register') {
  //     fetchUser();
  //   } else {
  //     setCurrentUser(null);
  //   }
  // }, [location.pathname]);

  const getStatusText = () => {
    switch (location.pathname) {
      case "/":
        return "COMMAND CENTER ACTIVE";
      case "/login":
        return "AUTHENTICATION MODE";
      case "/logout":
        return "SESSION TERMINATING";
      case "/fusion":
        return "FUSION LAB ONLINE";
      case "/inventory":
        return "INVENTORY SYSTEM";
      case "/marketplace":
        return "QUANTUM EXCHANGE";
      default:
        return "SYSTEM ONLINE";
    }
  };

  const getStatusColor = () => {
    switch (location.pathname) {
      case "/login":
      case "/logout":
        return "text-cyan-400";
      default:
        return "text-emerald-400";
    }
  };

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-50 bg-slate-800/90 backdrop-blur-sm border-b border-emerald-400/30"
      initial={{ y: -108 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
    >
      <div className="flex items-center h-[80px]">
        {/* 왼쪽 섹션 */}
        <motion.div
          className="w-[237px] h-full bg-slate-700/80 backdrop-blur-sm border-r border-emerald-400/20 flex items-center justify-center cursor-pointer group"
          onClick={() => (onGoHome ? onGoHome() : navigate("/"))}
          whileHover={{ backgroundColor: "rgba(51, 65, 85, 0.9)" }}
          transition={{ duration: 0.3 }}
        >
          <div className="text-center">
            <motion.div
              className="text-emerald-400 text-2xl mb-1"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              🧬
            </motion.div>
            <div className="text-emerald-400 font-mono text-sm font-bold tracking-wider">
              GENESIS
            </div>
            <div className="text-emerald-300/60 font-mono text-xs">SYSTEM</div>
          </div>
        </motion.div>

        {/* 중앙 섹션 */}
        <div className="flex-1 h-full bg-slate-600/60 backdrop-blur-sm flex items-center justify-between px-8">
          {/* 중앙 검색창 */}
          <div className="flex-1 max-w-md mx-6">
            <div className="relative">
              <motion.input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="SEARCH SYSTEM..."
                className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-2 pl-10 text-emerald-400 font-mono text-sm placeholder-emerald-400/40 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all"
                whileFocus={{ scale: 1.02 }}
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <motion.div
                  className="text-emerald-400/60 text-sm"
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  🔍
                </motion.div>
              </div>
              {searchQuery && (
                <motion.button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-emerald-400/60 hover:text-emerald-400 transition-colors"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  whileHover={{ scale: 1.1 }}
                >
                  ✕
                </motion.button>
              )}
            </div>
          </div>

          {/* 우측 네비게이션 */}
          <div className="flex items-center space-x-6">
            {/* 에셋 만들기 버튼 */}
            <motion.button
              className="flex items-center space-x-2 px-3 py-2 bg-green-600/20 border border-green-400/40 hover:border-green-400 hover:bg-green-600/30 rounded-lg transition-all duration-300 group"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => checkAuthAndNavigate(navigate, "/fusion")}
            >
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-green-400 font-mono text-sm group-hover:text-green-300 transition-colors">
                MAKE ASSET
              </span>
            </motion.button>
            {/* 마이페이지 버튼 */}
            <motion.button
              className="flex items-center space-x-2 px-3 py-2 bg-green-600/20 border border-green-400/40 hover:border-green-400 hover:bg-green-600/30 rounded-lg transition-all duration-300 group"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => checkAuthAndNavigate(navigate, "/mypage")}
            >
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-green-400 font-mono text-sm group-hover:text-green-300 transition-colors">
                MYPAGE
              </span>
            </motion.button>
          </div>
        </div>

        {/* 오른쪽 섹션 */}
        {currentUser ? (
          // 로그인 상태
          <motion.div
            className="w-[237px] h-full bg-slate-700/80 backdrop-blur-sm border-l border-emerald-400/20 flex items-center justify-center group relative"
            whileHover={{ backgroundColor: "rgba(51, 65, 85, 0.9)" }}
            transition={{ duration: 0.3 }}
          >
            <div className="text-center">
              <motion.div
                className="text-emerald-400 text-2xl mb-1"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                👤
              </motion.div>
              <div className="text-emerald-400 font-mono text-sm font-bold tracking-wider">
                {currentUser.username}
              </div>
              <div className="text-emerald-300/60 font-mono text-xs truncate max-w-[200px]">
                {currentUser.walletAddress
                  ? `${currentUser.walletAddress.slice(0, 6)}...${currentUser.walletAddress.slice(-4)}`
                  : "No Wallet"
                }
              </div>
            </div>

            {/* 로그아웃 버튼 */}
            <motion.button
              onClick={async () => {
                try {
                  await authApi.logout();
                  setCurrentUser(null);
                  navigate("/login");
                } catch (error) {
                  console.error("Logout failed:", error);
                }
              }}
              className="absolute top-2 right-2 text-red-400/60 hover:text-red-400 transition-colors text-xs"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              ✕
            </motion.button>
          </motion.div>
        ) : (
          // 로그인 안된 상태
          <motion.div
            className="w-[237px] h-full bg-slate-700/80 backdrop-blur-sm border-l border-emerald-400/20 flex items-center justify-center cursor-pointer group"
            onClick={() => navigate("/login")}
            whileHover={{ backgroundColor: "rgba(51, 65, 85, 0.9)" }}
            transition={{ duration: 0.3 }}
          >
            <div className="text-center">
              <motion.div
                className="text-cyan-400 text-2xl mb-1"
                animate={{ rotateY: [0, 360] }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              >
                🔐
              </motion.div>
              <div className="text-cyan-400 font-mono text-sm font-bold tracking-wider">
                ACCESS
              </div>
              <div className="text-cyan-300/60 font-mono text-xs">CONTROL</div>
            </div>
          </motion.div>
        )}
      </div>

      {/* 하단 스캔 라인 */}
      <motion.div
        className="absolute bottom-0 left-0 h-[2px] bg-gradient-to-r from-emerald-400/0 via-emerald-400 to-emerald-400/0"
        animate={{
          x: ["-100%", "100%"],
          opacity: [0, 1, 0],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: "easeInOut",
          repeatDelay: 2,
        }}
        style={{ width: "200px" }}
      />
    </motion.header>
  );
}
