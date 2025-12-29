// src/components/manager/SharedComponents.tsx
import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

// ==================== SEARCH BAR ====================
interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  placeholder = "Search..."
}) => {
  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-2 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <svg
        className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>
    </div>
  );
};

// ==================== EXPORT BUTTON ====================
interface ExportButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

export const ExportButton: React.FC<ExportButtonProps> = ({ onClick, disabled = false }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
    >
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <span>Export</span>
    </button>
  );
};

// ==================== DATE RANGE PICKER ====================
interface DateRangePickerProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange
}) => {
  return (
    <div className="flex items-center space-x-2">
      <input
        type="date"
        value={startDate}
        onChange={(e) => onStartDateChange(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <span className="text-gray-500">to</span>
      <input
        type="date"
        value={endDate}
        onChange={(e) => onEndDateChange(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
};

// ==================== CONFIRM DIALOG ====================
interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'danger'
}) => {
  if (!isOpen) return null;

  const colorMap = {
    danger: 'bg-red-600 hover:bg-red-700',
    warning: 'bg-yellow-600 hover:bg-yellow-700',
    info: 'bg-blue-600 hover:bg-blue-700'
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex justify-end space-x-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-white rounded-lg ${colorMap[type]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================== CHAT BUBBLE ====================
export const ChatBubble: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{
    _id?: string;
    content: string;
    sender: string;
    senderModel: string;
    timestamp: Date;
  }>>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [showGuestForm, setShowGuestForm] = useState(false);
  const [connectionAttempts, setConnectionAttempts] = useState(0);

  // ===== FIX: Sử dụng userId thay vì _id =====
  const [authState, setAuthState] = useState(() => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    const token = localStorage.getItem('accessToken');
    const userId = user?.userId || user?._id; // Support cả 2 format
    return {
      user,
      token,
      userId,
      isLoggedIn: !!(token && userId)
    };
  });

  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleLogout = () => {
      console.log('🔌 User logged out, disconnecting chat socket');

      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      setMessages([]);
      setIsOpen(false);
      setIsConnected(false);
      setError('');
      setGuestName('');
      setGuestEmail('');
      setShowGuestForm(false);

      console.log('✅ Chat cleaned up');
    };

    window.addEventListener('user-logout', handleLogout);

    return () => {
      window.removeEventListener('user-logout', handleLogout);
    };
  }, []);

  // ===== FIX: Update auth state với userId =====
  useEffect(() => {
    const updateAuthState = () => {
      const userStr = localStorage.getItem('user');
      const user = userStr ? JSON.parse(userStr) : null;
      const token = localStorage.getItem('accessToken');
      const userId = user?.userId || user?._id;
      const isLoggedIn = !!(token && userId);

      console.log('🔄 Auth state updated:', {
        hasToken: !!token,
        hasUser: !!user,
        userId: userId,
        userRole: user?.role,
        userName: user?.name,
        userEmail: user?.email,
        isLoggedIn
      });

      setAuthState({ user, token, userId, isLoggedIn });
    };

    window.addEventListener('storage', updateAuthState);
    window.addEventListener('auth-changed', updateAuthState);

    return () => {
      window.removeEventListener('storage', updateAuthState);
      window.removeEventListener('auth-changed', updateAuthState);
    };
  }, []);

  const getOrCreateGuestId = () => {
    let guestId = localStorage.getItem('guestChatId');
    if (!guestId) {
      guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem('guestChatId', guestId);
    }
    return guestId;
  };

  // ===== FIX: Socket connection với userId =====
  useEffect(() => {
    const connectSocket = () => {
      try {
        if (socketRef.current) {
          socketRef.current.removeAllListeners();
          socketRef.current.disconnect();
        }

        const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

        // ✅ DEBUG TOKEN
        const token = localStorage.getItem('accessToken');
        console.log('🔐 TOKEN DEBUG:', {
          hasToken: !!token,
          tokenLength: token?.length,
          tokenStart: token?.substring(0, 30) + '...',
          isLoggedIn: authState.isLoggedIn,
          userId: authState.userId,
          userName: authState.user?.name
        });

        console.log('🔌 Attempting to connect:', baseUrl, {
          isLoggedIn: authState.isLoggedIn,
          userId: authState.userId,
          userRole: authState.user?.role,
          userName: authState.user?.name
        });

        const socketConfig: any = {
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          timeout: 20000,
          autoConnect: true,
          forceNew: true
        };

        if (authState.isLoggedIn && authState.token) {
          // ✅ QUAN TRỌNG: Gửi token ĐÚNG CÁCH
          socketConfig.auth = { token: authState.token };
          console.log('✅ Sending token in auth:', authState.token.substring(0, 30) + '...');
        } else {
          socketConfig.query = { guestId: getOrCreateGuestId() };
          console.log('✅ Sending as guest:', socketConfig.query.guestId);
        }

        const socket = io(baseUrl, socketConfig);
        socketRef.current = socket;

        socket.on('connect', () => {
          console.log('✅ Socket connected:', socket.id);
          setIsConnected(true);
          setError('');
          setConnectionAttempts(0);

          // ✅ Log để debug room
          if (authState.isLoggedIn) {
            console.log('🏠 Should auto-join room: user:' + authState.userId);
          } else {
            console.log('🏠 Should auto-join room: guest:' + getOrCreateGuestId());
          }

          setTimeout(() => {
            if (authState.isLoggedIn) {
              socket.emit('get_history', { userId: authState.userId });
            } else {
              socket.emit('get_history', { guestId: getOrCreateGuestId() });
            }
          }, 500);
        });

        socket.on('connection_success', (data) => {
          console.log('✅ Connection confirmed:', data);
        });

        socket.on('disconnect', (reason) => {
          console.log('🔌 Disconnected:', reason);
          setIsConnected(false);

          if (reason === 'io server disconnect') {
            setTimeout(() => socket.connect(), 1000);
          }
        });

        socket.on('connect_error', (err) => {
          console.error('❌ Connection error:', err.message);
          setIsConnected(false);
          setConnectionAttempts(prev => prev + 1);

          if (connectionAttempts < 3) {
            setError('Đang kết nối lại...');
          } else {
            setError('Không thể kết nối. Vui lòng thử lại sau.');
          }
        });

        socket.on('message_history', (history: any[]) => {
          console.log('📜 Received history:', history.length, 'messages');
          setMessages(history);
        });

        socket.on('new_message', (message: any) => {
          console.log('📨 New message received:', {
            _id: message._id,
            content: message.content.substring(0, 30) + '...',
            sender: message.sender,
            senderModel: message.senderModel,
            timestamp: message.timestamp,
            myUserId: authState.userId,
            myGuestId: !authState.isLoggedIn ? getOrCreateGuestId() : null,
            isMyMessage: (authState.isLoggedIn && message.sender === authState.userId) ||
              (!authState.isLoggedIn && message.sender === getOrCreateGuestId())
          });

          setMessages((prev) => {
            const exists = prev.some(m => m._id === message._id);
            if (exists) {
              console.log('⚠️ Duplicate message ignored:', message._id);
              return prev;
            }
            return [...prev, message];
          });
        });

        socket.on('message_error', (err: any) => {
          console.error('❌ Message error:', err);
          setError(err.error || 'Không thể gửi tin nhắn');
          setTimeout(() => setError(''), 5000);
        });

        socket.on('error_notification', (notification: any) => {
          console.error('⚠️ Error notification:', notification);
          setError(notification.message);
          setTimeout(() => setError(''), 5000);
        });

      } catch (error: any) {
        console.error('❌ Socket setup error:', error);
        setError('Không thể khởi tạo kết nối');
      }
    };

    connectSocket();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (socketRef.current) {
        console.log('🔌 Cleaning up socket');
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
      }
    };
  }, [authState.isLoggedIn, authState.userId, authState.token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ===== FIX: handleSendMessage với userId =====
  const handleSendMessage = () => {
    const trimmed = inputMessage.trim();

    console.log('🔍 SEND MESSAGE DEBUG:', {
      'authState.isLoggedIn': authState.isLoggedIn,
      'authState.userId': authState.userId,
      'authState.user.name': authState.user?.name,
      'authState.user.email': authState.user?.email,
      'authState.user.role': authState.user?.role,
      'will send as': authState.isLoggedIn ? 'User' : 'Guest'
    });

    if (!trimmed) {
      console.warn('⚠️ Empty message');
      return;
    }

    if (!socketRef.current || !isConnected) {
      setError('Chưa kết nối. Vui lòng đợi...');
      return;
    }

    if (!authState.isLoggedIn && !guestName && messages.length === 0) {
      setShowGuestForm(true);
      return;
    }

    const messageData = {
      content: trimmed,
      sender: authState.isLoggedIn ? authState.userId : getOrCreateGuestId(),
      senderModel: authState.isLoggedIn ? 'User' : 'Guest',
      senderName: authState.isLoggedIn ? authState.user.name : guestName || 'Guest',
      senderEmail: authState.isLoggedIn ? authState.user.email : guestEmail || '',
      timestamp: new Date()
    };

    console.log('📤 Sending message:', messageData);
    socketRef.current.emit('send_message', messageData);
    setInputMessage('');
    setError('');
  };

  const handleGuestSubmit = () => {
    if (!guestName.trim()) {
      setError('Vui lòng nhập tên của bạn');
      return;
    }
    setShowGuestForm(false);
    handleSendMessage();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (timestamp: Date | string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <>
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-lg shadow-2xl border border-gray-200 flex flex-col z-50 animate-slideUp">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">
                  {authState.isLoggedIn ? `${authState.user.name} (${authState.user.role})` : 'Hỗ trợ Chat'}
                </h3>
                <div className="flex items-center space-x-1">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'} ${!isConnected && connectionAttempts > 0 ? 'animate-pulse' : ''}`}></div>
                  <p className="text-xs text-blue-100">
                    {isConnected ? 'Trực tuyến' : connectionAttempts > 0 ? 'Đang kết nối...' : 'Ngoại tuyến'}
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white hover:bg-blue-500 rounded-full p-1 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border-b border-red-200 px-4 py-2">
              <p className="text-xs text-red-600">{error}</p>
            </div>
          )}

          {showGuestForm && (
            <div className="absolute inset-0 bg-white z-10 flex flex-col p-6 rounded-lg">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Bắt đầu Chat</h3>
              <p className="text-sm text-gray-600 mb-4">Vui lòng cung cấp thông tin để tiếp tục</p>

              <input
                type="text"
                placeholder="Tên của bạn *"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <input
                type="email"
                placeholder="Email (tùy chọn)"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowGuestForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  onClick={handleGuestSubmit}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Bắt đầu
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-gray-400">
                <div className="text-center">
                  <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  <p className="text-sm">Chưa có tin nhắn</p>
                  <p className="text-xs mt-1">Hãy bắt đầu cuộc trò chuyện!</p>
                </div>
              </div>
            ) : (
              messages.map((message, index) => {
                // ✅ Logic phân biệt tin nhắn - XỬ LÝ CẢ DATA CŨ VÀ MỚI
                const isMyMessage =
                  // Data mới: sender = userId hoặc guestId
                  (authState.isLoggedIn && message.sender === authState.userId) ||
                  (!authState.isLoggedIn && message.sender === getOrCreateGuestId()) ||
                  // Data cũ: sender = "user" hoặc "guest" (fallback)
                  (authState.isLoggedIn && message.sender === 'user') ||
                  (!authState.isLoggedIn && message.sender === 'guest');

                const isManagerMessage = message.sender === 'manager' || message.senderModel === 'Manager';
                const isBotMessage = message.sender === 'bot' || message.senderModel === 'Bot';

                // ✅ DEBUG LOG
                if (index < 3) {
                  console.log('🎨 Message render debug:', {
                    content: message.content.substring(0, 20),
                    sender: message.sender,
                    senderModel: message.senderModel,
                    authUserId: authState.userId,
                    isLoggedIn: authState.isLoggedIn,
                    isMyMessage: isMyMessage,
                    isManager: isManagerMessage,
                    isBot: isBotMessage,
                    willShowOnRight: isMyMessage ? 'YES ✅' : 'NO ❌'
                  });
                }

                return (
                  <div
                    key={message._id || index}
                    className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg p-3 ${isMyMessage
                        ? 'bg-blue-600 text-white'
                        : isManagerMessage
                          ? 'bg-green-50 text-gray-800 border border-green-200'
                          : isBotMessage
                            ? 'bg-gray-100 text-gray-700 border border-gray-200'
                            : 'bg-white text-gray-800 border border-gray-200'
                        }`}
                    >
                      {/* Hiển thị tên người gửi nếu không phải tin nhắn của mình */}
                      {!isMyMessage && (
                        <p className={`text-xs font-semibold mb-1 ${isManagerMessage ? 'text-green-700' : 'text-gray-500'
                          }`}>
                          {isManagerMessage ? '🎧 Hỗ trợ viên' : isBotMessage ? '🤖 Bot tự động' : '👤 Khách'}
                        </p>
                      )}

                      <p className="text-sm break-words whitespace-pre-wrap">{message.content}</p>

                      <p className={`text-xs mt-1 ${isMyMessage ? 'text-blue-100' : 'text-gray-500'
                        }`}>
                        {formatTime(message.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-gray-200 p-4 bg-white rounded-b-lg">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={isConnected ? "Nhập tin nhắn..." : "Đang kết nối..."}
                disabled={!isConnected}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputMessage.trim() || !isConnected}
                className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-full shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 flex items-center justify-center z-50"
      >
        {isOpen ? (
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <>
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {!isConnected && connectionAttempts > 0 && (
              <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                !
              </span>
            )}
          </>
        )}
      </button>

      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </>
  );
};
