import React, { useState, useEffect } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import apiClient from '../../utils/axios';
import { toast } from '../../utils/toast';
import CreateStaticPageModal from '../../components/admin/CreateStaticPageModal';
import EditStaticPageModal from '../../components/admin/EditStaticPageModal';
import DeleteStaticPageModal from '../../components/admin/DeleteStaticPageModal';

interface StaticPage {
    _id: string;
    slug: string;
    title: string;
    content: string;
    metaDescription?: string;
    isPublished: boolean;
    lastEditedBy?: {
        name: string;
        email: string;
    };
    updatedAt: string;
}

const StaticPageManagement: React.FC = () => {
    const [pages, setPages] = useState<StaticPage[]>([]);
    const [loading, setLoading] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingPage, setEditingPage] = useState<StaticPage | null>(null);
    const [deletingPage, setDeletingPage] = useState<StaticPage | null>(null);

    useEffect(() => {
        fetchPages();
    }, []);

    const fetchPages = async () => {
        setLoading(true);
        try {
            const response = await apiClient.get('/admin/pages');
            setPages(response.data.data);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to load pages');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSuccess = () => {
        setShowCreateModal(false);
        fetchPages();
        toast.success('Page created successfully');
    };

    const handleEditSuccess = () => {
        setEditingPage(null);
        fetchPages();
        toast.success('Page updated successfully');
    };

    const handleDeleteSuccess = () => {
        setDeletingPage(null);
        fetchPages();
        toast.success('Page deleted successfully');
    };

    const togglePageStatus = async (pageId: string, currentStatus: boolean) => {
        try {
            await apiClient.patch(`/admin/pages/${pageId}`, {
                isPublished: !currentStatus
            });
            fetchPages();
            toast.success(`Page ${!currentStatus ? 'published' : 'unpublished'} successfully`);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update page status');
        }
    };

    return (
        <AdminLayout>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-6 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Static Pages Management</h1>
                        <p className="mt-2 text-gray-600">Manage static content pages</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                        Create Page
                    </button>
                </div>

                {loading ? (
                    <div className="text-center py-8">Loading...</div>
                ) : (
                    <div className="bg-white shadow rounded-lg overflow-hidden">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Slug</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Last Edited By</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Updated</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {pages.map((page) => (
                                    <tr key={page._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4">
                                            <div className="text-sm font-medium text-gray-900">{page.title}</div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">{page.slug}</td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {page.lastEditedBy?.name || 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {new Date(page.updatedAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4">
                                            <button
                                                onClick={() => togglePageStatus(page._id, page.isPublished)}
                                                className={`px-3 py-1 rounded-full text-xs font-semibold ${page.isPublished
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-gray-100 text-gray-800'
                                                    }`}
                                            >
                                                {page.isPublished ? 'Published' : 'Draft'}
                                            </button>
                                        </td>
                                        <td className="px-6 py-4 text-right text-sm font-medium">
                                            <button
                                                onClick={() => setEditingPage(page)}
                                                className="text-purple-600 hover:text-purple-900 mr-4"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => setDeletingPage(page)}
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
                )}

                {showCreateModal && (
                    <CreateStaticPageModal
                        onClose={() => setShowCreateModal(false)}
                        onSuccess={handleCreateSuccess}
                    />
                )}

                {editingPage && (
                    <EditStaticPageModal
                        page={editingPage}
                        onClose={() => setEditingPage(null)}
                        onSuccess={handleEditSuccess}
                    />
                )}

                {deletingPage && (
                    <DeleteStaticPageModal
                        page={deletingPage}
                        onClose={() => setDeletingPage(null)}
                        onSuccess={handleDeleteSuccess}
                    />
                )}
            </div>
        </AdminLayout>
    );
};

export default StaticPageManagement;

