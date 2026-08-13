import React from 'react';
import { Globe, Plane, FileCheck, Check, ShieldCheck, Building2 } from 'lucide-react';

export default function ExportPage() {
  return (
    <div className="py-12 bg-[#FFFDF7] min-h-screen space-y-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">

        {/* Page Hero Header */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-3xl p-8 lg:p-14 text-slate-900 shadow-2xl relative overflow-hidden border border-amber-200">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-900/90 px-3 py-1 rounded-full border border-amber-700">
              <Globe className="w-3.5 h-3.5" /> International Trade & Export Division
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-serif-heading text-slate-900 leading-tight">
              Global Export Solutions
            </h1>
            <p className="text-sm sm:text-base text-amber-800/90 leading-relaxed">
              As a global spice sensation, Mayil Agro Foods exports pure compounded Asafoetida resin cakes and powders to over 15+ countries across Middle East, North America, Southeast Asia, and Europe.
            </p>
            <div className="pt-2 flex flex-wrap gap-3 text-xs font-bold text-amber-100">
              <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> 15+ Countries Served
              </span>
              <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Full Export Compliance
              </span>
              <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> Port-Ready Logistics
              </span>
            </div>
          </div>
        </div>

        {/* Global Export Solutions */}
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
            <div className="p-6 rounded-2xl bg-amber-800/95 border border-amber-600/50 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                <Globe className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-white text-base">Export Destinations</h4>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                Regular container shipments to UAE, Saudi Arabia, Kuwait, USA, UK, Singapore, Malaysia, Sri Lanka, and Australia.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-amber-800/95 border border-amber-600/50 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                <FileCheck className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-white text-base">Export Documentation & Quality</h4>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                Full export compliance including Phytosanitary Certificates, FSSAI Export License, Certificate of Origin, and Lab Analysis Reports.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-amber-800/95 border border-amber-600/50 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-900 text-white flex items-center justify-center font-bold">
                <Plane className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-white text-base">Port-Ready Logistics</h4>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                Seaworthy & air-ready export master cartons with tamper-evident moisture barrier liners ensuring 100% aroma preservation during transit.
              </p>
            </div>
          </div>
        </div>

        {/* Contact for Export Inquiries */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-3xl p-8 lg:p-12 text-slate-900 shadow-xl border border-amber-200 text-center space-y-4">
          <Building2 className="w-8 h-8 text-amber-700 mx-auto" />
          <h2 className="text-2xl sm:text-3xl font-extrabold font-serif-heading text-slate-900">
            Ready to Import From Y.G®?
          </h2>
          <p className="text-xs sm:text-sm text-amber-800/90 max-w-2xl mx-auto leading-relaxed">
            Reach out to our export team for pricing, container quantities, and documentation support. Same team also handles private-label manufacturing — see our{' '}
            <span className="text-amber-700 font-bold">White Labeling</span> page to submit a detailed B2B inquiry.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-amber-100 pt-2">
            <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> sales@yghing.com
            </span>
            <span className="flex items-center gap-1.5 bg-amber-900/90 px-3 py-1.5 rounded-lg border border-amber-700">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> +91 72006 22221 / +91 462 2335555
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
