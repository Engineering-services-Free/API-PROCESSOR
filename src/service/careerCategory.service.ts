import { ApplicationError } from "../common/errors/application.error.js";
import {
  careerCategoryIdSchema,
  careerCategoryQuerySchema,
  createCareerCategorySchema,
  updateCareerCategorySchema,
} from "../common/validators/career.validator.js";
import {
  CareerCategoryDao,
  careerCategoryDao,
} from "../daos/careerCategory.dao.js";

type CareerCategoryDaoPort = Pick<
  CareerCategoryDao,
  | "createCareerCategory"
  | "findCareerCategories"
  | "findCareerCategoryById"
  | "findCareerCategoryByName"
  | "updateCareerCategoryById"
  | "deleteCareerCategoryIfUnused"
>;

export class CareerCategoryService {
  constructor(private readonly dao: CareerCategoryDaoPort = careerCategoryDao) {}

  public async createCareerCategory(data: unknown) {
    const validatedData = createCareerCategorySchema.parse(data);
    const duplicate = await this.dao.findCareerCategoryByName(
      validatedData.jobcategory,
    );

    if (duplicate) {
      throw new ApplicationError(
        "Career category already exists",
        409,
        "DUPLICATE_RESOURCE",
      );
    }

    return this.dao.createCareerCategory(validatedData);
  }

  public async getCareerCategories(query: unknown) {
    const validatedQuery = careerCategoryQuerySchema.parse(query);

    return this.dao.findCareerCategories(validatedQuery);
  }

  public async getCareerCategoryById(id: string) {
    const { id: validatedId } = careerCategoryIdSchema.parse({ id });
    const category = await this.dao.findCareerCategoryById(validatedId);

    if (!category) {
      throw new ApplicationError("Career category not found", 404, "NOT_FOUND");
    }

    return category;
  }

  public async updateCareerCategory(id: string, data: unknown) {
    const { id: validatedId } = careerCategoryIdSchema.parse({ id });
    const validatedData = updateCareerCategorySchema.parse(data);
    const existing = await this.dao.findCareerCategoryById(validatedId);

    if (!existing) {
      throw new ApplicationError("Career category not found", 404, "NOT_FOUND");
    }

    if (
      validatedData.jobcategory &&
      validatedData.jobcategory.toLowerCase() !==
        existing.jobcategory.toLowerCase()
    ) {
      const duplicate = await this.dao.findCareerCategoryByName(
        validatedData.jobcategory,
      );

      if (duplicate) {
        throw new ApplicationError(
          "Career category already exists",
          409,
          "DUPLICATE_RESOURCE",
        );
      }
    }

    const updated = await this.dao.updateCareerCategoryById(
      validatedId,
      validatedData,
    );

    if (!updated) {
      throw new ApplicationError(
        "Career category no longer exists",
        404,
        "NOT_FOUND",
      );
    }

    return updated;
  }

  public async deleteCareerCategory(id: string) {
    const { id: validatedId } = careerCategoryIdSchema.parse({ id });
    const result = await this.dao.deleteCareerCategoryIfUnused(validatedId);
    if (result.hasCareerPosts) {
      throw new ApplicationError(
        "Career category cannot be deleted while career posts use it",
        409,
        "RESOURCE_IN_USE",
      );
    }

    if (!result.category) {
      throw new ApplicationError(
        "Career category no longer exists",
        404,
        "NOT_FOUND",
      );
    }

    return result.category;
  }
}

export const careerCategoryService = new CareerCategoryService();
