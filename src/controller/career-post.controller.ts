import type { NextFunction, Request, Response } from "express";
import { careerPostService } from "../service/index.js";
import { ApplicationError } from "../common/errors/application.error.js";

const getIdParam = (req: Request): string => {
  const { id } = req.params;

  if (typeof id !== "string") {
    throw new ApplicationError("Invalid resource ID", 400, "INVALID_ID");
  }

  return id;
};

export class CareerPostController {
  public async getPublicCareerPosts(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await careerPostService.getPublicCareerPosts(req.query);

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getPublicCareerPost(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const post = await careerPostService.getPublicCareerPostById(
        getIdParam(req),
      );

      res.status(200).json({ success: true, data: post });
    } catch (error) {
      next(error);
    }
  }

  public async getAdminCareerPosts(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await careerPostService.getCareerPosts(req.query);

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  public async createCareerPost(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const post = await careerPostService.createCareerPost(req.body);

      res.status(201).json({ success: true, data: post });
    } catch (error) {
      next(error);
    }
  }

  public async getCareerPost(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const post = await careerPostService.getCareerPostById(getIdParam(req));

      res.status(200).json({ success: true, data: post });
    } catch (error) {
      next(error);
    }
  }

  public async updateCareerPost(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const post = await careerPostService.updateCareerPost(
        getIdParam(req),
        req.body,
      );

      res.status(200).json({ success: true, data: post });
    } catch (error) {
      next(error);
    }
  }

  public async deleteCareerPost(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const post = await careerPostService.deleteCareerPost(getIdParam(req));

      res.status(200).json({ success: true, data: post });
    } catch (error) {
      next(error);
    }
  }
}

export const careerPostController = new CareerPostController();
