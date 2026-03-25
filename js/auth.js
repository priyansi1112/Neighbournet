/* ══════════════════════════════════════════════════════════
   Authentication Module
   ══════════════════════════════════════════════════════════
   Handles: Google Sign-In, Email/Password auth, auth state,
   login/signup modal rendering, and navbar UI updates.
   ══════════════════════════════════════════════════════════ */

// ── Current user state ──
let currentUser = null;

/* ── Listen for auth state changes ── */
function initAuth() {
  auth.onAuthStateChanged(async (user) => {
    currentUser = user;
    updateNavAuth();

    if (user) {
      // Create or update user document in Firestore
      const userRef = db.collection('users').doc(user.uid);
      const doc = await userRef.get();
      if (!doc.exists) {
        await userRef.set({
          displayName: user.displayName || 'Neighbour',
          email: user.email,
          photoURL: user.photoURL || null,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          helpCount: 0,
          badges: []
        });
      }
    }
  });
}

/* ── Update navbar based on auth state ── */
function updateNavAuth() {
  const navAuth = document.getElementById('navAuth');
  if (!navAuth) return;

  if (currentUser) {
    const initial = (currentUser.displayName || currentUser.email || 'U')[0].toUpperCase();
    navAuth.innerHTML = `
      <a class="nav-link" data-route="/profile" onclick="navigateTo('/profile')">Profile</a>
      <div class="nav-avatar" onclick="navigateTo('/profile')" title="${currentUser.displayName || 'Profile'}">
        ${currentUser.photoURL
          ? `<img src="${currentUser.photoURL}" alt="avatar" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`
          : initial
        }
      </div>
      <button class="btn btn-ghost btn-sm" onclick="logoutUser()">Logout</button>
    `;
  } else {
    navAuth.innerHTML = `
      <button class="btn btn-primary btn-sm" onclick="openAuthModal('login')">Sign In</button>
    `;
  }
}

/* ── Open auth modal ── */
function openAuthModal(mode = 'login') {
  const overlay = document.getElementById('authModal');
  const content = document.getElementById('authModalContent');

  if (mode === 'login') {
    content.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Welcome <em>back</em></h2>
        <div class="modal-close" onclick="closeAuthModal()">✕</div>
      </div>

      <button class="btn btn-ghost" style="width:100%;margin-bottom:16px;" onclick="loginWithGoogle()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
        Continue with Google
      </button>

      <div class="modal-divider">or</div>

      <form onsubmit="handleEmailLogin(event)">
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" class="form-input" id="loginEmail" placeholder="you@example.com" required />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input type="password" class="form-input" id="loginPassword" placeholder="••••••••" required minlength="6" />
        </div>
        <div id="loginError" class="form-error" style="margin-bottom:12px;"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Sign In</button>
      </form>

      <p style="text-align:center;margin-top:20px;font-size:12px;color:var(--muted);">
        Don't have an account?
        <a style="color:var(--accent);cursor:pointer;" onclick="openAuthModal('signup')">Sign up</a>
      </p>
    `;
  } else {
    content.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">Join <em>us</em></h2>
        <div class="modal-close" onclick="closeAuthModal()">✕</div>
      </div>

      <button class="btn btn-ghost" style="width:100%;margin-bottom:16px;" onclick="loginWithGoogle()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
        Continue with Google
      </button>

      <div class="modal-divider">or</div>

      <form onsubmit="handleEmailSignup(event)">
        <div class="form-group">
          <label class="form-label">Display Name</label>
          <input type="text" class="form-input" id="signupName" placeholder="Your name" required />
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" class="form-input" id="signupEmail" placeholder="you@example.com" required />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input type="password" class="form-input" id="signupPassword" placeholder="Min 6 characters" required minlength="6" />
        </div>
        <div id="signupError" class="form-error" style="margin-bottom:12px;"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Create Account</button>
      </form>

      <p style="text-align:center;margin-top:20px;font-size:12px;color:var(--muted);">
        Already have an account?
        <a style="color:var(--accent);cursor:pointer;" onclick="openAuthModal('login')">Sign in</a>
      </p>
    `;
  }

  overlay.classList.add('open');
}

/* ── Close auth modal ── */
function closeAuthModal() {
  document.getElementById('authModal').classList.remove('open');
}

// Close modal on overlay click
document.getElementById('authModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeAuthModal();
});

/* ── Google Sign-In ── */
async function loginWithGoogle() {
  try {
    const provider = new firebase.auth.GoogleAuthProvider();
    await auth.signInWithPopup(provider);
    closeAuthModal();
    showToast('Welcome to NeighbourNet!', 'success');
  } catch (error) {
    console.error('Google login error:', error);
    showToast(error.message, 'error');
  }
}

/* ── Email/Password Login ── */
async function handleEmailLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');

  try {
    errorEl.textContent = '';
    await auth.signInWithEmailAndPassword(email, password);
    closeAuthModal();
    showToast('Welcome back!', 'success');
  } catch (error) {
    errorEl.textContent = friendlyError(error.code);
  }
}

/* ── Email/Password Sign Up ── */
async function handleEmailSignup(e) {
  e.preventDefault();
  const name = document.getElementById('signupName').value;
  const email = document.getElementById('signupEmail').value;
  const password = document.getElementById('signupPassword').value;
  const errorEl = document.getElementById('signupError');

  try {
    errorEl.textContent = '';
    const cred = await auth.createUserWithEmailAndPassword(email, password);
    // Set display name
    await cred.user.updateProfile({ displayName: name });
    closeAuthModal();
    showToast('Account created! Welcome aboard 🎉', 'success');
  } catch (error) {
    errorEl.textContent = friendlyError(error.code);
  }
}

/* ── Logout ── */
async function logoutUser() {
  try {
    await auth.signOut();
    navigateTo('/');
    showToast('Signed out successfully', 'info');
  } catch (error) {
    showToast('Error signing out', 'error');
  }
}

/* ── Friendly error messages ── */
function friendlyError(code) {
  const map = {
    'auth/email-already-in-use': 'This email is already registered. Try signing in.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment.',
    'auth/invalid-credential': 'Invalid credentials. Please check and try again.',
  };
  return map[code] || 'Something went wrong. Please try again.';
}

/* ── Auth guard: returns true if user is logged in, otherwise opens modal ── */
function requireAuth() {
  if (!currentUser) {
    openAuthModal('login');
    return false;
  }
  return true;
}
