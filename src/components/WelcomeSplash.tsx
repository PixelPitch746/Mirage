import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const HELLOS = [
  "Hello", "Bonjour", "Hola", "Ciao", "こんにちは", "안녕하세요", "नमस्ते", "Olá", "Привет", "Hallo", "Hello"
];

const Particle: React.FC<{ i: number }> = ({ i }) => {
  const size = Math.random() * 3 + 1;
  const initialX = Math.random() * 100;
  const initialY = Math.random() * 100;
  const duration = Math.random() * 10 + 10;
  
  return (
    <motion.div
      initial={{ 
        left: `${initialX}%`, 
        top: `${initialY}%`,
        opacity: 0,
        scale: 0
      }}
      animate={{ 
        y: [0, -150],
        opacity: [0, 0.3, 0],
        scale: [0, 1, 0.5]
      }}
      transition={{ 
        duration: duration, 
        repeat: Infinity, 
        delay: i * 0.3,
        ease: "linear"
      }}
      className="absolute bg-zinc-300 rounded-full blur-[1px] will-change-transform"
      style={{ width: size, height: size }}
    />
  );
};

export const WelcomeSplash: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [index, setIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isFinished, setIsFinished] = useState(false);
  const [isTyping, setIsTyping] = useState(true);

  useEffect(() => {
    if (index < HELLOS.length) {
      const currentWord = HELLOS[index];
      let charIndex = 0;
      setIsTyping(true);
      setDisplayedText("");

      const typingInterval = setInterval(() => {
        if (charIndex <= currentWord.length) {
          setDisplayedText(currentWord.slice(0, charIndex));
          charIndex++;
        } else {
          clearInterval(typingInterval);
          setIsTyping(false);
          
          setTimeout(() => {
            if (index < HELLOS.length - 1) {
              setIndex(prev => prev + 1);
            } else {
              setIsFinished(true);
            }
          }, 700); // Speed up pause from 1000ms to 700ms
        }
      }, 70); // Speed up typing from 100ms to 70ms

      return () => clearInterval(typingInterval);
    }
  }, [index]);

  return (
    <motion.div 
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.8 } }}
      className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center overflow-hidden"
    >
      {/* Optimized Mesh Gradient Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          animate={{ 
            scale: [1, 1.1, 1],
            x: [0, 30, 0],
            y: [0, -20, 0],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-1/4 -left-1/4 w-full h-full bg-blue-50/30 rounded-full blur-[120px] will-change-transform"
        />
        <motion.div 
          animate={{ 
            scale: [1.1, 1, 1.1],
            x: [0, -30, 0],
            y: [0, 20, 0],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-1/4 -right-1/4 w-full h-full bg-purple-50/30 rounded-full blur-[120px] will-change-transform"
        />
      </div>

      {/* Floating Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(10)].map((_, i) => (
          <Particle key={i} i={i} />
        ))}
      </div>

      <div className="relative z-10 text-center space-y-16">
        <div className="h-40 flex items-center justify-center">
          <motion.h1
            className="text-7xl md:text-9xl font-bold text-zinc-900 tracking-tighter flex items-center"
          >
            <span className="relative">
              {displayedText}
              <motion.span
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                className={`inline-block w-[4px] h-[1em] bg-zinc-900 ml-2 align-middle ${!isTyping && index === HELLOS.length - 1 ? 'hidden' : ''}`}
              />
            </span>
          </motion.h1>
        </div>

        <AnimatePresence>
          {isFinished && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <button
                onClick={onComplete}
                className="group relative px-12 py-6 bg-zinc-900 text-white rounded-full font-medium text-xl shadow-2xl shadow-zinc-200 transition-all hover:scale-105 active:scale-95 overflow-hidden"
              >
                <span className="relative z-10 flex items-center gap-3">
                  Enter Mirage
                  <motion.span
                    animate={{ x: [0, 5, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    →
                  </motion.span>
                </span>
                <motion.div 
                  className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 opacity-0 group-hover:opacity-100 transition-opacity"
                />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
