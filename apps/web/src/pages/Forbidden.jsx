import { Link } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { Button } from "../components/ui/button";

function Forbidden() {
    return (
        <div className="grid min-h-screen place-items-center bg-[#f7f7f7] px-4 text-center">
            <div><ShieldX className="mx-auto text-[#b91c1c]" size={42} /><h1 className="mt-4 text-[36px] font-bold">Access denied</h1><p className="mt-2 text-[#5e5e5e]">You do not have permission to view this page.</p><Button asChild className="mt-6"><Link to="/">Return home</Link></Button></div>
        </div>
    );
}

export default Forbidden;
