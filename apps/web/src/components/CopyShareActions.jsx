import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";

function CopyShareActions({ id, type = "shipment" }) {
    const copy = async () => {
        await navigator.clipboard.writeText(id);
        toast.success(`${type} ID copied.`);
    };

    const share = async () => {
        const url = `${window.location.origin}/tracking/${id}`;
        if (navigator.share) await navigator.share({ title: `Track SmartHaul ${type}`, url });
        else await navigator.clipboard.writeText(url);
        toast.success("Tracking link copied.");
    };

    return (
        <span className="inline-flex items-center gap-1">
            <button type="button" onClick={copy} aria-label={`Copy ${type} ID`} className="rounded p-1 text-[#9a9a9a] hover:bg-[#efefef]"><Copy size={14} /></button>
            <button type="button" onClick={share} aria-label={`Share ${type} tracking link`} className="rounded p-1 text-[#9a9a9a] hover:bg-[#efefef]"><Share2 size={14} /></button>
        </span>
    );
}

export default CopyShareActions;
