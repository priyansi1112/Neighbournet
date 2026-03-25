/* ══════════════════════════════════════════════════════════
   Profile Module
   ══════════════════════════════════════════════════════════
   Handles: User profile display, stats, tabs for user's
   requests/offers/issues, and badge display.
   ══════════════════════════════════════════════════════════ */

/* ── Render the profile page ── */
async function renderProfilePage() {
  if (!requireAuth()) return;

  const app = document.getElementById('app');

  // Show loading state
  app.innerHTML = `
    <div class="page">
      <div class="profile-header">
        <div class="skeleton" style="width:80px;height:80px;border-radius:50%;"></div>
        <div style="flex:1;">
          <div class="skeleton skeleton-line" style="width:200px;height:24px;"></div>
          <div class="skeleton skeleton-line short" style="height:14px;margin-top:8px;"></div>
        </div>
      </div>
      <div class="profile-stats">
        <div class="skeleton" style="height:80px;border-radius:8px;flex:1;"></div>
        <div class="skeleton" style="height:80px;border-radius:8px;flex:1;"></div>
        <div class="skeleton" style="height:80px;border-radius:8px;flex:1;"></div>
      </div>
    </div>
  `;

  try {
    // Fetch user data from Firestore
    const userDoc = await db.collection('users').doc(currentUser.uid).get();
    const userData = userDoc.exists ? userDoc.data() : {};

    // Fetch user's posts
    const postsSnapshot = await db.collection('posts')
      .where('userId', '==', currentUser.uid)
      .orderBy('createdAt', 'desc')
      .get();

    const posts = [];
    postsSnapshot.forEach((doc) => posts.push({ id: doc.id, ...doc.data() }));

    // Fetch user's issues
    const issuesSnapshot = await db.collection('civic_issues')
      .where('userId', '==', currentUser.uid)
      .orderBy('createdAt', 'desc')
      .get();

    const issues = [];
    issuesSnapshot.forEach((doc) => issues.push({ id: doc.id, ...doc.data() }));

    // Separate requests and offers
    const requests = posts.filter(p => p.type === 'request');
    const offers = posts.filter(p => p.type === 'offer');
    const resolvedCount = posts.filter(p => p.status === 'resolved').length;

    // Build badges array
    const badges = userData.badges || [];
    const initial = (currentUser.displayName || currentUser.email || 'U')[0].toUpperCase();

    app.innerHTML = `
      <div class="page">
        <!-- Profile Header -->
        <div class="profile-header">
          <div class="profile-avatar">
            ${currentUser.photoURL
              ? `<img src="${currentUser.photoURL}" alt="avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`
              : initial
            }
          </div>
          <div class="profile-info">
            <h2>${escapeHtml(currentUser.displayName || 'Neighbour')}</h2>
            <p class="profile-email">${escapeHtml(currentUser.email || '')}</p>
            <div class="profile-badges">
              ${badges.map(b => `<span class="badge badge-helper">🏅 ${escapeHtml(b)}</span>`).join('')}
              ${badges.length === 0 ? '<span style="font-size:11px;color:var(--muted);">No badges yet — resolve posts to earn them!</span>' : ''}
            </div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="logoutUser()" style="align-self:flex-start;">
            Logout
          </button>
        </div>

        <!-- Stats -->
        <div class="profile-stats">
          <div class="profile-stat">
            <div class="profile-stat-num">${posts.length}</div>
            <div class="profile-stat-label">Total Posts</div>
          </div>
          <div class="profile-stat">
            <div class="profile-stat-num">${resolvedCount}</div>
            <div class="profile-stat-label">Resolved</div>
          </div>
          <div class="profile-stat">
            <div class="profile-stat-num">${issues.length}</div>
            <div class="profile-stat-label">Issues Reported</div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="tabs" id="profileTabs">
          <div class="tab active" onclick="switchProfileTab('requests')">🙋 My Requests (${requests.length})</div>
          <div class="tab" onclick="switchProfileTab('offers')">🤝 My Offers (${offers.length})</div>
          <div class="tab" onclick="switchProfileTab('issues')">🚨 My Issues (${issues.length})</div>
        </div>

        <!-- Tab Content -->
        <div id="profileTabContent">
          ${renderProfilePosts(requests, 'requests')}
        </div>
      </div>
    `;

    // Store data for tab switching
    window._profileData = { requests, offers, issues };

  } catch (error) {
    console.error('Profile load error:', error);
    app.innerHTML = `
      <div class="page text-center">
        <div style="font-size:48px;margin-bottom:var(--sp-4);">😅</div>
        <h2 style="font-family:var(--font-heading);font-size:20px;color:var(--text-secondary);">Could not load profile</h2>
        <p style="color:var(--muted);font-size:13px;margin-top:var(--sp-2);">Please check your connection and try again.</p>
        <button class="btn btn-primary mt-6" onclick="renderProfilePage()">Retry</button>
      </div>
    `;
  }
}

/* ── Switch profile tabs ── */
function switchProfileTab(tab) {
  // Update tab UI
  document.querySelectorAll('#profileTabs .tab').forEach((t, i) => {
    const tabs = ['requests', 'offers', 'issues'];
    t.classList.toggle('active', tabs[i] === tab);
  });

  const content = document.getElementById('profileTabContent');
  const data = window._profileData || {};

  switch (tab) {
    case 'requests':
      content.innerHTML = renderProfilePosts(data.requests || [], 'requests');
      break;
    case 'offers':
      content.innerHTML = renderProfilePosts(data.offers || [], 'offers');
      break;
    case 'issues':
      content.innerHTML = renderProfileIssues(data.issues || []);
      break;
  }
}

/* ── Render profile posts tab ── */
function renderProfilePosts(posts, type) {
  if (posts.length === 0) {
    return `
      <div class="feed-empty" style="padding:var(--sp-8);">
        <h3 style="font-family:var(--font-heading);font-size:16px;color:var(--text-secondary);margin-bottom:var(--sp-2);">
          No ${type} yet
        </h3>
        <p style="font-size:12px;color:var(--muted);">Your ${type} will appear here.</p>
        <button class="btn btn-primary btn-sm mt-4" onclick="navigateTo('/post')">Create Post</button>
      </div>
    `;
  }

  return `
    <div class="feed-grid">
      ${posts.map(post => {
        const timeAgo = post.createdAt ? getTimeAgo(post.createdAt.toDate()) : 'just now';
        const isResolved = post.status === 'resolved';

        return `
          <div class="feed-card">
            <div class="feed-card-top">
              <div>
                <div class="feed-card-time">${timeAgo}</div>
              </div>
              <span class="badge ${isResolved ? 'badge-resolved' : 'badge-open'}">
                ${isResolved ? '✓ Resolved' : '● Open'}
              </span>
            </div>
            <h3>${escapeHtml(post.title)}</h3>
            <p class="feed-card-desc">${escapeHtml(post.description)}</p>
            <div class="feed-card-tags">
              <span class="badge badge-accent">${escapeHtml(post.category || 'General')}</span>
            </div>
            ${!isResolved ? `
              <div class="feed-card-actions">
                <button class="btn btn-ghost btn-sm" onclick="resolvePost('${post.id}');setTimeout(()=>renderProfilePage(),500);">
                  Mark Resolved
                </button>
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

/* ── Render profile issues tab ── */
function renderProfileIssues(issues) {
  if (issues.length === 0) {
    return `
      <div class="feed-empty" style="padding:var(--sp-8);">
        <h3 style="font-family:var(--font-heading);font-size:16px;color:var(--text-secondary);margin-bottom:var(--sp-2);">
          No issues reported
        </h3>
        <p style="font-size:12px;color:var(--muted);">Your reported issues will appear here.</p>
        <button class="btn btn-primary btn-sm mt-4" onclick="navigateTo('/issues')">Report Issue</button>
      </div>
    `;
  }

  return `
    <div class="issues-list">
      ${issues.map(issue => {
        const timeAgo = issue.createdAt ? getTimeAgo(issue.createdAt.toDate()) : 'just now';
        return `
          <div class="issue-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--sp-2);">
              <h4>${escapeHtml(issue.title)}</h4>
              <span class="badge ${issue.status === 'resolved' ? 'badge-resolved' : 'badge-open'}">
                ${issue.status === 'resolved' ? '✓ Fixed' : '● Open'}
              </span>
            </div>
            <p>${escapeHtml(issue.description)}</p>
            <div class="issue-card-meta">
              <span>${timeAgo}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}
