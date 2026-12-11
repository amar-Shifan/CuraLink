import { Router } from 'express';
import * as ctrl from '../controllers/admin.controller.js';
import { auth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adminAppointmentsQuerySchema,
  adminDoctorsQuerySchema,
  adminUsersQuerySchema,
  rejectDoctorSchema,
} from '../validators/admin.validators.js';
import { idParams } from '../validators/common.js';

const router = Router();

router.use(auth, requireRole('admin'));

router.get('/stats', ctrl.getStats);

router.get('/doctors', validate({ query: adminDoctorsQuerySchema }), ctrl.listDoctors);
router.patch('/doctors/:id/approve', validate({ params: idParams }), ctrl.approveDoctor);
router.patch('/doctors/:id/reject', validate({ params: idParams, body: rejectDoctorSchema }), ctrl.rejectDoctor);

router.get('/users', validate({ query: adminUsersQuerySchema }), ctrl.listUsers);
router.patch('/users/:id/block', validate({ params: idParams }), ctrl.blockUser);
router.patch('/users/:id/unblock', validate({ params: idParams }), ctrl.unblockUser);

router.get('/appointments', validate({ query: adminAppointmentsQuerySchema }), ctrl.listAppointments);

export default router;
