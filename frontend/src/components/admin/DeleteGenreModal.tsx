import React, { useState } from 'react';
import apiClient from '../../utils/axios';

interface DeleteGenreModalProps {
    genre: any;
    onClose: () => void;
    onSuccess: () => void;
}

const DeleteGenreModal: React.FC<DeleteGenreModalProps> = ({ genre, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        setLoading(true);
        try {
            await apiClient.delete(`/admin/genres/${genre._id}`);
            onSuccess();
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to delete genre');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold mb-4 text-red-600">Delete Genre</h2>

                <div className="mb-6">
                    <p className="text-gray-700 mb-2">
                        Are you sure you want to delete genre <strong>{genre.name}</strong>?
                    </p>
                    {genre.audiobookCount > 0 ? (
                        <p className="text-sm text-red-600 font-semibold">
                            This genre has {genre.audiobookCount} audiobook(s) and cannot be deleted.
                        </p>
                    ) : (
                        <p className="text-sm text-gray-500">This action cannot be undone.</p>
                    )}
                </div>

                <div className="flex justify-end gap-4">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 border rounded-lg hover:bg-gray-50"
                        disabled={loading}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleDelete}
                        className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                        disabled={loading || genre.audiobookCount > 0}
                    >
                        {loading ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeleteGenreModal;

