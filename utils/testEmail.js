import { sendVerificationEmail } from './sendVerificationEmail.js';

const test = async () => {
  try {
    const testEmail = 'receiver@example.com'; // put your real email here
    const otp = Math.floor(100000 + Math.random() * 900000); // random 6-digit OTP
    await sendVerificationEmail(testEmail, otp);
    console.log('Test email sent successfully!');
  } catch (error) {
    console.error(' Failed to send test email:', error);
  }
};

test();
