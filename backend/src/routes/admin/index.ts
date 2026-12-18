import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth';
import { adminAuthRouter } from './auth';
import { dashboardRouter } from './dashboard';
import { enquiriesRouter } from './enquiries';
import { settingsRouter } from './settings';
import { branchesRouter } from './branches';
import { customersRouter } from './customers';
import { contentRouter } from './content';
import { auditRouter, usersRouter } from './users';

export const adminRouter = Router();
adminRouter.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
adminRouter.use('/auth', adminAuthRouter);
// Everything below requires an authenticated admin session
adminRouter.use(requireAdmin);
adminRouter.use('/dashboard', dashboardRouter);
adminRouter.use('/enquiries', enquiriesRouter);
adminRouter.use('/settings', settingsRouter);
adminRouter.use('/branches', branchesRouter);
adminRouter.use('/customers', customersRouter);
adminRouter.use('/content', contentRouter);
adminRouter.use('/users', usersRouter);
adminRouter.use('/audit-logs', auditRouter);
