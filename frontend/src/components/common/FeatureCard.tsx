import { motion } from "framer-motion";

type ColorTheme = 'emerald' | 'cyan' | 'purple';

interface FeatureCardProps {
  title: string;
  description: string;
  icon: string;
  features: string[];
  buttonText: string;
  colorTheme: ColorTheme;
  onClick: () => void;
  delay?: number;
}

const colorConfig = {
  emerald: {
    border: 'border-emerald-400/30 hover:border-emerald-400/60',
    iconBg: 'from-emerald-400 to-cyan-400',
    title: 'text-emerald-400',
    description: 'text-emerald-300/80',
    featureText: 'text-emerald-300/60',
    featureDot: 'bg-emerald-400',
    button: 'from-emerald-600 to-cyan-600 border-emerald-400/50 shadow-emerald-400/20',
    buttonDot: 'bg-emerald-300',
    shadowHover: 'rgba(34, 197, 94, 0.3)',
    shadowAnimate: [
      '0 0 0px rgba(34, 197, 94, 0)',
      '0 0 30px rgba(34, 197, 94, 0.4)',
      '0 0 0px rgba(34, 197, 94, 0)',
    ],
  },
  cyan: {
    border: 'border-cyan-400/30 hover:border-cyan-400/60',
    iconBg: 'from-cyan-400 to-blue-400',
    title: 'text-cyan-400',
    description: 'text-cyan-300/80',
    featureText: 'text-cyan-300/60',
    featureDot: 'bg-cyan-400',
    button: 'from-cyan-600 to-blue-600 border-cyan-400/50 hover:from-cyan-500 hover:to-blue-500',
    buttonDot: 'bg-cyan-300',
    shadowHover: 'rgba(6, 182, 212, 0.3)',
    shadowAnimate: null,
  },
  purple: {
    border: 'border-purple-400/30 hover:border-purple-400/60',
    iconBg: 'from-purple-400 to-pink-400',
    title: 'text-purple-400',
    description: 'text-purple-300/80',
    featureText: 'text-purple-300/60',
    featureDot: 'bg-purple-400',
    button: 'from-purple-600 to-pink-600 border-purple-400/50 hover:from-purple-500 hover:to-pink-500',
    buttonDot: 'bg-purple-300',
    shadowHover: 'rgba(147, 51, 234, 0.3)',
    shadowAnimate: null,
  },
};

export const FeatureCard = ({
  title,
  description,
  icon,
  features,
  buttonText,
  colorTheme,
  onClick,
  delay = 0,
}: FeatureCardProps) => {
  const colors = colorConfig[colorTheme];

  return (
    <motion.div
      className={`bg-slate-800/40 backdrop-blur-sm rounded-2xl border p-8 transition-all duration-300 h-full flex flex-col ${colors.border}`}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.8 }}
      whileHover={{ scale: 1.02, y: -5 }}
    >
      {/* 상단 섹션 */}
      <div className="text-center mb-6">
        <div className={`w-16 h-16 bg-gradient-to-r ${colors.iconBg} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
          <div className="text-2xl">{icon}</div>
        </div>
        <h3 className={`text-2xl font-mono font-bold mb-3 ${colors.title}`}>
          {title}
        </h3>
        <p className={`font-mono text-sm leading-relaxed ${colors.description}`}>
          {description}
        </p>
      </div>

      {/* 기능 목록 */}
      <div className="space-y-3 mb-6 flex-1">
        {features.map((feature, index) => (
          <div key={index} className={`flex items-center space-x-2 text-xs font-mono ${colors.featureText}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${colors.featureDot}`}></div>
            <span>{feature}</span>
          </div>
        ))}
      </div>

      {/* 버튼 - 항상 하단에 위치 */}
      <motion.button
        onClick={onClick}
        className={`w-full px-6 py-4 bg-gradient-to-r text-white rounded-xl font-mono text-lg border shadow-lg transition-all duration-200 ${colors.button}`}
        whileHover={{
          scale: 1.02,
          boxShadow: `0 20px 40px ${colors.shadowHover}`,
        }}
        whileTap={{ scale: 0.98 }}
        animate={colors.shadowAnimate ? {
          boxShadow: colors.shadowAnimate,
        } : {}}
        transition={colors.shadowAnimate ? {
          boxShadow: {
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          },
        } : {}}
      >
        <div className="flex items-center justify-center space-x-3">
          <div className={`w-3 h-3 rounded-full ${colors.buttonDot} ${colorTheme === 'emerald' || colorTheme === 'purple' ? 'animate-pulse' : ''}`}></div>
          <span>{buttonText}</span>
        </div>
      </motion.button>
    </motion.div>
  );
};