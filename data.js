/* Shared project store and client-side admin auth for KURO BUILDS */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'kuro_builds_projects_v1';
  var AUTH_SESSION_KEY = 'kuro_builds_admin_session_v1';
  var PASS_HASH_KEY = 'kuro_builds_admin_pass_v1';
  var DEFAULT_PASS = 'kuro2026';

  var DEFAULT_PROJECTS = [
    {
      id: 'proj-kuro-core',
      missionCode: 'MISSION 01',
      title: 'KURO AGENT CORE',
      category: 'AUTOMATION',
      summary: '자율 코딩·브라우저·워크플로우를 통합 제어하는 멀티 에이전트 실행 엔진',
      url: 'https://github.com/wkdtjd0303-bit',
      theme: 'orbital',
      featured: true,
      visible: true
    },
    {
      id: 'proj-builds-web',
      missionCode: 'MISSION 02',
      title: 'KURO BUILDS HUB',
      category: 'WEB',
      summary: '프로젝트 쇼케이스와 실시간 상태 관리를 위한 정적 웹 포털',
      url: 'https://wkdtjd0303-bit.github.io/KURO_BUILDS_WEBSITE/',
      theme: 'horizon',
      featured: false,
      visible: true
    },
    {
      id: 'proj-runner-grid',
      missionCode: 'MISSION 03',
      title: 'DISTRIBUTED RUNNER',
      category: 'INFRA',
      summary: '원격 워커 노드에서 E2E 및 빌드 검증을 분산 실행하는 러너 허브',
      url: 'https://github.com/wkdtjd0303-bit',
      theme: 'telemetry',
      featured: false,
      visible: true
    }
  ];

  function cloneDefaults() {
    return DEFAULT_PROJECTS.map(function (item) {
      return Object.assign({}, item);
    });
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
      return parsed;
    } catch (err) {
      return cloneDefaults();
    }
  }

  function saveProjects(projects) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
      return true;
    } catch (err) {
      return false;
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
        /* ignore storage error */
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

  global.KuroStore = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_PASS: DEFAULT_PASS,
    loadProjects: loadProjects,
    saveProjects: saveProjects,
    resetProjects: resetProjects,
    authenticateAdmin: authenticateAdmin,
    isAdminLoggedIn: isAdminLoggedIn,
    logoutAdmin: logoutAdmin,
    updateAdminPassword: updateAdminPassword
  };
})(window);
