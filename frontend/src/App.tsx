import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mic, MicOff, Volume2, Loader2, Navigation, MapPin, 
  AlertCircle, CheckCircle, Ruler, CornerDownRight, 
  Footprints, Users, ArrowUp, Star, Bot
} from 'lucide-react';

const BACKEND_URL = 'http://localhost:8000';

// Voice Interface Component
const VoiceInterface = ({ onIntentProcessed, isProcessing }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const current = event.resultIndex;
        const transcriptText = event.results[current][0].transcript;
        setTranscript(transcriptText);

        if (event.results[current].isFinal) {
          handleTranscriptFinal(transcriptText);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const parseNavigationIntent = (text) => {
    // Simple intent parsing
    // Format: "from [start] to [end]" or variations
    const lowerText = text.toLowerCase();
    
    let start = null;
    let end = null;
    let preferences = {
      avoid_stairs: lowerText.includes('avoid stairs') || lowerText.includes('no stairs'),
      prefer_elevator: lowerText.includes('elevator') || lowerText.includes('lift'),
      minimize_distance: true,
      minimize_turns: lowerText.includes('direct') || lowerText.includes('straight'),
      avoid_crowds: lowerText.includes('quiet') || lowerText.includes('avoid crowd'),
      prefer_wide_paths: true,
    };

    // Parse "from X to Y" pattern
    const fromToMatch = text.match(/from\s+(.+?)\s+to\s+(.+?)(?:\s+|$)/i);
    if (fromToMatch) {
      start = fromToMatch[1].trim();
      end = fromToMatch[2].trim();
    } else {
      // Alternative parsing
      const parts = text.split(/to|->|→/i);
      if (parts.length === 2) {
        start = parts[0].trim();
        end = parts[1].trim();
      }
    }

    return { start, end, preferences, understood: !!(start && end) };
  };

  const handleTranscriptFinal = async (text) => {
    console.log('Final transcript:', text);
    
    const intent = parseNavigationIntent(text);
    
    if (intent.understood) {
      try {
        const response = await fetch(`${BACKEND_URL}/navigate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            start: intent.start,
            end: intent.end,
            preferences: intent.preferences,
            context: { 
              time: new Date().toISOString(), 
              crowd_aware: intent.preferences.avoid_crowds,
              emergency: false
            }
          })
        });

        if (!response.ok) throw new Error('Navigation request failed');
        
        const data = await response.json();
        onIntentProcessed({
          ...intent,
          response: data,
          understood: true
        });
      } catch (error) {
        console.error('Error:', error);
        speak("Sorry, I couldn't process your request. Please try again.");
        onIntentProcessed({ understood: false });
      }
    } else {
      speak("I didn't understand that. Please say something like: from Library to Cafeteria");
      onIntentProcessed({ understood: false });
    }
  };

  const speak = (text) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition not supported. Use Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50">
      <div className="max-w-4xl mx-auto px-4 pb-6">
        <motion.div 
          className="bg-gray-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border-2 border-blue-500/30 p-6"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          <AnimatePresence>
            {(transcript || isProcessing) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-4 p-4 bg-gray-800/50 rounded-xl"
              >
                {isProcessing ? (
                  <div className="flex items-center gap-3 text-blue-400">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm font-medium">Processing your request...</span>
                  </div>
                ) : (
                  <p className="text-gray-100 text-sm">
                    {isListening && !transcript && (
                      <span className="text-gray-400 italic">Listening...</span>
                    )}
                    {transcript && (
                      <span className="font-medium">{transcript}</span>
                    )}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-center gap-6">
            <motion.button
              onClick={toggleListening}
              disabled={isProcessing || isSpeaking}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all disabled:opacity-50 ${
                isListening 
                  ? 'bg-gradient-to-br from-red-500 to-red-600 shadow-lg shadow-red-500/50' 
                  : 'bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/50'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-8 h-8 text-white" />
                  <motion.div
                    className="absolute inset-0 rounded-full border-4 border-red-300"
                    animate={{
                      scale: [1, 1.2, 1],
                      opacity: [0.5, 0, 0.5],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                    }}
                  />
                </>
              ) : (
                <Mic className="w-8 h-8 text-white" />
              )}
            </motion.button>

            <div className="flex-1 max-w-md">
              <p className="text-white font-semibold text-lg mb-1">
                {isListening ? 'Listening...' : isSpeaking ? 'Speaking...' : 'Tap to speak'}
              </p>
              <p className="text-gray-300 text-sm">
                {isListening 
                  ? 'Tell me where you want to go' 
                  : isSpeaking
                  ? 'Playing audio guidance'
                  : 'Say: "from Library to Cafeteria, avoid stairs"'}
              </p>
            </div>

            <AnimatePresence>
              {isSpeaking && (
                <motion.button
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  onClick={stopSpeaking}
                  className="p-4 bg-orange-500 hover:bg-orange-600 rounded-full shadow-lg shadow-orange-500/30 transition-colors"
                >
                  <Volume2 className="w-6 h-6 text-white" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

// Conversation Bubble Component
const ConversationBubble = ({ message, isUser, timestamp = new Date() }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'} mb-4`}
    >
      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
        isUser 
          ? 'bg-gradient-to-br from-blue-500 to-purple-600' 
          : 'bg-gradient-to-br from-blue-600 to-cyan-500'
      }`}>
        {isUser ? '👤' : <Bot className="w-5 h-5 text-white" />}
      </div>

      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[70%]`}>
        <div className={`px-4 py-3 rounded-2xl ${
          isUser
            ? 'bg-gradient-to-br from-blue-600 to-purple-600 text-white'
            : 'bg-gray-800 border border-gray-700 text-gray-100'
        }`}>
          <p className="text-sm leading-relaxed">{message}</p>
        </div>
        <span className="text-xs text-gray-500 mt-1 px-2">
          {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
};

// Main App Component
function App() {
  const [messages, setMessages] = useState([
    {
      text: "Hello! I'm your AI navigation assistant. Where would you like to go?",
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [route, setRoute] = useState(null);
  const [places, setPlaces] = useState([]);

  useEffect(() => {
    // Fetch places from backend
    fetch(`${BACKEND_URL}/places`)
      .then(res => res.json())
      .then(data => {
        const placeNames = data.places?.map(p => 
          typeof p === 'string' ? p : p.name
        ) || [];
        setPlaces(placeNames);
      })
      .catch(err => console.error('Failed to load places:', err));

    // Welcome speech
    const utterance = new SpeechSynthesisUtterance('Hello! I\'m your AI navigation assistant. Where would you like to go?');
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  }, []);

  const handleIntentProcessed = async (result) => {
    console.log('Intent processed:', result);

    if (result.understood) {
      setIsProcessing(true);

      // Add user message
      setMessages(prev => [...prev, {
        text: `Take me from ${result.start} to ${result.end}${
          result.preferences?.avoid_stairs ? ', avoiding stairs' : ''
        }${result.preferences?.prefer_elevator ? ', using elevator' : ''}`,
        isUser: true,
        timestamp: new Date()
      }]);

      // Process result from backend
      const backendResponse = result.response;
      
      if (backendResponse.success) {
        const routeData = backendResponse.chosen_route;
        setRoute(routeData);

        // Add assistant response
        setMessages(prev => [...prev, {
          text: `Great! I found an optimal route. It's ${routeData.metrics.distance_m}m, taking about ${Math.floor(routeData.metrics.estimated_time_s / 60)}m. Accessibility score: ${routeData.metrics.accessibility_score}/100.`,
          isUser: false,
          timestamp: new Date()
        }]);

        // Speak route summary
        const summary = `Route found. Distance: ${routeData.metrics.distance_m} meters. Time: approximately ${Math.floor(routeData.metrics.estimated_time_s / 60)} minutes. Ready for step-by-step guidance.`;
        const utterance = new SpeechSynthesisUtterance(summary);
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
      } else {
        setMessages(prev => [...prev, {
          text: 'Sorry, I could not find a route between those locations.',
          isUser: false,
          timestamp: new Date()
        }]);
      }

      setIsProcessing(false);
    } else if (!result.understood) {
      setMessages(prev => [...prev, {
        text: 'I didn\'t understand that. Try: "from Library to Cafeteria"',
        isUser: false,
        timestamp: new Date()
      }]);
    }
  };

  const speakInstruction = (text) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  };

  const speakAllInstructions = () => {
    if (!route || !route.instructions) return;
    
    const fullGuidance = route.instructions
      .map(inst => inst.description)
      .join('. ');
    
    speakInstruction(fullGuidance);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 relative overflow-hidden pb-32">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 p-4 md:p-8 max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10 pt-4"
        >
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg shadow-blue-500/30">
              <Navigation className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent tracking-tight">
              AI Voice Navigator
            </h1>
          </div>
          <p className="text-gray-300 text-lg max-w-2xl mx-auto">
            Speak your destination, receive audio-guided turn-by-turn directions
          </p>
        </motion.div>

        {/* Conversation History */}
        <div className="mb-8">
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 max-h-96 overflow-y-auto border border-gray-700/50">
            {messages.map((msg, idx) => (
              <ConversationBubble
                key={idx}
                message={msg.text}
                isUser={msg.isUser}
                timestamp={msg.timestamp}
              />
            ))}
            
            {isProcessing && (
              <div className="flex gap-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-gray-800 border border-gray-700 px-4 py-3 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                    <span className="text-sm text-gray-300">Processing...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Route Display */}
        <AnimatePresence>
          {route && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-gray-800/80 backdrop-blur-sm rounded-2xl overflow-hidden border border-blue-500/30 shadow-xl"
            >
              {/* Route Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-3xl font-extrabold mb-1 flex items-center gap-3">
                      <Star className="w-7 h-7 text-yellow-300" />
                      Your Optimal Route
                    </h2>
                    <p className="text-white/90 text-sm italic">
                      {route.explanation}
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={speakAllInstructions}
                    className="p-3 bg-white/30 hover:bg-white/40 rounded-full transition-colors shadow-md"
                  >
                    <Volume2 className="w-6 h-6" />
                  </motion.button>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5">
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center border-2 border-white/20">
                    <Ruler className="w-6 h-6 mx-auto mb-1 text-white/80" />
                    <div className="text-xs opacity-80 mb-1 font-medium">Distance</div>
                    <div className="text-xl font-extrabold">{route.metrics.distance_m}m</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center border-2 border-white/20">
                    <div className="text-2xl mb-1">⏱️</div>
                    <div className="text-xs opacity-80 mb-1 font-medium">Time</div>
                    <div className="text-xl font-extrabold">
                      {Math.floor(route.metrics.estimated_time_s / 60)}m {route.metrics.estimated_time_s % 60}s
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center border-2 border-white/20">
                    <CornerDownRight className="w-6 h-6 mx-auto mb-1 text-white/80" />
                    <div className="text-xs opacity-80 mb-1 font-medium">Turns</div>
                    <div className="text-xl font-extrabold">{route.metrics.turns}</div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 text-center border-2 border-blue-400">
                    <div className="text-2xl mb-1">♿</div>
                    <div className="text-xs opacity-80 mb-1 font-medium">Access</div>
                    <div className="text-xl font-extrabold text-blue-200">
                      {route.metrics.accessibility_score}/100
                    </div>
                  </div>
                </div>
              </div>

              {/* Step-by-Step Instructions */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-100 mb-6 flex items-center gap-2">
                  <Navigation className="w-5 h-5 text-blue-400" />
                  Turn-by-Turn Directions
                </h3>
                
                <div className="space-y-2">
                  {route.instructions.map((instruction, idx) => {
                    const isStart = instruction.action === 'start';
                    const isEnd = instruction.action === 'arrive';
                    
                    let bgColor = 'bg-blue-500';
                    if (isStart) bgColor = 'bg-green-500';
                    else if (isEnd) bgColor = 'bg-purple-500';

                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="relative"
                      >
                        {idx < route.instructions.length - 1 && (
                          <div className="absolute left-[29px] top-12 bottom-0 w-1 bg-blue-500/30"></div>
                        )}

                        <div className="flex gap-4 items-start">
                          <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg z-10 font-bold ${bgColor}`}>
                            {isStart ? <MapPin className="w-5 h-5" /> : isEnd ? <CheckCircle className="w-5 h-5" /> : idx}
                          </div>

                          <div className="flex-1 pb-6">
                            <div className="bg-gray-700/50 rounded-xl p-4 border border-gray-600 hover:border-blue-500/50 transition-colors">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <h4 className="font-bold text-gray-100 flex-1 leading-snug">
                                  {instruction.description}
                                </h4>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => speakInstruction(instruction.description)}
                                  className="p-1 hover:bg-blue-500/20 rounded-full transition-colors flex-shrink-0"
                                >
                                  <Volume2 className="w-4 h-4 text-blue-400" />
                                </motion.button>
                              </div>

                              {instruction.distance > 0 && (
                                <div className="flex items-center gap-1 text-xs text-gray-400">
                                  <Ruler className="w-3 h-3 text-blue-400" />
                                  <span>{instruction.distance}m</span>
                                  {instruction.cumulative_distance && (
                                    <span className="text-gray-500">• Total: {instruction.cumulative_distance}m</span>
                                  )}
                                </div>
                              )}

                              {instruction.details && (
                                <p className="text-sm text-gray-300 mt-2">{instruction.details}</p>
                              )}

                              {instruction.warnings && instruction.warnings.length > 0 && (
                                <div className="mt-2 space-y-1">
                                  {instruction.warnings.map((warning, wIdx) => (
                                    <div key={wIdx} className="flex items-center gap-2 text-xs text-amber-400 bg-amber-900/30 px-2 py-1 rounded-lg">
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
                  })}
                </div>
              </div>

              {/* Additional Metrics */}
              <div className="px-6 pb-6">
                <div className="bg-gray-700/30 rounded-2xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center border border-gray-700">
                  <div>
                    <div className="text-2xl mb-1">🚶</div>
                    <div className="text-xs text-gray-400">Stairs</div>
                    <div className="font-bold text-gray-100 text-lg">{route.metrics.stairs_used}</div>
                  </div>
                  <div>
                    <div className="text-2xl mb-1">🛗</div>
                    <div className="text-xs text-gray-400">Elevators</div>
                    <div className="font-bold text-gray-100 text-lg">{route.metrics.elevators_used}</div>
                  </div>
                  <div>
                    <Users className="w-5 h-5 text-gray-400 mx-auto mb-1" />
                    <div className="text-xs text-gray-400">Crowd</div>
                    <div className="font-bold text-gray-100 text-lg">
                      {Math.round(route.metrics.avg_crowd_level * 100)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-2xl mb-1">↔️</div>
                    <div className="text-xs text-gray-400">Width</div>
                    <div className="font-bold text-gray-100 text-lg">{route.metrics.min_width_m}m</div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Voice Interface */}
      <VoiceInterface 
        onIntentProcessed={handleIntentProcessed}
        isProcessing={isProcessing}
      />
    </div>
  );
}

export default App;