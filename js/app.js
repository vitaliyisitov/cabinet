/**
 * Личный кабинет ученика — клиентское приложение
 * Данные в LocalStorage, без бэкенда.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'student_cabinet_data';
  const STATUSES = [
    { id: 'not_passed', label: 'Не пройдено', icon: '🔴' },
    { id: 'do_hw', label: 'Сделать ДЗ', icon: '🟡' },
    { id: 'in_progress', label: 'В работе', icon: '🔵' },
    { id: 'passed', label: 'Пройдено', icon: '✅' }
  ];

  // ——— Data layer ———
  function getData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function setData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function ensureData() {
    let data = getData();
    if (!data || !data.students) {
      data = getDemoData();
      setData(data);
    }
    if (!data.taskStatuses) data.taskStatuses = {};
    return data;
  }

  function getDemoData() {
    const subjectId = 's1';
    const taskIds = [];
    for (let i = 1; i <= 5; i++) {
      taskIds.push('t' + i);
    }
    return {
      students: [
        { id: 'st1', username: 'demo', subjectIds: [subjectId] }
      ],
      subjects: [
        {
          id: subjectId,
          name: 'Информатика (ЕГЭ)',
          examDate: '20.05.2025',
          format: 'Письменная работа, 27 заданий',
          structure: 'Часть 1: задания 1–23 (краткий ответ), Часть 2: задания 24–27 (развёрнутый)',
          importantPoints: 'Калькулятор не разрешён. Можно использовать черновик.'
        }
      ],
      tasks: [
        { id: 't1', subjectId: subjectId, number: 1, recordingUrl: 'https://example.com/1', homeworkUrl: '', materialsUrl: '', hintsUrl: '', extraTasksUrl: '' },
        { id: 't2', subjectId: subjectId, number: 2, recordingUrl: '', homeworkUrl: 'https://example.com/hw2', materialsUrl: '', hintsUrl: '', extraTasksUrl: '' },
        { id: 't3', subjectId: subjectId, number: 3, recordingUrl: '', homeworkUrl: '', materialsUrl: 'https://example.com/m3', hintsUrl: '', extraTasksUrl: '' },
        { id: 't4', subjectId: subjectId, number: 4, recordingUrl: '', homeworkUrl: '', materialsUrl: '', hintsUrl: 'https://example.com/h4', extraTasksUrl: '' },
        { id: 't5', subjectId: subjectId, number: 5, recordingUrl: '', homeworkUrl: '', materialsUrl: '', hintsUrl: '', extraTasksUrl: 'https://example.com/ex5' }
      ],
      announcements: [
        { id: 'a1', title: 'Добро пожаловать', content: 'Здесь будут общие объявления. Редактируйте их в админке.', createdAt: new Date().toISOString() }
      ],
      taskStatuses: {}
    };
  }

  function getStudentByUsername(username) {
    const data = ensureData();
    return (data.students || []).find(function (s) {
      return (s.username || '').toLowerCase() === (username || '').toLowerCase();
    });
  }

  function getSubjectsForStudent(student) {
    const data = getData();
    if (!data || !data.subjects || !student || !student.subjectIds) return [];
    return data.subjects.filter(function (s) {
      return student.subjectIds.indexOf(s.id) !== -1;
    });
  }

  function getTasksForSubject(subjectId) {
    const data = getData();
    if (!data || !data.tasks) return [];
    return data.tasks.filter(function (t) { return t.subjectId === subjectId; }).sort(function (a, b) { return a.number - b.number; });
  }

  function getTaskStatusKey(studentId, taskId) {
    return studentId + '_' + taskId;
  }

  function getTaskStatus(studentId, taskId) {
    const data = getData();
    const key = getTaskStatusKey(studentId, taskId);
    return (data && data.taskStatuses && data.taskStatuses[key]) || 'not_passed';
  }

  function setTaskStatus(studentId, taskId, status) {
    const data = ensureData();
    if (!data.taskStatuses) data.taskStatuses = {};
    data.taskStatuses[getTaskStatusKey(studentId, taskId)] = status;
    setData(data);
  }

  // ——— DOM ———
  function byId(id) {
    return document.getElementById(id);
  }

  function showScreen(screenId) {
    ['student-not-found', 'student-cabinet'].forEach(function (id) {
      byId(id).classList.toggle('hidden', id !== screenId);
    });
  }

  function showPage(pageId) {
    byId('page-main').classList.toggle('hidden', pageId !== 'page-main');
    byId('page-progress').classList.toggle('hidden', pageId !== 'page-progress');
    document.querySelectorAll('.nav__link').forEach(function (link) {
      link.classList.toggle('nav__link--active', link.getAttribute('data-page') === (pageId === 'page-main' ? 'main' : 'progress'));
    });
  }

  function renderExamCards(container, subjects) {
    if (!subjects.length) {
      container.innerHTML = '<p class="card__text">Нет назначенных предметов.</p>';
      return;
    }
    container.innerHTML = subjects.map(function (s) {
      return (
        '<div class="exam-card">' +
          '<h3 class="exam-card__title">' + escapeHtml(s.name) + '</h3>' +
          '<div class="exam-card__row"><span class="exam-card__label">Дата экзамена:</span> <span class="exam-card__value">' + escapeHtml(s.examDate || '—') + '</span></div>' +
          '<div class="exam-card__row"><span class="exam-card__label">Формат:</span> <span class="exam-card__value">' + escapeHtml(s.format || '—') + '</span></div>' +
          '<div class="exam-card__row"><span class="exam-card__label">Структура:</span> <span class="exam-card__value">' + escapeHtml(s.structure || '—') + '</span></div>' +
          '<div class="exam-card__row"><span class="exam-card__label">Важные моменты:</span> <span class="exam-card__value">' + escapeHtml(s.importantPoints || '—') + '</span></div>' +
        '</div>'
      );
    }).join('');
  }

  function renderAnnouncements(container) {
    const data = getData();
    const list = (data && data.announcements) || [];
    if (!list.length) {
      container.innerHTML = '<p class="announcements-empty">Объявлений пока нет.</p>';
      return;
    }
    container.innerHTML = list.map(function (a) {
      const date = a.createdAt ? new Date(a.createdAt).toLocaleDateString('ru-RU') : '';
      return (
        '<div class="announcement">' +
          '<div class="announcement__title">' + escapeHtml(a.title) + '</div>' +
          (date ? '<div class="announcement__date">' + date + '</div>' : '') +
          '<div class="announcement__body">' + escapeHtml(a.content || '') + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderSubjectTabs(container, subjects, currentSubjectId, onSelect) {
    if (!subjects.length) {
      container.innerHTML = '';
      return;
    }
    if (subjects.length === 1) {
      container.innerHTML = '';
      onSelect(subjects[0].id);
      return;
    }
    container.innerHTML = subjects.map(function (s) {
      const active = s.id === currentSubjectId ? ' progress-tabs__btn--active' : '';
      return '<button type="button" class="progress-tabs__btn' + active + '" data-subject-id="' + escapeHtml(s.id) + '">' + escapeHtml(s.name) + '</button>';
    }).join('');
    container.querySelectorAll('.progress-tabs__btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        onSelect(btn.getAttribute('data-subject-id'));
      });
    });
  }

  function renderTaskCards(container, studentId, tasks, subjectId) {
    const data = getData();
    const subject = (data.subjects || []).find(function (s) { return s.id === subjectId; });
    const subjectName = subject ? subject.name : '';

    if (!tasks.length) {
      container.innerHTML = '<p class="card__text">Заданий по этому предмету пока нет.</p>';
      return;
    }

    container.innerHTML = tasks.map(function (task) {
      const status = getTaskStatus(studentId, task.id);
      const statusInfo = STATUSES.find(function (s) { return s.id === status; }) || STATUSES[0];
      const link = function (url, label) {
        if (!url || !url.trim()) return '<span class="task-card__link no-link">' + escapeHtml(label) + '</span>';
        return '<a href="' + escapeHtml(url.trim()) + '" class="task-card__link" target="_blank" rel="noopener">' + escapeHtml(label) + '</a>';
      };
      return (
        '<div class="task-card task-card--' + status + '" data-task-id="' + escapeHtml(task.id) + '">' +
          '<div class="task-card__header">' +
            '<div class="task-card__title">Задание ' + task.number + '</div>' +
            '<div class="task-card__links">' +
              link(task.recordingUrl, 'Запись занятия') +
              link(task.homeworkUrl, 'Домашнее задание') +
              link(task.materialsUrl, 'Доп. материалы') +
              link(task.hintsUrl, 'Подсказки') +
              link(task.extraTasksUrl, 'Доп. задания') +
            '</div>' +
          '</div>' +
          '<div class="task-card__status">' +
            '<span class="task-card__status-label">' + statusInfo.icon + ' ' + statusInfo.label + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');

  }

  function escapeHtml(str) {
    if (str == null) return '';
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ——— Init ———
  function init() {
    ensureData();
    var params = new URLSearchParams(window.location.search);
    var username = params.get('user');
    if (!username || !username.trim()) {
      showScreen('student-not-found');
      return;
    }
    var student = getStudentByUsername(username.trim());
    if (!student) {
      showScreen('student-not-found');
      return;
    }

    showScreen('student-cabinet');
    var subjects = getSubjectsForStudent(student);
    var currentSubjectId = subjects.length ? subjects[0].id : null;

    // Главная
    renderExamCards(byId('exam-cards'), subjects);
    renderAnnouncements(byId('announcements-list'));

    // Навигация
    byId('page-main').classList.remove('hidden');
    byId('page-progress').classList.add('hidden');

    document.querySelectorAll('.nav__link').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var page = link.getAttribute('data-page');
        if (page === 'main') {
          showPage('page-main');
          renderAnnouncements(byId('announcements-list'));
        } else if (page === 'progress') {
          showPage('page-progress');
          currentSubjectId = currentSubjectId || (subjects[0] && subjects[0].id);
          renderSubjectTabs(byId('progress-subject-tabs'), subjects, currentSubjectId, function (subjectId) {
            currentSubjectId = subjectId;
            renderTaskCards(byId('task-cards'), student.id, getTasksForSubject(subjectId), subjectId);
          });
          renderTaskCards(byId('task-cards'), student.id, getTasksForSubject(currentSubjectId), currentSubjectId);
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
