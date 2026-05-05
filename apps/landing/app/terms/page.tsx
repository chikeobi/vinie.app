import { SiteFooter } from '../../components/SiteFooter';
import { SiteHeader } from '../../components/SiteHeader';

const DASHBOARD_URL = process.env.NEXT_PUBLIC_DASHBOARD_URL ?? 'http://localhost:3001';

export default function TermsPage() {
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

      <main className="legal-page">
        <div className="legal-inner">
          <div className="legal-header">
            <h1>Terms of Service</h1>
            <p className="legal-updated">Last updated: March 30, 2026</p>
          </div>

          <div className="legal-body">
            <section>
              <h2>1. Acceptance of Terms</h2>
              <p>
                By accessing or using VINIE (&quot;Service&quot;), you agree to be bound by these Terms of Service
                (&quot;Terms&quot;). If you do not agree, do not use the Service. These Terms apply to all users,
                including dealership administrators and salespeople.
              </p>
            </section>

            <section>
              <h2>2. Description of Service</h2>
              <p>
                VINIE provides a mobile and web-based platform that helps dealership sales teams access instant vehicle
                intelligence by scanning or entering VIN numbers. Features include vehicle data lookup, sales talking
                points, competitor comparisons, objection handling guidance, team management, and subscription billing.
              </p>
            </section>

            <section>
              <h2>3. Accounts and Registration</h2>
              <ul>
                <li>You must provide accurate and complete information when creating an account.</li>
                <li>You are responsible for maintaining the confidentiality of your login credentials.</li>
                <li>You are responsible for all activity that occurs under your account.</li>
                <li>You must notify us immediately of any unauthorized use at <a href="mailto:support@vinie.app">support@vinie.app</a>.</li>
                <li>One account per person. Sharing accounts between multiple users is not permitted.</li>
              </ul>
            </section>

            <section>
              <h2>4. Subscriptions and Billing</h2>
              <ul>
                <li>VINIE is offered on a subscription basis billed monthly or annually.</li>
                <li>Subscriptions automatically renew unless cancelled before the renewal date.</li>
                <li>All payments are processed by Stripe. By subscribing, you agree to Stripe&apos;s terms.</li>
                <li>No refunds are provided for partial billing periods, except where required by law.</li>
                <li>We reserve the right to change pricing with 30 days&apos; notice to current subscribers.</li>
                <li>Failure to pay may result in suspension or termination of access.</li>
              </ul>
            </section>

            <section>
              <h2>5. Acceptable Use</h2>
              <p>You agree not to:</p>
              <ul>
                <li>Use the Service for any unlawful purpose or in violation of any regulations.</li>
                <li>Reverse engineer, decompile, or attempt to extract the source code of the Service.</li>
                <li>Resell, sublicense, or transfer your access to the Service to third parties.</li>
                <li>Use the Service to scrape, harvest, or collect data at scale.</li>
                <li>Attempt to gain unauthorized access to other accounts or our infrastructure.</li>
                <li>Use the Service to harass, defame, or harm others.</li>
              </ul>
            </section>

            <section>
              <h2>6. Vehicle Data and Accuracy</h2>
              <p>
                Vehicle data provided through the Service is sourced from public APIs and third-party market data
                providers. VINIE makes no warranty that vehicle data is complete, accurate, or current. Pricing
                information is for reference only and should not be used as the sole basis for financial decisions.
              </p>
            </section>

            <section>
              <h2>7. Intellectual Property</h2>
              <p>
                All content, features, and functionality of the Service, including software, text, graphics, logos,
                and design, are owned by VINIE and protected by applicable intellectual property laws. You are granted
                a limited, non-exclusive, non-transferable license to use the Service for your dealership&apos;s
                internal business purposes.
              </p>
            </section>

            <section>
              <h2>8. Termination</h2>
              <p>
                We may suspend or terminate your account at any time if you violate these Terms, fail to pay, or if we
                discontinue the Service. You may cancel your subscription at any time through the Dealer Portal or by
                contacting support.
              </p>
            </section>

            <section>
              <h2>9. Disclaimer of Warranties</h2>
              <p>
                The Service is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind,
                either express or implied. We do not warrant that the Service will be uninterrupted, error-free, or
                free of viruses.
              </p>
            </section>

            <section>
              <h2>10. Limitation of Liability</h2>
              <p>
                To the fullest extent permitted by law, VINIE shall not be liable for any indirect, incidental,
                special, consequential, or punitive damages, including lost profits, arising from your use of or
                inability to use the Service. Our total liability to you shall not exceed the amount you paid us in
                the 12 months preceding the claim.
              </p>
            </section>

            <section>
              <h2>11. Governing Law</h2>
              <p>
                These Terms are governed by the laws of the United States. Any disputes shall be resolved through
                binding arbitration, except that either party may seek injunctive relief in a court of competent
                jurisdiction.
              </p>
            </section>

            <section>
              <h2>12. Changes to Terms</h2>
              <p>
                We may update these Terms at any time. We will notify active subscribers by email at least 14 days
                before material changes take effect. Continued use of the Service after changes constitutes acceptance
                of the updated Terms.
              </p>
            </section>

            <section>
              <h2>13. Contact</h2>
              <p>
                Questions about these Terms? Contact us at <a href="mailto:legal@vinie.app">legal@vinie.app</a>.
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
