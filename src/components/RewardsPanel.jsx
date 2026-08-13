import React, { useState, useEffect } from 'react';
import { X, Gift, Copy, Check, Coins, Users } from 'lucide-react';
import { apiService } from '../services/api';

export default function RewardsPanel({ currentUser, onClose }) {
  const [rewards, setRewards] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    (async () => {
      if (!currentUser?.token) {
        setLoading(false);
        return;
      }
      const data = await apiService.fetchRewards(currentUser.token);
      setRewards(data);
      setLoading(false);
    })();
  }, [currentUser]);

  const referralLink = rewards ? `${window.location.origin}/?ref=${rewards.referral_code}` : '';

  // Every order placed by every friend who used this code — not just how
  // many friends signed up, matching the same order-count admin sees in
  // the Referrals tab.
  const totalReferredOrders = rewards?.referred_users
    ? rewards.referred_users.reduce((sum, ru) => sum + ru.orders.length, 0)
    : 0;

  const handleCopy = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reasonLabels = {
    blog_approved: '📝 Blog Post Approved',
    referral_bonus: '🤝 Friend Referral',
    redeemed: '🛒 Redeemed at Checkout',
    admin_adjustment: '⚙️ Admin Adjustment'
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-amber-200 overflow-hidden max-h-[85vh] flex flex-col">
        <div className="p-6 bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 border-b border-amber-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-amber-700" />
            <h2 className="text-lg font-extrabold font-serif-heading text-slate-900">Y.G® Rewards</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-amber-200 text-amber-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading ? (
            <p className="text-xs text-slate-500 text-center py-8">Loading your rewards...</p>
          ) : !rewards ? (
            <p className="text-xs text-slate-500 text-center py-8">Could not load your rewards right now. Please try again shortly.</p>
          ) : (
            <>
              <div className="bg-amber-800 text-white rounded-2xl p-5 text-center space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-amber-200 text-[11px] font-bold uppercase tracking-widest">
                  <Coins className="w-3.5 h-3.5" /> Points Balance
                </div>
                <p className="text-3xl font-black">{rewards.points_balance}</p>
                <p className="text-[11px] text-amber-200">
                  {rewards.min_redeem_threshold != null && rewards.points_balance < rewards.min_redeem_threshold
                    ? `Save ${rewards.min_redeem_threshold - rewards.points_balance} more to unlock redemption at checkout`
                    : 'Redeem at checkout for a discount'}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">Your Referral Code</p>
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <code className="flex-1 text-sm font-black text-amber-900 tracking-wider">{rewards.referral_code}</code>
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">Share this with friends — we track every order they place using your code, and refer enough friends and you could earn a bonus gift or coupon from our team.</p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                  <p className="text-xl font-black text-amber-800">{totalReferredOrders}</p>
                  <p className="text-[11px] text-amber-700 font-bold">Referred Orders</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-lg font-black text-slate-900">{rewards.referrals.completed}</p>
                  <p className="text-[11px] text-slate-500">Friends Ordered</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <p className="text-lg font-black text-slate-900">{rewards.referrals.pending}</p>
                  <p className="text-[11px] text-slate-500">Signed Up Only</p>
                </div>
              </div>

              {rewards.referred_users && rewards.referred_users.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Your Referred Friends
                  </p>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {rewards.referred_users.map((ru, i) => (
                      <div key={i} className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-800">{ru.name}</span>
                          <span className={`font-bold ${ru.status === 'completed' ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {ru.status === 'completed' ? 'Ordered ✓' : 'Signed up, no order yet'}
                          </span>
                        </div>
                        {ru.orders.length > 0 && (
                          <p className="text-[10px] text-slate-500">
                            {ru.orders.length} order{ru.orders.length > 1 ? 's' : ''} placed — most recent ₹{ru.orders[0].total_amount} ({ru.orders[0].order_status})
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">Points History</p>
                {rewards.ledger.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-4">No points activity yet — write a blog post or refer a friend to get started!</p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {rewards.ledger.map((entry, i) => (
                      <div key={i} className="flex items-center justify-between text-[11px] bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                        <span className="text-slate-600">{reasonLabels[entry.reason] || entry.reason}</span>
                        <span className={`font-bold ${entry.delta > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {entry.delta > 0 ? '+' : ''}{entry.delta}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
