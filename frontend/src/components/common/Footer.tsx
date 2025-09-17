import { motion } from "framer-motion";

export const Footer = () => {
  return (
    <motion.footer
      className="relative z-20 bg-slate-800/60 backdrop-blur-sm border-t border-emerald-400/30 mt-auto"
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between space-y-4 md:space-y-0">
          {/* 왼쪽: 회사 정보 */}
          <div className="flex items-center space-x-4">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <div className="text-emerald-400 font-mono text-sm">
              GENESIS LABORATORY SYSTEMS
            </div>
            <div className="text-emerald-300/60 font-mono text-xs hidden md:block">
              EST. 2024
            </div>
          </div>

          {/* 중앙: 시스템 정보 */}
          <div className="flex items-center space-x-6 text-xs font-mono text-emerald-300/60">
            <div className="flex items-center space-x-2">
              <span>BUILD:</span>
              <span className="text-emerald-400">v2.1.0-alpha</span>
            </div>
            <div className="flex items-center space-x-2">
              <span>PROTOCOL:</span>
              <span className="text-cyan-400">GENESIS-X</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
              <span>SECURE</span>
            </div>
          </div>

          {/* 오른쪽: 저작권 */}
          <div className="text-emerald-300/60 font-mono text-xs text-center md:text-right">
            <div>© 2024 Genesis Lab. All rights reserved.</div>
            <div className="mt-1">Authorized Personnel Only</div>
          </div>
        </div>

        {/* 하단 구분선과 추가 정보 */}
        <div className="mt-4 pt-4 border-t border-emerald-400/20">
          <div className="flex flex-col md:flex-row items-center justify-between text-xs font-mono text-emerald-300/40">
            <div className="flex items-center space-x-4">
              <span>CLEARANCE LEVEL: ALPHA</span>
              <span>•</span>
              <span>BIOMETRIC ACCESS: ENABLED</span>
              <span>•</span>
              <span className="hidden md:inline">QUANTUM ENCRYPTION: ACTIVE</span>
            </div>
            <div className="mt-2 md:mt-0">
              <span>Last System Check: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
      </div>
    </motion.footer>
  );
};