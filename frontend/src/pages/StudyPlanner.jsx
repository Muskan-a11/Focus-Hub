import { useEffect, useMemo, useState } from 'react'
import { format, differenceInCalendarDays } from 'date-fns'
import {
  HiCalendar,
  HiPlus,
  HiOutlineBookOpen,
  HiClipboardList,
  HiCheckCircle,
  HiLightningBolt,
  HiCollection,
  HiTrash,
  HiRefresh
} from 'react-icons/hi'
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import subjectsApi from '../api/subjects';
import { initSocket } from '../services/socket';
import ReactMarkdown from 'react-markdown';

// Helper to generate daily plan on the fly (client-side visualization)
// Ideally this logic should be robust, but for now we distribute topics evenly.
const generateStudyPlan = (subjects, days) => {
  const today = new Date();
  const plan = []; // Array of { date, items: [] }

  // Initialize days
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    plan.push({ date: d, items: [] });
  }

  // Collect all incomplete topics
  let allTopics = [];
  subjects.forEach(subject => {
    subject.chapters.forEach(chapter => {
      chapter.topics.filter(t => !t.completed).forEach(topic => {
        allTopics.push({
          topicId: topic._id || topic.id, // Support legacy id if needed
          topicTitle: topic.title,
          chapterTitle: chapter.title,
          subjectName: subject.name,
          subjectId: subject._id
        });
      });
    });
  });

  // Distribute efficiently (Round Robin)
  allTopics.forEach((topic, index) => {
    const dayIndex = index % days;
    plan[dayIndex].items.push(topic);
  });

  return plan;
};

const StudyPlanner = () => {
  const [subjects, setSubjects] = useState([]);
  const [planDays, setPlanDays] = useState(7);
  const [subjectForm, setSubjectForm] = useState({ name: '', examDate: '' });
  const [chapterForms, setChapterForms] = useState({});
  const [loading, setLoading] = useState(true);
  const [aiPlan, setAiPlan] = useState(null); // Stores markdown plan for modal view

  // Load Data
  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const res = await subjectsApi.getAll();
      if (res.success) {
        setSubjects(res.data);
      }
    } catch (error) {
      toast.error('Failed to load subjects');
    } finally {
      setLoading(false);
    }
  };

  // Real-time Listeners
  useEffect(() => {
    const socket = initSocket();

    const handleCreate = (newSubject) => {
      setSubjects(prev => [newSubject, ...prev]);
    };

    const handleUpdate = (updatedSubject) => {
      setSubjects(prev => prev.map(s => s._id === updatedSubject._id ? updatedSubject : s));
    };

    const handleDelete = (id) => {
      setSubjects(prev => prev.filter(s => s._id !== id));
    };

    socket.on('subject:create', handleCreate);
    socket.on('subject:update', handleUpdate);
    socket.on('subject:delete', handleDelete);

    return () => {
      socket.off('subject:create', handleCreate);
      socket.off('subject:update', handleUpdate);
      socket.off('subject:delete', handleDelete);
    };
  }, []);

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!subjectForm.name.trim() || !subjectForm.examDate) return;

    try {
      await subjectsApi.create({
        name: subjectForm.name.trim(),
        examDate: subjectForm.examDate,
        chapters: []
      });
      // State update handled by socket
      toast.success('Subject added');
      setSubjectForm({ name: '', examDate: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add subject');
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm('Delete subject?')) return;
    try {
      await subjectsApi.delete(id);
      toast.success('Subject deleted');
    } catch (error) {
      toast.error('Failed to delete subject');
    }
  }

  const handleUpdateSubject = async (updatedSubject) => {
    try {
      // Optimistic UI update could be done here, but we rely on socket for simplicity
      await subjectsApi.update(updatedSubject._id, updatedSubject);
    } catch (error) {
      toast.error('Failed to update subject');
      fetchSubjects(); // Revert on error
    }
  };

  const handleAddChapter = (subjectId) => {
    const form = chapterForms[subjectId] || { title: '', topicsText: '' };
    if (!form.title.trim() || !form.topicsText.trim()) return;

    const topics = form.topicsText
      .split('\n')
      .map((topic) => topic.trim())
      .filter(Boolean)
      .map((topic) => ({ title: topic, completed: false }));

    const subject = subjects.find(s => s._id === subjectId);
    if (!subject) return;

    const updatedSubject = {
      ...subject,
      chapters: [
        ...subject.chapters,
        {
          title: form.title.trim(),
          topics: topics
        }
      ]
    };

    handleUpdateSubject(updatedSubject);
    setChapterForms((prev) => ({ ...prev, [subjectId]: { title: '', topicsText: '' } }));
  }

  const toggleTopic = (subjectId, chapterId, topicId) => {
    const subject = subjects.find(s => s._id === subjectId);
    if (!subject) return;

    const updatedChapters = subject.chapters.map(ch => {
      // Checking against chapter._id (MongoDB)
      if (ch._id === chapterId) {
        return {
          ...ch,
          topics: ch.topics.map(t =>
            t._id === topicId ? { ...t, completed: !t.completed } : t
          )
        };
      }
      return ch;
    });

    handleUpdateSubject({ ...subject, chapters: updatedChapters });
  }

  const removeTopic = (subjectId, chapterId, topicId) => {
    const subject = subjects.find(s => s._id === subjectId);
    if (!subject) return;

    const updatedChapters = subject.chapters.map(ch => {
      if (ch._id === chapterId) {
        return {
          ...ch,
          topics: ch.topics.filter(t => t._id !== topicId)
        };
      }
      return ch;
    });

    handleUpdateSubject({ ...subject, chapters: updatedChapters });
  }

  const handleGenerateAIPlan = async (subjectId) => {
    const toastId = toast.loading('Generating study plan...');
    try {
      const res = await subjectsApi.generatePlan(subjectId);
      if (res.success) {
        setAiPlan(res.data);
        toast.success('Plan generated!', { id: toastId });
      }
    } catch (error) {
      toast.error('Failed to generate plan', { id: toastId });
    }
  }

  const dailyPlan = useMemo(() => {
    return generateStudyPlan(subjects, planDays)
  }, [subjects, planDays]);

  const totalTopics = subjects.reduce(
    (acc, subject) =>
      acc +
      subject.chapters.reduce((chapterAcc, chapter) => chapterAcc + chapter.topics.length, 0),
    0
  );

  const completedTopics = subjects.reduce(
    (acc, subject) =>
      acc +
      subject.chapters.reduce(
        (chapterAcc, chapter) => chapterAcc + chapter.topics.filter((t) => t.completed).length,
        0
      ),
    0
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      {/* Modal for AI Plan */}
      {aiPlan && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold dark:text-white">AI Revision Schedule</h2>
              <button onClick={() => setAiPlan(null)} className="text-gray-500 hover:text-gray-700">Close</button>
            </div>
            <div className="prose dark:prose-invert">
              <ReactMarkdown>{aiPlan}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        <header className="animate-fadeInDown">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Study Planner
              </h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">
                Organize subjects, break down chapters, and get a daily plan.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="px-4 py-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                {format(new Date(), 'PPPP')}
              </div>
              <div className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold shadow-lg shadow-blue-500/30">
                {subjects.length} Subjects
              </div>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Add Subject Card */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <HiOutlineBookOpen className="h-6 w-6 text-indigo-500" />
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Subject</h2>
                </div>
              </div>

              <form className="grid grid-cols-1 md:grid-cols-3 gap-4" onSubmit={handleAddSubject}>
                <div className="md:col-span-2">
                  <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Subject name</label>
                  <input
                    type="text"
                    value={subjectForm.name}
                    onChange={(e) => setSubjectForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Calculus II"
                    className="w-full rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-4 py-3 focus:ring-2 focus:ring-blue-500 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 dark:text-gray-400 mb-2">Exam date</label>
                  <div className="relative">
                    <HiCalendar className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      value={subjectForm.examDate}
                      onChange={(e) =>
                        setSubjectForm((prev) => ({ ...prev, examDate: e.target.value }))
                      }
                      className="w-full rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-10 py-3 focus:ring-2 focus:ring-blue-500 dark:text-white"
                      required
                    />
                  </div>
                </div>
                <div className="md:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    className="flex items-center px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
                  >
                    <HiPlus className="h-5 w-5 mr-2" />
                    Add Subject
                  </button>
                </div>
              </form>
            </div>

            <div className="space-y-4">
              {loading ? (
                <div className="text-center py-10">Loading...</div>
              ) : subjects.length === 0 ? (
                <div className="bg-white dark:bg-gray-800 border border-dashed border-gray-300 dark:border-gray-700 rounded-2xl p-8 text-center text-gray-500">
                  Add your first subject to start planning for exams.
                </div>
              ) : null}

              {subjects.map((subject) => (
                <div
                  key={subject._id}
                  className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 shadow-sm"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{subject.name}</h3>
                      <p className="text-gray-500 dark:text-gray-400">
                        Exam on {subject.examDate && !isNaN(new Date(subject.examDate)) ? format(new Date(subject.examDate), 'PPP') : 'No date set'} •{' '}
                        {subject.chapters.reduce((acc, chapter) => acc + chapter.topics.length, 0)}{' '}
                        topics
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleGenerateAIPlan(subject._id)}
                        className="text-xs flex items-center bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-3 py-1 rounded-lg hover:bg-purple-200 transition-colors"
                      >
                        <HiLightningBolt className="w-3 h-3 mr-1" />
                        AI Plan
                      </button>
                      <div className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-gray-700 text-sm text-gray-600 dark:text-gray-300">
                        {subject.examDate && !isNaN(new Date(subject.examDate)) ? `${differenceInCalendarDays(new Date(subject.examDate), new Date())} days left` : 'No date'}
                      </div>
                      <button onClick={() => handleDeleteSubject(subject._id)} className="text-gray-400 hover:text-red-500">
                        <HiTrash className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="lg:col-span-2 space-y-3">
                      {subject.chapters.length === 0 && (
                        <p className="text-sm text-gray-400">No chapters yet. Add one below.</p>
                      )}
                      {subject.chapters.map((chapter) => (
                        <div
                          key={chapter._id}
                          className="border border-gray-100 dark:border-gray-700 rounded-xl p-4 bg-gray-50 dark:bg-gray-700/30"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <HiClipboardList className="h-5 w-5 text-indigo-500" />
                              <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{chapter.title}</h4>
                            </div>
                            <span className="text-xs text-gray-500">
                              {chapter.topics.filter((t) => t.completed).length}/{chapter.topics.length}{' '}
                              done
                            </span>
                          </div>
                          <div className="space-y-2">
                            {chapter.topics.map((topic) => (
                              <div
                                key={topic._id}
                                className="flex items-center justify-between rounded-lg px-3 py-2 bg-white dark:bg-gray-700 border border-gray-100 dark:border-gray-600"
                              >
                                <div className="flex items-center gap-2">
                                  <input
                                    type="checkbox"
                                    checked={topic.completed}
                                    onChange={() => toggleTopic(subject._id, chapter._id, topic._id)}
                                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span
                                    className={`text-sm ${topic.completed ? 'text-gray-400 line-through' : 'text-gray-700 dark:text-gray-200'
                                      }`}
                                  >
                                    {topic.title}
                                  </span>
                                </div>
                                <button
                                  onClick={() => removeTopic(subject._id, chapter._id, topic._id)}
                                  className="text-xs text-gray-300 hover:text-red-500 transition-colors"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border border-gray-100 dark:border-gray-700 rounded-xl p-4 bg-gray-50 dark:bg-gray-700/30 h-fit">
                      <h4 className="text-gray-800 dark:text-white font-semibold mb-3">Add Chapter & Topics</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">Chapter title</label>
                          <input
                            type="text"
                            value={(chapterForms[subject._id]?.title) || ''}
                            onChange={(e) =>
                              setChapterForms((prev) => ({
                                ...prev,
                                [subject._id]: {
                                  ...(prev[subject._id] || { topicsText: '' }),
                                  title: e.target.value,
                                },
                              }))
                            }
                            placeholder="e.g. Derivatives"
                            className="w-full rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-2 focus:ring-2 focus:ring-blue-500 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">
                            Topics (one per line)
                          </label>
                          <textarea
                            rows={4}
                            value={(chapterForms[subject._id]?.topicsText) || ''}
                            onChange={(e) =>
                              setChapterForms((prev) => ({
                                ...prev,
                                [subject._id]: {
                                  ...(prev[subject._id] || { title: '' }),
                                  topicsText: e.target.value,
                                },
                              }))
                            }
                            placeholder="Limits\nChain Rule"
                            className="w-full rounded-lg bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-2 focus:ring-2 focus:ring-blue-500 dark:text-white"
                          />
                        </div>
                        <button
                          onClick={() => handleAddChapter(subject._id)}
                          className="w-full inline-flex items-center justify-center px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
                        >
                          <HiPlus className="h-4 w-4 mr-2" />
                          Add Chapter
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-2">
                  <HiLightningBolt className="h-5 w-5 text-yellow-500" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Overview</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900 dark:text-white">{totalTopics - completedTopics}</p>
                <p className="text-sm text-gray-500">Topics remaining</p>
                <div className="mt-4 flex gap-3">
                  <div className="flex-1 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800/30">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Done</p>
                    <p className="text-xl font-semibold text-green-600 dark:text-green-400">{completedTopics}</p>
                  </div>
                  <div className="flex-1 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/30">
                    <p className="text-sm text-gray-600 dark:text-gray-400">Subjects</p>
                    <p className="text-xl font-semibold text-blue-600 dark:text-blue-400">{subjects.length}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HiCollection className="h-5 w-5 text-purple-500" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Daily Plan</h3>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={planDays}
                    onChange={(e) => setPlanDays(Number(e.target.value))}
                    className="w-20 rounded-lg bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-3 py-1.5 text-sm dark:text-white"
                  />
                </div>

                {dailyPlan.some(d => d.items.length > 0) ? (
                  <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
                    {dailyPlan.map((day) => (
                      <div
                        key={day.date.toISOString()}
                        className="rounded-xl border border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/30 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="text-gray-900 dark:text-white font-semibold">{format(day.date, 'EEEE, MMM d')}</div>
                          <span className="text-xs text-gray-500">{day.items.length} items</span>
                        </div>
                        <div className="space-y-2">
                          {day.items.map((item, index) => (
                            <div
                              key={`${item.topicId}-${index}`}
                              className="flex items-start gap-3 rounded-lg px-3 py-2 bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700"
                            >
                              <div className="mt-1">
                                <HiCheckCircle className="h-4 w-4 text-cyan-500" />
                              </div>
                              <div>
                                <p className="text-sm text-gray-900 dark:text-white">{item.topicTitle}</p>
                                <p className="text-xs text-gray-500">
                                  {item.subjectName} • {item.chapterTitle}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Add subjects and topics to see a day-by-day plan.</p>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default StudyPlanner

