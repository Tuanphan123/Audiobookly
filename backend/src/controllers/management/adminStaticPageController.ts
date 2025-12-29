import type { Request, Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as staticPageService from '../../services/management/staticPageService';

export const getAllStaticPagesController = async (req: AuthRequest, res: Response) => {
    try {
        const pages = await staticPageService.getAllStaticPages();
        res.status(200).json({ success: true, data: pages });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getStaticPageBySlugController = async (req: Request, res: Response) => {
    try {
        const slug = req.params.slug;

        if (!slug) {
            return res.status(400).json({ success: false, message: 'Slug is required' });
        }

        const page = await staticPageService.getStaticPageBySlug(slug);
        res.status(200).json({ success: true, data: page });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const createStaticPageController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const { slug, title, content, metaDescription, isPublished } = req.body;

        if (!slug || !title || !content) {
            return res.status(400).json({
                success: false,
                message: 'Slug, title, and content are required'
            });
        }

        const page = await staticPageService.createStaticPage(adminId, {
            slug,
            title,
            content,
            metaDescription,
            isPublished
        });

        res.status(201).json({ success: true, data: page });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const updateStaticPageController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const pageId = req.params.pageId;

        if (!pageId) {
            return res.status(400).json({ success: false, message: 'Page ID is required' });
        }

        const { title, content, metaDescription, isPublished } = req.body;

        const page = await staticPageService.updateStaticPage(adminId, pageId, {
            title,
            content,
            metaDescription,
            isPublished
        });

        res.status(200).json({ success: true, data: page });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteStaticPageController = async (req: AuthRequest, res: Response) => {
    try {
        const adminId = req.userId as string;
        const pageId = req.params.pageId;

        if (!pageId) {
            return res.status(400).json({ success: false, message: 'Page ID is required' });
        }

        const result = await staticPageService.deleteStaticPage(adminId, pageId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};