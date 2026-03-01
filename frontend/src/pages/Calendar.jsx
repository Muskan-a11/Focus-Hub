import { useState, useEffect, useCallback } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';
import { tasksAPI } from '../services/api'; // Correction: imported correctly? check services/api
import subjectsApi from '../api/subjects';
import eventsApi from '../api/events';
import { generateStudyPlan } from '../utils/studyPlannerUtils';
import { HiCalendar, HiPlus, HiChevronLeft, HiChevronRight, HiClock } from 'react-icons/hi';
import toast from 'react-hot-toast';
import { initSocket } from '../services/socket';

// Initialize DnD Calendar
const DnDCalendar = withDragAndDrop(BigCalendar);

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const Calendar = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load Data
  useEffect(() => {
    fetchData();
  }, []);

  // Real-time Listeners
  useEffect(() => {
    const socket = initSocket();

    // Handlers for generic events - Tasks and Subjects could be added too but might be noisy.
    // For now, let's just listen for Custom Events updates to keep it simple.
    // Ideally we subscribe to task:update and subject:update too.

    // ... skipping complex multi-socket wiring for brevity, focusing on the main reload.
    // In a full app, we'd granularly update state.
    const handleRefresh = () => fetchData();

    socket.on('event:create', handleRefresh);
    socket.on('event:update', handleRefresh);
    socket.on('event:delete', handleRefresh);
    socket.on('task:update', handleRefresh); // Assuming tasks emit this
    socket.on('subject:update', handleRefresh);

    return () => {
      socket.off('event:create', handleRefresh);
      socket.off('event:update', handleRefresh);
      socket.off('event:delete', handleRefresh);
      socket.off('task:update', handleRefresh);
      socket.off('subject:update', handleRefresh);
    };
  }, []);

  const fetchData = async () => {
    try {
      // 1. Fetch Assignments from Backend Tasks
      const tasksRes = await tasksAPI.getAll();
      const tasks = tasksRes.data.data || [];
      const taskEvents = tasks
        .filter(t => t.deadline)
        .map(t => ({
          id: t._id,
          title: `Assignment: ${t.title}`,
          start: new Date(t.deadline),
          end: new Date(t.deadline),
          allDay: true,
          type: 'assignment',
          status: t.status,
          resource: t // Keep original object
        }));

      // 2. Fetch Subjects (Exams)
      const subRes = await subjectsApi.getAll();
      const subjects = subRes.data || [];
      const examEvents = subjects
        .filter(s => s.examDate)
        .map(s => ({
          id: s._id,
          title: `EXAM: ${s.name}`,
          start: new Date(s.examDate),
          end: new Date(s.examDate),
          allDay: true,
          type: 'exam',
          resource: s
        }));

      // 3. Fetch Custom Events
      const evtRes = await eventsApi.getAll();
      const customEvents = (evtRes.data || []).map(e => ({
        id: e._id,
        title: e.title,
        start: new Date(e.start),
        end: new Date(e.end),
        allDay: e.allDay,
        type: e.type || 'personal',
        resource: e,
        color: e.color
      }));

      // 4. Generate Study Plan (Visualization Only)
      // Note: This logic duplicates StudyPlanner.jsx slightly. Ideally moved to a common util fully.
      // We'll generate a 60-day plan.
      const plan = generateStudyPlan(subjects, 60);
      const planEvents = plan.flatMap(day => {
        const itemsBySubject = {};
        day.items.forEach(item => {
          if (!itemsBySubject[item.subjectName]) itemsBySubject[item.subjectName] = [];
          itemsBySubject[item.subjectName].push(item.topicTitle);
        });

        return Object.entries(itemsBySubject).map(([subName, topics]) => ({
          id: `study-${day.date.toISOString()}-${subName}`, // Virtual ID
          title: `Study ${subName}`,
          start: day.date,
          end: day.date,
          allDay: true,
          type: 'study',
          desc: topics.join(', ')
        }));
      });

      setEvents([...taskEvents, ...examEvents, ...customEvents, ...planEvents]);

    } catch (error) {
      console.error('Calendar fetch error:', error);
      toast.error('Failed to load calendar data');
    } finally {
      setLoading(false);
    }
  };

  const onEventDrop = useCallback(async ({ event, start, end, isAllDay }) => {
    // 1. Assignment Reschedule
    if (event.type === 'assignment') {
      try {
        const updatedTask = { ...event.resource, deadline: start };
        await tasksAPI.update(event.id, updatedTask);
        toast.success('Assignment rescheduled');
        // State updates automatically via socket, but optimistic update is nice
      } catch (err) {
        toast.error('Failed to reschedule assignment');
      }
    }
    // 2. Exam Reschedule
    else if (event.type === 'exam') {
      try {
        if (!window.confirm(`Reschedule exam to ${format(start, 'PPP')}? This will regenerate your study plan.`)) return;
        const updatedSubject = { ...event.resource, examDate: start };
        await subjectsApi.update(event.id, updatedSubject);
        toast.success('Exam rescheduled');
      } catch (err) {
        toast.error('Failed to reschedule exam');
      }
    }
    // 3. Custom Event Reschedule
    else if (['personal', 'event', 'study_session'].includes(event.type)) {
      try {
        await eventsApi.update(event.id, { start, end, allDay: isAllDay });
        toast.success('Event moved');
      } catch (err) {
        toast.error('Failed to move event');
      }
    }
    // 4. Virtual Study Block -> Cannot move directly yet (complex logic)
    else if (event.type === 'study') {
      toast.error('Study blocks are auto-generated. Change exam date or tasks to adjust.');
    }
  }, []);

  const eventStyleGetter = (event) => {
    let backgroundColor = event.color || '#3174ad';

    if (event.type === 'exam') backgroundColor = '#EF4444'; // Red
    else if (event.type === 'study') backgroundColor = '#10B981'; // Green
    else if (event.type === 'assignment') backgroundColor = '#3B82F6'; // Blue
    else if (event.type === 'personal') backgroundColor = '#8B5CF6'; // Purple

    if (event.status === 'completed') backgroundColor = '#9CA3AF'; // Gray if done

    return {
      style: {
        backgroundColor,
        borderRadius: '6px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block',
        fontSize: '0.85rem'
      }
    };
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <HiCalendar className="text-indigo-600" />
              Academic Calendar
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Drag and drop to reschedule tasks and exams.
            </p>
          </div>
          <button
            onClick={() => {
              const title = prompt('Event Title:');
              if (title) eventsApi.create({ title, start: new Date(), end: new Date(), type: 'personal' });
            }}
            className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <HiPlus className="mr-2" /> Add Event
          </button>
        </header>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 h-[800px]">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : (
            <DnDCalendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              eventPropGetter={eventStyleGetter}
              views={['month', 'week', 'day']}
              popup
              resizable
              selectable
              onEventDrop={onEventDrop}
              onSelectEvent={(e) => toast(e.title + (e.desc ? `\n${e.desc}` : ''))}
            />
          )}
        </div>

        {/* Legend */}
        <div className="flex gap-4 justify-center text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="text-gray-600 dark:text-gray-300">Exams</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-500"></span>
            <span className="text-gray-600 dark:text-gray-300">Assignments</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span className="text-gray-600 dark:text-gray-300">Study Plan</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-purple-500"></span>
            <span className="text-gray-600 dark:text-gray-300">Personal</span>
          </div>
        </div>
      </div>
      <style>{`
        .rbc-calendar { color: inherit; }
        .rbc-toolbar button { color: inherit; border-color: #374151; }
        .rbc-toolbar button:hover { background-color: rgba(243, 244, 246, 0.1); }
        .dark .rbc-off-range-bg { background-color: #1f2937; }
        .dark .rbc-today { background-color: #374151; }
        .dark .rbc-event { border: none; }
        .dark .rbc-day-bg + .rbc-day-bg { border-left: 1px solid #374151; }
        .dark .rbc-month-view, .dark .rbc-header { border-bottom: 1px solid #374151; }
        .dark .rbc-month-row + .rbc-month-row { border-top: 1px solid #374151; }
        .dark .rbc-day-slot .rbc-time-slot { border-top: 1px solid #374151; }
      `}</style>
    </div>
  );
};

export default Calendar;
