import express from 'express';
import {
  signin,
  signup,
  getReviews,
  addReview,
  getProfile,
  getWorkerById,
  verifyOTP,
  sendOTP
} from '../controllers/permenetWorkerControllers.js'; // corrected file name
import { editWorkerProfile } from '../controllers/editControllers.js';
import upload from '../middlewares/multer.js';
import authUser from '../middlewares/auth.js';

const PermenentWorkerRouter = express.Router(); // corrected variable name

PermenentWorkerRouter.post('/signin', signin);

PermenentWorkerRouter.post(
  '/signup',
  upload.fields([
    { name: 'profilePic', maxCount: 1 },
    { name: 'aadharPic', maxCount: 1 },
    { name: 'previousWorkPics', maxCount: 10 },
    { name: 'introVid', maxCount: 1 }
  ]),
  signup
);

PermenentWorkerRouter.put(
  '/profile',
  authUser,
  upload.fields([
    { name: 'profilePic', maxCount: 1 },
    { name: 'aadharPic', maxCount: 1 },
    { name: 'previousWorkPics', maxCount: 10 },
    { name: 'introVid', maxCount: 1 }
  ]),
  editWorkerProfile
);

PermenentWorkerRouter.get('/profile', authUser, getProfile);
PermenentWorkerRouter.get('/:id/reviews', authUser, getReviews);
PermenentWorkerRouter.post('/:id/addReview', authUser, addReview);
PermenentWorkerRouter.get('/:id', getWorkerById); // public, keep this last
PermenentWorkerRouter.post('/sendOTP', sendOTP);
PermenentWorkerRouter.post('/verifyOTP', verifyOTP);
export default PermenentWorkerRouter;
