import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export async function sendLowProgressEmail({
  toEmail,
  userName,
  goalTitle,
  dayNumber,
  completedCount,
  totalCount,
  percentage,
}) {
  const mailOptions = {
    from: `"Task Streak Tracker" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `Daily Target Alert: Only ${percentage}% completed for "${goalTitle}"`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #222;">
        <h2>Hi ${userName},</h2>
        <p>Your daily progress for <strong>${goalTitle}</strong> (Day ${dayNumber}) is currently below 50%.</p>
        <p style="font-size: 16px;">
          <strong>Completed today:</strong> ${completedCount} / ${totalCount} tasks (<strong>${percentage}%</strong>)
        </p>
        <p>You still have time before midnight to finish your remaining tasks and keep your streak green!</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
}