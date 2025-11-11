import express from 'express';
import { addWorker,sendOTP, signin, signup, verifyOTP } from '../controllers/clientControllers.js';
import upload from '../middlewares/multer.js';

const userRouter = express.Router();

userRouter.post('/signin', signin);
userRouter.post('/signup',upload.fields([{name:'profilePic', maxCount:1}]), signup);
userRouter.post('/addWorker', addWorker); 
userRouter.post('/sendOTP',sendOTP); 
userRouter.post('/verifyOTP', verifyOTP); 

export default userRouter;
