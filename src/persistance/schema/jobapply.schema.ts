import { Schema } from "mongoose";
import { CareerApply } from "../typings";

export const jobApply_Schema = new Schema<CareerApply>(
    {
        jobId: {
            type: Schema.Types.ObjectId,
            ref: "CareerPost",
            required: true,
        },
        fullName: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
        phone: {
            type: String,
            required: true,
            trim: true,
        },
        bio: {
            type: String,
            trim: true,
        },
        resume: {
            type: String,
            required: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ["pending", "reviewed", "shortlisted", "rejected"],
            default: "pending",
            required: true,
        },
        appliedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

jobApply_Schema.index({ jobId: 1, email: 1 }, { unique: true });
jobApply_Schema.index({ jobId: 1, status: 1, appliedAt: -1 });
jobApply_Schema.index({ status: 1, appliedAt: -1 });
jobApply_Schema.index({ fullName: "text", email: "text" });

