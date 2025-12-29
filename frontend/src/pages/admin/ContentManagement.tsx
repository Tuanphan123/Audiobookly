import React, { useState, useEffect } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import apiClient from '../../utils/axios';
import { toast } from '../../utils/toast';
import EditAudiobookModal from '../../components/admin/EditAudiobookModal';
import DeleteAudiobookModal from '../../components/admin/DeleteAudiobookModal';

interface Audiobook {
    _id: string;
    title: string;
    author: string;
    genre: string;
    price: number;
    isFree: boolean;
    coverImage: string;
    totalListens: number;
    rating: number;
    description?: string;
    narrator?: string;
    language?: string;
    publisher?: string;
    createdAt: string;
}

const ContentManagement: React.FC = () => {
    const [audiobooks, setAudiobooks] = useState<Audiobook[]>([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedGenre, setSelectedGenre] = useState('');
    const [genres, setGenres] = useState<string[]>([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [editingAudiobook, setEditingAudiobook] = useState<Audiobook | null>(null);
    const [deletingAudiobook, setDeletingAudiobook] = useState<Audiobook | null>(null);

    // ✅ Thêm baseUrl giống AudiobookList
    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

    useEffect(() => {
        fetchAudiobooks();
        fetchGenres();
    }, [page, search, selectedGenre]);

    const fetchAudiobooks = async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/admin/audiobooks', {
                params: { search, genre: selectedGenre, page, limit: 20 }
            });
            setAudiobooks(response.data.data.audiobooks);
            setTotalPages(response.data.data.pagination.totalPages);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to load audiobooks');
        } finally {
            setLoading(false);
        }
    };

    const fetchGenres = async () => {
        try {
            const response = await apiClient.get('/admin/genres');
            setGenres(response.data.data.map((g: any) => g.name));
        } catch (error) {
            console.error('Failed to load genres');
        }
    };

    const handleDelete = (audiobook: Audiobook) => {
        setDeletingAudiobook(audiobook);
    };

    const handleEditSuccess = () => {
        setEditingAudiobook(null);
        fetchAudiobooks();
        toast.success('Audiobook updated successfully');
    };

    const handleDeleteSuccess = () => {
        setDeletingAudiobook(null);
        fetchAudiobooks();
        toast.success('Audiobook deleted successfully');
    };

    return (
        <AdminLayout>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">Content Management</h1>
                    <p className="mt-2 text-gray-600">Manage audiobooks and their content</p>
                </div>

                <div className="bg-white p-4 rounded-lg shadow mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <input
                            type="text"
                            placeholder="Search by title or author..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                        />
                        <select
                            value={selectedGenre}
                            onChange={(e) => setSelectedGenre(e.target.value)}
                            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                        >
                            <option value="">All Genres</option>
                            {genres.map((genre) => (
                                <option key={genre} value={genre}>{genre}</option>
                            ))}
                        </select>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-8">Loading...</div>
                ) : (
                    <>
                        <div className="bg-white shadow rounded-lg overflow-hidden">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cover</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Author</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Genre</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Listens</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rating</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {audiobooks.map((audiobook) => (
                                        <tr key={audiobook._id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4">
                                                <img
                                                    src={`${baseUrl}${audiobook.coverImage}`}
                                                    alt={audiobook.title}
                                                    className="w-12 h-12 object-cover rounded"
                                                    onError={(e) => {
                                                        e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="48" height="48"%3E%3Crect width="48" height="48" fill="%23a855f7"/%3E%3C/svg%3E';
                                                    }}
                                                />
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-medium text-gray-900">{audiobook.title}</div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500">{audiobook.author}</td>
                                            <td className="px-6 py-4 text-sm text-gray-500">{audiobook.genre}</td>
                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                {audiobook.isFree ? (
                                                    <span className="text-green-600 font-semibold">Free</span>
                                                ) : (
                                                    `${audiobook.price.toLocaleString()}₫`
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500">{audiobook.totalListens}</td>
                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                {audiobook.rating ? audiobook.rating.toFixed(1) : 'N/A'}
                                            </td>
                                            <td className="px-6 py-4 text-right text-sm font-medium">
                                                <button
                                                    onClick={() => handleDelete(audiobook)}
                                                    className="text-red-600 hover:text-red-900"
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {totalPages > 1 && (
                            <div className="mt-6 flex justify-center gap-2">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="px-4 py-2 border rounded disabled:opacity-50"
                                >
                                    Previous
                                </button>
                                <span className="px-4 py-2">Page {page} of {totalPages}</span>
                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="px-4 py-2 border rounded disabled:opacity-50"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                )}

                {editingAudiobook && (
                    <EditAudiobookModal
                        audiobook={editingAudiobook}
                        genres={genres}
                        onClose={() => setEditingAudiobook(null)}
                        onSuccess={handleEditSuccess}
                    />
                )}

                {deletingAudiobook && (
                    <DeleteAudiobookModal
                        audiobook={deletingAudiobook}
                        onClose={() => setDeletingAudiobook(null)}
                        onSuccess={handleDeleteSuccess}
                    />
                )}
            </div>
        </AdminLayout>
    );
};

export default ContentManagement;