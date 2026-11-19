import React, { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '@/shared/store/authStore';
import { settingsApi } from '@/modules/settings/api/settingsApi';
import HotelAdminProfilePage from '@/modules/hotel/pages/HotelAdminProfilePage';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Save,
  CheckCircle2,
  Key,
  Lock,
  User,
  CreditCard,
  FileText
} from 'lucide-react';
import PageHeader from '@/shared/components/ui/PageHeader';
import { Card, CardHeader, CardTitle, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';

export default function BusinessProfilePage() {
  const { user } = useAuthStore();

  const businessCat = (
    localStorage.getItem('klyro_business_category') ||
    user?.businessCategory ||
    user?.category ||
    user?.business?.category ||
    'HOTEL'
  ).toUpperCase();

  // If in HOTEL panel, render the dedicated HotelAdminProfilePage
  if (
    businessCat.includes('HOTEL') ||
    businessCat.includes('RESORT') ||
    businessCat.includes('LODGE') ||
    businessCat.includes('STAY')
  ) {
    return <HotelAdminProfilePage />;
  }

  // Generic merchant / business profile page for retail/restaurant/pharmacy/kirana
  const [name, setName] = useState(user?.business?.name || user?.name || 'HeyLane Business');
  const [email, setEmail] = useState(user?.email || 'admin@heylane.com');
  const [phone, setPhone] = useState(user?.phone || '+91 98765 43210');
  const [gstin, setGstin] = useState(user?.business?.gstin || '21AAACK1234F1Z5');
  const [address, setAddress] = useState(user?.business?.address || 'Smart City Zone, Bhubaneswar');
  const [toast, setToast] = useState('');
  const [saving, setSaving] = useState(false);
  const branchIdRef = useRef(null);

  // Load primary branch to seed form and capture branchId for PATCH
  useEffect(() => {
    settingsApi.getBranches().then((branches) => {
      if (!Array.isArray(branches) || branches.length === 0) return;
      const primary = branches.find((b) => b.isPrimary) ?? branches[0];
      branchIdRef.current = primary.id;
      if (primary.name) setName(primary.name);
      if (primary.phone) setPhone(primary.phone);
      const addr = [primary.addressLine1, primary.city, primary.state]
        .filter(Boolean)
        .join(', ');
      if (addr) setAddress(addr);
    });
  }, []);

  const handleSave = async () => {
    if (!branchIdRef.current) {
      setToast('No branch found — profile cannot be saved yet.');
      setTimeout(() => setToast(''), 3000);
      return;
    }
    setSaving(true);
    try {
      await settingsApi.updateBranch(branchIdRef.current, {
        name,
        phone: phone || undefined,
        addressLine1: address || undefined,
      });
      setToast('Business profile updated successfully.');
    } catch (err) {
      console.error('Failed to update business profile:', err);
      setToast('Could not save — please check your connection and try again.');
    } finally {
      setSaving(false);
      setTimeout(() => setToast(''), 3500);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      <PageHeader
        title="Account & Business Profile"
        description="Manage your business legal details, owner contact information, and security settings"
        actions={
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-[#FF6A00] hover:bg-orange-600 text-white font-bold text-xs gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : 'Save Profile'}</span>
          </Button>
        }
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {toast && (
          <div className={`p-4 rounded-xl border text-sm font-semibold flex items-center gap-2 ${
            toast.toLowerCase().includes('could not') || toast.toLowerCase().includes('cannot')
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}>
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="rounded-2xl border-slate-200 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-orange-500" />
                Store & Business Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Business Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">GSTIN (Tax ID)</label>
                <Input value={gstin} onChange={(e) => setGstin(e.target.value)} className="font-mono font-bold" readOnly />
                <p className="text-[11px] text-slate-400 mt-1">Contact support to update GSTIN</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Store Address</label>
                <Input value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border-slate-200 shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-orange-500" />
                Administrator Contact & Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email (Login Identity)</label>
                <Input value={email} onChange={(e) => setEmail(e.target.value)} readOnly />
                <p className="text-[11px] text-slate-400 mt-1">Email changes require identity verification</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="pt-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Account Owner
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
