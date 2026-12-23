import { meta, og } from "@/lib/meta";
import Letter from "@/components/contact/Letter";
import "../post.css";

export const metadata = meta("Contact", "Book a call with Hatim El Hassak or send a message. Replies the same day.", "/contact", og("contact"));

export default function ContactPage() {
    return <Letter />;
}
