import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { HiArrowLeft, HiPlus, HiCheck, HiX } from 'react-icons/hi'
import { tasksAPI } from '../services/api'
import toast from 'react-hot-toast'

const NewTaskPage = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    deadline: ''
  })
  const [errors, setErrors] = useState({})

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const validateForm = () => {
    const newErrors = {}
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }
    
    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setLoading(true)
    
    try {
      await tasksAPI.create(formData)
      toast.success('Task created successfully! 🎉')
      navigate('/tasks')
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to create task'
      toast.error(errorMessage)
      console.error('Task creation error:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-6">
      {/* Animated Background */}
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8 animate-fadeInDown">
          <div className="flex items-center space-x-4 mb-6">
            <button
              onClick={() => navigate('/tasks')}
              className="group relative p-2.5 text-gray-300 hover:text-white 
                       hover:bg-white/10 rounded-lg transition-all duration-300
                       transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-lg blur-lg 
                            opacity-0 group-hover:opacity-30 transition-opacity duration-300 -z-10"></div>
              <HiArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform duration-300" />
            </button>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 
                           bg-clip-text text-transparent mb-2">Create New Task</h1>
              <p className="text-blue-200">Add a new task to your workspace and stay productive</p>
            </div>
          </div>
        </div>
        
        {/* Task Creation Form */}
        <div className="group animate-fadeInUp" style={{ animationDelay: '0.1s' }}>
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl blur-lg 
                        opacity-0 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none"></div>
          
          <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8
                        hover:border-white/40 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-500/20">
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Title Field */}
              <div className="group/field">
                <label htmlFor="title" className="block text-sm font-bold text-blue-200 mb-3 
                                               flex items-center group-hover/field:text-blue-100 transition-colors">
                  <span className="inline-block w-2 h-2 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full mr-2"></span>
                  Task Title *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 bg-white/10 border rounded-xl backdrop-blur-md
                            text-white placeholder-gray-400 transition-all duration-300
                            focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                            hover:border-white/30 ${
                              errors.title ? 'border-red-400/60 bg-red-500/5' : 'border-white/20'
                            }`}
                  placeholder="Enter an inspiring task title..."
                  disabled={loading}
                />
                {errors.title && (
                  <div className="mt-2 flex items-center text-sm text-red-400 animate-fadeInUp">
                    <HiX className="h-4 w-4 mr-1" />
                    {errors.title}
                  </div>
                )}
              </div>

              {/* Description Field */}
              <div className="group/field">
                <label htmlFor="description" className="block text-sm font-bold text-blue-200 mb-3
                                                     flex items-center group-hover/field:text-blue-100 transition-colors">
                  <span className="inline-block w-2 h-2 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full mr-2"></span>
                  Description *
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={5}
                  className={`w-full px-4 py-3 bg-white/10 border rounded-xl backdrop-blur-md
                            text-white placeholder-gray-400 transition-all duration-300
                            focus:outline-none focus:border-blue-400/60 focus:bg-white/15
                            hover:border-white/30 resize-none ${
                              errors.description ? 'border-red-400/60 bg-red-500/5' : 'border-white/20'
                            }`}
                  placeholder="Describe your task in detail..."
                  disabled={loading}
                />
                {errors.description && (
                  <div className="mt-2 flex items-center text-sm text-red-400 animate-fadeInUp">
                    <HiX className="h-4 w-4 mr-1" />
                    {errors.description}
                  </div>
                )}
              </div>

              {/* Priority & Deadline Row */}
              <div className="grid grid-cols-2 gap-4">
                {/* Priority */}
                <div className="group/field">
                  <label htmlFor="priority" className="block text-sm font-bold text-blue-200 mb-3
                                                    flex items-center group-hover/field:text-blue-100 transition-colors">
                    <span className="inline-block w-2 h-2 bg-gradient-to-r from-orange-400 to-red-400 rounded-full mr-2"></span>
                    Priority
                  </label>
                  <select
                    id="priority"
                    name="priority"
                    value={formData.priority}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl backdrop-blur-md
                             text-white transition-all duration-300 focus:outline-none focus:border-blue-400/60
                             focus:bg-white/15 hover:border-white/30 disabled:opacity-50"
                    disabled={loading}
                  >
                    <option value="low" className="bg-slate-900">🟢 Low</option>
                    <option value="medium" className="bg-slate-900">🟡 Medium</option>
                    <option value="high" className="bg-slate-900">🔴 High</option>
                  </select>
                </div>

                {/* Deadline */}
                <div className="group/field">
                  <label htmlFor="deadline" className="block text-sm font-bold text-blue-200 mb-3
                                                    flex items-center group-hover/field:text-blue-100 transition-colors">
                    <span className="inline-block w-2 h-2 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full mr-2"></span>
                    Deadline
                  </label>
                  <input
                    type="date"
                    id="deadline"
                    name="deadline"
                    value={formData.deadline}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl backdrop-blur-md
                             text-white transition-all duration-300 focus:outline-none focus:border-blue-400/60
                             focus:bg-white/15 hover:border-white/30 disabled:opacity-50"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Divider */}
              <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => navigate('/tasks')}
                  className="group relative px-6 py-2.5 bg-white/10 hover:bg-white/20 text-gray-200 rounded-lg 
                           transition-all duration-300 font-semibold border border-white/10 hover:border-white/20
                           transform hover:scale-105 disabled:opacity-50"
                  disabled={loading}
                >
                  <span className="flex items-center group-hover:translate-x-1 transition-transform duration-300">
                    Cancel
                  </span>
                </button>
                <button
                  type="submit"
                  className="group relative px-6 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 
                           hover:from-blue-600 hover:to-blue-700 text-white rounded-lg transition-all duration-300 
                           font-semibold hover:shadow-lg hover:shadow-blue-500/50 transform hover:scale-105
                           disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                      Creating...
                    </span>
                  ) : (
                    <span className="flex items-center group-hover:translate-x-1 transition-transform duration-300">
                      <HiPlus className="mr-2 h-5 w-5" />
                      Create Task
                    </span>
                  )}
                  <div className="absolute inset-0 rounded-lg bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10"></div>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-8 animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
          <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg border border-blue-400/30 mt-0.5">
                <HiCheck className="h-4 w-4 text-blue-300" />
              </div>
              <div>
                <p className="text-sm text-gray-300">
                  <span className="font-semibold text-blue-300">Pro Tip:</span> Use descriptive titles and detailed descriptions to make your tasks easy to understand later.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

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

export default NewTaskPage
