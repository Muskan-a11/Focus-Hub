import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft,
    RotateCw,
    CheckCircle,
    Clock,
    ThumbsUp,
    Award
} from 'lucide-react';
import toast from 'react-hot-toast';
import flashcards from '../api/flashcards';
import { motion, AnimatePresence } from 'framer-motion';

const StudySession = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const subjectId = searchParams.get('subject');

    const [cards, setCards] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [loading, setLoading] = useState(true);
    const [sessionStats, setSessionStats] = useState({ reviewed: 0 });
    const [sessionComplete, setSessionComplete] = useState(false);

    useEffect(() => {
        fetchDueCards();
    }, []);

    const fetchDueCards = async () => {
        try {
            const res = await flashcards.getDue(subjectId);
            if (res.success) {
                setCards(res.data);
            }
        } catch (error) {
            toast.error('Failed to load study session');
        } finally {
            setLoading(false);
        }
    };

    const handleRate = async (quality) => {
        const currentCard = cards[currentIndex];
        try {
            await flashcards.review(currentCard._id, quality);
            setSessionStats(prev => ({ ...prev, reviewed: prev.reviewed + 1 }));

            if (currentIndex < cards.length - 1) {
                setIsFlipped(false);
                setTimeout(() => setCurrentIndex(prev => prev + 1), 150);
            } else {
                setSessionComplete(true);
            }
        } catch (error) {
            toast.error('Failed to save progress');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    if (sessionComplete) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
                <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
                    <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Award className="w-10 h-10 text-green-600 dark:text-green-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Session Complete!</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-8">
                        You practiced {sessionStats.reviewed} cards today. Great job keeping up with your streak!
                    </p>

                    <div className="space-y-3">
                        <button
                            onClick={() => navigate('/flashcards')}
                            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium transition-colors"
                        >
                            Back to Flashcards
                        </button>
                        <button
                            onClick={() => window.location.reload()}
                            className="w-full py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-xl font-medium transition-colors"
                        >
                            Study Again
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (cards.length === 0) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
                <div className="text-center max-w-md">
                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">All Caught Up!</h2>
                    <p className="text-gray-600 dark:text-gray-400 mb-6">
                        No cards are due for review right now. Determine to learn new things or come back later!
                    </p>
                    <button
                        onClick={() => navigate('/flashcards')}
                        className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const currentCard = cards[currentIndex];

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 flex items-center justify-between bg-white dark:bg-gray-800 shadow-sm z-10">
                <button
                    onClick={() => navigate('/flashcards')}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-600 dark:text-gray-300"
                >
                    <ArrowLeft className="w-6 h-6" />
                </button>

                <div className="flex flex-col items-center">
                    <span className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
                        {currentCard.subject?.name}
                    </span>
                    <div className="w-32 h-1 bg-gray-200 dark:bg-gray-700 rounded-full mt-1 overflow-hidden">
                        <div
                            className="h-full bg-indigo-500 transition-all duration-300"
                            style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
                        ></div>
                    </div>
                </div>

                <div className="text-sm font-medium text-gray-600 dark:text-gray-300">
                    {currentIndex + 1} / {cards.length}
                </div>
            </div>

            {/* Main Study Area */}
            <div className="flex-1 flex flex-col items-center justify-center p-6 pb-24">
                <div className="w-full max-w-2xl perspective-1000">
                    <motion.div
                        className="relative w-full aspect-[3/2] cursor-pointer"
                        initial={false}
                        animate={{ rotateY: isFlipped ? 180 : 0 }}
                        transition={{ duration: 0.6, type: 'spring', stiffness: 260, damping: 20 }}
                        style={{ transformStyle: 'preserve-3d' }}
                        onClick={() => !isFlipped && setIsFlipped(true)}
                    >
                        {/* Front */}
                        <div className="absolute inset-0 w-full h-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 flex flex-col items-center justify-center backface-hidden border-2 border-transparent hover:border-indigo-100 dark:hover:border-indigo-900 transition-colors">
                            <span className="absolute top-6 left-6 text-xs font-bold text-gray-400 uppercase tracking-wider">Question</span>
                            <p className="text-2xl md:text-3xl font-medium text-center text-gray-800 dark:text-gray-100">
                                {currentCard.front}
                            </p>
                            <div className="absolute bottom-6 text-gray-400 text-sm animate-bounce">
                                Click to flip
                            </div>
                        </div>

                        {/* Back */}
                        <div
                            className="absolute inset-0 w-full h-full bg-indigo-50 dark:bg-gray-800 rounded-2xl shadow-xl p-8 flex flex-col items-center justify-center backface-hidden border-2 border-indigo-200 dark:border-indigo-900"
                            style={{ transform: 'rotateY(180deg)' }}
                        >
                            <span className="absolute top-6 left-6 text-xs font-bold text-indigo-400 uppercase tracking-wider">Answer</span>
                            <p className="text-2xl md:text-3xl font-medium text-center text-gray-800 dark:text-gray-100">
                                {currentCard.back}
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* Controls */}
            <AnimatePresence>
                {isFlipped && (
                    <motion.div
                        initial={{ y: 100, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 100, opacity: 0 }}
                        className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-6 z-20"
                    >
                        <div className="max-w-2xl mx-auto flex justify-between gap-4">
                            <button
                                onClick={() => handleRate(1)}
                                className="flex-1 py-3 px-2 rounded-xl border-2 border-red-100 bg-red-50 hover:bg-red-100 text-red-700 font-semibold transition-colors flex flex-col items-center"
                            >
                                <span>Again</span>
                                <span className="text-xs font-normal opacity-70 mt-1">&lt; 1min</span>
                            </button>

                            <button
                                onClick={() => handleRate(3)}
                                className="flex-1 py-3 px-2 rounded-xl border-2 border-yellow-100 bg-yellow-50 hover:bg-yellow-100 text-yellow-700 font-semibold transition-colors flex flex-col items-center"
                            >
                                <span>Hard</span>
                                <span className="text-xs font-normal opacity-70 mt-1">2 days</span>
                            </button>

                            <button
                                onClick={() => handleRate(4)}
                                className="flex-1 py-3 px-2 rounded-xl border-2 border-blue-100 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition-colors flex flex-col items-center"
                            >
                                <span>Good</span>
                                <span className="text-xs font-normal opacity-70 mt-1">4 days</span>
                            </button>

                            <button
                                onClick={() => handleRate(5)}
                                className="flex-1 py-3 px-2 rounded-xl border-2 border-green-100 bg-green-50 hover:bg-green-100 text-green-700 font-semibold transition-colors flex flex-col items-center"
                            >
                                <span>Easy</span>
                                <span className="text-xs font-normal opacity-70 mt-1">7 days</span>
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default StudySession;
