/* Shared project store and client-side admin auth for KURO BUILDS */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'kuro_builds_projects_v1';
  var SITE_INFO_KEY = 'kuro_builds_site_info_v1';
  var AUTH_SESSION_KEY = 'kuro_builds_admin_session_v1';
  var PASS_HASH_KEY = 'kuro_builds_admin_pass_v1';
  var DEFAULT_PASS = 'kuro2026';

  var DEFAULT_PROJECTS = [
    {
      id: 'proj-kuro-core',
      missionCode: 'MISSION 01',
      title: 'KURO AGENT CORE',
      category: 'AUTOMATION',
      status: 'ACTIVE',
      summary: '자율 코딩·브라우저·워크플로우를 통합 제어하는 멀티 에이전트 실행 엔진',
      description: '샌드박스 격리 환경에서 코드 작성, 브라우저 자동화, 분산 러너 검증을 오케스트레이션하는 핵심 실행 플랫폼입니다.',
      tags: ['Python', 'Playwright', 'bwrap', 'Multi-Agent'],
      metrics: [
        { label: 'RUNTIME', value: 'Python 3.12' },
        { label: 'ISOLATION', value: 'bwrap Sandbox' },
        { label: 'MODE', value: 'Autonomous' }
      ],
      url: 'https://github.com/wkdtjd0303-bit',
      repoUrl: 'https://github.com/wkdtjd0303-bit',
      ctaLabel: 'LAUNCH',
      coverImage: '',
      theme: 'orbital',
      featured: true,
      visible: true
    },
    {
      id: 'proj-builds-web',
      missionCode: 'MISSION 02',
      title: 'KURO BUILDS HUB',
      category: 'WEB',
      status: 'LAUNCHED',
      summary: '프로젝트 쇼케이스와 실시간 상태 관리를 위한 정적 웹 포털',
      description: 'GitHub Pages 기반의 초경량 정적 쇼케이스로, 전용 어드민 콘솔을 통해 프로젝트와 미션 정보를 즉시 갱신할 수 있습니다.',
      tags: ['HTML5', 'CSS3', 'Vanilla JS', 'GitHub Pages'],
      metrics: [
        { label: 'HOSTING', value: 'GitHub Pages' },
        { label: 'BUILD', value: 'Zero-Bundler' },
        { label: 'RESPONSE', value: '< 50ms' }
      ],
      url: 'https://wkdtjd0303-bit.github.io/KURO_BUILDS_WEBSITE/',
      repoUrl: 'https://github.com/wkdtjd0303-bit/KURO_BUILDS_WEBSITE',
      ctaLabel: 'VISIT',
      coverImage: '',
      theme: 'horizon',
      featured: false,
      visible: true
    },
    {
      id: 'proj-runner-grid',
      missionCode: 'MISSION 03',
      title: 'DISTRIBUTED RUNNER',
      category: 'INFRA',
      status: 'ACTIVE',
      summary: '원격 워커 노드에서 E2E 및 빌드 검증을 분산 실행하는 러너 허브',
      description: '등록된 원격 워커 노드의 상태를 감시하고 허용된 E2E·셀프체크 템플릿을 안전하게 분산 실행합니다.',
      tags: ['Distributed', 'E2E', 'CLI', 'Telemetry'],
      metrics: [
        { label: 'PROTOCOL', value: 'Runner Hub' },
        { label: 'CHECKS', value: 'Smoke E2E' },
        { label: 'STATUS', value: 'Online' }
      ],
      url: 'https://github.com/wkdtjd0303-bit',
      repoUrl: '',
      ctaLabel: 'EXPLORE',
      coverImage: '',
      theme: 'telemetry',
      featured: false,
      visible: true
    }
  ];

  function normalizeProject(item) {
    return {
      id: item.id || 'proj-' + Date.now(),
      missionCode: String(item.missionCode || 'MISSION').toUpperCase(),
      title: String(item.title || ''),
      category: String(item.category || 'GENERAL').toUpperCase(),
      status: String(item.status || 'ACTIVE').toUpperCase(),
      summary: String(item.summary || ''),
      description: String(item.description || ''),
      tags: Array.isArray(item.tags) ? item.tags : [],
      metrics: Array.isArray(item.metrics) ? item.metrics : [],
      url: String(item.url || ''),
      repoUrl: String(item.repoUrl || ''),
      ctaLabel: String(item.ctaLabel || 'LAUNCH').toUpperCase(),
      coverImage: String(item.coverImage || ''),
      theme: String(item.theme || 'orbital'),
      featured: Boolean(item.featured),
      visible: item.visible !== false
    };
  }

  function cloneDefaults() {
    return DEFAULT_PROJECTS.map(normalizeProject);
  }

  function loadProjects() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var initial = cloneDefaults();
        saveProjects(initial);
        return initial;
      }
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return cloneDefaults();
      }
      return parsed.map(normalizeProject);
    } catch (err) {
      return cloneDefaults();
    }
  }

  function saveProjects(projects) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects.map(normalizeProject)));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: '저장 용량을 초과했습니다. 이미지 크기를 줄여 주세요.' };
    }
  }

  function resetProjects() {
    var defaults = cloneDefaults();
    saveProjects(defaults);
    return defaults;
  }

  function simpleHash(text) {
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return 'h_' + (hash >>> 0).toString(16);
  }

  function getStoredPassHash() {
    try {
      var saved = global.localStorage.getItem(PASS_HASH_KEY);
      if (saved) return saved;
      var initial = simpleHash(DEFAULT_PASS);
      global.localStorage.setItem(PASS_HASH_KEY, initial);
      return initial;
    } catch (err) {
      return simpleHash(DEFAULT_PASS);
    }
  }

  function authenticateAdmin(password) {
    if (!password) return false;
    var ok = simpleHash(String(password)) === getStoredPassHash();
    if (ok) {
      try {
        global.localStorage.setItem(AUTH_SESSION_KEY, '1');
      } catch (err) {
        /* ignore */
      }
    }
    return ok;
  }

  function isAdminLoggedIn() {
    try {
      return global.localStorage.getItem(AUTH_SESSION_KEY) === '1';
    } catch (err) {
      return false;
    }
  }

  function logoutAdmin() {
    try {
      global.localStorage.removeItem(AUTH_SESSION_KEY);
    } catch (err) {
      /* ignore */
    }
  }

  function updateAdminPassword(currentPassword, newPassword) {
    if (!authenticateAdmin(currentPassword)) {
      return { ok: false, error: '현재 비밀번호가 일치하지 않습니다.' };
    }
    if (!newPassword || String(newPassword).length < 4) {
      return { ok: false, error: '새 비밀번호는 4자 이상이어야 합니다.' };
    }
    try {
      global.localStorage.setItem(PASS_HASH_KEY, simpleHash(String(newPassword)));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: '비밀번호 저장에 실패했습니다.' };
    }
  }

  var DEFAULT_SITE_INFO = {
    orgName: 'KURO BUILDS',
    headline: 'AUTONOMOUS ENGINEERING & WEB SYSTEMS',
    about: '실제 동작하는 소프트웨어, 자동화 엔진, 웹 프로덕트를 설계하고 구축하는 엔지니어링 스튜디오입니다.',
    email: 'wkdtjd0303-bit@users.noreply.github.com',
    githubUrl: 'https://github.com/wkdtjd0303-bit',
    location: 'SEOUL, SOUTH KOREA',
    availability: 'OPEN FOR COLLABORATION',
    contactNote: '프로젝트 협업 및 기술 문의는 이메일 또는 GitHub를 통해 연락해 주세요.'
  };

  function normalizeSiteInfo(info) {
    var src = info || {};
    return {
      orgName: String(src.orgName || DEFAULT_SITE_INFO.orgName),
      headline: String(src.headline || DEFAULT_SITE_INFO.headline),
      about: String(src.about || DEFAULT_SITE_INFO.about),
      email: String(src.email || DEFAULT_SITE_INFO.email),
      githubUrl: String(src.githubUrl || DEFAULT_SITE_INFO.githubUrl),
      location: String(src.location || DEFAULT_SITE_INFO.location),
      availability: String(src.availability || DEFAULT_SITE_INFO.availability),
      contactNote: String(src.contactNote || DEFAULT_SITE_INFO.contactNote)
    };
  }

  function loadSiteInfo() {
    try {
      var raw = global.localStorage.getItem(SITE_INFO_KEY);
      if (!raw) {
        var initial = normalizeSiteInfo(DEFAULT_SITE_INFO);
        saveSiteInfo(initial);
        return initial;
      }
      return normalizeSiteInfo(JSON.parse(raw));
    } catch (err) {
      return normalizeSiteInfo(DEFAULT_SITE_INFO);
    }
  }

  function saveSiteInfo(info) {
    try {
      global.localStorage.setItem(SITE_INFO_KEY, JSON.stringify(normalizeSiteInfo(info)));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: '사이트 정보 저장에 실패했습니다.' };
    }
  }

  function resetSiteInfo() {
    var defaults = normalizeSiteInfo(DEFAULT_SITE_INFO);
    saveSiteInfo(defaults);
    return defaults;
  }

  global.KuroStore = {
    STORAGE_KEY: STORAGE_KEY,
    SITE_INFO_KEY: SITE_INFO_KEY,
    DEFAULT_PASS: DEFAULT_PASS,
    normalizeProject: normalizeProject,
    loadProjects: loadProjects,
    saveProjects: saveProjects,
    resetProjects: resetProjects,
    loadSiteInfo: loadSiteInfo,
    saveSiteInfo: saveSiteInfo,
    resetSiteInfo: resetSiteInfo,
    authenticateAdmin: authenticateAdmin,
    isAdminLoggedIn: isAdminLoggedIn,
    logoutAdmin: logoutAdmin,
    updateAdminPassword: updateAdminPassword
  };
})(window);
