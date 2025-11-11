
import validator from 'validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v2 as cloudinary } from 'cloudinary';
import {generateOTP} from '../utils/generateOTP.js';
import { sendVerificationEmail } from '../utils/sendVerificationEmail.js';
import PermenetWorkerModel from '../models/PermenetWorkerModel.js';

const createToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

export const signup = async (req, res) => {
  try {
    const {
      name, email, password, phone, location,
      occupation, skills, experience, availability,
      bio, aadhar, price
    } = req.body;

    // 🔹 Basic validation
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    // 🔹 Check if user already exists
    const existing = await PermenetWorkerModel.findOne({ email });
    if (existing) {
      return res.status(409).json({ success: false, message: 'User already exists.' });
    }

    // 🔹 Handle file uploads
    const profilePic = req.files?.profilePic?.[0];
    const previousWorkPics = req.files?.previousWorkPics || [];
    const aadharPic = req.files?.aadharPic?.[0];
    const introVid = req.files?.introVid?.[0];

    // Upload profilePic
    let profilePicUrl = 'https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg';
    if (profilePic) {
      const uploaded = await cloudinary.uploader.upload(profilePic.path, { resource_type: 'image' });
      profilePicUrl = uploaded.secure_url;
    }

    // Upload previous work images
    const previousWorkPicsUrl = await Promise.all(
      previousWorkPics.map(async (file) => {
        const result = await cloudinary.uploader.upload(file.path, { resource_type: 'image' });
        return result.secure_url;
      })
    );

    // Upload Aadhaar image
    let aadharPicUrl = '';
    if (aadharPic) {
      const uploaded = await cloudinary.uploader.upload(aadharPic.path, { resource_type: 'image' });
      aadharPicUrl = uploaded.secure_url;
    }

    // Upload intro video
    let introVidUrl = '';
    if (introVid) {
      const uploaded = await cloudinary.uploader.upload(introVid.path, { resource_type: 'video' });
      introVidUrl = uploaded.secure_url;
    }

    // 🔹 Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 🔹 Generate OTP
    const otp = generateOTP(); // e.g., 6-digit number
    const otpExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes

    // 🔹 Create user but mark as unverified
    const newWorker = new PermenetWorkerModel({
      name,
      email,
      password: hashedPassword,
      phone,
      location,
      occupation,
      skills,
      experience,
      availability: availability ? 'True' : 'False',
      bio: bio || '',
      aadhar,
      price,
      profilePic: profilePicUrl,
      previousWorkPicsUrl,
      aadharPicUrl,
      introVidUrl,
      otp,
      otpExpires: otpExpiry,
      isVerified: false,
          });

    await newWorker.save();

    // 🔹 Send OTP email
    await sendVerificationEmail(email, otp);
    
    return res.status(201).json({
      success: true,
      message: 'User registered successfully. OTP sent to your email for verification.'
    });

  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({
      success: false,
      message: 'Something went wrong. Please try again later.'
    });
  }
};


export const signin = async (req, res) => {
  try {
    const { email, password,phone } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }

    const user = await PermenetWorkerModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User Not Found' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = createToken(user._id);
    return res.json({
      success: true,
      message: 'User logged in successfully',
      token,
      user   //  include user details
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getWorkerById = async (req, res) => {
  try {
    const { id } = req.params;
    const worker = await PermenetWorkerModel.findById(id).select("-password"); // hide password
    if (!worker) {
      return res.status(404).json({ success: false, message: "Worker not found" });
    }
    res.json({ success: true, worker });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};



export const addReview = async (req, res) => {
  try {
    const { id } = req.params; // worker being reviewed
    const { rating, comment, isAnon, name, profilePic } = req.body;
    const clientId = req.user._id;

    if (rating == null || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Rating and comment are required'
      });
    }

    if (!rating || !comment) {
      return res.status(400).json({ success: false, message: "Rating and comment are required" });
    }

    if (!name || !profilePic) {
      return res.status(400).json({ success: false, message: "Reviewer name and profilePic are required" });
    }

    const worker = await PermenetWorkerModel.findById(id);
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found' });
    }

    worker.reviews.push({
      rating,
      comment,
      clientId,
      isAnon: !!isAnon,
      name,
      profilePic,
      date: new Date()
    });

    await worker.save();

    return res.json({
      success: true,
      message: 'Review added successfully'
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: error
    });
  }
};

export const getReviews = async (req, res) => {
  try {
    const { id } = req.params;
    const worker = await PermenetWorkerModel.findById(id).select('reviews');
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found' });
    }
    res.json({
      success: true,
      message: 'Reviews fetched successfully',
      reviews: worker.reviews
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


export const getProfile = async (req, res) => {
  try {
    const token = req.headers.token || (req.headers.authorization && req.headers.authorization.split(" ")[1]);
    if (!token || token.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Token not found'
      });
    }
    const token_decode = jwt.verify(token, process.env.JWT_SECRET);
    const id = token_decode.id;
    const worker = await PermenetWorkerModel.findById(id);
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found' });
    }
    res.json({
      success: true,
      message: 'Worker profile fetched successfully',
      worker
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};




//Send OTP to Worker//resend it 
export async function sendOTP(req, res) {
  try {
    const { email } = req.body;

    // Find worker by email
    const worker = await PermenetWorkerModel.findOne({email});
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found' });
    }

    // Generate OTP
    const otp = generateOTP();

    // Save OTP and expiry to database
    worker.otp = otp;
    worker.otpExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    await worker.save();

    // Send OTP via email
    await  sendVerificationEmail(worker.email, otp);

    return res.status(200).json({ success: true, message: 'OTP sent successfully' });
  } catch (err) {
    console.error('Error sending OTP:', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}


// Verify OTP
export const verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        const worker = await PermenetWorkerModel.findOne({ email });
        if (!worker) return res.status(404).json({ success: false, message: "Worker not found" });

        if (!worker.otp || !worker.otpExpires)
            return res.status(400).json({ success: false, message: "No OTP found. Please request a new one." });

        if (new Date() > worker.otpExpires)
            return res.status(400).json({ success: false, message: "OTP expired. Please request a new one." });

        if (worker.otp !== otp)
            return res.status(400).json({ success: false, message: "Invalid OTP" });

        // OTP is valid, mark worker as verified
        worker.isVerified = true;
        worker.otp = null;
        worker.otpExpires = null;
        await worker.save();

        res.json({ success: true, message: "Worker verified successfully" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: error.message });
    }
};


