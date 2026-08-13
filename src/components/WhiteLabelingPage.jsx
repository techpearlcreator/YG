import React, { useState } from 'react';
import { PackageCheck, Factory, ShieldCheck, Send, CheckCircle2, Truck, Award, Building2, Package, Check, Search } from 'lucide-react';
import { apiService } from '../services/api';
import { PRODUCTS_DATA } from '../data/productsData';

// The DB column backing this (white_label_inquiries.product_interest) is
// VARCHAR(100) — joining an unbounded number of selected product names could
// overflow it, so the combined string is capped with an ellipsis rather than
// risking a silent DB truncation mid-name.
function buildProductInterestValue(selectedNames, otherText) {
  const parts = [...selectedNames];
  if (otherText.trim()) parts.push(`Others: ${otherText.trim()}`);
  let joined = parts.join(', ');
  if (joined.length > 100) joined = joined.slice(0, 97) + '...';
  return joined;
}

export default function WhiteLabelingPage({ productsList = [] }) {
  const catalog = (productsList && productsList.length > 0) ? productsList : PRODUCTS_DATA;

  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    selectedProductIds: [],
    otherProductInterest: '',
    volume: '50kg - 250kg',
    message: ''
  });
  const [productSearch, setProductSearch] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleProduct = (id) => {
    setFormData((prev) => ({
      ...prev,
      selectedProductIds: prev.selectedProductIds.includes(id)
        ? prev.selectedProductIds.filter((pid) => pid !== id)
        : [...prev.selectedProductIds, id]
    }));
  };

  const filteredCatalog = productSearch.trim()
    ? catalog.filter((p) => p.name.toLowerCase().includes(productSearch.trim().toLowerCase()))
    : catalog;

  const selectedNames = formData.selectedProductIds
    .map((id) => catalog.find((p) => p.id === id)?.name)
    .filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (selectedNames.length === 0 && !formData.otherProductInterest.trim()) {
      setSubmitError('Please select at least one product, or describe what you need in "Others".');
      return;
    }

    const productInterestValue = buildProductInterestValue(selectedNames, formData.otherProductInterest);

    setSubmitting(true);
    const res = await apiService.submitWhiteLabelInquiry({
      name: formData.name,
      company_name: formData.company,
      email: formData.email,
      phone: formData.phone,
      product_interest: productInterestValue,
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
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-3xl p-8 lg:p-14 text-slate-900 shadow-2xl relative overflow-hidden border border-amber-200">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-900/90 px-3 py-1 rounded-full border border-amber-700">
              <Factory className="w-3.5 h-3.5" /> B2B & Private Label Solutions
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-serif-heading text-slate-900 leading-tight">
              White Labeling & Contract Manufacturing
            </h1>
            <p className="text-sm sm:text-base text-amber-800/90 leading-relaxed">
              Launch your own brand of premium Asafoetida (Hing), multigrain Health Mix, or natural Benzoin Sambrani. Backed by Mayil Agro Foods' 90+ years of manufacturing expertise and FSSAI certified facilities.
            </p>
            <div className="pt-2 flex flex-wrap gap-3 text-xs font-bold text-amber-100">
              <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Custom Formulations
              </span>
              <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Flexible MOQs
              </span>
              <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Turnkey Packaging
              </span>
            </div>
          </div>
        </div>

        {/* Packaging Options & Manufacturing Strengths */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-3xl p-8 lg:p-12 text-slate-900 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border border-amber-200">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-900 px-3 py-1 rounded-full border border-amber-700">
              Packaging Options
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-serif-heading text-slate-900">
              Turnkey Packaging Formats For Your Brand
            </h2>
            <p className="text-xs sm:text-sm text-amber-800/90 leading-relaxed">
              We offer flexible packaging lines customized to your target retail pricing, shelf-life requirements, and brand aesthetics.
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs font-semibold text-amber-100">
              <div className="bg-amber-900/90 p-3 rounded-xl border border-amber-700 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Food-Grade Tin Containers (50g, 100g, 200g)</span>
              </div>
              <div className="bg-amber-900/90 p-3 rounded-xl border border-amber-700 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>HDPE Sealed Jars & Bottles</span>
              </div>
              <div className="bg-amber-900/90 p-3 rounded-xl border border-amber-700 flex items-center gap-2">
                <PackageCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Stand-up Zip-lock Foil Pouches</span>
              </div>
              <div className="bg-amber-900/90 p-3 rounded-xl border border-amber-700 flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Bulk Drums & Master Cartons (25kg - 50kg)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-amber-900/95 backdrop-blur-md p-6 rounded-2xl border border-amber-700/50 space-y-4">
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
            <span className="text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-800 px-3 py-1 rounded-full">
              Get Started
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
              Request B2B Catalog & Quotation
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Fill out the form to discuss your private labeling or bulk supply requirements. Our B2B manufacturing team will respond within 24 hours.
            </p>

            <div className="p-4 rounded-2xl bg-amber-900/95 border border-amber-700/50 text-xs space-y-2 text-amber-50">
              <div className="font-bold text-amber-100 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-amber-300" /> Registered Office
              </div>
              <p>Mayil Agro Foods, #1/303, M.K Nagar, Near HP Station, Tenkasi Main Road, Abishekapatti, Tirunelveli<br />– 627012, Tamil Nadu</p>
              <p className="font-bold text-white">Phone: +91 72006 22221 / +91 462 2335555</p>
              <p className="font-bold text-white">B2B Enquiry: +91 790-456-7978</p>
              <p className="font-bold text-white">Email: sales@yghing.com</p>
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
                  Thank you, <strong>{formData.name}</strong>. Our private labeling manager will review your request for <strong>{buildProductInterestValue(selectedNames, formData.otherProductInterest)}</strong> and contact you shortly.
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

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">Which products are you interested in? *</label>
                    <span className="text-[10px] font-bold text-amber-100 bg-amber-800 px-2 py-0.5 rounded-full">
                      {formData.selectedProductIds.length} selected
                    </span>
                  </div>

                  <div className="relative mb-2">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search products..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>

                  <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl border border-amber-200 bg-amber-50/30">
                    {filteredCatalog.length === 0 ? (
                      <p className="text-xs text-slate-500 col-span-2 text-center py-3">No products match "{productSearch}"</p>
                    ) : (
                      filteredCatalog.map((p) => (
                        <label
                          key={p.id}
                          className="flex items-center gap-2 text-xs font-medium text-slate-700 bg-white px-2.5 py-2 rounded-lg border border-slate-200 hover:border-amber-400 cursor-pointer transition"
                        >
                          <input
                            type="checkbox"
                            checked={formData.selectedProductIds.includes(p.id)}
                            onChange={() => toggleProduct(p.id)}
                            className="accent-amber-600 w-3.5 h-3.5 shrink-0"
                          />
                          <span className="line-clamp-1">{p.name}</span>
                        </label>
                      ))
                    )}
                  </div>

                  <input
                    type="text"
                    maxLength={85}
                    value={formData.otherProductInterest}
                    onChange={(e) => setFormData({ ...formData, otherProductInterest: e.target.value })}
                    placeholder="Others — not in the list? Describe what you need"
                    className="mt-2 w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                  />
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
