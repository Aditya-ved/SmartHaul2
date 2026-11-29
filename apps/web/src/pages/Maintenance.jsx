import { Link } from "react-router-dom";
import { Wrench } from "lucide-react";
import { Button } from "../components/ui/button";

function Maintenance() {
    return (
        <div className="grid min-h-screen place-items-center bg-[#f7f7f7] px-4 text-center">
            <div><Wrench className="mx-auto text-[#533afd]" size={42} /><h1 className="mt-4 text-[36px] font-bold">We’ll be right back</h1><p className="mt-2 text-[#5e5e5e]">SmartHaul is temporarily unavailable for maintenance.</p><Button asChild className="mt-6"><Link to="/">Return home</Link></Button></div>
        </div>
    );
}

export default Maintenance;
