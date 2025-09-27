import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Header from "../components/common/Header";
import { authApi } from "../api/authApi";

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");   // ✅ username
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;

    setIsLoading(true);
    try {
      const res = await authApi.login(username, password); // ✅ username 전송
      if (res?.success) {
        const user = res.result;
        alert(`✅ Welcome, ${user.username}!`);
        navigate("/");
      } else {
        alert(`❌ ${res?.message || "Login failed"}`);
      }
    } catch (err: any) {
      alert(`❌ ${err?.message ?? "Login failed. Please try again."}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-900 relative overflow-hidden">
      <Header />

      {/* 배경 효과 */}
      <div className="absolute inset-0 opacity-20">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(34, 197, 94, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(34, 197, 94, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: "50px 50px",
          }}
        />
        <div className="absolute top-32 left-20 w-96 h-96 border border-emerald-400/30 rounded-full animate-pulse" />
        <div className="absolute bottom-20 right-20 w-64 h-64 border border-cyan-400/30 rounded-full animate-pulse delay-500" />
        <div className="absolute left-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-emerald-400/20 to-transparent" />
        <div className="absolute right-1/4 top-0 w-px h-full bg-gradient-to-b from-transparent via-cyan-400/20 to-transparent" />
      </div>

      <div className="flex items-center justify-center min-h-[calc(100vh-108px)]" style={{ paddingTop: "108px" }}>
        <motion.div
          className="relative z-10 w-full max-w-md"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3, duration: 1, type: "spring" }}
        >
          <div className="bg-slate-800/80 backdrop-blur-sm border border-emerald-400/40 rounded-xl p-8 shadow-2xl">
            <motion.div
              className="text-center mb-8"
              initial={{ rotateY: 0 }}
              animate={{ rotateY: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            >
              <div className="text-6xl text-emerald-400 mb-4">🔐</div>
              <h2 className="text-emerald-400 font-mono text-xl font-bold">SECURE ACCESS PORTAL</h2>
              <div className="text-emerald-300/60 font-mono text-sm mt-2">Biometric scan required</div>
            </motion.div>

            <form onSubmit={handleLogin} className="space-y-6">
              {/* ✅ USERNAME */}
              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  USERNAME
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono placeholder-emerald-400/40 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all"
                    placeholder="enter your username"
                    required
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                  </div>
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="block text-emerald-400 font-mono text-sm mb-2">
                  PASSWORD
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-900/60 border border-emerald-400/40 rounded-lg px-4 py-3 text-emerald-400 font-mono placeholder-emerald-400/40 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400/20 transition-all"
                    placeholder="enter password..."
                    required
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse" />
                  </div>
                </div>
              </div>

              <motion.button
                type="submit"
                disabled={isLoading}
                className="w-full bg-emerald-600/20 border border-emerald-400/60 hover:border-emerald-400 hover:bg-emerald-600/30 rounded-lg py-3 text-emerald-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isLoading ? "AUTHENTICATING..." : "INITIATE ACCESS SEQUENCE"}
              </motion.button>
            </form>

            {/* ✅ 회원가입 버튼 */}
            <div className="mt-6">
              <motion.button
                type="button"
                onClick={() => navigate("/signup")}
                className="w-full bg-cyan-600/20 border border-cyan-400/60 hover:border-cyan-400 hover:bg-cyan-600/30 rounded-lg py-3 text-cyan-400 font-mono font-bold transition-all duration-300 relative overflow-hidden group"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                CREATE NEW ACCOUNT
                <motion.div className="absolute inset-0 bg-cyan-400/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </motion.button>
            </div>
          </div>

          <motion.div
            className="absolute inset-0 border border-emerald-400/30 rounded-xl pointer-events-none"
            animate={{
              boxShadow: [
                "0 0 0 0 rgba(34, 197, 94, 0.2)",
                "0 0 0 10px rgba(34, 197, 94, 0)",
                "0 0 0 0 rgba(34, 197, 94, 0)",
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </motion.div>
      </div>
    </div>
  );
}
