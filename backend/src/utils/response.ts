import { Response } from 'express';

export class ApiResponse {
    static success(res: Response, data: any, message: string = 'Success', statusCode: number = 200) {
        return res.status(statusCode).json({
            success: true,
            message,
            data
        });
    }

    static error(res: Response, message: string, statusCode: number = 400, errors?: any) {
        return res.status(statusCode).json({
            success: false,
            message,
            ...(errors && { errors })
        });
    }

    static created(res: Response, data: any, message: string = 'Created successfully') {
        return this.success(res, data, message, 201);
    }

    static deleted(res: Response, message: string = 'Deleted successfully') {
        return res.status(200).json({
            success: true,
            message
        });
    }

    static pagination(res: Response, data: any, pagination: any, message: string = 'Success') {
        return res.status(200).json({
            success: true,
            message,
            data,
            pagination
        });
    }
}