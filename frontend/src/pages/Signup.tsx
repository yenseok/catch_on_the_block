import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Header from "../components/common/Header";
import { mockSignup } from "../utils/mockAuth";

declare global {
  interface Window {
    ethereum?: any;
  }
}

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [walletAddress, setWalletAddress] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<"wallet" | "form">("wallet");

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("Please install MetaMask!");
      return;
    }

    try {
      setIsLoading(true);

      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      const address = accounts[0];
      setWalletAddress(address);
      setStep("form");

    } catch (error) {
      console.error("MetaMask connection failed:", error);
      alert("Failed to connect MetaMask");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    if (!walletAddress) {
      alert("Please connect MetaMask first!");
      return;
    }

    setIsLoading(true);

    try {
      const result = await mockSignup({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        walletAddress,
      });

      if (result.success) {
        alert("✅ Account created successfully!");
        navigate("/login");
      } else {
        alert(`❌ ${result.message}`);
      }
    } catch (error) {
      alert("❌ Signup failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-cyan-900 relative overflow-hidden">
      <Header />

      {/* 실험실 배경 효과 */}
      <div className="absolute inset-0 opacity-20">
        {/* 격자 패턴 */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
            linear-gradient(rgba(34, 211, 238, 0.1) 1px, transparent 1px),
            linear-gradient(90deg, rgba(34, 211, 238, 0.1) 1px, transparent 1px)
          `,
            backgroundSize: "50px 50px",
          }}
        ></div>

        {/* 원형 스캔 라인 */}
        <div className="absolute top-32 right-20 w-96 h-96 border border-cyan-400/30 rounded-full animate-pulse"></div>
        <div className="absolute bottom-20 left-20 w-64 h-64 border border-emerald-400/30 rounded-full animate-pulse delay-500"></div>

        {/* 수직 라인들 */}
        <div className="absolute left-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent"></div>
        <div className="absolute right-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-emerald-400/20 to-transparent"></div>
      </div>

      <div className="flex items-center justify-center min-h-[calc(100vh-108px)]" style={{ paddingTop: "108px" }}>
        {/* 회원가입 폼 */}
        <motion.div
          className="relative z-10 w-full max-w-md"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 1, type: "spring" }}
        >
          <div className="bg-slate-800/80 backdrop-blur-sm border border-cyan-400/40 rounded-xl p-8 shadow-2xl">
            {/* 중앙 보안 아이콘 */}
            <motion.div
              className="text-center mb-8"
              initial={{ rotateY: 0 }}
              animate={{ rotateY: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            >
              <div className="text-6xl text-cyan-400 mb-4">
                {step === "wallet" ? "🦊" : "🔐"}
              </div>
              <h2 className="text-cyan-400 font-mono text-xl font-bold">
                {step === "wallet" ? "CONNECT WALLET" : "NEW ACCOUNT REGISTRATION"}
              </h2>
              <div className="text-cyan-300/60 font-mono text-sm mt-2">
                {step === "wallet"
                  ? "Connect MetaMask to continue"
                  : "Initialize security credentials"}
              </div>
            </motion.div>

            {/* Step 1: MetaMask 연결 */}
            {step === "wallet" && (
              <div className="space-y-6">
                <motion.button
                  type="button"
                  onClick={connectWallet}
                  disabled={isLoading}
                  className="w-full bg-orange-600/20 border border-orange-400/60 hover:border-orange-400 hover:bg-orange-600/30 rounded-lg py-4 text-orange-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center space-x-2">
                      <motion.div
                        className="w-4 h-4 border-2 border-orange-400 border-t-transparent rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      />
                      <span>CONNECTING...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center space-x-3">
                      <span className="text-2xl">🦊</span>
                      <span>CONNECT METAMASK</span>
                    </div>
                  )}
                  <motion.div
                    className="absolute inset-0 bg-orange-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                </motion.button>

                <div className="text-center">
                  <p className="text-cyan-300/60 font-mono text-sm">
                    Don't have MetaMask?
                  </p>
                  <a
                    href="https://metamask.io/download/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyan-400 font-mono text-sm underline hover:text-cyan-300 transition-colors"
                  >
                    Install MetaMask
                  </a>
                </div>

                <motion.button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="w-full bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg py-3 text-emerald-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  BACK TO LOGIN
                  <motion.div
                    className="absolute inset-0 bg-emerald-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                </motion.button>
              </div>
            )}

            {/* Step 2: 회원 정보 입력 */}
            {step === "form" && (
              <>
                {/* 연결된 지갑 주소 표시 */}
                <div className="mb-6 p-4 bg-emerald-600/10 border border-emerald-400/30 rounded-lg">
                  <div className="text-emerald-300/60 font-mono text-xs mb-1">
                    CONNECTED WALLET
                  </div>
                  <div className="text-emerald-400 font-mono text-sm break-all">
                    {walletAddress}
                  </div>
                </div>

                <form onSubmit={handleSignup} className="space-y-5">
              {/* 사용자명 입력 */}
              <div>
                <label className="block text-cyan-400 font-mono text-sm mb-2">
                  USERNAME
                </label>
                <div className="relative">
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    className="w-full bg-slate-900/60 border border-cyan-400/40 rounded-lg px-4 py-3 text-cyan-400 font-mono placeholder-cyan-400/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                    placeholder="Enter username..."
                    required
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* 이메일 입력 */}
              <div>
                <label className="block text-cyan-400 font-mono text-sm mb-2">
                  EMAIL ADDRESS
                </label>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full bg-slate-900/60 border border-cyan-400/40 rounded-lg px-4 py-3 text-cyan-400 font-mono placeholder-cyan-400/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                    placeholder="Enter email..."
                    required
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* 비밀번호 입력 */}
              <div>
                <label className="block text-cyan-400 font-mono text-sm mb-2">
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full bg-slate-900/60 border border-cyan-400/40 rounded-lg px-4 py-3 text-cyan-400 font-mono placeholder-cyan-400/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                    placeholder="Enter password..."
                    required
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* 비밀번호 확인 */}
              <div>
                <label className="block text-cyan-400 font-mono text-sm mb-2">
                  CONFIRM PASSWORD
                </label>
                <div className="relative">
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full bg-slate-900/60 border border-cyan-400/40 rounded-lg px-4 py-3 text-cyan-400 font-mono placeholder-cyan-400/40 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-all"
                    placeholder="Confirm password..."
                    required
                  />
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
              </div>

              {/* 회원가입 버튼 */}
              <motion.button
                type="submit"
                disabled={isLoading}
                className="w-full bg-cyan-600/20 border border-cyan-400/60 hover:border-cyan-400 hover:bg-cyan-600/30 rounded-lg py-3 text-cyan-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <motion.div
                      className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    />
                    <span>REGISTERING...</span>
                  </div>
                ) : (
                  "CREATE ACCOUNT"
                )}

                {/* 버튼 글로우 효과 */}
                <motion.div
                  className="absolute inset-0 bg-cyan-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                />
              </motion.button>

              {/* 로그인 페이지로 이동 */}
              <div className="mt-6">
                <motion.button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="w-full bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg py-3 text-emerald-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  BACK TO LOGIN
                  <motion.div
                    className="absolute inset-0 bg-emerald-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                </motion.button>
              </div>
            </form>
          </>
        )}

            {/* 하단 보안 정보 */}
            <div className="mt-8 pt-6 border-t border-cyan-400/20">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-cyan-300/60 font-mono text-xs mb-1">
                    SECURITY LEVEL
                  </div>
                  <div className="text-cyan-400 font-mono text-sm font-bold">
                    MAXIMUM
                  </div>
                </div>
                <div>
                  <div className="text-cyan-300/60 font-mono text-xs mb-1">
                    VERIFICATION
                  </div>
                  <div className="text-cyan-400 font-mono text-sm font-bold">
                    2-FACTOR
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 스캔 라인 효과 */}
          <motion.div
            className="absolute inset-0 border border-cyan-400/30 rounded-xl pointer-events-none"
            animate={{
              boxShadow: [
                "0 0 0 0 rgba(34, 211, 238, 0.2)",
                "0 0 0 10px rgba(34, 211, 238, 0)",
                "0 0 0 0 rgba(34, 211, 238, 0)"
              ]
            }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </motion.div>
      </div>
    </div>
  );
}