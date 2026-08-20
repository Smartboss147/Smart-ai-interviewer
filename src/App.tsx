/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, BrainCircuit } from 'lucide-react';

export default function App() {
  const [listening, setListening] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Check for SpeechRecognition support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = async (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript.trim()) {
          fetchSuggestion(transcript);
        }
        setListening(false);
      };

      recognitionRef.current.onend = () => {
        setListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const fetchSuggestion = async (question: string) => {
    setLoading(true);
    setSuggestion('');
    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const data = await response.json();
      setSuggestion(data.suggestion);
    } catch (error) {
      console.error('Error fetching suggestion:', error);
      setSuggestion('Sorry, I could not generate a suggestion.');
    } finally {
      setLoading(false);
    }
  };

  const toggleListening = () => {
    if (listening) {
      recognitionRef.current?.stop();
    } else {
      setSuggestion('');
      recognitionRef.current?.start();
      setListening(true);
    }
  };

  return (
    <div className="min-h-screen bg-white p-2 flex flex-col">
      <header className="flex items-center justify-between mb-2 border-b pb-1">
        <h1 className="text-base font-semibold text-gray-900 flex items-center gap-1">
          <BrainCircuit className="w-4 h-4 text-blue-600" />
          Coach
        </h1>
        <button
          onClick={toggleListening}
          className={`p-1.5 rounded-full ${listening ? 'bg-red-500 animate-pulse' : 'bg-blue-600'} text-white shadow-sm transition-all`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 overflow-y-auto">
        {loading && (
          <div className="text-xs text-gray-500 animate-pulse">Thinking...</div>
        )}
        {suggestion && (
          <div className="bg-blue-50 p-2 rounded-lg border border-blue-100 shadow-inner">
            <p className="text-xs text-gray-800 leading-relaxed font-medium">{suggestion}</p>
          </div>
        )}
      </main>
    </div>
  );
}
