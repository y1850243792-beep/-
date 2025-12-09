import React, { useState, useRef, useEffect } from 'react';
import { Exercise, AnalysisResult } from '../types';
import { audioEngine } from '../services/audioEngine';
import { analyzeAudio } from '../services/geminiService';
import AudioVisualizer from './AudioVisualizer';
import { Mic, Square, PlayCircle, Loader2, Award, ChevronRight, AlertCircle, Video, Pause, ChevronUp, ChevronDown, Lightbulb } from 'lucide-react';

interface VocalTrainerProps {
  exercise: Exercise;
  onBack: () => void;
}

const VocalTrainer: React.FC<VocalTrainerProps> = ({ exercise, onBack }) => {
  const [guideStatus, setGuideStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [isRecording, setIsRecording] = useState(false);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // UI State
  const [isInfoExpanded, setIsInfoExpanded] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioEngine.stop();
      if (audioStream) {
        audioStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [audioStream]);

  const handlePlayGuide = async () => {
    setGuideStatus('playing');
    await audioEngine.playRoutine(exercise.patternName, () => {
        setGuideStatus('idle');
    });
  };

  const handlePauseGuide = async () => {
    await audioEngine.pause();
    setGuideStatus('paused');
  };

  const handleResumeGuide = async () => {
    await audioEngine.resume();
    setGuideStatus('playing');
  };

  const handleStopGuide = () => {
    audioEngine.stop();
    setGuideStatus('idle');
  };

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setAudioStream(stream);
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' }); 
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mediaRecorder.onstop = handleRecordingStop;
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access error:", err);
      setError("无法访问麦克风。请确保您已授予权限。");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (audioStream) {
        audioStream.getTracks().forEach(track => track.stop());
        setAudioStream(null);
      }
    }
  };

  const handleRecordingStop = async () => {
    setIsAnalyzing(true);
    const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
    const reader = new FileReader();
    reader.readAsDataURL(blob);
    reader.onloadend = async () => {
      const base64data = reader.result as string;
      const base64Content = base64data.split(',')[1]; 
      try {
        const aiResult = await analyzeAudio(base64Content, exercise.title);
        setResult(aiResult);
      } catch (e) {
        setError("AI 分析失败，请稍后重试。");
      } finally {
        setIsAnalyzing(false);
      }
    };
  };

  const visualizeGuide = guideStatus === 'playing' && !isRecording;

  // --- 8-bit UI Components ---

  const RetroPanel = ({ children, className, title }: { children?: React.ReactNode, className?: string, title?: string }) => (
      <div className={`relative border-4 border-slate-900 bg-slate-800/90 backdrop-blur-md shadow-2xl ${className || ''}`}>
          {/* Decorative Corner Pixels */}
          <div className="absolute -top-1 -left-1 w-2 h-2 bg-slate-50"/>
          <div className="absolute -top-1 -right-1 w-2 h-2 bg-slate-50"/>
          <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-slate-50"/>
          <div className="absolute -bottom-1 -right-1 w-2 h-2 bg-slate-50"/>
          
          {title && (
              <div className="bg-slate-900 text-white px-3 py-1 font-['Press_Start_2P'] text-[10px] uppercase border-b-4 border-slate-900 text-center">
                  {title}
              </div>
          )}
          <div className="p-4">
            {children}
          </div>
      </div>
  );

  const RetroButton = ({ onClick, icon: Icon, label, color = 'indigo', disabled = false, active = false }: any) => {
      const colors: any = {
          indigo: 'bg-indigo-600 border-indigo-800 text-white hover:bg-indigo-500',
          rose: 'bg-rose-500 border-rose-700 text-white hover:bg-rose-400',
          amber: 'bg-amber-500 border-amber-700 text-white hover:bg-amber-400',
          slate: 'bg-slate-200 border-slate-400 text-slate-600 hover:bg-slate-100',
          dark: 'bg-slate-800 border-black text-white hover:bg-slate-700'
      };
      
      const theme = colors[color];
      
      return (
          <button
            onClick={onClick}
            disabled={disabled}
            className={`
                group relative flex flex-col items-center justify-center p-3 sm:p-4 w-full transition-all
                border-b-4 border-r-4 active:border-b-0 active:border-r-0 active:translate-y-1 active:translate-x-1
                ${theme}
                ${disabled ? 'opacity-50 cursor-not-allowed grayscale' : ''}
                ${active ? 'translate-y-1 translate-x-1 border-b-0 border-r-0 ring-2 ring-white/50' : ''}
            `}
          >
              <div className="mb-1">
                  {Icon && <Icon size={20} strokeWidth={2.5} />}
              </div>
              <span className="font-['Press_Start_2P'] text-[10px] leading-tight text-center">{label}</span>
          </button>
      );
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black font-sans">
      
      {/* 1. Fullscreen Visualizer Background */}
      <div className="absolute inset-0 z-0">
         <AudioVisualizer 
            stream={audioStream} 
            analyserNode={visualizeGuide ? audioEngine.getAnalyser() : null}
            isRecording={isRecording || guideStatus === 'playing'} 
            schedule={audioEngine.getSchedule()}
            className="w-full h-full"
         />
      </div>

      {/* 2. HUD Layer */}
      <div className="absolute inset-0 z-10 flex flex-col pointer-events-none">
          
          {/* TOP BAR */}
          <div className="flex justify-between items-start p-4 pointer-events-auto">
              {/* Back Button */}
              <button onClick={onBack} className="bg-white border-2 border-black p-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-[2px] hover:translate-x-[2px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] active:shadow-none transition-all">
                  <ChevronRight className="rotate-180 text-black" size={24} />
              </button>

              {/* Collapsible Info Panel */}
              <div className="flex flex-col items-end gap-2 max-w-md w-full ml-4">
                  <div className="flex gap-2">
                       {/* Title Badge */}
                       <div className="bg-indigo-600 text-white px-3 py-2 border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-['Press_Start_2P'] text-xs">
                           {exercise.title}
                       </div>
                       <button 
                           onClick={() => setIsInfoExpanded(!isInfoExpanded)}
                           className="bg-white border-2 border-black p-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-slate-100"
                       >
                           {isInfoExpanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
                       </button>
                  </div>

                  {isInfoExpanded && (
                      <RetroPanel className="w-full text-left pointer-events-auto">
                           <p className="text-slate-300 text-xs mb-3 leading-relaxed font-medium">
                               {exercise.description}
                           </p>
                           <div className="bg-indigo-900/50 border border-indigo-500/30 p-2 rounded mb-3">
                               <h4 className="text-[10px] font-bold text-indigo-300 mb-1 flex items-center gap-1 font-['Press_Start_2P']">
                                  <Lightbulb size={10} /> TECHNIQUE
                               </h4>
                               <p className="text-xs text-indigo-100/80">
                                   {exercise.techniqueGuide}
                               </p>
                           </div>
                           <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
                               {exercise.tips.slice(0, 2).map((tip, i) => (
                                   <span key={i} className="bg-slate-700 px-2 py-1 rounded border border-slate-600">
                                       • {tip}
                                   </span>
                               ))}
                           </div>
                           {exercise.instructionVideoUrl && (
                               <a href={exercise.instructionVideoUrl} target="_blank" rel="noreferrer" className="block mt-3 text-center bg-slate-700 hover:bg-slate-600 text-white text-xs py-2 border-2 border-slate-900 font-bold">
                                   <Video className="inline w-3 h-3 mr-1"/> 观看教学
                               </a>
                           )}
                      </RetroPanel>
                  )}
              </div>
          </div>

          {/* MIDDLE AREA (Empty for Visualizer) */}
          <div className="flex-1 flex items-center justify-center pointer-events-none">
               {/* Status Messages overlaying the stage */}
               {isRecording && (
                   <div className="bg-rose-600 text-white font-['Press_Start_2P'] text-sm px-4 py-2 border-2 border-white animate-pulse shadow-lg">
                       REC ●
                   </div>
               )}
               {guideStatus === 'paused' && (
                   <div className="bg-amber-500 text-white font-['Press_Start_2P'] text-sm px-4 py-2 border-2 border-white shadow-lg">
                       PAUSED
                   </div>
               )}
          </div>

          {/* BOTTOM CONTROLS */}
          <div className="p-4 sm:p-6 pb-8 pointer-events-auto flex justify-center items-end gap-4">
              
              <div className="flex gap-4 w-full max-w-xl bg-slate-900/80 p-3 border-t-4 border-indigo-500 backdrop-blur-sm shadow-[0px_-4px_20px_rgba(0,0,0,0.5)] rounded-t-xl">
                  {/* Guide Control */}
                  {guideStatus === 'idle' ? (
                      <RetroButton 
                        onClick={handlePlayGuide} 
                        icon={PlayCircle} 
                        label="DEMO" 
                        color="slate" 
                      />
                  ) : (
                      <>
                        <RetroButton 
                            onClick={guideStatus === 'playing' ? handlePauseGuide : handleResumeGuide}
                            icon={guideStatus === 'playing' ? Pause : PlayCircle}
                            label={guideStatus === 'playing' ? "PAUSE" : "RESUME"}
                            color="amber"
                        />
                        <RetroButton 
                            onClick={handleStopGuide}
                            icon={Square}
                            label="STOP"
                            color="dark"
                        />
                      </>
                  )}

                  {/* Recording Control - Main Action */}
                  <div className="flex-grow flex-shrink-0 w-1/3">
                      <RetroButton 
                        onClick={isRecording ? stopRecording : startRecording}
                        disabled={isAnalyzing}
                        icon={isAnalyzing ? Loader2 : (isRecording ? Square : Mic)}
                        label={isAnalyzing ? "ANALYZING" : (isRecording ? "FINISH" : "START")}
                        color={isRecording ? "rose" : "indigo"}
                        active={isRecording}
                      />
                  </div>
              </div>
          </div>
      </div>

      {/* Result Modal Overlay */}
      {result && !isRecording && !isAnalyzing && (
         <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
             <div className="w-full max-w-md bg-white border-4 border-black shadow-[8px_8px_0px_0px_rgba(255,255,255,0.2)] p-6 relative">
                 <button 
                    onClick={() => setResult(null)}
                    className="absolute top-2 right-2 p-2 hover:bg-slate-100 font-bold"
                 >✕</button>
                 
                 <div className="text-center mb-6">
                     <Award size={48} className="mx-auto text-yellow-500 mb-2" />
                     <h3 className="font-['Press_Start_2P'] text-lg mb-1">SCORE</h3>
                     <div className="text-4xl font-['Press_Start_2P'] text-indigo-600">{result.score}</div>
                 </div>

                 <div className="space-y-4 font-sans">
                     <div className="bg-slate-100 p-3 border-l-4 border-indigo-500">
                         <p className="text-sm italic text-slate-700">"{result.feedback}"</p>
                     </div>

                     <div className="grid grid-cols-2 gap-4 text-xs">
                         <div>
                             <h4 className="font-bold text-emerald-700 mb-1 font-['Press_Start_2P'] text-[10px]">GOOD</h4>
                             <ul className="list-disc pl-4 space-y-1 text-slate-600">
                                 {result.strengths.map((s,i) => <li key={i}>{s}</li>)}
                             </ul>
                         </div>
                         <div>
                             <h4 className="font-bold text-rose-700 mb-1 font-['Press_Start_2P'] text-[10px]">FIX</h4>
                             <ul className="list-disc pl-4 space-y-1 text-slate-600">
                                 {result.improvements.map((s,i) => <li key={i}>{s}</li>)}
                             </ul>
                         </div>
                     </div>
                 </div>

                 <button 
                    onClick={() => setResult(null)}
                    className="w-full mt-6 bg-indigo-600 text-white font-['Press_Start_2P'] py-3 text-xs hover:bg-indigo-700 transition-colors border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-1 active:shadow-none"
                 >
                     CONTINUE
                 </button>
             </div>
         </div>
      )}

      {error && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-100 border-4 border-red-500 text-red-800 p-4 shadow-xl flex items-center gap-2 z-50">
              <AlertCircle size={24} />
              <span className="font-bold">{error}</span>
          </div>
      )}

    </div>
  );
};

export default VocalTrainer;