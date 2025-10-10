import React from "react";
import { motion } from "framer-motion";
import { Clock } from "lucide-react";

function MetricCard({ label, value }) {
  return (
    <motion.div
      whileHover={{ scale: 1.05, y: -3 }}
      transition={{ type: "spring", stiffness: 200 }}
      className="relative bg-white/10 backdrop-blur-md rounded-2xl p-4 text-center shadow-lg border border-white/20 hover:shadow-indigo-500/40 cursor-pointer"
    >
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-400/10 to-purple-400/10 opacity-0 hover:opacity-100 transition-opacity"></div>
      <Clock className="w-6 h-6 mx-auto mb-2 text-indigo-300" />
      <div className="text-sm text-gray-200 mb-1">{label}</div>
      <div className="text-xl font-extrabold text-white">{value}</div>
    </motion.div>
  );
}

export default MetricCard;
