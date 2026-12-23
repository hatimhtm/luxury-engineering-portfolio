import Fleet from "@/components/work4/Fleet";
import Rooms from "@/components/work4/Rooms";
import { meta, og } from "@/lib/meta";

export const metadata = meta("Work", "Everything Hatim El Hassak has made since 2020: apps, systems, websites and tools, each with its own story.", "/work", og("work"));

export default function WorkPage() {
    return (
        <>
            <Fleet />
            <Rooms />
        </>
    );
}
