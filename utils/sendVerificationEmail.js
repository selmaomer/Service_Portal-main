import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASSWORD
  }
});

export const sendVerificationEmail = async (toEmail, otp) => {
  const mailOptions = {
   //from: process.env.EMAIL,
    from: `"Simtrak Team" <${process.env.EMAIL}>`,
    to: toEmail,
    subject: 'Verify your email',
    text: `Your OTP for verification is ${otp}. It expires in 10 minutes.`
  };

  await transporter.sendMail(mailOptions);
};
