import type { IProjectDocument } from '../models/Project.js';

export interface AuthUserPayload {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
      project?: IProjectDocument;
    }
  }
}
