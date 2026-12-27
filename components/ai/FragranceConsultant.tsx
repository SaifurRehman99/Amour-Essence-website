"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Send, RotateCcw, MessageCircle, ExternalLink } from "lucide-react";
import Link from "next/link";
import Markdown from "react-markdown";

const INITIAL_WELCOME = {
  id: 'welcome',
  role: 'assistant' as const,
  content: 'Welcome to **Amour Essence**! ✨ I am your fragrance consultant. Whether you are looking for a fresh gentle citrus for university or the office, an alluring evening perfume, or need help choosing the perfect gift, tell me what you have in mind and I will help you find the ideal match.'
};

const SUGGESTIONS = [
  "🎁 Explore Curated Fragrance Bundles & Sets",
  "🌿 Fresh gentle citrus for university & office",
  "🌙 Rich evening & formal fragrance",
  "✨ Gift recommendation for someone special",
  "☀️ Long-lasting summer perfume"
];

export default function FragranceConsultant() {
  const [isOpen, setIsOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [messages, setMessages] = useState<Array<{ id: string; role: 'user' | 'assistant'; content: string }>>([
    INITIAL_WELCOME
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesRef = useRef(messages);
  const isTypingRef = useRef(isTyping);
  messagesRef.current = messages;
  isTypingRef.current = isTyping;

  const sendMessage = async (textToSend: string) => {
    const query = textToSend.trim();
    if (!query || isTypingRef.current) return;

    const currentMessages = messagesRef.current;
    const userMsg = { id: Date.now().toString(), role: 'user' as const, content: query };
    const nextHistory = [...currentMessages, userMsg];
    messagesRef.current = nextHistory;
    setMessages(nextHistory);
    setInputVal('');
    isTypingRef.current = true;
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: query,
          history: nextHistory,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate response');
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || "I am here to help you explore Amour Essence fragrances. What scent profile do you enjoy most?"
      }]);
    } catch (error) {
      console.error("AI Chat error:", error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I apologize, but our perfumery connection experienced a slight delay. Please ask again or connect directly with our team on [WhatsApp](https://wa.me/923148197278)."
      }]);
    } finally {
      isTypingRef.current = false;
      setIsTyping(false);
    }
  };

  const sendMessageRef = useRef(sendMessage);
  sendMessageRef.current = sendMessage;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputVal);
  };

  const handleReset = () => {
    messagesRef.current = [INITIAL_WELCOME];
    setMessages([INITIAL_WELCOME]);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isTyping]);

  useEffect(() => {
    const handleOpenConsultant = (e: Event) => {
      const customEvent = e as CustomEvent<{ message?: string }>;
      setIsOpen(true);
      if (customEvent.detail?.message) {
        sendMessageRef.current(customEvent.detail.message);
      }
    };
    window.addEventListener("open-fragrance-consultant", handleOpenConsultant);
    return () => {
      window.removeEventListener("open-fragrance-consultant", handleOpenConsultant);
    };
  }, []);

  return (
    <>
      <motion.button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-40 bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] p-2.5 sm:p-3.5 rounded-2xl shadow-md border border-[#A07C52]/40 hover:scale-105 transition-all ${isOpen ? 'hidden' : 'flex items-center justify-center gap-2 cursor-pointer'}`}
        aria-label="Open Fragrance Consultant"
      >
        <Sparkles size={17} className="sm:w-[18px] sm:h-[18px] text-[#FBF8F3] animate-pulse" />
        <span className="hidden sm:inline font-sans text-sm uppercase tracking-[0.04em] font-semibold pr-1 text-[#FBF8F3]">
          Fragrance Consultant
        </span>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-24px)] sm:w-[420px] max-w-md h-[min(520px,78svh)] sm:h-[580px] bg-[#FBF8F3] border border-[#A07C52]/35 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-[#2E211C] p-3 sm:p-3.5 border-b border-[#A07C52]/30 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#A07C52]/20 border border-[#A07C52]/40 flex items-center justify-center text-[#FBF8F3] shrink-0">
                  <Sparkles size={14} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-sans tracking-wide text-[#FBF8F3] text-sm font-semibold block">Amour Essence Consultant</span>
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#25D366]" />
                  </div>
                  <span className="text-sm text-[#FBF8F3] font-sans font-medium block">Haute Parfumerie • 25% Off Active</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={handleReset} 
                  title="Reset conversation"
                  className="text-[#FBF8F3] p-1.5 rounded-lg hover:bg-[#FBF8F3]/10 transition-colors"
                >
                  <RotateCcw size={15} />
                </button>
                <button 
                  onClick={() => setIsOpen(false)} 
                  className="text-[#FBF8F3] p-1.5 rounded-lg hover:bg-[#FBF8F3]/10 transition-colors"
                >
                  <X size={17} />
                </button>
              </div>
            </div>
            
            {/* Messages body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-[#2E211C]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3.5 rounded-xl text-base leading-relaxed max-w-[88%] font-medium ${
                    m.role === 'user'
                      ? 'bg-[#2E211C] border border-[#2E211C] text-[#FBF8F3] ml-auto'
                      : 'border border-[#A07C52]/30 bg-[#E9DFD1] text-[#2E211C]'
                  }`}
                >
                  <div className="markdown-body prose prose-p:leading-relaxed max-w-none text-base font-medium text-inherit">
                    <Markdown
                      components={{
                        a: ({node, ...props}) => {
                          const href = props.href || "#";
                          const isExternal = href.startsWith("http");
                          if (isExternal) {
                            return (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-inherit font-semibold underline underline-offset-2"
                              >
                                {props.children}
                                <ExternalLink size={12} />
                              </a>
                            );
                          }
                          return (
                            <Link
                              href={href}
                              onClick={() => setIsOpen(false)}
                              className="text-inherit font-semibold underline underline-offset-2"
                            >
                              {props.children}
                            </Link>
                          );
                        },
                        p: ({node, ...props}) => <p className="mb-2 last:mb-0 text-inherit" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc pl-4 mb-2 space-y-1 text-inherit" {...props} />,
                        li: ({node, ...props}) => <li className="mb-0.5 text-inherit" {...props} />,
                        strong: ({node, ...props}) => <strong className="font-semibold text-inherit" {...props} />
                      }}
                    >
                      {m.content}
                    </Markdown>
                  </div>
                </div>
              ))}

              {/* Quick suggestions on fresh conversation */}
              {messages.length === 1 && (
                <div className="pt-2">
                  <p className="text-sm uppercase font-sans text-[#2E211C] tracking-[0.04em] mb-2 font-semibold">Popular Inquiries:</p>
                  <div className="flex flex-col gap-1.5">
                    {SUGGESTIONS.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => sendMessage(s)}
                        className="text-left text-sm font-medium bg-[#E9DFD1]/60 hover:bg-[#E9DFD1] border border-[#A07C52]/30 hover:border-[#A07C52] text-[#2E211C] px-3 py-2 rounded-lg transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isTyping && (
                <div className="border border-[#A07C52]/30 bg-[#E9DFD1] p-3 rounded-xl text-sm font-medium text-[#2E211C] flex items-center gap-2 max-w-[85%]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A07C52] animate-ping" />
                  <span className="font-sans text-sm uppercase tracking-[0.04em] text-[#2E211C] font-medium">Consulting fragrances...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Contact Bar */}
            <div className="px-4 py-2 bg-[#E9DFD1]/70 border-t border-[#A07C52]/25 flex items-center justify-between text-sm font-medium text-[#2E211C]">
              <span className="text-sm font-medium text-[#2E211C]">Concierge:</span>
              <div className="flex items-center gap-3">
                <a
                  href="https://wa.me/923148197278"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#15803D] hover:text-[#166534] font-semibold transition-colors flex items-center gap-1 text-sm"
                >
                  <MessageCircle size={13} className="text-[#15803D]" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href="https://www.instagram.com/amour_essence.co?utm_source=qr&igsi=amo3Y3F0NzBsc3Fu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#2E211C] hover:underline font-medium transition-colors text-sm"
                >
                  Instagram
                </a>
              </div>
            </div>

            {/* Input Form */}
            <div className="p-3 bg-[#FBF8F3] border-t border-[#A07C52]/25">
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Ask in English or Roman Urdu..."
                  className="flex-1 bg-[#E9DFD1]/60 border border-[#A07C52]/35 rounded-xl px-4 py-2.5 text-sm font-medium text-[#2E211C] focus:outline-none focus:border-[#2E211C] placeholder:text-[#2E211C] font-sans"
                />
                <button
                  type="submit"
                  disabled={isTyping || !inputVal.trim()}
                  className="w-10 h-10 rounded-xl bg-[#2E211C] hover:bg-[#3F2E27] text-[#FBF8F3] font-semibold flex items-center justify-center transition-all disabled:opacity-40 flex-shrink-0 cursor-pointer"
                >
                  <Send size={15} className="text-[#FBF8F3]" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
