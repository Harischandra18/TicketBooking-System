import nodemailer from 'nodemailer';

let transporter;

// Initialize Ethereal transporter
async function initEmailService() {
  try {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.log('Ethereal Email initialized');
  } catch (error) {
    console.error('Failed to initialize email service', error);
  }
}

initEmailService();

export const sendBookingConfirmation = async (toEmail, booking, qrCodeDataUrl) => {
  if (!transporter) return;

  try {
    const mailOptions = {
      from: '"Ticket System" <noreply@ticketsystem.local>',
      to: toEmail,
      subject: `Booking Confirmation - ${booking.reference}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2>Your Booking is Confirmed!</h2>
          <p>Thank you for your booking. Your reference number is <strong>${booking.reference}</strong>.</p>
          <p>Event: ${booking.event?.title || booking.eventId}</p>
          <p>Total Amount: $${booking.totalAmount}</p>
          <h3>Your Ticket</h3>
          <p>Please present the QR code below at the venue:</p>
          <img src="cid:qrcode" alt="Booking QR Code" style="width: 200px; height: 200px;" />
        </div>
      `,
      attachments: [
        {
          filename: 'qrcode.png',
          path: qrCodeDataUrl,
          cid: 'qrcode'
        }
      ]
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Booking Confirmation sent to ${toEmail}. Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
  } catch (error) {
    console.error('Failed to send booking confirmation email', error);
  }
};

export const sendWaitlistOffer = async (toEmail, waitlistEntry, event) => {
  if (!transporter) return;

  try {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const acceptUrl = `${frontendUrl}/waitlist`;

    const mailOptions = {
      from: '"Ticket System" <noreply@ticketsystem.local>',
      to: toEmail,
      subject: `Waitlist Offer: Seat Available for ${event.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2>A seat has opened up!</h2>
          <p>Good news! A seat is now available for <strong>${event.title}</strong>.</p>
          <p>You have until <strong>${new Date(waitlistEntry.offerExpiresAt).toLocaleString()}</strong> to claim your ticket.</p>
          <a href="${acceptUrl}" style="display: inline-block; padding: 10px 20px; background-color: #3B82F6; color: white; text-decoration: none; border-radius: 5px;">Claim Ticket</a>
        </div>
      `
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Waitlist offer sent to ${toEmail}. Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
  } catch (error) {
    console.error('Failed to send waitlist offer email', error);
  }
};
