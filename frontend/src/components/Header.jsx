import { useState } from 'react'
import { HiMenu, HiX, HiBell, HiUser, HiLogout, HiCog } from 'react-icons/hi'
import { useAuth } from '../contexts/AuthContext'

const Header = () => {
  const { user, logout } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [notificationCount] = useState(3)

  const menuItems = [
    { name: 'Dashboard', href: '/dashboard' },
    { name: 'Tasks', href: '/tasks' },
    { name: 'Focus Timer', href: '/focus' },
    { name: 'Study Planner', href: '/study-planner' },
    { name: 'Chat', href: '/chat' },
    { name: 'Standup', href: '/standup' },
  ]

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-gradient-to-r from-slate-900/95 via-blue-900/95 to-slate-900/95 
                       border-b border-white/10 shadow-lg shadow-blue-500/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Left Section - Mobile Menu Button */}
          <div className="flex items-center">
            <button
              type="button"
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg text-gray-300 
                        hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-blue-400
                        transition-all duration-300 transform hover:scale-110"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="sr-only">Open main menu</span>
              {mobileMenuOpen ? (
                <HiX className="block h-6 w-6 animate-rotate-90" />
              ) : (
                <HiMenu className="block h-6 w-6" />
              )}
            </button>
          </div>

          {/* Right Section - Notifications & User */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            
            {/* Notification Bell */}
            <button className="group relative p-2.5 text-gray-300 hover:text-white 
                             hover:bg-white/10 rounded-lg transition-all duration-300
                             transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-400">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg blur-lg 
                            opacity-0 group-hover:opacity-30 transition-opacity duration-300 -z-10"></div>
              <HiBell className="h-5 w-5" />
              
              {/* Notification Badge */}
              {notificationCount > 0 && (
                <span className="absolute top-1 right-1 h-5 w-5 bg-gradient-to-r from-red-500 to-pink-600 
                               text-white text-xs font-bold rounded-full flex items-center justify-center
                               shadow-lg shadow-red-500/50 animate-pulse">
                  {notificationCount}
                </span>
              )}
            </button>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="group flex items-center space-x-3 p-2 rounded-lg 
                          hover:bg-white/10 transition-all duration-300 focus:outline-none
                          focus:ring-2 focus:ring-blue-400 transform hover:scale-105"
              >
                {/* Avatar */}
                <div className="flex-shrink-0">
                  <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 
                               flex items-center justify-center border border-white/20 shadow-lg shadow-blue-500/30
                               group-hover:shadow-blue-500/50 transition-all duration-300">
                    <span className="text-sm font-bold text-white">
                      {user?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* User Info */}
                <div className="hidden md:block">
                  <div className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors">
                    {user?.name}
                  </div>
                  <div className="text-xs text-gray-400 group-hover:text-gray-300 transition-colors">
                    {user?.email}
                  </div>
                </div>

                {/* Dropdown Arrow */}
                <svg className={`h-4 w-4 text-gray-400 group-hover:text-blue-300 transition-all duration-300
                             ${userMenuOpen ? 'rotate-180' : ''}`}
                     fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </button>

              {/* User Dropdown Menu */}
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 backdrop-blur-xl bg-white/10 border border-white/20 
                              rounded-xl shadow-2xl shadow-blue-500/20 py-2 animate-fadeInDown
                              hover:border-white/40 transition-all duration-300">
                  
                  <div className="px-4 py-3 border-b border-white/10">
                    <p className="text-sm text-gray-300">Signed in as</p>
                    <p className="text-sm font-semibold text-white truncate">{user?.email}</p>
                  </div>

                  <button className="w-full flex items-center px-4 py-2 text-sm text-gray-300 
                                   hover:text-white hover:bg-white/10 transition-all duration-300 group">
                    <HiCog className="mr-3 h-4 w-4 group-hover:rotate-90 transition-transform duration-300" />
                    Settings
                  </button>

                  <button onClick={logout}
                          className="w-full flex items-center px-4 py-2 text-sm text-red-300 
                                   hover:text-white hover:bg-red-500/20 transition-all duration-300 group
                                   border-t border-white/10 mt-1 pt-2">
                    <HiLogout className="mr-3 h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-gradient-to-b from-slate-800/80 to-slate-900/80 
                       backdrop-blur-xl border-t border-white/10 animate-slideDown">
          <nav className="px-3 pt-3 pb-4 space-y-1">
            {menuItems.map((item, idx) => (
              <a
                key={item.name}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 text-base font-medium text-gray-300 hover:text-white 
                          hover:bg-white/10 rounded-lg transition-all duration-300 transform hover:scale-105
                          border border-transparent hover:border-white/20 group animate-fadeInUp`}
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <span className="flex items-center group-hover:translate-x-1 transition-transform duration-300">
                  {item.name}
                </span>
              </a>
            ))}
          </nav>
        </div>
      )}

      {/* Styles */}
      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }

        .animate-fadeInDown {
          animation: fadeInDown 0.3s ease-out;
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.4s ease-out forwards;
          opacity: 0;
        }

        .animate-rotate-90 {
          animation: rotate 0.3s ease-out;
        }

        @keyframes rotate {
          to {
            transform: rotate(90deg);
          }
        }
      `}</style>
    </header>
  )
}

export default Header
