
import mongoose from "mongoose";

const clientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: Number, required: true },
  location: { type: String, required: true },
  profilePic: {
    type: String,
    default: 'https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg'
  },
  otp: { type: String },
  otpExpires: { type: Date },
  isVerified: { type: Boolean, default: false },
  workers: [
    {
      workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'PermenentWorker' }, // corrected spelling
      type: { type: String, enum: ['permenent', 'temporary'], required: true },
      assignedAt: { type: Date, default: Date.now }
    }
  ]
});

// ✅ Prevent OverwriteModelError
const Client = mongoose.models.Client || mongoose.model('Client', clientSchema);

export default Client;



/*
Full Name
Email
Password
Phone Number
Location
Profile Picture
Create Customer Account
*/