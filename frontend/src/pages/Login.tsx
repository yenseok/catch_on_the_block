import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Header from "../components/common/Header";
import { mockLogin, mockMetaMaskLogin } from "../utils/mockAuth";

declare global {
  interface Window {
    ethereum?: any;
  }
}

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await mockLogin({ username, password });

      if (result.success) {
        alert(`✅ Welcome, ${result.user?.username}!`);
        navigate("/");
      } else {
        alert(`❌ ${result.message}`);
      }
    } catch (error) {
      alert("❌ Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleMetaMaskLogin = async () => {
    if (!window.ethereum) {
      alert("Please install MetaMask!");
      return;
    }

    try {
      setIsLoading(true);

      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      const walletAddress = accounts[0];
      const result = await mockMetaMaskLogin(walletAddress);

      if (result.success) {
        alert(`✅ Welcome, ${result.user?.username}!`);
        navigate("/");
      } else {
        alert(`❌ ${result.message}`);
      }
    } catch (error) {
      alert("❌ MetaMask login failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 relative overflow-hidden">
      <Header />

      {/* 실험실 배경 효과 */}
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
        <div className="absolute top-32 left-20 w-96 h-96 border border-emerald-400/30 rounded-full animate-pulse"></div>
        <div className="absolute bottom-20 right-20 w-64 h-64 border border-cyan-400/30 rounded-full animate-pulse delay-500"></div>

        {/* 수직 라인들 */}
        <div className="absolute left-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-emerald-400/20 to-transparent"></div>
        <div className="absolute right-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent"></div>
      </div>

      <div className="flex items-center justify-center min-h-[calc(100vh-108px)]" style={{ paddingTop: "108px" }}>
        {/* 로그인 폼 */}
        <motion.div
          className="relative z-10 w-full max-w-md"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 1, type: "spring" }}
        >
          <div className="bg-slate-800/80 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-8 shadow-2xl">
            {/* 중앙 보안 아이콘 */}
            <motion.div
              className="text-center mb-8"
              initial={{ rotateY: 0 }}
              animate={{ rotateY: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            >
              <div className="text-6xl text-emerald-400 mb-4">🔐</div>
              <h2 className="text-emerald-400 font-mono text-xl font-bold">
                SECURE ACCESS PORTAL
              </h2>
              <div className="text-emerald-300/60 font-mono text-sm mt-2">
                Biometric scan required
              </div>
            </motion.div>

            <form onSubmit={handleLogin} className="space-y-6">
              {/* 사용자명 입력 */}
              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  IDENTIFICATION CODE
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono placeholder-emerald-400/40 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all"
                    placeholder="Enter your ID..."
                    required
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* 비밀번호 입력 */}
              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  SECURITY PASSPHRASE
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono placeholder-emerald-400/40 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all"
                    placeholder="Enter passphrase..."
                    required
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* 로그인 버튼 */}
              <motion.button
                type="submit"
                disabled={isLoading}
                className="w-full bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg py-3 text-emerald-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <motion.div
                      className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    />
                    <span>AUTHENTICATING...</span>
                  </div>
                ) : (
                  "INITIATE ACCESS SEQUENCE"
                )}

                {/* 버튼 글로우 효과 */}
                <motion.div
                  className="absolute inset-0 bg-emerald-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />
              </motion.button>
            </form>

            {/* 회원가입 버튼 */}
            <div className="mt-6">
              <motion.button
                type="button"
                onClick={() => navigate("/signup")}
                className="w-full bg-cyan-600/20 border border-cyan-400/60 hover:border-cyan-400 hover:bg-cyan-600/30 rounded-lg py-3 text-cyan-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                CREATE NEW ACCOUNT
                <motion.div
                  className="absolute inset-0 bg-cyan-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />
              </motion.button>
            </div>

            {/* 하단 보안 정보 */}
            <div className="mt-8 pt-6 border-t border-emerald-400/20">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-emerald-300/60 font-mono text-xs mb-1">
                    ENCRYPTION
                  </div>
                  <div className="text-emerald-400 font-mono text-sm font-bold">
                    AES-256
                  </div>
                </div>
                <div>
                  <div className="text-emerald-300/60 font-mono text-xs mb-1">
                    PROTOCOL
                  </div>
                  <div className="text-emerald-400 font-mono text-sm font-bold">
                    TLS 1.3
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 스캔 라인 효과 */}
          <motion.div
            className="absolute inset-0 border border-emerald-400/30 rounded-xl pointer-events-none"
            animate={{
              boxShadow: [
                "0 0 0 0 rgba(34, 197, 94, 0.2)",
                "0 0 0 10px rgba(34, 197, 94, 0)",
                "0 0 0 0 rgba(34, 197, 94, 0)"
              ]
            }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </motion.div>
      </div>
    </div>
  );
}