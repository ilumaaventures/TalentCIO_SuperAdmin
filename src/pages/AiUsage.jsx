import React, { useEffect, useState } from 'react';
import api from '../api';
import { Sparkles, Coins, Building2, Users, ShieldAlert, Loader2, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const AiUsage = () => {
    const [loading, setLoading] = useState(true);
    const [overview, setOverview] = useState(null);
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [companyDetails, setCompanyDetails] = useState(null);
    const [loadingCompany, setLoadingCompany] = useState(false);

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

    const openCompanyBreakdown = async (tenant) => {
        setSelectedCompany(tenant);
        setLoadingCompany(true);
        try {
            const res = await api.get(`/ai-usage/company/${tenant.companyId}`);
            setCompanyDetails(res.data);
        } catch (err) {
            toast.error('Failed to load tenant user breakdown');
        } finally {
            setLoadingCompany(false);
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
                        AI Token Usage & Tenant Quotas
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Period: <strong>{overview?.periodKey}</strong> • Hard-stop enforcement across all workspaces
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
                        <span>Active AI Workspaces</span>
                        <Building2 size={16} className="text-blue-500" />
                    </div>
                    <div className="mt-2 text-2xl font-black text-slate-900">{tenants.filter((t) => t.totalTokens > 0).length}</div>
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

            {/* Tenant Quota & Utilization Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-800">Workspace Token Usage & Monthly Quotas</h2>
                    <span className="text-xs text-slate-400">Click any workspace to inspect per-user consumption</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                            <tr>
                                <th className="px-4 py-2.5 text-left font-bold">Workspace</th>
                                <th className="px-4 py-2.5 text-left font-bold">Plan</th>
                                <th className="px-4 py-2.5 text-right font-bold">Used / Monthly Limit</th>
                                <th className="px-4 py-2.5 text-right font-bold">User Daily Cap</th>
                                <th className="px-4 py-2.5 text-right font-bold">Requests</th>
                                <th className="px-4 py-2.5 text-right font-bold">Blocked</th>
                                <th className="px-4 py-2.5 text-right font-bold">Est. Cost</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {tenants.map((t) => (
                                <tr
                                    key={t.companyId}
                                    onClick={() => openCompanyBreakdown(t)}
                                    className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                                >
                                    <td className="px-4 py-3">
                                        <div className="font-bold text-slate-900">{t.name}</div>
                                        <div className="text-[11px] text-slate-400">{t.subdomain}.talentcio.in</div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">{t.planName}</span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="font-bold text-slate-800">
                                            {Number(t.totalTokens || 0).toLocaleString()} / {Number(t.monthlyLimit || 0).toLocaleString()}
                                        </div>
                                        <div className="text-[10px] text-slate-400">{t.utilizationPct}% utilized</div>
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600">{Number(t.perUserDailyLimit || 0).toLocaleString()}</td>
                                    <td className="px-4 py-3 text-right text-slate-700">{t.requestCount}</td>
                                    <td className="px-4 py-3 text-right">
                                        <span className={t.quotaBlockedCount > 0 ? 'font-bold text-rose-600' : 'text-slate-400'}>
                                            {t.quotaBlockedCount}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right font-semibold text-slate-700">${Number(t.estimatedCostUsd || 0).toFixed(4)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Selected Company Per-User Drilldown */}
            {selectedCompany && (
                <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-indigo-100 bg-indigo-50/50 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Users size={16} className="text-indigo-600" />
                            <h3 className="text-sm font-black text-slate-900">
                                Per-User Breakdown: {selectedCompany.name}
                            </h3>
                        </div>
                        <button
                            type="button"
                            onClick={() => { setSelectedCompany(null); setCompanyDetails(null); }}
                            className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                            Close
                        </button>
                    </div>
                    {loadingCompany ? (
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
                    <div className="px-5 py-3.5 border-b border-slate-100">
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
