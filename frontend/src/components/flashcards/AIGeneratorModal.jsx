
import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import flashcards from '../../api/flashcards';
import toast from 'react-hot-toast';

const AIGeneratorModal = ({ isOpen, onClose, subjectId, onGenerate }) => {
    const [topic, setTopic] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleGenerate = async (e) => {
        e.preventDefault();
        if (!topic.trim()) return;

        setLoading(true);
        try {
            const res = await flashcards.generateFromTopic(topic, subjectId);
            if (res.success) {
                toast.success(`Generated ${res.count} flashcards`);
                onGenerate(res.data);
                onClose();
                setTopic('');
            }
        } catch (error) {
            toast.error('Failed to generate flashcards');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 w-full max-w-md shadow-2xl relative">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="text-center mb-6">
                    <div className="mx-auto w-12 h-12 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center mb-3">
                        <Sparkles className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">AI Magic Cards</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Enter a topic from your notes or textbook, and we'll create quiz cards for you.
                    </p>
                </div>

                <form onSubmit={handleGenerate}>
                    <div className="mb-6">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Topic
                        </label>
                        <input
                            type="text"
                            required
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-indigo-500"
                            placeholder="e.g. Photosynthesis, The French Revolution..."
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                Generating...
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-4 h-4 mr-2" />
                                Generate Cards
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AIGeneratorModal;
