import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { HiPlus, HiX, HiCheck } from 'react-icons/hi'
import { tasksAPI } from '../services/api'
import aiAPI from '../api/ai'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { initSocket } from '../services/socket'
import { useAuth } from '../contexts/AuthContext'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import TaskItem from '../components/TaskItem'

const Tasks = () => {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [categories, setCategories] = useState([])
  const { user } = useAuth()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors },
  } = useForm()

  useEffect(() => {
    fetchTasks()

    const socket = initSocket();
    if (socket && user) {
      socket.emit('join', user._id);

      socket.on('task:create', (newTask) => {
        setTasks(prev => [newTask, ...prev]);
      });

      socket.on('task:update', (updatedTask) => {
        setTasks(prev => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
      });

      socket.on('task:delete', (taskId) => {
        setTasks(prev => prev.filter(t => t._id !== taskId));
      });

      return () => {
        socket.off('task:create');
        socket.off('task:update');
        socket.off('task:delete');
      }
    }
  }, [user])

  useEffect(() => {
    if (tasks.length > 0) {
      const uniqueCategories = [...new Set(tasks.flatMap(task => task.categories || []))]
      setCategories(uniqueCategories)
    }
  }, [tasks])

  const fetchTasks = async () => {
    try {
      const response = await tasksAPI.getAll()
      // Sort generic if no order, else sort by order? 
      // For now just list as received, assuming simple filtering
      setTasks(response.data.data || [])
    } catch (error) {
      // toast.error('Failed to fetch tasks') // Silent error on re-fetch mostly
      console.error(error);
    } finally {
      setLoading(false)
    }
  }

  const onSubmit = async (data) => {
    try {
      const formData = { ...data }
      delete formData.categoriesInput

      if (editingTask) {
        await tasksAPI.update(editingTask._id, formData)
        toast.success('Task updated')
      } else {
        await tasksAPI.create(formData)
        toast.success('Task created')
      }
      setShowModal(false)
      setEditingTask(null)
      reset()
    } catch (error) {
      toast.error('Failed to save task')
    }
  }

  const handleEdit = (task) => {
    setEditingTask(task)
    reset({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority || 'medium',
      categories: task.categories || [],
      categoriesInput: (task.categories || []).join(', '),
      deadline: task.deadline ? format(new Date(task.deadline), 'yyyy-MM-dd') : '',
    })
    setShowModal(true)
  }

  const handleDelete = async (taskId) => {
    if (window.confirm('Delete this task?')) {
      try {
        await tasksAPI.delete(taskId)
      } catch (error) {
        toast.error('Failed to delete')
      }
    }
  }

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await tasksAPI.update(taskId, { status: newStatus })
    } catch (error) {
      toast.error('Failed to update status')
    }
  }

  const handleBreakdown = async (task) => {
    const toastId = toast.loading('Breaking down task with AI...');
    try {
      const subtasks = await aiAPI.generateSubtasks(task.title, task.description);

      // Append subtasks to description as checklist
      const checklist = subtasks.map(s => `- [ ] ${s}`).join('\n');
      const newDescription = (task.description ? task.description + '\n\n' : '') + `**AI Subtasks:**\n${checklist}`;

      await tasksAPI.update(task._id, { description: newDescription });
      toast.success('Task broken down!', { id: toastId });
    } catch (e) {
      toast.error('Failed to generate subtasks', { id: toastId });
    }
  }

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setTasks((items) => {
        const oldIndex = items.findIndex(i => i._id === active.id);
        const newIndex = items.findIndex(i => i._id === over.id);

        // Note: This is client-side only reordering for visual feel as per MVP.
        // Persistence would require sending new order to backend.
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }

  const filteredTasks = tasks.filter(task => {
    if (statusFilter !== 'all' && task.status !== statusFilter) return false
    if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
    if (categoryFilter !== 'all') {
      const taskCategories = task.categories || []
      if (!taskCategories.includes(categoryFilter)) return false
    }
    return true
  })

  // Helper colors same as before
  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'from-green-500/20 to-emerald-500/20 border-green-400/30 text-green-300'
      case 'pending': return 'from-amber-500/20 to-orange-500/20 border-amber-400/30 text-amber-300'
      default: return 'from-gray-500/20 to-gray-400/20 border-gray-400/30 text-gray-300'
    }
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'from-red-500/20 to-red-600/20 border-red-400/30 text-red-300'
      case 'medium': return 'from-blue-500/20 to-blue-600/20 border-blue-400/30 text-blue-300'
      case 'low': return 'from-green-500/20 to-green-600/20 border-green-400/30 text-green-300'
      default: return 'from-gray-500/20 to-gray-600/20 border-gray-400/30 text-gray-300'
    }
  }

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high': return '🔴'
      case 'medium': return '🟡'
      case 'low': return '🟢'
      default: return '⚪'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-400 border-t-transparent"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-6">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="mb-8 animate-fadeInDown max-w-7xl mx-auto flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">Tasks</h1>
          <p className="text-blue-200 mt-1">Manage and organize all your tasks</p>
        </div>
        <button
          onClick={() => { setEditingTask(null); reset(); setShowModal(true); }}
          className="group relative bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 
                       text-white px-6 py-3 rounded-xl flex items-center font-semibold transition-all duration-300
                       hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transform"
        >
          <HiPlus className="mr-2 h-5 w-5" /> New Task
        </button>
      </div>

      {/* Filters (Simulated - reuse previous structure if needed, simplified here for brevity/focus on DND) */}
      <div className="max-w-7xl mx-auto mb-8 animate-fadeInUp">
        <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 shadow-xl flex gap-4 flex-wrap">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-slate-800 text-white p-2 rounded border border-slate-600">
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="bg-slate-800 text-white p-2 rounded border border-slate-600">
            <option value="all">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          {categories.length > 0 && (
            <div className="flex gap-2">
              <button onClick={() => setCategoryFilter('all')} className={`p-2 rounded ${categoryFilter === 'all' ? 'bg-blue-600' : 'bg-slate-800'} text-white`}>All</button>
              {categories.map(c => (
                <button key={c} onClick={() => setCategoryFilter(c)} className={`p-2 rounded ${categoryFilter === c ? 'bg-pink-600' : 'bg-slate-800'} text-white`}>#{c}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tasks Grid with DND */}
      <div className="max-w-7xl mx-auto">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={filteredTasks.map(t => t._id)} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTasks.map(task => (
                <TaskItem
                  key={task._id}
                  task={task}
                  handleStatusChange={handleStatusChange}
                  handleEdit={handleEdit}
                  handleDelete={handleDelete}
                  handleBreakdown={handleBreakdown}
                  getStatusColor={getStatusColor}
                  getPriorityColor={getPriorityColor}
                  getPriorityIcon={getPriorityIcon}
                  setCategoryFilter={setCategoryFilter}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {filteredTasks.length === 0 && (
          <div className="text-center text-gray-400 mt-12">No tasks found.</div>
        )}
      </div>

      {/* Modal - Simplified re-implementation of previous modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="backdrop-blur-xl bg-slate-900 border border-white/20 rounded-3xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-2xl font-bold text-white mb-4">{editingTask ? 'Edit Task' : 'New Task'}</h3>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <input {...register('title', { required: true })} placeholder="Title" className="w-full bg-slate-800 p-3 rounded text-white border border-slate-700" />
              <textarea {...register('description')} placeholder="Description" rows="3" className="w-full bg-slate-800 p-3 rounded text-white border border-slate-700" />
              <div className="grid grid-cols-2 gap-4">
                <select {...register('status')} className="bg-slate-800 p-2 rounded text-white border border-slate-700">
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                </select>
                <select {...register('priority')} className="bg-slate-800 p-2 rounded text-white border border-slate-700">
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <input {...register('categoriesInput')} placeholder="Categories (comma sep)" className="w-full bg-slate-800 p-3 rounded text-white border border-slate-700"
                onBlur={(e) => {
                  const cats = e.target.value.split(',').map(c => c.trim()).filter(c => c);
                  reset({ ...getValues(), categories: cats, categoriesInput: cats.join(', ') })
                }}
              />
              <input type="date" {...register('deadline')} className="w-full bg-slate-800 p-3 rounded text-white border border-slate-700" />
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-300">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Tasks