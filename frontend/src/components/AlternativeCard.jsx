import React from "react";
import { motion } from "framer-motion";
import { Star, ChevronRight } from "lucide-react";

function AlternativeCard({ alternative, index, onPreview }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      whileHover={{ scale: 1.05, rotate: 1 }}
      className="relative bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-lg rounded-2xl shadow-lg border border-white/20 overflow-hidden cursor-pointer hover:shadow-indigo-500/40"
      onClick={() => onPreview(alternative)}
    >
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <h4 className="font-bold text-white flex items-center gap-2">
            <Star className="w-4 h-4 text-yellow-400" />
            {alternative.label}
          </h4>
          <span className="text-xs font-semibold bg-indigo-500/20 text-indigo-200 px-2 py-1 rounded-full">
            Score: {alternative.utility}
          </span>
        </div>

        {alternative.explanation && (
          <p className="text-sm text-gray-300 mb-3">{alternative.explanation}</p>
        )}

        {alternative.metrics && (
          <div className="grid grid-cols-3 gap-2 text-center">
            {Object.entries({
              Distance: `${alternative.metrics.distance_m}m`,
              Turns: alternative.metrics.turns,
              Access: Math.round(alternative.metrics.accessibility_score || 0),
            }).map(([key, val], i) => (
              <div
                key={i}
                className="bg-white/10 rounded-lg p-2 border border-white/10 hover:bg-white/20 transition-all"
              >
                <div className="text-xs text-gray-300">{key}</div>
                <div className="font-bold text-white text-sm">{val}</div>
              </div>
            ))}
          </div>
        )}

        <motion.button
          whileHover={{ scale: 1.05 }}
          className="mt-4 w-full py-2 bg-indigo-500/20 hover:bg-indigo-500/40 text-indigo-200 font-medium rounded-lg transition-all flex items-center justify-center gap-2"
        >
          <ChevronRight className="w-4 h-4" />
          View Details
        </motion.button>
      </div>
    </motion.div>
  );
}

export default AlternativeCard;
