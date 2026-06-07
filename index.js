/* ============================================
   Student Grade Tracker — Application Logic
   ============================================ */
(function () {
  'use strict';

  // --- DOM References ---
  const form = document.getElementById('courseForm');
  const courseNameInput = document.getElementById('courseName');
  const courseScoreInput = document.getElementById('courseScore');
  const courseNameError = document.getElementById('courseNameError');
  const scoreError = document.getElementById('scoreError');
  const courseList = document.getElementById('courseList');
  const emptyState = document.getElementById('emptyState');
  const averageDisplay = document.getElementById('averageDisplay');
  const statusText = document.getElementById('statusText');
  const statusBadge = document.getElementById('statusBadge');
  const courseCount = document.getElementById('courseCount');
  const themeToggle = document.getElementById('themeToggle');

  const STORAGE_KEY = 'studentGradeTracker_courses';
  const THEME_KEY = 'sgt_theme';

  // --- State ---
  let courses = [];

  // --- Utility Functions ---
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getTimestamp() {
    return new Date().toISOString();
  }

  function sanitize(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // --- Validation ---
  function validateCourseName(name) {
    const trimmed = name.trim();
    if (!trimmed) {
      return { valid: false, message: 'Please enter a course name.' };
    }
    if (trimmed.length > 100) {
      return { valid: false, message: 'Course name must be under 100 characters.' };
    }
    return { valid: true, value: trimmed };
  }

  function validateScore(value) {
    const num = Number(value);
    if (value === '' || value === null || value === undefined) {
      return { valid: false, message: 'Please enter a score.' };
    }
    if (!Number.isFinite(num) || !Number.isInteger(num)) {
      return { valid: false, message: 'Score must be a whole number.' };
    }
    if (num < 0) {
      return { valid: false, message: 'Score cannot be negative.' };
    }
    if (num > 100) {
      return { valid: false, message: 'Score must be 100 or less.' };
    }
    return { valid: true, value: num };
  }

  function showValidationError(element, errorEl, message) {
    element.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
  }

  function clearValidationError(element, errorEl) {
    element.removeAttribute('aria-invalid');
    errorEl.textContent = '';
    errorEl.classList.add('hidden');
  }

  // --- Local Storage ---
  function saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(courses));
    } catch (e) {
      console.error('Failed to save to localStorage:', e);
    }
  }

  function loadFromStorage() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          courses = parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load from localStorage:', e);
      courses = [];
    }
  }

  // --- Performance Status ---
  function getPerformanceStatus(avg) {
    if (avg >= 80) return { label: 'Excellent', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', dot: 'text-emerald-500 dark:text-emerald-400' };
    if (avg >= 70) return { label: 'Very Good', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300', dot: 'text-blue-500 dark:text-blue-400' };
    if (avg >= 60) return { label: 'Good', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300', dot: 'text-amber-500 dark:text-amber-400' };
    if (avg >= 50) return { label: 'Fair', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300', dot: 'text-orange-500 dark:text-orange-400' };
    return { label: 'Needs Improvement', color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300', dot: 'text-red-500 dark:text-red-400' };
  }

  function getScoreColor(score) {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 70) return 'text-blue-600 dark:text-blue-400';
    if (score >= 60) return 'text-amber-600 dark:text-amber-400';
    if (score >= 50) return 'text-orange-600 dark:text-orange-400';
    return 'text-red-600 dark:text-red-400';
  }

  // --- Calculations ---
  function calculateAverage() {
    if (courses.length === 0) return 0;
    const sum = courses.reduce((acc, c) => acc + c.score, 0);
    return Math.round(sum / courses.length);
  }

  // --- Update UI ---
  function updatePerformanceStatus() {
    const avg = calculateAverage();
    averageDisplay.textContent = avg + '%';

    if (courses.length === 0) {
      statusBadge.className = 'status-badge inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300 self-start sm:self-center transition-colors duration-200';
      statusText.textContent = 'No grades yet';
      return;
    }

    const status = getPerformanceStatus(avg);
    statusBadge.className = `status-badge inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold ${status.color} self-start sm:self-center transition-colors duration-200`;
    statusBadge.querySelector('span[aria-hidden]').className = status.dot;
    statusText.textContent = status.label;
  }

  function updateCourseCount() {
    const count = courses.length;
    courseCount.textContent = count === 1 ? '1 course' : count + ' courses';
  }

  function toggleEmptyState() {
    if (courses.length === 0) {
      emptyState.classList.remove('hidden');
      courseList.classList.add('hidden');
    } else {
      emptyState.classList.add('hidden');
      courseList.classList.remove('hidden');
    }
  }

  // --- Render ---
  function renderCourses() {
    courseList.innerHTML = '';

    if (courses.length === 0) {
      toggleEmptyState();
      updatePerformanceStatus();
      updateCourseCount();
      return;
    }

    const fragment = document.createDocumentFragment();

    courses.forEach(function (course) {
      const li = document.createElement('li');
      li.className = 'course-item bg-white rounded-xl border border-slate-200 dark:bg-slate-800 dark:border-slate-700 px-4 py-3.5 flex items-center justify-between gap-3 shadow-sm transition-colors duration-200';
      li.dataset.id = course.id;
      li.style.animationDelay = '0ms';

      const scoreColor = getScoreColor(course.score);

      li.innerHTML =
        '<div class="flex-1 min-w-0">' +
          '<span class="block text-sm sm:text-base font-medium text-slate-800 dark:text-slate-100 truncate transition-colors duration-200">' + sanitize(course.course) + '</span>' +
        '</div>' +
        '<div class="flex items-center gap-3 flex-shrink-0">' +
          '<span class="text-sm sm:text-base font-bold ' + scoreColor + ' tabular-nums">' + course.score + '%</span>' +
          '<button type="button" class="btn-icon w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 focus:outline-none transition-colors duration-200" aria-label="Remove ' + sanitize(course.course) + '" data-id="' + course.id + '">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
              '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>' +
            '</svg>' +
          '</button>' +
        '</div>';

      fragment.appendChild(li);
    });

    courseList.appendChild(fragment);
    toggleEmptyState();
    updatePerformanceStatus();
    updateCourseCount();
  }

  // --- CRUD Operations ---
  function addCourse(name, score) {
    const course = {
      id: generateId(),
      course: name,
      score: score,
      createdAt: getTimestamp(),
    };
    courses.push(course);
    saveToStorage();
    renderCourses();
  }

  function removeCourse(id) {
    const elements = courseList.querySelectorAll('[data-id="' + id + '"]');
    if (elements.length > 0) {
      elements[0].classList.add('removing');
      setTimeout(function () {
        courses = courses.filter(function (c) { return c.id !== id; });
        saveToStorage();
        renderCourses();
      }, 280);
    } else {
      courses = courses.filter(function (c) { return c.id !== id; });
      saveToStorage();
      renderCourses();
    }
  }

  // --- Form Handler ---
  function handleSubmit(e) {
    e.preventDefault();

    const nameResult = validateCourseName(courseNameInput.value);
    if (!nameResult.valid) {
      showValidationError(courseNameInput, courseNameError, nameResult.message);
      courseNameInput.focus();
      return;
    }
    clearValidationError(courseNameInput, courseNameError);

    const scoreResult = validateScore(courseScoreInput.value);
    if (!scoreResult.valid) {
      showValidationError(courseScoreInput, scoreError, scoreResult.message);
      courseScoreInput.focus();
      return;
    }
    clearValidationError(courseScoreInput, scoreError);

    addCourse(nameResult.value, scoreResult.value);

    form.reset();
    courseNameInput.focus();
  }

  // --- Event Delegation for Delete Buttons ---
  function handleListClick(e) {
    var target = e.target.closest('button[data-id]');
    if (target) {
      removeCourse(target.dataset.id);
    }
  }

  // --- Keyboard Support for Course List ---
  function handleListKeydown(e) {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      var target = e.target.closest('li[data-id]');
      if (target && document.activeElement === target) {
        removeCourse(target.dataset.id);
      }
    }
  }

  // --- Real-time input clearing ---
  function setupInputClear() {
    courseNameInput.addEventListener('input', function () {
      if (courseNameInput.hasAttribute('aria-invalid')) {
        clearValidationError(courseNameInput, courseNameError);
      }
    });
    courseScoreInput.addEventListener('input', function () {
      if (courseScoreInput.hasAttribute('aria-invalid')) {
        clearValidationError(courseScoreInput, scoreError);
      }
    });
  }

  // --- Dark Mode Toggle ---
  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  }

  // --- Init ---
  function init() {
    loadFromStorage();
    renderCourses();

    form.addEventListener('submit', handleSubmit);
    courseList.addEventListener('click', handleListClick);
    courseList.addEventListener('keydown', handleListKeydown);

    themeToggle.addEventListener('click', toggleTheme);

    setupInputClear();

    courseNameInput.focus();
  }

  init();

})();
