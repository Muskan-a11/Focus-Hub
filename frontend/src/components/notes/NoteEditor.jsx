import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const NoteEditor = ({ initialValue = '', onChange, readOnly = false }) => {
    const [value, setValue] = useState(initialValue);
    const [isPreview, setIsPreview] = useState(readOnly);

    useEffect(() => {
        setValue(initialValue);
    }, [initialValue]);

    const handleChange = (e) => {
        const newValue = e.target.value;
        setValue(newValue);
        if (onChange) {
            onChange(newValue);
        }
    };

    return (
        <div className="flex flex-col h-full border rounded-lg overflow-hidden bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
            {!readOnly && (
                <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex space-x-2">
                        <button
                            type="button"
                            onClick={() => setIsPreview(false)}
                            className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${!isPreview
                                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                                }`}
                        >
                            Write
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsPreview(true)}
                            className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${isPreview
                                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                                }`}
                        >
                            Preview
                        </button>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                        Markdown Supported
                    </div>
                </div>
            )}

            <div className="flex-1 overflow-auto">
                {isPreview ? (
                    <div className="prose dark:prose-invert max-w-none p-4">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{value}</ReactMarkdown>
                    </div>
                ) : (
                    <textarea
                        value={value}
                        onChange={handleChange}
                        className="w-full h-full p-4 resize-none focus:outline-none bg-transparent dark:text-gray-100 font-mono text-sm"
                        placeholder="Start writing your note here... (Markdown supported)"
                        spellCheck="false"
                    />
                )}
            </div>
        </div>
    );
};

export default NoteEditor;
