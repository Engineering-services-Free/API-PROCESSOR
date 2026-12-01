import { z } from "zod";
import { paginationSchema } from "./service.validator.js";

const objectIdValue = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");
const dateInput = z.union([
  z.date(),
  z.iso.datetime({ offset: true }),
  z.iso.date(),
]);
const inputDate = dateInput.transform((value) =>
  value instanceof Date ? value : new Date(value),
);
const inclusiveRangeEndDate = dateInput.transform((value) => {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    date.setUTCHours(23, 59, 59, 999);
  }
  return date;
});
const optionalDate = inputDate.optional();
const queryBoolean = z.union([
  z.boolean(),
  z.enum(["true", "false"]).transform((value) => value === "true"),
]);

const dateRangeIssue = (
  start: Date | undefined,
  end: Date | undefined,
  startPath: string,
  endPath: string,
  context: z.RefinementCtx,
): void => {
  if (start && end && start > end) {
    context.addIssue({
      code: "custom",
      path: [endPath],
      message: `${endPath} must be greater than or equal to ${startPath}`,
    });
  }
};

const nonEmptyUpdate = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema.refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const careerCategoryIdSchema = z.strictObject({
  id: objectIdValue,
});

export const createCareerCategorySchema = z.strictObject({
  jobcategory: z.string().trim().min(1).max(100),
});

export const updateCareerCategorySchema = nonEmptyUpdate(
  createCareerCategorySchema.partial(),
);

export const careerCategoryQuerySchema = z.strictObject({
  ...paginationSchema.shape,
  search: z.string().trim().min(1).max(100).optional(),
  sortBy: z.enum(["jobcategory", "createdAt"]).default("jobcategory"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

const jobTypeSchema = z.enum(["FullTime", "PartTime", "Contract"]);
const careerPostStatusSchema = z.enum(["draft", "published", "closed"]);
const careerApplyStatusSchema = z.enum([
  "pending",
  "reviewed",
  "shortlisted",
  "rejected",
]);
const categoryIdsSchema = z
  .union([objectIdValue, z.array(objectIdValue).min(1).max(25)])
  .transform((value) => (Array.isArray(value) ? value : [value]));
const jobTypesSchema = z
  .union([jobTypeSchema, z.array(jobTypeSchema).min(1).max(3)])
  .transform((value) => (Array.isArray(value) ? value : [value]));

const careerPostFields = {
  jobTitle: z.string().trim().min(1).max(200),
  jobCategory: objectIdValue,
  shortDescription: z.string().trim().min(1).max(500),
  jobType: jobTypeSchema,
  detailDescription: z.string().trim().min(1).max(20000),
  location: z.string().trim().min(1).max(200).optional(),
  experience: z.string().trim().min(1).max(100).optional(),
  salary: z.string().trim().min(1).max(100).optional(),
  applicationDeadline: optionalDate,
  requirements: z.array(z.string().trim().min(1).max(500)).max(50).optional(),
  responsibilities: z
    .array(z.string().trim().min(1).max(500))
    .max(50)
    .optional(),
  postedAt: optionalDate,
};

const validateDeadlineAfterPostedAt = <
  T extends { postedAt?: Date; applicationDeadline?: Date },
>(
  value: T,
  context: z.RefinementCtx,
): void => {
  if (
    value.postedAt &&
    value.applicationDeadline &&
    value.applicationDeadline <= value.postedAt
  ) {
    context.addIssue({
      code: "custom",
      path: ["applicationDeadline"],
      message: "Application deadline must be later than the posted date",
    });
  }
};

export const createCareerPostSchema = z
  .strictObject({
    ...careerPostFields,
    status: careerPostStatusSchema.default("draft"),
  })
  .superRefine(validateDeadlineAfterPostedAt);

export const updateCareerPostSchema = nonEmptyUpdate(
  z
    .strictObject({
      ...careerPostFields,
      status: careerPostStatusSchema,
    })
    .partial(),
).superRefine(validateDeadlineAfterPostedAt);

export const careerPostIdSchema = z.strictObject({
  id: objectIdValue,
});

const publicCareerPostQueryFields = {
  ...paginationSchema.shape,
  jobCategory: categoryIdsSchema.optional(),
  jobType: jobTypesSchema.optional(),
  location: z.string().trim().min(1).max(100).optional(),
  experience: z.string().trim().min(1).max(100).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  startDate: inputDate.optional(),
  endDate: inclusiveRangeEndDate.optional(),
  deadlineStartDate: inputDate.optional(),
  deadlineEndDate: inclusiveRangeEndDate.optional(),
  sortBy: z
    .enum(["postedAt", "createdAt", "updatedAt", "jobTitle"])
    .default("postedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
};

const validateCareerPostDateRanges = (
  query: {
    startDate?: Date;
    endDate?: Date;
    deadlineStartDate?: Date;
    deadlineEndDate?: Date;
  },
  context: z.RefinementCtx,
): void => {
  dateRangeIssue(
    query.startDate,
    query.endDate,
    "startDate",
    "endDate",
    context,
  );
  dateRangeIssue(
    query.deadlineStartDate,
    query.deadlineEndDate,
    "deadlineStartDate",
    "deadlineEndDate",
    context,
  );
};

export const careerPostQuerySchema = z
  .strictObject({
    ...publicCareerPostQueryFields,
    status: careerPostStatusSchema.optional(),
    isActive: queryBoolean.optional(),
  })
  .superRefine(validateCareerPostDateRanges);

export const careerPublicPostQuerySchema = z
  .strictObject(publicCareerPostQueryFields)
  .superRefine(validateCareerPostDateRanges);

const applicantEmailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((email) => email.toLowerCase());

const applicantPhoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[0-9][0-9\s().-]{5,24}$/, "Invalid phone number")
  .refine((phone) => {
    const digitCount = phone.replace(/\D/g, "").length;
    return digitCount >= 7 && digitCount <= 15;
  }, "Phone number must contain between 7 and 15 digits");

const httpsResumeUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((value) => /^https:\/\//i.test(value), {
    message: "Resume URL must use HTTPS",
  });
const resumeStoragePathSchema = z
  .string()
  .trim()
  .min(3)
  .max(500)
  .regex(/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9._-]+)+$/)
  .refine(
    (value) =>
      value.split("/").every((segment) => segment !== "." && segment !== ".."),
    "Invalid resume storage path",
  );
const resumeReferenceSchema = z.union([
  httpsResumeUrlSchema,
  resumeStoragePathSchema,
]);

export const createCareerApplySchema = z.strictObject({
  jobId: objectIdValue,
  fullName: z.string().trim().min(2).max(150),
  email: applicantEmailSchema,
  phone: applicantPhoneSchema,
  bio: z.string().trim().max(2000).optional(),
  resume: resumeReferenceSchema,
});

export const checkCareerApplySchema = z.strictObject({
  jobId: objectIdValue,
  email: applicantEmailSchema,
  phone: applicantPhoneSchema,
});

export const updateCareerApplySchema = nonEmptyUpdate(
  z
    .strictObject({
      fullName: z.string().trim().min(2).max(150),
      email: applicantEmailSchema,
      phone: applicantPhoneSchema,
      bio: z.string().trim().max(2000),
      resume: resumeReferenceSchema,
      status: careerApplyStatusSchema,
    })
    .partial(),
);

export const careerApplyIdSchema = z.strictObject({
  id: objectIdValue,
});

export const careerApplyQuerySchema = z
  .strictObject({
    ...paginationSchema.shape,
    jobId: objectIdValue.optional(),
    jobCategory: objectIdValue.optional(),
    status: careerApplyStatusSchema.optional(),
    email: applicantEmailSchema.optional(),
    search: z.string().trim().min(1).max(100).optional(),
    startDate: inputDate.optional(),
    endDate: inclusiveRangeEndDate.optional(),
    sortBy: z
      .enum(["appliedAt", "createdAt", "updatedAt"])
      .default("appliedAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .superRefine((query, context) => {
    dateRangeIssue(
      query.startDate,
      query.endDate,
      "startDate",
      "endDate",
      context,
    );
  });
