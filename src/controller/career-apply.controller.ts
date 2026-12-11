import type { NextFunction, Request, Response } from "express";
import { careerApplyService } from "../service/index.js";
import { ApplicationError } from "../common/errors/application.error.js";

const getIdParam = (req: Request): string => {
  const { id } = req.params;

  if (typeof id !== "string") {
    throw new ApplicationError("Invalid resource ID", 400, "INVALID_ID");
  }

  return id;
};

export class CareerApplyController {
  public async checkCareerApply(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await careerApplyService.checkCareerApply(req.body);

      res.status(200).json({
        success: true,
        data: { eligible: true },
      });
    } catch (error) {
      next(error);
    }
  }

  public async createCareerApply(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> { 
    try {
      const application = await careerApplyService.createCareerApply(req.body);
 
      res.status(201).json({
        success: true,
        message: "Career application submitted",
        data: application,
      });
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : error instanceof Error
            ? error.name
            : "UNKNOWN";
      console.error("[career-application] request failed before completion", {
        code,
      });
      next(error);
    }
  }

  public async getCareerApplies(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const result = await careerApplyService.getCareerApplies(req.query);

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  }

  public async getCareerApply(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const application = await careerApplyService.getCareerApplyById(
        getIdParam(req),
      );

      res.status(200).json({ success: true, data: application });
    } catch (error) {
      next(error);
    }
  }

  public async updateCareerApply(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const application = await careerApplyService.updateCareerApply(
        getIdParam(req),
        req.body,
      );

      res.status(200).json({ success: true, data: application });
    } catch (error) {
      next(error);
    }
  }

  public async deleteCareerApply(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const application = await careerApplyService.deleteCareerApply(
        getIdParam(req),
      );

      res.status(200).json({
        success: true,
        data: { deleted: Boolean(application) },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const careerApplyController = new CareerApplyController();
