import { NavLink } from 'react-router-dom'
import {
  HiHome,
  HiCheckCircle,
  HiChatAlt2,
  HiUserGroup,
  HiLogout,
  HiSparkles,
  HiBookOpen,
  HiLightningBolt,
  HiChartBar,
  HiCalendar
} from 'react-icons/hi'
import { useAuth } from '../contexts/AuthContext'

const Sidebar = () => {
  const { logout } = useAuth()

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: HiHome, color: 'from-blue-500 to-cyan-500' },
    { name: 'Analytics', href: '/analytics', icon: HiChartBar, color: 'from-pink-500 to-rose-500' },
    { name: 'Tasks', href: '/tasks', icon: HiCheckCircle, color: 'from-green-500 to-emerald-500' },
    { name: 'Notes', href: '/notes', icon: HiBookOpen, color: 'from-purple-500 to-indigo-500' },
    { name: 'Flashcards', href: '/flashcards', icon: HiLightningBolt, color: 'from-yellow-400 to-orange-500' },
    { name: 'Study Planner', href: '/study-planner', icon: HiBookOpen, color: 'from-indigo-500 to-blue-500' },
    { name: 'Calendar', href: '/calendar', icon: HiCalendar, color: 'from-purple-400 to-pink-500' },
    { name: 'Study Groups', href: '/study-groups', icon: HiUserGroup, color: 'from-blue-600 to-indigo-600' },
    { name: 'AI Tutor', href: '/ai-tutor', icon: HiSparkles, color: 'from-fuchsia-500 to-purple-600' },
    { name: 'Focus Timer', href: '/focus', icon: HiLightningBolt, color: 'from-yellow-500 to-orange-500' },
    { name: 'Chat', href: '/chat', icon: HiChatAlt2, color: 'from-purple-500 to-pink-500' },
    { name: 'Standup', href: '/standup', icon: HiUserGroup, color: 'from-orange-500 to-red-500' },
  ]

  const handleLogout = () => {
    logout()
  }

  return (
    <div className="hidden md:flex md:flex-shrink-0">
      <div className="flex flex-col w-64">
        {/* Main Sidebar */}
        <div className="flex flex-col h-0 flex-1 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 
                       border-r border-white/10 shadow-2xl">

          {/* Logo Section */}
          <div className="flex items-center h-16 flex-shrink-0 px-4 bg-gradient-to-r from-blue-600 to-blue-700
                         hover:from-blue-700 hover:to-blue-800 transition-all duration-300 border-b border-blue-500/30
                         shadow-lg shadow-blue-500/20 group cursor-pointer">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-white/10 rounded-lg backdrop-blur-md border border-white/20 
                            group-hover:bg-white/20 group-hover:border-white/40 transition-all duration-300
                            transform group-hover:scale-110">
                <HiSparkles className="h-5 w-5 text-white group-hover:rotate-12 transition-transform duration-300" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-300 to-cyan-300 
                           bg-clip-text text-transparent group-hover:from-blue-200 group-hover:to-cyan-200
                           transition-all duration-300">FocusHub</h1>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 flex flex-col overflow-y-auto space-y-1 px-3 py-6 custom-scrollbar">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 px-2">Menu</p>

            {navigation.map((item, idx) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  className={({ isActive }) =>
                    `group relative flex items-center px-4 py-3 rounded-lg font-medium transition-all duration-300
                     transform hover:scale-105 ${isActive
                      ? `bg-gradient-to-r ${item.color} text-white shadow-lg shadow-blue-500/30 scale-105`
                      : 'text-gray-300 hover:text-white hover:bg-white/5 border border-transparent hover:border-white/10'
                    }`
                  }
                  style={{
                    animationDelay: `${idx * 0.05}s`
                  }}
                >
                  {/* Glow effect for active */}
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg blur-lg opacity-30 -z-10"></div>
                      )}
                      <Icon className="mr-3 flex-shrink-0 h-5 w-5 group-hover:scale-110 transition-transform duration-300" />
                      <span>{item.name}</span>
                      {isActive && (
                        <div className="ml-auto h-1 w-1 bg-white rounded-full animate-pulse"></div>
                      )}
                    </>
                  )}
                </NavLink>
              )
            })}
          </div>

          {/* Divider */}
          <div className="px-4 py-2">
            <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
          </div>

          {/* Logout Button */}
          <div className="flex-shrink-0 flex p-4">
            <button
              onClick={handleLogout}
              className="group relative flex items-center w-full px-4 py-3 rounded-lg font-medium 
                        text-gray-300 hover:text-white transition-all duration-300
                        hover:bg-gradient-to-r hover:from-red-500/20 hover:to-orange-500/20
                        border border-transparent hover:border-red-400/30
                        transform hover:scale-105"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-red-600 to-orange-600 rounded-lg blur-lg opacity-0 group-hover:opacity-20 transition-opacity duration-300 -z-10"></div>
              <HiLogout className="mr-3 flex-shrink-0 h-5 w-5 group-hover:scale-110 transition-transform duration-300" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Custom Scrollbar Styles */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(59, 130, 246, 0.3);
          border-radius: 10px;
          transition: all 0.3s ease;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(59, 130, 246, 0.6);
        }
      `}</style>
    </div>
  )
}

export default Sidebar
