export interface Notification {
    _id: string;
    type: 'order' | 'review' | 'user' | 'audiobook' | 'system';
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
    updatedAt: string;
}