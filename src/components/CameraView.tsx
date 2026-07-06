import { useEffect, useRef, useState } from 'react';
import { Gesture } from '../types/gesture';
import { detectFingerStates, HandLandmarks, smoothLandmarks, GestureValidator } from '../utils/handDetection';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { Mic, MicOff } from 'lucide-react';

interface CameraViewProps {
  gestures: Gesture[];
}

declare global {
  interface Window {
    Hands: any;
    Camera: any;
  }
}

export function CameraView({ gestures }: CameraViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [binaryCode, setBinaryCode] = useState('');
  const [detectedPhrase, setDetectedPhrase] = useState('');
  const [isActive, setIsActive] = useState(false);
  const { speak } = useSpeechSynthesis();
  const { transcript, isListening, isSupported: isSpeechSupported, start: startSpeech, stop: stopSpeech } = useSpeechRecognition();
  const [micEnabled, setMicEnabled] = useState(false);
  const [fps, setFps] = useState(0);

  const lastBinaryRef = useRef('');
  const stableStartRef = useRef(0);
  const lastSpokenRef = useRef('');
  const STABILITY_THRESHOLD = 400
  ;
  const gestureValidatorRef = useRef(new GestureValidator());
  const frameCountRef = useRef(0);
  const fpsTimerRef = useRef(0);

  useEffect(() => {
    if (!isActive) return;

    let hands: any;
    let camera: any;

    const initializeHandTracking = async () => {
      if (!videoRef.current || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      hands = new window.Hands({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        },
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.7,
      });

      hands.onResults((results: any) => {
        if (!canvasRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        frameCountRef.current++;

        if (performance.now() - fpsTimerRef.current > 1000) {
          setFps(frameCountRef.current);
          frameCountRef.current = 0;
          fpsTimerRef.current = performance.now();
        }

        ctx.save();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          let landmarks = results.multiHandLandmarks[0] as HandLandmarks[];

          landmarks = smoothLandmarks(landmarks, 0);
          drawConnectors(ctx, landmarks);
          drawLandmarks(ctx, landmarks);

          const binary = detectFingerStates(landmarks);
          const validatedBinary = gestureValidatorRef.current.validateGesture(binary);

          setBinaryCode(binary);

          if (validatedBinary) {
            if (validatedBinary !== lastBinaryRef.current) {
              lastBinaryRef.current = validatedBinary;
              stableStartRef.current = Date.now();
              lastSpokenRef.current = '';
              const gesture = gestures.find(g => g.binary_code === validatedBinary);
              const phrase = gesture ? gesture.phrase : 'Unknown gesture';
              setDetectedPhrase(phrase);
            }

            const timeSinceStable = Date.now() - stableStartRef.current;
            if (
              timeSinceStable > STABILITY_THRESHOLD &&
              lastBinaryRef.current === validatedBinary &&
              lastSpokenRef.current !== lastBinaryRef.current
            ) {
              const gesture = gestures.find(g => g.binary_code === lastBinaryRef.current);
              if (gesture) {
                speak(gesture.phrase);
                lastSpokenRef.current = lastBinaryRef.current;
              }
            }
          }
        } else {
          setBinaryCode('');
          setDetectedPhrase('No hand detected');
          gestureValidatorRef.current.reset();
        }

        ctx.restore();
      });

      camera = new window.Camera(videoRef.current, {
        onFrame: async () => {
          if (videoRef.current) {
            await hands.send({ image: videoRef.current });
          }
        },
        width: 640,
        height: 480,
      });

      camera.start();
    };

    if (window.Hands && window.Camera) {
      initializeHandTracking();
    } else {
      const checkInterval = setInterval(() => {
        if (window.Hands && window.Camera) {
          clearInterval(checkInterval);
          initializeHandTracking();
        }
      }, 100);

      return () => clearInterval(checkInterval);
    }

    return () => {
      if (camera) camera.stop();
      if (hands) hands.close();
    };
  }, [isActive, gestures, speak]);

  useEffect(() => {
    if (isActive && micEnabled && isSpeechSupported) {
      startSpeech();
    } else if (!micEnabled) {
      stopSpeech();
    }
  }, [isActive, micEnabled, isSpeechSupported, startSpeech, stopSpeech]);

  const drawConnectors = (ctx: CanvasRenderingContext2D, landmarks: HandLandmarks[]) => {
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [5, 9], [9, 13], [13, 17],
    ];

    ctx.strokeStyle = '#00FF00';
    ctx.lineWidth = 2;

    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      ctx.beginPath();
      ctx.moveTo(startPoint.x * ctx.canvas.width, startPoint.y * ctx.canvas.height);
      ctx.lineTo(endPoint.x * ctx.canvas.width, endPoint.y * ctx.canvas.height);
      ctx.stroke();
    });
  };

  const drawLandmarks = (ctx: CanvasRenderingContext2D, landmarks: HandLandmarks[]) => {
    landmarks.forEach((landmark) => {
      ctx.fillStyle = '#FF0000';
      ctx.beginPath();
      ctx.arc(
        landmark.x * ctx.canvas.width,
        landmark.y * ctx.canvas.height,
        5,
        0,
        2 * Math.PI
      );
      ctx.fill();
    });
  };

  return (
    <div className="relative w-full max-w-3xl mx-auto">
      <div className="bg-gray-900 rounded-lg overflow-hidden shadow-2xl">
        {!isActive ? (
          <div className="flex flex-col items-center justify-center h-96 bg-gray-800 gap-4">
            <button
              onClick={() => setIsActive(true)}
              className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
            >
              Start Camera
            </button>
          </div>
        ) : (
          <div className="relative">
            <video
              ref={videoRef}
              className="hidden"
              autoPlay
              playsInline
            />
            <canvas
              ref={canvasRef}
              width={640}
              height={480}
              className="w-full h-auto"
            />

            <div className="absolute top-4 left-4 bg-black bg-opacity-70 px-4 py-2 rounded-lg flex flex-col gap-2">
              <div>
                <p className="text-green-400 font-mono text-sm">
                  {binaryCode || '-----'}
                </p>
              </div>
              <div className="text-gray-300 text-xs">
                <p>{fps} FPS</p>
              </div>
            </div>

            <div className="absolute top-4 right-4 flex gap-2">
              {isSpeechSupported && (
                <button
                  onClick={() => setMicEnabled(!micEnabled)}
                  className={`p-3 rounded-lg transition-colors ${
                    micEnabled
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-gray-600 hover:bg-gray-700'
                  } text-white`}
                  title={micEnabled ? 'Microphone on' : 'Microphone off'}
                >
                  {micEnabled ? <Mic size={20} /> : <MicOff size={20} />}
                </button>
              )}
            </div>

            <div className="absolute top-20 left-4 right-4 bg-black bg-opacity-70 px-4 py-3 rounded-lg max-h-20 overflow-y-auto">
              <p className="text-blue-300 font-semibold text-center text-lg">
                {detectedPhrase || 'Waiting for gesture...'}
              </p>
            </div>

            <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-80 py-4 px-6 transition-all duration-300 border-t-2 border-green-500">
              <p className={`text-lg font-bold text-center min-h-6 transition-colors ${
                transcript ? 'text-green-400' : 'text-gray-400'
              }`}>
                {transcript || 'Say something...'}
              </p>
              {isListening && (
                <div className="flex items-center justify-center gap-1 mt-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                  <span className="text-red-400 text-xs">Listening...</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setIsActive(false)}
              className="absolute bottom-20 right-4 px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors text-sm"
            >
              Stop
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
