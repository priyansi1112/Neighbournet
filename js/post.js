/* ══════════════════════════════════════════════════════════
   Post Module
   ══════════════════════════════════════════════════════════
   Handles: "Request Help" and "Offer Resource" forms,
   saving posts to Firestore with user context.
   ══════════════════════════════════════════════════════════ */

/* ── Current post type (request or offer) ── */
let currentPostType = 'request';

/* ── Render the post creation page ── */
function renderPostPage() {
  if (!requireAuth()) return;

  const app = document.getElementById('app');
  app.innerHTML = `
    <div class="page">
      <div class="page-header">
        <div class="page-eyebrow">Create Post</div>
        <h1 class="page-title">Share with your <em>community</em></h1>
        <p class="page-subtitle">Post a request for help or offer your skills and resources to neighbours.</p>
      </div>

      <div class="post-form-container">
        <!-- Type Toggle -->
        <div class="post-type-toggle">
          <div class="post-type-btn active" id="typeRequest" onclick="switchPostType('request')">
            🙋 Request Help
          </div>
          <div class="post-type-btn" id="typeOffer" onclick="switchPostType('offer')">
            🤝 Offer Resource
          </div>
        </div>

        <!-- Post Form -->
        <form id="postForm" onsubmit="handlePostSubmit(event)">
          <div class="form-group">
            <label class="form-label">Title</label>
            <input type="text" class="form-input" id="postTitle"
                   placeholder="e.g. Need help with Calculus assignment"
                   required maxlength="100" />
          </div>

          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea class="form-textarea" id="postDescription"
                      placeholder="Describe what you need or what you're offering in detail..."
                      required maxlength="1000"></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">Category</label>
            <select class="form-select" id="postCategory" required>
              <option value="" disabled selected>Choose a category</option>
              <option value="Academics">📚 Academics</option>
              <option value="Errands">🏃 Errands</option>
              <option value="Items">📦 Items</option>
              <option value="Skills">🛠️ Skills</option>
              <option value="Other">💡 Other</option>
            </select>
          </div>

          <div id="postError" class="form-error" style="margin-bottom:12px;"></div>

          <button type="submit" class="btn btn-primary btn-lg" style="width:100%;" id="postSubmitBtn">
            Publish Post
          </button>
        </form>
      </div>
    </div>
  `;
}

/* ── Switch between Request and Offer ── */
function switchPostType(type) {
  currentPostType = type;

  // Update toggle buttons
  document.getElementById('typeRequest').classList.toggle('active', type === 'request');
  document.getElementById('typeOffer').classList.toggle('active', type === 'offer');

  // Update placeholder text
  const titleInput = document.getElementById('postTitle');
  const descInput = document.getElementById('postDescription');

  if (type === 'request') {
    titleInput.placeholder = 'e.g. Need help with Calculus assignment';
    descInput.placeholder = 'Describe what you need help with in detail...';
  } else {
    titleInput.placeholder = 'e.g. Offering guitar lessons for beginners';
    descInput.placeholder = 'Describe what you can offer and any conditions...';
  }
}

/* ── Handle post form submission ── */
async function handlePostSubmit(e) {
  e.preventDefault();
  if (!requireAuth()) return;

  const title = document.getElementById('postTitle').value.trim();
  const description = document.getElementById('postDescription').value.trim();
  const category = document.getElementById('postCategory').value;
  const errorEl = document.getElementById('postError');
  const submitBtn = document.getElementById('postSubmitBtn');

  // Validate
  if (!title || !description || !category) {
    errorEl.textContent = 'Please fill in all fields.';
    return;
  }

  // Disable submit button
  submitBtn.disabled = true;
  submitBtn.textContent = 'Publishing...';

  try {
    // Save to Firestore
    await db.collection('posts').add({
      title: title,
      description: description,
      category: category,
      type: currentPostType,
      userId: currentUser.uid,
      userName: currentUser.displayName || 'Neighbour',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      status: 'open',
      respondedBy: []
    });

    showToast('Post published successfully! 🎉', 'success');

    // Navigate to feed
    navigateTo('/feed');
  } catch (error) {
    console.error('Post submit error:', error);
    errorEl.textContent = 'Failed to publish. Please try again.';
    submitBtn.disabled = false;
    submitBtn.textContent = 'Publish Post';
  }
}
