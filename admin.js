/* Admin login and rich project management console for KURO BUILDS */
(function () {
  'use strict';

  var currentCoverData = '';

  function $(id) {
    return document.getElementById(id);
  }

  function setFeedback(el, msg, isError) {
    el.textContent = msg || '';
    el.classList.remove('is-error', 'is-success');
    if (msg) {
      el.classList.add(isError ? 'is-error' : 'is-success');
    }
  }

  function escapeHtml(text) {
    return String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getThemeClass(theme) {
    if (theme === 'horizon') return 'theme-horizon';
    if (theme === 'telemetry') return 'theme-telemetry';
    return 'theme-orbital';
  }

  function updateCoverPreview(src) {
    currentCoverData = src || '';
    var thumb = $('coverPreviewImg');
    var clearBtn = $('clearCoverBtn');
    var liveImg = $('livePreviewImg');

    if (currentCoverData) {
      thumb.src = currentCoverData;
      thumb.classList.remove('is-hidden');
      clearBtn.classList.remove('is-hidden');
      liveImg.src = currentCoverData;
      liveImg.classList.remove('is-hidden');
    } else {
      thumb.removeAttribute('src');
      thumb.classList.add('is-hidden');
      clearBtn.classList.add('is-hidden');
      liveImg.removeAttribute('src');
      liveImg.classList.add('is-hidden');
    }
  }

  function updateLivePreview() {
    var card = $('livePreviewCard');
    card.className = 'live-preview-card ' + getThemeClass($('projTheme').value);

    var code = ($('projMissionCode').value || 'MISSION').trim().toUpperCase();
    var cat = ($('projCategory').value || 'CATEGORY').trim().toUpperCase();
    var status = ($('projStatus').value || 'ACTIVE').trim().toUpperCase();
    $('previewKicker').textContent = code + ' · ' + cat + ' · ' + status;
    $('previewTitle').textContent = ($('projTitle').value || 'PROJECT TITLE').trim();
    $('previewSummary').textContent = ($('projSummary').value || '프로젝트 요약이 여기에 실시간으로 표시됩니다.').trim();
    $('previewCta').textContent = ($('projCtaLabel').value || 'LAUNCH').trim().toUpperCase();
  }

  function compressImageFile(file, callback) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var maxW = 1280;
        var scale = img.width > maxW ? maxW / img.width : 1;
        var w = Math.round(img.width * scale);
        var h = Math.round(img.height * scale);
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        var dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (dataUrl.indexOf('data:image/webp') !== 0) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        callback(null, dataUrl);
      };
      img.onerror = function () {
        callback(new Error('이미지 파일을 읽을 수 없습니다.'));
      };
      img.src = ev.target.result;
    };
    reader.onerror = function () {
      callback(new Error('파일 로드에 실패했습니다.'));
    };
    reader.readAsDataURL(file);
  }

  function syncAuthView() {
    var loggedIn = window.KuroStore.isAdminLoggedIn();
    document.body.dataset.state = loggedIn ? 'authenticated' : 'locked';
    $('loginSection').classList.toggle('is-hidden', loggedIn);
    $('consoleSection').classList.toggle('is-hidden', !loggedIn);
    if (loggedIn) {
      renderProjectList();
      loadSiteInfoForm();
      updateLivePreview();
    }
  }

  function loadSiteInfoForm() {
    var info = window.KuroStore.loadSiteInfo();
    $('infoOrgNameInput').value = info.orgName || '';
    $('infoLocationInput').value = info.location || '';
    $('infoHeadlineInput').value = info.headline || '';
    $('infoAboutInput').value = info.about || '';
    $('infoEmailInput').value = info.email || '';
    $('infoAvailabilityInput').value = info.availability || '';
    $('infoGithubInput').value = info.githubUrl || '';
    $('infoContactNoteInput').value = info.contactNote || '';
  }

  function resetProjectForm() {
    $('editProjectId').value = '';
    $('formHeading').textContent = 'NEW PROJECT';
    $('projMissionCode').value = '';
    $('projStatus').value = 'ACTIVE';
    $('projTitle').value = '';
    $('projCategory').value = '';
    $('projCtaLabel').value = 'LAUNCH';
    $('projSummary').value = '';
    $('projDescription').value = '';
    $('projImageFile').value = '';
    $('projCoverImage').value = '';
    $('projTheme').value = 'orbital';
    $('projUrl').value = '';
    $('projRepoUrl').value = '';
    $('projTags').value = '';
    $('metricLabel1').value = '';
    $('metricValue1').value = '';
    $('metricLabel2').value = '';
    $('metricValue2').value = '';
    $('metricLabel3').value = '';
    $('metricValue3').value = '';
    $('projFeatured').checked = false;
    $('projVisible').checked = true;
    $('cancelEditBtn').classList.add('is-hidden');
    updateCoverPreview('');
    updateLivePreview();
  }

  function loadIntoForm(project) {
    $('editProjectId').value = project.id;
    $('formHeading').textContent = 'EDIT PROJECT';
    $('projMissionCode').value = project.missionCode || '';
    $('projStatus').value = project.status || 'ACTIVE';
    $('projTitle').value = project.title || '';
    $('projCategory').value = project.category || '';
    $('projCtaLabel').value = project.ctaLabel || 'LAUNCH';
    $('projSummary').value = project.summary || '';
    $('projDescription').value = project.description || '';
    $('projImageFile').value = '';
    $('projCoverImage').value = (project.coverImage && project.coverImage.indexOf('data:') !== 0) ? project.coverImage : '';
    $('projTheme').value = project.theme || 'orbital';
    $('projUrl').value = project.url || '';
    $('projRepoUrl').value = project.repoUrl || '';
    $('projTags').value = (project.tags || []).join(', ');

    var m = project.metrics || [];
    $('metricLabel1').value = m[0] ? m[0].label : '';
    $('metricValue1').value = m[0] ? m[0].value : '';
    $('metricLabel2').value = m[1] ? m[1].label : '';
    $('metricValue2').value = m[1] ? m[1].value : '';
    $('metricLabel3').value = m[2] ? m[2].label : '';
    $('metricValue3').value = m[2] ? m[2].value : '';

    $('projFeatured').checked = Boolean(project.featured);
    $('projVisible').checked = project.visible !== false;
    $('cancelEditBtn').classList.remove('is-hidden');

    updateCoverPreview(project.coverImage || '');
    updateLivePreview();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function moveProjectById(id, delta) {
    var projects = window.KuroStore.loadProjects();
    var idx = projects.findIndex(function (p) { return p.id === id; });
    var targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= projects.length) return;
    var temp = projects[idx];
    projects[idx] = projects[targetIdx];
    projects[targetIdx] = temp;
    window.KuroStore.saveProjects(projects);
    renderProjectList();
  }

  function duplicateProject(id) {
    var projects = window.KuroStore.loadProjects();
    var found = projects.find(function (p) { return p.id === id; });
    if (!found) return;
    var copy = Object.assign({}, found, {
      id: 'proj-' + Date.now(),
      title: found.title + ' COPY',
      featured: false
    });
    projects.push(copy);
    window.KuroStore.saveProjects(projects);
    renderProjectList();
    setFeedback($('formFeedback'), '프로젝트를 복제했습니다.', false);
  }

  function deleteProject(id) {
    var projects = window.KuroStore.loadProjects().filter(function (p) {
      return p.id !== id;
    });
    window.KuroStore.saveProjects(projects);
    if ($('editProjectId').value === id) {
      resetProjectForm();
    }
    renderProjectList();
  }

  function toggleVisibility(id) {
    var projects = window.KuroStore.loadProjects().map(function (p) {
      if (p.id === id) {
        p.visible = p.visible === false;
      }
      return p;
    });
    window.KuroStore.saveProjects(projects);
    renderProjectList();
  }

  function renderProjectList() {
    var allProjects = window.KuroStore.loadProjects();
    var query = ($('adminSearchInput').value || '').trim().toLowerCase();
    var statusFilter = $('adminStatusFilter').value || 'ALL';

    var filtered = allProjects.filter(function (p) {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (!query) return true;
      var hay = [p.missionCode, p.title, p.category, p.summary, (p.tags || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(query) !== -1;
    });

    $('adminProjectCount').textContent = String(allProjects.length);
    var listEl = $('adminProjectList');
    listEl.innerHTML = '';

    if (filtered.length === 0) {
      listEl.innerHTML = '<p style="color: var(--text-secondary);">조건에 맞는 프로젝트가 없습니다.</p>';
      return;
    }

    filtered.forEach(function (proj) {
      var row = document.createElement('div');
      row.className = 'project-row';
      row.setAttribute('data-project-id', proj.id);

      var badges = [proj.status || 'ACTIVE'];
      if (proj.featured) badges.push('HERO');
      if (proj.visible === false) badges.push('HIDDEN');
      if (proj.coverImage) badges.push('IMG');

      var thumbHtml = proj.coverImage
        ? '<img class="project-row-thumb" src="' + escapeHtml(proj.coverImage) + '" alt="' + escapeHtml(proj.title) + '">'
        : '';

      row.innerHTML =
        thumbHtml +
        '<div class="project-row-info">' +
        '<div class="project-row-code">' +
        escapeHtml(proj.missionCode) + ' · ' + escapeHtml(proj.category) + ' · ' + escapeHtml(badges.join(' / ')) +
        '</div>' +
        '<div class="project-row-title">' + escapeHtml(proj.title) + '</div>' +
        '<div class="project-row-desc">' + escapeHtml(proj.summary) + '</div>' +
        '</div>' +
        '<div class="project-row-actions">' +
        '<button class="btn-outline btn-sm js-up-btn" type="button" data-id="' + escapeHtml(proj.id) + '">UP</button>' +
        '<button class="btn-outline btn-sm js-down-btn" type="button" data-id="' + escapeHtml(proj.id) + '">DOWN</button>' +
        '<button class="btn-outline btn-sm js-vis-btn" type="button" data-id="' + escapeHtml(proj.id) + '">' +
        (proj.visible === false ? 'SHOW' : 'HIDE') +
        '</button>' +
        '<button class="btn-outline btn-sm js-copy-btn" type="button" data-id="' + escapeHtml(proj.id) + '">COPY</button>' +
        '<button class="btn-outline btn-sm js-edit-btn" type="button" data-id="' + escapeHtml(proj.id) + '">EDIT</button>' +
        '<button class="btn-outline btn-sm js-del-btn" type="button" data-id="' + escapeHtml(proj.id) + '">DELETE</button>' +
        '</div>';

      listEl.appendChild(row);
    });

    listEl.querySelectorAll('.js-up-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { moveProjectById(btn.getAttribute('data-id'), -1); });
    });
    listEl.querySelectorAll('.js-down-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { moveProjectById(btn.getAttribute('data-id'), 1); });
    });
    listEl.querySelectorAll('.js-vis-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { toggleVisibility(btn.getAttribute('data-id')); });
    });
    listEl.querySelectorAll('.js-copy-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { duplicateProject(btn.getAttribute('data-id')); });
    });
    listEl.querySelectorAll('.js-edit-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var found = window.KuroStore.loadProjects().find(function (p) { return p.id === id; });
        if (found) loadIntoForm(found);
      });
    });
    listEl.querySelectorAll('.js-del-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { deleteProject(btn.getAttribute('data-id')); });
    });
  }

  function toggleHelp(forceState) {
    var pop = $('adminHelpPopover');
    var btn = $('adminHelpBtn');
    var next = typeof forceState === 'boolean' ? forceState : !pop.classList.contains('is-open');
    pop.classList.toggle('is-open', next);
    btn.setAttribute('aria-expanded', next ? 'true' : 'false');
  }

  function collectMetrics() {
    var list = [];
    for (var i = 1; i <= 3; i++) {
      var label = $('metricLabel' + i).value.trim();
      var val = $('metricValue' + i).value.trim();
      if (label && val) {
        list.push({ label: label.toUpperCase(), value: val });
      }
    }
    return list;
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncAuthView();

    $('adminHelpBtn').addEventListener('click', function () { toggleHelp(); });
    $('adminHelpCloseBtn').addEventListener('click', function () { toggleHelp(false); });

    $('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.KuroStore.authenticateAdmin($('adminPassword').value)) {
        $('adminPassword').value = '';
        setFeedback($('loginFeedback'), '', false);
        syncAuthView();
      } else {
        setFeedback($('loginFeedback'), '비밀번호가 올바르지 않습니다. (? 도움말 확인)', true);
      }
    });

    $('logoutBtn').addEventListener('click', function () {
      window.KuroStore.logoutAdmin();
      resetProjectForm();
      syncAuthView();
    });

    $('resetDefaultsBtn').addEventListener('click', function () {
      window.KuroStore.resetProjects();
      resetProjectForm();
      renderProjectList();
      setFeedback($('formFeedback'), '기본 프로젝트 목록으로 초기화했습니다.', false);
    });

    $('exportJsonBtn').addEventListener('click', function () {
      var data = JSON.stringify(window.KuroStore.loadProjects(), null, 2);
      var blob = new Blob([data], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'kuro-projects.json';
      a.click();
      URL.revokeObjectURL(url);
      setFeedback($('formFeedback'), 'kuro-projects.json 파일을 내보냈습니다.', false);
    });

    $('importJsonTriggerBtn').addEventListener('click', function () {
      $('importJsonInput').click();
    });

    $('importJsonInput').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          var parsed = JSON.parse(ev.target.result);
          if (!Array.isArray(parsed)) throw new Error('배열 형식이 아닙니다.');
          var res = window.KuroStore.saveProjects(parsed);
          if (!res.ok) throw new Error(res.error);
          renderProjectList();
          setFeedback($('formFeedback'), 'JSON 데이터를 가져왔습니다.', false);
        } catch (err) {
          setFeedback($('formFeedback'), 'JSON 가져오기 실패: ' + err.message, true);
        }
        $('importJsonInput').value = '';
      };
      reader.readAsText(file);
    });

    $('projImageFile').addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      compressImageFile(file, function (err, dataUrl) {
        if (err) {
          setFeedback($('formFeedback'), err.message, true);
          return;
        }
        $('projCoverImage').value = '';
        updateCoverPreview(dataUrl);
        setFeedback($('formFeedback'), '이미지가 압축되어 준비되었습니다. SAVE PROJECT를 눌러 저장하세요.', false);
      });
    });

    $('projCoverImage').addEventListener('input', function () {
      var val = $('projCoverImage').value.trim();
      updateCoverPreview(val);
    });

    $('clearCoverBtn').addEventListener('click', function () {
      $('projImageFile').value = '';
      $('projCoverImage').value = '';
      updateCoverPreview('');
    });

    ['projMissionCode', 'projStatus', 'projTitle', 'projCategory', 'projCtaLabel', 'projSummary', 'projTheme'].forEach(function (id) {
      $(id).addEventListener('input', updateLivePreview);
      $(id).addEventListener('change', updateLivePreview);
    });

    $('adminSearchInput').addEventListener('input', renderProjectList);
    $('adminStatusFilter').addEventListener('change', renderProjectList);

    $('cancelEditBtn').addEventListener('click', function () {
      resetProjectForm();
      setFeedback($('formFeedback'), '', false);
    });

    $('projectForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var projects = window.KuroStore.loadProjects();
      var editId = $('editProjectId').value.trim();
      var isFeatured = $('projFeatured').checked;
      var tags = $('projTags').value
        .split(',')
        .map(function (t) { return t.trim(); })
        .filter(Boolean);

      var payload = window.KuroStore.normalizeProject({
        id: editId || 'proj-' + Date.now(),
        missionCode: $('projMissionCode').value.trim(),
        status: $('projStatus').value,
        title: $('projTitle').value.trim(),
        category: $('projCategory').value.trim(),
        ctaLabel: $('projCtaLabel').value.trim() || 'LAUNCH',
        summary: $('projSummary').value.trim(),
        description: $('projDescription').value.trim(),
        coverImage: currentCoverData || $('projCoverImage').value.trim(),
        theme: $('projTheme').value,
        url: $('projUrl').value.trim(),
        repoUrl: $('projRepoUrl').value.trim(),
        tags: tags,
        metrics: collectMetrics(),
        featured: isFeatured,
        visible: $('projVisible').checked
      });

      if (isFeatured) {
        projects = projects.map(function (p) {
          p.featured = false;
          return p;
        });
      }

      if (editId) {
        projects = projects.map(function (p) {
          return p.id === editId ? payload : p;
        });
      } else {
        projects.push(payload);
      }

      var saved = window.KuroStore.saveProjects(projects);
      if (!saved.ok) {
        setFeedback($('formFeedback'), saved.error, true);
        return;
      }

      resetProjectForm();
      renderProjectList();
      setFeedback($('formFeedback'), '프로젝트가 저장되었습니다.', false);
    });

    $('passwordForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var result = window.KuroStore.updateAdminPassword(
        $('currentPassInput').value,
        $('newPassInput').value
      );
      if (result.ok) {
        $('currentPassInput').value = '';
        $('newPassInput').value = '';
        setFeedback($('passFeedback'), '비밀번호가 변경되었습니다.', false);
      } else {
        setFeedback($('passFeedback'), result.error, true);
      }
    });

    $('siteInfoForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var res = window.KuroStore.saveSiteInfo({
        orgName: $('infoOrgNameInput').value.trim(),
        location: $('infoLocationInput').value.trim(),
        headline: $('infoHeadlineInput').value.trim(),
        about: $('infoAboutInput').value.trim(),
        email: $('infoEmailInput').value.trim(),
        availability: $('infoAvailabilityInput').value.trim(),
        githubUrl: $('infoGithubInput').value.trim(),
        contactNote: $('infoContactNoteInput').value.trim()
      });
      if (res.ok) {
        setFeedback($('siteInfoFeedback'), '사이트 정보 및 연락처가 저장되었습니다.', false);
      } else {
        setFeedback($('siteInfoFeedback'), res.error, true);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') toggleHelp(false);
    });
  });
})();
