/* ══════════════════════════════════════════════════════════
   Comments Module
   ══════════════════════════════════════════════════════════
   Handles: Per-post comments using Firestore subcollections.
   Real-time comment loading and posting.
   ══════════════════════════════════════════════════════════ */

// Track active comment listeners so we can unsubscribe
const commentListeners = {};

/* ── Toggle comments section for a post ── */
function toggleComments(postId, btnElement) {
  const container = document.getElementById(`comments-${postId}`);
  if (!container) return;

  // If comments are already showing, hide them
  if (container.innerHTML.trim() !== '') {
    container.innerHTML = '';
    if (commentListeners[postId]) {
      commentListeners[postId]();
      delete commentListeners[postId];
    }
    return;
  }

  // Render comments section
  container.innerHTML = `
    <div class="comments-section">
      <div class="comments-title">💬 Comments</div>
      <div id="commentsList-${postId}">
        <p style="font-size:12px;color:var(--muted);">Loading comments...</p>
      </div>
      ${currentUser ? `
        <div class="comment-input-row">
          <input type="text" class="form-input" id="commentInput-${postId}"
                 placeholder="Write a comment..." maxlength="500"
                 onkeydown="if(event.key==='Enter')submitComment('${postId}')" />
          <button class="btn btn-primary btn-sm" onclick="submitComment('${postId}')">Send</button>
        </div>
      ` : `
        <p style="font-size:11px;color:var(--muted);margin-top:var(--sp-3);">
          <a style="color:var(--accent);cursor:pointer;" onclick="openAuthModal('login')">Sign in</a> to comment
        </p>
      `}
    </div>
  `;

  // Subscribe to comments
  subscribeComments(postId);
}

/* ── Subscribe to comments for a post (real-time) ── */
function subscribeComments(postId) {
  if (commentListeners[postId]) commentListeners[postId]();

  commentListeners[postId] = db.collection('comments').doc(postId)
    .collection('messages')
    .orderBy('createdAt', 'asc')
    .onSnapshot((snapshot) => {
      const comments = [];
      snapshot.forEach((doc) => {
        comments.push({ id: doc.id, ...doc.data() });
      });
      renderComments(postId, comments);
    }, (error) => {
      console.error('Comments listener error:', error);
    });
}

/* ── Render comments ── */
function renderComments(postId, comments) {
  const list = document.getElementById(`commentsList-${postId}`);
  if (!list) return;

  if (comments.length === 0) {
    list.innerHTML = `<p style="font-size:12px;color:var(--muted);padding:var(--sp-2) 0;">No comments yet. Be the first!</p>`;
    return;
  }

  list.innerHTML = comments.map(comment => {
    const initial = (comment.userName || 'U')[0].toUpperCase();
    const timeAgo = comment.createdAt ? getTimeAgo(comment.createdAt.toDate()) : 'just now';

    return `
      <div class="comment">
        <div class="comment-avatar">${initial}</div>
        <div class="comment-body">
          <span class="comment-author">${escapeHtml(comment.userName || 'Anonymous')}</span>
          <span class="comment-time">${timeAgo}</span>
          <p class="comment-text">${escapeHtml(comment.text)}</p>
        </div>
      </div>
    `;
  }).join('');
}

/* ── Submit a comment ── */
async function submitComment(postId) {
  if (!requireAuth()) return;

  const input = document.getElementById(`commentInput-${postId}`);
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  input.disabled = true;

  try {
    await db.collection('comments').doc(postId)
      .collection('messages')
      .add({
        text,
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Neighbour',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

    input.value = '';
  } catch (error) {
    console.error('Comment submit error:', error);
    showToast('Could not post comment. Try again.', 'error');
  } finally {
    input.disabled = false;
    input.focus();
  }
}

/* ── Cleanup all comment listeners ── */
function cleanupComments() {
  Object.keys(commentListeners).forEach(postId => {
    if (commentListeners[postId]) {
      commentListeners[postId]();
      delete commentListeners[postId];
    }
  });
}
