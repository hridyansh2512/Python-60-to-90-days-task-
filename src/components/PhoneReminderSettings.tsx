import React, { useState, useEffect } from "react";
import { Smartphone, Bell, BellRing, Save, Check, Volume2, ShieldCheck, Clock, MessageSquare, AlertCircle } from "lucide-react";

interface PhoneReminderSettingsProps {
  remindersEnabled: boolean;
  phoneNumber: string;
  activeDay: number;
  taskTitle: string;
  onSaveSettings: (enabled: boolean, number: string) => Promise<void>;
  isDarkMode?: boolean;
}

export function PhoneReminderSettings({
  remindersEnabled,
  phoneNumber,
  activeDay,
  taskTitle,
  onSaveSettings,
  isDarkMode = true
}: PhoneReminderSettingsProps) {
  const [enabled, setEnabled] = useState(remindersEnabled);
  const [phone, setPhone] = useState(phoneNumber || "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");
  
  // Simulation States
  const [showSimulatedDevice, setShowSimulatedDevice] = useState(false);
  const [simulatedNotificationActive, setSimulatedNotificationActive] = useState(true);

  useEffect(() => {
    setEnabled(remindersEnabled);
    setPhone(phoneNumber || "");
  }, [remindersEnabled, phoneNumber]);

  useEffect(() => {
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const handleRequestPermission = async () => {
    if (!("Notification" in window)) {
      alert("This browser does not support physical system notifications, but you can still run simulated locks!");
      return;
    }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission === "granted") {
      new Notification("Study Reminders Active", {
        body: "Success! You will receive daily reminders at 12:00 PM directly on your device if tasks are outstanding.",
        icon: "https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/72x72/1f396.png"
      });
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await onSaveSettings(enabled, phone);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const triggerTestAlert = () => {
    // 1. Play standard polite system ping
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.15); // E5
      gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      // Browser audio context policy block silent
    }

    // 2. Trigger standard browser notice if permitted
    if (notificationPermission === "granted") {
      new Notification("⏰ Day " + activeDay + " Pending Task Reminder", {
        body: `It is 12:00 PM! Complete "${taskTitle || "Today's Concept"}" to earn your certified Daily Reward signed by Hridyansh.`,
        tag: `day-${activeDay}-reminder`
      });
    }

    // 3. Keep lock screen simulated banner active
    setSimulatedNotificationActive(true);
    setShowSimulatedDevice(true);
  };

  // Variable themed states
  const cardBg = isDarkMode ? "bg-brown-900 border-brown-800 text-beige-100" : "bg-white border-beige-200 text-brown-950";
  const titleText = isDarkMode ? "text-beige-300" : "text-brown-950";
  const descriptionText = isDarkMode ? "text-brown-300" : "text-brown-700";
  const innerSectionBg = isDarkMode ? "bg-brown-950 border border-brown-800" : "bg-beige-50 border border-beige-150";
  const innerSectionLabel = isDarkMode ? "text-beige-400" : "text-brown-700";
  const buttonPrimary = isDarkMode ? "bg-beige-400 hover:bg-beige-500 text-brown-950 font-bold" : "bg-brown-800 hover:bg-brown-900 text-beige-50 font-semibold";
  const inputBg = isDarkMode ? "bg-brown-950 border-brown-800 text-beige-100 placeholder:text-brown-500" : "bg-white border-beige-200 text-brown-900 placeholder:text-slate-400";

  return (
    <div className={`${cardBg} rounded-2xl p-5 md:p-6 shadow-sm space-y-5 transition-all duration-300`} id="phone-notifications-module">
      {/* Module Title Banner */}
      <div className={`border-b ${isDarkMode ? "border-brown-800/80" : "border-slate-100"} pb-3 flex items-center justify-between`}>
        <h4 className={`text-sm font-bold ${titleText} flex items-center gap-1.5 font-space`}>
          <Smartphone className={`w-5 h-5 ${isDarkMode ? "text-beige-400" : "text-brown-700"}`} />
          12:00 PM Mobile Study Reminders
        </h4>
        <span className={`text-[9px] uppercase font-black tracking-widest ${isDarkMode ? "text-beige-300 bg-brown-800 border border-brown-700/60" : "text-brown-800 bg-beige-100 border border-beige-150"} px-2.5 py-0.5 rounded-full font-space`}>
          Active Sync Enabled
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Settings Form Column */}
        <div className="space-y-4">
          <p className={`text-xs ${descriptionText} leading-relaxed font-sans`}>
            Never lose your daily study momentum! Set up automatic notifications to trigger directly on your device of choice if your textbook tasks or code evaluations are left uncompleted at 12 o'clock PM.
          </p>

          {/* Toggle Switch */}
          <div className={`flex items-center justify-between p-3.5 rounded-xl ${innerSectionBg}`}>
            <div className="space-y-0.5">
              <span className={`text-xs font-bold ${titleText} block font-space`}>
                Enrolled in Daily Phone Reminders
              </span>
              <span className={`text-[10px] ${descriptionText} block font-sans`}>
                Sends alert at 12:00 PM if tasks are pending
              </span>
            </div>
            <button
              onClick={() => setEnabled(!enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                enabled ? "bg-beige-400" : "bg-brown-800"
              }`}
              id="toggle-reminders-enrolled"
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  enabled ? (isDarkMode ? "translate-x-5 bg-brown-950" : "translate-x-5") : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Device Setup options */}
          {enabled && (
            <div className={`space-y-3.5 p-4 rounded-xl ${innerSectionBg} animate-fade-in`}>
              {/* Phone Inputs */}
              <div className="space-y-1.5">
                <label className={`text-[10px] font-black uppercase tracking-wide font-space ${innerSectionLabel}`}>
                  Mobile Number (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    placeholder="e.g. +1 555-0199"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`flex-1 px-3 py-2 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-beige-400 ${inputBg}`}
                  />
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className={`px-4 py-2 disabled:opacity-60 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0 select-none ${buttonPrimary}`}
                    id="btn-save-phone-reminder"
                  >
                    {isSaving ? (
                      <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : saveSuccess ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{saveSuccess ? "Saved!" : "Save"}</span>
                  </button>
                </div>
              </div>

              {/* Physical system notifications setup */}
              <div className={`border-t ${isDarkMode ? "border-brown-800/80" : "border-slate-200/60"} pt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2`}>
                <div className="space-y-0.5">
                  <span className={`text-[10px] font-bold block ${titleText}`}>Browser Push Notifications</span>
                  <span className={`text-[9px] block ${descriptionText}`}>Receive native alerts on this device</span>
                </div>
                {notificationPermission === "granted" ? (
                  <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Permission Granted</span>
                  </div>
                ) : (
                  <button
                    onClick={handleRequestPermission}
                    className={`px-2.5 py-1 font-bold text-[10px] rounded-lg border transition-colors cursor-pointer select-none ${
                      isDarkMode 
                        ? "bg-brown-805 hover:bg-brown-800 border-brown-700 text-beige-300" 
                        : "bg-white hover:bg-slate-50 border-slate-200 text-brown-800"
                    }`}
                    id="btn-request-notifications"
                  >
                    Grant Permission
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Simulate Action Toolbar */}
          <div className="flex gap-2">
            <button
              onClick={triggerTestAlert}
              className={`flex-1 py-2 px-3 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow transition-colors select-none ${
                isDarkMode 
                  ? "bg-beige-400 hover:bg-beige-500 text-brown-950" 
                  : "bg-brown-805 hover:bg-brown-900 text-white"
              }`}
              id="btn-simulate-alarm"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Simulate 12:00 PM Alarm Notification</span>
            </button>

            <button
              onClick={() => setShowSimulatedDevice(!showSimulatedDevice)}
              className={`px-3 py-2 font-bold text-xs rounded-xl border cursor-pointer select-none transition-colors ${
                isDarkMode
                  ? "bg-brown-800 hover:bg-brown-750 text-beige-300 border-brown-700"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
              }`}
            >
              📱 {showSimulatedDevice ? "Hide Simulator" : "Show HUD"}
            </button>
          </div>
        </div>

        {/* Smartphone Simulator Mockups Column */}
        <div className={`relative flex justify-center transition-all duration-300 ${showSimulatedDevice ? "opacity-100 max-h-[500px]" : "opacity-90 max-h-[140px] md:max-h-full"}`}>
          {/* Real simulated mockup frame wrapper */}
          <div className={`w-[245px] h-[450px] rounded-[30px] shadow-xl relative overflow-hidden font-sans select-none border-b-[10px] ${
            isDarkMode ? "bg-brown-950 border-[6px] border-brown-900" : "bg-slate-950 border-[6px] border-slate-800"
          }`}>
            {/* Speaker hole/notch */}
            <div className={`absolute top-2 left-1/2 -translate-x-1/2 w-16 h-3 rounded-full z-30 flex items-center justify-center ${
              isDarkMode ? "bg-brown-900" : "bg-slate-800"
            }`}>
              <span className={`w-2 h-2 rounded-full block mr-6 ${isDarkMode ? "bg-brown-950" : "bg-slate-950"}`} />
              <span className={`w-6 h-0.5 rounded-full block ${isDarkMode ? "bg-brown-800" : "bg-slate-900"}`} />
            </div>

            {/* Device Background Wallpaper - space design style */}
            <div 
              className="absolute inset-0 z-10 flex flex-col justify-between p-4 pt-8 pb-3"
              style={{ backgroundImage: isDarkMode ? "linear-gradient(135deg, #1d150e 0%, #3e3022 100%)" : "linear-gradient(135deg, #111827 0%, #172554 100%)" }}
            >
              {/* Status Header Area */}
              <div className={`flex items-center justify-between text-[8px] tracking-wider font-semibold px-1 ${
                isDarkMode ? "text-beige-300" : "text-slate-350"
              }`}>
                <span>12:00 PM</span>
                <div className="flex items-center gap-1">
                  <span>5G</span>
                  <div className={`w-5 h-2.5 border rounded-sm p-0.2 flex items-center ${isDarkMode ? "border-brown-600" : "border-slate-400"}`}>
                    <div className="bg-emerald-500 h-full w-full rounded-2xs" />
                  </div>
                </div>
              </div>

              {/* Time Indicators block */}
              <div className="text-center mt-2 space-y-0.5">
                <span className={`text-[10px] font-bold uppercase tracking-widest font-space ${isDarkMode ? "text-beige-400" : "text-indigo-300"}`}>
                  Wednesday, June 7
                </span>
                <h3 className="text-3xl font-black text-white leading-tight">
                  12:00
                </h3>
                <p className={`text-[8px] font-bold tracking-wider ${isDarkMode ? "text-beige-500" : "text-slate-400"}`}>PM REMINDER EXECUTED</p>
              </div>

              {/* Push Simulated active Toast Container */}
              <div className="my-auto space-y-2.5 z-20">
                {simulatedNotificationActive ? (
                  <div className={`border rounded-2xl p-2.5 shadow-md space-y-1 animate-bounce duration-1000 ${
                    isDarkMode ? "bg-brown-900/95 border-brown-800" : "bg-slate-900/95 border-slate-700/80"
                  }`}>
                    <div className={`flex items-center justify-between border-b pb-1 ${isDarkMode ? "border-brown-850" : "border-slate-850"}`}>
                      <div className="flex items-center gap-1">
                        <div className={`p-0.5 rounded text-white font-black text-[7px] ${isDarkMode ? "bg-beige-500 text-brown-950" : "bg-indigo-600"}`}>
                          🎓
                        </div>
                        <span className={`text-[8px] font-black ${isDarkMode ? "text-beige-100" : "text-white"}`}>ROADMAP MENTOR</span>
                      </div>
                      <span className="text-[7.5px] text-slate-400 font-semibold">12:00 PM (Now)</span>
                    </div>

                    <div className="space-y-0.5 text-left">
                      <p className={`text-[8.5px] font-extrabold ${isDarkMode ? "text-beige-300" : "text-indigo-300"}`}>
                        🔔 Pending Study Task Alert: Day {activeDay}
                      </p>
                      <p className={`text-[8px] leading-relaxed font-sans mt-0.5 ${isDarkMode ? "text-beige-200" : "text-slate-50"}`}>
                        Your textbook checklist is incomplete. Submit the Day {activeDay} workbook code to earn your dynamic certified award signed by Hridyansh!
                      </p>
                    </div>

                    <button
                      onClick={() => setSimulatedNotificationActive(false)}
                      className={`w-full mt-1.5 py-1 text-[7px] font-bold rounded-lg uppercase tracking-wider cursor-pointer transition-colors ${
                        isDarkMode 
                          ? "bg-beige-400 hover:bg-beige-505 text-brown-950" 
                          : "bg-indigo-650 hover:bg-slate-800 text-white"
                      }`}
                    >
                      Dismiss Alert
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <button
                      onClick={() => setSimulatedNotificationActive(true)}
                      className={`text-[8.5px] font-bold hover:text-white underline cursor-pointer ${
                        isDarkMode ? "text-beige-400" : "text-indigo-400"
                      }`}
                    >
                      Retrieve phone alert test view
                    </button>
                  </div>
                )}
              </div>

              {/* Lock screen slide to unlock bar */}
              <div className="text-center space-y-1">
                <div className={`w-16 h-0.5 mx-auto rounded-full ${isDarkMode ? "bg-brown-700" : "bg-slate-550"}`} />
                <span className={`text-[8px] tracking-wider uppercase font-semibold ${isDarkMode ? "text-brown-500" : "text-slate-450"}`}>
                  Swipe up to Open Workspace
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
