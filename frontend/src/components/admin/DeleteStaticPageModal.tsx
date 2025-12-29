import React, { useState } from 'react';
import apiClient from '../../utils/axios';

interface DeleteStaticPageModalProps {
    page: any;
    onClose: () => void;
    onSuccess: () => void;
}

const DeleteStaticPageModal: React.FC<DeleteStaticPageModalProps> = ({ page, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        setLoading(true);
        try {
            await apiClient.delete(`/admin/pages/${page._id}`);
            onSuccess();
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to delete page');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold mb-4 text-red-600">Delete Static Page</h2>

                <div className="mb-6">
                    <p className="text-gray-700 mb-2">
                        Are you sure you want to delete page <strong>{page.title}</strong>?
                    </p>
                    <p className="text-sm text-gray-500">This action cannot be undone.</p>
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
                        disabled={loading}
                    >
                        {loading ? 'Deleting...' : 'Delete'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeleteStaticPageModal;

