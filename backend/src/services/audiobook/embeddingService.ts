import { openai, OPENAI_CONFIG } from '../../config/openai';
import { pinecone, PINECONE_CONFIG } from '../../config/pinecone';
import Audiobook from '../../models/content/Audiobook';
import logger from '../../config/logger';

// Tạo embedding từ text
export const createEmbedding = async (text: string): Promise<number[]> => {
  try {
    const response = await openai.embeddings.create({
      model: OPENAI_CONFIG.embeddingModel,
      input: text,
      dimensions: OPENAI_CONFIG.embeddingDimension
    });

    if (!response.data || !response.data[0] || !response.data[0].embedding) {
      throw new Error('Invalid embedding response');
    }

    return response.data[0].embedding;
  } catch (error: any) {
    logger.error('Error creating embedding:', error);
    throw new Error('Failed to create embedding');
  }
};

// Tạo text từ audiobook để embedding
export const createAudiobookText = (audiobook: any): string => {
    const parts = [
        audiobook.title,
        audiobook.author,
        audiobook.narrator || '',
        audiobook.description,
        audiobook.genre,
        audiobook.language,
        audiobook.publisher || ''
    ];

    return parts.filter(p => p).join(' ');
};

// Index audiobook vào Pinecone
export const indexAudiobook = async (audiobookId: string): Promise<void> => {
    try {
        const audiobook = await Audiobook.findById(audiobookId);
        if (!audiobook) {
            throw new Error('Audiobook not found');
        }

        const text = createAudiobookText(audiobook);
        const embedding = await createEmbedding(text);

        const index = pinecone.index(PINECONE_CONFIG.indexName);

        await index.namespace(PINECONE_CONFIG.namespace).upsert([
            {
                id: audiobookId,
                values: embedding,
                metadata: {
                    title: audiobook.title,
                    author: audiobook.author,
                    genre: audiobook.genre,
                    price: audiobook.price,
                    isFree: audiobook.isFree,
                    language: audiobook.language,
                    rating: audiobook.rating || 0,
                    totalListens: audiobook.totalListens || 0
                }
            }
        ]);

        logger.info(`Indexed audiobook ${audiobookId} to Pinecone`);
    } catch (error: any) {
        logger.error(`Error indexing audiobook ${audiobookId}:`, error);
        throw error;
    }
};

// Xóa audiobook khỏi Pinecone
export const deleteAudiobookIndex = async (audiobookId: string): Promise<void> => {
    try {
        const index = pinecone.index(PINECONE_CONFIG.indexName);

        await index.namespace(PINECONE_CONFIG.namespace).deleteOne(audiobookId);

        logger.info(`Deleted audiobook ${audiobookId} from Pinecone`);
    } catch (error: any) {
        logger.error(`Error deleting audiobook index ${audiobookId}:`, error);
        throw error;
    }
};

// Tìm kiếm semantic
export const semanticSearch = async (
    query: string,
    topK: number = 10,
    filters?: {
        genre?: string;
        isFree?: boolean;
        minPrice?: number;
        maxPrice?: number;
        language?: string;
    }
): Promise<{
    results: Array<{
        id: string;
        score: number;
        metadata: any;
    }>;
}> => {
    try {
        const queryEmbedding = await createEmbedding(query);
        const index = pinecone.index(PINECONE_CONFIG.indexName);

        // Build Pinecone filter
        const pineconeFilter: any = {};

        if (filters?.genre) {
            pineconeFilter.genre = { $eq: filters.genre };
        }

        if (filters?.isFree !== undefined) {
            pineconeFilter.isFree = { $eq: filters.isFree };
        }

        if (filters?.language) {
            pineconeFilter.language = { $eq: filters.language };
        }

        if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
            pineconeFilter.price = {};
            if (filters.minPrice !== undefined) {
                pineconeFilter.price.$gte = filters.minPrice;
            }
            if (filters.maxPrice !== undefined) {
                pineconeFilter.price.$lte = filters.maxPrice;
            }
        }

        const queryResponse = await index.namespace(PINECONE_CONFIG.namespace).query({
            vector: queryEmbedding,
            topK,
            includeMetadata: true,
            filter: Object.keys(pineconeFilter).length > 0 ? pineconeFilter : undefined
        });

        const results = queryResponse.matches.map(match => ({
            id: match.id,
            score: match.score || 0,
            metadata: match.metadata || {}
        }));

        return { results };
    } catch (error: any) {
        logger.error('Error in semantic search:', error);
        throw new Error('Failed to perform semantic search');
    }
};

// Batch index tất cả audiobooks
export const batchIndexAudiobooks = async (): Promise<void> => {
    try {
        const audiobooks = await Audiobook.find({});
        const index = pinecone.index(PINECONE_CONFIG.indexName);

        const batchSize = 100;

        for (let i = 0; i < audiobooks.length; i += batchSize) {
            const batch = audiobooks.slice(i, i + batchSize);

            const vectors = await Promise.all(
                batch.map(async (audiobook) => {
                    const text = createAudiobookText(audiobook);
                    const embedding = await createEmbedding(text);

                    return {
                        id: audiobook._id.toString(),
                        values: embedding,
                        metadata: {
                            title: audiobook.title,
                            author: audiobook.author,
                            genre: audiobook.genre,
                            price: audiobook.price,
                            isFree: audiobook.isFree,
                            language: audiobook.language,
                            rating: audiobook.rating || 0,
                            totalListens: audiobook.totalListens || 0
                        }
                    };
                })
            );

            await index.namespace(PINECONE_CONFIG.namespace).upsert(vectors);

            logger.info(`Indexed batch ${i / batchSize + 1} (${vectors.length} audiobooks)`);
        }

        logger.info(`Successfully indexed ${audiobooks.length} audiobooks`);
    } catch (error: any) {
        logger.error('Error batch indexing audiobooks:', error);
        throw error;
    }
};