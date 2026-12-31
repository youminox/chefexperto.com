"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  type FormEvent,
} from "react";
import { CHAT_ENDPOINT, OPEN_CHAT_EVENT } from "@/lib/chat-constants";
import { detectUserAmazonRegion, type AmazonStoreRegion } from "@/lib/amazon";

const STORAGE_VISITOR_KEY = "ce_chat_visitor_v1";
const STORAGE_SESSION_KEY = "ce_chat_session_v1";
const STORAGE_MESSAGES_KEY = "ce_chat_messages_v1";

export interface ChatArticleCard {
  slug: string;
  title: string;
  category: string;
  categoryName: string;
  url: string;
  image: string;
  excerpt: string;
}

export interface ChatProductCard {
  id: string;
  asin?: string | null;
  badge: string;
  title: string;
  subtitle?: string;
  url: string;
  ctaLabel: string;
  image?: string | null;
  price_display?: string | null;
  list_price_display?: string | null;
  savings_percentage?: number | null;
  in_stock?: boolean | null;
  is_out_of_stock?: boolean | null;
  live?: boolean;
  region?: AmazonStoreRegion;
  storeName?: string;
  fetched_at?: string | null;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendedArticles?: ChatArticleCard[];
  recommendedProducts?: ChatProductCard[];
  suggestedOptions?: string[];
  createdAt: string;
}

const INITIAL_QUICK_OPTIONS = [
  "🍳 Receta rápida y deliciosa en menos de 20 minutos",
  "🥘 ¿Cuál es la mejor sartén antiadherente sin teflón?",
  "🔄 ¿Con qué puedo sustituir un ingrediente que me falta?",
  "🌎 Recetas tradicionales de España, México y Colombia",
  "🌡️ Tiempos y temperaturas para pechuga de pollo jugosa",
  "🧊 ¿Cuánto dura el arroz o pollo cocido en el refrigerador?",
  "🍰 Trucos de repostería: harinas y salsa bechamel sin grumos",
];

const DEFAULT_WELCOME =
  "¡Hola! 👋 Soy tu Chef y Asesor Culinario IA de Chef Experto. Pregúntame sobre nuestras recetas verificadas del mundo, sustitutos de ingredientes, técnicas de cocina, tiempos de cocción o reseñas de sartenes y utensilios.";

function ChatProductImage({ src, alt }: { src?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-16 h-16 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 text-xl">
        🍳
      </div>
    );
  }

  return (
    <div className="w-16 h-16 rounded-xl bg-white border border-amber-200/90 p-1 flex items-center justify-center shrink-0 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export default function ChefChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isEnabled, setIsEnabled] = useState(true);
  const [showTeaser, setShowTeaser] = useState(true);
  const [visitorId, setVisitorId] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [welcomeMessage, setWelcomeMessage] = useState(DEFAULT_WELCOME);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [amazonRegion, setAmazonRegion] = useState<AmazonStoreRegion>("ES");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingPromptRef = useRef<string | null>(null);

  useEffect(() => {
    setAmazonRegion(detectUserAmazonRegion());

    try {
      let vid = localStorage.getItem(STORAGE_VISITOR_KEY);
      if (!vid) {
        vid =
          "ce-" +
          Math.random().toString(36).slice(2, 10) +
          "-" +
          Date.now().toString(36);
        localStorage.setItem(STORAGE_VISITOR_KEY, vid);
      }
      setVisitorId(vid);

      const savedSession = localStorage.getItem(STORAGE_SESSION_KEY);
      if (savedSession) setSessionId(savedSession);

      const savedMessages = localStorage.getItem(STORAGE_MESSAGES_KEY);
      if (savedMessages) {
        const parsed = JSON.parse(savedMessages);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }

    fetch(CHAT_ENDPOINT, { method: "GET" })
      .then((r) => r.json())
      .then((data) => {
        if (typeof data?.is_enabled === "boolean") {
          setIsEnabled(data.is_enabled);
        }
        if (data?.welcome_message) {
          setWelcomeMessage(data.welcome_message);
        }
      })
      .catch(() => {
        // fallback to default enabled
      });
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 80);
    }
  }, [messages, isOpen, isLoading]);

  const persistMessages = useCallback(
    (nextMessages: ChatMessage[], nextSessionId?: string | null) => {
      setMessages(nextMessages);
      try {
        localStorage.setItem(
          STORAGE_MESSAGES_KEY,
          JSON.stringify(nextMessages.slice(-24))
        );
        if (nextSessionId) {
          localStorage.setItem(STORAGE_SESSION_KEY, nextSessionId);
        }
      } catch {
        // ignore
      }
    },
    []
  );

  const trackArticleClick = (
    targetUrl: string,
    article?: { slug?: string; title?: string; category?: string }
  ) => {
    try {
      fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "track_click",
          session_id: sessionId,
          visitor_id: visitorId,
          article_slug: article?.slug || null,
          article_title: article?.title || null,
          category: article?.category || null,
          target_url: targetUrl,
          page_url:
            typeof window !== "undefined"
              ? window.location.href
              : "https://chefexperto.com/",
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore
    }
  };

  const sendMessage = useCallback(
    async (textToSend: string) => {
      const trimmed = textToSend.trim();
      if (!trimmed || isLoading) return;

      const userMsg: ChatMessage = {
        id: "u-" + Date.now(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      const updatedWithUser = [...messages, userMsg];
      persistMessages(updatedWithUser, sessionId);
      setInput("");
      setIsLoading(true);

      try {
        const historyPayload = updatedWithUser.slice(-8).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await fetch(CHAT_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "chat",
            session_id: sessionId,
            visitor_id: visitorId,
            region: amazonRegion,
            message: trimmed,
            history: historyPayload.slice(0, -1),
            page_url:
              typeof window !== "undefined"
                ? window.location.href
                : "https://chefexperto.com/",
            user_agent:
              typeof navigator !== "undefined" ? navigator.userAgent : "",
          }),
        });

        const data = await res.json();
        const newSessId = data.session_id || sessionId;
        if (newSessId && newSessId !== sessionId) {
          setSessionId(newSessId);
        }

        const assistantMsg: ChatMessage = {
          id: "a-" + Date.now(),
          role: "assistant",
          content:
            data.reply ||
            "Puedes explorar nuestras recetas y guías paso a paso en [Chef Experto](https://chefexperto.com/).",
          recommendedArticles: Array.isArray(data.recommended_articles)
            ? data.recommended_articles
            : [],
          recommendedProducts: Array.isArray(data.recommended_products)
            ? data.recommended_products
            : [],
          suggestedOptions: Array.isArray(data.suggested_options)
            ? data.suggested_options
            : [],
          createdAt: new Date().toISOString(),
        };

        persistMessages([...updatedWithUser, assistantMsg], newSessId);
      } catch {
        const fallbackMsg: ChatMessage = {
          id: "a-err-" + Date.now(),
          role: "assistant",
          content:
            "En este momento hubo una demora en la conexión. Puedes explorar gratis nuestras guías y recetas verificadas en [Chef Experto](https://chefexperto.com/).",
          suggestedOptions: ["Intentar de nuevo"],
          createdAt: new Date().toISOString(),
        };
        persistMessages([...updatedWithUser, fallbackMsg], sessionId);
      } finally {
        setIsLoading(false);
      }
    },
    [amazonRegion, isLoading, messages, persistMessages, sessionId, visitorId]
  );

  useEffect(() => {
    const handleOpenEvent = (ev: Event) => {
      const customEv = ev as CustomEvent<{ prompt?: string }>;
      setIsOpen(true);
      setShowTeaser(false);
      if (customEv.detail?.prompt) {
        pendingPromptRef.current = customEv.detail.prompt;
      }
    };
    window.addEventListener(OPEN_CHAT_EVENT, handleOpenEvent);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, handleOpenEvent);
  }, []);

  useEffect(() => {
    if (isOpen && pendingPromptRef.current && !isLoading) {
      const p = pendingPromptRef.current;
      pendingPromptRef.current = null;
      sendMessage(p);
    }
  }, [isOpen, isLoading, sendMessage]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleResetChat = () => {
    setMessages([]);
    setSessionId(null);
    try {
      localStorage.removeItem(STORAGE_MESSAGES_KEY);
      localStorage.removeItem(STORAGE_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const toLocalOrFullHref = (url: string) => {
    if (
      typeof window !== "undefined" &&
      window.location.hostname === "localhost"
    ) {
      return url.replace(/^https?:\/\/(www\.)?chefexperto\.com/i, "") || "/";
    }
    return url;
  };

  const toImageSrc = (imgUrl: string) => {
    if (!imgUrl) return "/images/sarten-antiadherente-sin-teflon.jpg";
    return imgUrl.replace(/^https?:\/\/(www\.)?chefexperto\.com/i, "");
  };

  const renderFormattedContent = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, lineIdx) => {
      if (!line.trim()) {
        return <div key={lineIdx} className="h-2" />;
      }

      const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*]+\*\*)/g;
      const parts = line.split(tokenRegex);

      return (
        <p key={lineIdx} className="leading-relaxed mb-1.5 last:mb-0">
          {parts.map((part, i) => {
            const linkMatch = part.match(
              /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/
            );
            if (linkMatch) {
              const [, label, url] = linkMatch;
              return (
                <a
                  key={i}
                  href={toLocalOrFullHref(url)}
                  onClick={() => trackArticleClick(url, { title: label })}
                  className="inline-flex items-center gap-1 font-bold text-[#b91c1c] underline decoration-[#f59e0b] decoration-2 underline-offset-2 hover:text-[#7f1d1d] transition-colors"
                >
                  <span>{label}</span>
                  <span aria-hidden="true">→</span>
                </a>
              );
            }

            const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
            if (boldMatch) {
              return (
                <strong key={i} className="font-bold text-[#111827]">
                  {boldMatch[1]}
                </strong>
              );
            }

            return <span key={i}>{part}</span>;
          })}
        </p>
      );
    });
  };

  if (!isEnabled) return null;

  const latestAssistantMsg =
    messages.length > 0 && messages[messages.length - 1].role === "assistant"
      ? messages[messages.length - 1]
      : null;

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[415px] h-[590px] max-h-[82vh] rounded-3xl bg-white border border-[#f5d0c8] shadow-2xl flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Chef y Asesor Culinario IA Chef Experto"
        >
          {/* Header */}
          <div
            className="px-4 py-3.5 text-white flex items-center justify-between gap-3 shrink-0"
            style={{
              background:
                "linear-gradient(135deg, #7f1d1d 0%, #b91c1c 55%, #dc2626 100%)",
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-10 h-10 rounded-full bg-white/15 border border-white/30 grid place-items-center shrink-0">
                <span className="text-xl" aria-hidden="true">
                  👨‍🍳
                </span>
                <span
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#8CC63F] border-2 border-[#7f1d1d]"
                  title="En línea"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-[15px] leading-tight truncate text-white">
                    Chef Experto IA · Cocina
                  </h3>
                  <span className="inline-flex items-center whitespace-nowrap shrink-0 leading-none text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-amber-300 text-gray-950">
                    En línea
                  </span>
                </div>
                <p className="text-xs text-red-100 truncate mt-0.5">
                  Recetas · técnicas · utensilios
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetChat}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center text-xs text-white transition-colors cursor-pointer"
                  title="Reiniciar conversación"
                  aria-label="Reiniciar conversación"
                >
                  ↺
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center text-sm font-bold text-white transition-colors cursor-pointer"
                aria-label="Cerrar chat"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div
            className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#fff9f6]"
            data-lenis-prevent
          >
            {/* Welcome Bubble */}
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-full bg-[#b91c1c] text-white grid place-items-center text-xs font-bold shrink-0 mt-0.5">
                👨‍🍳
              </div>
              <div className="rounded-2xl rounded-tl-sm bg-white border border-[#f3d5ce] p-3.5 text-[13.5px] text-[#111827] shadow-xs max-w-[88%]">
                <p className="leading-relaxed">{welcomeMessage}</p>
              </div>
            </div>

            {/* Initial Quick Options */}
            {messages.length === 0 && !isLoading && (
              <div className="pl-9 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#574844]">
                  Consultas frecuentes en la cocina:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {INITIAL_QUICK_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => sendMessage(opt)}
                      className="text-left text-xs font-semibold px-3 py-2 rounded-xl bg-white border border-[#f0c7be] text-[#7f1d1d] hover:bg-[#b91c1c] hover:text-white hover:border-[#b91c1c] transition-all shadow-2xs cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation History */}
            {messages.map((msg) => (
              <div key={msg.id} className="space-y-2.5">
                {msg.role === "user" ? (
                  <div className="flex justify-end">
                    <div className="rounded-2xl rounded-tr-sm bg-[#b91c1c] text-white px-3.5 py-2.5 text-[13.5px] max-w-[85%] shadow-xs">
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[#b91c1c] text-white grid place-items-center text-xs font-bold shrink-0 mt-0.5">
                      👨‍🍳
                    </div>
                    <div className="space-y-2.5 max-w-[88%] min-w-0">
                      <div className="rounded-2xl rounded-tl-sm bg-white border border-[#f3d5ce] p-3.5 text-[13.5px] text-[#1f2937] shadow-xs">
                        {renderFormattedContent(msg.content)}
                      </div>

                      {/* Recommended Amazon Equipment / Products Cards */}
                      {msg.recommendedProducts &&
                        msg.recommendedProducts.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900 px-0.5">
                              🛒 Equipamiento recomendado en Amazon
                            </p>
                            {msg.recommendedProducts.map((prod) => {
                              const showLiveESPrice =
                                prod.region === "ES" &&
                                prod.live === true &&
                                Boolean(prod.price_display);
                              const showSavings =
                                showLiveESPrice &&
                                typeof prod.savings_percentage === "number" &&
                                prod.savings_percentage > 0;
                              const showListPrice =
                                showLiveESPrice &&
                                Boolean(prod.list_price_display) &&
                                prod.list_price_display !== prod.price_display;

                              return (
                                <div
                                  key={prod.id + (prod.asin || "")}
                                  className="rounded-2xl bg-gradient-to-b from-[#fffdf8] to-white border border-amber-300/90 p-3 shadow-xs hover:border-amber-500 transition-all"
                                >
                                  <div className="flex items-start gap-2.5">
                                    <ChatProductImage
                                      src={
                                        prod.region === "ES" && prod.live
                                          ? prod.image
                                          : null
                                      }
                                      alt={prod.title}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <span className="inline-block rounded-full bg-amber-100 border border-amber-300/80 px-2 py-0.5 text-[10px] font-extrabold text-amber-950 leading-tight mb-1">
                                        {prod.badge}
                                      </span>
                                      <h4 className="font-extrabold text-xs text-[#111827] line-clamp-2 leading-snug">
                                        {prod.title}
                                      </h4>

                                      {showLiveESPrice && (
                                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                          <span className="text-sm font-extrabold text-gray-950">
                                            {prod.price_display}
                                          </span>
                                          {showListPrice && (
                                            <span className="text-[10px] text-gray-400 line-through">
                                              {prod.list_price_display}
                                            </span>
                                          )}
                                          {showSavings && (
                                            <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                              -{prod.savings_percentage}%
                                            </span>
                                          )}
                                        </div>
                                      )}

                                      {prod.region === "ES" &&
                                        prod.live === true &&
                                        (prod.is_out_of_stock ? (
                                          <span className="mt-1 inline-block text-[10px] font-bold text-amber-800">
                                            ⚠️ Temporalmente sin stock
                                          </span>
                                        ) : prod.in_stock &&
                                          prod.price_display ? (
                                          <span className="mt-0.5 inline-block text-[10px] font-bold text-emerald-700">
                                            ✓ En stock
                                          </span>
                                        ) : null)}
                                    </div>
                                  </div>

                                  <a
                                    href={prod.url}
                                    target="_blank"
                                    rel="nofollow sponsored noopener noreferrer"
                                    onClick={() =>
                                      trackArticleClick(prod.url, {
                                        slug: prod.id,
                                        title: prod.title,
                                        category: "amazon-product",
                                      })
                                    }
                                    className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-gray-950 font-extrabold text-xs py-2 px-3 transition-colors shadow-2xs"
                                  >
                                    <span>
                                      {prod.ctaLabel ||
                                        `Ver en ${prod.storeName || "Amazon"}`}
                                    </span>
                                    <span aria-hidden="true">→</span>
                                  </a>
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {/* Recommended Article/Recipe Cards */}
                      {msg.recommendedArticles &&
                        msg.recommendedArticles.length > 0 && (
                          <div className="space-y-2">
                            {msg.recommendedArticles.map((article) => (
                              <div
                                key={article.slug}
                                className="rounded-2xl bg-white border border-[#f0c7be] p-3 shadow-xs hover:border-[#b91c1c] transition-all"
                              >
                                <div className="flex items-center gap-3">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={toImageSrc(article.image)}
                                    alt={article.title}
                                    className="w-16 h-16 rounded-xl object-cover bg-[#fff1ed] shrink-0 border border-[#f3d5ce]"
                                    loading="lazy"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#b91c1c] block truncate">
                                      {article.categoryName}
                                    </span>
                                    <h4 className="font-extrabold text-xs sm:text-[13px] text-[#111827] line-clamp-2 leading-snug">
                                      {article.title}
                                    </h4>
                                  </div>
                                </div>
                                <a
                                  href={toLocalOrFullHref(article.url)}
                                  onClick={() =>
                                    trackArticleClick(article.url, {
                                      slug: article.slug,
                                      title: article.title,
                                      category: article.category,
                                    })
                                  }
                                  className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#dc2626] to-[#991b1b] hover:from-[#991b1b] hover:to-[#7f1d1d] text-white font-extrabold text-xs py-2 px-3 transition-colors shadow-2xs"
                                >
                                  <span>Ver receta / guía completa</span>
                                  <span aria-hidden="true">→</span>
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {/* Suggested Follow-up Options */}
            {latestAssistantMsg &&
              latestAssistantMsg.suggestedOptions &&
              latestAssistantMsg.suggestedOptions.length > 0 &&
              !isLoading && (
                <div className="pl-9 flex flex-wrap gap-1.5 pt-1">
                  {latestAssistantMsg.suggestedOptions.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessage(opt)}
                      className="text-left text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-[#b91c1c]/35 text-[#7f1d1d] hover:bg-[#b91c1c] hover:text-white transition-colors cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}

            {/* Loading Indicator */}
            {isLoading && (
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#b91c1c] text-white grid place-items-center text-xs font-bold shrink-0">
                  👨‍🍳
                </div>
                <div className="rounded-2xl bg-white border border-[#f3d5ce] px-4 py-3 text-xs text-[#574844] flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#dc2626] animate-bounce" />
                  <span
                    className="inline-block w-2 h-2 rounded-full bg-[#f59e0b] animate-bounce"
                    style={{ animationDelay: "150ms" }}
                  />
                  <span
                    className="inline-block w-2 h-2 rounded-full bg-[#8CC63F] animate-bounce"
                    style={{ animationDelay: "300ms" }}
                  />
                  <span className="ml-1 font-medium">
                    Buscando receta y consejo del chef...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-[#f3d5ce] flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pregunta sobre recetas, ingredientes, técnicas o sartenes..."
              disabled={isLoading}
              className="flex-1 rounded-full border border-[#ebbfb5] bg-[#fff9f6] px-4 py-2.5 text-[13.5px] text-[#111827] placeholder:text-[#6b7280] focus:outline-none focus:border-[#b91c1c]"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="w-10 h-10 rounded-full bg-[#b91c1c] hover:bg-[#7f1d1d] disabled:opacity-45 text-white grid place-items-center shrink-0 transition-colors cursor-pointer"
              aria-label="Enviar consulta"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Floating Callout Pill + Main Trigger Button */}
      <div className="flex items-center gap-2.5">
        {!isOpen && showTeaser && (
          <div className="hidden sm:flex items-center gap-2 rounded-2xl bg-white border border-[#f0c7be] shadow-lg px-3.5 py-2 text-xs font-semibold text-[#111827]">
            <button
              type="button"
              onClick={() => {
                setIsOpen(true);
                setShowTeaser(false);
              }}
              className="flex items-center gap-2 text-left cursor-pointer"
            >
              <span className="inline-block w-2 h-2 rounded-full bg-[#8CC63F] animate-pulse" />
              <span>
                ¿Qué cocinamos hoy?{" "}
                <strong className="text-[#b91c1c]">
                  Pregúntale al Chef IA →
                </strong>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowTeaser(false)}
              className="text-[#6b7280] hover:text-[#111827] ml-1 text-[11px] cursor-pointer"
              aria-label="Ocultar aviso"
            >
              ✕
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setIsOpen(!isOpen);
            setShowTeaser(false);
          }}
          className="group relative flex items-center gap-2.5 rounded-full px-4 py-3 sm:px-5 sm:py-3.5 text-white font-extrabold text-sm shadow-xl hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer"
          style={{
            background:
              "linear-gradient(135deg, #7f1d1d 0%, #b91c1c 55%, #dc2626 100%)",
            boxShadow: "0 14px 30px -6px rgba(185, 28, 28, 0.65)",
          }}
          aria-label={
            isOpen
              ? "Cerrar Chef Experto IA"
              : "Abrir Chef y Asesor Culinario IA"
          }
        >
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-300" />
          </span>
          <span>{isOpen ? "Cerrar Chef IA" : "Chef Experto IA"}</span>
          <span className="text-base" aria-hidden="true">
            👨‍🍳
          </span>
        </button>
      </div>
    </div>
  );
}
