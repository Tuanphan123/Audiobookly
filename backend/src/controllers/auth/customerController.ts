import type { Response } from 'express';
import { AuthRequest } from '../../middlewares/authMiddleware';
import * as customerService from '../../services/auth/customerService';

export const getAllCustomersController = async (req: AuthRequest, res: Response) => {
  try {
    const {
      status,
      role,
      startDate,
      endDate,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20
    } = req.query;

    console.log('🔍 Filters received:', { status, role, search });

    const filters: any = {
      page: typeof page === 'string' ? parseInt(page) : Number(page),
      limit: typeof limit === 'string' ? parseInt(limit) : Number(limit),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc'
    };

    if (status && typeof status === 'string') {
      filters.status = status;
    }

    if (role && typeof role === 'string') {
      filters.role = role;
    }

    if (search && typeof search === 'string') {
      filters.search = search;
    }

    if (startDate && typeof startDate === 'string') {
      filters.startDate = new Date(startDate);
    }

    if (endDate && typeof endDate === 'string') {
      filters.endDate = new Date(endDate);
    }

    const result = await customerService.getAllCustomers(filters);

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getCustomerDetailController = async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.params.id as string;
    const customer = await customerService.getCustomerDetail(customerId);

    res.status(200).json({
      success: true,
      data: customer
    });
  } catch (error: any) {
    res.status(404).json({
      success: false,
      message: error.message
    });
  }
};

export const getCustomerStatsController = async (req: AuthRequest, res: Response) => {
  try {
    const stats = await customerService.getCustomerStats();

    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const updateCustomerStatusController = async (req: AuthRequest, res: Response) => {
  try {
    const managerId = req.userId as string;
    const customerId = req.params.id as string;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean'
      });
    }

    const customer = await customerService.updateCustomerStatus(
      managerId,
      customerId,
      isActive,
      req.ip,
      req.get('user-agent')
    );

    res.status(200).json({
      success: true,
      message: 'Customer status updated',
      data: customer
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const exportCustomersController = async (req: AuthRequest, res: Response) => {
  try {
    const {
      status,
      startDate,
      endDate,
      search
    } = req.query;

    const filters: any = {};

    if (status && typeof status === 'string') {
      filters.status = status;
    }

    if (search && typeof search === 'string') {
      filters.search = search;
    }

    if (startDate && typeof startDate === 'string') {
      filters.startDate = new Date(startDate);
    }

    if (endDate && typeof endDate === 'string') {
      filters.endDate = new Date(endDate);
    }

    const csv = await customerService.exportCustomersToCSV(filters);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=customers-${Date.now()}.csv`);
    res.status(200).send(csv);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const getCustomerOrdersController = async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.params.id as string;
    const orders = await customerService.getCustomerOrders(customerId);

    res.status(200).json({
      success: true,
      data: orders
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

export const sendCustomerEmailController = async (req: AuthRequest, res: Response) => {
  try {
    const customerId = req.params.id as string;
    const { subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({
        success: false,
        message: 'Subject and message are required'
      });
    }

    await customerService.sendCustomerEmail(customerId, subject, message);

    res.status(200).json({
      success: true,
      message: 'Email sent successfully'
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};