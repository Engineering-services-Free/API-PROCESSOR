import { Types } from "mongoose";

export interface CareerApplicationNotification {
  _id?: Types.ObjectId;
  applicationId: Types.ObjectId;
  applicantName: string;
  jobTitle: string;
  readAt: Date | null;
  clearedAt: Date | null;
  createdAt: Date;
}
