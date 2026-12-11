import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

import { dashboardService } from "../service/dashboard.service.js";

const dashboardQuerySchema = z.object({
  period: z.enum(["today", "7d", "30d", "90d"]).default("30d"),
});

export class DashboardController {
  public async getDashboard(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { period } = dashboardQuerySchema.parse(req.query);
      const dashboard = await dashboardService.getDashboard(period);

      res.status(200).json({
        success: true,
        message: "Dashboard data retrieved successfully",
        data: dashboard,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const dashboardController = new DashboardController();
