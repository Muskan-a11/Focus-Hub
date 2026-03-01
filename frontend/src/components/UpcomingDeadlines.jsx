import { useNotifications } from '../contexts/NotificationContext'
import { HiCalendar, HiExclamation } from 'react-icons/hi'

const UpcomingDeadlines = () => {
  const { upcomingDeadlines, loading } = useNotifications()

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high':
        return 'text-red-600'
      case 'medium':
        return 'text-yellow-600'
      case 'low':
        return 'text-blue-600'
      default:
        return 'text-gray-600'
    }
  }

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'high':
        return <span className="px-2 py-1 text-xs font-medium rounded-full text-white bg-red-500">High</span>
      case 'medium':
        return <span className="px-2 py-1 text-xs font-medium rounded-full text-white bg-blue-500">Medium</span>
      case 'low':
        return <span className="px-2 py-1 text-xs font-medium rounded-full text-white bg-gray-500">Low</span>
      default:
        return null
    }
  }

  if (loading) {
    return (
      <>
        <h2 className="text-lg font-medium mb-4 flex items-center">
          <HiCalendar className="mr-2 h-5 w-5 text-primary-500" />
          Upcoming Deadlines
        </h2>
        <div className="animate-pulse flex space-x-4">
          <div className="flex-1 space-y-4 py-1">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <h2 className="text-lg font-medium mb-4 flex items-center">
        <HiCalendar className="mr-2 h-5 w-5 text-primary-500" />
        Upcoming Deadlines
      </h2>
      
      {upcomingDeadlines.length > 0 ? (
        <div className="space-y-3">
          {upcomingDeadlines.map((task) => (
            <div 
              key={task.id} 
              className={`p-3 border rounded-md ${task.urgency === 'high' ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium text-gray-900">{task.title}</h3>
                  <p className={`text-sm ${getUrgencyColor(task.urgency)}`}>
                    {task.urgency === 'high' && <HiExclamation className="inline mr-1" />}
                    {task.status} ({task.formattedDate})
                  </p>
                </div>
                <div>
                  {getPriorityBadge(task.priority)}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-500 text-center py-4">
          No upcoming deadlines
        </p>
      )}
    </>
  )
}

export default UpcomingDeadlines