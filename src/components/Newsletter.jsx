import React, { useState } from 'react';
import { Mail, CheckCircle2, Gift } from 'lucide-react';
import { apiService } from '../services/api';

export default function Newsletter({ onSubscribeEmail }) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribeError, setSubscribeError] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setSubscribeError('');
    setSubscribing(true);
    const res = await apiService.subscribeNewsletter(email);
    setSubscribing(false);
    if (res.success) {
      if (onSubscribeEmail) onSubscribeEmail(email);
      setSubscribed(true);
      setEmail('');
    } else {
      setSubscribeError(res.message || 'Failed to subscribe. Please try again.');
    }
  };

  return (
    <section className="py-12 bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white relative overflow-hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 bg-amber-900/40 p-8 rounded-3xl border border-amber-500/30 backdrop-blur-xs">
          
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 bg-amber-500/30 text-amber-200 text-xs font-bold px-3 py-1 rounded-full border border-amber-400/40">
              <Gift className="w-3.5 h-3.5 text-amber-300" />
              <span>Subscribe & Save 10%</span>
            </div>
            <h3 className="text-2xl font-extrabold font-serif-heading text-white">
              Join the Y.G® Culinary Family
            </h3>
            <p className="text-xs sm:text-sm text-amber-100/90 max-w-md">
              Receive traditional South Indian recipes, spice pairing guides, and member-only discounts straight to your inbox.
            </p>
          </div>

          <div className="w-full md:w-auto min-w-[320px]">
            {subscribed ? (
              <div className="bg-amber-950/80 p-4 rounded-2xl border border-amber-400 text-center space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                <h4 className="font-bold text-sm text-white">Welcome to Y.G® Family!</h4>
                <p className="text-xs text-amber-200">Check your inbox for your 10% coupon code.</p>
              </div>
            ) : (
              <div className="space-y-2">
                <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <input
                      type="email"
                      required
                      placeholder="Enter your email address..."
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 text-xs rounded-full bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                    />
                    <Mail className="w-4 h-4 text-amber-600 absolute left-3.5 top-3.5" />
                  </div>
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="bg-amber-950 hover:bg-black text-amber-300 font-bold text-xs px-6 py-3 rounded-full transition shadow-md border border-amber-700 whitespace-nowrap disabled:opacity-60"
                  >
                    {subscribing ? 'Subscribing...' : 'Subscribe Now'}
                  </button>
                </form>
                {subscribeError && (
                  <p className="text-xs text-rose-200 font-bold text-center sm:text-left">⚠️ {subscribeError}</p>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}
