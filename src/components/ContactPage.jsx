import React, { useState } from 'react';
import { Phone, Mail, MapPin, Clock, Send, CheckCircle2, Building2, Globe, ShieldCheck, MessageSquare } from 'lucide-react';
import { apiService } from '../services/api';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'General Inquiry',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    const res = await apiService.submitContactMessage({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      subject: formData.subject,
      message: formData.message
    });
    setSubmitting(false);
    if (res.success) {
      setSubmitted(true);
    } else {
      setSubmitError(res.message || 'Failed to send your message. Please try again.');
    }
  };

  return (
    <div className="py-12 bg-[#FFFDF7] min-h-screen space-y-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Contact Page Hero Header */}
        <div className="bg-gradient-to-r from-amber-50 via-amber-100 to-amber-50 rounded-3xl p-8 lg:p-14 text-slate-900 shadow-2xl relative overflow-hidden border border-amber-200">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-900/90 px-3 py-1 rounded-full border border-amber-700">
              <Phone className="w-3.5 h-3.5 text-amber-400" /> Get In Touch With Y.G®
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold font-serif-heading text-slate-900 leading-tight">
              Contact Mayil Agro Foods
            </h1>
            <p className="text-sm sm:text-base text-amber-800/90 leading-relaxed">
              Have a question about our Asafoetida (Hing) products, Health Mix, bulk orders, or factory visits? We are here to assist you!
            </p>
          </div>
        </div>

        {/* Contact Cards Grid: Phone, Email, Office, Hours */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          
          {/* Card 1: Phone */}
          <div className="bg-white rounded-3xl p-6 border border-amber-200 shadow-sm hover:shadow-lg transition-all space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-800 text-amber-50 flex items-center justify-center font-bold">
              <Phone className="w-6 h-6 text-amber-200" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Customer Helpline</h3>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-900">+91 72006 22221</p>
              <p className="font-bold text-slate-900">+91 462 2335555</p>
              <p className="text-slate-500 text-[11px]">Mon-Sat (9:00 AM - 7:00 PM IST)</p>
            </div>
          </div>

          {/* Card 2: Email */}
          <div className="bg-white rounded-3xl p-6 border border-amber-200 shadow-sm hover:shadow-lg transition-all space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-800 text-amber-50 flex items-center justify-center font-bold">
              <Mail className="w-6 h-6 text-amber-200" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Email Inquiries</h3>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-900">sales@yghing.com</p>
              <p className="font-bold text-slate-900">info@yghing.com</p>
              <p className="text-slate-500 text-[11px]">24-Hour Email Support</p>
            </div>
          </div>

          {/* Card 3: Factory Location */}
          <div className="bg-white rounded-3xl p-6 border border-amber-200 shadow-sm hover:shadow-lg transition-all space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-800 text-amber-50 flex items-center justify-center font-bold">
              <MapPin className="w-6 h-6 text-amber-200" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Factory & Plant</h3>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-900">Abishekapatti, Tirunelveli</p>
              <p className="text-slate-500 text-[11px]">Tenkasi Main Road, TN 627012</p>
            </div>
          </div>

          {/* Card 4: Working Hours */}
          <div className="bg-white rounded-3xl p-6 border border-amber-200 shadow-sm hover:shadow-lg transition-all space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-800 text-amber-50 flex items-center justify-center font-bold">
              <Clock className="w-6 h-6 text-amber-200" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-base">Working Hours</h3>
            <div className="text-xs text-slate-600 space-y-1">
              <p className="font-bold text-slate-900">Monday – Saturday</p>
              <p className="text-slate-500 text-[11px]">09:00 AM – 06:30 PM</p>
              <p className="text-rose-600 font-bold text-[11px]">Sunday Closed</p>
            </div>
          </div>

        </div>

        {/* Contact Form & Office Address Section */}
        <div className="bg-white rounded-3xl p-8 lg:p-12 border border-amber-200 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Office Address & Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold text-amber-100 uppercase tracking-widest bg-amber-800 px-3 py-1 rounded-full">
                Head Office
              </span>
              <h2 className="text-3xl font-extrabold text-slate-900 font-serif-heading">
                Mayil Agro Foods
              </h2>
              <p className="text-xs text-slate-500">Pioneer Asafoetida Manufacturer Since 1932</p>
            </div>

            <div className="space-y-4 text-xs text-slate-700">
              <div className="flex items-start gap-3 bg-amber-800/95 p-4 rounded-2xl border border-amber-600/50">
                <Building2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white">Registered Office Address</h4>
                  <p className="text-amber-100/90 leading-relaxed pt-1">
                    Mayil Agro Foods, #1/303, M.K Nagar, Near HP Station, Tenkasi Main Road, Abishekapatti, Tirunelveli – 627012, Tamil Nadu, India.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-amber-800/95 p-4 rounded-2xl border border-amber-600/50">
                <Globe className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white">Global Export Desk</h4>
                  <p className="text-amber-100/90 leading-relaxed pt-1">
                    For international spice trade & bulk export inquiries: <strong className="text-white">sales@yghing.com</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-amber-800/95 p-4 rounded-2xl border border-amber-600/50">
                <Phone className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white">White Labeling & B2B Enquiry</h4>
                  <p className="text-amber-100/90 leading-relaxed pt-1">
                    For private labeling & bulk supply requests: <strong className="text-white">+91 790-456-7978</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-amber-800/95 p-4 rounded-2xl border border-amber-600/50">
                <ShieldCheck className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white">Certifications & Licensing</h4>
                  <p className="text-amber-100/90 leading-relaxed pt-1">
                    FSSAI Central License: <strong className="text-white">12423026000934</strong> | MSME & NSIC Govt Registered.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Form */}
          <div className="lg:col-span-7">
            {submitted ? (
              <div className="bg-emerald-50 border border-emerald-300 rounded-3xl p-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                  <CheckCircle2 className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-extrabold text-emerald-950">Message Sent Successfully!</h3>
                <p className="text-xs text-emerald-800">
                  Thank you, <strong>{formData.name}</strong>. Our customer support team has received your message regarding "{formData.subject}" and will respond shortly.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-2 bg-emerald-700 text-white text-xs font-bold px-5 py-2 rounded-full hover:bg-emerald-800 transition"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-xl font-extrabold text-slate-900 font-serif-heading flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-amber-700" /> Send Us A Direct Message
                </h3>

                {submitError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 text-xs font-bold">
                    ⚠️ {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Anand Kumar"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mobile / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Inquiry Subject</label>
                    <select
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      className="w-full px-4 py-2.5 text-xs rounded-xl bg-amber-50/50 border border-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 font-bold text-slate-800"
                    >
                      <option>General Product Inquiry</option>
                      <option>Retail / Wholesale Orders</option>
                      <option>Distributorship Opportunities</option>
                      <option>Customer Feedback & Reviews</option>
                      <option>Other Questions</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Your Message *</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Write your message or inquiry here..."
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
                  <span>{submitting ? 'Sending...' : 'Send Message Now'}</span>
                </button>
              </form>
            )}
          </div>

        </div>

        {/* Interactive Embedded Google Map for Tirunelveli Plant Location */}
        <div className="bg-white rounded-3xl p-6 border border-amber-200 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-amber-100 pb-4">
            <div>
              <span className="text-[10px] font-extrabold text-amber-700 uppercase tracking-widest block">Local Manufacturing & Headquarters</span>
              <h3 className="text-lg font-black text-slate-900 font-serif-heading">Y.G Brand Factory — Abishekapatti, Tirunelveli</h3>
            </div>
            <span className="bg-amber-800 text-amber-50 font-bold text-xs px-3 py-1 rounded-full border border-amber-700">
              📍 Coordinates: 8.7139° N, 77.7567° E
            </span>
          </div>

          <div className="w-full h-80 rounded-2xl overflow-hidden border border-slate-200 shadow-xs">
            <iframe
              title="Y.G Brand Mayil Agro Foods Tirunelveli Location Map"
              src="https://maps.google.com/maps?q=Abishekapatti,+Tirunelveli,+Tamil+Nadu+627012&t=&z=13&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            ></iframe>
          </div>
        </div>

      </div>
    </div>
  );
}
