
import clientModel from '../models/ClientModel.js';
import PermenetWorkerModel from '../models/PermenetWorkerModel.js';
import TemporaryWorkerModel from '../models/TemporaryWorkerModel.js';
import bcrypt from 'bcrypt'
import validator from 'validator'
import {generateOTP} from '../utils/generateOTP.js';
import jwt from 'jsonwebtoken'
import { v2 as cloudinary } from "cloudinary";
import { sendVerificationEmail } from '../utils/sendVerificationEmail.js';

const createToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET);
}

export const signup = async (req, res) => {
  try {
    const { name, email, password, phone, location } = req.body;
    const profilePic = req?.files?.profilePic?.[0];
    let profilePicUrl;

    if (profilePic) {
      const uploadResult = await cloudinary.uploader.upload(profilePic.path, { resource_type: "image" });
      profilePicUrl = uploadResult.secure_url;
    } else {
      profilePicUrl = 'https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg';
    }

    const exists = await clientModel.findOne({ email });
    if (exists) {
      return res.status(400).json({ success: false, message: "User already exists" });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: "Invalid email" });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
  // 🔹 Generate OTP
    const otp = generateOTP();
  const otpExpiry = Date.now() + 10 * 60 * 1000;
     
    const newUser = new clientModel({
      name,
      email,
      password: hashedPassword,
      phone,
      location,
      profilePic: profilePicUrl,
      otp,
    otpExpires:otpExpiry,
      isVerified: false
    });
    await newUser.save();
    // 🔹 Send OTP email
   await sendVerificationEmail(email, otp);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully. OTP sent to your email for verification.'
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: error.message });
  }
};


export const signin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await clientModel.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: "User does not exist" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const token = createToken(user._id);
    const { password: _pw, ...safeUser } = user.toObject();
    return res.json({ success: true, message: "User logged in successfully", token, user: safeUser });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
};


export const getProfile = async (req, res) => {
    try {
        const token = req.headers.token || (req.headers.authorization && req.headers.authorization.split(" ")[1]);
        if (!token || token.trim() === '') {
            return res.json({ success: false, message: "Token not found" });
        }
        const token_decode = jwt.verify(token, process.env.JWT_SECRET);
        const id = token_decode.id;
        const user = await clientModel.findById(id);
        if (!user) {
            return res.json({ success: false, message: "User does not exist" });
        }
        res.json({
            success: true,
            message: "User profile fetched successfully",
            user
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
};

export const addWorker = async (req, res) => {
  try {
    const { clientId, workerId, type } = req.body;

    if (!clientId || !workerId || !type) {
      return res.status(400).json({ 
        success: false, 
        message: 'clientId, workerId, and type are required' 
      });
    }

    const validTypes = ['permenent', 'temporary'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ 
        success: false, 
        message: `Invalid worker type. Must be one of: ${validTypes.join(', ')}` 
      });
    }

    // Add more detailed checks
    const client = await clientModel.findById(clientId);
    if (!client) {
      return res.status(404).json({ 
        success: false, 
        message: 'Client not found' 
      });
    }

    // Ensure client has workers array
    if (!client.workers) {
      client.workers = [];
    }

    const workerModel = type === 'permenent' ? PermenetWorkerModel : TemporaryWorkerModel;
    
    // Check if worker model exists
    if (!workerModel) {
      return res.status(500).json({ 
        success: false, 
        message: 'Worker model configuration error' 
      });
    }

    const worker = await PermenetWorkerModel.findById(workerId);
    if (!worker) {
      return res.status(404).json({ 
        success: false, 
        message: `${type} worker not found` 
      });
    }

       // Clean corrupted workers
    client.workers = client.workers.filter(w => w && w.workerId);

    // Check for duplicates
    const alreadyAdded = client.workers.some(
      w => w.workerId && w.workerId.toString() === workerId && w.type === type
    );

    if (alreadyAdded) {
      return res.status(400).json({ 
        success: false, 
        message: 'Worker already added to this client' 
      });
    }

    // Add worker
    client.workers.push({ 
      workerId: worker._id, // Use the actual _id from the found worker
      type, 
      assignedAt: new Date() 
    });

    await client.save();

    return res.status(200).json({ 
      success: true, 
      message: `${type} worker added successfully`, 
      workers: client.workers 
    });

  } catch (error) {
    console.error('Error in addWorker:', error);
    return res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};
// Send OTP to client
export const sendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    // 1️⃣ Validate input
    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email is required" });
    }

    //  Find user by email
    const user = await clientModel.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    //  Generate OTP (make sure generateOTP() returns a string or number)
    const otp = generateOTP();

    //  Save OTP and expiry to database
    user.otp = otp;
    user.otpExpires = Date.now() + 10 * 60 * 1000; // expires in 10 min
    await user.save();

    // Send OTP via email
    await sendVerificationEmail(user.email, otp);

    //  Respond to client
    return res
      .status(200)
      .json({ success: true, message: "OTP sent successfully" });
  } catch (err) {
    console.error("Error sending OTP:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
}



// Verify OTP
export const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        const user = await clientModel.findOne({ email });
        if (!user) return res.status(404).json({ success: false, message: "user not found" });

        if (!user.otp || !user.otpExpires)
            return res.status(400).json({ success: false, message: "No OTP found. Please request a new one." });

        if (new Date() > user.otpExpires)
            return res.status(400).json({ success: false, message: "OTP expired. Please request a new one." });

        if (user.otp !== otp)
            return res.status(400).json({ success: false, message: "Invalid OTP" });

        // OTP is valid, mark user as verified
        user.isVerified = true;
        user.otp = null;
        user.otpExpires = null;
        await user.save();

        res.json({ success: true, message: "user verified successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};


