import React, { useState, useRef, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Volume2, Loader2, User, Bot } from 'lucide-react';
import { getChatResponse, generateSpeech } from '@/src/lib/gemini';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface ChatInterfaceProps {
  context: {
    style: string;
    budget: string;
    stores: string[];
    colorScheme: string;
    roomType: string;
  };
  onRegenerate: (overrides: any) => void;
  onFetchProducts: (overrides: any) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ context, onRegenerate, onFetchProducts }) => {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Hi! I'm your AI Interior Design Consultant. How can I help you refine your space today?" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await getChatResponse([...messages, userMessage], context);
      
      if (response.type === 'function_call') {
        if (response.name === 'redesign') {
          setMessages(prev => [...prev, { role: 'model', text: "Sure! I'm updating the design for you now..." }]);
          onRegenerate(response.args);
        } else if (response.name === 'get_new_products') {
          setMessages(prev => [...prev, { role: 'model', text: "I'm finding some new product recommendations for you..." }]);
          onFetchProducts(response.args);
        }
      } else {
        setMessages(prev => [...prev, { role: 'model', text: response.text }]);
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const playTTS = async (text: string) => {
    if (isSpeaking) return;
    setIsSpeaking(true);
    try {
      const audioUrl = await generateSpeech(text);
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.onended = () => setIsSpeaking(false);
        audio.play();
      } else {
        setIsSpeaking(false);
      }
    } catch (error) {
      console.error("TTS error:", error);
      setIsSpeaking(false);
    }
  };

  return (
    <div className="flex flex-col h-[500px] md:h-[600px] bg-white rounded-3xl border border-zinc-200 shadow-xl overflow-hidden">
      <div className="p-4 border-bottom bg-zinc-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-zinc-900 flex items-center justify-center text-white">
            <Bot size={18} />
          </div>
          <span className="font-semibold text-zinc-900">Design Assistant</span>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] p-4 rounded-2xl relative group ${
                  m.role === 'user' 
                    ? 'bg-zinc-900 text-white rounded-tr-none' 
                    : 'bg-zinc-100 text-zinc-800 rounded-tl-none'
                }`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</p>
                  {m.role === 'model' && (
                    <button 
                      onClick={() => playTTS(m.text)}
                      className="absolute -right-8 top-0 p-2 text-zinc-400 hover:text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Volume2 size={16} />
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-zinc-100 p-4 rounded-2xl rounded-tl-none">
                <Loader2 className="animate-spin text-zinc-400" size={20} />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t bg-white">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="flex gap-2"
        >
          <Input 
            placeholder="Ask to refine the design or for product links..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="rounded-xl border-zinc-200 focus:ring-zinc-900"
          />
          <Button type="submit" disabled={isLoading} className="rounded-xl bg-zinc-900 hover:bg-zinc-800">
            <Send size={18} />
          </Button>
        </form>
      </div>
    </div>
  );
};
