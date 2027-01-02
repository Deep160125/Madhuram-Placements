import { Router } from 'express';
import {
  requireAuth,
  requireRoles,
  type AuthenticatedRequest,
} from '../middleware/auth.middleware.ts';
import { AdminAuditLogModel, UserModel } from '../models/index.ts';
import { ADMIN_ROLES, USER_ROLES, type UserRole } from '../models/roles.ts';
import { serializeSafeUser } from '../utils/security.ts';
import { adminUpdateRolesSchema } from '../utils/validation.ts';

const router = Router();

// Every admin route enforces authentication AND backend RBAC role checks
router.use(requireAuth);

/**
 * GET /api/admin/users
 * Accessible only to authorised administrative roles.
 */
router.get('/users', requireRoles(ADMIN_ROLES), async (_req, res) => {
  const users = await UserModel.find().sort({ createdAt: -1 }).limit(100);
  res.json({
    ok: true,
    users: users.map((u) => serializeSafeUser(u, null)),
  });
});

/**
 * PATCH /api/admin/users/:userId/roles
 * Only Super Admin can assign/modify administrative roles. Logs to adminauditlogs.
 */
router.patch(
  '/users/:userId/roles',
  requireRoles([USER_ROLES.SUPER_ADMIN]),
  async (req: AuthenticatedRequest, res) => {
    const parsed = adminUpdateRolesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Invalid roles payload.' });
      return;
    }

    const user = await UserModel.findById(req.params.userId);
    if (!user) {
      res.status(404).json({ ok: false, message: 'User not found.' });
      return;
    }

    const previousRoles = [...user.roles];
    user.roles = parsed.data.roles as UserRole[];
    await user.save();

    await AdminAuditLogModel.create({
      actorUserId: req.auth!.userId,
      actorRoles: req.auth!.roles,
      action: 'UPDATE_USER_ROLES',
      targetCollection: 'users',
      targetDocumentId: user._id,
      summary: `Updated roles for user ${user._id.toString()}`,
      metadata: { previousRoles, nextRoles: user.roles },
    });

    res.json({
      ok: true,
      user: serializeSafeUser(user, null),
    });
  }
);

export default router;
