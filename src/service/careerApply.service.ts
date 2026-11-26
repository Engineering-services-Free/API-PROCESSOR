import { ApplicationError } from "../common/errors/application.error.js";
import {
  careerApplyIdSchema,
  careerApplyQuerySchema,
  createCareerApplySchema,
  updateCareerApplySchema,
} from "../common/validators/career.validator.js";
import {
  CareerApplyDao,
  careerApplyDao,
} from "../daos/careerApply.dao.js";
import {
  CareerPostDao,
  careerPostDao,
} from "../daos/careerPost.dao.js";
import { CareerApplyStatus } from "../persistance/typings";

type CareerApplyDaoPort = Pick<
  CareerApplyDao,
  | "createCareerApply"
  | "findCareerApplies"
  | "findCareerApplyById"
  | "findCareerApplyByJobAndEmail"
  | "updateCareerApplyById"
  | "deleteCareerApplyById"
>;
type CareerPostApplyPort = Pick<
  CareerPostDao,
  "findCareerPostById"
>;

const allowedApplicationTransitions: Record<
  CareerApplyStatus,
  CareerApplyStatus[]
> = {
  pending: ["reviewed", "rejected"],
  reviewed: ["shortlisted", "rejected"],
  shortlisted: ["rejected"],
  rejected: [],
};

export class CareerApplyService {
  constructor(
    private readonly dao: CareerApplyDaoPort = careerApplyDao,
    private readonly careerPosts: CareerPostApplyPort = careerPostDao,
  ) {}

  public async createCareerApply(data: unknown) {
    const validatedData = createCareerApplySchema.parse(data);
    const post = await this.careerPosts.findCareerPostById(
      validatedData.jobId,
    );

    if (!post) {
      throw new ApplicationError("Career post not found", 404, "NOT_FOUND");
    }

    if (
      post.status !== "published" ||
      !post.isActive ||
      (post.applicationDeadline &&
        post.applicationDeadline.getTime() <= Date.now())
    ) {
      throw new ApplicationError(
        "Applications are not open for this career post",
        409,
        "CAREER_POST_NOT_OPEN",
      );
    }

    const duplicate = await this.dao.findCareerApplyByJobAndEmail(
      validatedData.jobId,
      validatedData.email,
    );
    if (duplicate) {
      throw new ApplicationError(
        "An application for this job already exists for this email",
        409,
        "DUPLICATE_RESOURCE",
      );
    }

    return this.dao.createCareerApply(validatedData);
  }

  public async getCareerApplies(query: unknown) {
    const validatedQuery = careerApplyQuerySchema.parse(query);
    const {
      page,
      limit,
      jobId,
      jobCategory,
      status,
      email,
      search,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    } = validatedQuery;

    return this.dao.findCareerApplies({
      page,
      limit,
      sortBy,
      sortOrder,
      filter: {
        jobId,
        jobCategory,
        status,
        email,
        search,
        startDate,
        endDate,
      },
    });
  }

  public async getCareerApplyById(id: string) {
    const { id: validatedId } = careerApplyIdSchema.parse({ id });
    const application = await this.dao.findCareerApplyById(validatedId);

    if (!application) {
      throw new ApplicationError(
        "Career application not found",
        404,
        "NOT_FOUND",
      );
    }

    return application;
  }

  public async updateCareerApply(id: string, data: unknown) {
    const { id: validatedId } = careerApplyIdSchema.parse({ id });
    const validatedData = updateCareerApplySchema.parse(data);
    const existing = await this.dao.findCareerApplyById(validatedId);

    if (!existing) {
      throw new ApplicationError(
        "Career application not found",
        404,
        "NOT_FOUND",
      );
    }

    if (validatedData.email && validatedData.email !== existing.email) {
      const duplicate = await this.dao.findCareerApplyByJobAndEmail(
        existing.jobId.toString(),
        validatedData.email,
        validatedId,
      );

      if (duplicate) {
        throw new ApplicationError(
          "An application for this job already exists for this email",
          409,
          "DUPLICATE_RESOURCE",
        );
      }
    }

    if (validatedData.status && validatedData.status !== existing.status) {
      if (
        !allowedApplicationTransitions[existing.status].includes(
          validatedData.status,
        )
      ) {
        throw new ApplicationError(
          `Career application cannot transition from ${existing.status} to ${validatedData.status}`,
          409,
          "INVALID_STATE_TRANSITION",
        );
      }
    }

    const updated = await this.dao.updateCareerApplyById(
      validatedId,
      validatedData,
      existing.status,
    );
    if (!updated) {
      throw new ApplicationError(
        "Career application changed while being updated; reload and try again",
        409,
        "CONCURRENT_MODIFICATION",
      );
    }

    return updated;
  }

  public async deleteCareerApply(id: string) {
    const { id: validatedId } = careerApplyIdSchema.parse({ id });
    const deleted = await this.dao.deleteCareerApplyById(validatedId);

    if (!deleted) {
      throw new ApplicationError(
        "Career application not found",
        404,
        "NOT_FOUND",
      );
    }

    return deleted;
  }
}

export const careerApplyService = new CareerApplyService();
