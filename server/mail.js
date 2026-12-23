import nodemailer from 'nodemailer';
import { config } from './config.js';
const m = config.mail;
const sender = m.host && m.to ? nodemailer.createTransport({ host: m.host, port: m.port, secure: m.port === 465, auth: { user: m.user, pass: m.pass } }) : null;
// The enquiry is already saved in the database, so a mail problem never loses it.
export function mailEnquiry(e) {
  if (!sender) return;
  sender.sendMail({ from: m.user, to: m.to, subject: `Website enquiry: ${e.about}`, text: `Name: ${e.name}\nPhone: ${e.phone}\nAbout: ${e.about}\n\n${e.message}` })
    .catch(err => console.error('Enquiry email not sent:', err.message));
}
