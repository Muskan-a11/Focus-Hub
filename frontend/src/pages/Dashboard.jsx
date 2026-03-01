import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { HiPlus, HiCheckCircle, HiClock, HiRefresh } from 'react-icons/hi'
import { tasksAPI } from '../services/api'
import toast from 'react-hot-toast'
import UpcomingDeadlines from '../components/UpcomingDeadlines'

const Dashboard = () => {
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    total: 0,
    completed: 0,
    pending: 0
  })
  const [loading, setLoading] = useState(true)
  const [refresh, setRefresh] = useState(false)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setLoading(true)
    try {
      const response = await tasksAPI.getAll()
      const tasks = response.data.data || []
      
      setStats({
        total: tasks.length,
        completed: tasks.filter(task => task.status === 'completed').length,
        pending: tasks.filter(task => task.status === 'pending').length
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
      toast.error('Failed to load dashboard stats')
    } finally {
      setLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefresh(true)
    await fetchStats()
    setTimeout(() => setRefresh(false), 600)
  }

  const completionPercentage = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse animation-delay-2000"></div>
      </div>

      {/* Header */}
      <div className="relative backdrop-blur-md bg-white/5 border-b border-white/10 px-6 py-6 shadow-lg">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="animate-fadeInDown">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Task Dashboard
            </h1>
            <p className="text-blue-200 mt-1">Track your productivity & progress</p>
          </div>
          
          <button 
            onClick={() => navigate('/tasks/new')} 
            className="group relative bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 
                       text-white px-6 py-3 rounded-xl flex items-center font-semibold transition-all duration-300
                       hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transform"
          >
            <HiPlus className="mr-2 h-5 w-5 group-hover:rotate-90 transition-transform duration-300" /> 
            New Task
            <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
        </div>
      </div>

      <div className="p-6 max-w-7xl mx-auto">
        {/* Task Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {/* Total Tasks Card */}
          <div className="group relative animate-fadeInUp transition-all duration-500"
               style={{ animationDelay: '0.1s' }}>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl blur-lg 
                           opacity-0 group-hover:opacity-75 transition-opacity duration-300"></div>
            <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 
                           hover:border-white/40 transition-all duration-300 hover:shadow-2xl 
                           hover:shadow-blue-500/20 transform hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-200 text-sm font-medium">Total Tasks</p>
                  <p className="text-4xl font-bold text-white mt-2">
                    {loading ? '...' : stats.total}
                  </p>
                </div>
                <div className="relative">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500/30 to-blue-600/30 rounded-full 
                                 flex items-center justify-center border border-blue-400/30
                                 group-hover:shadow-lg group-hover:shadow-blue-500/50 transition-all duration-300">
                    <HiRefresh className="h-8 w-8 text-blue-300 group-hover:rotate-180 transition-transform duration-500" />
                  </div>
                </div>
              </div>
              <div className="mt-4 h-1 bg-gradient-to-r from-blue-500 to-blue-300 rounded-full opacity-0 
                             group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
          </div>
          
          {/* Completed Card */}
          <div className="group relative animate-fadeInUp transition-all duration-500"
               style={{ animationDelay: '0.2s' }}>
            <div className="absolute inset-0 bg-gradient-to-r from-green-600 to-emerald-500 rounded-2xl blur-lg 
                           opacity-0 group-hover:opacity-75 transition-opacity duration-300"></div>
            <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 
                           hover:border-white/40 transition-all duration-300 hover:shadow-2xl 
                           hover:shadow-green-500/20 transform hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-200 text-sm font-medium">Completed</p>
                  <p className="text-4xl font-bold text-white mt-2">
                    {loading ? '...' : stats.completed}
                  </p>
                </div>
                <div className="w-16 h-16 bg-gradient-to-br from-green-500/30 to-emerald-600/30 rounded-full 
                               flex items-center justify-center border border-green-400/30
                               group-hover:shadow-lg group-hover:shadow-green-500/50 transition-all duration-300">
                  <HiCheckCircle className="h-8 w-8 text-green-300 group-hover:scale-110 transition-transform duration-300" />
                </div>
              </div>
              <div className="mt-4 h-1 bg-gradient-to-r from-green-500 to-emerald-300 rounded-full opacity-0 
                             group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
          </div>
          
          {/* Pending Card */}
          <div className="group relative animate-fadeInUp transition-all duration-500"
               style={{ animationDelay: '0.3s' }}>
            <div className="absolute inset-0 bg-gradient-to-r from-amber-600 to-orange-500 rounded-2xl blur-lg 
                           opacity-0 group-hover:opacity-75 transition-opacity duration-300"></div>
            <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 
                           hover:border-white/40 transition-all duration-300 hover:shadow-2xl 
                           hover:shadow-amber-500/20 transform hover:scale-105 cursor-pointer">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-amber-200 text-sm font-medium">Pending</p>
                  <p className="text-4xl font-bold text-white mt-2">
                    {loading ? '...' : stats.pending}
                  </p>
                </div>
                <div className="w-16 h-16 bg-gradient-to-br from-amber-500/30 to-orange-600/30 rounded-full 
                               flex items-center justify-center border border-amber-400/30
                               group-hover:shadow-lg group-hover:shadow-amber-500/50 transition-all duration-300">
                  <HiClock className="h-8 w-8 text-amber-300 group-hover:animate-spin transition-transform" />
                </div>
              </div>
              <div className="mt-4 h-1 bg-gradient-to-r from-amber-500 to-orange-300 rounded-full opacity-0 
                             group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
          </div>

          {/* Upcoming Deadlines Card */}
          <div className="group relative animate-fadeInUp transition-all duration-500"
               style={{ animationDelay: '0.4s' }}>
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-500 rounded-2xl blur-lg 
                           opacity-0 group-hover:opacity-75 transition-opacity duration-300"></div>
            <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 
                           hover:border-white/40 transition-all duration-300 hover:shadow-2xl 
                           hover:shadow-purple-500/20 transform hover:scale-105">
              <UpcomingDeadlines />
            </div>
          </div>
        </div>

        {/* Task Progress Section */}
        <div className="group animate-fadeInUp transition-all duration-700" style={{ animationDelay: '0.5s' }}>
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-3xl blur-lg 
                         opacity-0 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none"></div>
          <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 
                         hover:border-white/40 transition-all duration-300 hover:shadow-2xl 
                         hover:shadow-cyan-500/20">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-bold text-white">Task Progress</h3>
              <span className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                {completionPercentage}%
              </span>
            </div>
            
            {/* Animated Progress Bar */}
            <div className="relative h-6 bg-white/10 rounded-full overflow-hidden border border-white/20 mb-6">
              <div 
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 
                           rounded-full transition-all duration-700 ease-out shadow-lg shadow-blue-500/50"
                style={{ 
                  width: `${completionPercentage}%`,
                  animation: `progress-glow 2s ease-in-out infinite`
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/20 animate-pulse"></div>
              </div>
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-400/0 via-white/10 to-blue-400/0 
                             pointer-events-none"></div>
            </div>

            {/* Stats Display */}
            <div className="grid grid-cols-2 gap-6">
              <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-400/30 
                             hover:border-cyan-400/60 transition-all duration-300
                             hover:shadow-lg hover:shadow-cyan-500/20">
                <div className="flex items-center mb-2">
                  <div className="w-3 h-3 bg-gradient-to-r from-cyan-400 to-blue-400 rounded-full mr-2"></div>
                  <span className="text-cyan-200 text-sm font-semibold">Completed</span>
                </div>
                <p className="text-3xl font-bold text-white ml-5">
                  {loading ? '...' : stats.completed} / {stats.total}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-400/30 
                             hover:border-orange-400/60 transition-all duration-300
                             hover:shadow-lg hover:shadow-orange-500/20">
                <div className="flex items-center mb-2">
                  <div className="w-3 h-3 bg-gradient-to-r from-orange-400 to-red-400 rounded-full mr-2"></div>
                  <span className="text-orange-200 text-sm font-semibold">Pending</span>
                </div>
                <p className="text-3xl font-bold text-white ml-5">
                  {loading ? '...' : stats.pending} tasks
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 group animate-fadeInUp transition-all duration-900" style={{ animationDelay: '0.6s' }}>
          <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-3xl blur-lg 
                         opacity-0 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none"></div>
          <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 
                         hover:border-white/40 transition-all duration-300 hover:shadow-2xl 
                         hover:shadow-purple-500/20">
            <h3 className="text-2xl font-bold text-white mb-6">Quick Actions</h3>
            <div className="flex flex-wrap gap-4">
              <button 
                onClick={() => navigate('/tasks')} 
                className="group/btn relative px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 
                          hover:from-blue-600 hover:to-blue-700 text-white rounded-xl font-semibold
                          transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/50
                          hover:scale-105 transform flex items-center"
              >
                <span className="relative z-10">View All Tasks</span>
                <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover/btn:opacity-100 
                              transition-opacity duration-300"></div>
              </button>
              <button 
                onClick={() => navigate('/tasks/new')} 
                className="group/btn relative px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 
                          hover:from-green-600 hover:to-emerald-700 text-white rounded-xl font-semibold
                          transition-all duration-300 hover:shadow-lg hover:shadow-green-500/50
                          hover:scale-105 transform flex items-center"
              >
                <span className="relative z-10">Create New Task</span>
                <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover/btn:opacity-100 
                              transition-opacity duration-300"></div>
              </button>
              <button 
                onClick={handleRefresh}
                disabled={refresh}
                className="group/btn relative px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-600 
                          hover:from-purple-600 hover:to-pink-700 text-white rounded-xl font-semibold
                          transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/50
                          hover:scale-105 transform flex items-center disabled:opacity-50"
              >
                <HiRefresh className={`mr-2 h-5 w-5 ${refresh ? 'animate-spin' : ''} transition-transform`} />
                <span className="relative z-10">Refresh Stats</span>
                <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover/btn:opacity-100 
                              transition-opacity duration-300"></div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* CSS for animations */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes progress-glow {
          0%, 100% {
            box-shadow: 0 0 20px rgba(34, 197, 94, 0.8);
          }
          50% {
            box-shadow: 0 0 30px rgba(34, 197, 94, 0.5);
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-fadeInDown {
          animation: fadeInDown 0.6s ease-out forwards;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </div>
  )
}

export default Dashboard