import validator from 'validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import TemporaryWorkerModel from '../models/TemporaryWorkerModel.js';

const createToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' }); // token expires in 7 days
};

export const signup = async (req, res) => {
  try {
    const { name, password, phone, service } = req.body;

    // ✅ Validate required fields
    if (!name || !password || !phone || !service) {
      return res.status(400).json({
        success: false,
        message: 'Name, phone, password, and service are required.'
      });
    }

    // ✅ Convert phone safely to number
    const phoneNum = Number(phone);
    if (isNaN(phoneNum)) {
      return res.status(400).json({
        success: false,
        message: 'Phone must be a valid number.'
      });
    }

    // ✅ Validate phone number format
    if (!validator.isMobilePhone(phone.toString(), 'any')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone number format.'
      });
    }

    // ✅ Check if user already exists
    const existingUser = await TemporaryWorkerModel.findOne({ phone: phoneNum });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User with this phone number already exists.'
      });
    }

    // ✅ Validate password
    if (!validator.isLength(password, { min: 8 })) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.'
      });
    }

    // ✅ Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // ✅ Create user
    const user = new TemporaryWorkerModel({
      name: name.trim(),
      password: hashedPassword,
      phone: phoneNum,
      service: service.trim(),
    });

    await user.save();

    // ✅ Generate token
    const token = createToken(user._id);

    // ✅ Respond
    return res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        service: user.service,
      },
    });

  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error. Please try again later.',
    });
  }
};

export const signin = async (req, res) => {
  try {
    const { password, phone } = req.body || {};

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Phone and password are required.'
      });
    }

    // Convert numeric phone to string for DB lookup
   

    const user = await TemporaryWorkerModel.findOne({ phone });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const token = createToken(user._id);

    // Hide password before returning user info
    const { password: _, ...userData } = user.toObject();

    return res.status(200).json({
      success: true,
      message: 'User logged in successfully.',
      token,
      user: userData
    });

  } catch (error) {
    console.error('Signin error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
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
    const worker = await TemporaryWorkerModel.findById(id);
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


