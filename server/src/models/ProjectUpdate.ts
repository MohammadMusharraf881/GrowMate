import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IProjectUpdate {
  projectId: Types.ObjectId;
  authorId: Types.ObjectId;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProjectUpdateDocument extends IProjectUpdate, Document {}

const projectUpdateSchema = new Schema<IProjectUpdateDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
  },
  { timestamps: true }
);

projectUpdateSchema.index({ projectId: 1, createdAt: -1 });

export const ProjectUpdate = mongoose.model<IProjectUpdateDocument>(
  'ProjectUpdate',
  projectUpdateSchema
);
