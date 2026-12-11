import { ApplicationError } from "../common/errors/application.error.js";
import {
  careerApplyIdSchema,
  careerApplyQuerySchema,
  checkCareerApplySchema,
  createCareerApplySchema,
  updateCareerApplySchema,
} from "../common/validators/career.validator.js";
import { CareerApplyDao, careerApplyDao } from "../daos/careerApply.dao.js";
import { CareerPostDao, careerPostDao } from "../daos/careerPost.dao.js";
import { CareerApplyStatus } from "../persistance/typings";
import {
  sendCareerApplicationReceivedEmail,
  sendCareerApplicationStatusEmail,
} from "../common/email/email.service.js";
import { pushNotificationService } from "./push-notification.service.js";

type CareerApplyDaoPort = Pick<
  CareerApplyDao,
  | "createCareerApply"
  | "findCareerApplies"
  | "findCareerApplyById"
  | "findCareerApplyByJobAndContact"
  | "updateCareerApplyById"
  | "deleteCareerApplyById"
>;
type CareerPostApplyPort = Pick<CareerPostDao, "findCareerPostById">;
interface CareerApplyEmailPort {
  sendReceived(data: {
    applicantName: string;
    applicantEmail: string;
    jobTitle: string;
    jobLocation?: string;
    applicationDate: string;
    applicationId: string;
    resume: string;
  }): Promise<{ applicantAccepted: boolean; internalAccepted: boolean }>;
  sendStatus(data: {
    applicantName: string;
    applicantEmail: string;
    jobTitle: string;
    status: "reviewed" | "shortlisted" | "rejected";
    applicationDate: string;
    applicationId: string;
  }): Promise<unknown>;
}

interface CareerApplicationPushPort {
  notifyNewCareerApplication(applicationId: string): Promise<void>;
}

const careerApplyEmail: CareerApplyEmailPort = {
  sendReceived: sendCareerApplicationReceivedEmail,
  sendStatus: sendCareerApplicationStatusEmail,
};

const allowedApplicationTransitions: Record<
  CareerApplyStatus,
  CareerApplyStatus[]
> = {
  pending: ["reviewed", "rejected"],
  reviewed: ["shortlisted", "rejected"],
  shortlisted: ["rejected"],
  rejected: [],
};

const duplicateCareerApplicationMessage =
  "You already have an active application for this position";

export class CareerApplyService {
  constructor(
    private readonly dao: CareerApplyDaoPort = careerApplyDao,
    private readonly careerPosts: CareerPostApplyPort = careerPostDao,
    private readonly email: CareerApplyEmailPort = careerApplyEmail,
    private readonly push: CareerApplicationPushPort =
      pushNotificationService,
  ) {}

  public async createCareerApply(data: unknown) {
    const validatedData = createCareerApplySchema.parse(data);
    await this.assertCareerApplicationAllowed(validatedData);
    const created = await this.dao.createCareerApply(validatedData);
    console.log("[career-application] record saved; triggering email");

    const applicationId = created._id?.toString();
    if (applicationId) {
      try {
        await this.push.notifyNewCareerApplication(applicationId);
      } catch (error) {
        const code =
          typeof error === "object" && error !== null && "code" in error
            ? String(error.code)
            : typeof error === "object" &&
                error !== null &&
                "statusCode" in error
              ? `HTTP_${String(error.statusCode)}`
              : error instanceof Error
                ? error.name
                : "UNKNOWN";
        console.error("Career application Web Push delivery failed", { code });
      }
    } else {
      console.error("Career application Web Push skipped", {
        reason: "Application ID is missing",
      });
    }

    let stage = "career-post-lookup";
    try {
      const post = await this.careerPosts.findCareerPostById(validatedData.jobId);
      stage = "send-received-email";
      const delivery = await this.email.sendReceived({
        applicantName: created.fullName,
        applicantEmail: created.email,
        jobTitle: post?.jobTitle ?? "the selected position",
        jobLocation: post?.location,
        applicationDate: (created.appliedAt ?? new Date()).toISOString(),
        applicationId: created._id?.toString() ?? "Unknown",
        resume: created.resume,
      });
      console.log("[career-application] email trigger returned", delivery);
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String(error.code)
          : error instanceof Error
            ? error.name
            : "UNKNOWN";
      console.error("Career application email trigger failed", { stage, code });
    }

    return created;
  }

  public async checkCareerApply(data: unknown): Promise<void> {
    const validatedData = checkCareerApplySchema.parse(data);
    await this.assertCareerApplicationAllowed(validatedData);
  }

  private async assertCareerApplicationAllowed(data: {
    jobId: string;
    email: string;
    phone: string;
  }): Promise<void> {
    const post = await this.careerPosts.findCareerPostById(data.jobId);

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

    const duplicate = await this.dao.findCareerApplyByJobAndContact(
      data.jobId,
      data.email,
      data.phone,
    );
    if (duplicate) {
      throw new ApplicationError(
        duplicateCareerApplicationMessage,
        409,
        "DUPLICATE_RESOURCE",
      );
    }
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

    if (validatedData.email || validatedData.phone) {
      const duplicate = await this.dao.findCareerApplyByJobAndContact(
        existing.jobId.toString(),
        validatedData.email ?? existing.email,
        validatedData.phone ?? existing.phone,
        validatedId,
      );

      if (duplicate) {
        throw new ApplicationError(
          duplicateCareerApplicationMessage,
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

    if (validatedData.status && validatedData.status !== "pending" && validatedData.status !== existing.status) {
      const post = await this.careerPosts.findCareerPostById(existing.jobId.toString());
      try {
        await this.email.sendStatus({
          applicantName: updated.fullName,
          applicantEmail: updated.email,
          jobTitle: post?.jobTitle ?? "the selected position",
          status: validatedData.status,
          applicationDate: updated.appliedAt.toISOString(),
          applicationId: updated._id?.toString() ?? validatedId,
        });
      } catch (error) {
        console.error("Career application status email failed", error);
      }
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
