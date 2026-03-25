/* ══════════════════════════════════════════════════════════
   Feed Module
   ══════════════════════════════════════════════════════════
   Handles: Real-time help feed from Firestore, filtering
   by category, rendering feed cards, and offer/resolve actions.
   ══════════════════════════════════════════════════════════ */

// ── Active Firestore listener (so we can unsubscribe) ──
let feedUnsubscribe = null;

// ── Available categories for filtering ──
const CATEGORIES = ['All', 'Academics', 'Errands', 'Items', 'Skills', 'Other'];

// ── Current active filter ──
let activeCategory = 'All';

/* ── Render the feed page ── */
function renderFeedPage() {
  const app = document.getElementById('app');

  app.innerHTML = `
    <div class="page page-wide">
      <div class="page-header">
        <div class="page-eyebrow">Community Feed</div>
        <h1 class="page-title">Help <em>Feed</em></h1>
        <p class="page-subtitle">Browse requests from your community. Offer help or post your own.</p>
      </div>

      <!-- Category Filters -->
      <div class="tabs" id="feedTabs">
        ${CATEGORIES.map(cat => `
          <div class="tab ${cat === activeCategory ? 'active' : ''}"
               onclick="filterFeed('${cat}')">${cat}</div>
        `).join('')}
      </div>

      <!-- Feed Grid -->
      <div class="feed-grid" id="feedGrid">
        <div class="skeleton skeleton-card"></div>
        <div class="skeleton skeleton-card"></div>
        <div class="skeleton skeleton-card"></div>
      </div>
    </div>
  `;

  // Start real-time listener
  subscribeFeed();
}

/* ── Subscribe to Firestore posts collection (real-time) ── */
function subscribeFeed() {
  // Unsubscribe from previous listener if any
  if (feedUnsubscribe) feedUnsubscribe();

  let query = db.collection('posts').orderBy('createdAt', 'desc');

  // Apply category filter
  if (activeCategory !== 'All') {
    query = query.where('category', '==', activeCategory);
  }

  feedUnsubscribe = query.onSnapshot((snapshot) => {
    const posts = [];
    snapshot.forEach((doc) => {
      posts.push({ id: doc.id, ...doc.data() });
    });
    renderFeedCards(posts);
  }, (error) => {
    console.error('Feed listener error:', error);
    document.getElementById('feedGrid').innerHTML = `
      <div class="feed-empty">
        <div class="feed-empty-icon">⚠️</div>
        <h3>Could not load feed</h3>
        <p>Please check your connection and try again.</p>
      </div>
    `;
  });
}

/* ── Render feed cards ── */
function renderFeedCards(posts) {
  const grid = document.getElementById('feedGrid');
  if (!grid) return;

  if (posts.length === 0) {
    grid.innerHTML = `
      <div class="feed-empty">
        <div class="feed-empty-icon">📭</div>
        <h3>No posts yet</h3>
        <p>Be the first to post a help request or offer!</p>
        <button class="btn btn-primary mt-6" onclick="navigateTo('/post')">Create Post</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = posts.map((post, i) => {
    const isAuthor = currentUser && currentUser.uid === post.userId;
    const isResolved = post.status === 'resolved';
    const timeAgo = post.createdAt ? getTimeAgo(post.createdAt.toDate()) : 'just now';
    const initial = (post.userName || 'U')[0].toUpperCase();

    return `
      <div class="feed-card fade-in stagger-${(i % 4) + 1}">
        <div class="feed-card-top">
          <div class="feed-card-author">
            <div class="feed-card-avatar">${initial}</div>
            <div>
              <div class="feed-card-name">${escapeHtml(post.userName || 'Anonymous')}</div>
              <div class="feed-card-time">${timeAgo}</div>
            </div>
          </div>
          <span class="badge ${isResolved ? 'badge-resolved' : 'badge-open'}">
            ${isResolved ? '✓ Resolved' : '● Open'}
          </span>
        </div>

        <h3>${escapeHtml(post.title)}</h3>
        <p class="feed-card-desc">${escapeHtml(post.description)}</p>

        <div class="feed-card-tags">
          <span class="badge badge-accent">${escapeHtml(post.category || 'General')}</span>
          <span class="badge badge-blue">${post.type === 'offer' ? '🤝 Offer' : '🙋 Request'}</span>
        </div>

        <div class="feed-card-actions">
          ${!isResolved && !isAuthor && currentUser ? `
            <button class="btn btn-primary btn-sm" onclick="offerHelp('${post.id}')">Offer Help</button>
          ` : ''}
          ${isAuthor && !isResolved ? `
            <button class="btn btn-ghost btn-sm" onclick="resolvePost('${post.id}')">Mark Resolved</button>
          ` : ''}
          <button class="btn btn-ghost btn-sm" onclick="toggleComments('${post.id}', this)">
            💬 Comments
          </button>
        </div>

        <div id="comments-${post.id}"></div>
      </div>
    `;
  }).join('');
}

/* ── Filter feed by category ── */
function filterFeed(category) {
  activeCategory = category;

  // Update tab UI
  document.querySelectorAll('#feedTabs .tab').forEach(tab => {
    tab.classList.toggle('active', tab.textContent.trim() === category);
  });

  // Re-subscribe with new filter
  subscribeFeed();
}

/* ── Offer help on a post ── */
async function offerHelp(postId) {
  if (!requireAuth()) return;

  try {
    await db.collection('posts').doc(postId).update({
      respondedBy: firebase.firestore.FieldValue.arrayUnion({
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Neighbour',
        at: new Date().toISOString()
      })
    });
    showToast('You offered to help! 🙌', 'success');
  } catch (error) {
    console.error('Offer help error:', error);
    showToast('Could not offer help. Try again.', 'error');
  }
}

/* ── Resolve a post (author only) ── */
async function resolvePost(postId) {
  if (!requireAuth()) return;

  try {
    await db.collection('posts').doc(postId).update({
      status: 'resolved'
    });

    // Increment user's helpCount for badge system
    await db.collection('users').doc(currentUser.uid).update({
      helpCount: firebase.firestore.FieldValue.increment(1)
    });

    // Check and award badges
    checkAndAwardBadges(currentUser.uid);

    showToast('Post marked as resolved! ✓', 'success');
  } catch (error) {
    console.error('Resolve post error:', error);
    showToast('Could not resolve post. Try again.', 'error');
  }
}

/* ── Cleanup: unsubscribe feed listener ── */
function cleanupFeed() {
  if (feedUnsubscribe) {
    feedUnsubscribe();
    feedUnsubscribe = null;
  }
}

/* ── Helper: relative time ── */
function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  const intervals = [
    { label: 'y', seconds: 31536000 },
    { label: 'mo', seconds: 2592000 },
    { label: 'd', seconds: 86400 },
    { label: 'h', seconds: 3600 },
    { label: 'm', seconds: 60 },
  ];

  for (const interval of intervals) {
    const count = Math.floor(seconds / interval.seconds);
    if (count >= 1) return `${count}${interval.label} ago`;
  }
  return 'just now';
}

/* ── Helper: escape HTML to prevent XSS ── */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}
