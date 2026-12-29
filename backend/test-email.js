
require("dotenv").config();
const nodemailer = require("nodemailer");

async function testEmail() {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER?.trim(),
      pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ""),
    },
  });

  try {
    await transporter.verify();
    console.log("SUCCESS: Gmail SMTP authentication works.");

    const info = await transporter.sendMail({
      from: `"SISM Support" <${process.env.GMAIL_USER}>`,
      to: process.env.GMAIL_USER,
      subject: "SISM Gmail SMTP Test",
      text: "Gmail SMTP is working for SISM.",
    });

    console.log("Test email sent:", info.messageId);
  } catch (error) {
    console.error("GMAIL SMTP TEST FAILED:", error.message);
    console.error("Error code:", error.code);
  }
}

testEmail();
