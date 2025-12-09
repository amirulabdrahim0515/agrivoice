import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createBlob, decodeAudioData, decode } from '../services/audioUtils';
import { Mic, MicOff, Activity, Volume2, AlertCircle } from 'lucide-react';

const LiveAudioSession: React.FC = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking'>('idle');
  const [volume, setVolume] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Audio Context Refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  
  // To update volume visualization
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const startSession = async () => {
    if (isConnected || status === 'connecting') return;

    setStatus('connecting');
    setError(null);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    nextStartTimeRef.current = 0;
    
    try {
      // Create contexts
      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      // Resume contexts if suspended (browser autoplay policy)
      if (inputAudioContext.state === 'suspended') await inputAudioContext.resume();
      if (outputAudioContext.state === 'suspended') await outputAudioContext.resume();

      inputAudioContextRef.current = inputAudioContext;
      outputAudioContextRef.current = outputAudioContext;

      const outputNode = outputAudioContext.createGain();
      outputNode.connect(outputAudioContext.destination);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          channelCount: 1,
          sampleRate: 16000,
        } 
      });
      streamRef.current = stream;

      // Setup Volume Visualization
      const analyzer = inputAudioContext.createAnalyser();
      analyzer.fftSize = 256;
      analyzerRef.current = analyzer;
      const source = inputAudioContext.createMediaStreamSource(stream);
      source.connect(analyzer);
      visualizeVolume();

      // Connect to Gemini Live
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            console.log("Live Session Opened");
            setIsConnected(true);
            setStatus('listening');

            // Setup Input Processing
            const inputSource = inputAudioContext.createMediaStreamSource(stream);
            const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              if (!sessionPromiseRef.current) return;
              
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              
              sessionPromiseRef.current.then((session) => {
                try {
                  session.sendRealtimeInput({ media: pcmBlob });
                } catch (e) {
                  console.error("Error sending input:", e);
                }
              }).catch(e => {
                  // Ignore errors from cancelled sessions
              });
            };

            inputSource.connect(scriptProcessor);
            // Connect to a mute node to avoid feedback but keep the processor alive
            const silence = inputAudioContext.createGain();
            silence.gain.value = 0;
            scriptProcessor.connect(silence);
            silence.connect(inputAudioContext.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            
            if (base64EncodedAudioString) {
              setStatus('speaking');
              const currentCtx = outputAudioContextRef.current;
              if (!currentCtx) return;

              nextStartTimeRef.current = Math.max(
                nextStartTimeRef.current,
                currentCtx.currentTime
              );

              try {
                const audioBuffer = await decodeAudioData(
                    decode(base64EncodedAudioString),
                    currentCtx,
                    24000,
                    1
                );

                const source = currentCtx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputNode);
                
                source.addEventListener('ended', () => {
                    sourcesRef.current.delete(source);
                    if (sourcesRef.current.size === 0) {
                        setStatus('listening');
                    }
                });

                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                sourcesRef.current.add(source);
              } catch (decodeErr) {
                  console.error("Audio decode error:", decodeErr);
              }
            }

            const interrupted = message.serverContent?.interrupted;
            if (interrupted) {
                console.log("Interrupted!");
                sourcesRef.current.forEach(s => {
                    try { s.stop(); } catch(e) {}
                });
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                setStatus('listening');
            }
          },
          onclose: () => {
            console.log("Session Closed");
            setIsConnected(false);
            setStatus('idle');
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            setIsConnected(false);
            setStatus('idle');
            setError("Connection failed. Please try again.");
            cleanupResources();
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
          },
          systemInstruction: "You are AgriVoice, a friendly assistant for smallholder farmers. Speak simply, clearly, and concisely. Offer practical advice about crops, weather, and pests.",
        }
      });

      sessionPromiseRef.current = sessionPromise;

    } catch (e) {
      console.error("Failed to start session:", e);
      setStatus('idle');
      setError("Could not access microphone or connect.");
      cleanupResources();
    }
  };

  const cleanupResources = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (inputAudioContextRef.current) {
        inputAudioContextRef.current.close().catch(() => {});
        inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
        outputAudioContextRef.current.close().catch(() => {});
        outputAudioContextRef.current = null;
    }

    if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
    }
    
    sourcesRef.current.forEach(s => {
        try { s.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();
  };

  const stopSession = () => {
    cleanupResources();
    sessionPromiseRef.current?.then(session => {
        // @ts-ignore
        if(session.close) {
            try { session.close(); } catch(e) { console.error("Error closing session:", e); }
        }
    }).catch(() => {});
    
    sessionPromiseRef.current = null;
    setIsConnected(false);
    setStatus('idle');
  };

  const visualizeVolume = () => {
    if (!analyzerRef.current) return;
    const dataArray = new Uint8Array(analyzerRef.current.frequencyBinCount);
    analyzerRef.current.getByteFrequencyData(dataArray);
    
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
    }
    const average = sum / dataArray.length;
    setVolume(average); 

    animationFrameRef.current = requestAnimationFrame(visualizeVolume);
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 space-y-8">
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-green-900">Voice Assistant</h2>
        <p className="text-gray-600">Talk to AgriVoice for instant help</p>
      </div>

      <div className="relative">
        {isConnected && (
            <>
                <div 
                    className="absolute inset-0 rounded-full bg-green-200 opacity-50 blur-xl transition-all duration-100"
                    style={{ transform: `scale(${1 + (volume / 100)})` }}
                />
                <div 
                    className="absolute inset-0 rounded-full bg-green-400 opacity-30 blur-2xl animate-pulse"
                />
            </>
        )}

        <button
          onClick={isConnected ? stopSession : startSession}
          disabled={status === 'connecting'}
          className={`relative z-10 w-32 h-32 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 ${
            isConnected 
              ? 'bg-red-500 hover:bg-red-600' 
              : 'bg-green-600 hover:bg-green-700'
          }`}
        >
          {isConnected ? (
            <MicOff className="w-12 h-12 text-white" />
          ) : (
            <Mic className="w-12 h-12 text-white" />
          )}
        </button>
      </div>

      <div className="h-12 flex flex-col items-center justify-center space-y-2">
        {error && (
            <div className="flex items-center text-red-600 text-sm font-medium">
                <AlertCircle className="w-4 h-4 mr-1" />
                {error}
            </div>
        )}
        {status === 'connecting' && <span className="text-green-700 font-medium animate-pulse">Connecting...</span>}
        {status === 'listening' && (
            <div className="flex items-center space-x-2 text-green-700">
                <Activity className="w-5 h-5 animate-bounce" />
                <span className="font-medium">Listening...</span>
            </div>
        )}
        {status === 'speaking' && (
            <div className="flex items-center space-x-2 text-blue-600">
                <Volume2 className="w-5 h-5 animate-pulse" />
                <span className="font-medium">Speaking...</span>
            </div>
        )}
        {status === 'idle' && !error && <span className="text-gray-400">Tap microphone to start</span>}
      </div>
      
      <div className="p-4 bg-green-50 rounded-lg border border-green-100 text-sm text-green-800 max-w-sm">
        <p><strong>Try asking:</strong> "How do I treat aphids on my maize?" or "Is it going to rain in Nairobi today?"</p>
      </div>
    </div>
  );
};

export default LiveAudioSession;