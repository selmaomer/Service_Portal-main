import mongoose from "mongoose";

const TemporaryWorkerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
   password: {
    type: String,
    required: true,
  },
   
  phone: {
    type: Number,
    required: true,
   unique: true,
},
  
 service: {
    type: String,
    required: true,
  },
 // Add a creation date field for TTL
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 30, // 30 days (in seconds)
  },
});


export default mongoose.model('TemporaryWorker', TemporaryWorkerSchema);

