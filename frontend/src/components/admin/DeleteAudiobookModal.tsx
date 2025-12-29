import React, { useState } from 'react';
import apiClient from '../../utils/axios';

interface DeleteAudiobookModalProps {
    audiobook: any;
    onClose: () => void;
    onSuccess: () => void;
}

const DeleteAudiobookModal: React.FC<DeleteAudiobookModalProps> = ({
    audiobook,
    onClose,
    onSuccess
}) => {
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(false);

    const handleDelete = async () => {
        if (!reason.trim()) {
            alert('Please provide a reason for deletion');
            return;
        }

        setLoading(true);
        try {
            await apiClient.delete(`/admin/audiobooks/${audiobook._id}`, {
                data: { reason }
            });
            onSuccess();
        } catch (error: any) {
            alert(error.response?.data?.message || 'Failed to delete audiobook');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
                <h2 className="text-2xl font-bold mb-4 text-red-600">Delete Audiobook</h2>

                <div className="mb-4">
                    <p className="text-gray-700 mb-2">
                        Are you sure you want to delete <strong>{audiobook.title}</strong>?
                    </p>
                    <p className="text-sm text-gray-500">This action cannot be undone.</p>
                </div>

                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Reason for deletion <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500"
                        rows={4}
                        placeholder="Please provide a detailed reason for deleting this audiobook..."
                        required
                    />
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

export default DeleteAudiobookModal;

