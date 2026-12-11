import { Schema } from "mongoose";
import { CareerPost, JobCategory } from "../typings";

export const categorySchema = new Schema<JobCategory>(
  {
    jobcategory: {
      type: String,
      required: true,
      trim: true,
    },
    postRevision: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  {
    timestamps: true,
  },
);

categorySchema.index(
  { jobcategory: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
categorySchema.index({ jobcategory: "text" });

export const careerSchema = new Schema<CareerPost>(
  {
    jobTitle: {
      type: String,
      required: true,
      trim: true,
    },
    jobCategory: {
      type: Schema.Types.ObjectId,
      ref: "JobCategory",
      required: true,
    },
    shortDescription: {
      type: String,
      required: true,
      trim: true,
    },
    jobType: {
      type: String,
      enum: ["FullTime", "PartTime", "Contract"],
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "published", "closed"],
      default: "draft",
      required: true,
    },
    detailDescription: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      trim: true,
    },
    experience: {
      type: String,
    },
    salary: {
      type: String,
    },
    applicationDeadline: {
      type: Date,
    },
    applicationRevision: {
      type: Number,
      default: 0,
      select: false,
    },
    requirements: {
      type: [String],
      default: [],
    },
    responsibilities: {
      type: [String],
      default: [],
    },
    postedAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

careerSchema.index({ status: 1, isActive: 1, postedAt: -1 });
careerSchema.index({ updatedAt: -1, _id: -1 });
careerSchema.index({
  jobCategory: 1,
  status: 1,
  isActive: 1,
  postedAt: -1,
});
careerSchema.index({ status: 1, isActive: 1, applicationDeadline: 1 });
careerSchema.index({
  jobTitle: "text",
  shortDescription: "text",
  detailDescription: "text",
  location: "text",
});
