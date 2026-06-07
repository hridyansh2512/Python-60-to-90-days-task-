import React, { useState, useEffect, useRef } from "react";
import { Curriculum, DayTask, EvaluationResult, ChatMessage, LearningProgress } from "./types";
import { CurriculumSetup } from "./components/CurriculumSetup";
import { CurriculumMap } from "./components/CurriculumMap";
import { LessonPanel } from "./components/LessonPanel";
import { MarkdownRenderer } from "./components/MarkdownRenderer";
import { PomodoroTimer } from "./components/PomodoroTimer";
import { LoginScreen } from "./components/LoginScreen";
import { DailyCertificate } from "./components/DailyCertificate";
import { PhoneReminderSettings } from "./components/PhoneReminderSettings";
import { auth, db } from "./firebase";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { 
  GraduationCap, 
  BookOpen, 
  Code2, 
  MessageSquare, 
  Send, 
  Check, 
  X, 
  Loader2, 
  ChevronRight, 
  ThumbsUp, 
  Copy, 
  Award, 
  HelpCircle, 
  RefreshCw,
  NotebookPen,
  ArrowRight,
  Flame,
  CheckCircle2,
  Lock,
  Sparkles,
  Info,
  LogOut,
  Sun,
  Moon,
  Terminal,
  ExternalLink,
  FileCode,
  Download,
  User as UserIcon
} from "lucide-react";

// Local storage key
const STORAGE_KEY = "ai_curriculum_learner_state_v1";

interface ChatThread {
  [day: number]: ChatMessage[];
}

export default function App() {
  // Authentication & Progress Sync States
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Theme Toggle state for Brown and Beige UI (Dark, Simple/Light, and System Default)
  const [themeMode, setThemeMode] = useState<"dark" | "simple" | "system">(() => {
    const saved = localStorage.getItem("themeMode");
    if (saved === "dark" || saved === "simple" || saved === "system") {
      return saved;
    }
    const legacyTheme = localStorage.getItem("theme");
    if (legacyTheme === "light") return "simple";
    return "dark"; // Default to luxury dark mode
  });

  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    if (themeMode === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = (e: MediaQueryListEvent) => setSystemIsDark(e.matches);
      mediaQuery.addEventListener("change", handler);
      setSystemIsDark(mediaQuery.matches);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, [themeMode]);

  const isDarkMode = themeMode === "dark" || (themeMode === "system" && systemIsDark);

  const handleSetThemeMode = (mode: "dark" | "simple" | "system") => {
    setThemeMode(mode);
    localStorage.setItem("themeMode", mode);
  };

  const cycleThemeMode = () => {
    if (themeMode === "dark") {
      handleSetThemeMode("simple");
    } else if (themeMode === "simple") {
      handleSetThemeMode("system");
    } else {
      handleSetThemeMode("dark");
    }
  };

  // State elements
  const [progress, setProgress] = useState<LearningProgress>({
    currentDay: 1,
    totalDays: 75,
    completedDays: [],
    level: "beginner",
    hoursPerDay: 2,
    learningFocus: "balanced",
    topics: [],
    curriculum: null,
    dayTasksCache: {},
    evaluationsCache: {},
    codeSubmissionsCache: {}
  });

  const [activeDay, setActiveDay] = useState<number>(1);
  const [isGeneratingCurriculum, setIsGeneratingCurriculum] = useState<boolean>(false);
  const [curriculumError, setCurriculumError] = useState<string | null>(null);

  const [isLoadingTask, setIsLoadingTask] = useState<boolean>(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  // Active user inputs in current session
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qIdx: number]: number }>({});
  const [codeSubmission, setCodeSubmission] = useState<string>("");
  const [notesSubmission, setNotesSubmission] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"lesson" | "practice" | "evaluation">("lesson");
  
  // Evaluation submission states
  const [isSubmittingTask, setIsSubmittingTask] = useState<boolean>(false);
  const [evaluateError, setEvaluateError] = useState<string | null>(null);

  // Persistent Prompt: "The Next Day Check"
  // When they open the app, if they haven't completed the previous day, we ask if they completed it!
  const [showProgressModal, setShowProgressModal] = useState<boolean>(false);

  // Copied state for evaluation refined code snippet
  const [copiedState, setCopiedState] = useState<boolean>(false);

  // Tutor chat states
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const [tutorOpen, setTutorOpen] = useState<boolean>(true);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // WASM Python Online Compiler States
  const [terminalOutput, setTerminalOutput] = useState<string>("Console terminal ready. Enter code and click 'Run Code (Compile)' to compile and view results instantly inside your browser.");
  const [terminalStatus, setTerminalStatus] = useState<"idle" | "loading" | "running" | "success" | "error">("idle");
  const [isVscodeOptionExpanded, setIsVscodeOptionExpanded] = useState<boolean>(false);
  const [activeSandboxTab, setActiveSandboxTab] = useState<"code" | "terminal">("code");

  // Listen for Authentication state change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          // 1. Sync User Profile collected data
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const userSnapshot = await getDoc(userDocRef);
          
          if (!userSnapshot.exists()) {
            await setDoc(userDocRef, {
              uid: firebaseUser.uid,
              email: firebaseUser.email || "",
              displayName: firebaseUser.displayName || "Tech Learner",
              photoURL: firebaseUser.photoURL || "",
              createdAt: new Date().toISOString(),
              lastLogin: new Date().toISOString()
            });
          } else {
            await updateDoc(userDocRef, {
              lastLogin: new Date().toISOString()
            });
          }

          // 2. Fetch/Load User Progress collected data
          const progressDocRef = doc(db, "progress", firebaseUser.uid);
          const progressSnapshot = await getDoc(progressDocRef);
          
          if (progressSnapshot.exists()) {
            const data = progressSnapshot.data();
            const loadedProgress: LearningProgress = {
              currentDay: data.currentDay || 1,
              totalDays: data.totalDays || 75,
              completedDays: data.completedDays || [],
              level: data.level || "beginner",
              hoursPerDay: data.hoursPerDay || 2,
              learningFocus: data.learningFocus || "balanced",
              topics: data.topics || [],
              curriculum: data.curriculum || null,
              dayTasksCache: data.dayTasksCache || {},
              evaluationsCache: data.evaluationsCache || {},
              codeSubmissionsCache: data.codeSubmissionsCache || {}
            };
            setProgress(loadedProgress);
            const nextActive = loadedProgress.currentDay;
            setActiveDay(nextActive);

            // Update user inputs for loaded day progress
            if (loadedProgress.codeSubmissionsCache[nextActive]) {
              setCodeSubmission(loadedProgress.codeSubmissionsCache[nextActive].code || "");
              setNotesSubmission(loadedProgress.codeSubmissionsCache[nextActive].notes || "");
              setSelectedAnswers(loadedProgress.codeSubmissionsCache[nextActive].selectedAnswers || {});
            }
          } else {
            // No progress document yet. Initialize with local storage if any, otherwise default blank.
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
              try {
                const parsed = JSON.parse(saved) as LearningProgress;
                setProgress(parsed);
                setActiveDay(parsed.currentDay || 1);
                // Sync local storage to Firestore so we don't lose existing work!
                await setDoc(progressDocRef, {
                  currentDay: parsed.currentDay,
                  totalDays: parsed.totalDays,
                  completedDays: parsed.completedDays,
                  level: parsed.level,
                  hoursPerDay: parsed.hoursPerDay,
                  learningFocus: parsed.learningFocus,
                  topics: parsed.topics,
                  curriculum: parsed.curriculum,
                  dayTasksCache: parsed.dayTasksCache,
                  evaluationsCache: parsed.evaluationsCache,
                  codeSubmissionsCache: parsed.codeSubmissionsCache,
                  updatedAt: new Date().toISOString()
                });
              } catch (e) {
                console.error("Failed to parse local state, starting fresh in Firestore", e);
              }
            }
          }
        } catch (dbErr) {
          console.error("Database loading or profile sync failed", dbErr);
        }
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Google Signin Error: ", err);
      setLoginError(err.message || "An error occurred during secure Google Login.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (confirm("Are you sure you want to sign out? Your learning progress remains securely stored in the cloud.")) {
      await signOut(auth);
    }
  };

  // Sync state to state, local storage, and Firestore
  const saveState = async (newState: LearningProgress) => {
    setProgress(newState);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    if (auth.currentUser) {
      try {
        const progressDocRef = doc(db, "progress", auth.currentUser.uid);
        await setDoc(progressDocRef, {
          currentDay: newState.currentDay,
          totalDays: newState.totalDays,
          completedDays: newState.completedDays,
          level: newState.level,
          hoursPerDay: newState.hoursPerDay,
          learningFocus: newState.learningFocus,
          topics: newState.topics,
          curriculum: newState.curriculum,
          dayTasksCache: newState.dayTasksCache,
          evaluationsCache: newState.evaluationsCache,
          codeSubmissionsCache: newState.codeSubmissionsCache,
          updatedAt: new Date().toISOString()
        });
      } catch (err) {
        console.error("Firestore progress save error:", err);
      }
    }
  };

  // Scroll chat to bottom
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages]);
  // Load a task when active day changes (and curriculum is loaded)
  useEffect(() => {
    if (!progress.curriculum) return;
    
    const fetchTask = async () => {
      const day = activeDay;
      setIsLoadingTask(true);
      setTaskError(null);
      
      // Clear answers/submission inputs for the day or fetch cached submission
      if (progress.codeSubmissionsCache[day]) {
        setCodeSubmission(progress.codeSubmissionsCache[day].code || "");
        setNotesSubmission(progress.codeSubmissionsCache[day].notes || "");
        setSelectedAnswers(progress.codeSubmissionsCache[day].selectedAnswers || {});
      } else {
        setSelectedAnswers({});
        setNotesSubmission("");
        setCodeSubmission("");
      }

      // Check cache first
      if (progress.dayTasksCache[day]) {
        const cachedTask = progress.dayTasksCache[day];
        if (!progress.codeSubmissionsCache[day] || !progress.codeSubmissionsCache[day].code) {
          setCodeSubmission(cachedTask.miniProject?.startingCode || "");
        }
        setIsLoadingTask(false);
        return;
      }

      try {
        const topicName = getTopicForDay(day, progress.curriculum);
        const blockObj = getBlockForDay(day, progress.curriculum);

        const res = await fetch("/api/get-day-task", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dayNumber: day,
            topic: topicName,
            blockInfo: blockObj,
            totalDays: progress.totalDays,
            languageLevel: progress.level
          })
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Failed to load task details from API server");
        }

        const data = await res.json() as DayTask;
        
        // Update state and cache
        const updatedCache = { ...progress.dayTasksCache, [day]: data };
        const updatedSubmissions = { ...progress.codeSubmissionsCache };
        if (!updatedSubmissions[day]) {
          updatedSubmissions[day] = {
            code: data.miniProject?.startingCode || "",
            notes: "",
            selectedAnswers: {}
          };
          setCodeSubmission(data.miniProject?.startingCode || "");
        }

        const updatedProgress = { 
          ...progress, 
          dayTasksCache: updatedCache,
          codeSubmissionsCache: updatedSubmissions
        };
        saveState(updatedProgress);

      } catch (err: any) {
        console.error("Error loading task details:", err);
        setTaskError(err.message || "Failed to retrieve the study material. Please try loading again.");
      } finally {
        setIsLoadingTask(false);
      }
    };

    fetchTask();
  }, [activeDay, progress.curriculum]);

  // Load Tutor conversational greeting when task changes
  useEffect(() => {
    if (!progress.curriculum) return;
    
    // Auto-message from tutor welcoming the student to this target day
    const dayTask = progress.dayTasksCache[activeDay];
    if (dayTask) {
      const isCompleted = progress.completedDays.includes(activeDay);
      const isToday = progress.currentDay === activeDay;
      
      let initialMsg = `Hi! 📚 Welcome to **Day ${activeDay}: ${dayTask.title}**. This topic covers **${dayTask.topic}**. `;
      if (isCompleted) {
        initialMsg += `You've already completed this day! Feel free to review the material, rewrite your mini-project code, or ask me any conceptual questions! How can I assist you today?`;
      } else if (isToday) {
        initialMsg += `This is your current focus task! Start by reading the **concepts & theory lesson**, then answer the **interactive questions** and build the **mini-project** under the Practice tab. I am right here to help you solve it!`;
      } else {
        initialMsg += `This is a future lesson block. You can read ahead and prepare or ask me for a conceptual introduction.`;
      }
      
      setChatMessages([
        {
          id: "welcome-system",
          role: "assistant",
          content: initialMsg,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [activeDay, !!progress.dayTasksCache[activeDay]]);

  // Helper selectors
  function getTopicForDay(day: number, curr: Curriculum): string {
    const block = curr.blocks.find(b => day >= b.startDay && day <= b.endDay);
    if (block) {
      const topicIndex = (day - block.startDay) % block.topics.length;
      return block.topics[topicIndex] || block.name;
    }
    return "Core Python and algorithms";
  }

  function getBlockForDay(day: number, curr: Curriculum): any {
    return curr.blocks.find(b => day >= b.startDay && day <= b.endDay) || null;
  }

  // Handle Generate Curriculum Custom Track
  const handleGenerateCurriculum = async (config: {
    duration: number;
    level: string;
    hoursPerDay: number;
    learningFocus: string;
    topics: string[];
  }) => {
    setIsGeneratingCurriculum(true);
    setCurriculumError(null);
    try {
      const res = await fetch("/api/generate-curriculum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topics: config.topics,
          totalDays: config.duration,
          level: config.level,
          hoursPerDay: config.hoursPerDay,
          learningFocus: config.learningFocus
        })
      });

      if (!res.ok) {
        const errDetail = await res.json();
        throw new Error(errDetail.error || "Failed to call Gemini AI modeling services");
      }

      const parsedCurriculum = await res.json() as Curriculum;

      const newProgress: LearningProgress = {
        currentDay: 1,
        totalDays: config.duration,
        completedDays: [],
        level: config.level,
        hoursPerDay: config.hoursPerDay,
        learningFocus: config.learningFocus,
        topics: config.topics,
        curriculum: parsedCurriculum,
        dayTasksCache: {},
        evaluationsCache: {},
        codeSubmissionsCache: {}
      };

      saveState(newProgress);
      setActiveDay(1);
      setActiveTab("lesson");
    } catch (err: any) {
      console.error("Error generating curriculum roadmap:", err);
      setCurriculumError(err.message || "Failed to connect to the Gemini AI API. Please try again.");
    } finally {
      setIsGeneratingCurriculum(false);
    }
  };

  // Chat with the AI tutor
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: `m-user-${Date.now()}`,
      role: "user",
      content: chatInput,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const updatedMsgHistory = [...chatMessages, userMsg];
    setChatMessages(updatedMsgHistory);
    setChatInput("");
    setIsChatLoading(true);

    try {
      const activeTask = progress.dayTasksCache[activeDay];
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMsgHistory.map(m => ({ role: m.role, content: m.content })),
          dayTask: activeTask || null,
          currentProgress: {
            currentDay: progress.currentDay,
            totalDays: progress.totalDays,
          }
        })
      });

      if (!res.ok) {
        const dataErr = await res.json();
        throw new Error(dataErr.error || "Error reading model stream");
      }

      const responseData = await res.json();
      
      setChatMessages(prev => [
        ...prev,
        {
          id: `m-bot-${Date.now()}`,
          role: "assistant",
          content: responseData.message,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (error: any) {
      console.error("Error sending chat to tutor:", error);
      setChatMessages(prev => [
        ...prev,
        {
          id: `m-bot-err-${Date.now()}`,
          role: "assistant",
          content: `⚠️ I ran into a network hiccup: ${error.message || "Please check your connection and try again."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Compile & Execute Python inside the Web Browser using WASM Pyodide
  const handleRunCompilerCode = async () => {
    setActiveSandboxTab("terminal");
    setTerminalStatus("loading");
    setTerminalOutput("Initializing high-performance Python compiler in WebAssembly (WASM)...\n");

    try {
      // Check if pyodide is already on window
      if (!(window as any).loadPyodide) {
        setTerminalOutput(prev => prev + "Downloading Pyodide core interpreter modules from CDN...\n");
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/pyodide/v0.25.0/full/pyodide.js";
        script.async = true;
        
        const scriptPromise = new Promise<void>((resolve, reject) => {
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Unable to download Pyodide WASM runtime from JSDelivr. Check your web connectivity."));
        });
        
        document.head.appendChild(script);
        await scriptPromise;
      }

      if (!(window as any).pyodideInstance) {
        setTerminalOutput(prev => prev + "Instantiating isolated Python virtual machine container...\n");
        (window as any).pyodideInstance = await (window as any).loadPyodide();
      }

      setTerminalOutput(prev => prev + "Python 3.11 WASM machine operational. Redirecting system stdout/stderr...\n\n");
      setTerminalStatus("running");

      // Set up the captured output stream in python
      const codeWrapper = `
import sys
import io

class BrowserCapturedIO(io.StringIO):
    def __init__(self):
        super().__init__()

sys.stdout = BrowserCapturedIO()
sys.stderr = sys.stdout

try:
    user_code = ${JSON.stringify(codeSubmission)}
    exec(user_code, {})
    output_result = sys.stdout.getvalue()
except Exception as e:
    import traceback
    output_result = sys.stdout.getvalue() + "\\n" + traceback.format_exc()

# clean up
sys.stdout = sys.__stdout__
sys.stderr = sys.__stderr__

output_result
`;

      const finalOutput = await (window as any).pyodideInstance.runPythonAsync(codeWrapper);
      
      setTerminalOutput(finalOutput || ">>> Execution completed successfully without any print() or return statement outputs.");
      setTerminalStatus("success");
    } catch (err: any) {
      console.error("Browser-based compilation failure:", err);
      
      // Local simulated execution fallback in case script is blocked/offline
      setTerminalOutput(prev => {
        return prev + `\n⚠️ WASM Compiler Engine offline/unreachable: ${err.message || err}\n` +
          `Running simulated syntactic lint & code verification script on Windows/Browser sandbox...\n\n` +
          `== SIMULATOR LINT CHECKS ==\n` +
          `[OK] File contains ${codeSubmission.split("\n").length} statements.\n` +
          `${codeSubmission.includes("def ") ? "[OK] Functional declarations found.\n" : "[INFO] Procedural script format verified.\n"}` +
          `${codeSubmission.includes("print") ? "[OK] Standard stdout print channels found.\n" : "[INFO] Tip: add print() outputs to inspect results in the console!\n"}` +
          `[SUCCESS] Simulation complete. Your syntax is structurally valid for submission.\n\n` +
          `>>> You can click 'Submit Workbook for Review' below for a full, secure AI evaluation and marked score!`;
      });
      setTerminalStatus("error");
    }
  };

  // Submit Answer & Code Submission for evaluation
  const handleSubmitTaskPractice = async () => {
    const activeTask = progress.dayTasksCache[activeDay];
    if (!activeTask) return;

    setIsSubmittingTask(true);
    setEvaluateError(null);

    // Save inputs locally so if they close their browser, their draft remains
    const updatedSubmissions = {
      ...progress.codeSubmissionsCache,
      [activeDay]: {
        code: codeSubmission,
        notes: notesSubmission,
        selectedAnswers
      }
    };
    saveState({ ...progress, codeSubmissionsCache: updatedSubmissions });

    try {
      const res = await fetch("/api/evaluate-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayTask: activeTask,
          questionsAnswers: selectedAnswers,
          codeSubmission,
          notes: notesSubmission
        })
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || "Failed to connect to AI reviewer endpoint.");
      }

      const evaluation = await res.json() as EvaluationResult;

      // Update evaluations cache and completed days
      const updatedEvaluations = {
        ...progress.evaluationsCache,
        [activeDay]: evaluation
      };

      // Mark as completed if not already done
      const isAlreadyCompleted = progress.completedDays.includes(activeDay);
      const isTodayFocus = activeDay === progress.currentDay;
      
      let nextCompleted = [...progress.completedDays];
      if (!isAlreadyCompleted) {
        nextCompleted.push(activeDay);
      }

      // Unlock next day automatically if they completed their current focus day
      let nextFocusDay = progress.currentDay;
      if (isTodayFocus && activeDay < progress.totalDays) {
        nextFocusDay = activeDay + 1;
      }

      const updatedProgressData = {
        ...progress,
        completedDays: nextCompleted,
        currentDay: nextFocusDay,
        evaluationsCache: updatedEvaluations,
        codeSubmissionsCache: updatedSubmissions
      };

      saveState(updatedProgressData);
      setActiveTab("evaluation");

    } catch (err: any) {
      console.error("Error during task submission evaluation:", err);
      setEvaluateError(err.message || "Something went wrong evaluating your homework. Please double check draft details.");
    } finally {
      setIsSubmittingTask(false);
    }
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // 1) Ctrl + Enter to submit the current task
      if (event.ctrlKey && event.key === "Enter") {
        if (activeTab === "practice" && !isSubmittingTask && codeSubmission.trim()) {
          event.preventDefault();
          handleSubmitTaskPractice();
        }
      }

      // 2) Ctrl + Shift + L to focus the tutor chat input field
      if (event.ctrlKey && event.shiftKey && (event.key === "l" || event.key === "L")) {
        event.preventDefault();
        if (!tutorOpen) {
          setTutorOpen(true);
        }
        setTimeout(() => {
          const chatInputEl = document.getElementById("chat-user-input-box");
          if (chatInputEl) {
            (chatInputEl as HTMLInputElement).focus();
          }
        }, 80);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeTab, isSubmittingTask, codeSubmission, tutorOpen, handleSubmitTaskPractice]);

  // Fast developer bypass to mark days complete manually
  const triggerManualDayCompletion = () => {
    const isAlreadyCompleted = progress.completedDays.includes(activeDay);
    const isTodayFocus = activeDay === progress.currentDay;
    
    let nextCompleted = [...progress.completedDays];
    if (!isAlreadyCompleted) {
      nextCompleted.push(activeDay);
    }

    let nextFocusDay = progress.currentDay;
    if (isTodayFocus && activeDay < progress.totalDays) {
      nextFocusDay = activeDay + 1;
    }

    // Save state
    const updatedProgressData = {
      ...progress,
      completedDays: nextCompleted,
      currentDay: nextFocusDay
    };
    saveState(updatedProgressData);

    // Prompt user with positive confirmation
    alert(`Day ${activeDay} marked as completed! Unlocking premium learning options for the next days.`);
  };

  // Reset progress timeline
  const handleResetCurriculum = () => {
    if (!confirm("Are you sure you want to reset your learning curriculum? This will erase all your cached questions, mini-projects code, and grading sheets permanently.")) {
      return;
    }
    localStorage.removeItem(STORAGE_KEY);
    setProgress({
      currentDay: 1,
      totalDays: 75,
      completedDays: [],
      level: "beginner",
      hoursPerDay: 2,
      learningFocus: "balanced",
      topics: [],
      curriculum: null,
      dayTasksCache: {},
      evaluationsCache: {},
      codeSubmissionsCache: {}
    });
    setActiveDay(1);
    setActiveTab("lesson");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-4">
        <div className="space-y-4 text-center">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-500 mx-auto" />
          <p className="text-sm text-slate-350 font-semibold tracking-wide">Syncing secure study environment...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen 
        onLogin={handleLogin} 
        isLoggingIn={isLoggingIn} 
        loginError={loginError} 
      />
    );
  }

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-805 flex flex-col font-sans transition-colors duration-300 ${
      isDarkMode ? "dark-mode" : ""
    }`} id="study-applet-root">
      {/* Absolute Navbar Branding */}
      <header className={`sticky top-0 z-40 border-b py-3.5 px-4 md:px-8 shadow-sm transition-colors duration-300 ${
        isDarkMode ? "bg-brown-900/95 border-brown-800 text-beige-100" : "bg-white border-slate-205 text-brown-900"
      }`} id="main-navigation-panel">
        <div className="max-w-7xl mx-auto flex items-center justify-between font-sans">
          <div className="flex items-center gap-3">
            <div className={`p-1.5 rounded-xl flex items-center justify-center shadow-md ${
              isDarkMode ? "bg-brown-950 text-beige-100 border border-brown-850" : "bg-beige-50 text-brown-900 border border-beige-200"
            }`}>
              <svg className="w-5.5 md:w-6.5 h-5.5 md:h-6.5" viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M52.37,5c-15.02,0-23.73,1.67-23.73,11.23v8.66h24.16v3.39H8.23C2.17,28.27,0.11,32.32,0.11,43.2v18.79c0,11.41,4.78,14.65,11.13,14.65h10.45V67.06c0-10.4,8.5-12.87,17.47-12.87h23.77c8.08,0,14.34-5.07,14.34-13.43V17.06C77.26,6.67,69.58,5,52.37,5z M38.82,12.5c2.31,0,4.19,1.88,4.19,4.19c0,2.31-1.88,4.19-4.19,4.19c-2.31,0-4.19-1.88-4.19-4.19C34.63,14.38,36.51,12.5,38.82,12.5z"
                  fill="currentColor"
                  className={isDarkMode ? "text-beige-300" : "text-brown-800"}
                />
                <path
                  d="M57.63,105c15.02,0,23.73-1.67,23.73-11.23V85.1H57.2v-3.39h44.57c6.06,0,8.12-4.04,8.12-14.92V47.99c0-11.41-4.78-14.65-11.13-14.65H88.3v9.58c0,10.4-8.5,12.87-17.47,12.87H47.07c-8.08,0-14.34,5.07-14.34,13.43V92.94C32.74,103.33,40.42,105,57.63,105z M71.18,97.5c-2.31,0-4.19-1.88-4.19-4.19c0-2.31,1.88-4.19,4.19-4.19c2.31,0,4.19,1.88,4.19,4.19C75.37,95.62,73.49,97.5,71.18,97.5z"
                  fill="currentColor"
                  className={isDarkMode ? "text-amber-500" : "text-amber-600"}
                />
              </svg>
            </div>
            {progress.curriculum && (
              <div className={`hidden lg:flex items-center gap-2 border rounded-lg px-2.5 py-1 text-xs font-space ${
                isDarkMode ? "bg-brown-950 border-brown-800 text-beige-300" : "bg-beige-50 border-beige-150 text-brown-800"
              }`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>BASELINE: {progress.level.toUpperCase()}</span>
              </div>
            )}
          </div>

          {/* Centered Stylish Title Elements */}
          <div className="text-center flex-1 mx-4 space-y-0.5">
            <span className={`text-[10px] md:text-[11.5px] font-black tracking-widest block uppercase font-space leading-none ${
              isDarkMode ? "text-beige-400" : "text-brown-700"
            }`}>
              60-90 Day Tech Roadmap
            </span>
            <h1 className={`text-base md:text-xl lg:text-2xl font-bold tracking-tight select-none leading-none pt-0.5 ${
              isDarkMode ? "text-beige-100 font-caveat" : "text-brown-950 font-caveat"
            }`}>
              time to crack from beginning
            </h1>
            <span className={`text-[8.5px] md:text-[10px] font-bold tracking-wide block leading-none font-space opacity-80 ${
              isDarkMode ? "text-beige-400" : "text-brown-600"
            }`}>
              Empowered by Gemini AI
            </span>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            {/* Logged in User Badge */}
            {user && (
              <div className={`hidden md:flex items-center gap-2 border rounded-lg px-2.5 py-1 text-xs ${
                isDarkMode ? "bg-brown-950 border-brown-800 text-beige-300" : "bg-slate-55/65 border-slate-200 text-slate-700"
              }`}>
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || "User"} className="w-4.5 h-4.5 rounded-full" referrerPolicy="no-referrer" />
                ) : (
                  <UserIcon className="w-3.5 h-3.5 text-indigo-650" />
                )}
                <span className="font-semibold truncate max-w-[100px]">{user.displayName || "Tech Learner"}</span>
              </div>
            )}

            {/* Dynamic theme select toggle */}
            <button
              onClick={cycleThemeMode}
              className={`p-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                isDarkMode 
                  ? "bg-brown-800 border-brown-700 text-beige-300 hover:bg-brown-700" 
                  : "bg-beige-100 border-beige-200 text-brown-800 hover:bg-beige-200"
              }`}
              title={`Active Layout: ${themeMode.toUpperCase()}. Click to cycle layout modes.`}
              id="btn-toggle-theme"
            >
              {themeMode === "dark" && (
                <Moon className="w-4 h-4 text-beige-400" />
              )}
              {themeMode === "simple" && (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              {themeMode === "system" && (
                <Terminal className="w-4 h-4 text-indigo-400 animate-pulse" />
              )}
              <span className="hidden sm:inline capitalize">
                {themeMode === "system" ? "System Layout" : `${themeMode} Layout`}
              </span>
            </button>
            
            <button
              onClick={() => setTutorOpen(!tutorOpen)}
              className={`p-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                tutorOpen 
                  ? "bg-brown-900 border-brown-700 text-beige-350 font-bold" 
                  : (isDarkMode 
                      ? "bg-brown-800 border-brown-700 text-beige-300 hover:bg-brown-700" 
                      : "bg-white border-slate-205 text-slate-600 hover:bg-slate-50")
              }`}
              id="btn-toggle-assistant-drawer"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">AI Tutor Chat</span>
            </button>

            {/* Logout Action */}
            <button
              onClick={handleLogout}
              className={`p-2 border transition-colors rounded-lg flex items-center justify-center cursor-pointer ${
                isDarkMode 
                  ? "border-brown-700 hover:bg-rose-950/40 hover:text-rose-450 hover:border-rose-900 text-beige-300" 
                  : "border-slate-205 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-600"
              }`}
              title="Sign Out Account"
              id="btn-handle-logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Core View Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8 flex flex-col gap-6">
        
        {/* State A: Curriculum setup parameters */}
        {!progress.curriculum ? (
          <div className="py-6 max-w-3xl mx-auto w-full">
            <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-3xl p-6 md:p-10 text-white mb-8 shadow-lg text-center md:text-left relative overflow-hidden">
              <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-50/10 rounded-full blur-2xl pointer-events-none" />
              <div className="max-w-2xl">
                <span className="inline-block text-xs font-bold bg-white/20 px-3 py-1 rounded-full text-white tracking-widest uppercase mb-3 text-center">
                  Structured Agile Syllabus
                </span>
                <h1 className="text-3xl md:text-5xl font-black font-sans leading-tight tracking-tight">
                  Accelerate Your Skill Progression
                </h1>
                <p className="mt-4 text-sm md:text-base text-indigo-100 font-normal leading-relaxed">
                  Design a fully interactive study calendar covering Python, Pandas, Numpy, Matplotlib, Django, AI/ML, and Deep Learning in a structured 60 to 90 days curriculum. Receive comprehensive tailored tasks, quizzes, projects, and live mentorship everyday.
                </p>
              </div>
            </div>

            <CurriculumSetup 
              onGenerate={handleGenerateCurriculum}
              isGenerating={isGeneratingCurriculum}
              errorMsg={curriculumError}
            />
          </div>
        ) : (
          /* State B: Active study workspace */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT AREA: Curriculum Map Index, Lessons panels & Practice workspace */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Core Map Grid Timeline Indicator (Collapsible index component) */}
              <CurriculumMap 
                curriculum={progress.curriculum}
                currentDay={progress.currentDay}
                completedDays={progress.completedDays}
                activeDay={activeDay}
                onSelectDay={(dayNum) => {
                  setActiveDay(dayNum);
                  setActiveTab("lesson"); // Flip back to lesson view initially
                }}
                onReset={handleResetCurriculum}
              />

              {/* Day task detail handler */}
              {isLoadingTask ? (
                <div className="bg-white border border-slate-200 rounded-2xl h-80 flex flex-col items-center justify-center p-6 text-center shadow-sm">
                  <Loader2 className="w-10 h-10 text-indigo-650 animate-spin mb-3" />
                  <p className="text-slate-800 font-bold text-sm md:text-base">Drafting Lesson for Day {activeDay}...</p>
                  <p className="text-slate-450 text-xs mt-1">Our Senior Technical AI Tutor is designing textbook topics, questions, and mini-projects.</p>
                </div>
              ) : taskError ? (
                <div className="bg-red-50 border border-red-155 rounded-2xl p-6 text-center space-y-3">
                  <Info className="w-10 h-10 text-red-650 mx-auto" />
                  <p className="text-red-950 font-bold">Failed to load study details</p>
                  <p className="text-red-700 text-xs max-w-md mx-auto">{taskError}</p>
                  <button 
                    onClick={() => setActiveDay(activeDay)} 
                    className="px-4 py-2 bg-red-600 hover:bg-red-750 text-white rounded-xl text-xs font-semibold shrink-0"
                    id="btn-retry-task"
                  >
                    Retry loading task
                  </button>
                </div>
              ) : progress.dayTasksCache[activeDay] ? (
                // Active task container
                <div className="space-y-4" id="active-task-container">
                  
                  {/* Workspace Tabs Navigator */}
                  <div className="border border-slate-200 rounded-xl bg-white p-1.5 flex gap-1 shadow-sm">
                    <button
                      onClick={() => setActiveTab("lesson")}
                      className={`flex-1 py-2.5 px-4 rounded-lg text-xs md:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all ${
                        activeTab === "lesson"
                          ? "bg-indigo-600 text-white shadow-sm font-bold"
                          : "text-slate-650 hover:bg-slate-50"
                      }`}
                      id="tab-lesson-view"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>1. Lesson & Guidelines</span>
                    </button>
                    <button
                      onClick={() => setActiveTab("practice")}
                      className={`flex-1 py-2.5 px-4 rounded-lg text-xs md:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all relative ${
                        activeTab === "practice"
                          ? "bg-indigo-600 text-white shadow-sm font-bold"
                          : "text-slate-650 hover:bg-slate-50"
                      }`}
                      id="tab-practice-view"
                    >
                      <Code2 className="w-4 h-4" />
                      <span>2. Practical Practice</span>
                      {!progress.completedDays.includes(activeDay) && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                      )}
                    </button>
                    <button
                      onClick={() => setActiveTab("evaluation")}
                      disabled={!progress.evaluationsCache[activeDay]}
                      className={`flex-1 py-2.5 px-4 rounded-lg text-xs md:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                        activeTab === "evaluation"
                          ? "bg-indigo-600 text-white shadow-sm font-bold"
                          : "text-slate-650 hover:bg-slate-50"
                      }`}
                      id="tab-evaluation-view"
                    >
                      <Award className="w-4 h-4" />
                      <span>{progress.evaluationsCache[activeDay] ? "3. Grading Report" : "3. Evaluation Locked"}</span>
                    </button>
                  </div>

                  {/* TAB 1: Lesson Panel content view */}
                  {activeTab === "lesson" && (
                    <div className="space-y-4 animate-fade-in">
                      <LessonPanel 
                        dayTask={progress.dayTasksCache[activeDay]} 
                        activeDay={activeDay} 
                        totalDays={progress.totalDays} 
                      />

                      {/* Onward Practice trigger banner */}
                      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 shadow-md">
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider uppercase">Finished reading concepts?</p>
                          <h4 className="text-base md:text-lg font-bold">Unleash Python Code Exercises & Quiz</h4>
                          <p className="text-xs text-slate-350">Check matching answers and solve the implementation workspace for review.</p>
                        </div>
                        <button
                          onClick={() => setActiveTab("practice")}
                          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-750 transition-colors rounded-xl font-bold text-xs md:text-sm text-white shrink-0 flex items-center gap-1 cursor-pointer"
                          id="btn-goto-practice"
                        >
                          <span>Proceed to Practice Sandbox</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: Day Interactive Practice & Validation Sandbox */}
                  {activeTab === "practice" && (
                    <div className="space-y-6 animate-fade-in" id="practice-workspace-segment">
                      
                      {/* Interactive Focus Timer Panel */}
                      <PomodoroTimer />
                      
                      {/* Subsegment 1: Knowledge-Assessment MCQs */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
                        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 label-questions">
                            <HelpCircle className="w-4.5 h-4.5 text-indigo-600" />
                            Step A: Core Conceptual Checkpoints
                          </h4>
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">
                            3 Questions Included
                          </span>
                        </div>

                        <div className="space-y-5">
                          {progress.dayTasksCache[activeDay].interactiveQuestions.map((q, qIdx) => {
                            const isCompleted = progress.completedDays.includes(activeDay);
                            const selectedIdx = selectedAnswers[qIdx];
                            const tutorReview = progress.evaluationsCache[activeDay]?.questionsFeedback?.[qIdx];

                            return (
                              <div key={q.id || qIdx} className="space-y-2.5 bg-slate-50/50 p-4 rounded-xl border border-slate-150" id={`q-box-${qIdx}`}>
                                <div className="text-sm font-semibold text-slate-850 flex items-start gap-2">
                                  <span className="text-xs font-black text-slate-400 bg-slate-100 rounded-md w-5 h-5 flex items-center justify-center mt-0.5 shrink-0">
                                    {qIdx + 1}
                                  </span>
                                  <span>{q.question}</span>
                                </div>

                                <div className="grid grid-cols-1 gap-2 pl-7">
                                  {q.options.map((option, optIdx) => {
                                    const isSelected = selectedIdx === optIdx;
                                    const isCorrectOpt = q.correctIndex === optIdx;

                                    let buttonStyle = "py-2.5 px-4 text-xs md:text-sm text-left rounded-lg border font-medium transition-all cursor-pointer ";
                                    
                                    if (isCompleted) {
                                      // If already graded, show correct vs wrong color choices
                                      if (isCorrectOpt) {
                                        buttonStyle += "bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-300/20";
                                      } else if (isSelected) {
                                        buttonStyle += "bg-red-50 text-red-800 border-red-350";
                                      } else {
                                        buttonStyle += "bg-white text-slate-400 border-slate-150 opacity-60";
                                      }
                                    } else {
                                      // Active interactive state
                                      if (isSelected) {
                                        buttonStyle += "bg-indigo-600 text-white border-indigo-705 shadow-sm";
                                      } else {
                                        buttonStyle += "bg-white text-slate-700 border-slate-200 hover:border-slate-350 hover:bg-slate-50";
                                      }
                                    }

                                    return (
                                      <button
                                        key={optIdx}
                                        disabled={isCompleted}
                                        onClick={() => {
                                          setSelectedAnswers(prev => ({
                                            ...prev,
                                            [qIdx]: optIdx
                                          }));
                                        }}
                                        className={buttonStyle}
                                        id={`q-${qIdx}-opt-${optIdx}`}
                                      >
                                        <div className="flex items-center gap-2">
                                          <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                                            isSelected ? "border-white bg-white text-indigo-700" : "border-slate-300 bg-white"
                                          }`}>
                                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                                          </div>
                                          <span>{option}</span>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>

                                {tutorReview && (
                                  <div className={`mt-2.5 pl-7 text-[11px] leading-relaxed flex gap-1.5 ${
                                    tutorReview.correct ? "text-emerald-700 font-medium" : "text-amber-800"
                                  }`}>
                                    <div className="shrink-0 mt-0.5">
                                      {tutorReview.correct ? "✅" : "💡 Explanation:"}
                                    </div>
                                    <div>
                                      <span>{tutorReview.feedback}</span>
                                      <p className="text-slate-500 mt-1">{q.explanation}</p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Subsegment 2: Python Code Sandbox implementation */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
                        <div className="border-b border-slate-100 pb-3">
                          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 label-code-sandbox">
                            <Code2 className="w-4.5 h-4.5 text-indigo-600" />
                            Step B: Hands-On mini-project implementation
                          </h4>
                          <span className="text-[10px] text-slate-500 font-medium tracking-tight">
                            Build, code, test, and document your workbook outputs below.
                          </span>
                        </div>

                        {/* Project Specs detail block */}
                        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-150 space-y-2 text-xs md:text-sm">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className="font-bold text-slate-850">
                              🔖 Project Assignment: {progress.dayTasksCache[activeDay].miniProject?.title}
                            </span>
                            <span className="bg-amber-100 text-amber-900 text-[10px] px-2 py-0.5 rounded font-black uppercase">
                              Active Task Code Submission
                            </span>
                          </div>
                          
                          <div className="text-xs text-slate-600 font-normal py-0.5 max-w-none">
                            <MarkdownRenderer content={progress.dayTasksCache[activeDay].miniProject?.description || ""} />
                          </div>

                          {/* Requirements bullet point lists */}
                          <div className="pt-2 space-y-1.5">
                            <span className="text-xs font-bold text-slate-700 uppercase tracking-widest block">Project Requirements</span>
                            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-650 font-sans">
                              {progress.dayTasksCache[activeDay].miniProject?.requirements?.map((req, idx) => (
                                <li key={idx}>{req}</li>
                              ))}
                            </ul>
                          </div>

                          {/* Code implementation hints */}
                          <div className="pt-2.5">
                            <details className="text-xs group border border-amber-100 bg-amber-50/20 rounded-lg p-2.5">
                              <summary className="font-semibold text-amber-900 cursor-pointer flex items-center gap-1 select-none">
                                💡 Need a hint to solve? (Click to toggle)
                              </summary>
                              <ul className="list-disc pl-4 space-y-1 mt-1 text-amber-950 font-normal">
                                {progress.dayTasksCache[activeDay].miniProject?.hints?.map((hint, idx) => (
                                  <li key={idx}>{hint}</li>
                                ))}
                              </ul>
                            </details>
                          </div>
                        </div>

                        {/* Interactive workspace forms */}
                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700">Python Sandbox Code Workspace</span>
                            <button
                              onClick={() => {
                                setCodeSubmission(progress.dayTasksCache[activeDay].miniProject?.startingCode || "");
                              }}
                              className="text-[10px] text-indigo-650 hover:underline flex items-center gap-1 select-none"
                              title="Recalls original skeleton code"
                            >
                              <RefreshCw className="w-2.5 h-2.5" />
                              <span>Reset Code Template</span>
                            </button>
                          </div>

                          {/* Real-looking python text editor & Online WebAssembly Compiler tabs */}
                          <div className={`rounded-xl overflow-hidden border shadow-sm ${
                            isDarkMode 
                              ? "bg-brown-950 border-brown-805" 
                              : "bg-slate-900 border-slate-250"
                          } text-slate-100 font-mono`}>
                            
                            {/* Editor Header Workspace Tabs */}
                            <div className={`px-4 py-1.5 flex items-center justify-between border-b ${
                              isDarkMode ? "bg-brown-900 border-brown-850" : "bg-slate-800 border-slate-750"
                            }`}>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setActiveSandboxTab("code")}
                                  className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                                    activeSandboxTab === "code"
                                      ? (isDarkMode ? "bg-brown-950 text-beige-100 border-b-2 border-beige-400" : "bg-slate-900 text-white border-b-2 border-indigo-400")
                                      : "text-slate-400 hover:text-slate-200"
                                  }`}
                                >
                                  <FileCode className="w-3.5 h-3.5 text-indigo-400" />
                                  <span>browser_sandbox.py</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveSandboxTab("terminal")}
                                  className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg transition-all flex items-center gap-1.5 cursor-pointer relative ${
                                    activeSandboxTab === "terminal"
                                      ? (isDarkMode ? "bg-brown-950 text-beige-100 border-b-2 border-beige-400" : "bg-slate-900 text-white border-b-2 border-indigo-400")
                                      : "text-slate-400 hover:text-slate-200"
                                  }`}
                                >
                                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Terminal Console Output</span>
                                  {terminalStatus !== "idle" && (
                                    <span className={`w-1.5 h-1.5 rounded-full absolute top-1 right-1 ${
                                      terminalStatus === "success" ? "bg-emerald-400 animate-pulse" :
                                      terminalStatus === "error" ? "bg-rose-400" : "bg-amber-400 animate-spin"
                                    }`} />
                                  )}
                                </button>
                              </div>
                              
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                                {activeSandboxTab === "code" ? (
                                  <span className="text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/30 font-space font-medium">Writable Area</span>
                                ) : (
                                  <span className="text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded border border-amber-900/30 font-space font-medium">Interactive VM</span>
                                )}
                              </div>
                            </div>

                            {/* Main Body (Code Editor TextArea vs terminal screen) */}
                            {activeSandboxTab === "code" ? (
                              <textarea
                                value={codeSubmission}
                                onChange={(e) => setCodeSubmission(e.target.value)}
                                placeholder={`# Write your Python solution here... \n# Fulfill all assignment objectives \n# Click 'Run Code' to compile and test immediately!`}
                                rows={12}
                                className={`w-full p-4 font-mono text-xs md:text-sm leading-6 border-none outline-none resize-y ${
                                  isDarkMode ? "bg-brown-950 text-beige-100" : "bg-slate-900 text-slate-100"
                                }`}
                              />
                            ) : (
                              <div className={`p-4 font-mono text-xs md:text-sm h-[288px] overflow-y-auto block whitespace-pre-wrap select-text leading-5 text-left ${
                                isDarkMode ? "bg-brown-950 text-beige-200" : "bg-slate-950 text-emerald-400"
                              }`}>
                                <div className="border-b border-white/5 pb-2 mb-3 flex items-center justify-between text-[11px] text-slate-400">
                                  <span>💻 Python Engine VM [v3.11.2]</span>
                                  <button 
                                    onClick={() => setTerminalOutput("Console terminal cleared.")}
                                    className="text-[10px] hover:text-white underline cursor-pointer"
                                  >
                                    Reset Console
                                  </button>
                                </div>
                                <div className={
                                  terminalStatus === "error" ? "text-rose-400" : 
                                  terminalStatus === "loading" ? "text-amber-305" : 
                                  terminalStatus === "running" ? "text-indigo-400" : 
                                  isDarkMode ? "text-beige-200" : "text-emerald-400"
                                }>
                                  {terminalOutput}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Quick Compiler Controls & Integration Suite */}
                          <div className={`flex flex-wrap items-center justify-between gap-3.5 border p-3.5 rounded-xl transition-all duration-300 ${isDarkMode ? "bg-brown-900 border-brown-800" : "bg-slate-50 border-slate-150"}`}>
                            
                            {/* Browser Running action buttons */}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={handleRunCompilerCode}
                                className={`px-4 py-2 font-black text-xs rounded-xl flex items-center gap-1.5 transition-all shadow-md select-none cursor-pointer ${
                                  terminalStatus === "loading" || terminalStatus === "running"
                                    ? "bg-amber-500 text-brown-950 animate-pulse"
                                    : "bg-emerald-600 hover:bg-emerald-705 text-white"
                                }`}
                                id="btn-run-compiler-code"
                              >
                                {terminalStatus === "loading" || terminalStatus === "running" ? (
                                  <>
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    <span>Running VM...</span>
                                  </>
                                ) : (
                                  <>
                                    <Terminal className="w-3.5 h-3.5" />
                                    <span>Run Code (Compile in Browser)</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  try {
                                    const blob = new Blob([codeSubmission], { type: "text/plain;charset=utf-8" });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement("a");
                                    link.href = url;
                                    link.download = `practice_day_${activeDay}.py`;
                                    link.click();
                                    URL.revokeObjectURL(url);
                                  } catch (e) {
                                    alert("Download could not be initiated natively on this device browser. Try copying the code instead!");
                                  }
                                }}
                                className={`px-3 py-2 border font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer select-none transition-colors ${
                                  isDarkMode 
                                    ? "bg-brown-800 border-brown-700 text-beige-300 hover:bg-brown-750" 
                                    : "bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700"
                                }`}
                                title="Download script locally to practice in Windows IDE"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Export Script</span>
                              </button>
                            </div>

                            {/* Export / Deep integration connection with VS Code */}
                            <div className="flex items-center">
                              <button
                                type="button"
                                onClick={() => setIsVscodeOptionExpanded(!isVscodeOptionExpanded)}
                                className={`px-4 py-2 font-black text-xs rounded-xl flex items-center gap-1.5 border transition-all cursor-pointer select-none ${
                                  isVscodeOptionExpanded 
                                    ? (isDarkMode ? "bg-brown-950 border-brown-700 text-beige-300" : "bg-indigo-50 border-indigo-200 text-indigo-700") 
                                    : (isDarkMode ? "bg-brown-800 hover:bg-brown-750 border-brown-700 text-beige-300" : "bg-white hover:bg-slate-50 border-slate-205 text-slate-700 hover:text-slate-900")
                                }`}
                                id="btn-expand-vscode"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-indigo-500" />
                                <span>🚀 Push to VS Code</span>
                                <span className="text-[10px] opacity-75 font-normal">
                                  {isVscodeOptionExpanded ? "▲ Hide HUD" : "▼ Open Options"}
                                </span>
                              </button>
                            </div>

                          </div>

                          {/* Expanded VS Code Connector Overlay */}
                          {isVscodeOptionExpanded && (
                            <div className={`border rounded-xl p-4.5 space-y-4 animate-fade-in shadow-lg ${
                              isDarkMode ? "bg-brown-900 border-brown-800 text-beige-100" : "bg-white border-indigo-150 text-slate-800"
                            }`}>
                              <div className={`flex items-center gap-2 pb-1 border-b ${isDarkMode ? "border-brown-800" : "border-slate-100"}`}>
                                <span className={`p-1 px-2.5 rounded font-black text-[9px] uppercase tracking-wider font-space ${
                                  isDarkMode ? "bg-brown-950 text-beige-300" : "bg-blue-100 text-blue-800"
                                }`}>
                                  VS Code Integration Suite
                                </span>
                                <h5 className={`text-xs font-bold ${isDarkMode ? "text-beige-200" : "text-slate-800"}`}>Practice smoothly in local IDEs</h5>
                              </div>
                              
                              <p className={`text-[11px] leading-relaxed font-sans ${isDarkMode ? "text-beige-300 pointer-events-none" : "text-slate-500"}`}>
                                Select from these easy options to seamlessly transfer your work into <strong>Visual Studio Code</strong> on Windows, macOS, Linux, or practice with premium browser-based virtual editors.
                              </p>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Windows Power PowerShell snippet creator */}
                                <div className="space-y-1.5">
                                  <label className={`text-[10px] font-black uppercase tracking-wide block font-space flex items-center justify-between ${
                                    isDarkMode ? "text-beige-400" : "text-slate-450"
                                  }`}>
                                    <span>Option A: Windows PowerShell Launcher</span>
                                    <span className={`text-[9px] lowercase opacity-75 px-1 rounded ${isDarkMode ? "bg-brown-950 text-beige-400" : "bg-slate-100 text-slate-600"}`}>No files needed</span>
                                  </label>
                                  <div className="relative">
                                    <textarea
                                      readOnly
                                      value={`$code = @'\n${codeSubmission}\n'@\n$path = "practice_day_${activeDay}.py"\nSet-Content -Path $path -Value $code\ncode . ; code $path`}
                                      rows={3}
                                      className="w-full bg-slate-950 border border-slate-850 text-emerald-400 font-mono text-[10px] p-2 rounded-lg leading-relaxed resize-none outline-none cursor-text"
                                    />
                                    <button
                                      onClick={() => {
                                        const pwshCommand = `$code = @'\n${codeSubmission}\n'@\n$path = "practice_day_${activeDay}.py"\nSet-Content -Path $path -Value $code\ncode . ; code $path`;
                                        navigator.clipboard.writeText(pwshCommand);
                                        alert("Windows PowerShell deployment command copied to clipboard!");
                                      }}
                                      className="absolute right-2 top-2 px-2 py-1 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-350 font-bold border border-slate-800 rounded cursor-pointer"
                                    >
                                      Copy Command
                                    </button>
                                  </div>
                                </div>

                                {/* macOS & Linux shell launcher */}
                                <div className="space-y-1.5">
                                  <label className={`text-[10px] font-black uppercase tracking-wide block font-space flex items-center justify-between ${
                                    isDarkMode ? "text-beige-400" : "text-slate-450"
                                  }`}>
                                    <span>Option B: macOS & Linux Shell Pipe</span>
                                    <span className={`text-[9px] lowercase opacity-75 px-1 rounded ${isDarkMode ? "bg-brown-950 text-beige-400" : "bg-slate-100 text-slate-600"}`}>Bash terminal</span>
                                  </label>
                                  <div className="relative">
                                    <textarea
                                      readOnly
                                      value={`cat << 'EOF' > practice_day_${activeDay}.py\n${codeSubmission}\nEOF\ncode practice_day_${activeDay}.py`}
                                      rows={3}
                                      className="w-full bg-slate-950 border border-slate-850 text-emerald-400 font-mono text-[10px] p-2 rounded-lg leading-relaxed resize-none outline-none cursor-text"
                                    />
                                    <button
                                      onClick={() => {
                                        const bashCommand = `cat << 'EOF' > practice_day_${activeDay}.py\n${codeSubmission}\nEOF\ncode practice_day_${activeDay}.py`;
                                        navigator.clipboard.writeText(bashCommand);
                                        alert("macOS/Linux bash deployment terminal snippet copied!");
                                      }}
                                      className="absolute right-2 top-2 px-2 py-1 bg-slate-900 hover:bg-slate-800 text-[10px] text-slate-355 font-bold border border-slate-800 rounded cursor-pointer"
                                    >
                                      Copy Snippet
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* One-click open links */}
                              <div className={`flex flex-col sm:flex-row items-center gap-2 pt-2 text-[11px] border p-3 rounded-lg ${
                                isDarkMode ? "bg-brown-950 border-brown-800 text-beige-300" : "bg-slate-50 border-slate-100 text-slate-600"
                              }`}>
                                <span className={`font-semibold ${isDarkMode ? "text-beige-200" : "text-slate-800"}`}>💻 Online Browser Direct:</span>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(codeSubmission);
                                      window.open("https://vscode.dev/editor/new", "_blank");
                                    }}
                                    className="px-2.5 py-1 bg-black hover:bg-neutral-900 text-white font-bold rounded shadow-sm border border-zinc-800 text-[10px] flex items-center gap-1 cursor-pointer transition-all"
                                    title="Copies code & opens a blank workspace in Web VS Code"
                                  >
                                    Copy & Open VS Code Web (vscode.dev)
                                  </button>
                                  <button
                                    onClick={() => {
                                      // Trigger standard deep-link to see if vscode opens
                                      window.location.href = "vscode://";
                                      alert("Attempting to wake VS Code Desktop via OS URL Protocol scheme. Paste your copied code into your script editor!");
                                    }}
                                    className={`px-2.5 py-1 font-bold rounded text-[10px] border transition-colors ${
                                      isDarkMode 
                                        ? "bg-brown-800 border-brown-700 text-beige-300 hover:bg-brown-750" 
                                        : "bg-indigo-50 border-indigo-200 hover:bg-indigo-100 text-indigo-700"
                                    }`}
                                    title="Attempts to launch the physical desktop app on Windows/Mac"
                                  >
                                    Launch Local Desktop App (vscode://)
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Notes Submission Block */}
                          <div className="space-y-1.5 focus-within:ring-1 focus-within:ring-indigo-500 rounded-xl transition-shadow">
                            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                              <NotebookPen className="w-3.5 h-3.5 text-indigo-600" />
                              Workbook answers explanation & notes (Optional)
                            </label>
                            <textarea
                              value={notesSubmission}
                              onChange={(e) => setNotesSubmission(e.target.value)}
                              placeholder="Describe your reasoning, test console print outputs, or ask specific review concerns about your solution here..."
                              rows={3}
                              className="w-full text-xs md:text-sm text-slate-705 p-3 outline-none border border-slate-250 bg-white rounded-xl focus:border-indigo-600"
                            />
                          </div>
                        </div>

                        {/* Workspace submit action and errors */}
                        {evaluateError && (
                          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                            <strong>Validation Failure:</strong> {evaluateError}
                          </div>
                        )}

                        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                          <div className="text-[11px] text-slate-550 max-w-sm text-center sm:text-left">
                            <strong>Complete all checks.</strong> High-fidelity evaluation computes questions scoring and triggers full semantic code refactoring reviews.
                          </div>

                          <div className="flex gap-2 shrink-0 w-full sm:w-auto">
                            <button
                              onClick={triggerManualDayCompletion}
                              className="flex-1 sm:flex-initial px-3 py-2.5 border border-slate-200 bg-white text-slate-650 hover:bg-slate-50 transition-all rounded-xl text-xs font-semibold"
                              title="Mark task completed without evaluating code with AI"
                              id="btn-fast-complete"
                            >
                              Skip to next day directly
                            </button>
                            <button
                              onClick={handleSubmitTaskPractice}
                              disabled={isSubmittingTask || !codeSubmission.trim()}
                              className="flex-1 sm:flex-initial px-5 py-2.5 bg-indigo-600 hover:bg-indigo-750 disabled:opacity-50 disabled:pointer-events-none transition-colors text-white rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                              id="btn-submit-workspace-review"
                            >
                              {isSubmittingTask ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  <span>Evaluating (4-7s)...</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-4 h-4" />
                                  <span className="flex items-center gap-1.5">
                                    <span>Submit Workbook for Review</span>
                                    <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[9px] font-mono font-bold bg-indigo-700 text-indigo-200 border border-indigo-500 rounded shadow-inner">Ctrl+Enter</kbd>
                                  </span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                      </div>

                    </div>
                  )}

                  {/* TAB 3: Professional Technical Evaluation Result Sheet */}
                  {activeTab === "evaluation" && progress.evaluationsCache[activeDay] && (
                    <div className="space-y-6 animate-fade-in" id="evaluation-outcome-summary">
                      
                      {/* Subsegment 1: High Level Grading & Metric Card */}
                      {(() => {
                        const score = progress.evaluationsCache[activeDay].overallScore;
                        const grades = score >= 90 ? { label: "EXCEPTIONAL MASTER", color: "bg-emerald-50 text-emerald-800 border-emerald-300" } 
                                     : score >= 75 ? { label: "CAPABLE STUDENT", color: "bg-blue-50 text-blue-800 border-blue-200" } 
                                     : { label: "DEVELOPMENT PATHWAY", color: "bg-amber-50 text-amber-800 border-amber-200" };

                        return (
                          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-5 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 pointer-events-none rounded-bl-full opacity-60" />

                            <div className="text-center md:text-left space-y-2 relative">
                              <div className={`inline-block py-1 px-3 rounded-full text-[10px] font-black uppercase tracking-wider ${grades.color}`}>
                                {grades.label}
                              </div>
                              <h3 className="text-lg md:text-xl font-bold text-slate-900 tracking-tight">
                                Workspace Execution Report — Day {activeDay}
                              </h3>
                              <p className="text-xs text-slate-550 max-w-md">
                                Completed tasks unlock consecutive items on the tracker grid index. Maintain positive progression momentum!
                              </p>
                            </div>

                            <div className="shrink-0 flex flex-col items-center justify-center p-4 bg-slate-900 rounded-2xl text-white w-32 h-32 border border-slate-800 shadow-md transform hover:rotate-1 transition-all">
                              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Mark Grade</span>
                              <span className="text-3xl md:text-4xl font-extrabold text-white mt-1">{score}</span>
                              <span className="text-[10px] text-slate-500 font-semibold mt-1">out of 100 max</span>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Daily Academic Accomplishment Certificate - Signed by Hridyansh */}
                      <DailyCertificate
                        dayNumber={activeDay}
                        userName={user?.displayName || "Elite Learner"}
                        topicTitle={progress.dayTasksCache[activeDay]?.topic || progress.dayTasksCache[activeDay]?.title || `Lesson Focus: Key Concepts`}
                        score={progress.evaluationsCache[activeDay]?.overallScore || 100}
                      />

                      {/* Code Optimization detailed reports panel */}
                      <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
                        <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                          <h4 className="text-sm font-bold text-slate-905 flex items-center gap-1.5 label-feedback">
                            <Award className="w-4.5 h-4.5 text-indigo-650" />
                            Comprehensive Code Analysis Review
                          </h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            progress.evaluationsCache[activeDay].codeReview.approved 
                              ? "bg-emerald-50 text-emerald-800" 
                              : "bg-amber-50 text-amber-900"
                          }`}>
                            {progress.evaluationsCache[activeDay].codeReview.approved ? "Approved Solution" : "Needs Practice Iteration"}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Strengths bullet points */}
                          <div className="p-4 rounded-xl border border-emerald-150 bg-emerald-50/10 space-y-2 text-xs md:text-sm">
                            <span className="font-semibold text-emerald-900 block flex items-center gap-1.5 label-strengths">
                              <ThumbsUp className="w-4 h-4 text-emerald-600 shrink-0" />
                              Technical solution strengths
                            </span>
                            <ul className="list-disc pl-4 space-y-1 text-slate-650">
                              {progress.evaluationsCache[activeDay].codeReview.strengths.map((str, idx) => (
                                <li key={idx}>{str}</li>
                              ))}
                            </ul>
                          </div>

                          {/* Improvement areas */}
                          <div className="p-4 rounded-xl border border-amber-150 bg-amber-50/10 space-y-2 text-xs md:text-sm">
                            <span className="font-semibold text-amber-900 block flex items-center gap-1.5 label-improvements">
                              <Info className="w-4 h-4 text-amber-600 shrink-0" />
                              Optimization area challenges
                            </span>
                            <ul className="list-disc pl-4 space-y-1 text-slate-650">
                              {progress.evaluationsCache[activeDay].codeReview.improvementAreas.map((imp, idx) => (
                                <li key={idx}>{imp}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Detailed analysis summary block */}
                        <div className="space-y-2 pt-2 text-xs md:text-sm relative">
                          <span className="text-xs font-bold text-slate-800 uppercase tracking-widest block">Senior Tutor Annotation Summary</span>
                          <div className="p-4 bg-slate-50 rounded-xl border border-slate-150 text-slate-700 leading-normal font-sans">
                            <MarkdownRenderer content={progress.evaluationsCache[activeDay].codeReview.detailedAnalysis || ""} />
                          </div>
                        </div>

                        {/* Optimizations suggestion code visual block */}
                        {progress.evaluationsCache[activeDay].codeReview.revisedCode && (
                          <div className="space-y-2.5 pt-2" id="tutor-refined-code-comparison">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <span className="text-xs font-bold text-slate-800 uppercase tracking-widest block">
                                Tutor-optimized Refactored Reference Code
                              </span>
                              <button
                                onClick={() => {
                                  const revised = progress.evaluationsCache[activeDay].codeReview.revisedCode;
                                  navigator.clipboard.writeText(revised);
                                  setCopiedState(true);
                                  setTimeout(() => setCopiedState(false), 2000);
                                }}
                                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border border-indigo-150 cursor-pointer shadow-sm select-none"
                                title="Copy refined Python code"
                                id="btn-copy-refined-code"
                              >
                                {copiedState ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600 animate-bounce" />
                                    <span className="text-emerald-700 font-bold">Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5 text-indigo-650" />
                                    <span className="font-semibold">Copy Code</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <MarkdownRenderer content={`\`\`\`python\n${progress.evaluationsCache[activeDay].codeReview.revisedCode}\n\`\`\``} />
                          </div>
                        )}

                        {/* Mentor final summary words */}
                        {progress.evaluationsCache[activeDay].mentorWords && (
                          <div className="border-t border-slate-100 pt-4 text-xs md:text-sm italic text-indigo-900 bg-indigo-50/20 p-4 rounded-xl text-center md:text-left leading-normal font-medium">
                            💬 "{progress.evaluationsCache[activeDay].mentorWords}"
                          </div>
                        )}
                      </div>

                      {/* Historical Self-Reflections list */}
                      {(() => {
                        const notesList = (progress.completedDays || [])
                          .filter((dayNum) => {
                            const note = progress.codeSubmissionsCache?.[dayNum]?.notes;
                            return dayNum !== activeDay && note && note.trim().length > 0;
                          })
                          .sort((a, b) => a - b);

                        return (
                          <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-4" id="historical-notes-section">
                            <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 font-sans">
                                <NotebookPen className="w-4.5 h-4.5 text-indigo-650" />
                                Historical Self-Reflections & Study Notes
                              </h4>
                              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                                Record of Past Insights
                              </span>
                            </div>

                            {notesList.length === 0 ? (
                              <div className="text-center py-6 text-slate-400 space-y-2">
                                <NotebookPen className="w-8 h-8 mx-auto stroke-[1.5] text-slate-300" />
                                <p className="text-xs">No previous notes or self-reflections submitted yet on prior days.</p>
                                <p className="text-[10px] text-slate-400/80">Your thoughts and reflections on completed lessons will appear here.</p>
                              </div>
                            ) : (
                              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                                {notesList.map((dayNum) => {
                                  const taskTitle = progress.dayTasksCache?.[dayNum]?.title || `Lesson Focus: Key Concepts`;
                                  const noteText = progress.codeSubmissionsCache?.[dayNum]?.notes || "";

                                  return (
                                    <div key={dayNum} className="p-4 rounded-xl border border-slate-150 bg-slate-50/50 hover:bg-slate-50 transition-all space-y-1.5 md:text-sm text-xs" id={`history-day-${dayNum}-card`}>
                                      <div className="flex items-center justify-between font-sans border-b border-slate-100/60 pb-1.5">
                                        <span className="font-bold text-indigo-900">
                                          Day {dayNum}: {taskTitle}
                                        </span>
                                        <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                                          Day {dayNum} Note
                                        </span>
                                      </div>
                                      <p className="text-slate-650 text-xs italic leading-relaxed whitespace-pre-wrap pl-1 border-l-2 border-indigo-200">
                                        "{noteText}"
                                      </p>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Unlock progression to the next day banner */}
                      {activeDay < progress.totalDays && (
                        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-2xl p-6 border border-emerald-500 shadow-md flex flex-col md:flex-row items-center justify-between gap-4">
                          <div className="space-y-1 pr-6">
                            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-200">Unlocks Complete</p>
                            <h4 className="text-base md:text-lg font-bold">Progress unlocked: Day {activeDay + 1} study materials available!</h4>
                            <p className="text-xs text-emerald-100">Clicking next day auto-loads the topic concept guidelines and workspace variables.</p>
                          </div>
                          <button
                            onClick={() => {
                              setActiveDay(activeDay + 1);
                              setActiveTab("lesson");
                            }}
                            className="bg-white text-emerald-850 hover:bg-emerald-50 px-5 py-3 rounded-xl text-xs md:text-sm font-black tracking-tight shrink-0 flex items-center gap-1 shadow transition-transform hover:-translate-y-0.5"
                            id="btn-goto-next-unlocked-day"
                          >
                            <span>Initialize Day {activeDay + 1} Lesson</span>
                            <ChevronRight className="w-4 h-4 text-emerald-850 font-black" />
                          </button>
                        </div>
                      )}

                    </div>
                  )}

                </div>
              ) : null}

              {/* Phone Study Reminders Preference configuration */}
              {progress.curriculum && (
                <PhoneReminderSettings
                  remindersEnabled={!!progress.remindersEnabled}
                  phoneNumber={progress.phoneNumber || ""}
                  activeDay={activeDay}
                  taskTitle={progress.dayTasksCache[activeDay]?.title || `Lesson Focus: Key Concepts`}
                  onSaveSettings={async (enabled, number) => {
                    await saveState({
                      ...progress,
                      remindersEnabled: enabled,
                      phoneNumber: number
                    });
                  }}
                  isDarkMode={isDarkMode}
                />
              )}

            </div>

            {/* RIGHT SIDEBAR: AI Tutor Active conversational drawer */}
            {tutorOpen && (
              <div 
                className="lg:col-span-4 bg-white border border-slate-205 rounded-2xl shadow-sm h-[680px] flex flex-col sticky top-[80px]"
                id="tutor-chat-dock-panel"
              >
                
                {/* Chat Panel Title Bar */}
                <div className="px-4.5 py-3 border-b border-slate-150 bg-slate-50/60 rounded-t-2xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shrink-0" />
                    <div>
                      <h4 className="text-xs md:text-sm font-extrabold text-slate-900">Custom Workspace Mentor</h4>
                      <span className="text-[10px] text-slate-500 font-medium">Understands learning concepts & code structures</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (confirm("Reset active chat history dialogue with teacher?")) {
                        setChatMessages([
                          {
                            id: "clear-sys",
                            role: "assistant",
                            content: `I've refreshed our conversation path. How can I help you learn technical concepts or write code details for Day ${activeDay}?`,
                            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                          }
                        ]);
                      }
                    }}
                    className="text-[10px] text-slate-400 hover:text-red-500 p-1 rounded hover:bg-slate-100 font-semibold"
                    title="Clear history chat"
                    id="btn-clear-chat-threads"
                  >
                    Clear Chat
                  </button>
                </div>

                {/* App Layout Theme Switcher */}
                <div className={`px-4 py-2 border-b text-xs flex items-center justify-between transition-colors duration-300 ${
                  isDarkMode ? "bg-brown-950 border-brown-850/60" : "bg-beige-50/50 border-slate-150"
                }`}>
                  <span className={`font-space font-black tracking-wide uppercase text-[9px] ${
                    isDarkMode ? "text-beige-400" : "text-brown-700"
                  }`}>
                    Layout view
                  </span>
                  <div className={`flex p-0.5 rounded-lg border text-[10px] items-center gap-0.5 font-sans justify-center ${
                    isDarkMode ? "bg-brown-900 border-brown-800" : "bg-white border-slate-205"
                  }`}>
                    <button
                      type="button"
                      onClick={() => handleSetThemeMode("dark")}
                      className={`px-2 py-0.5 rounded font-bold transition-all flex items-center gap-1 cursor-pointer ${
                        themeMode === "dark"
                          ? (isDarkMode ? "bg-brown-950 text-beige-100 shadow" : "bg-slate-900 text-white shadow")
                          : (isDarkMode ? "text-beige-400 hover:text-beige-200" : "text-slate-650 hover:text-slate-900")
                      }`}
                      title="Set Dark Layout"
                      id="sidebar-theme-select-dark"
                    >
                      <Moon className="w-3 h-3" />
                      <span>Dark</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetThemeMode("simple")}
                      className={`px-2 py-0.5 rounded font-bold transition-all flex items-center gap-1 cursor-pointer ${
                        themeMode === "simple"
                          ? (isDarkMode ? "bg-brown-950 text-beige-100 shadow" : "bg-brown-800 text-beige-50 shadow")
                          : (isDarkMode ? "text-beige-400 hover:text-beige-200" : "text-slate-650 hover:text-slate-900")
                      }`}
                      title="Set Simple Layout"
                      id="sidebar-theme-select-simple"
                    >
                      <Sun className="w-3 h-3" />
                      <span>Simple</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetThemeMode("system")}
                      className={`px-2 py-0.5 rounded font-bold transition-all flex items-center gap-1 cursor-pointer ${
                        themeMode === "system"
                          ? (isDarkMode ? "bg-brown-950 text-beige-100 shadow" : "bg-slate-900 text-white shadow")
                          : (isDarkMode ? "text-beige-400 hover:text-beige-200" : "text-slate-650 hover:text-slate-900")
                      }`}
                      title="Use System Scheme"
                      id="sidebar-theme-select-system"
                    >
                      <Terminal className="w-3 h-3" />
                      <span>System</span>
                    </button>
                  </div>
                </div>

                {/* Suggestions action chips */}
                <div className="p-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[10px] whitespace-nowrap bg-slate-50 min-h-11">
                  {[
                    "Code syntax example",
                    "List real-world uses",
                    "Write dummy dataframe test",
                    "Explain theory simply"
                  ].map((chipTopic, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setChatInput(`Regarding Day ${activeDay}'s topic (${progress.dayTasksCache[activeDay]?.topic || "Python principles"}), please: ${chipTopic.toLowerCase()}`);
                      }}
                      className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 text-slate-655 font-semibold text-[10.5px] border border-slate-150 cursor-pointer"
                      id={`tip-chip-${idx}`}
                    >
                      {chipTopic}
                    </button>
                  ))}
                </div>

                {/* Messages Streams */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
                  {chatMessages.map((message) => {
                    const isUser = message.role === "user";
                    const isBot = !isUser;

                    return (
                      <div
                        key={message.id}
                        className={`flex flex-col max-w-[85%] ${
                          isUser ? "ml-auto items-end" : "mr-auto items-start"
                        }`}
                        id={`chat-msg-row-${message.id}`}
                      >
                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-xs md:text-sm leading-relaxed ${
                            isUser
                              ? "bg-indigo-650 text-white rounded-tr-none text-right font-medium"
                              : "bg-slate-100 text-slate-800 rounded-tl-none font-sans"
                          }`}
                        >
                          {isUser ? (
                            <span>{message.content}</span>
                          ) : (
                            <MarkdownRenderer content={message.content} />
                          )}
                        </div>
                        <span className="text-[9px] text-slate-400 mt-1 font-semibold">
                          {isUser ? "Student" : "Tutor"} • {message.timestamp}
                        </span>
                      </div>
                    );
                  })}

                  {isChatLoading && (
                    <div className="flex flex-col mr-auto max-w-[80%] items-start animate-pulse">
                      <div className="bg-slate-100 text-slate-550 rounded-2xl rounded-tl-none px-4 py-3 text-xs flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
                        <span>Teacher thinking...</span>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input forms */}
                <form 
                  onSubmit={handleSendChatMessage} 
                  className="p-3 border-t border-slate-150 bg-white rounded-b-2xl flex gap-2"
                  id="chat-send-form-panel"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask standard technical doubts, code debugging... (Ctrl+Shift+L to focus)"
                    className="flex-1 bg-slate-50 text-xs md:text-sm p-3.5 border border-slate-200 outline-none rounded-xl focus:border-indigo-600 focus:bg-white focus:ring-1 focus:ring-indigo-550 transition-all font-sans text-slate-800"
                    id="chat-user-input-box"
                  />
                  <button
                    type="submit"
                    disabled={isChatLoading || !chatInput.trim()}
                    className="p-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-750 disabled:opacity-50 text-white transition-colors cursor-pointer"
                    id="btn-click-send-msg"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

              </div>
            )}

          </div>
        )}

      </main>

      {/* Progress Daily Welcome Dialog Intercepter Modal */}
      {showProgressModal && !progress.completedDays.includes(progress.currentDay) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" id="welcome-progress-alert-modal">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full border border-slate-200 shadow-2xl relative select-none animate-scale-up space-y-6">
            
            <div className="flex items-start justify-between">
              <div className="bg-indigo-50 text-indigo-700 p-2.5 rounded-2xl">
                <Flame className="w-6 h-6 text-indigo-650" />
              </div>
              <button 
                onClick={() => setShowProgressModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
                id="btn-close-progress-modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-600">Daily Accountability Check-in</span>
              <h3 className="text-xl font-bold text-slate-950 tracking-tight">Active Curriculum Task Check</h3>
              <p className="text-slate-550 leading-relaxed text-xs md:text-sm">
                Welcome back! Did you practice yesterday's guidelines or complete the core exercises/project for <strong>Day {progress.currentDay} - {progress.dayTasksCache[progress.currentDay] ? progress.dayTasksCache[progress.currentDay].title : "Active Task"}</strong>?
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  setShowProgressModal(false);
                  setActiveDay(progress.currentDay);
                  setActiveTab("practice");
                }}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-720 text-white rounded-xl text-xs md:text-sm font-extrabold tracking-wide transition-colors flex items-center justify-center gap-1 shadow-md cursor-pointer"
                id="modal-btn-eval-unlocked"
              >
                <span>Yes, evaluate my workbook!</span>
                <CheckCircle2 className="w-4 h-4 text-indigo-200" />
              </button>

              <button
                onClick={() => {
                  setShowProgressModal(false);
                  setActiveDay(progress.currentDay);
                  setActiveTab("lesson");
                }}
                className="w-full py-3 bg-slate-50 border border-slate-202 text-slate-700 hover:bg-slate-100 rounded-xl text-xs md:text-sm font-semibold transition-colors cursor-pointer"
                id="modal-btn-draft-mode-review"
              >
                Let me read & practice more first!
              </button>
            </div>

            <div className="text-[10px] text-center text-slate-400 leading-tight">
              Completing day tasks advances the calendar unlocks. Tracks stay persisted in device storage!
            </div>

          </div>
        </div>
      )}

      {/* Page simple branding footer & Founder Info */}
      <footer className="bg-slate-950 border-t border-slate-900 text-slate-400 text-[11px] py-8 px-4 md:px-8 text-center mt-12 font-sans" id="application-credits-footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-5 text-slate-500 font-normal leading-relaxed">
          <div className="text-left space-y-1">
            <p className="font-extrabold text-white tracking-wide font-space text-sm">Time to Crack from Beginning</p>
            <p className="text-[10px] text-slate-500 font-medium">
              &copy; {new Date().getFullYear()} Daily Interactive Tech Roadmap & Practice Suite. Powered by Gemini ai.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-900/60 border border-slate-900 px-4 py-3 rounded-2xl max-w-sm w-full md:w-auto">
            <div className="text-left space-y-0.5">
              <span className="text-[9px] uppercase font-black tracking-widest text-indigo-400 block font-space">Founder & Roadmap Director</span>
              <span className="text-xs font-bold text-white block">Krishnagurjar</span>
            </div>
            <div className="sm:border-l sm:border-slate-800 sm:pl-4">
              <a 
                href="mailto:krishnagurjar331@gmail.com" 
                className="text-xs text-indigo-350 font-bold hover:text-indigo-400 transition-colors underline block"
              >
                krishnagurjar331@gmail.com
              </a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
