import React from "react";
import { motion } from "framer-motion";
import { MapPin, CheckCircle, Navigation, Volume2, AlertCircle } from "lucide-react";

function StepCard({ step, index, total, onSpeak }) {
  const isStart = step.action === 'start';
  const isEnd = step.action === 'arrive';
  const hasWarnings = step.warnings && step.warnings.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -25 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05, type: "spring", stiffness: 120 }}
      whileHover={{ scale: 1.02 }}
      className="relative"
    >
      {index < total - 1 && (
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: "100%" }}
          transition={{ delay: index * 0.1 }}
          className="absolute left-6 top-12 w-0.5 bg-gradient-to-b from-indigo-400 to-purple-400"
        ></motion.div>
      )}

      <div className="flex gap-4 items-start">
        <motion.div
          whileHover={{ rotate: 10 }}
          className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-white shadow-lg z-10 ${
            isStart ? 'bg-green-500' : isEnd ? 'bg-purple-500' : 'bg-indigo-500'
          }`}
        >
          {isStart ? <MapPin className="w-6 h-6" /> : isEnd ? <CheckCircle className="w-6 h-6" /> : index}
        </motion.div>

        <div className="flex-1 pb-6">
          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 hover:shadow-indigo-500/30 hover:translate-x-1 transition-all">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h4 className="font-semibold text-white flex-1">{step.description}</h4>
              {step.description && (
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => onSpeak(step.description)}
                  className="p-2 hover:bg-indigo-500/30 rounded-lg transition-colors flex-shrink-0"
                >
                  <Volume2 className="w-4 h-4 text-indigo-300" />
                </motion.button>
              )}
            </div>

            {step.details && (
              <p className="text-sm text-gray-300 mb-2">{step.details}</p>
            )}

            {step.distance > 0 && (
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Navigation className="w-3 h-3" />
                <span>{step.distance}m</span>
                {step.cumulative_distance && (
                  <span className="text-gray-500">• Total: {step.cumulative_distance}m</span>
                )}
              </div>
            )}

            {hasWarnings && (
              <div className="mt-2 space-y-1">
                {step.warnings.map((warning, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-2 text-xs text-amber-600 bg-amber-100/20 px-2 py-1 rounded-lg border border-amber-300/20"
                  >
                    <AlertCircle className="w-3 h-3" />
                    <span>{warning}</span>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default StepCard;
