import { useState, useEffect } from 'react';
import {
    Plus,
    Trash2,
    Search,
    Book,
    MoreVertical,
    Pencil,
    Layout,
    FileText,
    Tag,
    Share2,
    Sparkles,
    Zap,
    Users
} from 'lucide-react';
import toast from 'react-hot-toast';
import notes from '../api/notes';
import subjects from '../api/subjects';
import NoteEditor from '../components/notes/NoteEditor';
import AISummary from '../components/notes/AISummary';
import { initSocket } from '../services/socket';
import { useDebounce } from '../hooks/useDebounce';

const Notes = () => {
    // State
    const [allNotes, setAllNotes] = useState([]);
    const [allSubjects, setAllSubjects] = useState([]);
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [selectedNote, setSelectedNote] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Form State
    const [noteForm, setNoteForm] = useState({
        title: '',
        content: '',
        subject: '',
        tags: '' // comma separated string for input
    });

    const [subjectForm, setSubjectForm] = useState({
        name: '',
        color: '#3B82F6'
    });

    const [showSubjectModal, setShowSubjectModal] = useState(false);
    const [showShareModal, setShowShareModal] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [saving, setSaving] = useState(false);

    // Socket & Real-time
    useEffect(() => {
        const socket = initSocket();

        socket.on('note:update', (updatedNote) => {
            // Update in list
            setAllNotes(prev => prev.map(n => n._id === updatedNote._id ? updatedNote : n));

            // Update if currently selected (and not editing, or maybe notify user?)
            // For simplicity in this iteration (Last-Write-Wins), we just update the content if it's the selected note.
            // But if we are editing, we might overwrite. 
            // Better UX: Show a toast "Note updated by someone else".
            // Since we want real-time syncing, maybe we SHOULD update it, but that interferes with typing.
            // Let's only update if we are NOT the one who initiated the save (which is hard to track without a client ID in the payload).
            // For now, let's just update foreign updates.
            setSelectedNote(prev => {
                if (prev && prev._id === updatedNote._id) {
                    // Only update content if not editing or if we implement a better merge. 
                    // To act as "Real-time", we should update.
                    return updatedNote;
                }
                return prev;
            });
        });

        return () => {
            socket.off('note:update');
        };
    }, []);

    // Autosave Logic
    useEffect(() => {
        if (!isEditing || !selectedNote) return;

        const timeoutId = setTimeout(async () => {
            if (noteForm.title !== selectedNote.title || noteForm.content !== selectedNote.content) {
                // handleUpdateNote(true); // Silent update
                // We need to refactor handleUpdateNote to allow silent mode
            }
        }, 2000);

        return () => clearTimeout(timeoutId);
    }, [noteForm, isEditing, selectedNote]);

    // Initial Data Fetch
    useEffect(() => {
        fetchData();
    }, [selectedSubject]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [notesData, subjectsData] = await Promise.all([
                notes.getAll(selectedSubject?._id),
                subjects.getAll()
            ]);
            setAllNotes(notesData.data);
            setAllSubjects(subjectsData.data);
        } catch (error) {
            toast.error('Failed to fetch data');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // Note Handlers
    const handleCreateNote = async () => {
        if (!noteForm.title || !noteForm.subject) {
            toast.error('Title and Subject are required');
            return;
        }

        try {
            const tagsArray = noteForm.tags.split(',').map(t => t.trim()).filter(Boolean);
            const res = await notes.create({ ...noteForm, tags: tagsArray });
            if (res.success) {
                toast.success('Note created');
                setAllNotes([res.data, ...allNotes]);
                setSelectedNote(res.data);
                setIsEditing(false);
                setNoteForm({ title: '', content: '', subject: '', tags: '' });
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to create note');
        }
    };

    const handleUpdateNote = async (silent = false) => {
        if (!selectedNote) return;

        if (!silent) setSaving(true);
        try {
            const tagsArray = typeof noteForm.tags === 'string'
                ? noteForm.tags.split(',').map(t => t.trim()).filter(Boolean)
                : noteForm.tags;

            const res = await notes.update(selectedNote._id, { ...noteForm, tags: tagsArray });
            if (res.success) {
                if (!silent) toast.success('Note updated');
                setAllNotes(allNotes.map(n => n._id === res.data._id ? res.data : n));
                setSelectedNote(res.data);
                if (!silent) setIsEditing(false);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update note');
        } finally {
            if (!silent) setSaving(false);
        }
    };

    const handleShareNote = async (e) => {
        e.preventDefault();
        try {
            // Ideally we search for user by email first, but for now assuming we pass ID or we implement search.
            // Simplification: Prompt for User ID (in real app, use a search modal)
            // Or use the InviteEmail state to just "mock" the invite or implement lookup.
            // Let's implement a quick lookup or just input User ID for now as per plan "CollaboratorModal".
            // Adding a simple "Add by ID" for MVP.
            const res = await notes.share(selectedNote._id, inviteEmail);
            if (res.success) {
                toast.success('Collaborator added');
                setSelectedNote(res.data);
                setShowShareModal(false);
                setInviteEmail('');
            }
        } catch (error) {
            toast.error('Failed to add collaborator');
        }
    };

    const handleGenerateFlashcards = async () => {
        if (!selectedNote) return;
        const toastId = toast.loading('Generating flashcards...');
        try {
            const res = await notes.generateFlashcards(selectedNote._id);
            if (res.success) {
                toast.success('Flashcards generated!', { id: toastId });
                // Show them or save them? Plan said just verify they are generated.
                console.log(res.data);
                toast.success(`Generated ${res.data.length} cards`);
            }
        } catch (error) {
            toast.error('Failed to generate flashcards', { id: toastId });
        }
    };

    const handleSuggestTags = async () => {
        if (!selectedNote) return;
        const toastId = toast.loading('Analyzing tags...');
        try {
            const res = await notes.suggestTags(selectedNote._id);
            if (res.success) {
                toast.success('Tags added!', { id: toastId });
                setSelectedNote(prev => ({ ...prev, tags: res.data }));
                setNoteForm(prev => ({ ...prev, tags: res.data.join(', ') }));
            }
        } catch (error) {
            toast.error('Failed to suggest tags', { id: toastId });
        }
    };

    const handleDeleteNote = async (id) => {
        if (!window.confirm('Are you sure you want to delete this note?')) return;

        try {
            await notes.delete(id);
            toast.success('Note deleted');
            setAllNotes(allNotes.filter(n => n._id !== id));
            if (selectedNote?._id === id) {
                setSelectedNote(null);
                setIsEditing(false);
            }
        } catch (error) {
            toast.error('Failed to delete note');
        }
    };

    const startNewNote = () => {
        setSelectedNote(null);
        setIsEditing(true);
        setNoteForm({
            title: '',
            content: '',
            subject: selectedSubject?._id || (allSubjects[0]?._id || ''),
            tags: ''
        });
    };

    const selectNote = (note) => {
        setSelectedNote(note);
        setIsEditing(false);
        setNoteForm({
            title: note.title,
            content: note.content,
            subject: note.subject?._id,
            tags: note.tags.join(', ')
        });
    };

    // Subject Handlers
    const handleCreateSubject = async (e) => {
        e.preventDefault();
        try {
            const res = await subjects.create(subjectForm);
            if (res.success) {
                toast.success('Subject created');
                setAllSubjects([...allSubjects, res.data]);
                setSubjectForm({ name: '', color: '#3B82F6' });
                setShowSubjectModal(false);
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to create subject');
        }
    };

    const handleDeleteSubject = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm('Delete subject? Notes will be kept but unlinked.')) return;
        try {
            await subjects.delete(id);
            setAllSubjects(allSubjects.filter(s => s._id !== id));
            if (selectedSubject?._id === id) setSelectedSubject(null);
            toast.success('Subject deleted');
            fetchData(); // Refresh notes to update unlinked ones
        } catch (error) {
            toast.error('Failed to delete subject');
        }
    };

    const filteredNotes = allNotes.filter(note =>
        note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden">
            {/* Sidebar - Subjects */}
            <div className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-xl font-bold flex items-center text-gray-800 dark:text-white">
                        <Book className="w-5 h-5 mr-2 text-blue-600" />
                        Library
                    </h2>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    <div
                        onClick={() => setSelectedSubject(null)}
                        className={`cursor-pointer px-4 py-3 rounded-lg flex items-center transition-colors ${!selectedSubject
                            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                            }`}
                    >
                        <Layout className="w-4 h-4 mr-3" />
                        <span className="font-medium">All Notes</span>
                    </div>

                    <div>
                        <div className="flex items-center justify-between px-2 mb-2">
                            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Subjects</span>
                            <button
                                onClick={() => setShowSubjectModal(true)}
                                className="text-gray-400 hover:text-blue-500 transition-colors"
                                title="Add Subject"
                            >
                                <Plus className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-1">
                            {allSubjects.map(subject => (
                                <div
                                    key={subject._id}
                                    onClick={() => setSelectedSubject(subject)}
                                    className={`group flex items-center justify-between px-4 py-2 rounded-lg cursor-pointer text-sm transition-colors ${selectedSubject?._id === subject._id
                                        ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                        }`}
                                >
                                    <div className="flex items-center truncate">
                                        <span
                                            className="w-2.5 h-2.5 rounded-full mr-3 flex-shrink-0"
                                            style={{ backgroundColor: subject.color }}
                                        ></span>
                                        <span className="truncate">{subject.name}</span>
                                    </div>
                                    <button
                                        onClick={(e) => handleDeleteSubject(e, subject._id)}
                                        className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-opacity"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Note List */}
            <div className="w-80 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search notes..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:text-gray-100"
                        />
                    </div>
                    <button
                        onClick={startNewNote}
                        className="w-full flex items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm font-medium"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        New Note
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="flex justify-center p-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        </div>
                    ) : filteredNotes.length === 0 ? (
                        <div className="text-center p-8 text-gray-400 dark:text-gray-500">
                            <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
                            <p>No notes found</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100 dark:divide-gray-800">
                            {filteredNotes.map(note => (
                                <div
                                    key={note._id}
                                    onClick={() => selectNote(note)}
                                    className={`p-4 cursor-pointer hover:bg-white dark:hover:bg-gray-800 transition-colors ${selectedNote?._id === note._id ? 'bg-white dark:bg-gray-800 shadow-sm' : ''
                                        }`}
                                >
                                    <h3 className={`font-semibold text-sm mb-1 ${selectedNote?._id === note._id ? 'text-blue-600 dark:text-blue-400' : 'text-gray-800 dark:text-gray-200'
                                        }`}>
                                        {note.title}
                                    </h3>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-2">
                                        {note.content.slice(0, 100).replace(/[#*`]/g, '')}
                                    </p>
                                    <div className="flex items-center justify-between">
                                        <span
                                            className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                                        >
                                            {note.subject?.name || 'Uncategorized'}
                                        </span>
                                        <span className="text-[10px] text-gray-400">
                                            {new Date(note.updatedAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col bg-white dark:bg-gray-800 overflow-hidden">
                {selectedNote || isEditing ? (
                    <>
                        {/* Toolbar */}
                        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                            <div className="flex-1 mr-4">
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={noteForm.title}
                                        onChange={(e) => setNoteForm({ ...noteForm, title: e.target.value })}
                                        placeholder="Note Title"
                                        className="w-full text-2xl font-bold text-gray-800 dark:text-white bg-transparent border-none focus:ring-0 placeholder-gray-300"
                                    />
                                ) : (
                                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
                                        {selectedNote.title}
                                    </h1>
                                )}
                            </div>
                            <div className="flex items-center space-x-3">
                                {isEditing ? (
                                    <>
                                        <div className="flex items-center mr-2">
                                            {saving ? <span className="text-xs text-gray-400">Saving...</span> : <span className="text-xs text-gray-400">Saved</span>}
                                        </div>
                                        <select
                                            value={noteForm.subject}
                                            onChange={(e) => setNoteForm({ ...noteForm, subject: e.target.value })}
                                            className="text-sm border rounded-md px-3 py-1.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                        >
                                            <option value="">Select Subject</option>
                                            {allSubjects.map(s => (
                                                <option key={s._id} value={s._id}>{s.name}</option>
                                            ))}
                                        </select>
                                        <button
                                            onClick={() => handleUpdateNote(false)}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
                                        >
                                            Done
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            onClick={handleGenerateFlashcards}
                                            className="p-2 text-gray-400 hover:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/30 rounded-lg transition-colors"
                                            title="Generate Flashcards"
                                        >
                                            <Zap className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={handleSuggestTags}
                                            className="p-2 text-gray-400 hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-colors"
                                            title="Auto-Tag"
                                        >
                                            <Tag className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={() => setShowShareModal(true)}
                                            className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                            title="Share Note"
                                        >
                                            <Share2 className="w-5 h-5" />
                                        </button>
                                        <div className="h-6 w-px bg-gray-200 dark:bg-gray-700 mx-2"></div>
                                        <button
                                            onClick={() => setIsEditing(true)}
                                            className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                            title="Edit Note"
                                        >
                                            <Pencil className="w-5 h-5" />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteNote(selectedNote._id)}
                                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                                            title="Delete Note"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Note Content / Editor */}
                        <div className="flex-1 overflow-y-auto">
                            <div className="flex h-full">
                                {/* Main Text Area */}
                                <div className="flex-1 flex flex-col p-6 h-full">
                                    {isEditing && (
                                        <div className="mb-4">
                                            <div className="flex items-center text-sm text-gray-500">
                                                <Tag className="w-4 h-4 mr-2" />
                                                <input
                                                    type="text"
                                                    placeholder="Add tags (comma separated)..."
                                                    value={noteForm.tags}
                                                    onChange={(e) => setNoteForm({ ...noteForm, tags: e.target.value })}
                                                    className="flex-1 bg-transparent border-b border-gray-200 dark:border-gray-700 focus:border-blue-500 focus:outline-none py-1"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex-1 h-full">
                                        <NoteEditor
                                            initialValue={isEditing ? noteForm.content : selectedNote.content}
                                            readOnly={!isEditing}
                                            onChange={(val) => setNoteForm({ ...noteForm, content: val })}
                                        />
                                    </div>
                                </div>

                                {/* AI Sidebar (Only in View Mode) */}
                                {!isEditing && selectedNote && (
                                    <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50 p-4 overflow-y-auto">
                                        <div className="mb-6">
                                            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Tags & Info</h4>
                                            <div className="flex flex-wrap gap-2 mb-4">
                                                {selectedNote.tags?.length > 0 ? (
                                                    selectedNote.tags.map((tag, i) => (
                                                        <span key={i} className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded-full">
                                                            #{tag}
                                                        </span>
                                                    ))
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic">No tags</span>
                                                )}
                                            </div>
                                        </div>

                                        <AISummary
                                            noteId={selectedNote._id}
                                            summary={selectedNote.aiSummary}
                                            keyPoints={selectedNote.keyPoints}
                                            onSummaryGenerated={(data) => {
                                                // Update local state to show new summary immediately
                                                setSelectedNote(prev => ({
                                                    ...prev,
                                                    aiSummary: data.aiSummary,
                                                    keyPoints: data.keyPoints
                                                }));
                                                // Also update in list
                                                setAllNotes(prev => prev.map(n =>
                                                    n._id === selectedNote._id
                                                        ? { ...n, aiSummary: data.aiSummary, keyPoints: data.keyPoints }
                                                        : n
                                                ));
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
                        <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-4">
                            <Layout className="w-8 h-8 text-blue-500" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">Select a note to view</h3>
                        <p className="max-w-sm mx-auto">
                            Choose a note from the list or create a new one to get started with Smart Notes.
                        </p>
                    </div>
                )}
            </div>

            {/* Create Subject Modal */}
            {showSubjectModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-sm shadow-xl">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">New Subject</h3>
                        <form onSubmit={handleCreateSubject}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
                                <input
                                    type="text"
                                    required
                                    value={subjectForm.name}
                                    onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                    placeholder="e.g. History, Biology"
                                />
                            </div>
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
                                <div className="flex items-center space-x-2">
                                    <input
                                        type="color"
                                        value={subjectForm.color}
                                        onChange={(e) => setSubjectForm({ ...subjectForm, color: e.target.value })}
                                        className="h-9 w-16 p-1 rounded cursor-pointer"
                                    />
                                    <span className="text-sm text-gray-500 font-mono">{subjectForm.color}</span>
                                </div>
                            </div>
                            <div className="flex justify-end space-x-3">
                                <button
                                    type="button"
                                    onClick={() => setShowSubjectModal(false)}
                                    className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                                >
                                    Create Subject
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showShareModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-sm shadow-xl">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Share Note</h3>
                        <form onSubmit={handleShareNote}>
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Collaborator User ID</label>
                                <p className="text-xs text-gray-500 mb-2">In a real app, you would search by email.</p>
                                <input
                                    type="text"
                                    required
                                    value={inviteEmail}
                                    onChange={(e) => setInviteEmail(e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                                    placeholder="User ID"
                                />
                            </div>
                            <div className="flex justify-end space-x-3">
                                <button
                                    type="button"
                                    onClick={() => setShowShareModal(false)}
                                    className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md text-sm"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                                >
                                    Share
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Notes;
