import { useEffect, useState } from "react";
import { CalendarDays, Copy, Download, Search, Share2 } from "lucide-react";
import { toast } from "sonner";
import Navbar from "../components/Navbar";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { ListSkeleton } from "../components/Skeleton";
import ErrorState from "../components/ErrorState";
import api from "../services/api";
import BackButton from "../components/BackButton";

function ShipmentHistory() {
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("all");
    const [sort, setSort] = useState("newest");
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [shipments, setShipments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const load = async () => {
        setLoading(true);
        setError("");
        try {
            const { data } = await api.get("/shipments", { params: { search: query, status: status === "all" ? undefined : status, sort, page, limit: pageSize } });
            setShipments((data.shipments || []).map((item) => ({
                id: item._id,
                route: `${item.pickupLocation?.city || "Pickup"} -> ${item.deliveryLocation?.city || "Delivery"}`,
                goods: item.goodsType,
                driver: "Assigned on booking",
                vehicle: item.bookedVehicleId?.vehicleNumber || "Not assigned",
                date: item.pickupDate ? new Date(item.pickupDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Not set",
                status: item.status
            })));
            setPages(data.pages || 1);
        } catch {
            setShipments([]);
            setError("Check your connection and try again.");
            toast.error("Unable to load shipment history.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query, status, sort, page, pageSize]);

    const badgeVariant = (value) => value === "delivered" ? "delivered" : value === "in_transit" ? "transit" : "pending";

    const copyId = async (id) => {
        await navigator.clipboard.writeText(id);
        toast.success("Shipment ID copied.");
    };

    const shareTracking = async (id) => {
        const url = `${window.location.origin}/tracking/${id}`;
        if (navigator.share) await navigator.share({ title: "Track SmartHaul shipment", url });
        else await navigator.clipboard.writeText(url);
        toast.success("Tracking link copied.");
    };

    const exportCsv = async () => {
        const response = await api.get("/shipments/export/csv", { responseType: "blob" });
        const url = URL.createObjectURL(response.data);
        const link = document.createElement("a");
        link.href = url;
        link.download = "shipments.csv";
        link.click();
        URL.revokeObjectURL(url);
        toast.success("Shipment report downloaded.");
    };

    return (
        <div className="min-h-screen bg-[#f7f7f7]"><Navbar />
            <main className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
                <BackButton to="/dashboard" label="Dashboard" className="-ml-3 mb-4" />
                <div className="mb-8 flex items-end justify-between gap-4"><div><p className="text-xs text-[#533afd]">Shipment records</p><h1 className="mt-2 text-[36px] font-bold leading-[44px]">Shipment history</h1></div><Button variant="secondary" onClick={exportCsv}><Download size={17} /> Export CSV</Button></div>
                <Card className="mb-5 p-4"><div className="grid gap-3 md:grid-cols-[1fr_160px_150px_110px]"><div className="relative"><Search className="absolute left-4 top-3.5" size={17} /><Input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} className="pl-11" placeholder="Search route or shipment" /></div><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="all">All status</option><option value="pending">Pending</option><option value="in_transit">In transit</option><option value="delivered">Delivered</option></select><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="pickup">Pickup date</option><option value="weight">Highest weight</option></select><select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}><option value="10">10 / page</option><option value="20">20 / page</option><option value="50">50 / page</option></select></div></Card>
                {loading ? <ListSkeleton rows={4} /> : error ? <ErrorState message={error} onRetry={load} /> : shipments.length ? (
                    <Card className="overflow-hidden p-0"><div className="hidden grid-cols-[1fr_1fr_1fr_120px] gap-4 border-b border-[#e5e5e5] bg-[#f7f7f7] px-5 py-3 text-xs font-medium text-[#5e5e5e] md:grid"><span>Shipment / route</span><span>Driver</span><span>Vehicle</span><span>Status</span></div>{shipments.map((item) => <div key={item.id} className="grid gap-3 border-b border-[#e5e5e5] px-5 py-4 last:border-0 md:grid-cols-[1fr_1fr_1fr_120px] md:items-center"><div><p className="flex items-center gap-2 font-medium">#{item.id.slice(-8).toUpperCase()}<button onClick={() => copyId(item.id)} aria-label="Copy shipment ID" className="text-[#9a9a9a]"><Copy size={14} /></button><button onClick={() => shareTracking(item.id)} aria-label="Share tracking link" className="text-[#9a9a9a]"><Share2 size={14} /></button></p><p className="mt-1 text-sm text-[#5e5e5e]">{item.route}</p><p className="mt-1 flex items-center gap-1 text-xs text-[#9a9a9a]"><CalendarDays size={13} />{item.date}</p></div><p className="text-sm">{item.driver}</p><p className="font-mono text-sm">{item.vehicle}</p><Badge variant={badgeVariant(item.status)}>{item.status.replace("_", " ")}</Badge></div>)}</Card>
                ) : <Card className="p-10 text-center"><h2 className="text-[18px] font-semibold">No shipments found</h2><p className="mt-2 text-sm text-[#5e5e5e]">Try changing the route or status filter.</p><Button variant="secondary" className="mt-5" onClick={() => { setQuery(""); setStatus("all"); setSort("newest"); setPage(1); }}>Clear filters</Button></Card>}
                {pages > 1 && <div className="mt-5 flex items-center justify-between"><Button variant="secondary" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><span className="text-sm text-[#5e5e5e]">Page {page} of {pages}</span><Button variant="secondary" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next</Button></div>}
            </main>
        </div>
    );
}
export default ShipmentHistory;
