import React, { useRef } from "react";
import { Award, Check, FileCheck, CheckCircle2, ShieldAlert, Sparkles, Printer, Download } from "lucide-react";

interface DailyCertificateProps {
  dayNumber: number;
  userName: string;
  topicTitle: string;
  score: number;
}

export function DailyCertificate({ dayNumber, userName, topicTitle, score }: DailyCertificateProps) {
  const certificateRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = certificateRef.current?.outerHTML;
    if (!printContent) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print/download the certificate.");
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>Daily Certificate of Completion - Day ${dayNumber}</title>
          <!-- Load fonts & Tailwind in print iframe -->
          <link rel="preconnect" href="https://fonts.googleapis.com">
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
          <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Space+Grotesk:wght@400;600;700&family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            @media print {
              body { -webkit-print-color-adjust: exact; }
              .no-print { display: none; }
            }
            body {
              font-family: 'Inter', sans-serif;
              background-color: #f8fafc;
            }
            .cursive-sig {
              font-family: 'Caveat', cursive;
            }
          </style>
        </head>
        <body class="p-8 flex items-center justify-center min-h-screen">
          <div class="w-full max-w-4xl">
            ${printContent}
            <div class="mt-8 text-center no-print">
              <button onclick="window.print()" class="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-750 text-white font-bold text-sm rounded-xl cursor-pointer shadow-lg">
                Click to Print / Save PDF
              </button>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-4" id="daily-certificate-wrapper">
      <div 
        ref={certificateRef}
        className="relative bg-slate-950 border-[14px] border-amber-500/90 rounded-3xl p-6 md:p-10 text-center text-slate-100 shadow-2xl overflow-hidden font-space select-none"
        style={{ backgroundImage: "radial-gradient(circle at center, #1e293b 0%, #0f172a 100%)" }}
      >
        {/* Intricate security/academic background framing pattern */}
        <div className="absolute inset-2 border-2 border-dashed border-amber-400/50 rounded-2xl pointer-events-none" />
        <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-48 h-48 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />

        {/* Certificate Badge Accent */}
        <div className="flex justify-center mb-4">
          <div className="relative">
            <div className="absolute inset-0 bg-yellow-500/20 blur-xl rounded-full scale-125 animate-pulse" />
            <div className="relative bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 p-3.5 rounded-full shadow-lg border-2 border-amber-400">
              <Award className="w-8 h-8 stroke-[2.5]" />
            </div>
          </div>
        </div>

        {/* Header Typography */}
        <div className="space-y-1">
          <p className="text-amber-400 font-extrabold tracking-[0.25em] text-xs uppercase">
            Official Daily Learning Reward
          </p>
          <h2 className="text-xl md:text-3xl font-black text-white tracking-tight uppercase border-b-2 border-amber-400/20 pb-2 max-w-lg mx-auto">
            Certificate of Accomplishment
          </h2>
        </div>

        <p className="text-slate-400 text-[11px] md:text-xs mt-4">
          THIS SECURE MEMORANDUM CERTIFIES BY HIGH TECHNICAL DIRECTIVE THAT
        </p>

        {/* Recipient details */}
        <div className="my-4 space-y-1.5">
          <h3 className="text-lg md:text-2xl font-black text-yellow-405 tracking-wide drop-shadow">
            {userName || "Elite Technology Student"}
          </h3>
          <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-amber-405 to-transparent mx-auto" />
        </div>

        {/* Core explanation */}
        <div className="max-w-xl mx-auto space-y-2 text-xs md:text-sm text-slate-300 leading-relaxed font-sans">
          <p>
            has successfully accomplished all interactive textbook materials, evaluation exams, 
            and code worksheets set forth for <span className="font-bold text-white">Day {dayNumber}</span> of the exclusive 60-90 Day Tech Roadmap:
          </p>
          <div className="bg-slate-900/80 border border-slate-800/80 p-2 text-yellow-100 font-semibold rounded-lg italic text-[11px] md:text-xs max-w-md mx-auto">
            "{topicTitle}"
          </div>
          <p className="text-slate-400 leading-normal text-[11px] leading-relaxed">
            having submitted validated worksheet scripts and achieved an outstanding mastery score of{" "}
            <span className="text-emerald-400 font-extrabold text-xs bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              {score}/100
            </span>{" "}
            on senior academic audit.
          </p>
        </div>

        {/* Verification Status & Authorized Signature Grid */}
        <div className="mt-8 pt-6 border-t border-slate-800/60 grid grid-cols-2 gap-4 max-w-lg mx-auto">
          {/* Certified Seal Info */}
          <div className="text-left flex items-center gap-2.5 pl-2 md:pl-6 border-r border-slate-800/80">
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
              <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Status</p>
              <p className="text-xs font-black text-white tracking-tight">CERTIFIED</p>
              <p className="text-[9px] text-slate-500 font-semibold font-mono">ID: 6090-D{dayNumber}-OK</p>
            </div>
          </div>

          {/* Signed by Hridyansh signature block */}
          <div className="text-right flex flex-col justify-end pr-2 md:pr-6 relative">
            {/* Cursive authentic handwritten look */}
            <div className="cursive-sig text-2xl md:text-3xl text-amber-350 pr-4 drop-shadow select-none leading-none h-8 flex items-end justify-end italic mb-1 font-caveat">
              hridyansh
            </div>
            <div className="border-t border-slate-500/40 pt-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide">Roadmap Director</p>
              <p className="text-[9px] text-amber-500/80 font-bold tracking-tight">hridyansh</p>
            </div>
          </div>
        </div>

        {/* Hologram details */}
        <div className="absolute bottom-2 left-6 text-[8px] text-slate-600 font-mono hidden md:block">
          ENCRYPTED VIA FIRESTORE ENTERPRISE ARCHITECTURE
        </div>
        <div className="absolute bottom-2 right-6 text-[8px] text-slate-600 font-mono hidden md:block">
          AUTHORIZED BY GOOGLE AI STUDIO
        </div>
      </div>

      {/* Sharing controls and functional tools */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-slate-100 p-3.5 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
          <span className="text-[10px] md:text-xs font-semibold text-slate-350 font-space uppercase tracking-wider">
            Reward Unlocked: Beautiful Certified Daily Diploma
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
            title="Download PDF or Print Certificate"
            id="btn-print-certificate"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
