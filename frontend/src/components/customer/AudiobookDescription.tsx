import React from 'react';

interface Audiobook {
    title: string;
    author: string;
    narrator: string;
    publisher: string;
    publishedDate: string;
    description: string;
    genre: string;
    language: string;
    totalListens: number;
}

interface AudiobookDescriptionProps {
    audiobook: Audiobook;
}

const AudiobookDescription: React.FC<AudiobookDescriptionProps> = ({ audiobook }) => {
    const formatDate = (dateString: string) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('vi-VN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    return (
        <div className="space-y-6">
            {/* Về cuốn sách này */}
            <div className="bg-white shadow-lg border border-slate-200 rounded-xl p-6">
                <h3 className="text-xl font-semibold text-slate-800 mb-4">Về cuốn sách này</h3>
                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {audiobook.description || 'Chưa có mô tả'}
                </p>
            </div>

            {/* Thông tin chi tiết */}
            <div className="bg-white shadow-lg border border-slate-200 rounded-xl p-6">
                <h3 className="text-xl font-semibold text-slate-800 mb-4">Thông tin chi tiết</h3>
                
                <div className="grid md:grid-cols-2 gap-6">
                    <div>
                        <div className="space-y-4">
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Tác giả</span>
                                <span className="text-slate-800 font-semibold">{audiobook.author}</span>
                            </div>
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Nhà xuất bản</span>
                                <span className="text-slate-800 font-semibold">{audiobook.publisher || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Thời lượng</span>
                                <span className="text-slate-800 font-semibold">
                                    {Math.floor(audiobook.totalListens / 60)}h {audiobook.totalListens % 60}m
                                </span>
                            </div>
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Thể loại</span>
                                <span className="text-slate-800 font-semibold">{audiobook.genre}</span>
                            </div>
                        </div>
                    </div>

                    <div>
                        <div className="space-y-4">
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Người đọc</span>
                                <span className="text-slate-800 font-semibold">{audiobook.narrator}</span>
                            </div>
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Ngày xuất bản</span>
                                <span className="text-slate-800 font-semibold">{formatDate(audiobook.publishedDate)}</span>
                            </div>
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Ngôn ngữ</span>
                                <span className="text-slate-800 font-semibold">{audiobook.language}</span>
                            </div>
                            <div>
                                <span className="text-slate-600 text-sm block mb-1">Lượt nghe</span>
                                <span className="text-slate-800 font-semibold">{audiobook.totalListens}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AudiobookDescription;