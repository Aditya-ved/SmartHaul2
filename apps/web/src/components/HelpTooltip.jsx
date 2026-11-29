import { HelpCircle } from "lucide-react";

function HelpTooltip({ label }) {
    return (
        <span className="inline-flex" title={label} aria-label={label} role="img">
            <HelpCircle size={14} className="text-[#9a9a9a]" />
        </span>
    );
}

export default HelpTooltip;
