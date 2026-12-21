/* Admin login and project management console for KURO BUILDS */
(function () {
  'use strict';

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

  function syncAuthView() {
    var loggedIn = window.KuroStore.isAdminLoggedIn();
    document.body.dataset.state = loggedIn ? 'authenticated' : 'locked';
    $('loginSection').classList.toggle('is-hidden', loggedIn);
    $('consoleSection').classList.toggle('is-hidden', !loggedIn);
    if (loggedIn) {
      renderProjectList();
    }
  }

  function resetProjectForm() {
    $('editProjectId').value = '';
    $('formHeading').textContent = 'NEW PROJECT';
    $('projMissionCode').value = '';
    $('projTitle').value = '';
    $('projCategory').value = '';
    $('projSummary').value = '';
    $('projUrl').value = '';
    $('projTheme').value = 'orbital';
    $('projFeatured').checked = false;
    $('projVisible').checked = true;
    $('cancelEditBtn').classList.add('is-hidden');
  }

  function loadIntoForm(project) {
    $('editProjectId').value = project.id;
    $('formHeading').textContent = 'EDIT PROJECT';
    $('projMissionCode').value = project.missionCode || '';
    $('projTitle').value = project.title || '';
    $('projCategory').value = project.category || '';
    $('projSummary').value = project.summary || '';
    $('projUrl').value = project.url || '';
    $('projTheme').value = project.theme || 'orbital';
    $('projFeatured').checked = Boolean(project.featured);
    $('projVisible').checked = project.visible !== false;
    $('cancelEditBtn').classList.remove('is-hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function moveProject(index, delta) {
    var projects = window.KuroStore.loadProjects();
    var targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= projects.length) return;
    var temp = projects[index];
    projects[index] = projects[targetIndex];
    projects[targetIndex] = temp;
    window.KuroStore.saveProjects(projects);
    renderProjectList();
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
    var projects = window.KuroStore.loadProjects();
    $('adminProjectCount').textContent = String(projects.length);
    var listEl = $('adminProjectList');
    listEl.innerHTML = '';

    if (projects.length === 0) {
      listEl.innerHTML = '<p style="color: var(--text-secondary);">등록된 프로젝트가 없습니다.</p>';
      return;
    }

    projects.forEach(function (proj, idx) {
      var row = document.createElement('div');
      row.className = 'project-row';
      row.setAttribute('data-project-id', proj.id);

      var badges = [];
      if (proj.featured) badges.push('HERO');
      if (proj.visible === false) badges.push('HIDDEN');

      row.innerHTML =
        '<div class="project-row-info">' +
        '<div class="project-row-code">' +
        escapeHtml(proj.missionCode) + ' · ' + escapeHtml(proj.category) +
        (badges.length ? ' · ' + badges.join(' / ') : '') +
        '</div>' +
        '<div class="project-row-title">' + escapeHtml(proj.title) + '</div>' +
        '<div class="project-row-desc">' + escapeHtml(proj.summary) + '</div>' +
        '</div>' +
        '<div class="project-row-actions">' +
        '<button class="btn-outline btn-sm js-up-btn" type="button" data-idx="' + idx + '">UP</button>' +
        '<button class="btn-outline btn-sm js-down-btn" type="button" data-idx="' + idx + '">DOWN</button>' +
        '<button class="btn-outline btn-sm js-vis-btn" type="button" data-id="' + escapeHtml(proj.id) + '">' +
        (proj.visible === false ? 'SHOW' : 'HIDE') +
        '</button>' +
        '<button class="btn-outline btn-sm js-edit-btn" type="button" data-id="' + escapeHtml(proj.id) + '">EDIT</button>' +
        '<button class="btn-outline btn-sm js-del-btn" type="button" data-id="' + escapeHtml(proj.id) + '">DELETE</button>' +
        '</div>';

      listEl.appendChild(row);
    });

    listEl.querySelectorAll('.js-up-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        moveProject(Number(btn.getAttribute('data-idx')), -1);
      });
    });
    listEl.querySelectorAll('.js-down-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        moveProject(Number(btn.getAttribute('data-idx')), 1);
      });
    });
    listEl.querySelectorAll('.js-vis-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleVisibility(btn.getAttribute('data-id'));
      });
    });
    listEl.querySelectorAll('.js-edit-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var found = window.KuroStore.loadProjects().find(function (p) { return p.id === id; });
        if (found) loadIntoForm(found);
      });
    });
    listEl.querySelectorAll('.js-del-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        deleteProject(btn.getAttribute('data-id'));
      });
    });
  }

  function toggleHelp(forceState) {
    var pop = $('adminHelpPopover');
    var btn = $('adminHelpBtn');
    var next = typeof forceState === 'boolean' ? forceState : !pop.classList.contains('is-open');
    pop.classList.toggle('is-open', next);
    btn.setAttribute('aria-expanded', next ? 'true' : 'false');
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncAuthView();

    $('adminHelpBtn').addEventListener('click', function () {
      toggleHelp();
    });
    $('adminHelpCloseBtn').addEventListener('click', function () {
      toggleHelp(false);
    });

    $('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var pass = $('adminPassword').value;
      if (window.KuroStore.authenticateAdmin(pass)) {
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

    $('cancelEditBtn').addEventListener('click', function () {
      resetProjectForm();
      setFeedback($('formFeedback'), '', false);
    });

    $('projectForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var projects = window.KuroStore.loadProjects();
      var editId = $('editProjectId').value.trim();
      var isFeatured = $('projFeatured').checked;

      var payload = {
        id: editId || 'proj-' + Date.now(),
        missionCode: $('projMissionCode').value.trim().toUpperCase(),
        title: $('projTitle').value.trim(),
        category: $('projCategory').value.trim().toUpperCase(),
        summary: $('projSummary').value.trim(),
        url: $('projUrl').value.trim(),
        theme: $('projTheme').value,
        featured: isFeatured,
        visible: $('projVisible').checked
      };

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

      window.KuroStore.saveProjects(projects);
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

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') toggleHelp(false);
    });
  });
})();
