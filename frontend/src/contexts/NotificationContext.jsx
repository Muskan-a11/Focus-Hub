import { createContext, useContext, useState, useEffect } from 'react'
import { tasksAPI } from '../services/api'
import { format, isToday, isTomorrow, isPast, differenceInDays } from 'date-fns'
import toast from 'react-hot-toast'

const NotificationContext = createContext()

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider')
  }
  return context
}

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([])
  const [upcomingDeadlines, setUpcomingDeadlines] = useState([])
  const [loading, setLoading] = useState(false)

  // Check for authentication token before fetching
  const checkUpcomingDeadlines = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      setUpcomingDeadlines([])
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const response = await tasksAPI.getAll()
      const tasks = response.data.data || []
      
      // Filter tasks with deadlines that are today, tomorrow, or overdue
      const relevantTasks = tasks.filter(task => {
        if (!task.deadline || task.status === 'completed') return false
        
        const deadlineDate = new Date(task.deadline)
        const daysUntilDeadline = differenceInDays(deadlineDate, new Date())
        
        // Include tasks due today, tomorrow, or overdue
        return isPast(deadlineDate) || isToday(deadlineDate) || isTomorrow(deadlineDate) || daysUntilDeadline <= 3
      })
      
      // Format tasks for notifications
      const formattedDeadlines = relevantTasks.map(task => {
        const deadlineDate = new Date(task.deadline)
        let status = ''
        let urgency = ''
        
        if (isPast(deadlineDate) && !isToday(deadlineDate)) {
          status = 'overdue'
          urgency = 'high'
        } else if (isToday(deadlineDate)) {
          status = 'due today'
          urgency = 'high'
        } else if (isTomorrow(deadlineDate)) {
          status = 'due tomorrow'
          urgency = 'medium'
        } else {
          const days = differenceInDays(deadlineDate, new Date())
          status = `due in ${days} days`
          urgency = days <= 3 ? 'medium' : 'low'
        }
        
        return {
          id: task._id,
          title: task.title,
          deadline: task.deadline,
          formattedDate: format(deadlineDate, 'MMM dd, yyyy'),
          status,
          urgency,
          priority: task.priority
        }
      })
      
      // Sort by urgency (high to low)
      formattedDeadlines.sort((a, b) => {
        const urgencyOrder = { high: 0, medium: 1, low: 2 }
        return urgencyOrder[a.urgency] - urgencyOrder[b.urgency]
      })
      
      setUpcomingDeadlines(formattedDeadlines)
      
      // Show toast notifications for high urgency tasks
      const highUrgencyTasks = formattedDeadlines.filter(task => task.urgency === 'high')
      if (highUrgencyTasks.length > 0) {
        highUrgencyTasks.forEach(task => {
          toast(`Task "${task.title}" is ${task.status}!`, {
            icon: '⚠️',
            duration: 5000
          })
        })
      }
    } catch (error) {
      console.error('Failed to check upcoming deadlines:', error)
      setUpcomingDeadlines([])
    } finally {
      setLoading(false)
    }
  }

  // Check for upcoming deadlines when component mounts (only if authenticated)
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setLoading(false)
      return
    }

    checkUpcomingDeadlines()
    
    // Check for upcoming deadlines every hour
    const interval = setInterval(() => {
      const currentToken = localStorage.getItem('token')
      if (currentToken) {
        checkUpcomingDeadlines()
      }
    }, 60 * 60 * 1000) // 1 hour
    
    return () => clearInterval(interval)
  }, [])

  const value = {
    notifications,
    upcomingDeadlines,
    loading,
    checkUpcomingDeadlines
  }

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  )
}