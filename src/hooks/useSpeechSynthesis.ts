import { useRef, useCallback } from 'react';

export function useSpeechSynthesis() {
  const lastSpokenRef = useRef<string>('');

  const speak = useCallback((text: string) => {
    if ('speechSynthesis' in window && text && text !== lastSpokenRef.current) {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      window.speechSynthesis.speak(utterance);
      lastSpokenRef.current = text;
    }
  }, []);

  const reset = useCallback(() => {
    lastSpokenRef.current = '';
    window.speechSynthesis.cancel();
  }, []);

  return { speak, reset };
}
