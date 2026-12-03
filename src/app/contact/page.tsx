import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { supportEmail } from "@/lib/support";

export const metadata: Metadata = { title: "Contact support" };

export default function ContactPage() {
  const deliveryEnabled = Boolean(process.env.MINDRAZE_SUPPORT_RESEND_KEY?.trim());

  return <div className="public-content contact-page">
    <div className="contact-copy">
      <h1>Contact support</h1>
      <p>Report a bug, a problem signing in, or an answer that needs correcting.</p>
      <div className="contact-help">
        <h2>Help us find the issue</h2>
        <p>Tell us what happened and what you expected. For a textbook correction, include your class, subject, exercise and question number.</p>
        <a href={"mailto:" + supportEmail}>{supportEmail}</a>
      </div>
    </div>
    <ContactForm deliveryEnabled={deliveryEnabled} />
  </div>;
}
