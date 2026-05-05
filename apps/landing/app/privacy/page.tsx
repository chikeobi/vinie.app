import { SiteFooter } from '../../components/SiteFooter';
import { SiteHeader } from '../../components/SiteHeader';

const DASHBOARD_URL = process.env.NEXT_PUBLIC_DASHBOARD_URL ?? 'http://localhost:3001';

export default function PrivacyPage() {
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
            <h1>Privacy Policy</h1>
            <p className="legal-updated">Last updated: March 30, 2026</p>
          </div>

          <div className="legal-body">
            <section>
              <h2>1. Introduction</h2>
              <p>
                VINIE (&quot;we,&quot; &quot;our,&quot; or &quot;us&quot;) operates the VINIE mobile application and
                website (the &quot;Service&quot;). This Privacy Policy explains how we collect, use, disclose, and
                safeguard your information when you use our Service.
              </p>
              <p>Please read this policy carefully. By using the Service, you agree to the practices described here.</p>
            </section>

            <section>
              <h2>2. Information We Collect</h2>
              <h3>Information you provide</h3>
              <ul>
                <li>Account information: name, email address, and password when you create an account.</li>
                <li>Dealership information: dealership name and your role within the dealership.</li>
                <li>Support requests: messages and details you submit through our support form.</li>
                <li>Payment information: billing details processed securely by Stripe. We do not store full card numbers.</li>
              </ul>

              <h3>Information collected automatically</h3>
              <ul>
                <li>VIN data: vehicle identification numbers you scan or enter manually.</li>
                <li>Usage data: features accessed, scan history, and app activity.</li>
                <li>Device information: device type, operating system, and app version.</li>
                <li>Location data: approximate location if you grant permission, used to show nearby listings.</li>
              </ul>
            </section>

            <section>
              <h2>3. How We Use Your Information</h2>
              <ul>
                <li>Provide, operate, and improve the Service.</li>
                <li>Process your subscription and manage billing through Stripe.</li>
                <li>Respond to support requests and communicate updates.</li>
                <li>Enforce our Terms of Service and prevent fraud.</li>
                <li>Comply with legal obligations.</li>
              </ul>
              <p>We do not sell your personal information to third parties.</p>
            </section>

            <section>
              <h2>4. Sharing Your Information</h2>
              <p>We may share your information with:</p>
              <ul>
                <li>Stripe for payment processing.</li>
                <li>Firebase and Google for authentication, database storage, and cloud functions.</li>
                <li>NHTSA when VIN numbers are sent to its public API to retrieve vehicle data.</li>
                <li>Law enforcement when required by law or to protect rights and safety.</li>
              </ul>
              <p>We do not share your data with advertisers or data brokers.</p>
            </section>

            <section>
              <h2>5. Data Retention</h2>
              <p>
                We retain your data for as long as your account is active or as needed to provide the Service. If you
                delete your account, we will remove your personal data within 30 days, except where retention is
                required by law.
              </p>
            </section>

            <section>
              <h2>6. Security</h2>
              <p>
                We use industry-standard security measures including encryption in transit (TLS), Firebase Security
                Rules for database access control, and Stripe for PCI-compliant payment handling. No method of
                transmission over the internet is 100% secure, and we cannot guarantee absolute security.
              </p>
            </section>

            <section>
              <h2>7. Your Rights</h2>
              <p>Depending on your jurisdiction, you may have the right to:</p>
              <ul>
                <li>Access the personal data we hold about you.</li>
                <li>Request correction of inaccurate data.</li>
                <li>Request deletion of your account and associated data.</li>
                <li>Object to certain processing of your data.</li>
              </ul>
              <p>
                To exercise these rights, contact us at <a href="mailto:privacy@vinie.app">privacy@vinie.app</a>.
              </p>
            </section>

            <section>
              <h2>8. Children&apos;s Privacy</h2>
              <p>The Service is not directed to individuals under the age of 18. We do not knowingly collect personal information from children.</p>
            </section>

            <section>
              <h2>9. Changes to This Policy</h2>
              <p>
                We may update this Privacy Policy from time to time. We will notify you of significant changes by
                posting the new policy on this page with an updated date. Continued use of the Service after changes
                constitutes acceptance of the updated policy.
              </p>
            </section>

            <section>
              <h2>10. Contact Us</h2>
              <p>
                If you have questions about this Privacy Policy, contact us at <a href="mailto:privacy@vinie.app">privacy@vinie.app</a>.
              </p>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
