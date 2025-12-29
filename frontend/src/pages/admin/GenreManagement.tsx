import React, { useState, useEffect } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import apiClient from '../../utils/axios';
import { toast } from '../../utils/toast';
import CreateGenreModal from '../../components/admin/CreateGenreModal';
import EditGenreModal from '../../components/admin/EditGenreModal';
import DeleteGenreModal from '../../components/admin/DeleteGenreModal';

interface Genre {
    _id: string;
    name: string;
    slug: string;
    description?: string;
    isActive: boolean;
    audiobookCount: number;
    createdAt: string;
}

const GenreManagement: React.FC = () => {
    const [genres, setGenres] = useState<Genre[]>([]);
    const [loading, setLoading] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingGenre, setEditingGenre] = useState<Genre | null>(null);
    const [deletingGenre, setDeletingGenre] = useState<Genre | null>(null);

    useEffect(() => {
        fetchGenres();
    }, []);

    const fetchGenres = async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/admin/genres');
            setGenres(response.data.data);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to load genres');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSuccess = () => {
        setShowCreateModal(false);
        fetchGenres();
        toast.success('Genre created successfully');
    };

    const handleEditSuccess = () => {
        setEditingGenre(null);
        fetchGenres();
        toast.success('Genre updated successfully');
    };

    const handleDeleteSuccess = () => {
        setDeletingGenre(null);
        fetchGenres();
        toast.success('Genre deleted successfully');
    };

    const toggleGenreStatus = async (genreId: string, currentStatus: boolean) => {
        try {
            await apiClient.patch(`/admin/genres/${genreId}`, {
                isActive: !currentStatus
            });
            fetchGenres();
            toast.success(`Genre ${!currentStatus ? 'activated' : 'deactivated'} successfully`);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update genre status');
        }
    };

    return (
        <AdminLayout>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Genre Management</h1>
                        <p className="mt-2 text-gray-600">Manage audiobook categories and genres</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                        Create Genre
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-8">Loading...</div>
                ) : (
                    <div className="bg-white shadow rounded-lg overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Slug</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Audiobooks</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {genres.map((genre) => (
                                    <tr key={genre._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-medium text-gray-900">{genre.name}</div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">{genre.slug}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {genre.description ? (
                                                <span className="truncate max-w-xs block">{genre.description}</span>
                                            ) : (
                                                <span className="text-gray-400">No description</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">{genre.audiobookCount}</td>
                                        <td className="px-6 py-4">
                                            <button
                                                onClick={() => toggleGenreStatus(genre._id, genre.isActive)}
                                                className={`px-3 py-1 rounded-full text-xs font-semibold ${genre.isActive
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-red-100 text-red-800'
                                                    }`}
                                            >
                                                {genre.isActive ? 'Active' : 'Inactive'}
                                            </button>
                                        </td>
                                        <td className="px-6 py-4 text-right text-sm font-medium">
                                            <button
                                                onClick={() => setEditingGenre(genre)}
                                                className="text-purple-600 hover:text-purple-900 mr-4"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => setDeletingGenre(genre)}
                                                className="text-red-600 hover:text-red-900"
                                                disabled={genre.audiobookCount > 0}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {showCreateModal && (
                    <CreateGenreModal
                        onClose={() => setShowCreateModal(false)}
                        onSuccess={handleCreateSuccess}
                    />
                )}

                {editingGenre && (
                    <EditGenreModal
                        genre={editingGenre}
                        onClose={() => setEditingGenre(null)}
                        onSuccess={handleEditSuccess}
                    />
                )}

                {deletingGenre && (
                    <DeleteGenreModal
                        genre={deletingGenre}
                        onClose={() => setDeletingGenre(null)}
                        onSuccess={handleDeleteSuccess}
                    />
                )}
            </div>
        </AdminLayout>
    );
};

export default GenreManagement;

