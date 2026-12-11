/* cv-builder.js: CV Builder screen. Saves on this device and in your account, and can show the CV on your public page. */
(function () {
  const fields = [
    'name', 'title', 'email', 'phone', 'location',
    'summary', 'experience', 'education', 'skills', 'references'
  ];

  const $ = id => document.getElementById(id);

  function loadCV() {
    try {
      return JSON.parse(localStorage.getItem('myself.cv')) || {};
    } catch (_) {
      return {};
    }
  }

  function updatePreview() {
    $('cv-preview-name').textContent =
      $('cv-name').value.trim() || 'Your Name';

    $('cv-preview-title').textContent =
      $('cv-title').value.trim();

    $('cv-preview-contact').textContent = [
      $('cv-location').value.trim(),
      $('cv-email').value.trim(),
      $('cv-phone').value.trim()
    ].filter(Boolean).join(' • ');

    fields.forEach(function (name) {
      if (['name', 'title', 'email', 'phone', 'location'].includes(name)) return;
      $('cv-preview-' + name).textContent =
        $('cv-' + name).value.trim();
    });
  }

  function loadSavedCV() {
    const cv = loadCV();

    fields.forEach(function (name) {
      $('cv-' + name).value = cv[name] || '';
    });

    $('cv-public').checked = cv.public === true;
    updatePreview();
  }

  /* Used by the rest of the app: show a CV that came from your account, or clear the form on log out. */
  window.MySelfCV = {
    reload: loadSavedCV,
    set: function (cv) {
      if (!cv || $('cv-form').contains(document.activeElement)) return;
      try { localStorage.setItem('myself.cv', JSON.stringify(cv)); } catch (_) {}
      loadSavedCV();
    }
  };

  $('cv-form').addEventListener('input', updatePreview);

  $('cv-form').addEventListener('submit', async function (event) {
    event.preventDefault();

    const cv = {
      public: $('cv-public').checked
    };

    fields.forEach(function (name) {
      cv[name] = $('cv-' + name).value.trim();
    });

    try { localStorage.setItem('myself.cv', JSON.stringify(cv)); } catch (_) {}

    const cloud = window.MySelfCloud;
    if (cloud && cloud.user && cloud.saveProfile) {
      try {
        if (cloud.saveCV) await cloud.saveCV(cv);

        const profile = await cloud.getProfile(cloud.user.uid) || {};

        await cloud.saveProfile({
          ...profile,
          cv: cv.public ? cv : null,
          cvPublic: cv.public
        });

        $('cv-status').textContent = cv.public
          ? 'CV saved and shared publicly.'
          : 'CV saved privately.';
        return;
      } catch (_) {
        $('cv-status').textContent = 'CV saved on this device. It could not reach your account.';
        return;
      }
    }

    $('cv-status').textContent = 'CV saved on this device.';
  });

  $('cv-print').addEventListener('click', function () {
    window.print();
  });

  loadSavedCV();
})();
