import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

interface ReasoningLoaderProps {
    messages?: string[];
    className?: string;
}

const DEFAULT_MESSAGES = [
    "Analyzing context...",
    "Formulating response...",
    "Synthesizing information...",
    "Preparing insights...",
];

export function ReasoningLoader({ messages = DEFAULT_MESSAGES, className = "" }: ReasoningLoaderProps) {
    const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentMessageIndex((prev) => (prev + 1) % messages.length);
        }, 2000);

        return () => clearInterval(interval);
    }, [messages]);

    return (
        <div className={`flex flex-col items-center justify-center gap-3 ${className}`}>
            <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-purple-500/20 blur-xl animate-pulse" />
                <div className="relative bg-background/80 backdrop-blur-sm border border-border/50 shadow-lg rounded-full p-3">
                    <Sparkles className="w-5 h-5 text-primary animate-pulse" />
                </div>
            </div>
            <div className="h-6 overflow-hidden flex flex-col items-center">
                <span key={currentMessageIndex} className="text-sm font-medium text-muted-foreground animate-in slide-in-from-bottom-2 fade-in duration-500">
                    {messages[currentMessageIndex]}
                </span>
            </div>
        </div>
    );
}
