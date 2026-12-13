export interface VoicePlaybackController {
  stop: () => void;
}

/**
 * Speaks text using Fish Audio's deep male voice via `/api/tts/fish`,
 * falling back to browser `window.speechSynthesis` if Fish Audio is not configured.
 */
export async function playTourVoice(
  text: string,
  activeAudioRef: { current: HTMLAudioElement | null },
  cancelledRef?: { current: boolean }
): Promise<void> {
  stopTourVoice(activeAudioRef);

  if (typeof window === 'undefined') return;

  try {
    const res = await fetch('/api/tts/fish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });

    if (cancelledRef?.current) return;

    if (res.ok) {
      const blob = await res.blob();
      if (cancelledRef?.current) return;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      activeAudioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (activeAudioRef.current === audio) {
          activeAudioRef.current = null;
        }
      };
      await audio.play().catch(() => {});
      return;
    }
  } catch {
    // Fall through to browser speechSynthesis
  }

  if (cancelledRef?.current) return;

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.96;
    utterance.pitch = 0.85;
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /en/i.test(v.lang) && /daniel|alex|google uk english male|david/i.test(v.name)) ||
      voices.find((v) => /en/i.test(v.lang));
    if (preferred) utterance.voice = preferred;
    window.speechSynthesis.speak(utterance);
  }
}

export function stopTourVoice(activeAudioRef: { current: HTMLAudioElement | null }): void {
  if (activeAudioRef.current) {
    activeAudioRef.current.pause();
    activeAudioRef.current.currentTime = 0;
    activeAudioRef.current = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
