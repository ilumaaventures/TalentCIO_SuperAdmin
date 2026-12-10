import React, { useState, useEffect } from 'react';
import { X, Loader2, Eye, EyeOff, KeyRound, RefreshCw, Copy, Check } from 'lucide-react';
import api from '../api';
import toast from 'react-hot-toast';

const PASSWORD_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$!';

const generateStrongPassword = (length = 12) => {
    const cryptoApi = globalThis.crypto;
    if (cryptoApi?.getRandomValues) {
        const bytes = new Uint8Array(length);
        cryptoApi.getRandomValues(bytes);
        return Array.from(bytes, (byte) => PASSWORD_CHARSET[byte % PASSWORD_CHARSET.length]).join('');
    }
    return Array.from({ length }, () => PASSWORD_CHARSET[Math.floor(Math.random() * PASSWORD_CHARSET.length)]).join('');
};


//adding comment to check the CI/CD pipeline

const CompanyForm = ({ isOpen, onClose, company = null, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '', subdomain: '', email: '', contactPerson: '', contactPhone: '',
        industry: '', country: '', timezone: 'Asia/Kolkata', planId: '',
        allowedDomains: '' // comma-separated domains string for UI
    });
    const [plans, setPlans] = useState([]);
    const [createAdmin, setCreateAdmin] = useState(false);
    const [adminData, setAdminData] = useState({
        firstName: '', lastName: '', email: '', password: ''
    });
    const [showPassword, setShowPassword] = useState(false);

    // Tenant admin password reset state (Edit mode)
    const [tenantAdmins, setTenantAdmins] = useState([]);
    const [loadingAdmins, setLoadingAdmins] = useState(false);
    const [selectedAdminId, setSelectedAdminId] = useState('');
    const [resetPasswordValue, setResetPasswordValue] = useState('');
    const [showResetPassword, setShowResetPassword] = useState(false);
    const [requirePasswordReset, setRequirePasswordReset] = useState(false);
    const [resettingPassword, setResettingPassword] = useState(false);
    const [lastResetResult, setLastResetResult] = useState(null);
    const [copiedResetPassword, setCopiedResetPassword] = useState(false);

    useEffect(() => {
        if (isOpen) {
            api.get('/plans').then(res => setPlans(res.data)).catch(console.error);
            if (company) {
                setFormData({
                    name: company.name || '',
                    subdomain: company.subdomain || '',
                    email: company.email || '',
                    contactPerson: company.contactPerson || '',
                    contactPhone: company.contactPhone || '',
                    industry: company.industry || '',
                    country: company.country || '',
                    timezone: company.timezone || 'Asia/Kolkata',
                    planId: company.planId?._id || company.planId || '',
                    allowedDomains: Array.isArray(company.allowedDomains) ? company.allowedDomains.join(', ') : ''
                });
                setResetPasswordValue('');
                setShowResetPassword(false);
                setRequirePasswordReset(false);
                setLastResetResult(null);
                setCopiedResetPassword(false);
                setLoadingAdmins(true);
                api.get(`/companies/${company._id}/admins`)
                    .then((res) => {
                        const admins = Array.isArray(res.data?.admins) ? res.data.admins : [];
                        setTenantAdmins(admins);
                        setSelectedAdminId(admins[0]?._id || '');
                    })
                    .catch(() => {
                        setTenantAdmins([]);
                        setSelectedAdminId('');
                    })
                    .finally(() => setLoadingAdmins(false));
            } else {
                setFormData({
                    name: '', subdomain: '', email: '', contactPerson: '', contactPhone: '',
                    industry: '', country: '', timezone: 'Asia/Kolkata', planId: '',
                    allowedDomains: ''
                });
                setCreateAdmin(false);
                setAdminData({ firstName: '', lastName: '', email: '', password: '' });
                setShowPassword(false);
                setTenantAdmins([]);
                setSelectedAdminId('');
                setResetPasswordValue('');
                setLastResetResult(null);
            }
        }
    }, [isOpen, company]);

    const handleResetAdminPassword = async () => {
        if (!company?._id || !selectedAdminId) {
            toast.error('Please select a tenant admin');
            return;
        }
        if (resetPasswordValue && resetPasswordValue.trim().length < 6) {
            toast.error('Password must be at least 6 characters long');
            return;
        }

        setResettingPassword(true);
        try {
            const payload = {
                adminUserId: selectedAdminId,
                requirePasswordReset
            };
            if (resetPasswordValue.trim()) {
                payload.newPassword = resetPasswordValue;
            }

            const res = await api.post(`/companies/${company._id}/reset-admin-password`, payload);
            const appliedPassword = res.data?.tempPassword || resetPasswordValue;
            setLastResetResult({
                email: res.data?.adminUser?.email || '',
                password: appliedPassword
            });
            setCopiedResetPassword(false);
            toast.success(res.data?.message || 'Admin password reset successfully');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to reset admin password');
        } finally {
            setResettingPassword(false);
        }
    };

    const handleCopyPassword = async (text) => {
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            setCopiedResetPassword(true);
            toast.success('Password copied to clipboard');
            setTimeout(() => setCopiedResetPassword(false), 2000);
        } catch {
            toast.error('Failed to copy password');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const payload = {
                ...formData,
                planId: formData.planId || null,
                allowedDomains: formData.allowedDomains.split(',').map(d => d.trim()).filter(d => d !== '')
            };
            if (!company) {
                payload.adminUser = adminData;
            }

            if (company) {
                delete payload.subdomain; // subdomain is immutable after creation
                await api.put(`/companies/${company._id}`, payload);
                toast.success('Company updated successfully');
            } else {
                await api.post('/companies', payload);
                toast.success('Company and Admin created successfully');
            }
            onSuccess();
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
                    <h2 className="text-xl font-bold text-slate-800">{company ? 'Edit Company' : 'Add New Company'}</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-2 hover:bg-slate-100 rounded-full">
                        <X size={20} />
                    </button>
                </div>

                <div className="overflow-y-auto p-6 flex-1">
                    <form id="company-form" onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Company Name *</label>
                                <input required type="text" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                    value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Subdomain *</label>
                                <div className="flex rounded-lg shadow-sm">
                                    <input required type="text" className="flex-1 min-w-0 px-4 py-2.5 border border-slate-300 rounded-none rounded-l-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                        value={formData.subdomain} onChange={e => setFormData({ ...formData, subdomain: e.target.value })} disabled={!!company} placeholder="e.g. acme" />
                                    <span className="inline-flex items-center px-3 rounded-r-lg border border-l-0 border-slate-300 bg-slate-50 text-slate-500 text-sm">
                                        {import.meta.env.VITE_MAIN_DOMAIN || '.talentcio.in'}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Company Email *</label>
                                <input required type="email" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                    value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Subscription Plan</label>
                                <select className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm appearance-none"
                                    value={formData.planId} onChange={e => setFormData({ ...formData, planId: e.target.value })}>
                                    <option value="">Select a plan</option>
                                    {plans.map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Contact Person</label>
                                <input type="text" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                    value={formData.contactPerson} onChange={e => setFormData({ ...formData, contactPerson: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Contact Phone</label>
                                <input type="text" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                    value={formData.contactPhone} onChange={e => setFormData({ ...formData, contactPhone: e.target.value })} />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Industry</label>
                                <input type="text" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                    value={formData.industry} onChange={e => setFormData({ ...formData, industry: e.target.value })} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
                                <input type="text" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                    value={formData.country} onChange={e => setFormData({ ...formData, country: e.target.value })} />
                            </div>

                            <div className="col-span-full">
                                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                                    Allowed Email Domains
                                    <span className="text-[10px] font-normal text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded italic">Security Policy</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="example.com, example.in (separate with commas)"
                                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                    value={formData.allowedDomains}
                                    onChange={e => setFormData({ ...formData, allowedDomains: e.target.value })}
                                />
                                <p className="mt-1 text-xs text-slate-500">Only users with these email domains will be able to join this company. Leave empty for no restriction.</p>
                            </div>

                            {/* Section for Resetting Tenant Admin Password (Edit mode) */}
                            {company && (
                                <div className="col-span-full border-t border-slate-100 pt-6 mt-2">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center gap-2">
                                            <KeyRound size={18} className="text-indigo-600" />
                                            <h3 className="text-base font-bold text-slate-800">Reset Tenant Admin Password</h3>
                                        </div>
                                        <span className="text-[11px] font-medium text-slate-400">Stored on Admin user account</span>
                                    </div>

                                    {loadingAdmins ? (
                                        <div className="flex items-center gap-2 text-sm text-slate-500 py-3">
                                            <Loader2 size={16} className="animate-spin text-indigo-600" />
                                            Loading tenant admin accounts...
                                        </div>
                                    ) : tenantAdmins.length === 0 ? (
                                        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                                            No admin user found for this tenant.
                                        </p>
                                    ) : (
                                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                                                        Select Admin Account
                                                    </label>
                                                    <select
                                                        value={selectedAdminId}
                                                        onChange={(e) => {
                                                            setSelectedAdminId(e.target.value);
                                                            setLastResetResult(null);
                                                        }}
                                                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg bg-white text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                                                    >
                                                        {tenantAdmins.map((admin) => {
                                                            const fullName = `${admin.firstName || ''} ${admin.lastName || ''}`.trim() || 'Admin';
                                                            return (
                                                                <option key={admin._id} value={admin._id}>
                                                                    {fullName} ({admin.email}){admin.isActive ? '' : ' - Inactive'}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </div>

                                                <div>
                                                    <div className="flex items-center justify-between mb-1">
                                                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                                            New Password
                                                        </label>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setResetPasswordValue(generateStrongPassword());
                                                                setShowResetPassword(true);
                                                            }}
                                                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1"
                                                        >
                                                            <RefreshCw size={12} />
                                                            Generate
                                                        </button>
                                                    </div>
                                                    <div className="relative">
                                                        <input
                                                            type={showResetPassword ? 'text' : 'password'}
                                                            value={resetPasswordValue}
                                                            onChange={(e) => setResetPasswordValue(e.target.value)}
                                                            placeholder="Enter password or leave blank to auto-generate"
                                                            className="w-full pl-3.5 pr-10 py-2.5 border border-slate-300 rounded-lg bg-white text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowResetPassword(!showResetPassword)}
                                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                                                        >
                                                            {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-3">
                                                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                                                    <input
                                                        type="checkbox"
                                                        checked={requirePasswordReset}
                                                        onChange={(e) => setRequirePasswordReset(e.target.checked)}
                                                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                                    />
                                                    Require password change on next login
                                                </label>

                                                <button
                                                    type="button"
                                                    onClick={handleResetAdminPassword}
                                                    disabled={resettingPassword || !selectedAdminId}
                                                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
                                                >
                                                    {resettingPassword ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
                                                    Reset Admin Password
                                                </button>
                                            </div>

                                            {lastResetResult && (
                                                <div className="flex items-center justify-between gap-3 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 text-xs text-emerald-900">
                                                    <div>
                                                        <span className="font-semibold">New password set for {lastResetResult.email}:</span>{' '}
                                                        <code className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-200">
                                                            {lastResetResult.password}
                                                        </code>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleCopyPassword(lastResetResult.password)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-100 font-semibold shrink-0"
                                                    >
                                                        {copiedResetPassword ? <Check size={13} /> : <Copy size={13} />}
                                                        {copiedResetPassword ? 'Copied' : 'Copy'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Section for Initial Admin User */}
                            {!company && (
                                <div className="col-span-full border-t border-slate-100 pt-6 mt-2">
                                    <h3 className="text-lg font-bold text-slate-800 mb-4">Setup Initial Admin Account</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-top-2 duration-200">
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Admin First Name *</label>
                                            <input required type="text" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                                value={adminData.firstName} onChange={e => setAdminData({ ...adminData, firstName: e.target.value })} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Admin Last Name *</label>
                                            <input required type="text" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                                value={adminData.lastName} onChange={e => setAdminData({ ...adminData, lastName: e.target.value })} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Admin Email *</label>
                                            <input required type="email" className="w-full px-4 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                                value={adminData.email} onChange={e => setAdminData({ ...adminData, email: e.target.value })} />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Admin Password *</label>
                                            <div className="relative">
                                                <input required type={showPassword ? 'text' : 'password'} title="At least 6 characters" className="w-full pl-4 pr-10 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 bg-white transition-all outline-none text-sm"
                                                    value={adminData.password} onChange={e => setAdminData({ ...adminData, password: e.target.value })} minLength={6} />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword(!showPassword)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-md"
                                                >
                                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </form>
                </div>

                <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors">
                        Cancel
                    </button>
                    <button type="submit" form="company-form" disabled={loading} className="px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-slate-900 flex items-center gap-2 disabled:opacity-70 transition-colors">
                        {loading && <Loader2 size={16} className="animate-spin" />}
                        {company ? 'Save Changes' : 'Create Company'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CompanyForm;
