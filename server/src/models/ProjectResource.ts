import mongoose, { Schema, Document, Types } from 'mongoose';

export type ResourceType = 'github' | 'figma' | 'docs' | 'demo' | 'other';

export interface IProjectResource {
  projectId: Types.ObjectId;
  title: string;
  type: ResourceType;
  url: string;
  addedBy: Types.ObjectId;
  createdAt: Date;
}

export interface IProjectResourceDocument extends IProjectResource, Document {}

const projectResourceSchema = new Schema<IProjectResourceDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    type: {
      type: String,
      enum: ['github', 'figma', 'docs', 'demo', 'other'],
      default: 'other',
    },
    url: { type: String, required: true, trim: true, maxlength: 500 },
    addedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

projectResourceSchema.index({ projectId: 1, createdAt: -1 });

export const ProjectResource = mongoose.model<IProjectResourceDocument>(
  'ProjectResource',
  projectResourceSchema
);
