import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogOut, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { api } from '../lib/api.ts';
import type { OrderRecord, Product } from '../types/store.ts';
import { ProductCard } from '../components/product/ProductCard.tsx';
import { Badge } from '../components/ui/Badge.tsx';
import { Button } from '../components/ui/Button.tsx';
import { Input } from '../components/ui/Input.tsx';
import { Modal } from '../components/ui/Modal.tsx';
import { SeoHead } from '../components/ui/SeoHead.tsx';

type AccountTab = 'profile' | 'addresses' | 'orders' | 'wishlist' | 'password';

export function AccountPage() {
  const { user, authLoading, setUser, logout, orders, refreshOrders, wishlistIds, pushToast } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const tab = (searchParams.get('tab') as AccountTab) || 'profile';
  const setTab = (t: AccountTab) => setSearchParams({ tab: t });

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [loadingWishlist, setLoadingWishlist] = useState(false);

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [newLabel, setNewLabel] = useState('Home');
  const [newProvince, setNewProvince] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newWard, setNewWard] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setPhone(user.phone);
    }
  }, [user]);

  useEffect(() => {
    if (tab === 'orders' && user) {
      refreshOrders();
    }
  }, [tab, user, refreshOrders]);

  useEffect(() => {
    if (tab !== 'wishlist') return;
    let active = true;
    setLoadingWishlist(true);
    api
      .listProducts({ limit: 50 })
      .then((res) => {
        if (active) setCatalogProducts(res.items);
      })
      .finally(() => {
        if (active) setLoadingWishlist(false);
      });
    return () => {
      active = false;
    };
  }, [tab]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-[1320px] px-5 py-16 md:px-10">
        <div className="h-10 w-64 rounded skeleton-shimmer" />
        <div className="mt-8 h-64 rounded-[8px] skeleton-shimmer" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-[540px] px-5 py-20 text-center">
        <SeoHead title="Account" />
        <h1 className="font-display text-[30px] font-semibold">Sign in to view your account</h1>
        <p className="mt-2 text-[14px] text-[#858585]">
          Manage your profile, saved addresses, wishlist, and order history backed by Supabase.
        </p>
        <Button className="mt-6" onClick={() => navigate('/auth')}>
          Sign In / Register
        </Button>
      </div>
    );
  }

  const wishlistProducts = catalogProducts.filter((p) => wishlistIds.includes(p.id));

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.updateProfile(fullName.trim() || user.fullName, phone.trim());
      setUser(res.profile);
      pushToast('Personal information saved to database.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const addAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!newProvince.trim() || !newStreet.trim()) return;
    setSavingAddr(true);
    try {
      const res = await api.addAddress({
        label: newLabel.trim() || 'Additional Address',
        recipientName: user.fullName,
        phone: user.phone || '+84 900 000 000',
        province: newProvince.trim(),
        district: newDistrict.trim() || 'District 1',
        ward: newWard.trim() || 'Ward 1',
        streetAddress: newStreet.trim(),
      });
      setUser({ ...user, addresses: res.addresses });
      setAddrModalOpen(false);
      setNewLabel('Home');
      setNewProvince('');
      setNewDistrict('');
      setNewWard('');
      setNewStreet('');
      pushToast('Address saved to your address book.', 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to add address.', 'error');
    } finally {
      setSavingAddr(false);
    }
  };

  const deleteAddress = async (addrId: string) => {
    try {
      const res = await api.deleteAddress(addrId);
      setUser({ ...user, addresses: res.addresses });
      pushToast('Address removed.', 'info');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to remove address.', 'error');
    }
  };

  const updatePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      pushToast('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPwd !== confirmPwd) {
      pushToast('Passwords do not match.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await api.changePassword(newPwd);
      setNewPwd('');
      setConfirmPwd('');
      pushToast(res.message, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Unable to update password.', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-10 md:py-14">
      <SeoHead title="Your Account" description="Manage your SOLE profile, address book, orders, and wishlist." />

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[12px] text-[#858585]">Account Dashboard</p>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-[30px] font-semibold text-[#191919] md:text-[38px]">
              Hello, {user.fullName}
            </h1>
            {user.role === 'admin' && <Badge tone="dark">Admin</Badge>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <Button variant="accent" size="sm" onClick={() => navigate('/admin')}>
              <ShieldCheck className="h-4 w-4" /> Admin Dashboard →
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              logout();
              navigate('/auth');
            }}
          >
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="flex gap-2 overflow-x-auto rounded-[8px] border border-[#EAEAE7] bg-white p-2 lg:flex-col lg:p-3">
            {(
              [
                ['profile', 'Profile & Personal Info'],
                ['addresses', 'Address Book'],
                ['orders', `Order History (${orders.length})`],
                ['wishlist', `Wishlist (${wishlistIds.length})`],
                ['password', 'Change Password'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`shrink-0 rounded-[6px] px-3.5 py-2.5 text-left text-[13px] transition-colors ${
                  tab === k ? 'bg-[#F3F3F0] font-semibold text-[#191919]' : 'text-[#858585] hover:text-[#191919]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {tab === 'profile' && (
            <form onSubmit={saveProfile} className="space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Personal Information</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                <Input label="Email Address" type="email" value={user.email} disabled />
              </div>
              <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Button type="submit" loading={savingProfile}>
                Save Changes
              </Button>
            </form>
          )}

          {tab === 'addresses' && (
            <div className="space-y-4 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[22px] font-medium text-[#191919]">Address Book</h2>
                <Button variant="outline" size="sm" onClick={() => setAddrModalOpen(true)}>
                  <Plus className="h-4 w-4" /> Add Address
                </Button>
              </div>
              {user.addresses.length === 0 ? (
                <p className="text-[14px] text-[#858585]">No saved addresses yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {user.addresses.map((addr) => (
                    <div key={addr.id} className="flex flex-col justify-between rounded-[8px] border border-[#EAEAE7] p-4">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[13px] font-semibold text-[#191919]">{addr.label}</span>
                          {addr.isDefault && <Badge tone="accent">Default</Badge>}
                        </div>
                        <p className="text-[13px] text-[#858585]">
                          {addr.streetAddress}, {addr.ward}, {addr.district}, {addr.province}
                        </p>
                        <p className="text-[12px] text-[#858585]">{addr.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteAddress(addr.id)}
                        className="mt-3 inline-flex items-center gap-1 self-start text-[12px] text-[#858585] hover:text-[#B84A39]"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Order History</h2>
              {orders.length === 0 ? (
                <div className="py-6 text-[14px] text-[#858585]">
                  You have no orders yet.{' '}
                  <Link to="/shop" className="font-medium text-[#66745B] underline">
                    Explore the collection
                  </Link>
                  .
                </div>
              ) : (
                <div className="divide-y divide-[#EAEAE7]">
                  {orders.map((ord) => (
                    <div
                      key={ord.orderNumber}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1">
                        <p className="text-[15px] font-semibold text-[#191919]">#{ord.orderNumber}</p>
                        <p className="text-[13px] text-[#858585]">
                          {ord.items.length} item(s) · ${ord.total.toFixed(2)} USD
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          tone={
                            ord.status === 'delivered'
                              ? 'success'
                              : ord.status === 'cancelled'
                                ? 'error'
                                : 'accent'
                          }
                        >
                          {ord.status}
                        </Badge>
                        <Button variant="outline" size="sm" onClick={() => setSelectedOrder(ord)}>
                          Details
                        </Button>
                        <Link
                          to={`/track?order=${ord.orderNumber}`}
                          className="text-[12px] font-medium text-[#66745B] hover:underline"
                        >
                          Track →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-5 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Saved Wishlist</h2>
              {loadingWishlist ? (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="aspect-[4/5] rounded-[8px] skeleton-shimmer" />
                  ))}
                </div>
              ) : wishlistProducts.length === 0 ? (
                <p className="text-[14px] text-[#858585]">You haven&rsquo;t saved any silhouettes yet.</p>
              ) : (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'password' && (
            <form onSubmit={updatePassword} className="space-y-4 rounded-[8px] border border-[#EAEAE7] bg-white p-6 md:p-8">
              <h2 className="font-display text-[22px] font-medium text-[#191919]">Change Password</h2>
              <Input
                label="New Password (min 8 characters)"
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
              />
              <Input
                label="Confirm New Password"
                type="password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
              />
              <Button type="submit" loading={savingPwd}>
                Update Password
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder.orderNumber}` : ''}
      >
        {selectedOrder && (
          <div className="space-y-4 text-[13px]">
            <div className="space-y-2 border-b border-[#EAEAE7] pb-3">
              {selectedOrder.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>
                    {it.name} ({it.size}) × {it.quantity}
                  </span>
                  <span className="tabular-nums font-medium">${(it.price * it.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span className="tabular-nums">${selectedOrder.total.toFixed(2)} USD</span>
            </div>
            <Button fullWidth onClick={() => navigate(`/track?order=${selectedOrder.orderNumber}`)}>
              View Live Order Timeline
            </Button>
          </div>
        )}
      </Modal>

      {/* Add Address Modal */}
      <Modal open={addrModalOpen} onClose={() => setAddrModalOpen(false)} title="Add Shipping Address">
        <form onSubmit={addAddress} className="space-y-4">
          <Input label="Label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Home / Studio" />
          <Input label="Province / City *" value={newProvince} onChange={(e) => setNewProvince(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="District *" value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)} />
            <Input label="Ward *" value={newWard} onChange={(e) => setNewWard(e.target.value)} />
          </div>
          <Input label="Detailed Address *" value={newStreet} onChange={(e) => setNewStreet(e.target.value)} />
          <Button type="submit" fullWidth loading={savingAddr}>
            Save Address
          </Button>
        </form>
      </Modal>
    </div>
  );
}
