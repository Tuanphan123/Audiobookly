import React, { useState, useEffect, useRef } from 'react';
import { Message } from '../../types/manager/Message';
import { api, API_BASE_URL } from '../../services/api/client';

// ==================== CUSTOMER FILTERS ====================
interface CustomerFiltersProps {
    filters: {
        status: string;
        role: string,
        startDate: string;
        endDate: string;
        sortBy: string;
        sortOrder: 'asc' | 'desc';
    };
    onChange: (filters: any) => void;
}

export const CustomerFilters: React.FC<CustomerFiltersProps> = ({ filters, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);

    const handleReset = () => {
        onChange({
            status: '',
            role: '',
            startDate: '',
            endDate: '',
            sortBy: 'createdAt',
            sortOrder: 'desc'
        });
    };

    const activeFiltersCount = [
        filters.status,
        filters.role,
        filters.startDate,
        filters.endDate,
        filters.sortBy !== 'createdAt' ? filters.sortBy : null
    ].filter(Boolean).length;

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center space-x-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
                <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span className="text-sm font-medium text-gray-700">Filters</span>
                {activeFiltersCount > 0 && (
                    <span className="inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
                        {activeFiltersCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)}></div>
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
                        <div className="p-4">
                            {/* Role Filter */}
                            <select
                                value={filters.role || ''}
                                onChange={(e) => onChange({ role: e.target.value })}
                                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">All Roles</option>
                                <option value="user">User</option>
                                <option value="author">Author</option>
                            </select>

                            {/* Status */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                                <div className="space-y-2">
                                    <label className="flex items-center">
                                        <input
                                            type="radio"
                                            checked={filters.status === ''}
                                            onChange={() => onChange({ status: '' })}
                                            className="mr-2"
                                        />
                                        <span className="text-sm text-gray-700">All</span>
                                    </label>
                                    <label className="flex items-center">
                                        <input
                                            type="radio"
                                            checked={filters.status === 'active'}
                                            onChange={() => onChange({ status: 'active' })}
                                            className="mr-2"
                                        />
                                        <span className="text-sm text-gray-700">Active</span>
                                    </label>
                                    <label className="flex items-center">
                                        <input
                                            type="radio"
                                            checked={filters.status === 'inactive'}
                                            onChange={() => onChange({ status: 'inactive' })}
                                            className="mr-2"
                                        />
                                        <span className="text-sm text-gray-700">Inactive</span>
                                    </label>
                                </div>
                            </div>

                            {/* Date Range */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Registration Date</label>
                                <div className="space-y-2">
                                    <input
                                        type="date"
                                        value={filters.startDate}
                                        onChange={(e) => onChange({ startDate: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                    <input
                                        type="date"
                                        value={filters.endDate}
                                        onChange={(e) => onChange({ endDate: e.target.value })}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            {/* Sort By */}
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                                <select
                                    value={filters.sortBy}
                                    onChange={(e) => onChange({ sortBy: e.target.value })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="createdAt">Registration Date</option>
                                    <option value="name">Name</option>
                                    <option value="totalOrders">Total Orders</option>
                                    <option value="totalSpent">Total Spent</option>
                                </select>

                                {/* Sort Order */}
                                <div className="mt-2 flex space-x-2">
                                    <button
                                        onClick={() => onChange({ sortOrder: 'asc' })}
                                        className={`flex-1 px-3 py-2 text-sm border rounded-md ${filters.sortOrder === 'asc'
                                            ? 'bg-blue-50 border-blue-500 text-blue-700'
                                            : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                                            }`}
                                    >
                                        Ascending
                                    </button>
                                    <button
                                        onClick={() => onChange({ sortOrder: 'desc' })}
                                        className={`flex-1 px-3 py-2 text-sm border rounded-md ${filters.sortOrder === 'desc'
                                            ? 'bg-blue-50 border-blue-500 text-blue-700'
                                            : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                                            }`}
                                    >
                                        Descending
                                    </button>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex justify-between pt-4 border-t border-gray-200">
                                <button
                                    onClick={handleReset}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                                >
                                    Reset
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                                >
                                    Apply
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

// ==================== CUSTOMER SUPPORT ====================
interface CustomerSupportProps {
    customerId: string;
    customerEmail: string;
}

export const CustomerSupport: React.FC<CustomerSupportProps> = ({ customerId, customerEmail }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchMessages();
        const interval = setInterval(fetchMessages, 5000);
        return () => clearInterval(interval);
    }, [customerId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchMessages = async () => {
        setLoading(true);
        try {
            // FIX: Sử dụng template literal đúng cách
            const response = await api.get(`/messages/conversation/${customerId}`);
            if (response.data.success) {
                setMessages(response.data.data || []);
            }
        } catch (error: any) {
            console.error('Failed to fetch messages:', error);
            setMessages([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim()) return;
        setSending(true);
        try {
            const response = await api.post(`/messages/send`, {
                receiverId: customerId,
                message: newMessage.trim()
            });

            if (response.data.success) {
                await fetchMessages();
                setNewMessage('');
            }
        } catch (error: any) {
            console.error('Failed to send message:', error);
            alert('Failed to send message');
        } finally {
            setSending(false);
        }
    };

    const handleEmailCustomer = () => {
        // FIX: Sử dụng template literal đúng cách
        window.location.href = `mailto:${customerEmail}`;
    };

    return (
        <div className="h-[600px] flex flex-col bg-white rounded-lg border border-gray-200">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
                <div>
                    <h3 className="font-semibold text-gray-900">Customer Support</h3>
                    <p className="text-sm text-gray-500">{customerEmail}</p>
                </div>
                <button
                    onClick={handleEmailCustomer}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                    Send Email
                </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {loading && messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                ) : messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-gray-500">
                        <div className="text-center">
                            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                            </svg>
                            <p className="mt-2 text-sm">No messages yet</p>
                        </div>
                    </div>
                ) : (
                    messages.map((message) => (
                        <div
                            key={message._id}
                            className={`flex ${message.isManager ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={`max-w-[70%] rounded-lg px-4 py-2 ${message.isManager
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 text-gray-900'
                                    }`}
                            >
                                <p className="text-sm">{message.message}</p>
                                <p className={`text-xs mt-1 ${message.isManager ? 'text-blue-100' : 'text-gray-500'}`}>
                                    {new Date(message.createdAt).toLocaleTimeString()}
                                </p>
                            </div>
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
                <div className="flex space-x-2">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        disabled={sending}
                    />
                    <button
                        type="submit"
                        disabled={sending || !newMessage.trim()}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {sending ? (
                            <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : (
                            'Send'
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
};

// ==================== REFUND MODAL ====================
interface RefundModalProps {
    isOpen: boolean;
    orderId: string | null;
    onClose: () => void;
    onSuccess: () => void;
}

export const RefundModal: React.FC<RefundModalProps> = ({ isOpen, orderId, onClose, onSuccess }) => {
    const [reason, setReason] = useState('');
    const [amount, setAmount] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen || !orderId) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('accessToken');
            await api.post(
                `${API_BASE_URL}/manager/orders/${orderId}/refund`,
                { reason, amount: parseFloat(amount) },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            alert('Refund request submitted successfully!');
            onSuccess();
        } catch (error: any) {
            console.error('Failed to submit refund:', error);
            alert(error.response?.data?.message || 'Failed to submit refund request');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={onClose}></div>
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
                    <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900">Request Refund</h3>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Refund Amount ($) *
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Reason *
                            </label>
                            <textarea
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                rows={4}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="Explain the reason for refund..."
                                required
                            />
                        </div>

                        <div className="flex justify-end space-x-3 pt-4">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                disabled={loading}
                            >
                                {loading ? 'Submitting...' : 'Submit Refund Request'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
};

