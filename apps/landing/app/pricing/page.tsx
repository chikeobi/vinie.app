'use client';

import { useState } from 'react';
import { SiteFooter } from '../../components/SiteFooter';
import { SiteHeader } from '../../components/SiteHeader';

const DASHBOARD_URL = process.env.NEXT_PUBLIC_DASHBOARD_URL ?? 'http://localhost:3001';

const plans = [
  {
    key: 'starter',
    name: 'Base',
    description: 'For smaller dealerships getting started with sales intelligence.',
    monthly: 299,
    annual: 248,
    annualTotal: '$2,976/year',
    buttonClassName: 'btn btn-plan',
    features: ['Up to 15 users', 'Unlimited VIN scans', 'Instant vehicle sales intelligence', 'iOS & Android app'],
  },
  {
    key: 'pro',
    name: 'Pro',
    description: 'For active dealerships with large used car inventory.',
    monthly: 499,
    annual: 414,
    annualTotal: '$4,968/year',
    buttonClassName: 'btn btn-primary btn-plan-primary',
    featured: true,
    features: ['Up to 40 users', 'Unlimited VIN scans', 'Advanced sales insights', 'Market comparison data', 'Objection handling guidance'],
  },
  {
    key: 'performance',
    name: 'Prime',
    description: 'For high-volume dealerships and dealer groups.',
    monthly: 899,
    annual: 746,
    annualTotal: '$8,952/year',
    buttonClassName: 'btn btn-plan',
    features: ['Up to 100 users', 'Priority AI processing', 'Advanced market intelligence', 'Sales performance analytics', 'Priority support'],
  },
];

export default function PricingPage() {
  const [isAnnual, setIsAnnual] = useState(false);

  return (
    <>
      <SiteHeader
        navLinks={[
          { href: '/', label: 'Home' },
          { href: '/pricing', label: 'Pricing' },
          { href: '/privacy', label: 'Privacy' },
          { href: '/terms', label: 'Terms' },
        ]}
        actionLinks={[{ href: `${DASHBOARD_URL}/login`, label: 'Dealer Login' }]}
      />

      <main>
        <section className="pricing-section" style={{ paddingTop: '140px' }}>
          <div className="pricing-inner">
            <div className="eyebrow-pill">Pricing</div>
            <h2>Simple pricing.</h2>
            <p className="pricing-sub">One plan for your whole team. No per-seat fees.</p>

            <div className="billing-toggle" onClick={() => setIsAnnual((value) => !value)}>
              <label className={`toggle-label${isAnnual ? '' : ' active'}`}>Monthly</label>
              <div className={`toggle-switch${isAnnual ? ' active' : ''}`}>
                <div className="toggle-knob" />
              </div>
              <label className={`toggle-label${isAnnual ? ' active' : ''}`}>
                Annually <span className="save-badge">SAVE 17%</span>
              </label>
            </div>

            <div className="pricing-cards">
              {plans.map((plan, index) => (
                <div
                  key={plan.key}
                  className={`pricing-card${index === 0 ? ' pricing-card-offset' : ''}${plan.featured ? ' card-popular' : ''}`}
                >
                  {plan.featured ? <div className="popular-badge">MOST POPULAR</div> : null}
                  <div className="plan-name">{plan.name}</div>
                  <p className="plan-desc">{plan.description}</p>
                  <div className="plan-price">
                    <span className="price-amount">${isAnnual ? plan.annual : plan.monthly}</span>
                    <span className="price-period">/month</span>
                  </div>
                  <p className="alt-price">or {plan.annualTotal}</p>
                  <a href={`${DASHBOARD_URL}/login`} className={plan.buttonClassName}>
                    Get Started
                  </a>
                  <ul className="plan-features">
                    {plan.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="cta-section">
          <div className="cta-inner">
            <h2>Give your team the knowledge to sell any car.</h2>
            <p>Scan the VIN. Know how to sell the car.</p>
            <div className="cta-actions">
              <a href={`${DASHBOARD_URL}/login`} className="btn btn-white btn-lg">
                Get VINIE for Your Dealership
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
