import { useState } from 'react';
import { Loader2, Sparkles, Brain } from 'lucide-react';
import notes from '../../api/notes';
import toast from 'react-hot-toast';

const AISummary = ({ noteId, summary, keyPoints, onSummaryGenerated }) => {
    const [loading, setLoading] = useState(false);

    const handleGenerateSummary = async () => {
        setLoading(true);
        try {
            const response = await notes.generateSummary(noteId);
            if (response.success) {
                toast.success('AI Summary Generated!');
                onSummaryGenerated(response.data);
            }
        } catch (error) {
            console.error('Failed to generate summary:', error);
            toast.error(error.response?.data?.message || 'Failed to generate summary');
        } finally {
            setLoading(false);
        }
    };

    if (!summary && !keyPoints?.length && !loading) {
        return (
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg p-6 text-center border border-purple-100 dark:border-purple-800/50">
                <Brain className="w-12 h-12 mx-auto text-purple-500 mb-3" />
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-2">
                    AI Smart Analysis
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Generate a concise summary and extract key points from your note using AI.
                </p>
                <button
                    onClick={handleGenerateSummary}
                    className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white text-sm font-medium rounded-md shadow-sm transition-all duration-200"
                >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Summary
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="px-4 py-3 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border-b border-purple-100 dark:border-purple-800/50 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                        <h3 className="font-semibold text-gray-800 dark:text-gray-100">AI Summary</h3>
                    </div>
                    <button
                        onClick={handleGenerateSummary}
                        disabled={loading}
                        className="text-xs text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium disabled:opacity-50"
                    >
                        {loading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            'Regenerate'
                        )}
                    </button>
                </div>

                <div className="p-4">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-8 space-y-3">
                            <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                            <p className="text-sm text-gray-500 animate-pulse">Analyzing your note...</p>
                        </div>
                    ) : (
                        <div className="prose dark:prose-invert prose-sm max-w-none">
                            <p className="text-gray-700 dark:text-gray-300 calling-out">
                                {summary || 'No summary available.'}
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {(keyPoints?.length > 0 || loading) && (
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                        <h3 className="font-semibold text-gray-800 dark:text-gray-100 flex items-center">
                            <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>
                            Key Points
                        </h3>
                    </div>
                    <div className="p-4">
                        {loading ? (
                            <div className="space-y-2">
                                {[1, 2, 3].map((i) => (
                                    <div key={i} className="h-4 bg-gray-100 dark:bg-gray-700 rounded animate-pulse w-3/4"></div>
                                ))}
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {keyPoints.map((point, index) => (
                                    <li key={index} className="flex items-start text-sm text-gray-700 dark:text-gray-300">
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400 mt-1.5 mr-2 flex-shrink-0"></span>
                                        {point}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AISummary;
