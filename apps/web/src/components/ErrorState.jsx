import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";

function ErrorState({ message = "Something went wrong.", onRetry }) {
    return (
        <div role="alert" className="rounded-[16px] border border-[#f2caca] bg-[#fff7f7] p-8 text-center">
            <AlertTriangle className="mx-auto text-[#b91c1c]" size={28} />
            <h2 className="mt-3 font-semibold">Unable to load this page</h2>
            <p className="mt-2 text-sm text-[#5e5e5e]">{message}</p>
            {onRetry && <Button variant="secondary" className="mt-5" onClick={onRetry}><RefreshCw size={16} /> Retry</Button>}
        </div>
    );
}

export default ErrorState;
