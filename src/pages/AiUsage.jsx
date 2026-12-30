import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import {
    Sparkles,
    Coins,
    Building2,
    Users,
    ShieldAlert,
    ShieldCheck,
    Eye,
    Loader2,
    RefreshCw,
    Save,
    Search,
    Check
} from 'lucide-react';
import toast from 'react-hot-toast';

const formatAccessBadge = (t) => {
    if (t.aiEnabled !== true) {
        return { label: 'AI Disabled', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
    }
    if (t.accessMode === 'admins_only') {
        return { label: 'Admins Only', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    }
    if (t.accessMode === 'custom') {
        return {
            label: `Custom (${t.allowedRoleCount || 0}R / ${t.allowedUserCount || 0}U)`,
            cls: 'bg-indigo-50 text-indigo-700 border-indigo-200'
        };
    }
    return { label: 'All Authorized', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
};

const VISIBILITY_LABELS = {
    same_as_access: 'Match Access',
    all: 'All TA Users',
    admins_only: 'Admins Only',
    custom: 'Custom',
    hidden: 'Hidden in UI'
};

const RoleAndUserPicker = ({
    title,
    subtitle,
    roles = [],
    users = [],
    selectedRoleIds = [],
    selectedUserIds = [],
    onToggleRole,
    onToggleUser,
    disabled = false
}) => {
    const [search, setSearch] = useState('');

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return users;
        return users.filter((u) =>
            `${u.name} ${u.email} ${u.department}`.toLowerCase().includes(q)
        );
    }, [users, search]);

    return (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div>
                <div className="text-xs font-bold text-slate-800">{title}</div>
                {subtitle && <div className="text-[11px] text-slate-500">{subtitle}</div>}
            </div>

            {/* Role Chips */}
            <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Allowed Roles ({selectedRoleIds.length} selected)
                </div>
                {roles.length === 0 ? (
                    <p className="text-[11px] text-slate-400">No roles configured for this workspace.</p>
                ) : (
                    <div className="flex flex-wrap gap-1.5">
                        {roles.map((role) => {
                            const active = selectedRoleIds.includes(role._id);
                            return (
                                <button
                                    key={role._id}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => onToggleRole(role._id)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                                        active
                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                                    }`}
                                >
                                    {active && <Check size={11} />}
                                    <span>{role.name}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* User List */}
            <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Specific Users ({selectedUserIds.length} selected)
                    </div>
                    <div className="relative w-56">
                        <Search size={12} className="absolute left-2.5 top-2 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search user name or email..."
                            className="w-full pl-7 pr-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                </div>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                    {filteredUsers.length === 0 ? (
                        <div className="p-3 text-center text-[11px] text-slate-400">No matching users found.</div>
                    ) : (
                        filteredUsers.map((u) => {
                            const checked = selectedUserIds.includes(u._id);
                            return (
                                <label
                                    key={u._id}
                                    className="flex items-center justify-between gap-3 px-3 py-2 hover:bg-slate-50 cursor-pointer text-xs"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            disabled={disabled}
                                            onChange={() => onToggleUser(u._id)}
                                            className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                                        />
                                        <div className="min-w-0">
                                            <div className="font-semibold text-slate-800 truncate">{u.name}</div>
                                            <div className="text-[10px] text-slate-400 truncate">{u.email}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                        {(u.roles || []).map((r) => (
                                            <span key={r._id} className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                                                {r.name}
                                            </span>
                                        ))}
                                        {u.isActive === false && (
                                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-600 text-[10px] font-semibold">Inactive</span>
                                        )}
                                    </div>
                                </label>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
};

const AiUsage = () => {
    const { admin } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const requestedCompanyId = searchParams.get('companyId') || '';

    const canManageAiAccess = Boolean(
        admin?.role === 'Super Admin'
        || admin?.permissions?.manageAi
        || admin?.permissions?.manageCompanies
    );

    const [loading, setLoading] = useState(true);
    const [overview, setOverview] = useState(null);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [drillTab, setDrillTab] = useState('access'); // 'access' | 'usage'
    const [companyDetails, setCompanyDetails] = useState(null);
    const [loadingCompany, setLoadingCompany] = useState(false);

    // Company Access & Visibility Editor State
    const [accessData, setAccessData] = useState(null);
    const [loadingAccess, setLoadingAccess] = useState(false);
    const [savingAccess, setSavingAccess] = useState(false);
    const [formState, setFormState] = useState({
        enabled: false,
        monthlyTokenLimit: '',
        perUserDailyTokenLimit: '',
        hardStopOnQuota: true,
        autoScreenOnUpload: false,
        blindScreening: false,
        twoStagePreFilter: false,
        accessMode: 'all',
        alwaysAllowAdmins: true,
        allowedRoleIds: [],
        allowedUserIds: [],
        allowExternalVendors: true,
        visibilityMode: 'same_as_access',
        visibleRoleIds: [],
        visibleUserIds: [],
        usageVisibilityMode: 'permissions'
    });

    const loadOverview = async () => {
        setLoading(true);
        try {
            const res = await api.get('/ai-usage/overview');
            setOverview(res.data);
        } catch (err) {
            toast.error('Failed to load global AI token usage');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOverview();
    }, []);

    const openCompanyPanel = async (tenant, initialTab = 'access') => {
        setSelectedCompany(tenant);
        setDrillTab(initialTab);
        setLoadingCompany(true);
        setLoadingAccess(true);

        try {
            const [usageRes, accessRes] = await Promise.all([
                api.get(`/ai-usage/company/${tenant.companyId}`),
                api.get(`/ai-usage/company/${tenant.companyId}/access`)
            ]);
            setCompanyDetails(usageRes.data);
            setAccessData(accessRes.data);
            const s = accessRes.data?.settings || {};
            setFormState({
                enabled: s.enabled === true,
                monthlyTokenLimit: s.monthlyTokenLimit ?? '',
                perUserDailyTokenLimit: s.perUserDailyTokenLimit ?? '',
                hardStopOnQuota: s.hardStopOnQuota !== false,
                autoScreenOnUpload: Boolean(s.autoScreenOnUpload),
                blindScreening: Boolean(s.blindScreening),
                twoStagePreFilter: Boolean(s.twoStagePreFilter),
                accessMode: s.accessMode || 'all',
                alwaysAllowAdmins: s.alwaysAllowAdmins !== false,
                allowedRoleIds: Array.isArray(s.allowedRoleIds) ? s.allowedRoleIds : [],
                allowedUserIds: Array.isArray(s.allowedUserIds) ? s.allowedUserIds : [],
                allowExternalVendors: s.allowExternalVendors !== false,
                visibilityMode: s.visibilityMode || 'same_as_access',
                visibleRoleIds: Array.isArray(s.visibleRoleIds) ? s.visibleRoleIds : [],
                visibleUserIds: Array.isArray(s.visibleUserIds) ? s.visibleUserIds : [],
                usageVisibilityMode: s.usageVisibilityMode || 'permissions'
            });
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to load tenant AI controls');
        } finally {
            setLoadingCompany(false);
            setLoadingAccess(false);
        }
    };

    // Deep-link auto-open (?companyId=...)
    useEffect(() => {
        if (!requestedCompanyId || !overview?.tenants?.length) return;
        if (selectedCompany?.companyId === requestedCompanyId) return;
        const match = overview.tenants.find((t) => String(t.companyId) === String(requestedCompanyId));
        if (match) {
            openCompanyPanel(match, 'access');
        }
    }, [requestedCompanyId, overview]);

    const toggleListId = (field, id) => {
        setFormState((prev) => {
            const list = prev[field] || [];
            return {
                ...prev,
                [field]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
            };
        });
    };

    const handleSaveAccessPolicy = async (e) => {
        e.preventDefault();
        if (!selectedCompany?.companyId) return;
        setSavingAccess(true);
        try {
            await api.put(`/ai-usage/company/${selectedCompany.companyId}/access`, {
                ...formState,
                monthlyTokenLimit: formState.monthlyTokenLimit === '' ? null : Number(formState.monthlyTokenLimit),
                perUserDailyTokenLimit: formState.perUserDailyTokenLimit === '' ? null : Number(formState.perUserDailyTokenLimit)
            });
            toast.success(`Saved AI access & visibility rules for ${selectedCompany.name}`);
            await Promise.all([loadOverview(), openCompanyPanel(selectedCompany, drillTab)]);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to save AI access policy');
        } finally {
            setSavingAccess(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-full items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
        );
    }

    const totals = overview?.totals || {};
    const tenants = overview?.tenants || [];
    const topUsers = overview?.topUsers || [];

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <Sparkles className="text-indigo-600" size={22} />
                        AI Access, Visibility &amp; Token Quotas
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Period: <strong>{overview?.periodKey}</strong> • Control which workspaces, roles &amp; users can run or see AI options
                    </p>
                </div>
                <button
                    type="button"
                    onClick={loadOverview}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
                >
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                        <span>Total Tokens</span>
                        <Coins size={16} className="text-indigo-500" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-slate-900">{Number(totals.totalTokens || 0).toLocaleString()}</div>
                    <div className="mt-1 text-xs text-slate-500">
                        In: {Number(totals.inputTokens || 0).toLocaleString()} • Out: {Number(totals.outputTokens || 0).toLocaleString()}
                    </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                        <span>Estimated Cost</span>
                        <Sparkles size={16} className="text-emerald-500" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-slate-900">${Number(totals.estimatedCostUsd || 0).toFixed(4)}</div>
                    <div className="mt-1 text-xs text-slate-500">{Number(totals.requestCount || 0).toLocaleString()} total AI requests</div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                        <span>AI-Enabled Workspaces</span>
                        <Building2 size={16} className="text-blue-500" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-slate-900">{tenants.filter((t) => t.aiEnabled === true).length}</div>
                    <div className="mt-1 text-xs text-slate-500">of {tenants.length} total workspaces</div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                        <span>Hard-Stop Blocks</span>
                        <ShieldAlert size={16} className="text-rose-500" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-rose-600">{Number(totals.quotaBlockedCount || 0).toLocaleString()}</div>
                    <div className="mt-1 text-xs text-slate-500">{Number(totals.failedCount || 0)} upstream failures</div>
                </div>
            </div>

            {/* Tenant Quota & Access Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-800">Workspace AI Access, Visibility &amp; Monthly Quotas</h2>
                    <span className="text-xs text-slate-400">Select any workspace to manage users, roles, visibility &amp; usage</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                                <th className="px-4 py-2.5 text-left font-bold">Workspace</th>
                                <th className="px-4 py-2.5 text-left font-bold">Plan</th>
                                <th className="px-4 py-2.5 text-left font-bold">AI Access / Visibility</th>
                                <th className="px-4 py-2.5 text-right font-bold">Used / Monthly Limit</th>
                                <th className="px-4 py-2.5 text-right font-bold">Requests</th>
                                <th className="px-4 py-2.5 text-right font-bold">Est. Cost</th>
                                <th className="px-4 py-2.5 text-right font-bold">Controls</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {tenants.map((t) => {
                                const badge = formatAccessBadge(t);
                                const isSelected = selectedCompany?.companyId === t.companyId;
                                return (
                                    <tr
                                        key={t.companyId}
                                        onClick={() => openCompanyPanel(t, 'access')}
                                        className={`cursor-pointer transition-colors ${isSelected ? 'bg-indigo-50/70' : 'hover:bg-indigo-50/40'}`}
                                    >
                                        <td className="px-4 py-3">
                                            <div className="font-bold text-slate-900">{t.name}</div>
                                            <div className="text-[11px] text-slate-400">{t.subdomain}.talentcio.in</div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">{t.planName}</span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge.cls}`}>
                                                    {badge.label}
                                                </span>
                                                <span className="px-2 py-0.5 rounded-full border border-slate-200 bg-white text-[10px] font-semibold text-slate-600">
                                                    UI: {VISIBILITY_LABELS[t.visibilityMode] || 'Match Access'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="font-bold text-slate-800">
                                                {Number(t.totalTokens || 0).toLocaleString()} / {Number(t.monthlyLimit || 0).toLocaleString()}
                                            </div>
                                            <div className="text-[10px] text-slate-400">{t.utilizationPct}% utilized</div>
                                        </td>
                                        <td className="px-4 py-3 text-right text-slate-700">{t.requestCount}</td>
                                        <td className="px-4 py-3 text-right font-semibold text-slate-700">${Number(t.estimatedCostUsd || 0).toFixed(4)}</td>
                                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                            <div className="inline-flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => openCompanyPanel(t, 'access')}
                                                    className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                                                >
                                                    Access
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => openCompanyPanel(t, 'usage')}
                                                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold cursor-pointer"
                                                >
                                                    Usage
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Selected Company Access Control & User Breakdown */}
            {selectedCompany && (
                <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-indigo-100 bg-indigo-50/50 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <ShieldCheck size={18} className="text-indigo-600" />
                            <div>
                                <h3 className="text-sm font-black text-slate-900">
                                    {selectedCompany.name} — AI Controls &amp; Telemetry
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                    Plan: {selectedCompany.planName} • {selectedCompany.subdomain}.talentcio.in
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                                <button
                                    type="button"
                                    onClick={() => setDrillTab('access')}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                        drillTab === 'access' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    Access &amp; UI Visibility
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDrillTab('usage')}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                        drillTab === 'usage' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    User Token Usage
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedCompany(null);
                                    setCompanyDetails(null);
                                    setAccessData(null);
                                    if (requestedCompanyId) setSearchParams({});
                                }}
                                className="px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>

                    {drillTab === 'access' ? (
                        loadingAccess ? (
                            <div className="p-8 flex items-center justify-center text-slate-500 gap-2 text-xs">
                                <Loader2 size={16} className="animate-spin text-indigo-600" /> Loading workspace roles and users...
                            </div>
                        ) : (
                            <form onSubmit={handleSaveAccessPolicy} className="p-5 space-y-5">
                                {!canManageAiAccess && (
                                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 font-medium">
                                        Read-only mode: your SuperAdmin role can view AI analytics, while changing workspace AI permissions requires <code>manageAi</code> or <code>manageCompanies</code>.
                                    </div>
                                )}

                                {/* Top Switch + Quotas */}
                                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                                    <label className="flex items-center gap-2.5 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            disabled={!canManageAiAccess}
                                            checked={formState.enabled}
                                            onChange={(e) => setFormState((p) => ({ ...p, enabled: e.target.checked }))}
                                            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                                        />
                                        <div>
                                            <div className="text-xs font-bold text-slate-800">Enable AI for Workspace</div>
                                            <div className="text-[11px] text-slate-500">Master on/off toggle</div>
                                        </div>
                                    </label>

                                    <div>
                                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Monthly Token Limit</label>
                                        <input
                                            type="number"
                                            min="0"
                                            disabled={!canManageAiAccess}
                                            value={formState.monthlyTokenLimit}
                                            onChange={(e) => setFormState((p) => ({ ...p, monthlyTokenLimit: e.target.value }))}
                                            placeholder={`Plan: ${Number(accessData?.plan?.aiMonthlyTokenLimit ?? 500000).toLocaleString()}`}
                                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Per-User Daily Limit</label>
                                        <input
                                            type="number"
                                            min="0"
                                            disabled={!canManageAiAccess}
                                            value={formState.perUserDailyTokenLimit}
                                            onChange={(e) => setFormState((p) => ({ ...p, perUserDailyTokenLimit: e.target.value }))}
                                            placeholder={`Plan: ${Number(accessData?.plan?.aiPerUserDailyTokenLimit ?? 50000).toLocaleString()}`}
                                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-1.5 text-xs">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                disabled={!canManageAiAccess}
                                                checked={formState.blindScreening}
                                                onChange={(e) => setFormState((p) => ({ ...p, blindScreening: e.target.checked }))}
                                                className="h-3.5 w-3.5 rounded text-indigo-600"
                                            />
                                            <span className="font-semibold text-slate-700">Blind AI Screening</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                disabled={!canManageAiAccess}
                                                checked={formState.twoStagePreFilter}
                                                onChange={(e) => setFormState((p) => ({ ...p, twoStagePreFilter: e.target.checked }))}
                                                className="h-3.5 w-3.5 rounded text-indigo-600"
                                            />
                                            <span className="font-semibold text-slate-700">Two-Stage Pre-Filter</span>
                                        </label>
                                    </div>
                                </div>

                                {/* Section 1: Who Can Have Access to Use AI */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-700">
                                        <ShieldCheck size={14} /> 1. Who Can Access &amp; Run AI
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                        {[
                                            { id: 'all', title: 'All Authorized Users', desc: 'Anyone with TA/Recruitment edit permissions' },
                                            { id: 'admins_only', title: 'Workspace Admins Only', desc: 'Only Tenant Admins / System Admins can trigger AI' },
                                            { id: 'custom', title: 'Selected Roles & Users', desc: 'Strict whitelist by Roles and/or individual Users' }
                                        ].map((opt) => (
                                            <button
                                                key={opt.id}
                                                type="button"
                                                disabled={!canManageAiAccess}
                                                onClick={() => setFormState((p) => ({ ...p, accessMode: opt.id }))}
                                                className={`rounded-xl border p-3 text-left transition cursor-pointer disabled:opacity-60 ${
                                                    formState.accessMode === opt.id
                                                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600'
                                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                                }`}
                                            >
                                                <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                                                <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex flex-wrap gap-5 text-xs pt-1">
                                        {formState.accessMode === 'custom' && (
                                            <label className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    disabled={!canManageAiAccess}
                                                    checked={formState.alwaysAllowAdmins}
                                                    onChange={(e) => setFormState((p) => ({ ...p, alwaysAllowAdmins: e.target.checked }))}
                                                    className="h-3.5 w-3.5 rounded text-indigo-600"
                                                />
                                                <span className="font-semibold text-slate-700">Always include Workspace Admins</span>
                                            </label>
                                        )}
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                disabled={!canManageAiAccess}
                                                checked={formState.allowExternalVendors}
                                                onChange={(e) => setFormState((p) => ({ ...p, allowExternalVendors: e.target.checked }))}
                                                className="h-3.5 w-3.5 rounded text-indigo-600"
                                            />
                                            <span className="font-semibold text-slate-700">Allow External Recruitment Vendors to trigger AI</span>
                                        </label>
                                    </div>

                                    {formState.accessMode === 'custom' && (
                                        <RoleAndUserPicker
                                            title="AI Execution Whitelist"
                                            subtitle="Checked roles and users are permitted to run AI scans and JD parsing."
                                            roles={accessData?.roles || []}
                                            users={accessData?.users || []}
                                            selectedRoleIds={formState.allowedRoleIds}
                                            selectedUserIds={formState.allowedUserIds}
                                            onToggleRole={(id) => toggleListId('allowedRoleIds', id)}
                                            onToggleUser={(id) => toggleListId('allowedUserIds', id)}
                                            disabled={!canManageAiAccess}
                                        />
                                    )}
                                </div>

                                {/* Section 2: Who All Can See AI Options & Usage */}
                                <div className="space-y-3 pt-2 border-t border-slate-100">
                                    <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-700">
                                        <Eye size={14} /> 2. Who All Can See AI Options &amp; Scores
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                                AI Scan Buttons, Filters &amp; Score Badges Visibility
                                            </label>
                                            <select
                                                disabled={!canManageAiAccess}
                                                value={formState.visibilityMode}
                                                onChange={(e) => setFormState((p) => ({ ...p, visibilityMode: e.target.value }))}
                                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                                            >
                                                <option value="same_as_access">Only Users With AI Access (Hidden for others)</option>
                                                <option value="all">All TA/Recruitment Users See Scores (Scan buttons only for AI-enabled users)</option>
                                                <option value="admins_only">Workspace Admins Only</option>
                                                <option value="custom">Selected Roles &amp; Users Only</option>
                                                <option value="hidden">Hide All AI Options in Workspace UI</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                                &quot;AI Token Usage&quot; Page &amp; Sidebar Visibility
                                            </label>
                                            <select
                                                disabled={!canManageAiAccess}
                                                value={formState.usageVisibilityMode}
                                                onChange={(e) => setFormState((p) => ({ ...p, usageVisibilityMode: e.target.value }))}
                                                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                                            >
                                                <option value="permissions">Admins &amp; Users with Usage/Analytics Permission</option>
                                                <option value="same_as_access">Anyone With AI Execution Access</option>
                                                <option value="admins_only">Workspace Admins Only</option>
                                                <option value="hidden">Hidden From Workspace (SuperAdmin Only)</option>
                                            </select>
                                        </div>
                                    </div>

                                    {formState.visibilityMode === 'custom' && (
                                        <RoleAndUserPicker
                                            title="AI UI Visibility Whitelist"
                                            subtitle="Only checked roles and users will see AI filters, scores, and AI scan options in the workspace UI."
                                            roles={accessData?.roles || []}
                                            users={accessData?.users || []}
                                            selectedRoleIds={formState.visibleRoleIds}
                                            selectedUserIds={formState.visibleUserIds}
                                            onToggleRole={(id) => toggleListId('visibleRoleIds', id)}
                                            onToggleUser={(id) => toggleListId('visibleUserIds', id)}
                                            disabled={!canManageAiAccess}
                                        />
                                    )}
                                </div>

                                {canManageAiAccess && (
                                    <div className="flex justify-end pt-2 border-t border-slate-100">
                                        <button
                                            type="submit"
                                            disabled={savingAccess}
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm disabled:opacity-60 cursor-pointer"
                                        >
                                            {savingAccess ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                            {savingAccess ? 'Saving Policy...' : 'Save AI Access & Visibility Policy'}
                                        </button>
                                    </div>
                                )}
                            </form>
                        )
                    ) : loadingCompany ? (
                        <div className="p-8 flex items-center justify-center text-slate-500 gap-2 text-xs">
                            <Loader2 size={16} className="animate-spin text-indigo-600" /> Loading user breakdown...
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                                    <tr>
                                        <th className="px-4 py-2 text-left font-bold">User</th>
                                        <th className="px-4 py-2 text-right font-bold">Today Tokens</th>
                                        <th className="px-4 py-2 text-right font-bold">Month Tokens</th>
                                        <th className="px-4 py-2 text-right font-bold">Requests</th>
                                        <th className="px-4 py-2 text-right font-bold">Blocked</th>
                                        <th className="px-4 py-2 text-right font-bold">Est. Cost</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {(companyDetails?.byUser || []).length === 0 ? (
                                        <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">No user activity in this period.</td></tr>
                                    ) : (
                                        companyDetails.byUser.map((u, idx) => (
                                            <tr key={u.userId || idx}>
                                                <td className="px-4 py-2.5">
                                                    <div className="font-bold text-slate-800">{u.name}</div>
                                                    <div className="text-[11px] text-slate-400">{u.email}</div>
                                                </td>
                                                <td className="px-4 py-2.5 text-right text-slate-600">{Number(u.todayTokens || 0).toLocaleString()}</td>
                                                <td className="px-4 py-2.5 text-right font-bold text-indigo-700">{Number(u.totalTokens || 0).toLocaleString()}</td>
                                                <td className="px-4 py-2.5 text-right text-slate-700">{u.requestCount}</td>
                                                <td className="px-4 py-2.5 text-right text-rose-600 font-semibold">{u.quotaBlockedCount}</td>
                                                <td className="px-4 py-2.5 text-right text-slate-700">${Number(u.estimatedCostUsd || 0).toFixed(4)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Top Users Across Platform */}
            {topUsers.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
                        <Users size={15} className="text-indigo-600" />
                        <h3 className="text-sm font-black text-slate-800">Top AI Users Across All Workspaces</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                                <tr>
                                    <th className="px-4 py-2 text-left font-bold">User</th>
                                    <th className="px-4 py-2 text-left font-bold">Workspace</th>
                                    <th className="px-4 py-2 text-right font-bold">Requests</th>
                                    <th className="px-4 py-2 text-right font-bold">Tokens Used</th>
                                    <th className="px-4 py-2 text-right font-bold">Est. Cost</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {topUsers.map((u, idx) => (
                                    <tr key={`${u.companyId}-${u.userId}-${idx}`}>
                                        <td className="px-4 py-2.5">
                                            <div className="font-bold text-slate-800">{u.name}</div>
                                            <div className="text-[11px] text-slate-400">{u.email}</div>
                                        </td>
                                        <td className="px-4 py-2.5 text-slate-700 font-medium">{u.companyName}</td>
                                        <td className="px-4 py-2.5 text-right text-slate-600">{u.requestCount}</td>
                                        <td className="px-4 py-2.5 text-right font-bold text-indigo-700">{Number(u.totalTokens || 0).toLocaleString()}</td>
                                        <td className="px-4 py-2.5 text-right text-slate-600">${Number(u.estimatedCostUsd || 0).toFixed(4)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AiUsage;
