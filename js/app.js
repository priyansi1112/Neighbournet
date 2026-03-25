/* ══════════════════════════════════════════════════════════
   SPA Router & App Entry Point
   ══════════════════════════════════════════════════════════
   Handles: Hash-based routing, page rendering, navigation,
   toast notifications, and app initialization.
   ══════════════════════════════════════════════════════════ */

/* ── Route definitions ── */
const routes = {
  '/':        { render: renderLandingPage,  title: 'NeighbourNet — Community Help & Resource Sharing', auth: false },
  '/feed':    { render: renderFeedPage,     title: 'Feed — NeighbourNet',    auth: false },
  '/post':    { render: renderPostPage,     title: 'Create Post — NeighbourNet',  auth: true },
  '/issues':  { render: renderIssuesPage,   title: 'Civic Issues — NeighbourNet', auth: false },
  '/profile': { render: renderProfilePage,  title: 'Profile — NeighbourNet',      auth: true },
};

/* ── Navigate to a route ── */
function navigateTo(path) {
  window.location.hash = '#' + path;
}

/* ── Handle route changes ── */
function handleRoute() {
  // Parse hash
  const hash = window.location.hash.slice(1) || '/';
  const route = routes[hash];

  // Clean up listeners from previous page
  cleanupFeed();
  cleanupIssues();
  cleanupComments();

  if (!route) {
    // 404 page
    document.getElementById('app').innerHTML = `
      <div class="page text-center">
        <div style="font-size:72px;margin-bottom:var(--sp-4);">🔍</div>
        <h1 class="page-title">Page not <em>found</em></h1>
        <p style="color:var(--muted);margin-bottom:var(--sp-7);">The page you're looking for doesn't exist.</p>
        <button class="btn btn-primary" onclick="navigateTo('/')">Go Home</button>
      </div>
    `;
    return;
  }

  // Update page title
  document.title = route.title;

  // Update active nav link
  document.querySelectorAll('.nav-link').forEach(link => {
    const linkRoute = link.getAttribute('data-route');
    link.classList.toggle('active', linkRoute === hash);
  });

  // Close mobile nav
  document.getElementById('navLinks')?.classList.remove('open');

  // Auth guard
  if (route.auth && !currentUser) {
    openAuthModal('login');
    // Still render the page after auth check (the render function handles the guard)
  }

  // Render the page
  route.render();
}

/* ── Mobile nav toggle ── */
function toggleMobileNav() {
  document.getElementById('navLinks')?.classList.toggle('open');
}

/* ══════════════════════════════════════════════════════════
   LANDING PAGE RENDERER
   ══════════════════════════════════════════════════════════ */
function renderLandingPage() {
  const app = document.getElementById('app');

  app.innerHTML = `
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-glow"></div>
      <div class="page" style="padding-top:0;padding-bottom:0;">
        <div class="hero-eyebrow">Community Help Platform</div>
        <h1>Neighbour<em>Net</em></h1>
        <p class="hero-sub">
          A hyperlocal platform where community members post help requests,
          offer skills & resources, and report civic issues — together.
        </p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-lg" onclick="navigateTo('/feed')">
            Explore Feed →
          </button>
          <button class="btn btn-ghost btn-lg" onclick="navigateTo('/post')">
            Post a Request
          </button>
        </div>

        <div class="hero-stats">
          <div class="hero-stat">
            <div class="hero-stat-num" id="statPosts">—</div>
            <div class="hero-stat-label">Posts</div>
          </div>
          <div class="hero-stat">
            <div class="hero-stat-num" id="statResolved">—</div>
            <div class="hero-stat-label">Resolved</div>
          </div>
          <div class="hero-stat">
            <div class="hero-stat-num" id="statIssues">—</div>
            <div class="hero-stat-label">Issues Tracked</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Features Section -->
    <section class="features">
      <div class="page" style="padding-top:0;">
        <div class="section-label"><span>01</span> What you can do</div>
        <h2>Built for <em style="color:var(--accent);font-style:italic;">real</em> communities</h2>

        <div class="features-grid" style="margin-top:var(--sp-8);">
          <div class="feature-card fade-in stagger-1">
            <div class="feature-icon">🙋</div>
            <h3>Request Help</h3>
            <p>Need assistance with an assignment, errand, or task? Post a request and let your neighbours help.</p>
          </div>
          <div class="feature-card fade-in stagger-2">
            <div class="feature-icon">🤝</div>
            <h3>Offer Resources</h3>
            <p>Share your skills, tools, or knowledge. Browse requests and offer help where you can.</p>
          </div>
          <div class="feature-card fade-in stagger-3">
            <div class="feature-icon">🚨</div>
            <h3>Report Civic Issues</h3>
            <p>Spot a broken streetlight or pothole? Report it and track resolution with your community.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- How it Works -->
    <section class="how-it-works">
      <div class="page" style="padding-top:0;">
        <div class="section-label"><span>02</span> How it works</div>
        <h2>Four Simple Steps</h2>

        <div class="steps" style="margin-top:var(--sp-8);">
          <div class="step fade-in stagger-1">
            <div class="step-num">1</div>
            <h3>Sign Up</h3>
            <p>Create your account with Google or email in seconds.</p>
          </div>
          <div class="step fade-in stagger-2">
            <div class="step-num">2</div>
            <h3>Post or Browse</h3>
            <p>Share what you need or explore what others are asking for.</p>
          </div>
          <div class="step fade-in stagger-3">
            <div class="step-num">3</div>
            <h3>Connect & Help</h3>
            <p>Offer your help, comment on posts, and collaborate.</p>
          </div>
          <div class="step fade-in stagger-4">
            <div class="step-num">4</div>
            <h3>Earn Badges</h3>
            <p>Resolve requests, earn recognition, and build community trust.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="cta-section">
      <div class="page" style="padding-top:0;">
        <h2>Ready to help your <em>neighbours</em>?</h2>
        <p>Join the community and start making a difference today.</p>
        <button class="btn btn-primary btn-lg" onclick="${currentUser ? "navigateTo('/feed')" : "openAuthModal('signup')"}">
          ${currentUser ? 'Go to Feed →' : 'Get Started — Free'}
        </button>
      </div>
    </section>

    <!-- Footer -->
    <footer class="site-footer">
      <p><span class="footer-dot"></span>NeighbourNet · SkillX 2025</p>
      <p>Built for community. Designed with intention.</p>
    </footer>
  `;

  // Load live stats
  loadLandingStats();
}

/* ── Load live stats for landing page ── */
async function loadLandingStats() {
  try {
    // Get posts count
    const postsSnap = await db.collection('posts').get();
    const postsEl = document.getElementById('statPosts');
    if (postsEl) postsEl.textContent = postsSnap.size;

    // Get resolved count
    const resolvedSnap = await db.collection('posts').where('status', '==', 'resolved').get();
    const resolvedEl = document.getElementById('statResolved');
    if (resolvedEl) resolvedEl.textContent = resolvedSnap.size;

    // Get issues count
    const issuesSnap = await db.collection('civic_issues').get();
    const issuesEl = document.getElementById('statIssues');
    if (issuesEl) issuesEl.textContent = issuesSnap.size;
  } catch (error) {
    // Stats will just show "—" if Firebase isn't configured
    console.log('Could not load stats (Firebase may not be configured yet)');
  }
}

/* ══════════════════════════════════════════════════════════
   TOAST NOTIFICATION SYSTEM
   ══════════════════════════════════════════════════════════ */
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const icons = {
    success: '✓',
    error: '✕',
    info: 'ℹ'
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Auto-remove after 3 seconds
  setTimeout(() => {
    if (toast.parentElement) {
      toast.remove();
    }
  }, 3000);
}

/* ══════════════════════════════════════════════════════════
   APP INITIALIZATION
   ══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  // Initialize auth listener
  initAuth();

  // Listen for hash changes
  window.addEventListener('hashchange', handleRoute);

  // Handle initial route
  handleRoute();

  console.log('🏘️ NeighbourNet initialized');
});
