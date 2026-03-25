/* ══════════════════════════════════════════════════════════
   Badge System Module
   ══════════════════════════════════════════════════════════
   Handles: Checking and awarding badges based on user activity.
   Currently awards "Helper" badge after 3+ resolved posts.
   ══════════════════════════════════════════════════════════ */

// ── Badge definitions ──
const BADGE_DEFINITIONS = {
  helper: {
    name: 'Helper',
    description: 'Resolved 3+ community requests',
    icon: '🏅',
    threshold: 3,
    field: 'helpCount'
  },
  superhelper: {
    name: 'Super Helper',
    description: 'Resolved 10+ community requests',
    icon: '🌟',
    threshold: 10,
    field: 'helpCount'
  },
  pioneer: {
    name: 'Pioneer',
    description: 'One of the first community members',
    icon: '🚀',
    threshold: 0,
    field: 'special'
  }
};

/* ── Check user activity and award badges ── */
async function checkAndAwardBadges(userId) {
  try {
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) return;

    const userData = userDoc.data();
    const currentBadges = userData.badges || [];
    const helpCount = userData.helpCount || 0;
    const newBadges = [...currentBadges];
    let updated = false;

    // Check Helper badge
    if (helpCount >= BADGE_DEFINITIONS.helper.threshold && !currentBadges.includes('Helper')) {
      newBadges.push('Helper');
      updated = true;
      showToast('🏅 You earned the "Helper" badge! Keep it up!', 'success');
    }

    // Check Super Helper badge
    if (helpCount >= BADGE_DEFINITIONS.superhelper.threshold && !currentBadges.includes('Super Helper')) {
      newBadges.push('Super Helper');
      updated = true;
      showToast('🌟 You earned the "Super Helper" badge! Amazing!', 'success');
    }

    // Update Firestore if badges changed
    if (updated) {
      await userRef.update({ badges: newBadges });
    }
  } catch (error) {
    console.error('Badge check error:', error);
  }
}

/* ── Get badge icon by name ── */
function getBadgeIcon(badgeName) {
  for (const key in BADGE_DEFINITIONS) {
    if (BADGE_DEFINITIONS[key].name === badgeName) {
      return BADGE_DEFINITIONS[key].icon;
    }
  }
  return '🏅';
}
