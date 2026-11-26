import { ApplicationError } from "../common/errors/application.error.js";
import {
  careerPostIdSchema,
  careerPostQuerySchema,
  careerPublicPostQuerySchema,
  createCareerPostSchema,
  updateCareerPostSchema,
} from "../common/validators/career.validator.js";
import {
  CareerPostDao,
  careerPostDao,
} from "../daos/careerPost.dao.js";
import {
  CareerCategoryDao,
  careerCategoryDao,
} from "../daos/careerCategory.dao.js";
import { CareerPostStatus } from "../persistance/typings";

type CareerPostDaoPort = Pick<
  CareerPostDao,
  | "createCareerPost"
  | "findCareerPosts"
  | "findCareerPostById"
  | "findPublicCareerPostById"
  | "updateCareerPostById"
  | "deleteCareerPostIfUnused"
>;
type CareerCategoryPostPort = Pick<
  CareerCategoryDao,
  "findCareerCategoryById"
>;
const allowedPostTransitions: Record<CareerPostStatus, CareerPostStatus[]> = {
  draft: ["published"],
  published: ["closed"],
  closed: ["published"],
};

export class CareerPostService {
  constructor(
    private readonly dao: CareerPostDaoPort = careerPostDao,
    private readonly categories: CareerCategoryPostPort = careerCategoryDao,
  ) {}

  private async ensureCategoryExists(id: string): Promise<void> {
    const category = await this.categories.findCareerCategoryById(id);
    if (!category) {
      throw new ApplicationError(
        "Career category not found",
        404,
        "NOT_FOUND",
      );
    }
  }

  private ensureStatusTransition(
    current: CareerPostStatus,
    next: CareerPostStatus,
  ): void {
    if (current !== next && !allowedPostTransitions[current].includes(next)) {
      throw new ApplicationError(
        `Career post cannot transition from ${current} to ${next}`,
        409,
        "INVALID_STATE_TRANSITION",
      );
    }
  }

  public async createCareerPost(data: unknown) {
    const validatedData = createCareerPostSchema.parse(data);
    await this.ensureCategoryExists(validatedData.jobCategory);

    if (validatedData.status === "published") {
      this.ensurePublishable(validatedData);
    }

    return this.dao.createCareerPost({
      ...validatedData,
      isActive: validatedData.status === "published",
    });
  }

  private ensurePublishable(post: {
    jobTitle: string;
    jobCategory: string;
    shortDescription: string;
    jobType: string;
    detailDescription: string;
    postedAt?: Date;
    applicationDeadline?: Date;
  }): void {
    const requiredFields = [
      post.jobTitle,
      post.jobCategory,
      post.shortDescription,
      post.jobType,
      post.detailDescription,
    ];

    if (requiredFields.some((field) => field.trim().length === 0)) {
      throw new ApplicationError(
        "Career post is missing required details for publishing",
        400,
        "VALIDATION_ERROR",
      );
    }

    if (
      post.applicationDeadline &&
      (post.applicationDeadline <= new Date() ||
        (post.postedAt && post.applicationDeadline <= post.postedAt))
    ) {
      throw new ApplicationError(
        "Career post application deadline must be in the future and later than the posted date",
        400,
        "VALIDATION_ERROR",
      );
    }
  }

  public async getCareerPosts(query: unknown) {
    const validatedQuery = careerPostQuerySchema.parse(query);
    const {
      page,
      limit,
      jobCategory,
      jobType,
      status,
      isActive,
      search,
      location,
      experience,
      startDate,
      endDate,
      deadlineStartDate,
      deadlineEndDate,
      sortBy,
      sortOrder,
    } = validatedQuery;

    return this.dao.findCareerPosts({
      page,
      limit,
      sortBy,
      sortOrder,
      filter: {
        jobCategory,
        jobType,
        status,
        isActive,
        search,
        location,
        experience,
        startDate,
        endDate,
        deadlineStartDate,
        deadlineEndDate,
      },
    });
  }

  public async getPublicCareerPosts(query: unknown) {
    const validatedQuery = careerPublicPostQuerySchema.parse(query);
    const {
      page,
      limit,
      jobCategory,
      jobType,
      search,
      location,
      experience,
      startDate,
      endDate,
      deadlineStartDate,
      deadlineEndDate,
      sortBy,
      sortOrder,
    } = validatedQuery;

    return this.dao.findCareerPosts({
      page,
      limit,
      sortBy,
      sortOrder,
      filter: {
        jobCategory,
        jobType,
        search,
        location,
        experience,
        startDate,
        endDate,
        deadlineStartDate,
        deadlineEndDate,
        status: "published",
        isActive: true,
        excludeExpired: true,
      },
    });
  }

  public async getCareerPostById(id: string) {
    const { id: validatedId } = careerPostIdSchema.parse({ id });
    const post = await this.dao.findCareerPostById(validatedId);

    if (!post) {
      throw new ApplicationError("Career post not found", 404, "NOT_FOUND");
    }

    return post;
  }

  public async getPublicCareerPostById(id: string) {
    const { id: validatedId } = careerPostIdSchema.parse({ id });
    const post = await this.dao.findPublicCareerPostById(validatedId);

    if (!post) {
      throw new ApplicationError("Career post not found", 404, "NOT_FOUND");
    }

    return post;
  }

  public async updateCareerPost(id: string, data: unknown) {
    const { id: validatedId } = careerPostIdSchema.parse({ id });
    const validatedData = updateCareerPostSchema.parse(data);
    const existing = await this.dao.findCareerPostById(validatedId);

    if (!existing) {
      throw new ApplicationError("Career post not found", 404, "NOT_FOUND");
    }

    if (validatedData.jobCategory) {
      await this.ensureCategoryExists(validatedData.jobCategory);
    }

    const nextStatus = validatedData.status ?? existing.status;
    this.ensureStatusTransition(existing.status, nextStatus);

    if (nextStatus === "published") {
      this.ensurePublishable({
        jobTitle: validatedData.jobTitle ?? existing.jobTitle,
        jobCategory: validatedData.jobCategory ?? existing.jobCategory.toString(),
        shortDescription:
          validatedData.shortDescription ?? existing.shortDescription,
        jobType: validatedData.jobType ?? existing.jobType,
        detailDescription:
          validatedData.detailDescription ?? existing.detailDescription,
        postedAt: validatedData.postedAt ?? existing.postedAt,
        applicationDeadline:
          validatedData.applicationDeadline ?? existing.applicationDeadline,
      });
    }

    const updated = await this.dao.updateCareerPostById(
      validatedId,
      {
        ...validatedData,
        isActive: nextStatus === "published",
      },
      existing.status,
    );

    if (!updated) {
      throw new ApplicationError(
        "Career post changed while being updated; reload and try again",
        409,
        "CONCURRENT_MODIFICATION",
      );
    }

    return updated;
  }

  public async deleteCareerPost(id: string) {
    const { id: validatedId } = careerPostIdSchema.parse({ id });
    const result = await this.dao.deleteCareerPostIfUnused(validatedId);
    if (result.hasApplications) {
      throw new ApplicationError(
        "Career post cannot be deleted while applications exist",
        409,
        "RESOURCE_IN_USE",
      );
    }

    if (!result.post) {
      throw new ApplicationError(
        "Career post no longer exists",
        404,
        "NOT_FOUND",
      );
    }

    return result.post;
  }
}

export const careerPostService = new CareerPostService();
