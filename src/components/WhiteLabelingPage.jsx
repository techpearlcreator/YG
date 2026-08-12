import React, { useState } from 'react';
import { PackageCheck, Factory, ShieldCheck, Send, CheckCircle2, Truck, Award, Sparkles, Building2, Leaf, Flame, Package, Check, Globe, Plane, FileCheck } from 'lucide-react';
import { apiService } from '../services/api';

export default function WhiteLabelingPage() {
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    productInterest: 'Asafoetida (Hing) Private Labeling',
    volume: '50kg - 250kg',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    const res = await apiService.submitWhiteLabelInquiry({
      name: formData.name,
      company_name: formData.company,
      email: formData.email,
      phone: formData.phone,
      product_interest: formData.productInterest,
      estimated_quantity: formData.volume,
      message: formData.message
    });
    setSubmitting(false);
    if (res.success) {
      setSubmitted(true);
    } else {
      setSubmitError(res.message || 'Failed to send your inquiry. Please try again.');
    }
  };

  return (
    <div className="py-12 bg-[#FFFDF7] min-h-screen space-y-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Page Hero Header */}
        <div className="bg-gradient-to-r from-slate-950 via-amber-950 to-slate-950 rounded-3xl p-8 lg:p-14 text-white shadow-2xl relative overflow-hidden border border-amber-800">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative z-10 max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-widest bg-amber-900/80 px-3 py-1 rounded-full border border-amber-700">
              <Factory className="w-3.5 h-3.5" /> B2B & Private Label Solutions
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-serif-heading text-white leading-tight">
              White Labeling & Contract Manufacturing
            </h1>
            <p className="text-sm sm:text-base text-amber-200/90 leading-relaxed">
              Launch your own brand of premium Asafoetida (Hing), multigrain Health Mix, or natural Benzoin Sambrani. Backed by Mayil Agro Foods' 90+ years of manufacturing expertise and FSSAI certified facilities.
            </p>
            <div className="pt-2 flex flex-wrap gap-3 text-xs font-bold text-amber-300">
              <span className="flex items-center gap-1.5 bg-amber-900/60 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Custom Formulations
              </span>
              <span className="flex items-center gap-1.5 bg-amber-900/60 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Flexible MOQs
              </span>
              <span className="flex items-center gap-1.5 bg-amber-900/60 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Turnkey Packaging
              </span>
              <span className="flex items-center gap-1.5 bg-amber-900/60 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Global Export Ready
              </span>
            </div>
          </div>
        </div>

        {/* B2B Services Grid */}
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full">
              Contract Manufacturing Offerings
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
              Our OEM & Private Label Solutions
            </h2>
            <p className="text-slate-600 text-sm">
              We provide complete end-to-end manufacturing, custom compounding, and private branding options tailored for FMCG brands, supermarkets, and distributors.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Service 1: Asafoetida */}
            <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-sm hover:shadow-xl transition-all space-y-4 relative group">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-700 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-amber-500/20 group-hover:scale-110 transition-transform">
                <Sparkles className="w-7 h-7 text-white" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-xl font-serif-heading">
                Private Label Asafoetida (Hing)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Custom compounded Asafoetida powder, cakes, and granules. Available in standard, gold quality, and 100% gluten-free variants with your brand logo & label.
              </p>
              <ul className="text-xs text-slate-700 space-y-2 pt-2 border-t border-slate-100 font-medium">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Hing Powder (10g to 1kg packs)</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Traditional Compounded Hing Cake</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Custom Aroma & Intensity Adjustments</li>
              </ul>
            </div>

            {/* Service 2: Health Mix */}
            <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-sm hover:shadow-xl transition-all space-y-4 relative group">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-700 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-emerald-500/20 group-hover:scale-110 transition-transform">
                <Leaf className="w-7 h-7 text-white" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-xl font-serif-heading">
                OEM Health Mix Powders
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Multigrain energy mixes formulated from sprouted pulses, millets, nuts, and natural spices. Customized grain ratios to suit regional taste profiles.
              </p>
              <ul className="text-xs text-slate-700 space-y-2 pt-2 border-t border-slate-100 font-medium">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Traditional 14-Grain Blend</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Diabetic / Low-Sugar Recipe</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Bulk Pouches & Retail Jar Packs</li>
              </ul>
            </div>

            {/* Service 3: Sambrani */}
            <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-sm hover:shadow-xl transition-all space-y-4 relative group">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-700 via-amber-800 to-amber-950 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-amber-900/20 group-hover:scale-110 transition-transform">
                <Flame className="w-7 h-7 text-amber-300" />
              </div>
              <h3 className="font-extrabold text-slate-900 text-xl font-serif-heading">
                Natural Sambrani & Benzoin
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Authentic aromatic Loban sambrani resin cups and dhoop sticks for spiritual, home fragrance, and export markets.
              </p>
              <ul className="text-xs text-slate-700 space-y-2 pt-2 border-t border-slate-100 font-medium">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Ready-to-burn Resin Cups</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Custom Fragrance Infusions</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Custom Box & Master Carton Packing</li>
              </ul>
            </div>

          </div>
        </div>

        {/* ANALYZED FROM YGHING.COM/EXPORTS: Global Export Solutions Section */}
        <div className="bg-white rounded-3xl p-8 lg:p-12 border border-amber-200 shadow-lg space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              International Trade & Export Division
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
              Leading Asafoetida Exporters From India
            </h2>
            <p className="text-slate-600 text-sm">
              As a global spice sensation, Mayil Agro Foods exports pure compounded Asafoetida resin cakes and powders to over 15+ countries across Middle East, North America, Southeast Asia, and Europe.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                <Globe className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-slate-900 text-base">Export Destinations</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Regular container shipments to UAE, Saudi Arabia, Kuwait, USA, UK, Singapore, Malaysia, Sri Lanka, and Australia.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                <FileCheck className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-slate-900 text-base">Export Documentation & Quality</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Full export compliance including Phytosanitary Certificates, FSSAI Export License, Certificate of Origin, and Lab Analysis Reports.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-900 text-white flex items-center justify-center font-bold">
                <Plane className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-slate-900 text-base">Port-Ready Logistics</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Seaworthy & air-ready export master cartons with tamper-evident moisture barrier liners ensuring 100% aroma preservation during transit.
              </p>
            </div>
          </div>
        </div>

        {/* Packaging Options & Manufacturing Strengths */}
        <div className="bg-gradient-to-r from-amber-900 via-amber-950 to-amber-900 rounded-3xl p-8 lg:p-12 text-white shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-amber-800">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-bold text-amber-300 uppercase tracking-widest bg-amber-950 px-3 py-1 rounded-full border border-amber-700">
              Packaging Options
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-serif-heading text-white">
              Turnkey Packaging Formats For Your Brand
            </h2>
            <p className="text-xs sm:text-sm text-amber-200/90 leading-relaxed">
              We offer flexible packaging lines customized to your target retail pricing, shelf-life requirements, and brand aesthetics.
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs font-semibold text-amber-200">
              <div className="bg-amber-950/80 p-3 rounded-xl border border-amber-800 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Food-Grade Tin Containers (50g, 100g, 200g)</span>
              </div>
              <div className="bg-amber-950/80 p-3 rounded-xl border border-amber-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>HDPE Sealed Jars & Bottles</span>
              </div>
              <div className="bg-amber-950/80 p-3 rounded-xl border border-amber-800 flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Stand-up Zip-lock Foil Pouches</span>
              </div>
              <div className="bg-amber-950/80 p-3 rounded-xl border border-amber-800 flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Bulk Drums & Master Cartons (25kg - 50kg)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white/5 backdrop-blur-md p-6 rounded-2xl border border-white/10 space-y-4">
            <h3 className="font-extrabold text-amber-100 text-lg font-serif-heading">
              Why Partner With Mayil Agro Foods?
            </h3>
            <div className="space-y-3 text-xs text-amber-200/90">
              <div className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">FSSAI, MSME & NSIC Certified:</strong> Government approved clean processing facility ensuring zero quality risk.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Strict Quality Control:</strong> Every batch is tested for moisture, volatile oil percentage, and zero adulterants.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Timely Bulk Logistics:</strong> Nationwide transport and port-ready export documentation for hassle-free delivery.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* B2B Inquiry Form Section */}
        <div id="b2b-form" className="bg-white rounded-3xl p-8 lg:p-12 border border-amber-200 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          <div className="lg:col-span-5 space-y-4">
            <span className="text-xs font-bold text-amber-700 uppercase tracking-widest bg-amber-100 px-3 py-1 rounded-full">
              Get Started
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
              Request B2B Catalog & Quotation
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Fill out the form to discuss your private labeling or bulk supply requirements. Our B2B manufacturing team will respond within 24 hours.
            </p>

            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs space-y-2 text-slate-800">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-amber-700" /> Registered Office
              </div>
              <p>Mayil Agro Foods, #1/303, M.K Nagar, Near HP Station, Tenkasi Main Road, Abishekapatti, Tirunelveli – 627012, Tamil Nadu</p>
              <p className="font-bold text-slate-900">Phone: +91 72006 22221 / +91 462 2335555</p>
              <p className="font-bold text-slate-900">Email: sales@yghing.com</p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {submitted ? (
              <div className="bg-emerald-50 border border-emerald-300 rounded-3xl p-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-extrabold text-emerald-950">B2B Inquiry Received!</h3>
                <p className="text-xs text-emerald-800">
                  Thank you, <strong>{formData.name}</strong>. Our private labeling manager will review your request for {formData.productInterest} and contact you shortly.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-2 bg-emerald-700 text-white text-xs font-bold px-5 py-2 rounded-full hover:bg-emerald-800 transition"
                >
                  Submit Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {submitError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-bold">
                    ⚠️ {submitError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Kumar"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Company / Brand Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Apex Spice Foods Pvt Ltd"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="name@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Product Requirement</label>
                    <select
                      value={formData.productInterest}
                      onChange={(e) => setFormData({ ...formData, productInterest: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-800"
                    >
                      <option>Asafoetida (Hing) Private Labeling</option>
                      <option>Health Mix Powders OEM</option>
                      <option>Natural Sambrani / Benzoin Cups</option>
                      <option>Bulk Asafoetida Gum Supply</option>
                      <option>Export / International Trade</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Monthly Volume</label>
                    <select
                      value={formData.volume}
                      onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-800"
                    >
                      <option>Sample Pack / Initial Test</option>
                      <option>50kg - 250kg</option>
                      <option>250kg - 1 Ton</option>
                      <option>1 Ton - 5 Tons</option>
                      <option>5+ Tons (Large Scale)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Additional Requirements / Notes</label>
                  <textarea
                    rows={3}
                    placeholder="Specify target packaging formats, custom formulations, or shipping destination..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 hover:from-amber-700 hover:to-amber-900 text-white font-bold text-xs py-3.5 rounded-xl transition shadow-md shadow-amber-600/30 flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting...' : 'Submit B2B Inquiry'}</span>
                </button>
              </form>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
