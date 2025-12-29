import React from 'react';

interface AudiobookStatsProps {
    rating: number;
    totalReviews: number;
    totalListens: number;
    duration: number;
    language: string;
}

const AudiobookStats: React.FC<AudiobookStatsProps> = ({
    rating,
    totalReviews,
    totalListens,
    duration,
    language
}) => {
    const formatDuration = (minutes: number) => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
    };

    const formatListens = (listens: number) => {
        if (listens >= 1000000) {
            return `${(listens / 1000000).toFixed(1)}M`;
        } else if (listens >= 1000) {
            return `${(listens / 1000).toFixed(1)}K`;
        }
        return listens.toString();
    };

    return (
        <div className="bg-white shadow-lg border border-slate-200 rounded-xl p-6 mt-6">
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <span className="text-slate-600 text-sm">Đánh giá</span>
                    <div className="flex items-center gap-1">
                        <svg className="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        <span className="text-slate-800 font-semibold">{rating.toFixed(1)}</span>
                        <span className="text-slate-500 text-sm">({totalReviews})</span>
                    </div>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-slate-600 text-sm">Lượt nghe</span>
                    <span className="text-slate-800 font-semibold">{formatListens(totalListens)}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-slate-600 text-sm">Thời lượng</span>
                    <span className="text-slate-800 font-semibold">{formatDuration(duration)}</span>
                </div>
                <div className="flex items-center justify-between">
                    <span className="text-slate-600 text-sm">Ngôn ngữ</span>
                    <span className="text-slate-800 font-semibold">{language}</span>
                </div>
            </div>
        </div>
    );
};

export default AudiobookStats;