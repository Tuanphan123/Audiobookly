import StaticPage from '../../models/content/StaticPage';
import AdminActivityLog from '../../models/analytics/AdminActivityLog';

export const getAllStaticPages = async () => {
    const pages = await StaticPage.find()
        .populate('lastEditedBy', 'name email')
        .sort({ updatedAt: -1 });
    return pages;
};

export const getStaticPageBySlug = async (slug: string) => {
    const page = await StaticPage.findOne({ slug, isPublished: true });
    if (!page) {
        throw new Error('Page not found');
    }
    return page;
};

export const createStaticPage = async (adminId: string, data: {
    slug: string;
    title: string;
    content: string;
    metaDescription?: string;
    isPublished?: boolean;
}) => {
    const existing = await StaticPage.findOne({ slug: data.slug });
    if (existing) {
        throw new Error('Page with this slug already exists');
    }

    const page = await StaticPage.create({
        ...data,
        lastEditedBy: adminId
    });

    await AdminActivityLog.create({
        adminId,
        action: 'CREATE',
        targetType: 'AUDIOBOOK',
        details: {
            metadata: { pageId: page._id, slug: page.slug, title: page.title }
        }
    });

    return page;
};

export const updateStaticPage = async (adminId: string, pageId: string, data: {
    title?: string;
    content?: string;
    metaDescription?: string;
    isPublished?: boolean;
}) => {
    const page = await StaticPage.findById(pageId);
    if (!page) {
        throw new Error('Page not found');
    }

    const before = page.toObject();

    Object.assign(page, data);
    page.lastEditedBy = adminId as any;
    await page.save();

    await AdminActivityLog.create({
        adminId,
        action: 'UPDATE',
        targetType: 'AUDIOBOOK',
        details: {
            before,
            after: page.toObject(),
            metadata: { pageId }
        }
    });

    return page;
};

export const deleteStaticPage = async (adminId: string, pageId: string) => {
    const page = await StaticPage.findById(pageId);
    if (!page) {
        throw new Error('Page not found');
    }

    await AdminActivityLog.create({
        adminId,
        action: 'DELETE',
        targetType: 'AUDIOBOOK',
        details: {
            before: page.toObject(),
            metadata: { pageId }
        }
    });

    await StaticPage.findByIdAndDelete(pageId);

    return { message: 'Page deleted successfully' };
};