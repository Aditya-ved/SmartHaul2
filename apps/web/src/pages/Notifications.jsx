import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Search } from "lucide-react";
import { toast } from "sonner";
import Navbar from "../components/Navbar";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { ListSkeleton } from "../components/Skeleton";
import ErrorState from "../components/ErrorState";
import api from "../services/api";
import BackButton from "../components/BackButton";

function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [query, setQuery] = useState("");
    const [unread, setUnread] = useState("all");
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = async () => {
        setLoading(true);
        setError("");
        try {
            const { data } = await api.get("/platform/notifications", { params: { search: query, unread: unread === "unread" ? "true" : undefined, page, limit: 20 } });
            setNotifications((data.notifications || []).map((item) => ({
                id: item._id,
                icon: Bell,
                title: item.title,
                detail: item.message,
                time: new Date(item.createdAt).toLocaleString("en-IN"),
                unread: item.unread
            })));
            setPages(data.pages || 1);
        } catch {
            setError("Check your connection and try again.");
            toast.error("Unable to load notifications.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, unread, page]);

    const markAllRead = async () => {
        try {
            await api.patch("/platform/notifications/read");
            setNotifications((items) => items.map((item) => ({ ...item, unread: false })));
            toast.success("All notifications marked as read.");
        } catch {
            toast.error("Unable to mark notifications as read.");
        }
    };

    return (
        <div className="min-h-screen bg-[#f7f7f7]"><Navbar />
            <main className="mx-auto max-w-[800px] px-4 py-8 sm:px-8">
                <BackButton to="/dashboard" label="Dashboard" className="-ml-3 mb-4" />
                <div className="mb-8 flex items-end justify-between gap-4"><div><p className="text-xs text-[#533afd]">Updates</p><h1 className="mt-2 text-[36px] font-bold leading-[44px]">Notifications</h1></div><Button variant="secondary" onClick={markAllRead}><CheckCircle2 size={17} /> Mark all read</Button></div>
                <Card className="mb-5 p-4"><div className="grid gap-3 sm:grid-cols-[1fr_160px]"><div className="relative"><Search className="absolute left-4 top-3.5" size={17} /><Input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} className="pl-11" placeholder="Search notifications" /></div><select value={unread} onChange={(e) => { setUnread(e.target.value); setPage(1); }}><option value="all">All notifications</option><option value="unread">Unread only</option></select></div></Card>
                {loading ? <ListSkeleton /> : error ? <ErrorState message={error} onRetry={load} /> : (
                    <Card className="divide-y divide-[#e5e5e5] p-0">
                        {notifications.length === 0 ? (
                            <div className="p-10 text-center"><Bell className="mx-auto text-[#9a9a9a]" size={28} /><h2 className="mt-3 font-semibold">No notifications</h2><p className="mt-2 text-sm text-[#5e5e5e]">Booking and shipment updates will appear here.</p></div>
                        ) : notifications.map(({ id, icon: Icon, title, detail, time, unread: isUnread }) => (
                            <button key={id} onClick={async () => {
                                try { await api.patch(`/platform/notifications/${id}/read`); } catch { toast.error("Unable to update notification."); }
                                setNotifications((items) => items.map((item) => item.id === id ? { ...item, unread: false } : item));
                            }} className="flex w-full gap-4 p-5 text-left first:rounded-t-[16px] last:rounded-b-[16px] hover:bg-[#f7f7f7]">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#efefef]"><Icon size={18} /></span>
                                <span className="min-w-0 flex-1"><span className="flex items-center gap-2 font-medium">{title}{isUnread && <span className="h-2 w-2 rounded-full bg-[#533afd]" />}</span><span className="mt-1 block text-sm text-[#5e5e5e]">{detail}</span></span>
                                <span className="shrink-0 text-xs text-[#9a9a9a]">{time}</span>
                            </button>
                        ))}
                    </Card>
                )}
                {pages > 1 && <div className="mt-5 flex items-center justify-between"><Button variant="secondary" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><span className="text-sm text-[#5e5e5e]">Page {page} of {pages}</span><Button variant="secondary" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next</Button></div>}
            </main>
        </div>
    );
}

export default Notifications;
