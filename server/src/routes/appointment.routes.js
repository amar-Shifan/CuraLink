import { Router } from 'express';
import * as ctrl from '../controllers/appointment.controller.js';
import { auth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createAppointmentSchema, verifyPaymentSchema } from '../validators/appointment.validators.js';
import { idParams } from '../validators/common.js';

const router = Router();

router.use(auth, requireRole('patient'));
router.post('/', validate({ body: createAppointmentSchema }), ctrl.createAppointment);
router.get('/me', ctrl.getMyAppointments);
router.get('/:id', validate({ params: idParams }), ctrl.getAppointment);
router.post('/:id/verify-payment', validate({ params: idParams, body: verifyPaymentSchema }), ctrl.verifyAppointmentPayment);
router.post('/:id/cancel', validate({ params: idParams }), ctrl.cancelAppointment);

export default router;
