import { useState, useEffect, useRef } from 'react'
import { HiPlay, HiPause, HiRefresh, HiCheck } from 'react-icons/hi'
import { useAuth } from '../contexts/AuthContext'
import { pomodoroAPI } from '../services/api'
import toast from 'react-hot-toast'

const PomodoroTimer = () => {
  const [timeLeft, setTimeLeft] = useState(25 * 60) // 25 minutes in seconds
  const [isRunning, setIsRunning] = useState(false)
  const [isBreak, setIsBreak] = useState(false)
  const [completedSessions, setCompletedSessions] = useState(0)
  const [currentSession, setCurrentSession] = useState(null)
  const { user } = useAuth()
  
  const intervalRef = useRef(null)
  const startTimeRef = useRef(null)

  const FOCUS_TIME = 25 * 60 // 25 minutes
  const BREAK_TIME = 5 * 60 // 5 minutes

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prevTime) => {
          if (prevTime <= 1) {
            // Timer finished
            clearInterval(intervalRef.current)
            setIsRunning(false)
            
            if (!isBreak) {
              // Focus session completed
              handleSessionComplete()
              setTimeLeft(BREAK_TIME)
              setIsBreak(true)
              toast.success('Focus session completed! Take a 5-minute break.')
            } else {
              // Break completed
              setTimeLeft(FOCUS_TIME)
              setIsBreak(false)
              toast.success('Break completed! Ready for next focus session.')
            }
            return prevTime
          }
          return prevTime - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }

    return () => clearInterval(intervalRef.current)
  }, [isRunning, isBreak])

  const handleSessionComplete = async () => {
    if (!currentSession) return

    const sessionData = {
      startTime: currentSession.startTime,
      endTime: new Date().toISOString(),
      duration: FOCUS_TIME
    }

    try {
      // Save to backend
      await pomodoroAPI.createSession(sessionData)
      setCompletedSessions(prev => prev + 1)
      toast.success('Session saved successfully!')
    } catch (error) {
      console.error('Failed to save session:', error)
      // Still increment locally even if backend save fails
      setCompletedSessions(prev => prev + 1)
    }

    setCurrentSession(null)
  }

  const startTimer = () => {
    if (!isRunning) {
      setIsRunning(true)
      if (!currentSession && !isBreak) {
        setCurrentSession({
          startTime: new Date().toISOString()
        })
      }
    }
  }

  const pauseTimer = () => {
    setIsRunning(false)
  }

  const resetTimer = () => {
    setIsRunning(false)
    setTimeLeft(isBreak ? BREAK_TIME : FOCUS_TIME)
    setCurrentSession(null)
  }

  const skipToBreak = () => {
    if (!isBreak) {
      handleSessionComplete()
      setTimeLeft(BREAK_TIME)
      setIsBreak(true)
      setIsRunning(false)
    }
  }

  const skipToFocus = () => {
    if (isBreak) {
      setTimeLeft(FOCUS_TIME)
      setIsBreak(false)
      setIsRunning(false)
    }
  }

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getProgressPercentage = () => {
    const totalTime = isBreak ? BREAK_TIME : FOCUS_TIME
    return ((totalTime - timeLeft) / totalTime) * 100
  }

  return (
    <div className="max-w-md mx-auto">
      <div className="card p-6 text-center">
        {/* Timer Display */}
        <div className="mb-6">
          <div className="text-6xl font-bold text-gray-900 mb-2 font-mono">
            {formatTime(timeLeft)}
          </div>
          <div className="text-lg text-gray-600 mb-4">
            {isBreak ? 'Break Time' : 'Focus Time'}
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className={`h-2 rounded-full transition-all duration-1000 ${
                isBreak ? 'bg-green-500' : 'bg-primary-600'
              }`}
              style={{ width: `${getProgressPercentage()}%` }}
            ></div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex justify-center space-x-4 mb-6">
          {!isRunning ? (
            <button
              onClick={startTimer}
              className="btn btn-primary flex items-center"
            >
              <HiPlay className="mr-2 h-5 w-5" />
              Start
            </button>
          ) : (
            <button
              onClick={pauseTimer}
              className="btn btn-secondary flex items-center"
            >
              <HiPause className="mr-2 h-5 w-5" />
              Pause
            </button>
          )}
          
          <button
            onClick={resetTimer}
            className="btn btn-outline flex items-center"
          >
            <HiRefresh className="mr-2 h-5 w-5" />
            Reset
          </button>
        </div>

        {/* Skip Buttons */}
        <div className="flex justify-center space-x-4 mb-6">
          {!isBreak && (
            <button
              onClick={skipToBreak}
              className="text-sm text-green-600 hover:text-green-700 flex items-center"
            >
              <HiCheck className="mr-1 h-4 w-4" />
              Complete Focus
            </button>
          )}
          {isBreak && (
            <button
              onClick={skipToFocus}
              className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
            >
              Skip Break
            </button>
          )}
        </div>

        {/* Stats */}
        <div className="border-t pt-4">
          <div className="text-sm text-gray-600">
            Completed Focus Sessions: <span className="font-semibold text-primary-600">{completedSessions}</span>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-4 text-center text-sm text-gray-500">
        <p>Focus for 25 minutes, then take a 5-minute break.</p>
        <p>Completed sessions are automatically saved.</p>
      </div>
    </div>
  )
}

export default PomodoroTimer 