
import { Accent } from "../types";

export class SpeechService {
  private recognition: any;
  private synthesis: SpeechSynthesis;
  private voices: SpeechSynthesisVoice[] = [];

  constructor() {
    this.synthesis = window.speechSynthesis;
    this.loadVoices();
    
    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
    }
  }

  private loadVoices() {
    this.voices = this.synthesis.getVoices();
    this.synthesis.onvoiceschanged = () => {
      this.voices = this.synthesis.getVoices();
    };
  }

  startListening(onResult: (text: string, isFinal: boolean) => void, onEnd: () => void) {
    if (!this.recognition) return;
    
    this.recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) onResult(finalTranscript, true);
      else if (interimTranscript) onResult(interimTranscript, false);
    };

    this.recognition.onend = onEnd;
    this.recognition.start();
  }

  stopListening() {
    if (this.recognition) this.recognition.stop();
  }

  speak(text: string, accent: Accent, onEnd?: () => void) {
    this.synthesis.cancel(); // Stop any current speech
    const utterance = new SpeechSynthesisUtterance(text);
    
    const preferredLang = accent === Accent.AMERICAN ? 'en-US' : 'en-GB';
    const voice = this.voices.find(v => v.lang.includes(preferredLang)) || this.voices.find(v => v.lang.includes('en'));
    
    if (voice) utterance.voice = voice;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    
    utterance.onend = () => {
      if (onEnd) onEnd();
    };
    
    this.synthesis.speak(utterance);
  }

  cancel() {
    this.synthesis.cancel();
    this.stopListening();
  }
}
