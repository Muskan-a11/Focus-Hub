import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus,
    Trash2,
    Search,
    BookOpen,
    MoreVertical,
    Play,
    RotateCcw,
    Layers,
    Sparkles
} from 'lucide-react';
import toast from 'react-hot-toast';
import flashcards from '../api/flashcards';
import subjects from '../api/subjects';
import { initSocket } from '../services/socket';
import AIGeneratorModal from '../components/flashcards/AIGeneratorModal';

const FlashcardList = () => {
    const navigate = useNavigate();
    const [cards, setCards] = useState([]);
    const [allSubjects, setAllSubjects] = useState([]);
    const [selectedSubject, setSelectedSubject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [showAIModal, setShowAIModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Form State
    const [formData, setFormData] = useState({
        front: '',
        back: '',
        subject: ''
    });

    // Real-time Listeners
    useEffect(() => {
        const socket = initSocket();

        const handleCreate = (newCard) => {
            setCards(prev => [newCard, ...prev]);
        };

        const handleUpdate = (updatedCard) => {
            setCards(prev => prev.map(c => c._id === updatedCard._id ? updatedCard : c));
        };

        const handleDelete = (cardId) => {
            setCards(prev => prev.filter(c => c._id !== cardId));
        };

        socket.on('flashcard:create', handleCreate);
        socket.on('flashcard:update', handleUpdate);
        socket.on('flashcard:delete', handleDelete);

        return () => {
            socket.off('flashcard:create', handleCreate);
            socket.off('flashcard:update', handleUpdate);
            socket.off('flashcard:delete', handleDelete);
        };
    }, []);

    useEffect(() => {
        fetchData();
    }, [selectedSubject]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [cardsData, subjectsData] = await Promise.all([
                flashcards.getAll(selectedSubject),
                subjects.getAll()
            ]);
            setCards(cardsData.data);
            setAllSubjects(subjectsData.data);
        } catch (error) {
            toast.error('Failed to load flashcards');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await flashcards.create(formData);
            if (res.success) {
                toast.success('Flashcard created');
                setCards([res.data, ...cards]);
                setShowModal(false);
                setFormData({ ...formData, front: '', back: '' });
            }
        } catch (error) {
            toast.error('Failed to create flashcard');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this card?')) return;
        try {
            await flashcards.delete(id);
            setCards(cards.filter(c => c._id !== id));
            toast.success('Deleted');
        } catch (error) {
            toast.error('Failed to delete');
        }
    };

    const filteredCards = cards.filter(card =>
        card.front.toLowerCase().includes(searchTerm.toLowerCase()) ||
        card.back.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const dueCount = cards.filter(c => new Date(c.nextReviewDate) <= new Date()).length;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center">
                        <Layers className="w-6 h-6 mr-2 text-indigo-600" />
                        Flashcards
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                        {dueCount} cards due for review today
                    </p>
                </div>

                <div className="flex items-center space-x-3">
                    <button
                        onClick={() => navigate('/flashcards/study')}
                        className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors shadow-sm"
                    >
                        <Play className="w-4 h-4 mr-2" />
                        Study Now
                    </button>
                    <button
                        onClick={() => setShowAIModal(true)}
                        className="flex items-center px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors shadow-sm"
                    >
                        <Sparkles className="w-4 h-4 mr-2" />
                        AI Generate
                    </button>
                    <button
                        onClick={() => {
                            setFormData({ front: '', back: '', subject: selectedSubject || (allSubjects[0]?._id || '') });
                            setShowModal(true);
                        }}
                        className="flex items-center px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg font-medium transition-colors"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Card
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <input
                        type="text"
                        placeholder="Search cards..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:text-white"
                    />
                </div>

                <select
                    value={selectedSubject || ''}
                    onChange={(e) => setSelectedSubject(e.target.value || null)}
                    className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:text-white max-w-xs"
                >
                    <option value="">All Subjects</option>
                    {allSubjects.map(s => (
                        <option key={s._id} value={s._id}>{s.name}</option>
                    ))}
                </select>
            </div>

            {/* Grid */}
            {loading ? (
                <div className="flex justify-center p-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            ) : filteredCards.length === 0 ? (
                <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-300 dark:border-gray-700">
                    <Layers className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">No cards found</h3>
                    <p className="text-gray-500 dark:text-gray-400">Create your first flashcard to get started.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredCards.map(card => (
                        <div key={card._id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow p-6 flex flex-col">
                            <div className="flex items-start justify-between mb-4">
                                <span
                                    className="px-2 py-1 text-xs font-medium rounded-full"
                                    style={{
                                        backgroundColor: `${card.subject?.color}20`,
                                        color: card.subject?.color || '#666'
                                    }}
                                >
                                    {card.subject?.name || 'Uncategorized'}
                                </span>
                                <div className="flex items-center space-x-2">
                                    <span className="text-xs text-gray-400" title="Next Review">
                                        {new Date(card.nextReviewDate).toLocaleDateString()}
                                    </span>
                                    <button
                                        onClick={() => handleDelete(card._id)}
                                        className="text-gray-400 hover:text-red-500"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 space-y-4">
                                <div>
                                    <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Front</h4>
                                    <p className="text-gray-800 dark:text-gray-200 text-sm font-medium line-clamp-3">{card.front}</p>
                                </div>
                                <div>
                                    <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Back</h4>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm line-clamp-3">{card.back}</p>
                                </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs text-gray-500">
                                <span>Streak: {card.repetitions}</span>
                                <span>Interval: {card.interval} days</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-lg shadow-2xl">
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">New Flashcard</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject</label>
                                    <select
                                        required
                                        value={formData.subject}
                                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-indigo-500"
                                    >
                                        <option value="">Select Subject</option>
                                        {allSubjects.map(s => (
                                            <option key={s._id} value={s._id}>{s.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Front (Question)</label>
                                    <textarea
                                        required
                                        rows="3"
                                        value={formData.front}
                                        onChange={(e) => setFormData({ ...formData, front: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-indigo-500"
                                        placeholder="What is the powerhouse of the cell?"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Back (Answer)</label>
                                    <textarea
                                        required
                                        rows="3"
                                        value={formData.back}
                                        onChange={(e) => setFormData({ ...formData, back: e.target.value })}
                                        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-indigo-500"
                                        placeholder="Mitochondria"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end space-x-3 mt-8">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-sm font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700"
                                >
                                    Create Card
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <AIGeneratorModal
                isOpen={showAIModal}
                onClose={() => setShowAIModal(false)}
                subjectId={selectedSubject || (allSubjects[0]?._id || '')}
                onGenerate={(newCards) => {
                    // Socket will likely handle this update, but we can also manually add if needed.
                    // Since socket emits "create", we might get duplicates if we add here too.
                    // But socket event comes from server. The modal calls API which calls DB which emits socket.
                    // So we should NOT add manually here if we trust socket.
                    // But waiting for socket might feel slow if latency.
                    // Let's rely on socket for now.
                }}
            />
        </div>
    );
};

export default FlashcardList;
