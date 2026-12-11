import { Types } from "mongoose";

export type JobType = "FullTime" | "PartTime" | "Contract";
export type CareerPostStatus = "draft" | "published" | "closed";
export type CareerApplyStatus =
  | "pending"
  | "reviewed"
  | "shortlisted"
  | "rejected";

export interface JobCategory {
  jobcategory: string;
  postRevision?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CareerPost {
  jobTitle: string;
  jobCategory: Types.ObjectId;
  shortDescription: string;
  jobType: JobType;
  status: CareerPostStatus;
  detailDescription: string;
  location?: string;
  experience?: string;
  salary?: string;
  applicationDeadline?: Date;
  applicationRevision?: number;
  requirements?: string[];
  responsibilities?: string[];
  postedAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CareerApply {
  _id?: Types.ObjectId;
  jobId: Types.ObjectId;
  fullName: string;
  email: string;
  phone: string;
  bio?: string;
  resume: string;
  status: CareerApplyStatus;
  appliedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
