import React, { useState } from 'react';

export const OFFICIAL_POLICIES = {
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'The Brand Y.G® — Legal Agreement & Web Usage Terms',
    lastUpdated: 'August 2026',
    sections: [
      {
        heading: '1. Overview & Acceptance',
        content: `Welcome to yghing.com. The website is owned and operated by MAYIL AGRO FOODS ("Y.G® Brand"), located at #1/303, M.K Nagar, Tenkasi Main Road, Abishekapatti, Tirunelveli – 627012, Tamil Nadu, India. By accessing, browsing, or placing an order on yghing.com, you agree to comply with and be bound by these Terms and Conditions.`
      },
      {
        heading: '2. Product Specifications & Pricing',
        content: `All product prices are quoted in Indian Rupees (INR) and are inclusive of GST. While Mayil Agro Foods strives to provide 100% accurate pricing, weight specifications, and product descriptions for our Compounded Asafoetida (Hing) and Sprouted Multigrain Health Mix, prices are subject to change without notice.`
      },
      {
        heading: '3. Intellectual Property Rights',
        content: `The trademarks "Y.G®", "Mayil Agro Foods", logos, recipe documentation, packaging designs, and text content contained on yghing.com are the exclusive intellectual property of Mayil Agro Foods (Shri P. Subramanian heritage since 1932). Unauthorized duplication or commercial misuse is strictly prohibited.`
      },
      {
        heading: '4. Limitation of Liability',
        content: `Mayil Agro Foods shall not be liable for indirect, incidental, or consequential damages resulting from improper storage or handling of spice products after delivery.`
      }
    ]
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: '100% Secure Data Protection & SSL Privacy Guarantee',
    lastUpdated: 'August 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        content: `When you place an order or create an account on yghing.com, we collect necessary customer details: Name, Email Address, Contact Phone Number, Delivery Address, Pincode, and Order Details.`
      },
      {
        heading: '2. Zero Data Selling & Third-Party Disclosure',
        content: `Mayil Agro Foods explicitly guarantees that customer personal information is NEVER sold, rented, leased, or disclosed to third-party advertisers or data brokers. Data is strictly utilized for fulfilling order deliveries and customer support.`
      },
      {
        heading: '3. Payment & Security Encryption',
        content: `All online transactions conducted through our payment gateway partners are encrypted using Industry-Standard 256-Bit SSL Encryption. Mayil Agro Foods does not store complete credit card numbers or banking passwords on our local servers.`
      },
      {
        heading: '4. Communication & Newsletter Subscriptions',
        content: `Customers receive automated transactional SMS and WhatsApp notifications regarding order tracking. You can opt-out of promotional marketing emails at any time using the unsubscribe link provided.`
      }
    ]
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    subtitle: 'No Anxiety Shipping Across India — Direct from Tirunelveli Factory',
    lastUpdated: 'August 2026',
    sections: [
      {
        heading: '1. "No Anxiety" Logistics Promise',
        content: `Mayil Agro Foods handles complete end-to-end logistics with premier courier partners (Blue Dart, DTDC, India Post Speed Post). All orders are carefully packed in protective moisture-barrier containers to preserve the pungent aroma of our Asafoetida.`
      },
      {
        heading: '2. Domestic Shipping Tariffs',
        content: `• FREE Shipping on all orders, nationwide across 26,000+ Indian Pincodes — no minimum order value required.`
      },
      {
        heading: '3. Dispatch & Delivery Timelines',
        content: `Orders placed before 2:00 PM IST are dispatched on the same business day from our Tirunelveli processing plant. Typical delivery timeline is 3 to 7 working days depending on customer pincode.`
      }
    ]
  },
  refund: {
    title: 'Return & Refund Policy',
    subtitle: 'Strict Quality Assurance & Customer Dispute Resolution',
    lastUpdated: 'August 2026',
    sections: [
      {
        heading: '1. Mandatory Unboxing Video Requirement',
        content: `Due to food safety standards and perishable spice regulations, customers MUST record a clear, un-edited continuous Unboxing Video showing the sealed package outer label, unboxing, and item count to claim replacement or refund for damaged/missing items.`
      },
      {
        heading: '2. 24-Hour Mandatory Claim Window',
        content: `Any dispute, item mismatch, or damage during transit must be reported to our helpline at +91 72006 22221 or email sales@yghing.com within 24 HOURS of package delivery. Claims raised after 24 hours will not be processed.`
      },
      {
        heading: '3. Refund & Replacement Process',
        content: `Once the unboxing video proof is validated by our Quality Inspection team, approved refunds will be credited back to the customer original payment method or UPI within 3 to 5 business days.`
      }
    ]
  }
};

export default function PoliciesPage({ activePolicyKey = 'terms', onClose, isModal = false }) {
  const [currentKey, setCurrentKey] = useState(activePolicyKey);
  const activePolicy = OFFICIAL_POLICIES[currentKey] || OFFICIAL_POLICIES.terms;

  const contentUI = (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      {/* Header Tabs */}
      <div className="flex flex-wrap gap-2 mb-8 border-b border-amber-200 pb-4">
        {Object.keys(OFFICIAL_POLICIES).map(key => (
          <button
            key={key}
            onClick={() => setCurrentKey(key)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              currentKey === key
                ? 'bg-amber-700 text-white shadow-md'
                : 'bg-amber-100/70 text-amber-900 hover:bg-amber-200'
            }`}
          >
            {OFFICIAL_POLICIES[key].title}
          </button>
        ))}
      </div>

      {/* Main Policy Header */}
      <div className="bg-gradient-to-br from-amber-900 to-yellow-950 text-amber-50 p-6 sm:p-8 rounded-3xl mb-8 shadow-xl border border-amber-700/50">
        <span className="text-amber-400 text-xs font-bold uppercase tracking-widest block mb-2">
          MAYIL AGRO FOODS (ESTD 1932)
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold font-serif mb-2">
          {activePolicy.title}
        </h1>
        <p className="text-amber-200 text-sm">{activePolicy.subtitle}</p>
        <div className="mt-4 inline-flex items-center gap-2 bg-amber-800/60 px-3 py-1 rounded-full text-xs text-amber-300">
          <span>Official Live Documentation • Updated {activePolicy.lastUpdated}</span>
        </div>
      </div>

      {/* Policy Sections */}
      <div className="space-y-6">
        {activePolicy.sections.map((sec, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl border border-amber-100 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-600"></span>
              {sec.heading}
            </h2>
            <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
              {sec.content}
            </p>
          </div>
        ))}
      </div>

      {/* Corporate Contact Card */}
      <div className="mt-10 bg-amber-50 p-6 rounded-2xl border border-amber-200 text-xs text-slate-700 space-y-2">
        <p className="font-bold text-amber-950 text-sm">Need help regarding orders or policies?</p>
        <p>MAYIL AGRO FOODS, #1/303, M.K Nagar, Tenkasi Main Road, Abishekapatti, Tirunelveli – 627012, Tamil Nadu.</p>
        <p>Helpline: <a href="tel:+917200622221" className="font-bold text-amber-800 underline">+91 72006 22221</a> | Email: <a href="mailto:sales@yghing.com" className="font-bold text-amber-800 underline">sales@yghing.com</a></p>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-[#FFFDF7] rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto relative shadow-2xl border border-amber-200 p-2 sm:p-6">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 bg-amber-900/10 hover:bg-amber-900/20 text-amber-950 w-9 h-9 rounded-full flex items-center justify-center font-bold"
          >
            ✕
          </button>
          {contentUI}
        </div>
      </div>
    );
  }

  return contentUI;
}
