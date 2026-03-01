import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import {
  HiPlay,
  HiPause,
  HiRefresh,
  HiLightningBolt,
  HiClock,
  HiAcademicCap,
  HiTrendingUp,
  HiOutlineClipboardList,
  HiFire,
  HiLightBulb,
  HiDownload,
  HiBell
} from 'react-icons/hi'
import toast from 'react-hot-toast'
import { pomodoroAPI } from '../services/api'
import subjectsAPI from '../api/subjects'

const MODES = {
  pomodoro: { label: 'Pomodoro', focusSeconds: 25 * 60, breakSeconds: 5 * 60 },
  deep: { label: 'Deep Focus', focusSeconds: 50 * 60, breakSeconds: 0 },
  short: { label: 'Quick Hit', focusSeconds: 15 * 60, breakSeconds: 2 * 60 }, // New Mode
}

const FocusTimer = () => {
  const [mode, setMode] = useState('pomodoro')
  const [subject, setSubject] = useState('')
  const [timeLeft, setTimeLeft] = useState(MODES.pomodoro.focusSeconds)
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [currentSession, setCurrentSession] = useState(null)
  const [sessions, setSessions] = useState([])
  const [stats, setStats] = useState({ totalDuration: 0, totalSessions: 0, subjectTotals: [] })
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [recommendation, setRecommendation] = useState(null)
  const [streak, setStreak] = useState(0) // Mock streak for now

  const intervalRef = useRef(null)

  useEffect(() => {
    fetchData()
    fetchRecommendation()
    requestNotificationPermission()

    // Mock streak calculation (in real app, fetch from backend)
    setStreak(Math.floor(Math.random() * 5) + 1)
  }, [])

  useEffect(() => {
    // Reset timer when mode changes
    const config = MODES[mode]
    setTimeLeft(config.focusSeconds)
    setIsBreak(false)
    setIsRunning(false)
    setCurrentSession(null)
  }, [mode])

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current)
            handleTimerComplete()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }

    return () => clearInterval(intervalRef.current)
  }, [isRunning])

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission !== 'granted') {
      await Notification.requestPermission();
    }
  }

  const fetchData = async () => {
    try {
      setLoadingHistory(true)
      const [sessionsRes, statsRes, subjectsRes] = await Promise.all([
        pomodoroAPI.getSessions({ limit: 20 }),
        pomodoroAPI.getStats({ period: 'all' }),
        subjectsAPI.getAll()
      ])
      setSessions(sessionsRes.data.data || [])
      setStats(statsRes.data.data || {})
    } catch (error) {
      console.error('Failed to load focus data', error)
      toast.error('Could not load focus history')
    } finally {
      setLoadingHistory(false)
    }
  }

  const fetchRecommendation = async () => {
    try {
      const res = await pomodoroAPI.getRecommendations();
      setRecommendation(res.data.data);
    } catch (err) {
      console.error("Failed to load recommendations", err);
    }
  }

  const exportData = async () => {
    try {
      const response = await pomodoroAPI.getExport();
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'focus_sessions.csv');
      document.body.appendChild(link);
      link.click();
    } catch (err) {
      toast.error("Export failed");
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const currentConfig = useMemo(() => MODES[mode], [mode])

  const startTimer = () => {
    if (!subject.trim()) {
      toast.error('Enter a subject to track time')
      return
    }
    setIsRunning(true)
    if (!currentSession && !isBreak) {
      setCurrentSession({
        startTime: new Date().toISOString(),
      })
    }
  }

  const pauseTimer = () => {
    setIsRunning(false)
  }

  const resetTimer = () => {
    setIsRunning(false)
    setIsBreak(false)
    setTimeLeft(currentConfig.focusSeconds)
    setCurrentSession(null)
  }

  const handleTimerComplete = async () => {
    // Notification
    if (Notification.permission === 'granted') {
      new Notification("Focus Hub", {
        body: isBreak ? "Break is over! Time to focus." : "Session complete! Time for a break.",
        icon: "/icon.png"
      });
    }

    if (mode === 'pomodoro' || mode === 'short') { // Support new short mode
      if (!isBreak) {
        await completeSession(currentConfig.focusSeconds)
        setIsBreak(true)
        setTimeLeft(currentConfig.breakSeconds)
        toast.success('Focus complete! Take a break.')
      } else {
        setIsBreak(false)
        setTimeLeft(currentConfig.focusSeconds)
        toast.success('Break over. Start next focus!')
      }
      setIsRunning(false)
    } else {
      await completeSession(currentConfig.focusSeconds)
      setIsRunning(false)
      setTimeLeft(currentConfig.focusSeconds)
      toast.success('Deep Focus session saved')
    }
  }

  const completeSession = async (durationSeconds) => {
    if (!currentSession) return
    const payload = {
      startTime: currentSession.startTime,
      endTime: new Date().toISOString(),
      duration: durationSeconds,
      mode,
      subject: subject.trim(),
    }
    try {
      await pomodoroAPI.createSession(payload)
      await fetchData()
      setStreak(s => s + 1) // Optimistic streak update
    } catch (error) {
      console.error('Failed to save session', error)
      toast.error('Could not save session')
    } finally {
      setCurrentSession(null)
    }
  }

  const progressPercent = useMemo(() => {
    const total = isBreak ? currentConfig.breakSeconds : currentConfig.focusSeconds
    return ((total - timeLeft) / total) * 100
  }, [timeLeft, isBreak, currentConfig])

  const [dbSubjects, setDbSubjects] = useState([])

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res = await subjectsAPI.getAll();
        setDbSubjects(res.data);
      } catch (e) {
        console.error("Failed to fetch subjects", e);
      }
    };
    fetchSubjects();
  }, []);

  const subjectSuggestions = useMemo(() => {
    const unique = new Set()
    dbSubjects.forEach(s => unique.add(s.name));
    sessions.forEach((s) => {
      if (s.subject) unique.add(s.subject)
    })
    return Array.from(unique)
  }, [sessions, dbSubjects])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-6">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse animation-delay-2000"></div>
      </div>

      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 animate-fadeInDown">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Focus Timer
            </h1>
            <p className="text-blue-200">Pomodoro and Deep Focus with subject tracking.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-orange-500/20 border border-orange-500/40 text-orange-200 flex items-center gap-2">
              <HiFire className="w-5 h-5 text-orange-400" />
              <span className="font-bold">{streak} Day Streak</span>
            </div>
            <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-blue-100">
              Total: {(stats.totalDuration / 3600 || 0).toFixed(2)} hrs
            </div>
            <button
              onClick={exportData}
              className="p-2 rounded-xl bg-white/10 border border-white/20 text-blue-100 hover:bg-white/20"
              title="Export Data"
            >
              <HiDownload className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Recommendation Panel */}
        {recommendation && (
          <div className="bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 rounded-2xl p-4 flex items-center gap-4 animate-fadeIn text-white">
            <div className="p-2 bg-indigo-500/30 rounded-lg">
              <HiLightBulb className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <p className="font-semibold text-sm text-indigo-200">AI Recommendation</p>
              <p>{recommendation.message}</p>
            </div>
            <button
              onClick={() => {
                if (MODES[recommendation.mode]) {
                  setMode(recommendation.mode);
                }
              }}
              className="ml-auto px-3 py-1 bg-indigo-500 hover:bg-indigo-600 rounded-lg text-sm transition-colors"
            >
              Apply Settings
            </button>
          </div>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-xl animate-fadeInUp">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <HiLightningBolt className="h-6 w-6 text-yellow-300" />
                  <h2 className="text-2xl font-bold text-white">Timer</h2>
                </div>
                <div className="flex gap-2">
                  {Object.entries(MODES).map(([key, cfg]) => (
                    <button
                      key={key}
                      onClick={() => setMode(key)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-300 ${mode === key
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/50'
                          : 'bg-white/10 border border-white/20 text-gray-200 hover:bg-white/20'
                        }`}
                    >
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="md:col-span-2">
                  <label className="block text-sm text-blue-100 mb-2">Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    list="subject-suggestions"
                    placeholder="e.g. Calculus, Biology, UI Design"
                    className="w-full rounded-xl bg-white/10 border border-white/20 text-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder:text-gray-400"
                  />
                  <datalist id="subject-suggestions">
                    {subjectSuggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-sm text-blue-100 mb-2">Mode Details</label>
                  <div className="rounded-xl bg-white/10 border border-white/20 p-3 text-sm text-blue-100">
                    <div className="flex items-center justify-between">
                      <span>Focus</span>
                      <span>{currentConfig.focusSeconds / 60} min</span>
                    </div>
                    {currentConfig.breakSeconds > 0 && (
                      <div className="flex items-center justify-between">
                        <span>Break</span>
                        <span>{currentConfig.breakSeconds / 60} min</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-center mb-6">
                <div className="text-7xl font-bold text-white mb-2 font-mono">{formatTime(timeLeft)}</div>
                <div className="text-lg text-blue-100">
                  {isBreak ? 'Break Time' : mode === 'deep' ? 'Deep Focus' : 'Focus Time'}
                </div>
              </div>

              <div className="w-full bg-white/10 rounded-full h-3 mb-6 border border-white/20 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 transition-all duration-700"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {!isRunning ? (
                  <button
                    onClick={startTimer}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold shadow-lg shadow-blue-500/40 hover:shadow-blue-500/60 transition-all duration-300 flex items-center gap-2"
                  >
                    <HiPlay className="h-5 w-5" />
                    Start
                  </button>
                ) : (
                  <button
                    onClick={pauseTimer}
                    className="px-6 py-3 rounded-xl bg-white/10 border border-white/30 text-white font-semibold hover:bg-white/20 transition-all duration-300 flex items-center gap-2"
                  >
                    <HiPause className="h-5 w-5" />
                    Pause
                  </button>
                )}
                <button
                  onClick={resetTimer}
                  className="px-6 py-3 rounded-xl bg-white/5 border border-white/20 text-white font-semibold hover:bg-white/15 transition-all duration-300 flex items-center gap-2"
                >
                  <HiRefresh className="h-5 w-5" />
                  Reset
                </button>
              </div>
            </div>

            <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <HiOutlineClipboardList className="h-5 w-5 text-blue-200" />
                  <h3 className="text-xl font-semibold text-white">Recent Sessions</h3>
                </div>
                <span className="text-sm text-blue-200">Last 20</span>
              </div>
              {loadingHistory ? (
                <p className="text-blue-100">Loading...</p>
              ) : sessions.length === 0 ? (
                <p className="text-blue-100">No sessions yet. Start your first focus timer.</p>
              ) : (
                <div className="space-y-3 max-h-[320px] overflow-y-auto pr-2 custom-scrollbar">
                  {sessions.map((s) => (
                    <div
                      key={s._id}
                      className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-4 py-3"
                    >
                      <div>
                        <p className="text-white font-semibold">{s.subject}</p>
                        <p className="text-xs text-blue-200">
                          {format(new Date(s.startTime), 'PPp')} • {s.mode === 'deep' ? 'Deep Focus' : 'Pomodoro'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-white font-semibold">{Math.round(s.duration / 60)} min</p>
                        <p className="text-xs text-blue-200">{formatTime(s.duration)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-5 shadow-lg">
              <div className="flex items-center gap-2 mb-3">
                <HiClock className="h-5 w-5 text-cyan-300" />
                <h3 className="text-lg font-semibold text-white">Focus Stats</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-sm text-blue-100">Total Time</p>
                  <p className="text-2xl font-bold text-white">{(stats.totalDuration / 3600 || 0).toFixed(2)} h</p>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-sm text-blue-100">Sessions</p>
                  <p className="text-2xl font-bold text-white">{stats.totalSessions || 0}</p>
                </div>
              </div>
            </div>

            <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-5 shadow-lg">
              <div className="flex items-center gap-2 mb-3">
                <HiTrendingUp className="h-5 w-5 text-green-300" />
                <h3 className="text-lg font-semibold text-white">By Subject</h3>
              </div>
              {stats.subjectTotals && stats.subjectTotals.length > 0 ? (
                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-2 custom-scrollbar">
                  {stats.subjectTotals.map((row) => (
                    <div
                      key={row.subject}
                      className="flex items-center justify-between rounded-xl bg-white/5 border border-white/10 px-4 py-3"
                    >
                      <div className="flex items-center gap-2">
                        <HiAcademicCap className="h-5 w-5 text-blue-200" />
                        <div>
                          <p className="text-white font-semibold">{row.subject}</p>
                          <p className="text-xs text-blue-200">{row.sessions} sessions</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-white font-semibold">{row.totalHours.toFixed(2)} h</p>
                        <p className="text-xs text-blue-200">{Math.round(row.totalDuration / 60)} min</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-blue-100 text-sm">Log sessions to see subject totals.</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default FocusTimer

