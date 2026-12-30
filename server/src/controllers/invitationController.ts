import { Request, Response, NextFunction } from 'express';
import * as invitationService from '../services/invitationService.js';
import type { InvitationStatus } from '../models/Invitation.js';
import { getParam } from '../utils/objectId.js';

export async function sendInvitation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invitation = await invitationService.sendInvitation(req.user!.id, req.body);
    res.status(201).json({ success: true, data: { invitation } });
  } catch (err) {
    next(err);
  }
}

export async function getReceivedInvitations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status =
      typeof req.query.status === 'string' && req.query.status
        ? (req.query.status as InvitationStatus)
        : undefined;
    const invitations = await invitationService.listReceivedInvitations(req.user!.id, status);
    res.status(200).json({ success: true, data: { invitations } });
  } catch (err) {
    next(err);
  }
}

export async function getSentInvitations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const status =
      typeof req.query.status === 'string' && req.query.status
        ? (req.query.status as InvitationStatus)
        : undefined;
    const projectId =
      typeof req.query.projectId === 'string' && req.query.projectId
        ? req.query.projectId
        : undefined;
    const invitations = await invitationService.listSentInvitations(
      req.user!.id,
      status,
      projectId
    );
    res.status(200).json({ success: true, data: { invitations } });
  } catch (err) {
    next(err);
  }
}

export async function acceptInvitation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invitation = await invitationService.acceptInvitation(
      getParam(req.params.id),
      req.user!.id
    );
    res.status(200).json({ success: true, data: { invitation } });
  } catch (err) {
    next(err);
  }
}

export async function declineInvitation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invitation = await invitationService.declineInvitation(
      getParam(req.params.id),
      req.user!.id
    );
    res.status(200).json({ success: true, data: { invitation } });
  } catch (err) {
    next(err);
  }
}

export async function withdrawInvitation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const invitation = await invitationService.withdrawInvitation(
      getParam(req.params.id),
      req.user!.id
    );
    res.status(200).json({ success: true, data: { invitation } });
  } catch (err) {
    next(err);
  }
}
