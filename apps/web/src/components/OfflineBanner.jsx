import { useEffect, useState } from "react";

function OfflineBanner() {
    const [offline, setOffline] = useState(!navigator.onLine);

    useEffect(() => {
        const update = () => setOffline(!navigator.onLine);
        window.addEventListener("online", update);
        window.addEventListener("offline", update);
        return () => {
            window.removeEventListener("online", update);
            window.removeEventListener("offline", update);
        };
    }, []);

    if (!offline) return null;
    return (
        <div role="status" className="fixed left-1/2 top-3 z-[100] -translate-x-1/2 rounded-full bg-[#b91c1c] px-4 py-2 text-xs font-semibold text-white shadow-lg">
            You are offline. Changes may not be saved.
        </div>
    );
}

export default OfflineBanner;
