export interface Message {
    _id: string;
    message: string;
    isManager: boolean;
    createdAt: string;
    sender?: {
        name: string;
    };
}

export interface Conversation {
    _id: string;
    participants: string[];
    messages: Message[];
    lastMessage?: Message;
    createdAt: string;
    updatedAt: string;
}