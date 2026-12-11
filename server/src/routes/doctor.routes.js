import { Router } from 'express';
import * as ctrl from '../controllers/doctor.controller.js';
import { auth, requireApprovedDoctor, requireRole } from '../middleware/auth.js';
import { uploadDocument } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import {
  availabilitySchema,
  doctorAppointmentsQuerySchema,
  doctorProfileSchema,
  searchQuerySchema,
  slotsQuerySchema,
} from '../validators/doctor.validators.js';

const router = Router();
const doctorOnly = [auth, requireRole('doctor')];
const approvedDoctor = [...doctorOnly, requireApprovedDoctor];

// "/me/..." routes must come before "/:id" so "me" isn't treated as an id.
// Pending/rejected doctors may manage their profile and documents (their application).
router.get('/me/profile', doctorOnly, ctrl.getMyProfile);
router.put('/me/profile', doctorOnly, validate({ body: doctorProfileSchema }), ctrl.updateMyProfile);
router.post('/me/documents', doctorOnly, uploadDocument, ctrl.uploadDocument);

// Practice features need admin approval first
router.put('/me/availability', approvedDoctor, validate({ body: availabilitySchema }), ctrl.updateAvailability);
router.get('/me/appointments', approvedDoctor, validate({ query: doctorAppointmentsQuerySchema }), ctrl.getMyAppointments);
router.patch('/me/appointments/:id/complete', approvedDoctor, validate({ params: idParams }), ctrl.completeAppointment);
router.get('/me/stats', approvedDoctor, ctrl.getMyStats);

// Public
router.get('/', validate({ query: searchQuerySchema }), ctrl.searchDoctors);
router.get('/:id', ctrl.getDoctor);
router.get('/:id/slots', validate({ query: slotsQuerySchema }), ctrl.getDoctorSlots);

export default router;
