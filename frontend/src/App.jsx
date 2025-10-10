import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Navigation, MapPin, Info, Volume2, AlertCircle, 
  CheckCircle, TrendingUp, Users, ArrowRight, Zap, 
  Clock, Star, ChevronRight
} from "lucide-react";

// Main App Component
function App() {
  const [places, setPlaces] = useState([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [loading, setLoading] = useState(false);
  const [route, setRoute] = useState(null);
  const [alternatives, setAlternatives] = useState([]);
  const [error, setError] = useState("");
  const [algorithmInfo, setAlgorithmInfo] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [preferences, setPreferences] = useState({
    avoid_stairs: true,
    prefer_elevator: false,
    minimize_distance: true,
    minimize_turns: false,
    avoid_crowds: true,
    prefer_wide_paths: true,
    max_steps: 500,
    walking_speed: 1.2
  });

  useEffect(() => {
    fetch("http://localhost:8000/places")
      .then((res) => res.json())
      .then((data) => {
        const placesList = data.places?.map(p => typeof p === 'string' ? p : p.name) || [];
        setPlaces(placesList);
        if (placesList.length > 1) {
          setStart(placesList[0]);
          setEnd(placesList[placesList.length - 1]);
        }
      })
      .catch((err) => console.error("Failed to load places:", err));
  }, []);

  const requestDirections = async () => {
    if (!start || !end) {
      setError("Please select both start and end locations");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const body = {
        start,
        end,
        preferences,
        context: { 
          time: new Date().toISOString(), 
          crowd_aware: preferences.avoid_crowds,
          emergency: false 
        }
      };
      
      const res = await fetch("http://localhost:8000/navigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      
      if (!res.ok) throw new Error("Failed to get directions");
      
      const data = await res.json();
      setRoute(data.chosen_route || null);
      setAlternatives(data.alternatives || []);
      setAlgorithmInfo(data.algorithm_info || null);
      setRecommendations(data.accessibility_recommendations || []);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to get directions");
      setRoute(null);
      setAlternatives([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAltPreview = (alt) => {
    setRoute({
      ...alt,
      isAlternative: true
    });
  };

  const togglePref = (key) => {
    setPreferences((p) => ({ ...p, [key]: !p[key] }));
  };

  const speak = (text) => {
    if ('speechSynthesis' in window) {
      speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-40 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl shadow-lg">
              <Navigation className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              AI Indoor Navigation
            </h1>
          </div>
          <p className="text-gray-600 text-lg">Intelligent pathfinding for accessibility</p>
        </motion.div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Panel - Controls */}
          <motion.div
            initial={{ x: -30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-1 space-y-6"
          >
            {/* Location Selector */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-600" />
                Select Route
              </h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Starting Point
                  </label>
                  <select
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all outline-none bg-gray-50"
                  >
                    <option value="">Choose location...</option>
                    {places.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-center">
                  <ArrowRight className="w-5 h-5 text-gray-400" />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Destination
                  </label>
                  <select
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all outline-none bg-gray-50"
                  >
                    <option value="">Choose location...</option>
                    {places.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={requestDirections}
                  disabled={loading || !start || !end}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                      Finding Best Route...
                    </>
                  ) : (
                    <>
                      <Navigation className="w-5 h-5" />
                      Get Directions
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Preferences Panel */}
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-indigo-600" />
                Accessibility Preferences
              </h3>
              
              <div className="space-y-3">
                {Object.entries(preferences).map(([key, value]) => {
                  if (key === 'max_steps' || key === 'walking_speed') return null;
                  
                  return (
                    <motion.label
                      key={key}
                      whileHover={{ x: 4 }}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-indigo-50 cursor-pointer transition-colors group"
                    >
                      <div className="relative">
                        <input
                          type="checkbox"
                          checked={value}
                          onChange={() => togglePref(key)}
                          className="w-5 h-5 rounded border-2 border-gray-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-700 capitalize flex-1">
                        {key.replace(/_/g, " ")}
                      </span>
                    </motion.label>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Walking Speed: {preferences.walking_speed} m/s
                  </label>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={preferences.walking_speed}
                    onChange={(e) => setPreferences(p => ({...p, walking_speed: parseFloat(e.target.value)}))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Algorithm Info */}
            {algorithmInfo && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl shadow-lg p-6 border border-indigo-100"
              >
                <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-indigo-600" />
                  AI Analysis
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Candidates Generated:</span>
                    <span className="font-bold text-indigo-600">{algorithmInfo.total_candidates_generated}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600">Pareto Optimal:</span>
                    <span className="font-bold text-purple-600">{algorithmInfo.pareto_optimal_count}</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-indigo-200">
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {algorithmInfo.pathfinding}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Right Panel - Route Display */}
          <motion.div
            initial={{ x: 30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Error Display */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 flex items-start gap-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-red-800">Error</h4>
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Route Display */}
            {route && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden"
              >
                {/* Route Header */}
                <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 text-white">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                        {route.isAlternative && <Star className="w-6 h-6" />}
                        {route.isAlternative ? 'Alternative Route' : 'Recommended Route'}
                      </h2>
                      <p className="text-indigo-100 text-sm">
                        {route.explanation}
                      </p>
                    </div>
                    <button
                      onClick={() => speak(route.instructions?.map(i => i.description || i).join('. '))}
                      className="p-3 bg-white/20 hover:bg-white/30 rounded-xl transition-colors"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <MetricCard
                      label="Distance"
                      value={`${route.metrics?.distance_m || 0}m`}
                    />
                    <MetricCard
                      label="Time"
                      value={`${Math.floor((route.metrics?.estimated_time_s || 0) / 60)}m ${(route.metrics?.estimated_time_s || 0) % 60}s`}
                    />
                    <MetricCard
                      label="Turns"
                      value={route.metrics?.turns || 0}
                    />
                    <MetricCard
                      label="Accessibility"
                      value={`${Math.round(route.metrics?.accessibility_score || 0)}/100`}
                    />
                  </div>
                </div>

                {/* Step-by-Step Instructions */}
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-indigo-600" />
                    Turn-by-Turn Directions
                  </h3>
                  
                  <div className="space-y-3">
                    {(route.instructions || route.steps || []).map((instruction, idx) => {
                      const step = typeof instruction === 'string' ? { description: instruction } : instruction;
                      return (
                        <StepCard
                          key={idx}
                          step={step}
                          index={idx}
                          total={(route.instructions || route.steps || []).length}
                          onSpeak={speak}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Additional Metrics */}
                {route.metrics && (
                  <div className="px-6 pb-6">
                    <div className="bg-gray-50 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                      {route.metrics.stairs_used !== undefined && (
                        <div className="text-center">
                          <div className="text-2xl mb-1">🚶</div>
                          <div className="text-xs text-gray-600">Stairs</div>
                          <div className="font-bold text-gray-800">{route.metrics.stairs_used}</div>
                        </div>
                      )}
                      {route.metrics.elevators_used !== undefined && (
                        <div className="text-center">
                          <div className="text-2xl mb-1">🛗</div>
                          <div className="text-xs text-gray-600">Elevators</div>
                          <div className="font-bold text-gray-800">{route.metrics.elevators_used}</div>
                        </div>
                      )}
                      {route.metrics.avg_crowd_level !== undefined && (
                        <div className="text-center">
                          <Users className="w-5 h-5 text-gray-600 mx-auto mb-1" />
                          <div className="text-xs text-gray-600">Crowd Level</div>
                          <div className="font-bold text-gray-800">{Math.round(route.metrics.avg_crowd_level * 100)}%</div>
                        </div>
                      )}
                      {route.metrics.min_width_m !== undefined && (
                        <div className="text-center">
                          <div className="text-2xl mb-1">↔️</div>
                          <div className="text-xs text-gray-600">Min Width</div>
                          <div className="font-bold text-gray-800">{route.metrics.min_width_m}m</div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Accessibility Recommendations */}
            {recommendations.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-6"
              >
                <h3 className="text-lg font-bold text-amber-900 mb-3 flex items-center gap-2">
                  <Info className="w-5 h-5" />
                  Accessibility Tips
                </h3>
                <ul className="space-y-2">
                  {recommendations.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-amber-800">
                      <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            )}

            {/* Alternatives */}
            {alternatives.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <Info className="w-5 h-5 text-indigo-600" />
                  Alternative Routes
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {alternatives.map((alt, idx) => (
                    <AlternativeCard
                      key={idx}
                      alternative={alt}
                      index={idx}
                      onPreview={handleAltPreview}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* Footer */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center text-sm text-gray-500"
        >
          <p>Powered by AI • Multi-Algorithm Pathfinding • Accessibility-First Design</p>
        </motion.footer>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}

// Metric Card Component
function MetricCard({ label, value }) {
  return (
    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center">
      <Clock className="w-5 h-5 mx-auto mb-1 opacity-80" />
      <div className="text-xs opacity-80 mb-1">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}

// Step Card Component
function StepCard({ step, index, total, onSpeak }) {
  const isStart = step.action === 'start';
  const isEnd = step.action === 'arrive';
  const hasWarnings = step.warnings && step.warnings.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="relative"
    >
      {/* Connection Line */}
      {index < total - 1 && (
        <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-gradient-to-b from-indigo-300 to-purple-300"></div>
      )}

      <div className="flex gap-4 items-start">
        {/* Step Number */}
        <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-bold text-white shadow-lg z-10 ${
          isStart ? 'bg-green-500' : isEnd ? 'bg-purple-500' : 'bg-indigo-500'
        }`}>
          {isStart ? <MapPin className="w-6 h-6" /> : isEnd ? <CheckCircle className="w-6 h-6" /> : index}
        </div>

        {/* Step Content */}
        <div className="flex-1 pb-6">
          <div className="bg-gray-50 rounded-xl p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h4 className="font-semibold text-gray-800 flex-1">
                {step.description}
              </h4>
              {step.description && (
                <button
                  onClick={() => onSpeak(step.description)}
                  className="p-2 hover:bg-white rounded-lg transition-colors flex-shrink-0"
                >
                  <Volume2 className="w-4 h-4 text-indigo-600" />
                </button>
              )}
            </div>

            {step.details && (
              <p className="text-sm text-gray-600 mb-2">{step.details}</p>
            )}

            {step.distance > 0 && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Navigation className="w-3 h-3" />
                <span>{step.distance}m</span>
                {step.cumulative_distance && (
                  <span className="text-gray-400">• Total: {step.cumulative_distance}m</span>
                )}
              </div>
            )}

            {hasWarnings && (
              <div className="mt-2 space-y-1">
                {step.warnings.map((warning, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-lg">
                    <AlertCircle className="w-3 h-3" />
                    <span>{warning}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// Alternative Card Component
function AlternativeCard({ alternative, index, onPreview }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.1 }}
      whileHover={{ scale: 1.02 }}
      className="bg-white rounded-xl shadow-lg border-2 border-gray-200 hover:border-indigo-300 transition-all overflow-hidden cursor-pointer"
      onClick={() => onPreview(alternative)}
    >
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <h4 className="font-bold text-gray-800 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500" />
            {alternative.label}
          </h4>
          <span className="text-xs font-semibold bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full">
            Score: {alternative.utility}
          </span>
        </div>

        {alternative.explanation && (
          <p className="text-sm text-gray-600 mb-3">{alternative.explanation}</p>
        )}

        {alternative.metrics && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-gray-50 rounded-lg p-2">
              <div className="text-xs text-gray-600">Distance</div>
              <div className="font-bold text-gray-800 text-sm">{alternative.metrics.distance_m}m</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-2">
              <div className="text-xs text-gray-600">Turns</div>
              <div className="font-bold text-gray-800 text-sm">{alternative.metrics.turns}</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-2">
              <div className="text-xs text-gray-600">Access</div>
              <div className="font-bold text-gray-800 text-sm">
                {Math.round(alternative.metrics.accessibility_score || 0)}
              </div>
            </div>
          </div>
        )}

        <button className="mt-3 w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-medium rounded-lg transition-colors flex items-center justify-center gap-2">
          <ChevronRight className="w-4 h-4" />
          View Details
        </button>
      </div>
    </motion.div>
  );
}

export default App;