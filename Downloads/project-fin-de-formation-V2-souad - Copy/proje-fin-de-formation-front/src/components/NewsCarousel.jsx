import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const NewsCarousel = ({ articles = [] }) => {
    const [index, setIndex] = useState(0);
    const timerRef = useRef(null);

    const next = () => setIndex((prev) => (prev + 1) % articles.length);
    const prev = () => setIndex((prev) => (prev - 1 + articles.length) % articles.length);

    useEffect(() => {
        timerRef.current = setInterval(next, 5000);
        return () => clearInterval(timerRef.current);
    }, [articles.length]);

    if (!articles.length) return null;

    return (
        <div className="relative w-full max-w-7xl mx-auto overflow-hidden rounded-3xl h-[550px] group shadow-2xl">
            <AnimatePresence mode="wait">
                <motion.div
                    key={articles[index].id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.6, ease: "easeInOut" }}
                    className="absolute inset-0"
                >
                    {/* Background Image */}
                    <img
                        src={articles[index].image_url || "/placeholder.svg"}
                        alt={articles[index].title}
                        className="w-full h-full object-cover"
                    />

                    {/* Dark Overlay Gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />

                    {/* Content */}
                    <div className="absolute bottom-0 left-0 right-0 p-10 md:p-14 text-white">
                        <motion.div
                            initial={{ y: 30, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.3, duration: 0.5 }}
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <span className="bg-accent px-3 py-1 rounded text-[11px] font-bold uppercase tracking-widest text-accent-foreground shadow-lg">
                                    {articles[index].sport || "Actualité"}
                                </span>
                                <span className="text-white/60 text-xs font-semibold backdrop-blur-sm bg-white/5 px-2 py-1 rounded">
                                    {new Date(articles[index].published_at).toLocaleDateString()}
                                </span>
                            </div>
                            <h2 className="text-3xl md:text-5xl font-heading font-black leading-tight mb-5 drop-shadow-2xl uppercase tracking-tighter max-w-4xl">
                                {articles[index].title}
                            </h2>
                            <p className="text-base md:text-lg text-white/80 line-clamp-2 max-w-3xl mb-4 font-medium leading-relaxed">
                                {articles[index].summary}
                            </p>
                        </motion.div>
                    </div>
                </motion.div>
            </AnimatePresence>

            {/* Navigation Controls */}
            <div className="absolute top-1/2 -translate-y-1/2 left-6 right-6 flex justify-between items-center z-20 pointer-events-none">
                <button
                    onClick={(e) => { e.stopPropagation(); prev(); }}
                    className="p-4 rounded-full bg-black/30 backdrop-blur-xl border border-white/10 text-white pointer-events-auto hover:bg-accent hover:text-accent-foreground transition-all opacity-0 group-hover:opacity-100 shadow-xl"
                >
                    <ChevronLeft className="w-7 h-7" />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); next(); }}
                    className="p-4 rounded-full bg-black/30 backdrop-blur-xl border border-white/10 text-white pointer-events-auto hover:bg-accent hover:text-accent-foreground transition-all opacity-0 group-hover:opacity-100 shadow-xl"
                >
                    <ChevronRight className="w-7 h-7" />
                </button>
            </div>

            {/* Pagination Dots */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-3 z-20">
                {articles.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => setIndex(i)}
                        className={`h-2 transition-all duration-500 rounded-full cursor-pointer ${i === index ? "w-10 bg-accent shadow-[0_0_15px_rgba(255,106,27,0.6)]" : "w-2 bg-white/30 hover:bg-white/50"
                            }`}
                    />
                ))}
            </div>
        </div>
    );
};
