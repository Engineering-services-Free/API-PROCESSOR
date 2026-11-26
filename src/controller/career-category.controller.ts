import type { NextFunction, Request, Response } from "express";
import { careerCategoryService } from "../service/index.js";
import { ApplicationError } from "../common/errors/application.error.js";

const getIdParam = (req: Request): string => {
  const { id } = req.params;

  if (typeof id !== "string") {
    throw new ApplicationError("Invalid resource ID", 400, "INVALID_ID");
  }

  return id;
};

export class CareerCategoryController {
  public async getCareerCategories(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await careerCategoryService.getCareerCategories(req.query);

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getCareerCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const category = await careerCategoryService.getCareerCategoryById(
        getIdParam(req),
      );

      res.status(200).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  }

  public async createCareerCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const category = await careerCategoryService.createCareerCategory(
        req.body,
      );

      res.status(201).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  }

  public async updateCareerCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const category = await careerCategoryService.updateCareerCategory(
        getIdParam(req),
        req.body,
      );

      res.status(200).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  }

  public async deleteCareerCategory(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const category = await careerCategoryService.deleteCareerCategory(
        getIdParam(req),
      );

      res.status(200).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  }
}

export const careerCategoryController = new CareerCategoryController();