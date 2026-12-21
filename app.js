/* Showcase interactions for KURO BUILDS */
(function () {
  'use strict';

  var activeCategory = 'ALL';
  var selectedProjectId = '';

  function $(id) {
    return document.getElementById(id);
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

  function buildGridSvg() {
    return (
      '<svg class="mission-grid-svg" viewBox="0 0 1200 720" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><pattern id="kuroGrid" width="80" height="80" patternUnits="userSpaceOnUse">' +
      '<path d="M 80 0 L 0 0 0 80" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>' +
      '</pattern></defs>' +
      '<rect width="1200" height="720" fill="url(#kuroGrid)"/>' +
      '<circle cx="920" cy="240" r="220" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>' +
      '<circle cx="920" cy="240" r="340" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1" stroke-dasharray="6 10"/>' +
      '</svg>'
    );
  }

  function renderMissionSection(project, isHero) {
    var section = document.createElement('section');
    section.className = 'mission-section ' + getThemeClass(project.theme) + (isHero ? ' is-hero' : '');
    section.setAttribute('data-project-id', project.id);

    var safeUrl = escapeHtml(project.url || '#');
    var ctaText = escapeHtml(project.ctaLabel || 'LAUNCH');
    var backdropInner = project.coverImage
      ? '<img class="mission-cover-img" src="' + escapeHtml(project.coverImage) + '" alt="' + escapeHtml(project.title) + '"><div class="mission-cover-scrim"></div>'
      : buildGridSvg();

    section.innerHTML =
      '<div class="mission-backdrop">' +
      backdropInner +
      '</div>' +
      '<div class="mission-content">' +
      '<span class="mission-kicker">' + escapeHtml(project.missionCode) + ' · ' + escapeHtml(project.category) + '</span>' +
      '<h1 class="mission-title">' + escapeHtml(project.title) + '</h1>' +
      '<p class="mission-summary">' + escapeHtml(project.summary) + '</p>' +
      '<div class="mission-actions">' +
      '<button class="btn-outline js-explore-btn" type="button" data-project-id="' + escapeHtml(project.id) + '">EXPLORE</button>' +
      (project.url ? '<a class="btn-outline" href="' + safeUrl + '" target="_blank" rel="noopener noreferrer">' + ctaText + '</a>' : '') +
      '</div>' +
      '</div>';

    return section;
  }

  function openDetailDrawer(projectId) {
    var projects = window.KuroStore.loadProjects();
    var target = projects.find(function (p) { return p.id === projectId; });
    if (!target) return;

    selectedProjectId = target.id;
    document.body.dataset.selectedProject = target.id;
    document.body.dataset.state = 'drawer-open';

    $('drawerCode').textContent = target.missionCode || 'MISSION';
    $('drawerTitle').textContent = target.title || '';
    $('drawerSummary').textContent = target.summary || '';
    $('drawerDescription').textContent = target.description || '';
    $('drawerDescription').classList.toggle('is-hidden', !target.description);
    $('drawerCategory').textContent = target.category || 'GENERAL';
    $('drawerStatus').textContent = target.status || 'ACTIVE';
    $('drawerUrlText').textContent = target.url || '-';

    var coverEl = $('drawerCover');
    if (target.coverImage) {
      coverEl.src = target.coverImage;
      coverEl.classList.remove('is-hidden');
    } else {
      coverEl.removeAttribute('src');
      coverEl.classList.add('is-hidden');
    }

    var specsEl = $('drawerSpecs');
    specsEl.innerHTML = '';
    (target.metrics || []).forEach(function (m) {
      var cell = document.createElement('div');
      cell.className = 'spec-cell';
      cell.innerHTML =
        '<span class="spec-label">' + escapeHtml(m.label) + '</span>' +
        '<span class="spec-value">' + escapeHtml(m.value) + '</span>';
      specsEl.appendChild(cell);
    });
    specsEl.classList.toggle('is-hidden', !(target.metrics && target.metrics.length));

    var tagsEl = $('drawerTags');
    tagsEl.innerHTML = '';
    (target.tags || []).forEach(function (t) {
      var chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.textContent = t;
      tagsEl.appendChild(chip);
    });
    tagsEl.classList.toggle('is-hidden', !(target.tags && target.tags.length));

    var extLink = $('drawerExternalLink');
    if (target.url) {
      extLink.href = target.url;
      extLink.textContent = target.ctaLabel || 'OPEN LINK';
      extLink.classList.remove('is-hidden');
    } else {
      extLink.href = '#';
      extLink.classList.add('is-hidden');
    }

    var repoLink = $('drawerRepoLink');
    if (target.repoUrl) {
      repoLink.href = target.repoUrl;
      repoLink.classList.remove('is-hidden');
    } else {
      repoLink.href = '#';
      repoLink.classList.add('is-hidden');
    }

    $('detailOverlay').classList.add('is-open');
  }

  function closeDetailDrawer() {
    selectedProjectId = '';
    document.body.dataset.selectedProject = '';
    document.body.dataset.state = 'ready';
    $('detailOverlay').classList.remove('is-open');
  }

  function renderFilterTabs(visibleProjects) {
    var categories = ['ALL'];
    visibleProjects.forEach(function (p) {
      var cat = String(p.category || 'GENERAL').toUpperCase();
      if (categories.indexOf(cat) === -1) categories.push(cat);
    });

    if (categories.indexOf(activeCategory) === -1) {
      activeCategory = 'ALL';
    }
    document.body.dataset.activeCategory = activeCategory;

    var tabsEl = $('filterTabs');
    tabsEl.innerHTML = '';
    categories.forEach(function (cat) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-btn' + (cat === activeCategory ? ' is-active' : '');
      btn.textContent = cat;
      btn.setAttribute('data-category', cat);
      btn.addEventListener('click', function () {
        activeCategory = cat;
        document.body.dataset.activeCategory = activeCategory;
        renderShowcase();
      });
      tabsEl.appendChild(btn);
    });
  }

  function renderShowcase() {
    var allProjects = window.KuroStore.loadProjects();
    var visibleProjects = allProjects.filter(function (p) { return p.visible !== false; });

    var heroContainer = $('heroContainer');
    var listContainer = $('missionList');
    heroContainer.innerHTML = '';
    listContainer.innerHTML = '';

    var heroProject = visibleProjects.find(function (p) { return p.featured; }) || visibleProjects[0] || null;
    if (heroProject) {
      heroContainer.appendChild(renderMissionSection(heroProject, true));
    }

    renderFilterTabs(visibleProjects);

    var filtered = visibleProjects.filter(function (p) {
      if (heroProject && p.id === heroProject.id && activeCategory === 'ALL') {
        return false;
      }
      if (activeCategory === 'ALL') return true;
      return String(p.category || 'GENERAL').toUpperCase() === activeCategory;
    });

    $('missionCount').textContent = visibleProjects.length + ' MISSIONS';

    if (filtered.length === 0 && !heroProject) {
      var empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML =
        '<h2>NO ACTIVE MISSIONS</h2>' +
        '<p>현재 공개된 프로젝트가 없습니다.</p>';
      listContainer.appendChild(empty);
    } else {
      filtered.forEach(function (proj) {
        listContainer.appendChild(renderMissionSection(proj, false));
      });
    }

    document.querySelectorAll('.js-explore-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openDetailDrawer(btn.getAttribute('data-project-id'));
      });
    });
  }

  function renderSiteInfo() {
    var info = window.KuroStore.loadSiteInfo();
    $('infoHeadline').textContent = info.headline;
    $('infoAbout').textContent = info.about;
    $('infoLocation').textContent = info.location;
    $('infoAvailability').textContent = info.availability;
    $('contactNote').textContent = info.contactNote;
    $('footerOrgName').textContent = info.orgName + ' © 2026';

    var gh = $('infoGithubLink');
    if (info.githubUrl) {
      gh.href = info.githubUrl;
      gh.classList.remove('is-hidden');
    } else {
      gh.classList.add('is-hidden');
    }

    var mail = $('infoMailLink');
    if (info.email) {
      mail.href = 'mailto:' + info.email;
      mail.classList.remove('is-hidden');
      $('copyEmailBtn').classList.remove('is-hidden');
    } else {
      mail.classList.add('is-hidden');
      $('copyEmailBtn').classList.add('is-hidden');
    }
  }

  function toggleHelpPopover(forceState) {
    var pop = $('helpPopover');
    var btn = $('helpToggleBtn');
    var next = typeof forceState === 'boolean' ? forceState : !pop.classList.contains('is-open');
    pop.classList.toggle('is-open', next);
    btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    document.body.dataset.helpOpen = next ? 'true' : 'false';
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderShowcase();
    renderSiteInfo();

    $('copyEmailBtn').addEventListener('click', function () {
      var info = window.KuroStore.loadSiteInfo();
      var feedback = $('copyFeedback');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(info.email).then(function () {
          feedback.textContent = '이메일 주소가 복사되었습니다: ' + info.email;
          feedback.className = 'feedback-msg is-success';
        }).catch(function () {
          feedback.textContent = '이메일: ' + info.email;
          feedback.className = 'feedback-msg is-success';
        });
      } else {
        feedback.textContent = '이메일: ' + info.email;
        feedback.className = 'feedback-msg is-success';
      }
    });

    $('contactForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var info = window.KuroStore.loadSiteInfo();
      var name = $('contactName').value.trim();
      var replyEmail = $('contactReplyEmail').value.trim();
      var msg = $('contactMessage').value.trim();
      var feedback = $('contactFeedback');

      var subject = encodeURIComponent('[' + info.orgName + '] Inquiry from ' + name);
      var body = encodeURIComponent('Name: ' + name + '\nEmail: ' + replyEmail + '\n\n' + msg);
      if (info.email) {
        window.location.href = 'mailto:' + info.email + '?subject=' + subject + '&body=' + body;
      }
      feedback.textContent = '메일 작성 창을 열었습니다. (수신: ' + (info.email || '-') + ')';
      feedback.className = 'feedback-msg is-success';
      document.body.dataset.lastAction = 'inquiry-prepared';
    });

    $('helpToggleBtn').addEventListener('click', function () {
      toggleHelpPopover();
    });
    $('helpCloseBtn').addEventListener('click', function () {
      toggleHelpPopover(false);
    });
    $('drawerCloseBtn').addEventListener('click', closeDetailDrawer);
    $('detailOverlay').addEventListener('click', function (e) {
      if (e.target === $('detailOverlay')) closeDetailDrawer();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (selectedProjectId) closeDetailDrawer();
        toggleHelpPopover(false);
      }
    });
  });
})();
