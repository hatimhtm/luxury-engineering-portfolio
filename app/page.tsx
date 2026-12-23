import World from "@/components/world/World";
import Peak from "@/components/world/Peak";
import Wall from "@/components/world/Wall";
import Ride from "@/components/world/Ride";
import Ways from "@/components/world/Ways";
import Last from "@/components/world/Last";

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
    return (
        <>
            <World />
            <Peak />
            <Wall />
            <Ride />
            <Ways />
            <Last />
        </>
    );
}
