import { useState, useRef, useEffect } from 'react';
import { HiSparkles, HiChat, HiQuestionMarkCircle, HiCalendar, HiPaperAirplane, HiMicrophone, HiVolumeUp, HiStop } from 'react-icons/hi';
import ReactMarkdown from 'react-markdown';
import aiAPI from '../api/ai';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

const AITutor = () => {
    const [mode, setMode] = useState('chat'); // chat, explain, quiz, plan
    const [messages, setMessages] = useState([
        { role: 'assistant', content: 'Hi! I am your AI Study Buddy. How can I help you today?', type: 'text' }
    ]);
    const [inputObj, setInputObj] = useState({
        text: '',
        date: ''
    });
    const [loading, setLoading] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const messagesEndRef = useRef(null);
    const recognitionRef = useRef(null);

    // Initialize Speech Recognition
    useEffect(() => {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = false;
            recognitionRef.current.lang = 'en-US';

            recognitionRef.current.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                setInputObj(prev => ({ ...prev, text: transcript }));
                setIsListening(false);
            };

            recognitionRef.current.onerror = (event) => {
                console.error('Speech recognition error', event.error);
                setIsListening(false);
                toast.error('Voice input failed');
            };

            recognitionRef.current.onend = () => {
                setIsListening(false);
            };
        }
    }, []);

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
        } else {
            setInputObj(prev => ({ ...prev, text: '' }));
            recognitionRef.current?.start();
            setIsListening(true);
        }
    };

    const speakText = (text) => {
        if ('speechSynthesis' in window) {
            if (isSpeaking) {
                window.speechSynthesis.cancel();
                setIsSpeaking(false);
                return;
            }
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.onend = () => setIsSpeaking(false);
            window.speechSynthesis.speak(utterance);
            setIsSpeaking(true);
        } else {
            toast.error("Text-to-speech not supported");
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!inputObj.text.trim()) return;

        const userMsg = { role: 'user', content: inputObj.text, type: 'text' };

        // Optimistic update
        const newHistory = [...messages, userMsg];
        setMessages(newHistory);
        setLoading(true);
        setInputObj({ text: '', date: '' }); // Clear input immediately

        try {
            let response;
            let aiContent;
            let aiType = 'text';
            let extraData = null;

            if (mode === 'chat') {
                // Send history for context
                // Filter out non-text/quiz types if needed, simple mapping for now
                const historyForAI = newHistory.map(m => ({
                    role: m.role,
                    content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content)
                }));
                const res = await aiAPI.chat(historyForAI);
                aiContent = res.data.data;
            } else if (mode === 'explain') {
                const res = await aiAPI.explain(userMsg.content);
                aiContent = res.data.data;
            } else if (mode === 'quiz') {
                const res = await aiAPI.generateQuiz(userMsg.content);
                aiContent = "Here's a quick quiz for you!";
                aiType = 'quiz';
                extraData = res.data.data;
            } else if (mode === 'plan') {
                if (!inputObj.date) {
                    toast.error('Please select an exam date');
                    setLoading(false);
                    return;
                }
                const res = await aiAPI.createPlan(userMsg.content, inputObj.date);
                aiContent = res.data.data;
            }

            setMessages(prev => [...prev, {
                role: 'assistant',
                content: aiContent,
                type: aiType,
                data: extraData
            }]);

        } catch (error) {
            console.error('AI Step Error:', error);
            if (error.response) {
                console.error('Error Details:', error.response.data);
                toast.error(`AI Request failed: ${error.response.data.message || 'Server error'}`);
            } else {
                toast.error('AI Request failed: Network error');
            }
            setMessages(prev => [...prev, {
                role: 'assistant',
                content: error.response?.data?.message || "Sorry, I had trouble processing that. Please try again.",
                type: 'text'
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
            {/* Header */}
            <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 p-4">
                <div className="max-w-5xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                            <HiSparkles className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white">AI Study Buddy</h1>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Your 24/7 personal tutor</p>
                        </div>
                    </div>

                    {/* Mode Select */}
                    <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1 overflow-x-auto">
                        <button
                            onClick={() => setMode('chat')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'chat' ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            <HiChat className="w-4 h-4" /> Chat
                        </button>
                        <button
                            onClick={() => setMode('explain')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'explain' ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            <HiSparkles className="w-4 h-4" /> Explain
                        </button>
                        <button
                            onClick={() => setMode('quiz')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'quiz' ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            <HiQuestionMarkCircle className="w-4 h-4" /> Quiz
                        </button>
                        <button
                            onClick={() => setMode('plan')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'plan' ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
                        >
                            <HiCalendar className="w-4 h-4" /> Plan
                        </button>
                    </div>
                </div>
            </header>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="max-w-3xl mx-auto space-y-6">
                    {messages.map((msg, idx) => (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            key={idx}
                            className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                        >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-gray-200 dark:bg-gray-700' : 'bg-indigo-100 dark:bg-indigo-900/30'}`}>
                                {msg.role === 'user' ? '👤' : '🤖'}
                            </div>

                            <div className={`max-w-[80%] space-y-2`}>
                                <div className={`p-4 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-tl-none shadow-sm text-gray-800 dark:text-gray-200'}`}>
                                    {msg.type === 'text' && (
                                        <div className="prose dark:prose-invert max-w-none text-sm">
                                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                                        </div>
                                    )}

                                    {msg.type === 'quiz' && (
                                        <div className="space-y-4">
                                            <p className="font-medium text-indigo-600 dark:text-indigo-400 mb-2">{msg.content}</p>
                                            {msg.data && msg.data.map((q, qIdx) => (
                                                <QuizItem key={qIdx} question={q} index={qIdx} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                                {msg.role === 'assistant' && msg.type === 'text' && (
                                    <div className="flex gap-2 justify-start px-2">
                                        <button
                                            onClick={() => speakText(msg.content)}
                                            className="text-gray-400 hover:text-indigo-500 transition-colors"
                                            title="Read Aloud"
                                        >
                                            <HiVolumeUp className="w-4 h-4" />
                                        </button>
                                        {/* Future Integrations: Save to Notes */}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ))}
                    {loading && (
                        <div className="flex gap-4">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">🤖</div>
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl rounded-tl-none shadow-sm border border-gray-100 dark:border-gray-700">
                                <div className="flex space-x-2">
                                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                    <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            </div>

            {/* Input Area */}
            <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-4">
                <div className="max-w-3xl mx-auto">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
                        {mode === 'plan' && (
                            <input
                                type="date"
                                required
                                className="w-full md:w-auto p-2 rounded-lg border border-gray-200 dark:border-gray-600 dark:bg-gray-700 dark:text-white text-sm"
                                value={inputObj.date}
                                onChange={e => setInputObj({ ...inputObj, date: e.target.value })}
                            />
                        )}
                        <div className="flex gap-2 relative">
                            <button
                                type="button"
                                onClick={toggleListening}
                                className={`p-3 rounded-xl border transition-all ${isListening ? 'bg-red-500 text-white border-red-500 animate-pulse' : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border-transparent hover:bg-gray-200'}`}
                                title="Voice Input"
                            >
                                {isListening ? <HiStop className="w-5 h-5" /> : <HiMicrophone className="w-5 h-5" />}
                            </button>
                            <input
                                type="text"
                                value={inputObj.text}
                                onChange={e => setInputObj({ ...inputObj, text: e.target.value })}
                                placeholder={
                                    isListening ? "Listening..." :
                                        mode === 'chat' ? "Ask me anything..." :
                                            mode === 'explain' ? "What topic should I explain?" :
                                                mode === 'quiz' ? "Topic for quiz?" :
                                                    "Subject for exam?"
                                }
                                className="flex-1 p-3 pr-12 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                            />
                            <button
                                type="submit"
                                disabled={loading || !inputObj.text.trim()}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <HiPaperAirplane className="w-4 h-4 rotate-90" />
                            </button>
                        </div>
                    </form>
                    <p className="text-center text-xs text-gray-400 mt-2">
                        AI can make mistakes. Verify important information.
                    </p>
                </div>
            </div>
        </div>
    );
};

// Internal Component for Quiz Logic
const QuizItem = ({ question, index }) => {
    const [selected, setSelected] = useState(null);
    const [isRevealed, setIsRevealed] = useState(false);

    const handleSelect = (option) => {
        if (isRevealed) return;
        setSelected(option);
        setIsRevealed(true);
    };

    const isCorrect = selected === question.correctAnswer;

    return (
        <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
            <p className="font-semibold text-gray-800 dark:text-white mb-3 text-sm">
                {index + 1}. {question.question}
            </p>
            <div className="space-y-2">
                {question.options.map(opt => {
                    let styles = "w-full text-left p-2 rounded-lg text-sm border transition-all ";

                    if (isRevealed) {
                        if (opt === question.correctAnswer) styles += "bg-green-100 border-green-500 text-green-800 dark:bg-green-900/30 dark:text-green-200";
                        else if (opt === selected && opt !== question.correctAnswer) styles += "bg-red-100 border-red-500 text-red-800 dark:bg-red-900/30 dark:text-red-200";
                        else styles += "bg-white dark:bg-gray-600 border-gray-200 dark:border-gray-500 opacity-60";
                    } else {
                        styles += "bg-white dark:bg-gray-600 border-gray-200 dark:border-gray-500 hover:bg-indigo-50 dark:hover:bg-gray-500 hover:border-indigo-300";
                    }

                    return (
                        <button
                            key={opt}
                            onClick={() => handleSelect(opt)}
                            className={styles}
                        >
                            {opt}
                        </button>
                    )
                })}
            </div>
            {isRevealed && (
                <div className={`mt-3 text-xs p-2 rounded ${isCorrect ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    <strong>{isCorrect ? 'Correct!' : 'Incorrect.'}</strong> {question.explanation}
                </div>
            )}
        </div>
    );
}

export default AITutor;
