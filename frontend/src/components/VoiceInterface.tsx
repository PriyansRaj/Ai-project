import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Volume2, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface VoiceInterfaceProps {
  onIntentProcessed: (result: any) => void;
  isProcessing: boolean;
}

export const VoiceInterface: React.FC<VoiceInterfaceProps> = ({ onIntentProcessed, isProcessing }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    // Initialize Speech Recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const current = event.resultIndex;
        const transcriptText = event.results[current][0].transcript;
        setTranscript(transcriptText);

        if (event.results[current].isFinal) {
          handleTranscriptFinal(transcriptText);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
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

  const handleTranscriptFinal = async (text: string) => {
    console.log('Final transcript:', text);
    
    try {
      const { data, error } = await supabase.functions.invoke('process-navigation-intent', {
        body: { userInput: text }
      });

      if (error) throw error;

      console.log('AI response:', data);
      
      // Speak the response
      speak(data.response || "I've processed your request.");
      
      // Pass result to parent
      onIntentProcessed(data);
    } catch (error) {
      console.error('Error processing intent:', error);
      speak("I'm sorry, I had trouble processing your request. Please try again.");
    }
  };

  const speak = (text: string) => {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    
    synthRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.');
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
          className="bg-card/95 backdrop-blur-xl rounded-2xl shadow-2xl border-2 border-primary/30 p-6"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
        >
          {/* Transcript Display */}
          <AnimatePresence>
            {(transcript || isProcessing) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-4 p-4 bg-secondary/50 rounded-xl"
              >
                {isProcessing ? (
                  <div className="flex items-center gap-3 text-primary">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm font-medium">Processing your request...</span>
                  </div>
                ) : (
                  <p className="text-foreground text-sm">
                    {isListening && !transcript && (
                      <span className="text-muted-foreground italic">Listening...</span>
                    )}
                    {transcript && (
                      <span className="font-medium">{transcript}</span>
                    )}
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Voice Controls */}
          <div className="flex items-center justify-center gap-6">
            {/* Microphone Button */}
            <motion.button
              onClick={toggleListening}
              disabled={isProcessing || isSpeaking}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                isListening 
                  ? 'bg-gradient-to-br from-red-500 to-red-600 shadow-lg shadow-red-500/50' 
                  : 'bg-gradient-to-br from-primary to-blue-500 shadow-lg shadow-primary/50'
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

            {/* Text Instruction */}
            <div className="flex-1 max-w-md">
              <p className="text-foreground font-semibold text-lg mb-1">
                {isListening ? 'Listening...' : isSpeaking ? 'Speaking...' : 'Tap to speak'}
              </p>
              <p className="text-muted-foreground text-sm">
                {isListening 
                  ? 'Tell me where you want to go' 
                  : isSpeaking
                  ? 'Playing audio guidance'
                  : 'Say: "Take me from Library to Cafeteria, avoid stairs"'}
              </p>
            </div>

            {/* Stop Speaking Button */}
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
