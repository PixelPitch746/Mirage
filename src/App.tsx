import React, { useState, useEffect, useRef } from 'react';
import { ImageComparison } from './components/ImageComparison';
import { DesignForm } from './components/DesignForm';
import { ChatInterface } from './components/ChatInterface';
import { ProductList } from './components/ProductList';
import { AboutPage, PrivacyPage, TermsPage } from './components/LegalPages';
import { WelcomeSplash } from './components/WelcomeSplash';
import { generateInteriorDesign, getProductRecommendations } from './lib/gemini';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Loader2, Upload, Sparkles, ShoppingBag, MessageSquare, ChevronRight, Info, Camera } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product } from './types';
import { auth, googleProvider, signInWithPopup, signOut, onAuthStateChanged, User, db, handleFirestoreError, OperationType } from './lib/firebase';
import { doc, setDoc, serverTimestamp, collection, addDoc, getDoc, updateDoc } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';

const STYLES = [
  { name: "Mid-Century Modern", image: "https://picsum.photos/seed/midcentury/800/600" },
  { name: "Scandinavian", image: "https://picsum.photos/seed/scandi/800/600" },
  { name: "Industrial", image: "https://picsum.photos/seed/industrial/800/600" },
  { name: "Bohemian", image: "https://picsum.photos/seed/boho/800/600" },
  { name: "Minimalist", image: "https://picsum.photos/seed/minimal/800/600" },
];

export default function App() {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [style, setStyle] = useState("Mid-Century Modern");
  const [budget, setBudget] = useState(5000);
  const [stores, setStores] = useState<string[]>(["IKEA", "West Elm", "Target"]);
  const [colorScheme, setColorScheme] = useState("Warm Neutrals");
  const [roomType, setRoomType] = useState("Living Room");
  const [products, setProducts] = useState<Product[]>([]);
  const [isFetchingProducts, setIsFetchingProducts] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [currentPage, setCurrentPage] = useState<'home' | 'about' | 'privacy' | 'terms'>('home');
  const [showSplash, setShowSplash] = useState(true);
  const [roomTypeIndex, setRoomTypeIndex] = useState(0);
  const [user, setUser] = useState<User | null>(null);

  const ROOM_TYPES_ANIMATED = ["living space", "bedroom", "kitchen", "office", "playroom", "dream home"];

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
      const isMobileDevice = /android|iphone|ipad|ipod/i.test(userAgent);
      setIsMobile(isMobileDevice);
    };
    checkMobile();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setRoomTypeIndex(prev => (prev + 1) % ROOM_TYPES_ANIMATED.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Sync user to Firestore
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              displayName: currentUser.displayName,
              email: currentUser.email,
              photoURL: currentUser.photoURL,
              createdAt: serverTimestamp()
            });
          } else {
            await updateDoc(userRef, {
              displayName: currentUser.displayName,
              photoURL: currentUser.photoURL,
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}`);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Sign in error:", error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  const compressImage = (base64Str: string, maxWidth = 800, maxHeight = 800): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setOriginalImage(reader.result as string);
        setGeneratedImage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async (overrides?: Partial<{ style: string, colorScheme: string, roomType: string, budget: string }>) => {
    if (!originalImage) return;
    setIsGenerating(true);
    setGeneratedImage(null); // Close the bottom sections during generation
    
    const currentStyle = overrides?.style || style;
    const currentColor = overrides?.colorScheme || colorScheme;
    const currentRoom = overrides?.roomType || roomType;
    const currentBudget = overrides?.budget || `$${budget.toLocaleString()}`;

    try {
      const base64 = originalImage.split(',')[1];
      const mimeType = originalImage.split(';')[0].split(':')[1];
      const result = await generateInteriorDesign(base64, mimeType, currentStyle, currentColor, currentRoom);
      setGeneratedImage(result);
      
      // Save to Firestore if logged in
      if (user) {
        const designsRef = collection(db, 'users', user.uid, 'designs');
        try {
          // Compress images before saving to stay under 1MB Firestore limit
          const compressedOriginal = await compressImage(originalImage);
          const compressedGenerated = await compressImage(result);

          await addDoc(designsRef, {
            uid: user.uid,
            originalImage: compressedOriginal,
            generatedImage: compressedGenerated,
            style: currentStyle,
            roomType: currentRoom,
            colorScheme: currentColor,
            budget: currentBudget,
            createdAt: serverTimestamp()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/designs`);
        }
      }

      // Also fetch products
      setIsFetchingProducts(true);
      const recommendedProducts = await getProductRecommendations(currentStyle, currentBudget, stores, currentColor);
      setProducts(recommendedProducts);
    } catch (error) {
      console.error("Generation error:", error);
    } finally {
      setIsGenerating(false);
      setIsFetchingProducts(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#FDFCFB] text-zinc-900 font-sans selection:bg-zinc-200">
      <AnimatePresence>
        {showSplash && <WelcomeSplash onComplete={() => setShowSplash(false)} />}
      </AnimatePresence>

      <motion.div
        initial={{ y: "20vh", opacity: 0 }}
        animate={{ 
          y: showSplash ? "20vh" : 0, 
          opacity: showSplash ? 0 : 1 
        }}
        transition={{ 
          duration: 0.8, 
          ease: [0.22, 1, 0.36, 1],
          delay: 0.2
        }}
      >
        {/* Navigation */}
        <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentPage('home')}>
            <div className="w-10 h-10 bg-zinc-900 rounded-xl flex items-center justify-center text-white">
              <Sparkles size={20} />
            </div>
            <span className="text-xl font-bold tracking-tight uppercase">Mirage</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-500">
            {generatedImage && (
              <>
                <button onClick={() => document.getElementById('transformation')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-zinc-900 transition-colors">Showcase</button>
                <button onClick={() => document.getElementById('recommendations')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-zinc-900 transition-colors">Preview</button>
              </>
            )}
          </div>
          {user ? (
            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-bold text-zinc-900">{user.displayName}</p>
                <button onClick={handleSignOut} className="text-[10px] text-zinc-400 hover:text-zinc-900 uppercase tracking-widest font-bold transition-colors">Sign Out</button>
              </div>
              <img src={user.photoURL || ''} alt={user.displayName || ''} className="w-10 h-10 rounded-full border border-zinc-100" />
            </div>
          ) : (
            <Button onClick={handleSignIn} variant="outline" className="rounded-full px-6 border-zinc-200 hover:bg-zinc-50">
              Sign In
            </Button>
          )}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12 space-y-24">
        {currentPage === 'home' ? (
          <>
            {/* Hero Section */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="space-y-8">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-400">AI-Powered Makeover</span>
                  <h1 className="text-6xl md:text-7xl font-bold leading-[0.9] tracking-tighter">
                    Reimagine your <br />
                    <span className="text-zinc-400 italic font-serif font-light inline-block min-w-[300px]">
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={ROOM_TYPES_ANIMATED[roomTypeIndex]}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -20 }}
                          transition={{ duration: 0.5 }}
                          className="inline-block"
                        >
                          {ROOM_TYPES_ANIMATED[roomTypeIndex]}.
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </h1>
                  <p className="text-lg text-zinc-500 max-w-md leading-relaxed">
                    Upload a photo of your room and let our AI consultant transform it into a masterpiece tailored to your style and budget.
                  </p>
                </motion.div>

                <div className="flex flex-col sm:flex-row gap-4">
                  <Button 
                    onClick={() => fileInputRef.current?.click()}
                    className="h-14 px-8 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white font-medium text-lg shadow-xl shadow-zinc-200 transition-all hover:scale-[1.02] flex-1"
                  >
                    <Upload className="mr-2" size={20} />
                    Upload Photo
                  </Button>
                  
                  {isMobile && (
                    <Button 
                      onClick={() => cameraInputRef.current?.click()}
                      className="h-14 px-8 rounded-2xl bg-white border-2 border-zinc-900 text-zinc-900 hover:bg-zinc-50 font-medium text-lg shadow-xl shadow-zinc-200 transition-all hover:scale-[1.02] flex-1"
                    >
                      <Camera className="mr-2" size={20} />
                      Take Photo
                    </Button>
                  )}

                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <input 
                    type="file" 
                    ref={cameraInputRef} 
                    onChange={handleFileUpload} 
                    accept="image/*" 
                    capture="environment"
                    className="hidden" 
                  />
                </div>
              </div>

              <div className="relative aspect-square bg-zinc-100 rounded-[3rem] overflow-hidden shadow-inner flex items-center justify-center border-8 border-white">
                {originalImage ? (
                  <img src={originalImage} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center space-y-4 p-12">
                    <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mx-auto shadow-sm">
                      <Upload className="text-zinc-300" size={32} />
                    </div>
                    <p className="text-zinc-400 font-medium">No photo uploaded yet</p>
                  </div>
                )}
              </div>
            </section>

            {/* Configuration & Generation */}
            {originalImage && (
              <motion.section 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-12"
              >
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                  <div className="lg:col-span-2 space-y-8">
                    <div className="flex items-center justify-between">
                      <h2 className="text-3xl font-bold tracking-tight">Design Configuration</h2>
                      <Button 
                        onClick={() => handleGenerate()} 
                        disabled={isGenerating}
                        className="rounded-full px-8 bg-zinc-900 hover:bg-zinc-800"
                      >
                        {isGenerating ? (
                          <><Loader2 className="mr-2 animate-spin" size={18} /> Generating...</>
                        ) : (
                          <><Sparkles className="mr-2" size={18} /> Generate Design</>
                        )}
                      </Button>
                    </div>
                    
                    <DesignForm 
                      budget={budget.toString()} setBudget={(val) => setBudget(parseInt(val))}
                      stores={stores} setStores={setStores}
                      colorScheme={colorScheme} setColorScheme={setColorScheme}
                      style={style} setStyle={setStyle}
                      roomType={roomType} setRoomType={setRoomType}
                    />
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400">Style Inspiration</h3>
                    <div className="grid grid-cols-1 gap-4">
                      {STYLES.map(s => (
                        <button
                          key={s.name}
                          onClick={() => setStyle(s.name)}
                          className={`relative h-24 rounded-2xl overflow-hidden group transition-all ${style === s.name ? 'ring-2 ring-zinc-900 ring-offset-4' : 'opacity-60 hover:opacity-100'}`}
                        >
                          <img src={s.image} alt={s.name} className="absolute inset-0 w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <span className="text-white font-bold text-sm">{s.name}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Comparison Section */}
                <AnimatePresence>
                  {generatedImage && (
                    <motion.div 
                      id="transformation"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-8 pt-12 border-t border-zinc-100"
                    >
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h2 className="text-4xl font-bold tracking-tight">The Transformation</h2>
                          <p className="text-zinc-500">Drag the slider to compare your original space with the AI design.</p>
                        </div>
                      </div>
                      <ImageComparison original={originalImage} generated={generatedImage} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            )}

            {/* Chat & Recommendations */}
            {generatedImage && (
              <section id="recommendations" className="grid grid-cols-1 lg:grid-cols-3 gap-12 pt-24 border-t border-zinc-100">
                <div className="lg:col-span-1 space-y-6">
                  <div className="flex items-center gap-3 mb-4">
                    <MessageSquare className="text-zinc-900" size={24} />
                    <h2 className="text-2xl font-bold">Refine Design</h2>
                  </div>
                  <ChatInterface 
                    context={{ style, budget: `$${budget.toLocaleString()}`, stores, colorScheme, roomType }} 
                    onRegenerate={async (overrides) => {
                      if (overrides.style) setStyle(overrides.style);
                      if (overrides.colorScheme) setColorScheme(overrides.colorScheme);
                      if (overrides.roomType) setRoomType(overrides.roomType);
                      if (overrides.budget) setBudget(parseInt(overrides.budget.replace(/[^0-9]/g, '')) || budget);
                      handleGenerate(overrides);
                    }}
                    onFetchProducts={async (overrides) => {
                      setIsFetchingProducts(true);
                      try {
                        const recommendedProducts = await getProductRecommendations(
                          overrides.style || style,
                          overrides.budget || `$${budget.toLocaleString()}`,
                          stores,
                          overrides.colorScheme || colorScheme
                        );
                        setProducts(recommendedProducts);
                      } catch (error) {
                        console.error("Fetch products error:", error);
                      } finally {
                        setIsFetchingProducts(false);
                      }
                    }}
                  />
                </div>

                <div className="lg:col-span-2 space-y-8">
                  {isFetchingProducts ? (
                    <div className="h-[400px] flex flex-col items-center justify-center space-y-4 bg-zinc-50 rounded-[3rem] border border-dashed border-zinc-200">
                      <Loader2 className="animate-spin text-zinc-300" size={48} />
                      <p className="text-zinc-400 font-medium italic">Finding the perfect pieces for your budget...</p>
                    </div>
                  ) : (
                    <ProductList products={products} />
                  )}
                </div>
              </section>
            )}
          </>
        ) : currentPage === 'about' ? (
          <AboutPage onBack={() => setCurrentPage('home')} />
        ) : currentPage === 'privacy' ? (
          <PrivacyPage onBack={() => setCurrentPage('home')} />
        ) : (
          <TermsPage onBack={() => setCurrentPage('home')} />
        )}
      </main>

      <footer className="bg-zinc-900 text-white py-24 mt-24">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-2 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-zinc-900">
                <Sparkles size={20} />
              </div>
              <span className="text-xl font-bold tracking-tight uppercase">Mirage</span>
            </div>
            <p className="text-zinc-400 max-w-sm leading-relaxed">
              Empowering homeowners to visualize their dream spaces using state-of-the-art artificial intelligence.
            </p>
          </div>
          <div className="space-y-4">
            <h4 className="font-bold text-sm uppercase tracking-widest">Product</h4>
            <ul className="space-y-2 text-zinc-400 text-sm">
              <li><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-white transition-colors">Design</button></li>
              <li><button onClick={() => document.getElementById('transformation')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-white transition-colors">Showcase</button></li>
              <li><button onClick={() => document.getElementById('recommendations')?.scrollIntoView({ behavior: 'smooth' })} className="hover:text-white transition-colors">Products</button></li>
            </ul>
          </div>
          <div className="space-y-4">
            <h4 className="font-bold text-sm uppercase tracking-widest">Company</h4>
            <ul className="space-y-2 text-zinc-400 text-sm">
              <li><button onClick={() => setCurrentPage('about')} className="hover:text-white transition-colors">About</button></li>
              <li><button onClick={() => setCurrentPage('privacy')} className="hover:text-white transition-colors">Privacy</button></li>
              <li><button onClick={() => setCurrentPage('terms')} className="hover:text-white transition-colors">Terms</button></li>
            </ul>
          </div>
        </div>
      </footer>
    </motion.div>
  </div>
  </ErrorBoundary>
  );
}
