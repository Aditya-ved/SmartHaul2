import { useEffect, useState } from "react";
import api from "../services/api";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import { Alert } from "../components/ui/alert";
import DashboardShell from "../components/DashboardShell";
import { useNavigate } from "react-router-dom";

function Profile() {
    const [profile, setProfile] = useState({ fullName: "", email: "", phone: "", role: "", notificationPreferences: {} });
    const [status, setStatus] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        api.get("/auth/me")
            .then(({ data }) => setProfile(data.user))
            .catch((err) => setError(err.response?.data?.message || "Unable to load profile"))
            .finally(() => setLoading(false));
    }, []);

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setStatus("");
        setError("");
        try {
            await api.patch("/auth/me", {
                fullName: profile.fullName,
                phone: profile.phone,
                driverAvailability: profile.driverAvailability
            });
            setStatus("Profile details saved.");
        } catch (error) {
            setError(error.response?.data?.message || "Unable to save profile.");
        } finally {
            setSaving(false);
        }
    };

    const savePreferences = async (key) => {
        const nextPreferences = { ...profile.notificationPreferences, [key]: !profile.notificationPreferences?.[key] };
        setProfile({ ...profile, notificationPreferences: nextPreferences });
        try {
            await api.patch("/auth/notification-preferences", nextPreferences);
            setStatus("Notification preferences saved.");
        } catch (error) {
            setError(error.response?.data?.message || "Unable to save preferences.");
        }
    };

    return (
        <DashboardShell user={profile} title="Profile" subtitle="Account and security">
            <div className="mx-auto max-w-[800px]">
                <h1 className="mb-8 text-[36px] font-bold leading-[44px]">Account settings</h1>
                <Card className="p-6">
                    {status && <Alert variant="success" className="mb-5">{status}</Alert>}
                    {error && <Alert variant="destructive" className="mb-5">{error}</Alert>}
                    {loading ? <p className="text-sm text-[#5e5e5e]">Loading profile...</p> : 
                    <form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
                        <div className="space-y-2 sm:col-span-2"><Label>Full name</Label><Input value={profile.fullName || ""} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} /></div>
                        <div className="space-y-2"><Label>Email</Label><Input type="email" value={profile.email || ""} readOnly /></div>
                        <div className="space-y-2"><Label>Phone</Label><Input value={profile.phone || ""} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div>
                        {profile.role === "driver" && (
                            <div className="space-y-2"><Label>Driver status</Label><select value={profile.driverAvailability || "available"} onChange={(e) => setProfile({ ...profile, driverAvailability: e.target.value })}><option value="available">Available</option><option value="busy">Busy</option><option value="offline">Offline</option></select></div>
                        )}
                        <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button></div>
                    </form>}
                </Card>
                <Card className="mt-6 p-6"><h2 className="text-[18px] font-semibold">Security</h2><p className="mt-2 text-sm text-[#5e5e5e]">Change password and review account access.</p><Button variant="secondary" className="mt-5" onClick={() => navigate("/forgot-password")}>Change password</Button></Card>
                <Card className="mt-6 p-6">
                    <h2 className="text-[18px] font-semibold">Notifications</h2>
                    <div className="mt-4 grid gap-3">
                        {[
                            ["email", "Email notifications"],
                            ["sms", "SMS notifications"],
                            ["push", "In-app notifications"],
                            ["bookingUpdates", "Booking updates"],
                            ["paymentUpdates", "Payment updates"],
                            ["deliveryUpdates", "Delivery updates"]
                        ].map(([key, label]) => (
                            <label key={key} className="flex items-center justify-between rounded-[10px] border border-[#e5e5e5] px-4 py-3 text-sm">
                                {label}
                                <input type="checkbox" checked={Boolean(profile.notificationPreferences?.[key])} onChange={() => savePreferences(key)} />
                            </label>
                        ))}
                    </div>
                </Card>
            </div>
        </DashboardShell>
    );
}

export default Profile;
