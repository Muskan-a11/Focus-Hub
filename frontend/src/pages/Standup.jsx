import { useState, useEffect } from 'react'
import { HiPlus, HiCheck, HiX, HiSparkles, HiLightBulb, HiFlag, HiExclamation, HiPencil } from 'react-icons/hi'
import { standupAPI } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

const Standup = () => {
  const { user } = useAuth()
  const [standupEntries, setStandupEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingEntry, setEditingEntry] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    yesterday: '',
    today: '',
    blockers: ''
  })
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [aiSummary, setAiSummary] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchStandups()
  }, [])

  const fetchStandups = async () => {
    try {
      setLoading(true)
      const response = await standupAPI.getAll()
      setStandupEntries(response.data.data || [])
    } catch (error) {
      console.error('Error fetching standups:', error)
      toast.error('Failed to load standup entries')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.yesterday.trim() || !formData.today.trim()) {
      toast.error('Please fill in yesterday and today fields')
      return
    }

    setSubmitting(true)
    try {
      if (editingEntry) {
        // Update existing entry
        await standupAPI.update(editingEntry._id, formData)
        toast.success('Standup updated successfully!')
      } else {
        // Create new entry
        await standupAPI.create(formData)
        toast.success('Standup submitted successfully!')
      }
      setFormData({ yesterday: '', today: '', blockers: '' })
      setShowForm(false)
      setEditingEntry(null)
      fetchStandups()
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to submit standup'
      toast.error(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (entry) => {
    setEditingEntry(entry)
    setFormData({
      yesterday: entry.yesterday,
      today: entry.today,
      blockers: entry.blockers || ''
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this standup entry?')) {
      return
    }

    try {
      await standupAPI.delete(id)
      toast.success('Standup deleted successfully')
      fetchStandups()
    } catch (error) {
      toast.error('Failed to delete standup')
    }
  }

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleGenerateSummary = async () => {
    setLoadingSummary(true)
    setError('')
    setAiSummary('')
    try {
      const response = await standupAPI.generateSummary()
      if (response.data.success) {
        setAiSummary(response.data.summary)
      } else {
        setError(response.data.message || 'Failed to generate summary.')
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to generate summary.'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoadingSummary(false)
    }
  }

  const formatTimestamp = (date) => {
    try {
      return format(new Date(date), 'h:mm a')
    } catch {
      return 'N/A'
    }
  }

  const formatDate = (date) => {
    try {
      return format(new Date(date), 'MMM d, yyyy')
    } catch {
      return 'N/A'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-6">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 animate-fadeInDown">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
            Daily Standup
          </h1>
          <p className="text-blue-200">Share your progress, plans, and blockers with the team</p>
        </div>

        {/* AI Summary Section */}
        <div className="mb-8 animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
          <button
            onClick={handleGenerateSummary}
            disabled={loadingSummary}
            className="group relative bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 
                       text-white px-6 py-3 rounded-xl flex items-center font-semibold transition-all duration-300
                       hover:shadow-2xl hover:shadow-purple-500/50 hover:scale-105 transform disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingSummary ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                Generating...
              </>
            ) : (
              <>
                <HiSparkles className="mr-2 h-5 w-5 group-hover:rotate-12 transition-transform duration-300" />
                Generate Daily Standup
              </>
            )}
            <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {error && (
            <div className="mt-4 backdrop-blur-xl bg-red-500/20 border border-red-400/30 rounded-xl p-4 animate-fadeInUp">
              <div className="flex items-center gap-2 text-red-300">
                <HiExclamation className="h-5 w-5" />
                <span>{error}</span>
              </div>
            </div>
          )}

          {aiSummary && (
            <div className="mt-4 group animate-fadeInUp">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none"></div>
              <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 
                            hover:border-white/40 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-500/20">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-gradient-to-br from-purple-500/30 to-pink-500/30 rounded-lg border border-purple-400/30">
                    <HiSparkles className="h-5 w-5 text-purple-300" />
                  </div>
                  <span className="font-bold text-lg bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
                    AI Standup Summary
                  </span>
                </div>
                <div className="whitespace-pre-line text-gray-200 text-base leading-relaxed">
                  {aiSummary}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Header with Add Button */}
        <div className="flex justify-between items-center mb-8 animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
          <div>
            <h2 className="text-2xl font-bold text-white">Team Updates</h2>
            <p className="text-blue-200">Latest standup entries from your team members</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="group relative bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 
                       text-white px-6 py-3 rounded-xl flex items-center font-semibold transition-all duration-300
                       hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transform"
          >
            <HiPlus className="mr-2 h-5 w-5 group-hover:rotate-90 transition-transform duration-300" />
            Add Standup
            <div className="absolute inset-0 rounded-xl bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
        </div>

        {/* Standup Entries */}
        <div className="space-y-6 animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400"></div>
            </div>
          ) : standupEntries.length === 0 ? (
            <div className="text-center py-12 backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl">
              <p className="text-gray-300 text-lg">No standup entries yet. Be the first to share!</p>
            </div>
          ) : (
            standupEntries.map((entry, idx) => (
            <div
              key={entry.id}
              className="group relative transition-all duration-500"
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              {/* Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>

              {/* Card */}
              <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl overflow-hidden
                            hover:border-white/40 transition-all duration-300 hover:shadow-2xl hover:scale-105 transform">
                
                {/* Header */}
                <div className="px-6 py-4 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center
                                 shadow-lg shadow-blue-500/50 border border-white/30 font-bold text-white">
                      {entry.user?.name ? entry.user.name.split(' ').map(n => n[0]).join('').toUpperCase() : 'U'}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{entry.user?.name || 'Unknown User'}</h3>
                      <p className="text-sm text-blue-200">🕐 {formatTimestamp(entry.createdAt)} • {formatDate(entry.date)}</p>
                    </div>
                  </div>
                  {user && entry.user?._id === user._id && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(entry)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-all text-gray-300 hover:text-white"
                        title="Edit"
                      >
                        <HiPencil className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(entry._id)}
                        className="p-2 hover:bg-red-500/20 rounded-lg transition-all text-gray-300 hover:text-red-300"
                        title="Delete"
                      >
                        <HiX className="h-5 w-5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Yesterday */}
                    <div className="group/section">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-2 bg-gradient-to-br from-gray-500/20 to-gray-600/20 rounded-lg border border-gray-400/30">
                          <HiLightBulb className="h-4 w-4 text-gray-300" />
                        </div>
                        <h4 className="text-sm font-bold text-white">Yesterday</h4>
                      </div>
                      <div className="backdrop-blur-md bg-white/5 border border-white/10 rounded-xl p-4 
                                    hover:bg-white/10 hover:border-white/20 transition-all duration-300
                                    group-hover/section:shadow-lg group-hover/section:shadow-gray-500/20">
                        <p className="text-sm text-gray-200 leading-relaxed">
                          {entry.yesterday}
                        </p>
                      </div>
                    </div>

                    {/* Today */}
                    <div className="group/section">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-2 bg-gradient-to-br from-blue-500/20 to-blue-600/20 rounded-lg border border-blue-400/30">
                          <HiFlag className="h-4 w-4 text-blue-300" />
                        </div>
                        <h4 className="text-sm font-bold text-white">Today</h4>
                      </div>
                      <div className="backdrop-blur-md bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-400/30 
                                    rounded-xl p-4 hover:border-blue-400/60 transition-all duration-300
                                    group-hover/section:shadow-lg group-hover/section:shadow-blue-500/20">
                        <p className="text-sm text-blue-100 leading-relaxed">
                          {entry.today}
                        </p>
                      </div>
                    </div>

                    {/* Blockers */}
                    <div className="group/section">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="p-2 bg-gradient-to-br from-red-500/20 to-orange-600/20 rounded-lg border border-red-400/30">
                          <HiExclamation className="h-4 w-4 text-red-300" />
                        </div>
                        <h4 className="text-sm font-bold text-white">Blockers</h4>
                      </div>
                      <div className="backdrop-blur-md bg-gradient-to-br from-red-500/10 to-orange-500/10 border border-red-400/30 
                                    rounded-xl p-4 hover:border-red-400/60 transition-all duration-300
                                    group-hover/section:shadow-lg group-hover/section:shadow-red-500/20">
                        <p className="text-sm text-red-100 leading-relaxed">
                          {!entry.blockers || entry.blockers.trim() === '' ? (
                            <span className="text-green-300">✓ No blockers</span>
                          ) : (
                            entry.blockers
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            ))
          )}
        </div>

        {/* Guidelines */}
        <div className="mt-12 group animate-fadeInUp" style={{ animationDelay: '0.5s' }}>
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 to-teal-600 rounded-2xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none"></div>
          <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl overflow-hidden
                        hover:border-white/40 transition-all duration-300 hover:shadow-2xl">
            <div className="bg-gradient-to-r from-cyan-500/20 to-teal-500/20 px-6 py-4 border-b border-white/10">
              <h3 className="text-xl font-bold text-white">Standup Guidelines</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="group/guide hover:scale-105 transition-transform duration-300">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold">
                      1
                    </div>
                    <h4 className="font-bold text-white">Yesterday</h4>
                  </div>
                  <p className="text-sm text-gray-300">
                    What did you accomplish? Be specific about completed tasks and measurable progress made.
                  </p>
                </div>

                <div className="group/guide hover:scale-105 transition-transform duration-300">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-white font-bold">
                      2
                    </div>
                    <h4 className="font-bold text-white">Today</h4>
                  </div>
                  <p className="text-sm text-gray-300">
                    What will you work on? Set clear goals and priorities for the day ahead.
                  </p>
                </div>

                <div className="group/guide hover:scale-105 transition-transform duration-300">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center text-white font-bold">
                      3
                    </div>
                    <h4 className="font-bold text-white">Blockers</h4>
                  </div>
                  <p className="text-sm text-gray-300">
                    Any obstacles? Let the team know if you need help or have dependencies.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Standup Form Modal */}
      {showForm && (
        <StandupFormModal
          onClose={() => {
            setShowForm(false)
            setEditingEntry(null)
            setFormData({ yesterday: '', today: '', blockers: '' })
          }}
          onSubmit={handleSubmit}
          formData={formData}
          handleInputChange={handleInputChange}
          submitting={submitting}
          editingEntry={editingEntry}
        />
      )}

      {/* Styles */}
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

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-fadeInDown {
          animation: fadeInDown 0.6s ease-out forwards;
        }
      `}</style>
    </div>
  )
}

// Standup Form Modal Component
const StandupFormModal = ({ onClose, onSubmit, formData, handleInputChange, submitting, editingEntry }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeInDown p-4">
      <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl w-full max-w-2xl 
                     shadow-2xl hover:border-white/40 transition-all duration-300 animate-fadeInUp overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 px-8 py-6 border-b border-white/10 flex justify-between items-center">
          <h3 className="text-2xl font-bold text-white">
            {editingEntry ? '✏️ Edit Standup Entry' : '➕ Add Your Standup Entry'}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-all duration-300 text-gray-300 hover:text-white transform hover:scale-110"
          >
            <HiX className="h-6 w-6" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* Yesterday */}
          <div>
            <label className="block text-sm font-bold text-blue-200 mb-2 flex items-center gap-2">
              <HiLightBulb className="h-4 w-4" />
              What did you work on yesterday?
            </label>
            <textarea
              name="yesterday"
              value={formData.yesterday}
              onChange={handleInputChange}
              rows="3"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white 
                        placeholder-gray-400 focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                        transition-all duration-300 backdrop-blur-md resize-none"
              placeholder="Describe what you accomplished yesterday..."
              required
            />
          </div>

          {/* Today */}
          <div>
            <label className="block text-sm font-bold text-blue-200 mb-2 flex items-center gap-2">
              <HiFlag className="h-4 w-4" />
              What will you work on today?
            </label>
            <textarea
              name="today"
              value={formData.today}
              onChange={handleInputChange}
              rows="3"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white 
                        placeholder-gray-400 focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                        transition-all duration-300 backdrop-blur-md resize-none"
              placeholder="Describe what you plan to work on today..."
              required
            />
          </div>

          {/* Blockers */}
          <div>
            <label className="block text-sm font-bold text-blue-200 mb-2 flex items-center gap-2">
              <HiExclamation className="h-4 w-4" />
              Any blockers or challenges?
            </label>
            <textarea
              name="blockers"
              value={formData.blockers}
              onChange={handleInputChange}
              rows="2"
              className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white 
                        placeholder-gray-400 focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                        transition-all duration-300 backdrop-blur-md resize-none"
              placeholder="Describe any blockers or challenges you're facing..."
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-white/10 hover:bg-white/20 text-gray-200 rounded-lg 
                        transition-all duration-300 font-semibold border border-white/10 hover:border-white/20"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="group relative px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 
                        hover:from-blue-600 hover:to-blue-700 text-white rounded-lg transition-all duration-300 
                        font-semibold hover:shadow-lg hover:shadow-blue-500/50 transform hover:scale-105
                        disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="relative z-10 flex items-center">
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    {editingEntry ? 'Updating...' : 'Submitting...'}
                  </>
                ) : (
                  <>
                    <HiCheck className="mr-1 h-4 w-4" />
                    {editingEntry ? 'Update Standup' : 'Submit Standup'}
                  </>
                )}
              </span>
              <div className="absolute inset-0 rounded-lg bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>
          </div>
        </form>
      </div>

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

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
          opacity: 0;
        }

        .animate-fadeInDown {
          animation: fadeInDown 0.6s ease-out forwards;
        }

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
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(59, 130, 246, 0.5);
        }
      `}</style>
    </div>
  )
}

export default Standup
