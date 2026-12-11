import { Router } from 'express';
import * as ctrl from '../controllers/patient.controller.js';
import { auth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { patientProfileSchema } from '../validators/patient.validators.js';

const router = Router();

router.use(auth, requireRole('patient'));
router.get('/me/profile', ctrl.getMyProfile);
router.put('/me/profile', validate({ body: patientProfileSchema }), ctrl.updateMyProfile);

export default router;
