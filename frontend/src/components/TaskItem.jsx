import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { HiPencil, HiTrash, HiCheck, HiSparkles } from 'react-icons/hi';
import { format, differenceInDays } from 'date-fns';

const TaskItem = ({
    task,
    handleStatusChange,
    handleEdit,
    handleDelete,
    handleBreakdown,
    getStatusColor,
    getPriorityColor,
    getPriorityIcon,
    setCategoryFilter
}) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: task._id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : 1,
        opacity: isDragging ? 0.5 : 1
    };

    // Stale check
    const daysSinceUpdate = differenceInDays(new Date(), new Date(task.updatedAt));
    const isStale = daysSinceUpdate > 3 && task.status === 'pending';

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            className="group relative animate-fadeInUp transition-all duration-300"
        >
            {/* Glow Effect */}
            <div className={`absolute inset-0 bg-gradient-to-r ${getPriorityColor(task.priority)} 
                   rounded-2xl blur-lg opacity-0 group-hover:opacity-75 transition-opacity duration-300`}></div>

            {/* Card */}
            <div className={`relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-6 
                   hover:border-white/40 transition-all duration-300 hover:shadow-2xl h-full
                   hover:scale-[1.02] transform group cursor-grab active:cursor-grabbing
                   ${isStale ? 'border-orange-400/50' : ''}`}>

                {isStale && (
                    <div className="absolute top-2 right-2 text-orange-300 text-xs flex items-center gap-1 bg-orange-900/50 px-2 py-1 rounded-full">
                        <span>🕸️</span> <span>Inactive {daysSinceUpdate}d</span>
                    </div>
                )}

                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start space-x-3 flex-1">
                        <input
                            type="checkbox"
                            checked={task.status === 'completed'}
                            onChange={(e) => handleStatusChange(task._id, e.target.checked ? 'completed' : 'pending')}
                            className="mt-1 h-5 w-5 rounded-full bg-white/20 border border-white/30 cursor-pointer
                       checked:bg-green-500 checked:border-green-400 transition-all duration-300"
                            onPointerDown={(e) => e.stopPropagation()} // Prevent drag start on checkbox
                        />
                        <div className="flex-1">
                            <h3 className={`text-lg font-bold transition-all duration-300 ${task.status === 'completed'
                                    ? 'line-through text-gray-400'
                                    : 'text-white group-hover:text-blue-300'
                                }`}>
                                {task.title}
                            </h3>
                        </div>
                    </div>
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300" onPointerDown={(e) => e.stopPropagation()}>
                        <button
                            onClick={() => handleBreakdown(task)}
                            className="p-2 text-gray-300 hover:text-purple-400 hover:bg-purple-500/20 rounded-lg transition-all duration-300 transform hover:scale-110"
                            title="AI Breakdown"
                        >
                            <HiSparkles className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => handleEdit(task)}
                            className="p-2 text-gray-300 hover:text-blue-400 hover:bg-blue-500/20 rounded-lg transition-all duration-300 transform hover:scale-110"
                            title="Edit task"
                        >
                            <HiPencil className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => handleDelete(task._id)}
                            className="p-2 text-gray-300 hover:text-red-400 hover:bg-red-500/20 rounded-lg transition-all duration-300 transform hover:scale-110"
                            title="Delete task"
                        >
                            <HiTrash className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Description */}
                {task.description && (
                    <div className="text-gray-300 text-sm mb-4 line-clamp-3 group-hover:text-gray-200 transition-colors whitespace-pre-line">
                        {task.description}
                    </div>
                )}
                {/* Helper to show subtasks visually if in description */}


                {/* Status & Priority Badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold 
                       backdrop-blur-md border bg-gradient-to-r ${getStatusColor(task.status)}`}>
                        <HiCheck className="mr-1 h-3 w-3" />
                        {task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                    </div>
                    <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold 
                       backdrop-blur-md border bg-gradient-to-r ${getPriorityColor(task.priority)}`}>
                        <span className="mr-1">{getPriorityIcon(task.priority)}</span>
                        {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </div>
                </div>

                {/* Categories */}
                {task.categories && task.categories.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                        {task.categories.map(category => (
                            <span
                                key={category}
                                onClick={(e) => { e.stopPropagation(); setCategoryFilter(category); }}
                                className="inline-flex items-center px-2.5 py-1 rounded-full text-xs 
                         backdrop-blur-md bg-gradient-to-r from-pink-500/20 to-pink-600/20 
                         border border-pink-400/30 text-pink-200 hover:border-pink-400/60 
                         transition-all duration-300 cursor-pointer hover:shadow-lg hover:shadow-pink-500/20"
                            >
                                #{category}
                            </span>
                        ))}
                    </div>
                )}

                {/* Deadline */}
                {task.deadline && (
                    <div className="pt-4 border-t border-white/10">
                        <p className="text-xs text-gray-400">
                            📅 Due: <span className="text-white font-semibold">
                                {format(new Date(task.deadline), 'MMM dd, yyyy')}
                            </span>
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default TaskItem;
