import React from "react";
import { GraduationCap, Sparkles, Code2, Award, Zap, AlertCircle } from "lucide-react";

interface LoginScreenProps {
  onLogin: () => void;
  isLoggingIn: boolean;
  loginError: string | null;
}

export function LoginScreen({ onLogin, isLoggingIn, loginError }: LoginScreenProps) {
  return (
    <div className="min-h-screen bg-brown-950 text-beige-100 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background ambient decorative elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-beige-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-beige-450/10 blur-[120px] pointer-events-none" />

      <div className="max-w-md w-full bg-brown-900 border border-brown-800 rounded-3xl p-6 md:p-8 shadow-2xl relative z-10 space-y-6">
        {/* Branding Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center p-3 bg-beige-500 text-brown-950 rounded-2xl shadow-lg shadow-beige-500/10">
            <GraduationCap className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white leading-tight font-space">
              Time to Crack from Beginning
            </h1>
            <p className="text-xs font-black uppercase tracking-widest text-beige-400 mt-1">
              60-90 Day Tech Roadmap
            </p>
            <p className="text-xs text-beige-300 font-medium tracking-wide mt-1 font-sans">
              Empowered by Gemini ai
            </p>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="space-y-4 pt-2">
          <div className="flex gap-3 items-start bg-brown-800/40 border border-brown-800/30 p-3.5 rounded-xl transition-all hover:bg-brown-800/60 font-space">
            <div className="p-1 px-1.5 py-1 bg-beige-500/15 text-beige-400 rounded-lg shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Custom Gemini Curriculum</h3>
              <p className="text-[11px] text-brown-300 leading-relaxed mt-0.5">
                Generate highly tailored Python, Pandas, Matplotlib, Django, or ML tracks suited to your actual skill level.
              </p>
            </div>
          </div>

          <div className="flex gap-3 items-start bg-brown-800/40 border border-brown-800/30 p-3.5 rounded-xl transition-all hover:bg-brown-800/60 font-space">
            <div className="p-1 px-1.5 py-1 bg-beige-500/15 text-beige-400 rounded-lg shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Interactive Workspaces</h3>
              <p className="text-[11px] text-brown-300 leading-relaxed mt-0.5">
                Write real solutions to daily projects in a clean code sandbox equipped with timers and templates.
              </p>
            </div>
          </div>

          <div className="flex gap-3 items-start bg-brown-800/40 border border-brown-800/30 p-3.5 rounded-xl transition-all hover:bg-brown-800/60 font-space">
            <div className="p-1 px-1.5 py-1 bg-beige-500/15 text-beige-400 rounded-lg shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Line-by-Line AI Reviews</h3>
              <p className="text-[11px] text-brown-300 leading-relaxed mt-0.5">
                Submit worksheets for micro-evaluations, scoring, and instantly refactored optimized code snippets.
              </p>
            </div>
          </div>
        </div>

        {/* Error Handling Block */}
        {loginError && (
          <div className="flex items-start gap-2 p-3 bg-red-400/10 border border-red-500/25 rounded-xl text-[11px] text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Authentication failed: </span>
              {loginError}
            </div>
          </div>
        )}

        {/* Google Authentication Trigger Button */}
        <div className="pt-2">
          <button
            onClick={onLogin}
            disabled={isLoggingIn}
            className="w-full py-3 px-4 bg-white hover:bg-slate-100 disabled:opacity-55 disabled:cursor-not-allowed transition-all text-slate-900 rounded-2xl font-black text-xs md:text-sm shadow-md flex items-center justify-center gap-2.5 cursor-pointer select-none"
            id="btn-google-sign-in"
          >
            {isLoggingIn ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                <span>Signing In safely...</span>
              </span>
            ) : (
              <>
                {/* Embedded SVG Google Icon */}
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.62-.06-1.21-.38-1.87-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>
        </div>

        {/* Security / Privacy disclaimer & Founder Contact */}
        <div className="space-y-3.5 border-t border-brown-800 pt-4 text-center">
          <p className="text-[10px] text-brown-400 max-w-xs mx-auto font-sans leading-relaxed">
            We protect your privacy. Only curriculum structures and task completion metrics related to this sandbox are persistent in our database.
          </p>
          <div className="bg-brown-950/60 p-3 rounded-2xl border border-brown-800 inline-block w-full">
            <span className="text-[9px] uppercase font-black tracking-widest text-[#CBAA64] block font-space">Founder & Director Contact</span>
            <span className="text-xs font-extrabold text-white block mt-0.5 font-space">Krishnagurjar</span>
            <a 
              href="mailto:krishnagurjar331@gmail.com" 
              className="text-[11px] text-beige-300 hover:text-beige-200 font-semibold underline block mt-1 transition-colors font-sans"
            >
              krishnagurjar331@gmail.com
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
