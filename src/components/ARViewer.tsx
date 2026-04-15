import React, { useEffect } from 'react';
import '@google/model-viewer';
import { X, Box } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ARViewerProps {
  productName: string;
  modelUrl: string;
  onClose: () => void;
}

export const ARViewer: React.FC<ARViewerProps> = ({ productName, modelUrl, onClose }) => {
  const ModelViewer = 'model-viewer' as any;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-xl flex flex-col"
    >
      <div className="p-6 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center text-white">
            <Box size={20} />
          </div>
          <div>
            <h3 className="text-white font-bold">{productName}</h3>
            <p className="text-white/40 text-xs uppercase tracking-widest font-bold">3D & AR Preview</p>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 relative">
        <ModelViewer
          src={modelUrl}
          ar
          ar-modes="webxr scene-viewer quick-look"
          camera-controls
          auto-rotate
          shadow-intensity="1"
          style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
        >
          <div slot="ar-button" className="absolute bottom-10 left-1/2 -translate-x-1/2">
            <button className="px-8 py-4 bg-white text-zinc-900 rounded-full font-bold shadow-2xl flex items-center gap-2 hover:scale-105 transition-transform">
              <Box size={20} />
              View in your space
            </button>
          </div>
        </ModelViewer>
      </div>

      <div className="p-8 text-center bg-gradient-to-t from-black to-transparent">
        <p className="text-white/60 text-sm max-w-sm mx-auto">
          Rotate to view in 3D. On mobile, tap "View in your space" to place this item in your actual room using AR.
        </p>
      </div>
    </motion.div>
  );
};
