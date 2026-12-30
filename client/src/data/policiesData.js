export const POLICY_META = {
  brandName: 'Sawariya Tour and Travels',
  positioning: 'Premium Private Travel Experiences Across India',
  domain: 'SawariyaToursTravels.in',
  founder: 'Rohit Sawariya',
  effectiveDate: '1 January 2026',
  lastUpdated: '30 December 2026',
  primaryEmail: 'info@sawariyatourstravels.in',
  founderEmail: 'rohit.sawariya@sawariyatourstravels.in',
  phones: ['+91 7374817474', '+91 8561997438'],
  operatingRegions: 'Delhi / NCR, Uttar Pradesh & Rajasthan, India'
};

export const POLICY_NAV = [
  { key: 'booking', label: 'Booking Policy', shortDesc: 'Confirmation, quotations & corporate rules' },
  { key: 'cancellation', label: 'Cancellation Policy', shortDesc: 'Transparent slabs & supplier actuals' },
  { key: 'refund', label: 'Refund Policy', shortDesc: '5–7 working days & bank timelines' },
  { key: 'payment', label: 'Payment Policy', shortDesc: 'INR settlement & verified methods' },
  { key: 'privacy', label: 'Privacy Policy', shortDesc: 'DPDP Act 2023 & international guests' },
  { key: 'terms', label: 'Terms & Conditions', shortDesc: 'Service scope, corporate & jurisdiction' }
];

export const POLICIES = {
  booking: {
    key: 'booking',
    title: 'Booking Policy',
    kicker: 'CONFIRMATION WORKFLOW & QUOTATIONS',
    seoTitle: 'Booking Policy | Sawariya Tour and Travels — Private India Tours',
    seoDescription:
      'Learn how private chauffeur tours, bespoke Rajasthan & Golden Triangle packages, corporate reservations, and optional hotels are quoted and confirmed across India.',
    intro:
      'Sawariya Tour and Travels delivers bespoke private chauffeur journeys across India for international guests, families, and corporate travellers. Submitting an online enquiry or trip builder request is not a confirmed booking—every itinerary is confirmed only after availability verification, written quotation acceptance, and acknowledged payment.',
    summaryTitle: 'Pricing & Quotation Transparency Model',
    tableHeaders: ['Booking Format', 'Pricing Basis', 'Mandatory Written Disclosures Before Deposit'],
    tableRows: [
      ['Private Chauffeur Car-Only Rental', 'Per-vehicle (fixed city package or 250 km/calendar day outstation minimum)', 'Vehicle category, seating/luggage cap, extra km/hour tariff, tolls, parking, permits & driver allowance'],
      ['Fixed One-Way Intercity Transfer', 'All-inclusive fixed point-to-point fare by cab category', 'Cab fare, fuel, driver bata, highway tolls & state border taxes included; station/airport parking & detours excluded'],
      ['Private Tour Package (Car-Only Option)', 'Per-group / per-vehicle starting rate (no hotel)', 'Cities covered, duration, vehicle type, sightseeing scope, excluded monuments, meals & optional hotel add-on note'],
      ['Bespoke Tiered Package (Car + Hotel)', 'Total package rate (e.g., 1–2 Guests | 1 Room + Breakfast)', 'Selected tier (Standard 3★ / Superior 4★ / Luxury 5★), exact car model range, meal basis, inclusions & exclusions']
    ],
    sections: [
      {
        heading: '1. Booking Enquiry Is Not a Confirmation',
        paragraphs: [
          'Submitting our Custom Trip Builder, Book a Ride form, package enquiry, or WhatsApp message generates an enquiry reference only. A trip is legally confirmed solely after our team verifies vehicle and supplier availability, issues a final written quotation, receives your agreed advance deposit, and sends a written Booking Confirmation ID.'
        ]
      },
      {
        heading: '2. Availability Verification & Detailed Quotations',
        points: [
          'Availability Verification: Chauffeurs, multi-day executive vehicles (such as Innova Hycross or Force Urbania), partner heritage hotels, desert camps, and wildlife safari zones are checked live prior to confirmation.',
          'Written Quotation & Validity: Every written quote itemizes vehicle category, seating and luggage capacity, duration, inclusions, exclusions, optional accommodation tier, tolls/parking/permits treatment, driver allowance, and applicable taxes. Standard quotations remain valid for 72 hours (or shorter during peak festival/December–January travel windows or dynamic hotel inventory).'
        ]
      },
      {
        heading: '3. Vehicle Category, Capacity & Fleet Standards',
        points: [
          'Capacity Limits: Luggage and passenger counts must comply strictly with safe vehicle seating and boot limits (e.g., Sedan — Swift Dzire / Hyundai Aura / Honda Amaze / Toyota Etios for 1–4 guests; SUV/MPV — Maruti Ertiga / Kia Carens up to 6 guests; Premium MPV — Innova Crysta / Innova Hycross up to 7 guests; Tempo Traveller, Force Urbania & coaches quoted separately for larger groups).',
          'Chauffeur & Fleet Details: Prior to trip start, our operations desk shares your assigned chauffeur name, mobile contact, and vehicle registration details in writing.'
        ]
      },
      {
        heading: '4. Optional Hotel Stays & Third-Party Arrangements',
        points: [
          'Car-only bookings do not include accommodation. Where 3★ boutique, 4★ heritage, 5★ luxury hotels, Thar desert camps, or Kerala backwater houseboats are requested, room categories, meal plans (such as daily breakfast), and property-specific check-in/cancellation policies are confirmed separately in writing.',
          'Safari permits (Ranthambore National Park, Jawai Leopard Reserve) and monument entry passes require accurate guest names and passport/government ID details strictly at the time of third-party permit issuance.'
        ]
      },
      {
        heading: '5. Advance Deposit, Balance Schedule & Reference ID',
        points: [
          'Advance Deposit: Confirming a private vehicle requires a 25% to 30% booking advance (higher deposits or full upfront prepayment apply where bundled hotel nights, desert camps, houseboats, or permits require immediate supplier settlement).',
          'Balance Payment & Reference: The remaining balance is due according to the milestone dates on your invoice—typically prior to or at arrival pickup. Quote your assigned Booking Reference (STT-BK-... / STT-INQ-...) on all payments and correspondence.'
        ]
      },
      {
        heading: '6. Airport Arrival Coordination & Itinerary Modifications',
        points: [
          'Flight & Airport Pickups: Share confirmed flight numbers and terminal details ahead of arrival so pickup timing adjusts around actual flight landing.',
          'Itinerary Modifications: Date shifts, added sightseeing stops, or route extensions requested at least 7 days in advance are accommodated wherever vehicle and hotel availability allow; tariff differences or supplier change fees are quoted before confirmation.',
          'Special Requests & Accessibility: Child seats, senior-citizen ground-floor room preferences, and dietary requests are noted on request and confirmed only when specifically acknowledged in writing (vehicles do not carry built-in wheelchair lifts unless explicitly arranged).'
        ]
      },
      {
        heading: '7. Corporate Travel & Group Reservations',
        points: [
          'Corporate bookings (companies, embassies, executive delegations, or MICE groups up to 35+ guests) require company name, billing address, GSTIN (where applicable), authorized representative sign-off, purchase order (PO) reference where issued, and executive passenger manifest.',
          'Corporate billing or deferred settlement terms apply strictly where pre-approved in writing prior to travel; standard advance rules apply otherwise.'
        ]
      },
      {
        heading: '8. Force Majeure & Supplier Non-Availability',
        paragraphs: [
          'In rare events of highway closures, severe weather, aviation disruption, civic restrictions, or unexpected partner hotel overbooking outside Sawariya Tour and Travels’ control, our team will propose comparable alternative routing, upgraded/equivalent accommodation, or rescheduling options in consultation with the guest.'
        ]
      }
    ],
    reviewNotice:
      'Operational Note: Final quote validity periods (e.g., 72 hours standard vs 24 hours peak season) and corporate net credit eligibility remain subject to management confirmation at the time each written quotation is issued.'
  },

  cancellation: {
    key: 'cancellation',
    title: 'Cancellation Policy',
    kicker: 'SLAB-BASED CANCELLATIONS & SUPPLIER RULES',
    seoTitle: 'Cancellation Policy | Sawariya Tour and Travels — Clear India Tour Rules',
    seoDescription:
      'Review transparent cancellation slabs for private chauffeur tours, car rentals, hotels, desert camps, houseboats, wildlife safaris, and peak-season bookings across India.',
    intro:
      'We publish clear, fair cancellation terms so international and domestic travellers understand every financial consequence before placing a deposit. Notice must be sent in writing from your booking email or registered WhatsApp number referencing your Booking ID.',
    summaryTitle: 'Standard Vehicle & Tour Booking Advance Cancellation Slabs',
    tableHeaders: ['Written Cancellation Notice Prior to Pickup', 'Deduction Applied', 'Refund Eligibility on Advance / Notes'],
    tableRows: [
      ['15 calendar days or more before trip start', '0% cancellation deduction', '100% of eligible vehicle/tour advance refunded (excluding non-refundable issued third-party permits)'],
      ['7 to 14 calendar days before trip start', '25% of vehicle/tour booking advance', '75% of eligible vehicle/tour advance refunded'],
      ['3 to 6 calendar days (72+ hours) before trip start', '50% of vehicle/tour booking advance', '50% of eligible vehicle/tour advance refunded'],
      ['48 hours to 72 hours (2–3 days) — Proposed Rule [Pending Business Approval]', 'Proposed: 75% cancellation deduction on booking advance', 'This specific 48–72 hour bridge window is flagged for formal owner sign-off; until finalized, exact terms are confirmed on your written quote'],
      ['Within 48 hours of pickup or guest No-Show', '100% of vehicle advance / min. 1-day vehicle tariff', 'Non-refundable once chauffeur & vehicle have been dispatched or reserved within final 48-hour window']
    ],
    sections: [
      {
        heading: '1. Single Deduction Principle (What Percentages Apply To)',
        points: [
          'The percentages above apply solely to the refundable Sawariya vehicle and tour coordination booking advance—never twice to the same expense.',
          'Any third-party accommodation, camp, houseboat, or permit settled upfront on your behalf is handled separately under that supplier’s actual cancellation terms without adding duplicate Sawariya markups.'
        ]
      },
      {
        heading: '2. Hotels, Desert Camps, Houseboats & Safari Permits',
        points: [
          'Hotel Cancellation: 3★, 4★, 5★, and heritage properties set independent cut-offs (often 7–30 days prior); exact hotel rules are disclosed before payment and passed through at actuals.',
          'Thar Desert Camps (Jaisalmer / Sam): Luxury desert tented camps typically levy 50%–100% retention inside 14 days due to limited seasonal inventory.',
          'Kerala Houseboats: Overnight private houseboats in Alleppey/Kumarakom generally treat cancellations within 7–15 days as non-refundable at actuals.',
          'Wildlife Safari Permits & Monument Tickets: Ranthambore and Jawai open-jeep safari permits and pre-issued monument/activity tickets are issued against specific guest IDs and are strictly 100% non-refundable once confirmed.'
        ]
      },
      {
        heading: '3. Peak-Season & Holiday Blackout Windows',
        paragraphs: [
          'During high-demand windows—including Christmas & New Year (20 December – 5 January), Diwali, Pushkar Fair, Holi, and major long weekends—fleet and hotel suppliers frequently enforce 100% non-refundable advance deadlines up to 21–30 days ahead. All stricter peak-season cut-offs are stated explicitly on your quotation prior to confirmation.'
        ]
      },
      {
        heading: '4. No-Show, Late Arrival & Early Trip Curtailment',
        points: [
          'No-Show / Delayed Pickup: Failure to appear at the confirmed pickup point without prior flight/schedule notice is treated as a within-48-hour cancellation.',
          'After Trip Commencement: Once a tour begins, unused days, skipped sightseeing stops, or early departure are generally non-refundable because vehicle, chauffeur, and pre-booked rooms remain exclusively committed for the full scheduled period.'
        ]
      },
      {
        heading: '5. Company-Initiated Cancellation & Force Majeure',
        points: [
          'Company Cancellation: In the unlikely event Sawariya Tour and Travels must cancel a confirmed service due to an operational reason within our control, 100% of all unutilized sums paid to us will be refunded promptly (or an equal/upgraded alternative provided if acceptable to the guest).',
          'Force Majeure: Where severe weather, government lockdowns, curfew, or natural calamities prevent travel, we work directly with hotels and fleet operations to secure credit vouchers or waive company deductions wherever suppliers allow.'
        ]
      },
      {
        heading: '6. Corporate Account Cancellation Responsibility',
        paragraphs: [
          'For corporate or group reservations confirmed under a purchase order or executive authorization, the sponsoring corporate entity remains responsible for applicable cancellation charges across committed fleet and room blocks.'
        ]
      }
    ],
    reviewNotice:
      'Business Approval Item: While existing slabs cover 15+ days, 7–14 days, 3–6 days, and within 48 hours, the intermediate 48–72 hour window (proposed 75% advance deduction) is highlighted for formal owner approval and reflected explicitly on pre-confirmation quotes.'
  },

  refund: {
    key: 'refund',
    title: 'Refund Policy',
    kicker: 'REFUND TIMELINES, FX & PROCESSING TRANSPARENCY',
    seoTitle: 'Refund Policy | Sawariya Tour and Travels — Processing & Payout Rules',
    seoDescription:
      'Clear refund eligibility, booking reference requirements, original payment method return, duplicate payment reversals, and international FX/bank fee disclosures.',
    intro:
      'Eligible refunds following verified cancellations, mutually agreed curtailments, or duplicate/excess payments are processed transparently without hidden administrative fees beyond the disclosed cancellation slab and actual supplier retention.',
    summaryTitle: 'Refund Processing Summary',
    tableHeaders: ['Refund Scenario', 'Target Company Initiation Timeline*', 'Credit & Network Rules'],
    tableRows: [
      ['UPI & Domestic NEFT / IMPS Refunds', '5 to 7 working days from approval', 'Typically credits within 1–3 additional working days once initiated by NEFT/IMPS/UPI'],
      ['Approved International Bank / Card Settlement', '5 to 7 working days from approval', 'Final posting depends on correspondent SWIFT banks / card issuer (often 7–14 working days total)'],
      ['Verified Duplicate / Overpayment', 'Priority initiation (3–5 working days)', '100% of excess principal verified and reversed to originating sender without deduction']
    ],
    sections: [
      {
        heading: '1. Refund Eligibility & Approval Requirement',
        points: [
          'Eligibility follows the written Cancellation Policy slabs, verified company cancellation notice, or proven operational non-delivery.',
          'Non-refundable third-party expenses—such as already-issued wildlife safari permits, monument tickets, non-refundable hotel/camp deposits, or advance state permits—cannot be refunded unconditionally.'
        ]
      },
      {
        heading: '2. How to Submit a Refund Request',
        points: [
          'Send a written request to info@sawariyatourstravels.in (or via your registered confirmation WhatsApp thread) including your mandatory Booking Reference ID (STT-BK-... / STT-INQ-...), passenger name, reason for cancellation, and date of payment.',
          'Our finance desk issues a clear itemized refund calculation statement showing deposit received, applicable cancellation slab or supplier actuals, and net refundable INR sum for transparency.'
        ]
      },
      {
        heading: '3. Original Payment Method Return (No Cash Shortcuts)',
        points: [
          'To protect travellers and prevent payment fraud, approved refunds are returned strictly to the original paying bank account, UPI handle, or originating payment instrument.',
          'Domestic refunds (UPI / NEFT / IMPS) require verified account matching the payer or confirmed written corporate instruction on company letterhead for corporate bookings.'
        ]
      },
      {
        heading: '4. International Remittances, FX Rates & Bank Charges',
        points: [
          'Refunds are calculated against the confirmed INR invoice principal received by Sawariya Tour and Travels.',
          'For international card payments (when enabled) or cross-border bank wires, intermediary/correspondent SWIFT charges, payment processor FX spreads, and currency exchange rate differences between booking date and refund date are determined by financial networks and cannot be absorbed as cash bonuses by Sawariya Tour and Travels.'
        ]
      },
      {
        heading: '5. Partial Refunds, Overpayments & Payment Delays',
        points: [
          'Partial Refunds: Where a multi-component trip is partially modified in advance by mutual written consent, only the eligible refundable variance is credited.',
          'Duplicate / Excess Payments: If a network glitch or double transfer results in duplicate payment, contact us immediately with UTR/transaction proof—verified excess is refunded 100%.',
          'Bank Processing Distinction: Our 5–7 working days target represents the time for Sawariya Tour and Travels to verify and initiate payout (subject to business approval); bank clearing delays or card billing-cycle posting intervals sit with your issuing bank.'
        ]
      },
      {
        heading: '6. Refund Status Communication',
        paragraphs: [
          'Upon initiating your refund, our team emails or messages the bank UTR / payout reference number so you can trace settlement directly with your bank or card provider.'
        ]
      }
    ],
    reviewNotice:
      '*Target Processing Window Notice: The 5–7 working day company initiation SLA is retained from existing company terms pending formal treasury/payment-partner SLA confirmation; international SWIFT reversals may require extra correspondent banking days.'
  },

  payment: {
    key: 'payment',
    title: 'Payment Policy',
    kicker: 'PRIMARY INR SETTLEMENT & VERIFIED METHODS',
    seoTitle: 'Payment Policy | Sawariya Tour and Travels — Safe Payment Methods & Corporate Invoicing',
    seoDescription:
      'Transparent payment schedules, INR primary settlement, accepted UPI and NEFT/IMPS bank transfers, tax disclosure, corporate invoicing, and anti-fraud guidance.',
    intro:
      'Sawariya Tour and Travels maintains strict honesty around how payments work today. We never advertise payment options that are not live, never store raw card credentials on our website, and issue verified settlement instructions solely after written quotation agreement.',
    summaryTitle: 'Currently Operational Payment Channels (Live Status)',
    tableHeaders: ['Payment Channel', 'Availability Status', 'Applicable Terms & Notes'],
    tableRows: [
      ['Domestic UPI & QR Settlement (INR)', 'Operational Today (Verified)', 'Available for Indian bank/UPI apps; official receipt issued immediately after transaction UTR check'],
      ['Domestic Bank Transfer (NEFT / IMPS / RTGS)', 'Operational Today (Verified)', 'Preferred for multi-day package deposits and corporate settlements in INR'],
      ['International Bank Wire (SWIFT)', 'Available on Written Invoice Request', 'Official account coordinates provided directly on signed invoice; sender bears international wire/intermediary fees'],
      ['INR Cash Arrival Balance (Permitted Thresholds)', 'Operational Only Where Agreed', 'Available strictly for balance settlement within lawful Indian statutory cash limits when confirmed in writing'],
      ['Automated Online Card / Gateway Checkout (Visa, Mastercard, Amex, Razorpay, PayPal)', 'Not Enabled on Website', 'No automated card gateway checkout is live on SawariyaToursTravels.in at this stage; never enter card details on external spoof links']
    ],
    sections: [
      {
        heading: '1. INR as Primary Settlement Currency & Live Estimates',
        points: [
          'Indian Rupees (INR) is our primary legal accounting and settlement currency.',
          'Multi-currency values shown across the website (USD, GBP, EUR, AUD, CAD, NZD, JPY, AED, etc.) are indicative estimates using live exchange rates so international guests can plan budgets easily. Final invoices state exact INR totals (alongside indicative FX reference where requested).'
        ]
      },
      {
        heading: '2. Advance Deposit & Balance Milestones',
        points: [
          'Standard Booking Advance: 25% to 30% advance deposit locks your confirmed vehicle, chauffeur allocation, and tour dates.',
          'Upfront Supplier Prepayments: Bundled luxury hotels, peak-season rooms, Thar desert camps, Kerala houseboats, or national park safari permits may require higher advance or 100% pass-through prepayment as itemized upfront on your quotation.',
          'Balance Payment: Remaining balance is due upon trip commencement / airport pickup or on the milestone date written into your invoice.'
        ]
      },
      {
        heading: '3. Receipts, Payment Failures & Duplicate Payments',
        points: [
          'Official Receipts: Every deposit acknowledged by our finance desk receives a written receipt showing Booking Reference ID, INR amount credited, remaining balance, and applicable tax breakdown.',
          'Failed or Pending Transfers: If a UPI or bank transfer times out, please verify your bank statement and confirm with our desk before sending a second transfer.',
          'Duplicate Transfers: Any verified duplicate transfer is refunded 100% per our Refund Policy.'
        ]
      },
      {
        heading: '4. Corporate Invoicing, Taxes & Pre-Approved Credit',
        points: [
          'Applicable Taxes: Any applicable GST or statutory transport taxes are disclosed explicitly on your quotation before payment—mandatory taxes are never concealed until checkout.',
          'Corporate Billing: Corporate clients receive formal itemized invoices quoting registered company name, billing address, GSTIN (where provided/applicable), and PO number.',
          'No Automatic Credit: Net-term corporate credit applies solely where a formal corporate agreement has been executed and approved in writing in advance.'
        ]
      },
      {
        heading: '5. Chargebacks, Disputed Transactions & Card Security',
        points: [
          'Zero Stored Card Data: SawariyaToursTravels.in does not collect, process, or store raw credit/debit card numbers, expiry dates, CVVs, or banking passwords.',
          'Dispute Resolution First: If you spot any billing error, write immediately to info@sawariyatourstravels.in (+91 7374817474) so we can audit and resolve discrepancies directly without delay.',
          'Anti-Fraud Warning: Verify all bank details directly through info@sawariyatourstravels.in, rohit.sawariya@sawariyatourstravels.in, or +91 7374817474 / +91 8561997438. Do not transfer funds to unverified personal accounts.'
        ]
      }
    ],
    reviewNotice:
      'Payment Integration Notice: When an online payment gateway (supporting verified international Visa/Mastercard/Amex or domestic UPI checkout) is activated in future, this policy will be updated alongside webhook/signature verification.'
  },

  privacy: {
    key: 'privacy',
    title: 'Privacy Policy',
    kicker: 'DPDP ACT 2023 · INTERNATIONAL TRAVELLER PRIVACY',
    seoTitle: 'Privacy Policy | Sawariya Tour and Travels — Data Protection & DPDP Compliance',
    seoDescription:
      'Understand what traveller, corporate, passport, flight, and browser storage data Sawariya Tour and Travels collects, how it is shared to deliver your India trip, and your rights under India’s DPDP Act 2023.',
    intro:
      'Sawariya Tour and Travels respects your privacy and handles personal data strictly under purpose-limitation and transparency principles aligned with India’s Digital Personal Data Protection Act, 2023 (DPDP Act) and notified Digital Personal Data Protection Rules, 2025.',
    summaryTitle: 'Data Minimisation & Browser Storage Overview',
    tableHeaders: ['Data Category', 'Collected On Website?', 'Operational Purpose & Necessity'],
    tableRows: [
      ['Name, Phone / WhatsApp & Optional Email', 'Yes (Forms / Account)', 'Preparing tailored quotations, booking confirmation, pickup coordination & trip support'],
      ['Itinerary Dates, Cities, Pickup, Flight & Group Size', 'Yes (Booking Forms)', 'Routing distance calculation, chauffeur scheduling & airport arrival timing'],
      ['Corporate Billing Details (Company, GSTIN, PO, Manifest)', 'Optional (Corporate Bookings)', 'Corporate invoicing, authorized executive coordination & statutory tax records'],
      ['Passport / Government ID Details', 'No (Never on public web forms)', 'Requested offline only when mandatory for hotel check-in compliance or wildlife safari permits'],
      ['Browser LocalStorage (stt_currency, stt_lang, stt_theme, wishlist, auth token)', 'Yes (Locally on your browser)', 'Remembers chosen currency, 13-language selection, region theme, saved tours & login state']
    ],
    sections: [
      {
        heading: '1. Personal & Operational Data We Collect',
        points: [
          'Contact Information: Your full name, phone/WhatsApp number, and email address submitted voluntarily when creating an account or requesting a quote.',
          'Trip & Arrival Details: Pickup and drop addresses, travel dates, passenger counts (adults/children), hotel tier preferences, and optional flight/train arrival details.',
          'Passport & ID Sensitivity: We do NOT collect passport numbers or ID scans on our public website forms. Copies are requested via secure direct support strictly when legally required by partner hotels upon check-in or by national park authorities (Ranthambore/Jawai) for non-transferable safari permits.',
          'Payment References Only: Our records retain transaction references / UTR confirmation codes and billing amounts—never raw card numbers or CVVs.'
        ]
      },
      {
        heading: '2. Cookies, Local Storage & Third-Party Technical Services',
        points: [
          'Browser Storage vs Tracking Cookies: Our website currently does not run third-party advertising trackers or sell browsing profiles. It uses browser localStorage on your device strictly to store selected currency, language, visual theme, saved trip shortlist, and login session token.',
          'Translation & Currency Requests: Choosing one of our 13 website languages sends anonymous interface text through our server translation endpoint (never submitting your private inquiry details or phone numbers), and currency rates refresh live exchange multipliers without user profiling.'
        ]
      },
      {
        heading: '3. Necessary Operational Sharing (Zero List Selling)',
        points: [
          'We NEVER sell, rent, or trade customer or corporate passenger lists to marketers or unrelated third parties.',
          'Delivering private travel across India requires sharing limited necessary booking details strictly with: (a) your assigned chauffeur/fleet coordinator (guest name, mobile number, pickup point, flight number, route); (b) confirmed partner hotels, desert camps, or houseboats where you requested accommodation; (c) official wildlife safari/ticket portals where requested; and (d) hosting, MongoDB database infrastructure, or statutory authorities where required by Indian law.'
        ]
      },
      {
        heading: '4. Data Retention & Security Safeguards',
        points: [
          'Data Security: User passwords are stored hashed (bcryptjs), authenticated endpoints use signed JWT tokens and role-based access control, and traffic runs over encrypted HTTPS. While we apply prudent technical safeguards, no internet system can claim absolute, unbreakable security.',
          'Retention: Inquiry and booking records are retained only as long as reasonably necessary for trip delivery, customer support, accounting/tax obligations, and legal dispute resolution.'
        ]
      },
      {
        heading: '5. Your Rights Under India’s DPDP Act, 2023 & DPDP Rules, 2025',
        points: [
          'Applicable Law & Commencement: Our privacy governance follows the Digital Personal Data Protection Act, 2023 and the phased commencement schedule established under the DPDP Rules, 2025.',
          'Right to Access & Correction: You may view active bookings via My Bookings or request correction/updating of inaccurate personal data.',
          'Right to Withdraw Consent & Request Erasure: You may withdraw consent or request deletion of inquiry/account data at any time (subject to mandatory statutory tax/accounting retention laws). Please note withdrawing operational consent prior to travel may prevent us from executing your pickup or hotel booking.',
          'Privacy Complaints & Contact Procedure: Write to info@sawariyatourstravels.in (marked "Privacy / DPDP Request") or call +91 7374817474 / rohit.sawariya@sawariyatourstravels.in.'
        ]
      }
    ],
    reviewNotice:
      'DPDP Compliance Review Note: Formal designation and publication of a named Data Protection Grievance Officer contact (and staggered compliance milestones under India’s DPDP Rules, 2025) are flagged for final legal/business verification prior to full enforcement.'
  },

  terms: {
    key: 'terms',
    title: 'Terms & Conditions',
    kicker: 'SERVICE SCOPE, TRAVELLER DUTIES & GOVERNANCE',
    seoTitle: 'Terms & Conditions | Sawariya Tour and Travels — Bespoke Private India Tours',
    seoDescription:
      'Read transparent service scope, private vehicle assignment rules, luggage limits, chauffeur conduct, corporate agreements, liability limits, and Indian governing law.',
    intro:
      'These Terms & Conditions govern all bespoke private chauffeur tours, intercity cab transfers, multi-day packages, corporate travel services, and optional accommodation bookings arranged through Sawariya Tour and Travels (SawariyaToursTravels.in).',
    sections: [
      {
        heading: '1. Scope of Services & Pricing Basis',
        points: [
          'All services operate strictly as bespoke private vehicle arrangements or custom itinerary packages tailored for your party—never shared seat-in-coach rides unless an executive group coach is explicitly booked by one group.',
          'Prices published online are starting indicative fares; binding prices appear strictly on your written quotation detailing whether the quote is car-only, per-vehicle multi-day, 1–2 guest hotel+breakfast tiered, or an all-inclusive fixed one-way transfer.'
        ]
      },
      {
        heading: '2. Vehicle Assignment, Substitution & Safety Capacities',
        points: [
          'Vehicle Substitution: While every effort is made to provide your confirmed model (e.g., Swift Dzire, Hyundai Aura, Honda Amaze, Maruti Ertiga, Kia Carens, Toyota Innova Crysta, or Innova Hycross), operational emergencies or mechanical checks may require an equivalent or higher category vehicle at zero extra cost.',
          'Passenger & Luggage Limits: Guests must adhere strictly to confirmed seating and luggage caps for highway safety. Excess luggage or unbooked passengers may require an upgrade to a larger vehicle/roof-carrier SUV at revised quoted rates.'
        ]
      },
      {
        heading: '3. Itinerary Changes, Timings & Highway Billing Rules',
        points: [
          'Unless covered by a fixed point-to-point drop or fixed multi-day tour, standard outstation chauffeur charters follow a 250 km per calendar day minimum and standard daytime driving hours (typically starting around 7:00–8:00 AM unless sunrise monument tours or flight pickups are pre-scheduled).',
          'Reasonable photo stops and meal halts along the confirmed route are welcomed; major unscheduled detours outside the agreed city/highway corridor attract extra km/hour or toll adjustments disclosed upfront.'
        ]
      },
      {
        heading: '4. Customer & Chauffeur Responsibilities',
        points: [
          'Customer Duties: Guests must arrive on schedule at confirmed pickup points, comply with Indian local laws, wear seatbelts, carry valid passports/visas or domestic ID for check-ins and permits, and refrain from smoking, illegal items, or abusive conduct inside vehicles.',
          'Chauffeur Responsibilities: Sawariya chauffeurs maintain clean AC cabins, prioritize safe defensive driving over excessive speed, observe legal highway speeds, and assist international and domestic guests courteously.'
        ]
      },
      {
        heading: '5. Partner Hotels, Monuments, Tolls & Third-Party Suppliers',
        points: [
          'Independent Suppliers: Hotels, desert camps, houseboats, wildlife safaris, and local guides operate as independent third-party service providers; their check-in, facility, and property rules apply alongside our transport coordination.',
          'Monument & Permit Passes: Monument entry fees, camera tickets, and safari permits are excluded unless specifically listed as included on your confirmed quotation.',
          'Tolls, Parking & State Permits: Highway FASTag tolls, city parking, and inter-state commercial taxes are either included (as clearly labeled on All-Inclusive packages/fixed one-way drops) or billed transparently at actuals per your itemized quotation.'
        ]
      },
      {
        heading: '6. Travel Delays, Safety, Emergencies & Force Majeure',
        points: [
          'Delays & Force Majeure: Sawariya Tour and Travels is not liable for delays or itinerary adjustments resulting from roadworks, highway congestion, extreme weather, strikes, wildlife reserve closures, flight/rail delays, or civic advisories.',
          'Emergency Assistance: During active travel, guests may contact our dispatch numbers (+91 7374817474 / +91 8561997438) for live operational support or breakdown recovery.'
        ]
      },
      {
        heading: '7. Insurance & Limitation of Liability',
        points: [
          'Guest Travel Insurance: While commercial vehicles carry mandatory Indian statutory motor/passenger insurance, Sawariya Tour and Travels strongly recommends all international and domestic travellers carry personal travel, medical, evacuation, and trip-cancellation insurance.',
          'Liability Cap [Subject to Legal Review]: To the fullest extent permitted under Indian law (without limiting statutory consumer protections or liability for wilful misconduct), Sawariya Tour and Travels acts as a transport and itinerary coordinator for third-party hotel/activity components and limits direct financial claims solely to amounts actually paid to Sawariya Tour and Travels for the affected unperformed service.'
        ]
      },
      {
        heading: '8. Corporate Travel Agreements',
        points: [
          'Corporate travel engagements are governed by these Terms plus any written Corporate Service Agreement, PO, or Rate Card approved by authorized signatories. Corporate clients warrant authority to book on behalf of executives and remain responsible for timely settlement and applicable cancellation fees.'
        ]
      },
      {
        heading: '9. Complaints, Dispute Resolution & Governing Law',
        points: [
          'Good-Faith Resolution First: Any service issue should be reported promptly during the trip or in writing within 14 days of trip completion to info@sawariyatourstravels.in (or founder Rohit Sawariya at rohit.sawariya@sawariyatourstravels.in) so our team can resolve the matter fairly.',
          'Governing Law & Jurisdiction [Pending Business & Legal Confirmation]: These terms are governed by the laws of India. Replacing prior conflicting references across Delhi, Uttar Pradesh, and Rajasthan, we recommend specifying ONE single exclusive court jurisdiction—either Jaipur, Rajasthan OR New Delhi (Delhi)—aligned strictly with your verified registered business address and GST registration.'
        ]
      }
    ],
    reviewNotice:
      'Legal & Business Review Flag: Confirm your single registered business address/entity status and ratify exact court jurisdiction (Jaipur, Rajasthan OR New Delhi) plus the contractual liability-cap language with Indian legal counsel before publishing final binding agreements.'
  }
};
