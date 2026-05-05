export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-col">
          <div className="footer-logo">
            <span className="logo-icon small">V</span>
            <span className="logo-text">VINIE</span>
          </div>
          <p className="footer-tagline">
            On demand sales intelligence
            <br />
            for car salespeople.
          </p>
        </div>

        <div className="footer-col">
          <div className="footer-col-title">Product</div>
          <a href="/#problem" className="footer-link">
            The Problem
          </a>
          <a href="/#solution" className="footer-link">
            The Solution
          </a>
          <a href="/#how-it-works" className="footer-link">
            How it Works
          </a>
          <a href="/pricing" className="footer-link">
            Pricing
          </a>
        </div>

        <div className="footer-col">
          <div className="footer-col-title">Dealer</div>
          <a href="/pricing" className="footer-link">
            Plans
          </a>
          <a href="/privacy" className="footer-link">
            Privacy Policy
          </a>
          <a href="/terms" className="footer-link">
            Terms of Service
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; 2026 VINIE. All rights reserved.</p>
      </div>
    </footer>
  );
}
