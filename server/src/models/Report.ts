import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IReport {
  reporterId: Types.ObjectId;
  targetType: 'project' | 'user';
  targetId: Types.ObjectId;
  reason: 'spam' | 'harassment' | 'misleading' | 'inappropriate' | 'other';
  details?: string;
  status: 'open' | 'reviewed';
  createdAt: Date;
}

export interface IReportDocument extends IReport, Document {}

const reportSchema = new Schema<IReportDocument>(
  {
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['project', 'user'], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    reason: {
      type: String,
      enum: ['spam', 'harassment', 'misleading', 'inappropriate', 'other'],
      required: true,
    },
    details: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: ['open', 'reviewed'], default: 'open' },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });

export const Report = mongoose.model<IReportDocument>('Report', reportSchema);
