import OpenAI from 'openai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not defined in environment variables');
}

export const openai = new OpenAI({
    apiKey: apiKey
});

export const OPENAI_CONFIG = {
    embeddingModel: 'text-embedding-3-small',
    embeddingDimension: 1536
};