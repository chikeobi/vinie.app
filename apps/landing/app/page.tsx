'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LandingAuthModal } from '../components/LandingAuthModal';
import { SiteFooter } from '../components/SiteFooter';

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

const testimonials = [
  {
    initials: 'MR',
    name: 'Marcus Reynolds',
    role: 'General Manager · Reynolds Auto Group',
    quote:
      '"Before VINIE, my team would fumble when customers asked about a used car they weren\'t familiar with. Now they walk up confident. We closed 4 extra deals last month we would have lost."',
  },
  {
    initials: 'JT',
    name: 'Jamie Torres',
    role: 'Sales Consultant · Lakeside Pre-Owned',
    quote:
      '"I\'ve been selling cars for 6 years and I still learn something new every time I scan a VIN. The competitor breakdowns and objection scripts are exactly what I needed in the moment with a customer."',
  },
  {
    initials: 'DK',
    name: 'Diane Kim',
    role: 'Sales Director · Pacific Motors',
    quote:
      '"We have a high turnover on the sales floor. New reps used to take months to get comfortable. With VINIE they\'re pitching used cars with confidence in their first week. It\'s a game changer for onboarding."',
  },
];

function delayStyle(delay: string): CSSProperties {
  return { ['--delay' as '--delay']: delay } as CSSProperties;
}

export default function HomePage() {
  const [isAnnual, setIsAnnual] = useState(false);
  const [authRole, setAuthRole] = useState<'dealer' | 'sales' | null>(null);
  const [isNavOpen, setIsNavOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06 },
    );

    const revealElements = document.querySelectorAll('.reveal');
    revealElements.forEach((element) => revealObserver.observe(element));

    return () => revealObserver.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let dots: Array<{ x: number; y: number; alpha: number; sparkle: number }> = [];

    const buildDots = () => {
      dots = [];
      const spacing = 36;
      for (let x = 0; x < width; x += spacing) {
        for (let y = 0; y < height; y += spacing) {
          dots.push({ x, y, alpha: Math.random() * 0.25 + 0.05, sparkle: 0 });
        }
      }
    };

    const resize = () => {
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width;
      canvas.height = height;
      buildDots();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      dots.forEach((dot) => {
        if (Math.random() < 0.0008) {
          dot.sparkle = 40;
        }

        if (dot.sparkle > 0) {
          dot.sparkle -= 1;
          dot.alpha = Math.min(0.6, dot.alpha + 0.04);
        } else {
          dot.alpha = Math.max(0.04, dot.alpha - 0.005);
        }

        ctx.beginPath();
        ctx.arc(dot.x, dot.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(97,97,255,${dot.alpha})`;
        ctx.fill();
      });

      animationFrame = window.requestAnimationFrame(draw);
    };

    resize();
    draw();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  return (
    <>
      <header className="main-header">
        <nav className="nav-container">
          <a href="/" className="logo" onClick={() => setIsNavOpen(false)}>
            <span className="logo-icon">V</span>
            <span className="logo-text">VINIE</span>
          </a>
          <div className={`nav-links${isNavOpen ? ' open' : ''}`} id="nav-links">
            <a href="#problem" className="nav-link" onClick={() => setIsNavOpen(false)}>
              About
            </a>
            <a href="#how-it-works" className="nav-link" onClick={() => setIsNavOpen(false)}>
              How it Works
            </a>
            <a href="#testimonials" className="nav-link" onClick={() => setIsNavOpen(false)}>
              Testimonials
            </a>
            <a href="#pricing" className="nav-link" onClick={() => setIsNavOpen(false)}>
              Pricing
            </a>
            <button
              type="button"
              className="nav-auth-button"
              onClick={() => {
                setIsNavOpen(false);
                setAuthRole('dealer');
              }}
            >
              <span className="nav-auth-label">Dealer Login</span>
            </button>
            <button
              type="button"
              className="nav-auth-button"
              onClick={() => {
                setIsNavOpen(false);
                setAuthRole('sales');
              }}
            >
              <span className="nav-auth-label">Sales Login</span>
            </button>
          </div>
          <button
            className={`nav-toggle${isNavOpen ? ' open' : ''}`}
            id="nav-toggle"
            aria-label="Toggle navigation"
            aria-expanded={isNavOpen}
            type="button"
            onClick={() => setIsNavOpen((open) => !open)}
          >
            <span className="hamburger" />
          </button>
        </nav>
      </header>

      <main>
        <section className="hero">
          <canvas id="hero-canvas" ref={canvasRef} />
          <div className="hero-inner">
            <div className="hero-copy">
              <h1 className="anim-fade" style={delayStyle('0.1s')}>
                Sell more cars
                <br />
                <span className="gradient-text">with instant intelligence.</span>
              </h1>
              <p className="hero-sub anim-fade" style={delayStyle('0.2s')}>
                On demand expert product knowledge to empower your team to build value and close more deals.
              </p>
              <div className="hero-actions anim-fade" style={delayStyle('0.3s')}>
                <button type="button" className="btn btn-primary btn-lg" onClick={() => setAuthRole('dealer')}>
                  Get Started
                </button>
                <p className="hero-microcopy">Set up in minutes • No training required</p>
              </div>
            </div>
            <div className="hero-visual anim-fade" style={delayStyle('0.35s')}>
              <img className="hero-phone-image" src="./images/phone-image.png" alt="VINIE app preview" />
            </div>
          </div>
          <div className="hero-logos anim-fade" style={delayStyle('0.5s')}>
            <span className="hero-logos-label">Used by top-performing sales teams</span>
          </div>
        </section>

        <section id="problem" className="ps-section reveal">
          <div className="ps-inner">
            <div className="ps-col ps-problem">
              <div className="eyebrow-pill eyebrow-red">The Problem</div>
              <h2>When product knowledge is weak, deals slip.</h2>
              <p>Salespeople hesitate. Customers lose confidence. Buyers leave to “think about it” and don’t come back.</p>
              <ul className="ps-list">
                <li>“Let me check” kills momentum and confidence</li>
                <li>Generic pitches fail to connect or persuade</li>
                <li>Weak product knowledge makes price hard to justify</li>
                <li>Poor comparisons and missed features lose the edge</li>
                <li>Customers leave to “think” instead of moving forward</li>
              </ul>
            </div>

            <div className="ps-divider" />

            <div id="solution" className="ps-col ps-solution">
              <div className="eyebrow-pill eyebrow-blue">The Solution</div>
              <h2>Confident answers, right when it matters.</h2>
              <p>Vinie gives your team clear, relevant product knowledge in seconds so every conversation moves forward.</p>
              <ul className="ps-list">
                <li>Clear reasons this car fits this buyer</li>
                <li>Sharp comparisons that show why this car wins</li>
                <li>Pricing explained so it feels justified</li>
                <li>Objections handled in the moment with confidence</li>
                <li>Focused talking points that move the deal forward</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="how-section reveal">
          <div className="how-inner">
            <div className="eyebrow-pill">How it Works</div>
            <h2>Three steps to a closed deal.</h2>
            <div className="how-steps">
              <div className="how-step">
                <div className="how-step-num">1</div>
                <div className="how-step-body">
                  <h3>Scan the VIN</h3>
                  <p>Open VINIE and point your camera at the VIN barcode, or type it in manually.</p>
                </div>
              </div>

              <div className="how-step">
                <div className="how-step-num">2</div>
                <div className="how-step-body">
                  <h3>Instant Intelligence</h3>
                  <p>VINIE generates a complete sales brief — market data, objections, competitors, talking points.</p>
                </div>
              </div>

              <div className="how-step">
                <div className="how-step-num">3</div>
                <div className="how-step-body">
                  <h3>Sell with Confidence</h3>
                  <p>Your salesperson walks to the customer already knowing everything they need to close the deal.</p>
                </div>
              </div>
            </div>
            <p className="how-footnote">One more deal closed a month because of Vinie, pays for the service.</p>
          </div>
        </section>

        <section id="testimonials" className="testimonials-section reveal">
          <div className="testimonials-inner">
            <div className="eyebrow-pill">What Dealers Say</div>
            <h2>Real results from real dealerships.</h2>
            <div className="testimonials-grid">
              {testimonials.map((testimonial) => (
                <div key={testimonial.name} className="tcard">
                  <div className="tcard-stars">★★★★★</div>
                  <p className="tcard-quote">{testimonial.quote}</p>
                  <div className="tcard-author">
                    <div className="tcard-avatar">{testimonial.initials}</div>
                    <div>
                      <div className="tcard-name">{testimonial.name}</div>
                      <div className="tcard-role">{testimonial.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="pricing-section reveal">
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
                  <button type="button" className={plan.buttonClassName} onClick={() => setAuthRole('dealer')}>
                    Get Started
                  </button>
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

        <section className="cta-section reveal">
          <div className="cta-inner">
            <h2>
              Give your team the knowledge
              <br />
              to sell any car.
            </h2>
            <p>Scan the VIN. Know how to sell the car.</p>
            <div className="cta-actions">
              <button type="button" className="btn btn-white btn-lg" onClick={() => setAuthRole('dealer')}>
                Get VINIE for Your Dealership
              </button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      {authRole ? (
        <LandingAuthModal dashboardUrl={DASHBOARD_URL} role={authRole} onClose={() => setAuthRole(null)} />
      ) : null}
    </>
  );
}
