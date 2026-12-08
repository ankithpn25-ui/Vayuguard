import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import type {
  AqiDashboardData,
  ChatMessage,
  UserHealthProfile,
} from '../types.ts';

interface AskVayuGuardChatProps {
  aqiData: AqiDashboardData;
  profile: UserHealthProfile;
}

export const AskVayuGuardChat: React.FC<AskVayuGuardChatProps> = ({
  aqiData,
  profile,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const starterPrompts = [
    'Is it safe to cycle at 6 PM?',
    `What does ${aqiData.pollutants[0]?.value ?? ''} µg/m³ PM2.5 mean for ${profile.sensitivity}?`,
    'Which local ward has the lowest exposure right now?',
  ];

  const handleSend = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory,
          aqiData,
          profile,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Unable to get response from VayuGuard.');
      }

      const modelMsg: ChatMessage = {
        id: `${Date.now()}-m`,
        role: 'model',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Network error contacting Ask VayuGuard.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      id="ask-vayuguard"
      className="flex h-full min-h-[520px] flex-col justify-between rounded-xl border border-slate-800 bg-[#0E141F] p-6"
    >
      <div className="border-b border-slate-800 pb-4">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Ask VayuGuard
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Grounded in {aqiData.displayName} (AQI {aqiData.aqi}) · {profile.ageGroup} ·{' '}
          {profile.sensitivity}
        </p>
      </div>

      {/* Message Feed */}
      <div
        ref={scrollRef}
        className="my-4 flex-1 space-y-3 overflow-y-auto pr-1 max-h-[340px]"
      >
        {messages.length === 0 ? (
          <div className="space-y-3 py-2">
            <p className="text-xs leading-relaxed text-slate-400">
              Ask a follow-up question about outdoor timing, respiratory protection, ward differences, or indoor air safety.
            </p>
            <div className="space-y-2">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void handleSend(prompt)}
                  className="block w-full text-left rounded-lg border border-slate-800 bg-[#070B11] px-3 py-2.5 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-slate-100 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg p-3 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-6 border border-cyan-500/30 bg-cyan-950/25 text-slate-100'
                  : 'mr-4 border border-slate-800 bg-[#070B11] text-slate-200'
              }`}
            >
              <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>{msg.role === 'user' ? 'You' : 'VayuGuard AI'}</span>
                <span>
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
          ))
        )}

        {sending && (
          <div className="mr-4 rounded-lg border border-slate-800 bg-[#070B11] p-3 text-xs text-slate-400">
            Analyzing local telemetry...
          </div>
        )}
      </div>

      {error && (
        <p className="mb-2 text-xs text-rose-400" role="alert">
          {error}
        </p>
      )}

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="flex items-center gap-2 border-t border-slate-800 pt-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about timing, masks, or symptoms..."
          aria-label="Ask VayuGuard a question"
          className="flex-1 rounded-lg border border-slate-800 bg-[#070B11] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="inline-flex items-center justify-center rounded-lg bg-cyan-500 px-3.5 py-2 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
};
