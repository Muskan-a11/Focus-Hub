import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { HiTrendingUp, HiClock, HiCalendar, HiFire } from 'react-icons/hi';
import { pomodoroAPI } from '../services/api';
import CalendarHeatmap from 'react-calendar-heatmap';
import 'react-calendar-heatmap/dist/styles.css';
import { Tooltip as ReactTooltip } from 'react-tooltip';
import { format, subDays, differenceInHours } from 'date-fns';
import { initSocket, getSocket, disconnectSocket } from '../services/socket';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#6366F1'];

const StudyStats = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    subjectTotals: [],
    heatmap: [],
    hourly: []
  });

  const { user } = useAuth();

  useEffect(() => {
    fetchAnalytics();

    // Socket Setup
    const socket = initSocket();
    if (user && socket) {
      socket.emit('join', user._id);

      socket.on('session:completed', (newSession) => {
        toast.success('Session logged! Stats updated.', { icon: '🔥' });
        updateStatsRealtime(newSession);
      });
    }

    return () => {
      if (socket) socket.off('session:completed');
    };
  }, [user]);

  const updateStatsRealtime = (session) => {
    setStats(prev => {
      // 1. Heatmap Update
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      const existingDayIndex = prev.heatmap.findIndex(h => h.date === todayStr);
      let newHeatmap = [...prev.heatmap];

      if (existingDayIndex >= 0) {
        newHeatmap[existingDayIndex].count += 1;
      } else {
        newHeatmap.push({ date: todayStr, count: 1 });
      }

      // 2. Hourly Update
      const hour = new Date(session.endTime).getHours();
      const existingHourIndex = prev.hourly.findIndex(h => h.hour === hour);
      let newHourly = [...prev.hourly];

      if (existingHourIndex >= 0) {
        newHourly[existingHourIndex].count += 1;
      } else {
        newHourly.push({ _id: hour, count: 1, hour: hour });
      }

      // 3. Subject Totals Update (Approximate for immediate feedback)
      // Note: Real aggregation usually done on backend, but we can optimistically update
      // Logic skipped to avoid complexity, polling would be safer eventually, but let's stick to these visible ones.

      return {
        ...prev,
        heatmap: newHeatmap,
        hourly: newHourly
      }
    });
  };

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const [statsRes, analyticsRes] = await Promise.all([
        pomodoroAPI.getStats({ period: '30d' }),
        pomodoroAPI.getAnalytics({ period: '365' })
      ]);

      setStats({
        subjectTotals: statsRes.data.data.subjectTotals || [],
        heatmap: analyticsRes.data.data.heatmap || [],
        hourly: analyticsRes.data.data.hourly || []
      });
    } catch (error) {
      console.error('Failed to fetch analytics', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Transform hourly data for chart (fill missing hours)
  const chartHourlyData = Array.from({ length: 24 }, (_, i) => {
    const found = stats.hourly.find(h => h.hour === i);
    return {
      hour: i,
      sessions: found ? found.count : 0,
      label: i === 0 ? '12 AM' : i === 12 ? '12 PM' : i > 12 ? `${i - 12} PM` : `${i} AM`
    };
  });

  // Calculate generic stats
  const totalSessions = stats.heatmap.reduce((acc, curr) => acc + curr.count, 0);
  const maxStreak = 0; // Placeholder for streak logic if needed

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <header>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <HiTrendingUp className="text-indigo-600" />
            Study Analytics
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Insights into your study habits and productivity.</p>
        </header>

        {/* Recommendation Card */}
        <RecommendationCard lastSession={stats.heatmap.length > 0 ? stats.heatmap[stats.heatmap.length - 1] : null} />

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                <HiFire className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Total Sessions</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalSessions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
                <HiClock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Peak Hour</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {chartHourlyData.reduce((max, curr) => curr.sessions > max.sessions ? curr : max, chartHourlyData[0]).label}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
                <HiCalendar className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Active Days (Year)</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.heatmap.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Grid Layout for Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* Heatmap */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 lg:col-span-2">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Study Consistency</h3>
            <div className="w-full overflow-x-auto">
              <div className="min-w-[800px]">
                <CalendarHeatmap
                  startDate={subDays(new Date(), 365)}
                  endDate={new Date()}
                  values={stats.heatmap}
                  classForValue={(value) => {
                    if (!value) {
                      return 'color-empty';
                    }
                    return `color-github-${Math.min(value.count, 4)}`;
                  }}
                  tooltipDataAttrs={value => {
                    return {
                      'data-tooltip-id': 'heatmap-tooltip',
                      'data-tooltip-content': value.date ? `${value.date}: ${value.count} sessions` : 'No sessions',
                    };
                  }}
                  showWeekdayLabels={true}
                />
                <ReactTooltip id="heatmap-tooltip" />
              </div>
            </div>
            {/* Legend for Heatmap */}
            <div className="mt-4 flex items-center justify-end text-xs text-gray-500 gap-2">
              <span>Less</span>
              <div className="w-3 h-3 bg-[#ebedf0] dark:bg-gray-700 rounded-sm"></div>
              <div className="w-3 h-3 bg-[#9be9a8] rounded-sm"></div>
              <div className="w-3 h-3 bg-[#40c463] rounded-sm"></div>
              <div className="w-3 h-3 bg-[#30a14e] rounded-sm"></div>
              <div className="w-3 h-3 bg-[#216e39] rounded-sm"></div>
              <span>More</span>
            </div>
          </div>

          {/* Hourly Distribution Bar Chart */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Productivity by Hour</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartHourlyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.3} />
                  <XAxis
                    dataKey="label"
                    interval={3}
                    tick={{ fontSize: 12, fill: '#9CA3AF' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: '#9CA3AF' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    cursor={{ fill: 'rgba(99, 102, 241, 0.1)' }}
                  />
                  <Bar dataKey="sessions" fill="#6366F1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Subject Distribution Pie Chart */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">Time per Subject (Last 30 Days)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.subjectTotals}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="totalDuration"
                    nameKey="subject"
                  >
                    {stats.subjectTotals.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => `${(value / 3600).toFixed(1)} hrs`}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </div>

      <style>{`
        .react-calendar-heatmap rect { rx: 3px; }
        .react-calendar-heatmap text { font-size: 8px; fill: #9CA3AF; }
        .color-empty { fill: #ebedf0; }
        .dark .color-empty { fill: #374151; }
        .color-github-1 { fill: #9be9a8; }
        .color-github-2 { fill: #40c463; }
        .color-github-3 { fill: #30a14e; }
        .color-github-4 { fill: #216e39; }
      `}</style>
    </div>
  );
};

const RecommendationCard = ({ lastSession }) => {
  const today = new Date();
  // Simple logic: if last session was NOT today, suggest study
  const lastDate = lastSession ? new Date(lastSession.date) : subDays(today, 2);
  const diffHours = differenceInHours(today, lastDate);

  // If studied today (diff < 24 but strictly date check is better)
  const studiedToday = lastSession && lastSession.date === format(today, 'yyyy-MM-dd');

  if (studiedToday) return null; // No nag if already studied

  return (
    <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 shadow-lg text-white flex items-center justify-between">
      <div>
        <h3 className="font-bold text-lg flex items-center gap-2"><HiFire className="text-yellow-300" /> Keep the streak alive!</h3>
        <p className="text-indigo-100 mt-1">You haven't logged a study session today. Try a quick 25-minute focus.</p>
      </div>
      <a href="/focus" className="bg-white text-indigo-600 px-4 py-2 rounded-lg font-bold hover:bg-indigo-50 transition-colors">Start Focus</a>
    </div>
  )
}

export default StudyStats;
