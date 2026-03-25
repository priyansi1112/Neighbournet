/* ══════════════════════════════════════════════════════════
   Civic Issues Module
   ══════════════════════════════════════════════════════════
   Handles: Issue reporting form, Firestore storage,
   real-time issue list, and Google Maps integration.
   ══════════════════════════════════════════════════════════ */

let issuesUnsubscribe = null;

/* ── Render the issues page ── */
function renderIssuesPage() {
  const app = document.getElementById('app');

  app.innerHTML = `
    <div class="page page-wide">
      <div class="page-header">
        <div class="page-eyebrow">Civic Issues</div>
        <h1 class="page-title">Report & <em>Track</em></h1>
        <p class="page-subtitle">Report local problems, track community issues, and help make your neighbourhood better.</p>
      </div>

      <!-- Report Form Toggle -->
      <div style="margin-bottom:var(--sp-7);">
        <button class="btn btn-primary" onclick="toggleIssueForm()" id="issueFormToggle">
          + Report an Issue
        </button>
      </div>

      <!-- Issue Report Form (hidden by default) -->
      <div id="issueFormContainer" class="hidden" style="margin-bottom:var(--sp-8);">
        <div class="card" style="max-width:600px;">
          <h3 style="font-family:var(--font-heading);font-size:18px;font-weight:600;color:#f0f0f0;margin-bottom:var(--sp-5);">
            Report a Civic Issue
          </h3>
          <form id="issueForm" onsubmit="handleIssueSubmit(event)">
            <div class="form-group">
              <label class="form-label">Issue Title</label>
              <input type="text" class="form-input" id="issueTitle"
                     placeholder="e.g. Broken streetlight on Main Road"
                     required maxlength="100" />
            </div>
            <div class="form-group">
              <label class="form-label">Description</label>
              <textarea class="form-textarea" id="issueDescription"
                        placeholder="Describe the issue, location details, severity..."
                        required maxlength="1000"></textarea>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);">
              <div class="form-group">
                <label class="form-label">Latitude (optional)</label>
                <input type="number" step="any" class="form-input" id="issueLat"
                       placeholder="22.5726" />
              </div>
              <div class="form-group">
                <label class="form-label">Longitude (optional)</label>
                <input type="number" step="any" class="form-input" id="issueLng"
                       placeholder="88.3639" />
              </div>
            </div>
            <button class="btn btn-ghost btn-sm mb-4" type="button" onclick="autoDetectLocation()">
              📍 Auto-detect my location
            </button>
            <div id="issueError" class="form-error" style="margin-bottom:12px;"></div>
            <button type="submit" class="btn btn-primary" style="width:100%;" id="issueSubmitBtn">
              Submit Report
            </button>
          </form>
        </div>
      </div>

      <!-- Issues Layout: Map + List -->
      <div class="issues-layout">
        <div class="issues-map" id="issuesMap">
          <div style="text-align:center;padding:var(--sp-6);">
            <div style="font-size:36px;margin-bottom:var(--sp-3);">🗺️</div>
            <p style="font-size:12px;">Map view available with Google Maps API key</p>
          </div>
        </div>
        <div class="issues-list" id="issuesList">
          <div class="skeleton skeleton-card"></div>
          <div class="skeleton skeleton-card"></div>
        </div>
      </div>
    </div>
  `;

  // Start listening for issues
  subscribeIssues();
}

/* ── Toggle issue form visibility ── */
function toggleIssueForm() {
  if (!requireAuth()) return;

  const container = document.getElementById('issueFormContainer');
  const btn = document.getElementById('issueFormToggle');

  if (container.classList.contains('hidden')) {
    container.classList.remove('hidden');
    btn.textContent = '✕ Cancel';
    btn.classList.remove('btn-primary');
    btn.classList.add('btn-ghost');
  } else {
    container.classList.add('hidden');
    btn.textContent = '+ Report an Issue';
    btn.classList.remove('btn-ghost');
    btn.classList.add('btn-primary');
  }
}

/* ── Auto-detect user location ── */
function autoDetectLocation() {
  if (!navigator.geolocation) {
    showToast('Geolocation is not supported by your browser', 'error');
    return;
  }

  showToast('Getting your location...', 'info');
  navigator.geolocation.getCurrentPosition(
    (position) => {
      document.getElementById('issueLat').value = position.coords.latitude.toFixed(6);
      document.getElementById('issueLng').value = position.coords.longitude.toFixed(6);
      showToast('Location detected! 📍', 'success');
    },
    (error) => {
      showToast('Could not get your location. Please enter manually.', 'error');
    }
  );
}

/* ── Handle issue form submission ── */
async function handleIssueSubmit(e) {
  e.preventDefault();
  if (!requireAuth()) return;

  const title = document.getElementById('issueTitle').value.trim();
  const description = document.getElementById('issueDescription').value.trim();
  const lat = parseFloat(document.getElementById('issueLat').value) || null;
  const lng = parseFloat(document.getElementById('issueLng').value) || null;
  const errorEl = document.getElementById('issueError');
  const submitBtn = document.getElementById('issueSubmitBtn');

  if (!title || !description) {
    errorEl.textContent = 'Please fill in title and description.';
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    const issueData = {
      title,
      description,
      userId: currentUser.uid,
      userName: currentUser.displayName || 'Neighbour',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      status: 'open'
    };

    // Only add location if provided
    if (lat !== null && lng !== null) {
      issueData.location = { lat, lng };
    }

    await db.collection('civic_issues').add(issueData);

    showToast('Issue reported! Thanks for helping your community 🏘️', 'success');

    // Reset form and hide
    document.getElementById('issueForm').reset();
    toggleIssueForm();
  } catch (error) {
    console.error('Issue submit error:', error);
    errorEl.textContent = 'Failed to submit. Please try again.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Report';
  }
}

/* ── Subscribe to civic issues (real-time) ── */
function subscribeIssues() {
  if (issuesUnsubscribe) issuesUnsubscribe();

  issuesUnsubscribe = db.collection('civic_issues')
    .orderBy('createdAt', 'desc')
    .onSnapshot((snapshot) => {
      const issues = [];
      snapshot.forEach((doc) => {
        issues.push({ id: doc.id, ...doc.data() });
      });
      renderIssuesList(issues);
    }, (error) => {
      console.error('Issues listener error:', error);
    });
}

/* ── Render issues list ── */
function renderIssuesList(issues) {
  const list = document.getElementById('issuesList');
  if (!list) return;

  if (issues.length === 0) {
    list.innerHTML = `
      <div class="feed-empty" style="padding:var(--sp-8);">
        <div style="font-size:36px;margin-bottom:var(--sp-3);">✨</div>
        <h3 style="font-family:var(--font-heading);font-size:16px;color:var(--text-secondary);margin-bottom:var(--sp-2);">No issues reported</h3>
        <p style="font-size:12px;color:var(--muted);">Your neighbourhood looks great!</p>
      </div>
    `;
    return;
  }

  list.innerHTML = issues.map((issue, i) => {
    const timeAgo = issue.createdAt ? getTimeAgo(issue.createdAt.toDate()) : 'just now';
    const hasLocation = issue.location && issue.location.lat && issue.location.lng;

    return `
      <div class="issue-card fade-in stagger-${(i % 4) + 1}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:var(--sp-2);">
          <h4>${escapeHtml(issue.title)}</h4>
          <span class="badge ${issue.status === 'resolved' ? 'badge-resolved' : 'badge-open'}">
            ${issue.status === 'resolved' ? '✓ Fixed' : '● Open'}
          </span>
        </div>
        <p>${escapeHtml(issue.description)}</p>
        <div class="issue-card-meta">
          <span>By ${escapeHtml(issue.userName || 'Anonymous')}</span>
          <span>·</span>
          <span>${timeAgo}</span>
          ${hasLocation ? `<span>· 📍 ${issue.location.lat.toFixed(3)}, ${issue.location.lng.toFixed(3)}</span>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

/* ── Cleanup ── */
function cleanupIssues() {
  if (issuesUnsubscribe) {
    issuesUnsubscribe();
    issuesUnsubscribe = null;
  }
}
