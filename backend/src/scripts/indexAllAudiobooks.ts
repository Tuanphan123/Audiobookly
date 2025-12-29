import { connectDB } from '../config/database';
import { batchIndexAudiobooks } from '../services/embeddingService';
import mongoose from 'mongoose';

async function main() {
    try {
        console.log('Connecting to database...');
        await connectDB();

        console.log('Starting batch indexing...');
        await batchIndexAudiobooks();

        console.log('Batch indexing completed successfully!');
    } catch (error) {
        console.error('Error during batch indexing:', error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

main();