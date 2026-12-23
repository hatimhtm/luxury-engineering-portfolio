import { meta, og } from "@/lib/meta";
import Walk from "@/components/services/Walk";
import "../walk.css";

export const metadata = meta("Services", "Three ways to work with Hatim El Hassak: inside your team, on a whole app, or on one well-scoped job.", "/services", og("services"));

export default function ServicesPage() {
    return <Walk />;
}
