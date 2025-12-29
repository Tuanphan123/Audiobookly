// src/components/manager/ManagerChatSupport.tsx
// ✅ NOTE: Thêm real-time listener cho manager nhận tin nhắn mới

import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';

interface Conversation {
  conversationId: string;
  type: 'user' | 'guest';
  displayName: string;
  email: string;
  lastMessage: {
    content: string;
    sender: string;
    createdAt: Date;
  };
  messageCount: number;
  unreadCount: number;
  hasManagerReplied: boolean;
}

interface Message {
  _id: string;
  content: string;
  sender: string;
  senderModel?: string;
  createdAt: Date;
}

const ManagerChatSupport: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [totalUnread, setTotalUnread] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ✅ Kết nối Socket.IO cho Manager
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

    const socket = io(baseUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('✅ Manager connected:', socket.id);
      setIsConnected(true);
      socket.emit('join_manager_room');
    });

    socket.on('joined_manager_room', (data) => {
      console.log('✅ Joined manager room:', data);
    });

    socket.on('disconnect', () => {
      console.log('❌ Manager disconnected');
      setIsConnected(false);
    });

    // ✅ NHẬN TIN NHẮN MỚI TỪ CUSTOMER - REAL-TIME
    socket.on('new_customer_message', (data) => {
      console.log('📨 NEW CUSTOMER MESSAGE:', data);

      // ✅ Cập nhật conversation list
      loadConversations();

      // ✅ Nếu đang xem conversation này, thêm message vào
      if (selectedConversation?.conversationId === data.conversationId) {
        setMessages(prev => {
          const exists = prev.some(m => m._id === data._id);
          if (exists) return prev;
          
          return [...prev, {
            _id: data._id,
            content: data.content,
            sender: data.sender,
            senderModel: data.senderModel,
            createdAt: data.timestamp
          }];
        });
      }

      // ✅ Tăng unread count
      setTotalUnread(prev => prev + 1);
    });

    return () => {
      socket.disconnect();
    };
  }, [selectedConversation]);

  const loadConversations = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/manager/chat/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setConversations(response.data.data);
        const unread = response.data.data.reduce((sum: number, conv: Conversation) =>
          sum + (conv.unreadCount || 0), 0
        );
        setTotalUnread(unread);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const loadMessages = async (conversation: Conversation) => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/manager/chat/${conversation.type}/${conversation.conversationId}/messages`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setMessages(response.data.data);
        setSelectedConversation(conversation);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  // ✅ GỬI REPLY - CHỈ THÊM MESSAGE SAU KHI API THÀNH CÔNG
  const handleSendReply = async () => {
    if (!inputMessage.trim() || !selectedConversation) return;

    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/manager/chat/${selectedConversation.type}/${selectedConversation.conversationId}/reply`,
        { content: inputMessage.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        // ✅ CHỈ THÊM VÀO MESSAGES KHI API THÀNH CÔNG
        setMessages(prev => {
          const exists = prev.some(m => m._id === response.data.data._id);
          if (exists) return prev;
          return [...prev, response.data.data];
        });

        setInputMessage('');
        loadConversations(); // Refresh conversations
      }
    } catch (error) {
      console.error('Failed to send reply:', error);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTime = (date: Date | string) => {
    return new Date(date).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      {isOpen && (
        <div className="fixed bottom-20 right-6 w-[900px] h-[600px] bg-white rounded-lg shadow-2xl border border-gray-200 flex z-50">
          {/* Conversations List */}
          <div className="w-1/3 border-r border-gray-200 flex flex-col">
            <div className="bg-blue-600 text-white p-4 rounded-tl-lg">
              <h3 className="font-semibold text-lg">Hỗ trợ Chat</h3>
              <div className="flex items-center space-x-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
                <p className="text-xs text-blue-100">
                  {isConnected ? 'Trực tuyến' : 'Ngoại tuyến'}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {conversations.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <p className="text-sm">Chưa có tin nhắn</p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.conversationId}
                    onClick={() => loadMessages(conv)}
                    className={`p-4 border-b border-gray-200 cursor-pointer hover:bg-gray-50 ${
                      selectedConversation?.conversationId === conv.conversationId ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <p className="font-semibold text-sm text-gray-900">{conv.displayName}</p>
                          {conv.unreadCount > 0 && (
                            <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500">{conv.email}</p>
                        <p className="text-sm text-gray-600 mt-1 truncate">{conv.lastMessage.content}</p>
                      </div>
                      <p className="text-xs text-gray-400">{formatTime(conv.lastMessage.createdAt)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 flex flex-col">
            {selectedConversation ? (
              <>
                <div className="bg-gray-50 p-4 border-b border-gray-200">
                  <p className="font-semibold text-gray-900">{selectedConversation.displayName}</p>
                  <p className="text-xs text-gray-500">{selectedConversation.email}</p>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                  {messages.map((msg) => {
                    const isManager = msg.sender === 'manager';
                    const isBot = msg.sender === 'bot';

                    return (
                      <div
                        key={msg._id}
                        className={`flex ${isManager ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[70%] rounded-lg p-3 ${
                            isManager
                              ? 'bg-blue-600 text-white'
                              : isBot
                              ? 'bg-gray-300 text-gray-800'
                              : 'bg-white text-gray-800 border border-gray-200'
                          }`}
                        >
                          <p className="text-sm break-words">{msg.content}</p>
                          <p className={`text-xs mt-1 ${isManager ? 'text-blue-100' : 'text-gray-500'}`}>
                            {formatTime(msg.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                <div className="border-t border-gray-200 p-4 bg-white rounded-br-lg">
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendReply()}
                      placeholder="Nhập tin nhắn..."
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={handleSendReply}
                      disabled={!inputMessage.trim()}
                      className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 disabled:opacity-50"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                      </svg>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <p>Chọn một cuộc trò chuyện</p>
              </div>
            )}
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-full shadow-2xl hover:scale-110 transition-all flex items-center justify-center z-50"
      >
        {isOpen ? (
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <>
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            {totalUnread > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                {totalUnread > 99 ? '99+' : totalUnread}
              </span>
            )}
          </>
        )}
      </button>
    </>
  );
};

export default ManagerChatSupport;

