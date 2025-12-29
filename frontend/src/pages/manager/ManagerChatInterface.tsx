import React, { useState, useEffect, useRef } from 'react';
import { Search, Send, User, Users, Clock, CheckCircle } from 'lucide-react';
import { io } from 'socket.io-client';

interface Conversation {
    _id: string;
    type: 'user' | 'guest';
    userId?: string;
    guestId?: string;
    name: string;
    email?: string;
    lastMessage: string;
    lastMessageAt: string;
    unreadCount: number;
    status: 'active' | 'resolved';
}

interface Message {
    _id: string;
    content: string;
    sender: string;
    senderModel: 'User' | 'Guest' | 'Manager';
    senderName?: string;
    timestamp: string;
}

const ManagerChatInterface = () => {
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [messageInput, setMessageInput] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('accessToken');

    // Load conversations
    useEffect(() => {
        loadConversations();
    }, [searchQuery]);

    // Socket connection for real-time messages
    const socketRef = useRef<any>(null);

    useEffect(() => {
        // Initialize socket connection
        const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';
        const socket = io(baseUrl, {
            auth: { token },
            transports: ['websocket', 'polling']
        });

        socketRef.current = socket;

        socket.on('connect', () => {
            console.log('✅ Manager socket connected');
            socket.emit('join_manager_room');
        });

        socket.on('new_message', (message: Message) => {
            console.log('📨 Received message:', message);
            setMessages(prev => {
                const exists = prev.some(m => m._id === message._id);
                if (exists) return prev;
                return [...prev, message];
            });
        });

        socket.on('new_customer_message', (notification: any) => {
            console.log('🔔 New customer message notification:', notification);
            // Refresh conversations to show new message
            loadConversations();
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    // Load messages when conversation selected
    useEffect(() => {
        if (selectedConversation && socketRef.current) {
            loadMessages(selectedConversation);

            // Join the conversation room
            socketRef.current.emit('manager_join_conversation', {
                type: selectedConversation.type,
                id: selectedConversation.userId || selectedConversation.guestId
            });
        }

        return () => {
            if (selectedConversation && socketRef.current) {
                // Leave the conversation room
                socketRef.current.emit('manager_leave_conversation', {
                    type: selectedConversation.type,
                    id: selectedConversation.userId || selectedConversation.guestId
                });
            }
        };
    }, [selectedConversation]);

    // Auto scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadConversations = async () => {
        try {
            setLoading(true);
            const url = searchQuery
                ? `${API_URL}/manager/chat/conversations?search=${encodeURIComponent(searchQuery)}`
                : `${API_URL}/manager/chat/conversations`;

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) throw new Error('Failed to load conversations');

            const data = await response.json();
            setConversations(data.data || []);
        } catch (error) {
            console.error('Error loading conversations:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadMessages = async (conversation: Conversation) => {
        try {
            const id = conversation.userId || conversation.guestId;
            const response = await fetch(
                `${API_URL}/manager/chat/${conversation.type}/${id}/messages`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            if (!response.ok) throw new Error('Failed to load messages');

            const data = await response.json();
            setMessages(data.data || []);
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    };

    const sendReply = async () => {
        if (!selectedConversation || !messageInput.trim() || !socketRef.current) return;

        try {
            setSending(true);
            const id = selectedConversation.userId || selectedConversation.guestId;

            // Emit via socket instead of HTTP for real-time delivery
            socketRef.current.emit('manager_reply', {
                conversationType: selectedConversation.type,
                conversationId: id,
                content: messageInput.trim(),
                managerId: JSON.parse(localStorage.getItem('user') || '{}').userId
            });

            // Optimistically add message to UI
            const tempMessage: Message = {
                _id: `temp_${Date.now()}`,
                content: messageInput.trim(),
                sender: 'manager',
                senderModel: 'Manager',
                timestamp: new Date().toISOString()
            };

            setMessages(prev => [...prev, tempMessage]);
            setMessageInput('');

            // Refresh conversations to update last message
            loadConversations();
        } catch (error) {
            console.error('Error sending reply:', error);
            alert('Không thể gửi tin nhắn. Vui lòng thử lại.');
        } finally {
            setSending(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendReply();
        }
    };

    const formatTime = (timestamp: string) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (minutes < 1) return 'Vừa xong';
        if (minutes < 60) return `${minutes} phút trước`;
        if (hours < 24) return `${hours} giờ trước`;
        if (days < 7) return `${days} ngày trước`;

        return date.toLocaleDateString('vi-VN');
    };

    const formatMessageTime = (timestamp: string) => {
        return new Date(timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="h-screen bg-gray-100 flex">
            {/* Sidebar - Conversations List */}
            <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
                {/* Header */}
                <div className="p-4 border-b border-gray-200">
                    <h2 className="text-xl font-bold text-gray-900 mb-3">Tin nhắn hỗ trợ</h2>

                    {/* Search */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {/* Conversations List */}
                <div className="flex-1 overflow-y-auto">
                    {loading ? (
                        <div className="p-4 text-center text-gray-500">Đang tải...</div>
                    ) : conversations.length === 0 ? (
                        <div className="p-4 text-center text-gray-500">Không có cuộc hội thoại</div>
                    ) : (
                        conversations.map((conv) => (
                            <button
                                key={conv._id}
                                onClick={() => setSelectedConversation(conv)}
                                className={`w-full p-4 border-b border-gray-100 hover:bg-gray-50 transition text-left ${selectedConversation?._id === conv._id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                                    }`}
                            >
                                <div className="flex items-start justify-between mb-1">
                                    <div className="flex items-center gap-2">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                                            {conv.type === 'user' ? (
                                                <User className="w-5 h-5" />
                                            ) : (
                                                <Users className="w-5 h-5" />
                                            )}
                                        </div>
                                        <div>
                                            <div className="font-semibold text-gray-900">{conv.name}</div>
                                            <div className="text-xs text-gray-500">
                                                {conv.type === 'user' ? 'Người dùng' : 'Khách'}
                                            </div>
                                        </div>
                                    </div>
                                    {conv.unreadCount > 0 && (
                                        <span className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                                            {conv.unreadCount}
                                        </span>
                                    )}
                                </div>

                                <div className="text-sm text-gray-600 line-clamp-1 mb-1">
                                    {conv.lastMessage}
                                </div>

                                <div className="flex items-center justify-between text-xs text-gray-500">
                                    <span className="flex items-center gap-1">
                                        <Clock className="w-3 h-3" />
                                        {formatTime(conv.lastMessageAt)}
                                    </span>
                                    {conv.status === 'resolved' && (
                                        <span className="flex items-center gap-1 text-green-600">
                                            <CheckCircle className="w-3 h-3" />
                                            Đã xử lý
                                        </span>
                                    )}
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 flex flex-col">
                {selectedConversation ? (
                    <>
                        {/* Chat Header */}
                        <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                                    {selectedConversation.type === 'user' ? (
                                        <User className="w-6 h-6" />
                                    ) : (
                                        <Users className="w-6 h-6" />
                                    )}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900">
                                        {selectedConversation.name}
                                    </h3>
                                    <p className="text-sm text-gray-500">
                                        {selectedConversation.email ||
                                            (selectedConversation.type === 'user' ? 'Người dùng' : 'Khách')}
                                    </p>
                                </div>
                            </div>

                            <button className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition">
                                Đánh dấu đã xử lý
                            </button>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
                            {messages.map((message) => {
                                // ✅ CRITICAL: Phân biệt chính xác
                                const isManager = message.sender === 'manager' || message.senderModel === 'Manager';
                                const isBot = message.sender === 'bot' || message.senderModel === 'Bot';
                                const isCustomer = !isManager && !isBot;

                                // ✅ Manager và Bot hiển thị bên PHẢI (vì đây là giao diện Manager)
                                // Customer hiển thị bên TRÁI
                                const shouldShowOnRight = isManager || isBot;

                                console.log('💬 Manager UI Message:', {
                                    content: message.content.substring(0, 20),
                                    sender: message.sender,
                                    senderModel: message.senderModel,
                                    isManager,
                                    isBot,
                                    isCustomer,
                                    showOn: shouldShowOnRight ? 'RIGHT' : 'LEFT'
                                });

                                return (
                                    <div
                                        key={message._id}
                                        className={`mb-4 flex ${shouldShowOnRight ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[70%] rounded-lg p-3 ${isManager
                                                    ? 'bg-blue-600 text-white'
                                                    : isBot
                                                        ? 'bg-green-50 text-gray-800 border border-green-200'
                                                        : 'bg-white text-gray-800 border border-gray-200'
                                                }`}
                                        >
                                            {/* Hiển thị tên người gửi nếu KHÔNG phải Manager */}
                                            {!isManager && (
                                                <p className={`text-xs font-semibold mb-1 ${isBot ? 'text-green-700' : 'text-blue-600'
                                                    }`}>
                                                    {isBot ? '🤖 Bot tự động' : message.senderName || 'Khách hàng'}
                                                </p>
                                            )}

                                            <p className="text-sm break-words whitespace-pre-wrap">
                                                {message.content}
                                            </p>

                                            <p className={`text-xs mt-1 ${isManager ? 'text-blue-100' : 'text-gray-500'
                                                }`}>
                                                {formatMessageTime(message.timestamp)}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="bg-white border-t border-gray-200 p-4">
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={messageInput}
                                    onChange={(e) => setMessageInput(e.target.value)}
                                    onKeyPress={handleKeyPress}
                                    placeholder="Nhập tin nhắn trả lời..."
                                    disabled={sending}
                                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                                />
                                <button
                                    onClick={sendReply}
                                    disabled={!messageInput.trim() || sending}
                                    className="bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center bg-gray-50">
                        <div className="text-center text-gray-400">
                            <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
                            <p className="text-lg">Chọn một cuộc hội thoại để bắt đầu</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ManagerChatInterface;
