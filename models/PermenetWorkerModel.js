import mongoose from "mongoose";

const PermenentWorkerSchema = new mongoose.Schema({
  name: { type: String, required: false },
  location: { type: String, required: false },
  email: { type: String, required: false, unique: true },
  password: { type: String, required: true },
  phone: { type: Number, required: true },
  profilePic: {
    type: String,
    default:
      "https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg",
  },
  occupation: { type: String, required: true },
  skills: { type: [String], required: true },
  experience: { type: Number, required: true },
  availability: { type: String, required: true },
  bio: { type: String, required: true },
  previousWorkPicsUrl: { type: [String], default: [] },
  price: { type: Number },
  reviews: [
    {
      rating: { type: Number, required: true },
      comment: { type: String },
      date: { type: Date, required: true },
      clientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Client",
        required: true,
      },
      isAnon: { type: Boolean, default: false },
      name: { type: String, default: "Anonymous" },
      profilePic: {
        type: String,
        default:
          "https://static.vecteezy.com/system/resources/thumbnails/009/292/244/small/default-avatar-icon-of-social-media-user-vector.jpg",
      },
    },
  ],
  aadhar: { type: String, required: true },
  aadharPicUrl: { type: String },
  introVidUrl: { type: String, default: null },

  otp: { type: String },
  otpExpires: { type: Date },
  isVerified: { type: Boolean, default: false },
},
{ timestamps: true });

export default mongoose.model("PermenentWorker", PermenentWorkerSchema);
