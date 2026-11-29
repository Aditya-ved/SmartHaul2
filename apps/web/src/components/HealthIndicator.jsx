import { useEffect, useState } from "react";
import api from "../services/api";

function HealthIndicator() {
    const [healthy, setHealthy] = useState(null);

    useEffect(() => {
        api.get("/health")
            .then(() => setHealthy(true))
            .catch(() => setHealthy(false));
    }, []);

    if (healthy === null) return null;
    return (
        <span title={healthy ? "API online" : "API offline"} className="flex items-center gap-1 text-[10px] text-[#5e5e5e]">
            <span className={`h-2 w-2 rounded-full ${healthy ? "bg-[#22c55e]" : "bg-[#ef4444]"}`} />
            {healthy ? "API online" : "API offline"}
        </span>
    );
}

export default HealthIndicator;
