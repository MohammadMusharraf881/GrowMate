import mongoose, { Schema, Document, Types } from 'mongoose';

export type ReviewStatus = 'approved' | 'hidden';

export interface IReview {
  projectId: Types.ObjectId;
  reviewerId: Types.ObjectId;
  revieweeId: Types.ObjectId;
  overallRating: number;
  communicationRating: number;
  reliabilityRating: number;
  contributionRating: number;
  collaborationRating: number;
  comment: string;
  status: ReviewStatus;
  reportCount: number;
  reportedBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IReviewDocument extends IReview, Document {}

const reviewSchema = new Schema<IReviewDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    reviewerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    revieweeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    overallRating: { type: Number, required: true, min: 1, max: 5 },
    communicationRating: { type: Number, required: true, min: 1, max: 5 },
    reliabilityRating: { type: Number, required: true, min: 1, max: 5 },
    contributionRating: { type: Number, required: true, min: 1, max: 5 },
    collaborationRating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1200 },
    status: {
      type: String,
      enum: ['approved', 'hidden'],
      default: 'approved',
    },
    reportCount: { type: Number, default: 0 },
    reportedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

reviewSchema.index({ projectId: 1, reviewerId: 1, revieweeId: 1 }, { unique: true });
reviewSchema.index({ revieweeId: 1, status: 1, createdAt: -1 });
reviewSchema.index({ projectId: 1, status: 1, createdAt: -1 });

export const Review = mongoose.model<IReviewDocument>('Review', reviewSchema);
