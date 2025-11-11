import express from 'express';
import { getProfile, signin, signup,  } from "../controllers/temporaryWorkerControllers.js";
import authUser from '../middlewares/auth.js';


const TemporaryWorkerRouter = express.Router();


TemporaryWorkerRouter.post('/signup',signup);
TemporaryWorkerRouter.post('/signin',signin);
TemporaryWorkerRouter.get('/getProfile',authUser,getProfile);



export default TemporaryWorkerRouter