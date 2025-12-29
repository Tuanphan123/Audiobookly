import { Pinecone } from '@pinecone-database/pinecone';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const apiKey = process.env.PINECONE_API_KEY;

if (!apiKey) {
    throw new Error('PINECONE_API_KEY is not defined in environment variables');
}

export const pinecone = new Pinecone({
    apiKey: apiKey
});

export const PINECONE_CONFIG = {
    indexName: process.env.PINECONE_INDEX || 'audiobooks',
    namespace: 'audiobook-embeddings',
    dimension: 1536,
    metric: 'cosine' as const
};