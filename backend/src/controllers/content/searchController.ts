import type { Request, Response } from 'express';
import * as embeddingService from '../../services/audiobook/embeddingService';
import Audiobook from '../../models/content/Audiobook';

export const semanticSearchController = async (req: Request, res: Response) => {
    try {
        const {
            query,
            topK = 10,
            genre,
            isFree,
            minPrice,
            maxPrice,
            language
        } = req.query;

        if (!query || typeof query !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Query is required'
            });
        }

        const filters: any = {};

        if (genre) filters.genre = genre as string;
        if (isFree !== undefined) filters.isFree = isFree === 'true';
        if (minPrice) filters.minPrice = Number(minPrice);
        if (maxPrice) filters.maxPrice = Number(maxPrice);
        if (language) filters.language = language as string;

        const searchResults = await embeddingService.semanticSearch(
            query,
            Number(topK),
            filters
        );

        const audiobookIds = searchResults.results.map(r => r.id);
        const audiobooks = await Audiobook.find({
            _id: { $in: audiobookIds }
        }).select('title author price genre coverImage isFree rating totalReviews totalListens duration language description narrator publisher publishedDate');

        const audiobookMap = new Map(
            audiobooks.map(ab => [ab._id.toString(), ab])
        );

        const results = searchResults.results
            .map(r => ({
                audiobook: audiobookMap.get(r.id),
                score: r.score,
                similarity: `${(r.score * 100).toFixed(2)}%`
            }))
            .filter(r => r.audiobook);

        res.status(200).json({
            success: true,
            data: {
                query,
                totalResults: results.length,
                results
            }
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const hybridSearchController = async (req: Request, res: Response) => {
    try {
        const {
            query,
            topK = 10,
            genre,
            isFree,
            minPrice,
            maxPrice,
            language,
            sortBy
        } = req.query;

        if (!query || typeof query !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Query is required'
            });
        }

        const filters: any = {};

        if (genre) filters.genre = genre as string;
        if (isFree !== undefined) filters.isFree = isFree === 'true';
        if (minPrice) filters.minPrice = Number(minPrice);
        if (maxPrice) filters.maxPrice = Number(maxPrice);
        if (language) filters.language = language as string;

        const semanticResults = await embeddingService.semanticSearch(
            query,
            Number(topK) * 2,
            filters
        );

        const mongoQuery: any = {
            $text: { $search: query }
        };

        if (filters.genre) mongoQuery.genre = filters.genre;
        if (filters.isFree !== undefined) mongoQuery.isFree = filters.isFree;
        if (filters.language) mongoQuery.language = filters.language;
        if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
            mongoQuery.price = {};
            if (filters.minPrice) mongoQuery.price.$gte = filters.minPrice;
            if (filters.maxPrice) mongoQuery.price.$lte = filters.maxPrice;
        }

        const textResults = await Audiobook.find(mongoQuery)
            .select('title author price genre coverImage isFree rating totalReviews totalListens duration language description narrator publisher publishedDate')
            .limit(Number(topK) * 2);

        const scoreMap = new Map<string, number>();

        semanticResults.results.forEach((r, index) => {
            const normalizedScore = r.score * 0.7;
            scoreMap.set(r.id, normalizedScore);
        });

        textResults.forEach((audiobook, index) => {
            const id = audiobook._id.toString();
            const normalizedScore = (1 - index / textResults.length) * 0.3;
            const existingScore = scoreMap.get(id) || 0;
            scoreMap.set(id, existingScore + normalizedScore);
        });

        const allIds = Array.from(scoreMap.keys());
        const audiobooks = await Audiobook.find({
            _id: { $in: allIds }
        }).select('title author price genre coverImage isFree rating totalReviews totalListens duration language description narrator publisher publishedDate');

        let results = audiobooks.map(ab => ({
            audiobook: ab,
            score: scoreMap.get(ab._id.toString()) || 0,
            similarity: `${((scoreMap.get(ab._id.toString()) || 0) * 100).toFixed(2)}%`
        }));

        results.sort((a, b) => b.score - a.score);

        if (sortBy === 'price_asc') {
            results.sort((a, b) => a.audiobook.price - b.audiobook.price);
        } else if (sortBy === 'price_desc') {
            results.sort((a, b) => b.audiobook.price - a.audiobook.price);
        } else if (sortBy === 'popular') {
            results.sort((a, b) => (b.audiobook.totalListens || 0) - (a.audiobook.totalListens || 0));
        } else if (sortBy === 'rating') {
            results.sort((a, b) => (b.audiobook.rating || 0) - (a.audiobook.rating || 0));
        }

        results = results.slice(0, Number(topK));

        res.status(200).json({
            success: true,
            data: {
                query,
                searchType: 'hybrid',
                totalResults: results.length,
                results
            }
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const indexAudiobookController = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;

        await embeddingService.indexAudiobook(id);

        res.status(200).json({
            success: true,
            message: 'Audiobook indexed successfully'
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const batchIndexController = async (req: Request, res: Response) => {
    try {
        await embeddingService.batchIndexAudiobooks();

        res.status(200).json({
            success: true,
            message: 'All audiobooks indexed successfully'
        });
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};