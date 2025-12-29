import React from 'react';

interface Audiobook {
    _id: string;
    title: string;
    author: string;
    narrator: string;
    genre: string;
    language: string;
    totalReviews: number;
}

interface AudiobookInfoProps {
    audiobook: Audiobook;
    activeTab: 'description' | 'reviews';
    onTabChange: (tab: 'description' | 'reviews') => void;
}

const AudiobookInfo: React.FC<AudiobookInfoProps> = ({ audiobook, activeTab, onTabChange }) => {
    return (
        <>
            {/* Title & Author */}
            <div className="mb-6">
                <h1 className="text-4xl font-bold text-slate-800 mb-3">{audiobook.title}</h1>
                <div className="flex flex-wrap items-center gap-4 text-slate-800/70">
                    <div className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>Tác giả: <span className="text-slate-800 font-medium">{audiobook.author}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                        <span>Người đọc: <span className="text-slate-800 font-medium">{audiobook.narrator}</span></span>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span className="bg-blue-100 text-indigo-300 px-3 py-1 rounded-full text-sm">
                        {audiobook.genre}
                    </span>
                    <span className="bg-cyan-100 text-cyan-700 px-3 py-1 rounded-full text-sm">
                        {audiobook.language}
                    </span>
                </div>
            </div>

            {/* Tabs */}
            <div className="mb-6">
                <div className="flex gap-4 border-b border-slate-200">
                    <button
                        onClick={() => onTabChange('description')}
                        className={`pb-4 px-2 font-semibold transition ${activeTab === 'description'
                                ? 'text-slate-800 border-b-2 border-blue-500'
                                : 'text-slate-800/70 hover:text-slate-800'
                            }`}
                    >
                        Mô tả
                    </button>
                    <button
                        onClick={() => onTabChange('reviews')}
                        className={`pb-4 px-2 font-semibold transition ${activeTab === 'reviews'
                                ? 'text-slate-800 border-b-2 border-blue-500'
                                : 'text-slate-800/70 hover:text-slate-800'
                            }`}
                    >
                        Đánh giá ({audiobook.totalReviews})
                    </button>
                </div>
            </div>
        </>
    );
};

export default AudiobookInfo;
