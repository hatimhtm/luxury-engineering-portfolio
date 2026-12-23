import { meta, og } from "@/lib/meta";
import Layers from "@/components/stack/Layers";
import "../layers.css";

export const metadata = meta("Stack", "The tools Hatim El Hassak ships with, and the projects where each one is in production.", "/stack", og("stack"));

export default function StackPage() {
    return <Layers />;
}
