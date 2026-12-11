import multer from 'multer';
import { badRequest } from '../utils/AppError.js';

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];

// Files are kept in memory and handed to the storage service, which decides whether
// they go to the local disk or to Cloudinary.
export const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(badRequest('Only PDF, JPG and PNG files are allowed'));
  },
}).single('file');
