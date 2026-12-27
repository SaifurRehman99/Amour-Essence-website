import { useState, useCallback } from 'react';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface UseChatOptions {
  api?: string;
  initialMessages?: Message[];
  onError?: (error: Error) => void;
  [key: string]: any;
}

export function useChat(options: UseChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>(options.initialMessages || []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setInput(e.target.value);
  }, []);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      if (e && e.preventDefault) e.preventDefault();
      if (!input.trim() || isLoading) return;

      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: input.trim(),
      };

      const updated = [...messages, userMessage];
      setMessages(updated);
      setInput('');
      setIsLoading(true);

      try {
        const res = await fetch(options.api || '/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: updated }),
        });

        if (res.ok) {
          const text = await res.text();
          setMessages((prev) => [
            ...prev,
            {
              id: (Date.now() + 1).toString(),
              role: 'assistant',
              content: text || 'Thank you for your question. As Amour Essence perfumer, I recommend exploring our collection.',
            },
          ]);
        } else {
          throw new Error('Chat API returned an error');
        }
      } catch (err: any) {
        if (options.onError) {
          options.onError(err);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [input, isLoading, messages, options]
  );

  return {
    messages,
    input,
    setInput,
    handleInputChange,
    handleSubmit,
    isLoading,
  };
}
