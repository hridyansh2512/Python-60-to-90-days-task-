import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Coffee, 
  Brain, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  CheckCircle2, 
  Target,
  Sliders,
  ChevronUp,
  ChevronDown
} from "lucide-react";

type TimerMode = "focus" | "shortBreak" | "longBreak";

export function PomodoroTimer() {
  // Preset defaults (in minutes)
  const [focusDuration, setFocusDuration] = useState<number>(25);
  const [shortBreakDuration, setShortBreakDuration] = useState<number>(5);
  const [longBreakDuration, setLongBreakDuration] = useState<number>(15);

  const [mode, setMode] = useState<TimerMode>("focus");
  const [timeLeft, setTimeLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  
  // Stats and history tracking
  const [completedSessions, setCompletedSessions] = useState<number>(0);
  const [currentTask, setCurrentTask] = useState<string>("");
  const [tasksList, setTasksList] = useState<string[]>([]);
  const [sessionHistory, setSessionHistory] = useState<{
    id: string;
    mode: TimerMode;
    duration: number; // in mins
    timestamp: string;
  }[]>([]);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Calculate total seconds based on current mode
  const getModeDurationInSeconds = (currentMode: TimerMode): number => {
    switch (currentMode) {
      case "focus": return focusDuration * 60;
      case "shortBreak": return shortBreakDuration * 60;
      case "longBreak": return longBreakDuration * 60;
      default: return 25 * 60;
    }
  };

  // Synchronize time when mode or presets change (if not currently running)
  useEffect(() => {
    if (!isRunning) {
      setTimeLeft(getModeDurationInSeconds(mode));
    }
  }, [mode, focusDuration, shortBreakDuration, longBreakDuration]);

  // Sync tab title with timer state
  useEffect(() => {
    if (isRunning) {
      const mins = Math.floor(timeLeft / 60);
      const secs = timeLeft % 60;
      const formattedTime = `${mins}:${secs.toString().padStart(2, "0")}`;
      const modeLabel = mode === "focus" ? "🎯 Focus Session" : "☕ Break";
      document.title = `(${formattedTime}) ${modeLabel} - AI Curriculum Hub`;
    } else {
      document.title = "60-90 Day Tech Roadmap";
    }
    return () => {
      document.title = "60-90 Day Tech Roadmap";
    };
  }, [timeLeft, isRunning, mode]);

  // Handle countdown interval
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Timer finished
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, mode, timeLeft]);

  // Audio tone synthetically generated on session completion
  const playCompletionSound = () => {
    if (isMuted) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      // Gentle sequence of notes
      const playFreqAtTime = (freq: number, startTime: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, startTime);
        
        gainNode.gain.setValueAtTime(0.2, startTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = ctx.currentTime;
      if (mode === "focus") {
        // High upbeat triplet
        playFreqAtTime(523.25, now, 0.25); // C5
        playFreqAtTime(659.25, now + 0.15, 0.25); // E5
        playFreqAtTime(783.99, now + 0.30, 0.50); // G5
      } else {
        // Relaxing soothing notes
        playFreqAtTime(440.00, now, 0.3); // A4
        playFreqAtTime(554.37, now + 0.2, 0.4); // C#5
      }
    } catch (e) {
      console.warn("Web Audio Context not supported or allowed yet without user interaction:", e);
    }
  };

  const handleTimerComplete = () => {
    setIsRunning(false);
    playCompletionSound();

    const timestampStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Track active performance stats
    if (mode === "focus") {
      setCompletedSessions((prev) => prev + 1);
      
      // Auto-archive active task if exists
      if (currentTask.trim()) {
        setTasksList((prev) => [...prev, `${currentTask.trim()} (Completed)`]);
        setCurrentTask("");
      }

      setSessionHistory((prev) => [
        {
          id: `session-${Date.now()}`,
          mode: "focus",
          duration: focusDuration,
          timestamp: timestampStr
        },
        ...prev
      ]);

      // Gently recommend a short break
      setMode("shortBreak");
    } else {
      setSessionHistory((prev) => [
        {
          id: `session-${Date.now()}`,
          mode,
          duration: mode === "shortBreak" ? shortBreakDuration : longBreakDuration,
          timestamp: timestampStr
        },
        ...prev
      ]);
      // Cycle back to focus
      setMode("focus");
    }
  };

  const toggleTimer = () => {
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(getModeDurationInSeconds(mode));
  };

  const handleModeChange = (newMode: TimerMode) => {
    setIsRunning(false);
    setMode(newMode);
  };

  // Helper formatting minutes & seconds
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const calculatePercentage = (): number => {
    const total = getModeDurationInSeconds(mode);
    if (total === 0) return 0;
    return ((total - timeLeft) / total) * 100;
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTask.trim()) return;
    setTasksList((prev) => [...prev, currentTask.trim()]);
    setCurrentTask("");
  };

  const handleRemoveTask = (idxToRemove: number) => {
    setTasksList((prev) => prev.filter((_, idx) => idx !== idxToRemove));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-6" id="pomodoro-timer-workspace">
      {/* Visual Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="bg-rose-50 text-rose-600 p-2 rounded-xl flex items-center justify-center">
            <Brain className="w-5 h-5 animate-pulse text-rose-600" />
          </div>
          <div>
            <h3 className="text-sm md:text-base font-extrabold tracking-tight text-slate-900 leading-none">Pomodoro Focus Timer</h3>
            <span className="text-[10px] text-slate-500 font-medium">Keep your technical focus high</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all rounded-lg"
            title={isMuted ? "Unmute Timer Alert" : "Mute Timer Alert"}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
              showSettings 
                ? "bg-indigo-50 border border-indigo-150 text-indigo-700" 
                : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
            }`}
            title="Configure Timer Prefs"
          >
            <Sliders className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Preset Selectors */}
      <div className="grid grid-cols-3 gap-2 p-1 bg-slate-50 rounded-xl" id="pomodoro-presets-navigator">
        <button
          onClick={() => handleModeChange("focus")}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            mode === "focus"
              ? "bg-white text-rose-600 shadow-sm border border-rose-100"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
          }`}
          id="btn-preset-focus"
        >
          <Target className="w-3.5 h-3.5" />
          <span>Focus</span>
        </button>
        <button
          onClick={() => handleModeChange("shortBreak")}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            mode === "shortBreak"
              ? "bg-white text-emerald-600 shadow-sm border border-emerald-100"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
          }`}
          id="btn-preset-short-break"
        >
          <Coffee className="w-3.5 h-3.5" />
          <span>Short Break</span>
        </button>
        <button
          onClick={() => handleModeChange("longBreak")}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
            mode === "longBreak"
              ? "bg-white text-indigo-650 shadow-sm border border-indigo-100"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/50"
          }`}
          id="btn-preset-long-break"
        >
          <Coffee className="w-3.5 h-3.5" />
          <span>Long Break</span>
        </button>
      </div>

      {/* Settings Configurator (Collapsible) */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border border-dashed border-slate-200 bg-slate-50/50 p-4 rounded-xl space-y-3.5"
            id="pomodoro-custom-configurator"
          >
            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1">
              Custom Duration Settings (Minutes)
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-650">
              {/* Focus Duration */}
              <div className="space-y-1">
                <label className="font-semibold block text-slate-700">Focus Session:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={focusDuration}
                    onChange={(e) => setFocusDuration(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-center text-xs text-slate-800 font-bold"
                  />
                </div>
              </div>
              
              {/* Short Break Duration */}
              <div className="space-y-1">
                <label className="font-semibold block text-slate-700">Short Break:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={shortBreakDuration}
                    onChange={(e) => setShortBreakDuration(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-center text-xs text-slate-800 font-bold"
                  />
                </div>
              </div>
              
              {/* Long Break Duration */}
              <div className="space-y-1">
                <label className="font-semibold block text-slate-700">Long Break:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={longBreakDuration}
                    onChange={(e) => setLongBreakDuration(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-center text-xs text-slate-800 font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="text-[10px] text-slate-450 italic pt-0.5 leading-tight">
              * Changing duration presets updates the target clock immediately when the timer is paused.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Timer Display Section */}
      <div className="flex flex-col items-center justify-center py-6 text-center space-y-4">
        
        {/* Dynamic circular-like indicator with percentage slider */}
        <div className="relative w-48 h-48 flex items-center justify-center select-none" id="pomodoro-visual-ring">
          <svg className="absolute w-full h-full transform -rotate-90">
            {/* Background circle track */}
            <circle
              cx="96"
              cy="96"
              r="84"
              className="stroke-slate-100 fill-transparent"
              strokeWidth="6"
            />
            {/* Active tracking progress circle */}
            <circle
              cx="96"
              cy="96"
              r="84"
              className={`fill-transparent transition-all duration-300 ${
                mode === "focus" 
                  ? "stroke-rose-500" 
                  : mode === "shortBreak" 
                  ? "stroke-emerald-500" 
                  : "stroke-indigo-650"
              }`}
              strokeWidth="6"
              strokeDasharray={2 * Math.PI * 84}
              strokeDashoffset={2 * Math.PI * 84 * (1 - calculatePercentage() / 100)}
              strokeLinecap="round"
            />
          </svg>

          {/* Time text overlay in ring center */}
          <div className="z-10 text-center">
            {/* Elapsed mode micro label */}
            <span className={`text-[10px] font-extrabold uppercase tracking-widest ${
              mode === "focus" ? "text-rose-500" : mode === "shortBreak" ? "text-emerald-600" : "text-indigo-600"
            }`}>
              {mode === "focus" ? "FOCUS TIME" : mode === "shortBreak" ? "SHORT BREAK" : "LONG BREAK"}
            </span>
            <div className="text-4xl font-extrabold tracking-tighter text-slate-900 font-mono my-0.5">
              {formatTime(timeLeft)}
            </div>
            <p className="text-[10px] text-slate-450 font-medium tracking-tight">
              {isRunning ? "Ticking Away..." : "Ready to start"}
            </p>
          </div>
        </div>

        {/* Action Button Controls */}
        <div className="flex items-center gap-3 w-full max-w-sm justify-center" id="pomodoro-actions-dock">
          {/* Reset Timer */}
          <button
            onClick={resetTimer}
            className="p-3 text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-all rounded-xl border border-slate-200 bg-white shadow-sm flex items-center justify-center"
            title="Reset active timer"
            id="btn-pomodoro-reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Toggle Pause / Resume */}
          <button
            onClick={toggleTimer}
            className={`flex-1 py-3 px-6 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
              isRunning
                ? "bg-slate-900 hover:bg-slate-850 text-white shadow-slate-900/10"
                : mode === "focus"
                ? "bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/15"
                : mode === "shortBreak"
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/15"
                : "bg-indigo-650 hover:bg-indigo-750 text-white shadow-indigo-650/15"
            }`}
            id="btn-pomodoro-toggle"
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Pause Session</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Get Started Now</span>
              </>
            )}
          </button>

          {/* Force Finish Session (Skip) */}
          <button
            onClick={handleTimerComplete}
            className="p-3 text-slate-550 hover:text-indigo-600 hover:bg-slate-100 transition-all rounded-xl border border-slate-200 bg-white shadow-sm font-semibold flex items-center justify-center"
            title="Skip current session directly"
            id="btn-pomodoro-skip"
          >
            <span className="text-xs">Skip</span>
          </button>
        </div>
      </div>

      {/* Task Association list */}
      <div className="space-y-3 pt-2 border-t border-slate-100 text-xs" id="pomodoro-tasks-tracker">
        <div className="flex items-center justify-between text-slate-800 font-bold">
          <span className="flex items-center gap-1">
            <Target className="w-4.5 h-4.5 text-rose-500" />
            Study Block Tasks ({tasksList.length})
          </span>
          <span className="text-[10px] font-bold text-slate-450 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-500" />
            Focus Index: {completedSessions} Finished
          </span>
        </div>

        {/* Input to record simple target details */}
        <form onSubmit={handleAddTask} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Write study subtask (e.g. Code practice sandbox, review quiz)..."
            value={currentTask}
            onChange={(e) => setCurrentTask(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-600 transition-all bg-slate-50/30"
          />
          <button
            type="submit"
            className="px-3.5 py-2 bg-indigo-650 text-white rounded-xl font-bold hover:bg-indigo-750 transition-colors text-xs shrink-0 cursor-pointer"
          >
            Add Task
          </button>
        </form>

        {/* Active List of custom subtasks */}
        {tasksList.length > 0 ? (
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {tasksList.map((task, idx) => (
              <div 
                key={idx} 
                className="flex items-center justify-between p-2 bg-slate-50 rounded-lg border border-slate-150 text-[11px] text-slate-705"
              >
                <div className="flex items-center gap-2 min-w-0 pr-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{task}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveTask(idx)}
                  className="text-slate-400 hover:text-rose-500 pl-1 font-bold shrink-0 transition-colors"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-slate-400 py-1 text-center italic text-[11px]">
            No sprint subtasks added yet. Write down target tasks above to log them.
          </div>
        )}
      </div>

      {/* Session History Log */}
      {sessionHistory.length > 0 && (
        <div className="pt-3 border-t border-slate-100 space-y-1.5 text-[10px]" id="pomodoro-session-history-widget">
          <span className="font-extrabold text-slate-500 uppercase tracking-widest block">History Log:</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-16 overflow-y-auto pr-1">
            {sessionHistory.map((historyItem) => (
              <div 
                key={historyItem.id} 
                className="flex items-center justify-between p-1 px-2 border border-slate-100 bg-slate-50/50 rounded text-slate-500 font-mono"
              >
                <span className="capitalize">
                  {historyItem.mode === "focus" ? "🎯 Focus" : "☕ Break"} ({historyItem.duration}m)
                </span>
                <span>{historyItem.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
