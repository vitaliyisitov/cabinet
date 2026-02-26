/**
 * Админ-панель — управление учениками, предметами, заданиями, объявлениями.
 * Данные в LocalStorage (тот же ключ, что и в app.js).
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'student_cabinet_data';
  const ADMIN_HASH_STORAGE_KEY = 'student_cabinet_admin_hash';
  // SHA-256 hash of default admin password (used if no custom hash in localStorage)
  const ADMIN_PASSWORD_HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
  const STATUSES = [
    { id: 'not_passed', label: 'Не пройдено', icon: '🔴' },
    { id: 'do_hw', label: 'Сделать ДЗ', icon: '🟡' },
    { id: 'in_progress', label: 'В работе', icon: '🔵' },
    { id: 'passed', label: 'Пройдено', icon: '✅' }
  ];

  function getData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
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
    var data = getData();
    if (!data || !data.students) {
      data = getDemoData();
      setData(data);
    }
    if (!data.taskStatuses) data.taskStatuses = {};
    return data;
  }

  function getDemoData() {
    var subjectId = 's1';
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

  function nextId(prefix, list) {
    var max = 0;
    (list || []).forEach(function (item) {
      var num = parseInt((item.id || '').replace(prefix, ''), 10);
      if (!isNaN(num) && num > max) max = num;
    });
    return prefix + (max + 1);
  }

  function getTaskStatusKey(studentId, taskId) {
    return studentId + '_' + taskId;
  }

  function getTaskStatus(data, studentId, taskId) {
    var key = getTaskStatusKey(studentId, taskId);
    return (data.taskStatuses && data.taskStatuses[key]) || 'not_passed';
  }

  function setTaskStatus(data, studentId, taskId, status) {
    if (!data.taskStatuses) data.taskStatuses = {};
    data.taskStatuses[getTaskStatusKey(studentId, taskId)] = status;
  }

  function byId(id) { return document.getElementById(id); }

  function show(el, show) {
    el.classList.toggle('hidden', !show);
  }

  function escapeHtml(str) {
    if (str == null) return '';
    var d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
  }

  function filterSortState(tab) {
    var filterEl = byId(tab + '-filter');
    var sortEl = byId(tab + '-sort');
    return {
      filter: (filterEl && filterEl.value) ? filterEl.value.trim().toLowerCase() : '',
      sort: (sortEl && sortEl.value) || ''
    };
  }

  // ——— Modal ———
  function openModal(html) {
    var overlay = byId('modal-overlay');
    var content = byId('modal-content');
    content.innerHTML = html;
    show(overlay, true);
  }

  function closeModal() {
    show(byId('modal-overlay'), false);
  }

  byId('modal-overlay').addEventListener('click', function (e) {
    if (e.target === this) closeModal();
  });

  function sha256Hex(str) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str))
      .then(function (buf) {
        return Array.from(new Uint8Array(buf))
          .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); })
          .join('');
      });
  }

  function getAdminHash() {
    return localStorage.getItem(ADMIN_HASH_STORAGE_KEY) || ADMIN_PASSWORD_HASH;
  }

  function verifyAdminPassword(input) {
    return sha256Hex(input).then(function (hash) {
      return hash === getAdminHash();
    });
  }

  function setAdminHash(hash) {
    localStorage.setItem(ADMIN_HASH_STORAGE_KEY, hash);
  }

  // ——— Tabs ———
  function switchTab(tabId) {
    document.querySelectorAll('.admin-tab').forEach(function (tab) {
      tab.classList.toggle('hidden', tab.id !== 'tab-' + tabId);
    });
    document.querySelectorAll('.admin-nav__btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });
  }

  document.querySelectorAll('.admin-nav__btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-tab'));
    });
  });

  // ——— Login ———
  byId('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var pass = (byId('admin-password').value || '').trim();
    var err = byId('login-error');
    var btn = byId('login-form').querySelector('button[type="submit"]');
    var btnText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Проверка…';
    verifyAdminPassword(pass).then(function (ok) {
      btn.disabled = false;
      btn.textContent = btnText;
      if (ok) {
        show(err, false);
        show(byId('admin-login'), false);
        show(byId('admin-panel'), true);
        ensureData();
        refreshAll();
      } else {
        show(err, true);
      }
    });
  });

  // ——— Смена пароля ———
  byId('btn-change-password').addEventListener('click', function () {
    var html =
      '<h3>Сменить пароль</h3>' +
      '<form id="change-password-form" class="form">' +
        '<label class="form__label">Текущий пароль</label>' +
        '<input type="password" class="form__input" name="current" placeholder="Введите текущий пароль" autocomplete="current-password">' +
        '<label class="form__label">Новый пароль</label>' +
        '<input type="password" class="form__input" name="new" placeholder="Не менее 4 символов" autocomplete="new-password">' +
        '<label class="form__label">Повторите новый пароль</label>' +
        '<input type="password" class="form__input" name="confirm" placeholder="Повторите новый пароль" autocomplete="new-password">' +
        '<p id="change-password-error" class="form__error hidden"></p>' +
        '<div class="form__row" style="margin-top:1rem">' +
          '<button type="submit" class="btn btn--primary">Сохранить</button>' +
          '<button type="button" class="btn btn--ghost cancel-modal">Отмена</button>' +
        '</div>' +
      '</form>';
    openModal(html);
    byId('modal-content').querySelector('.cancel-modal').addEventListener('click', closeModal);
    byId('change-password-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      var current = (form.current.value || '').trim();
      var newPass = (form.new.value || '').trim();
      var confirmPass = (form.confirm.value || '').trim();
      var errEl = byId('change-password-error');
      errEl.classList.add('hidden');
      if (newPass.length < 4) {
        errEl.textContent = 'Новый пароль должен быть не короче 4 символов.';
        errEl.classList.remove('hidden');
        return;
      }
      if (newPass !== confirmPass) {
        errEl.textContent = 'Новый пароль и повтор не совпадают.';
        errEl.classList.remove('hidden');
        return;
      }
      verifyAdminPassword(current).then(function (ok) {
        if (!ok) {
          errEl.textContent = 'Неверный текущий пароль.';
          errEl.classList.remove('hidden');
          return;
        }
        sha256Hex(newPass).then(function (hash) {
          setAdminHash(hash);
          closeModal();
          alert('Пароль успешно изменён. При следующем входе используйте новый пароль.');
        });
      });
    });
  });

  // ——— Refresh ———
  function refreshAll() {
    refreshStudents();
    refreshSubjects();
    refreshTasks();
    refreshStatuses();
    refreshAnnouncements();
  }

  function refreshStudents() {
    var data = getData();
    var list = (data && data.students) || [];
    var subjects = (data && data.subjects) || [];
    var state = filterSortState('students');
    if (state.filter) {
      list = list.filter(function (s) {
        var username = (s.username || '').toLowerCase();
        var subNames = (s.subjectIds || []).map(function (id) {
          var sub = subjects.find(function (x) { return x.id === id; });
          return sub ? sub.name.toLowerCase() : '';
        }).join(' ');
        return username.indexOf(state.filter) !== -1 || subNames.indexOf(state.filter) !== -1;
      });
    }
    if (state.sort === 'username_desc') {
      list = list.slice().sort(function (a, b) { return (b.username || '').localeCompare(a.username || '', 'ru'); });
    } else {
      list = list.slice().sort(function (a, b) { return (a.username || '').localeCompare(b.username || '', 'ru'); });
    }
    var container = byId('students-list');
    if (!list.length) {
      container.innerHTML = '<p class="card__text admin-list-empty">' + (state.filter ? 'Ничего не найдено.' : 'Нет учеников.') + '</p>';
      return;
    }
    container.innerHTML = list.map(function (s) {
      var subNames = (s.subjectIds || []).map(function (id) {
        var sub = subjects.find(function (x) { return x.id === id; });
        return sub ? sub.name : id;
      }).join(', ');
      var link = window.location.origin + (window.location.pathname.replace(/admin\.html$/, '') || '/') + 'index.html?user=' + encodeURIComponent(s.username);
      return (
        '<div class="admin-item" data-id="' + escapeHtml(s.id) + '">' +
          '<div>' +
            '<div class="admin-item__title">' + escapeHtml(s.username) + '</div>' +
            '<div class="admin-item__meta">Предметы: ' + escapeHtml(subNames || '—') + '</div>' +
            '<div class="admin-item__meta"><a href="' + link + '" target="_blank">' + escapeHtml(link) + '</a></div>' +
          '</div>' +
          '<div class="admin-item__actions">' +
            '<button type="button" class="btn btn--small btn--primary edit-student">Изменить</button>' +
            '<button type="button" class="btn btn--small btn--danger delete-student">Удалить</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    container.querySelectorAll('.edit-student').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.closest('.admin-item').getAttribute('data-id');
        openStudentModal(id);
      });
    });
    container.querySelectorAll('.delete-student').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.closest('.admin-item').getAttribute('data-id');
        if (confirm('Удалить ученика?')) {
          var data = getData();
          data.students = data.students.filter(function (s) { return s.id !== id; });
          setData(data);
          refreshAll();
        }
      });
    });
  }

  function openStudentModal(editId) {
    var data = getData();
    var subjects = data.subjects || [];
    var student = editId ? data.students.find(function (s) { return s.id === editId; }) : null;
    var username = student ? student.username : '';
    var subjectIds = student ? (student.subjectIds || []).slice() : (subjects[0] ? [subjects[0].id] : []);

    var subjectCheckboxes = subjects.map(function (s) {
      var checked = subjectIds.indexOf(s.id) !== -1 ? ' checked' : '';
      return '<label class="form__row"><input type="checkbox" name="subject" value="' + escapeHtml(s.id) + '"' + checked + '> ' + escapeHtml(s.name) + '</label>';
    }).join('');

    var html =
      '<h3>' + (editId ? 'Редактировать ученика' : 'Новый ученик') + '</h3>' +
      '<form id="student-form" class="form">' +
        '<label class="form__label">Username (для ссылки)</label>' +
        '<input type="text" class="form__input" name="username" value="' + escapeHtml(username) + '" placeholder="ivanov" required>' +
        '<label class="form__label">Предметы (1 или 2)</label>' +
        '<div>' + subjectCheckboxes + '</div>' +
        '<div class="form__row" style="margin-top:1rem">' +
          '<button type="submit" class="btn btn--primary">Сохранить</button>' +
          '<button type="button" class="btn btn--ghost cancel-modal">Отмена</button>' +
        '</div>' +
      '</form>';

    openModal(html);
    byId('modal-content').querySelector('.cancel-modal').addEventListener('click', closeModal);
    byId('student-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      var usernameVal = (form.username.value || '').trim();
      var checked = [].slice.call(form.querySelectorAll('input[name="subject"]:checked')).map(function (c) { return c.value; });
      if (checked.length === 0 || checked.length > 2) {
        alert('Выберите 1 или 2 предмета.');
        return;
      }
      var data = getData();
      if (editId) {
        var s = data.students.find(function (x) { return x.id === editId; });
        if (s) { s.username = usernameVal; s.subjectIds = checked; }
      } else {
        data.students.push({ id: nextId('st', data.students), username: usernameVal, subjectIds: checked });
      }
      setData(data);
      closeModal();
      refreshAll();
    });
  }

  byId('btn-add-student').addEventListener('click', function () {
    openStudentModal(null);
  });

  function refreshSubjects() {
    var data = getData();
    var list = (data && data.subjects) || [];
    var state = filterSortState('subjects');
    if (state.filter) {
      list = list.filter(function (s) {
        var name = (s.name || '').toLowerCase();
        var date = (s.examDate || '').toLowerCase();
        var format = (s.format || '').toLowerCase();
        return name.indexOf(state.filter) !== -1 || date.indexOf(state.filter) !== -1 || format.indexOf(state.filter) !== -1;
      });
    }
    if (state.sort === 'name_desc') {
      list = list.slice().sort(function (a, b) { return (b.name || '').localeCompare(a.name || '', 'ru'); });
    } else if (state.sort === 'date_asc') {
      list = list.slice().sort(function (a, b) { return (a.examDate || '').localeCompare(b.examDate || '', 'ru'); });
    } else if (state.sort === 'date_desc') {
      list = list.slice().sort(function (a, b) { return (b.examDate || '').localeCompare(a.examDate || '', 'ru'); });
    } else {
      list = list.slice().sort(function (a, b) { return (a.name || '').localeCompare(b.name || '', 'ru'); });
    }
    var container = byId('subjects-list');
    if (!list.length) {
      container.innerHTML = '<p class="card__text admin-list-empty">' + (state.filter ? 'Ничего не найдено.' : 'Нет предметов.') + '</p>';
      return;
    }
    container.innerHTML = list.map(function (s) {
      return (
        '<div class="admin-item" data-id="' + escapeHtml(s.id) + '">' +
          '<div>' +
            '<div class="admin-item__title">' + escapeHtml(s.name) + '</div>' +
            '<div class="admin-item__meta">Дата: ' + escapeHtml(s.examDate || '—') + '</div>' +
          '</div>' +
          '<div class="admin-item__actions">' +
            '<button type="button" class="btn btn--small btn--primary edit-subject">Изменить</button>' +
            '<button type="button" class="btn btn--small btn--danger delete-subject">Удалить</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    container.querySelectorAll('.edit-subject').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openSubjectModal(btn.closest('.admin-item').getAttribute('data-id'));
      });
    });
    container.querySelectorAll('.delete-subject').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.closest('.admin-item').getAttribute('data-id');
        if (confirm('Удалить предмет? Задания этого предмета останутся без привязки.')) {
          var data = getData();
          data.subjects = data.subjects.filter(function (s) { return s.id !== id; });
          setData(data);
          refreshAll();
        }
      });
    });
  }

  function openSubjectModal(editId) {
    var data = getData();
    var sub = editId ? data.subjects.find(function (s) { return s.id === editId; }) : null;
    var html =
      '<h3>' + (editId ? 'Редактировать предмет' : 'Новый предмет') + '</h3>' +
      '<form id="subject-form" class="form">' +
        '<label class="form__label">Название</label>' +
        '<input type="text" class="form__input" name="name" value="' + escapeHtml(sub ? sub.name : '') + '" required>' +
        '<label class="form__label">Дата экзамена</label>' +
        '<input type="text" class="form__input" name="examDate" value="' + escapeHtml(sub ? sub.examDate : '') + '" placeholder="20.05.2025">' +
        '<label class="form__label">Формат</label>' +
        '<input type="text" class="form__input" name="format" value="' + escapeHtml(sub ? sub.format : '') + '">' +
        '<label class="form__label">Структура</label>' +
        '<textarea class="form__textarea" name="structure">' + escapeHtml(sub ? sub.structure : '') + '</textarea>' +
        '<label class="form__label">Важные моменты</label>' +
        '<textarea class="form__textarea" name="importantPoints">' + escapeHtml(sub ? sub.importantPoints : '') + '</textarea>' +
        '<div class="form__row" style="margin-top:1rem">' +
          '<button type="submit" class="btn btn--primary">Сохранить</button>' +
          '<button type="button" class="btn btn--ghost cancel-modal">Отмена</button>' +
        '</div>' +
      '</form>';
    openModal(html);
    byId('modal-content').querySelector('.cancel-modal').addEventListener('click', closeModal);
    byId('subject-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      var payload = {
        name: (form.name.value || '').trim(),
        examDate: (form.examDate.value || '').trim(),
        format: (form.format.value || '').trim(),
        structure: (form.structure.value || '').trim(),
        importantPoints: (form.importantPoints.value || '').trim()
      };
      var data = getData();
      if (editId) {
        var s = data.subjects.find(function (x) { return x.id === editId; });
        if (s) Object.assign(s, payload);
      } else {
        var newId = nextId('s', data.subjects);
        data.subjects.push(Object.assign({ id: newId }, payload));
      }
      setData(data);
      closeModal();
      refreshAll();
    });
  }

  byId('btn-add-subject').addEventListener('click', function () {
    openSubjectModal(null);
  });

  function refreshTasks() {
    var data = getData();
    var list = (data && data.tasks) || [];
    var subjects = (data && data.subjects) || [];
    var state = filterSortState('tasks');
    if (state.filter) {
      list = list.filter(function (t) {
        var sub = subjects.find(function (s) { return s.id === t.subjectId; });
        var subName = (sub ? sub.name : t.subjectId || '').toLowerCase();
        var numStr = (t.number != null) ? String(t.number) : '';
        return subName.indexOf(state.filter) !== -1 || numStr.indexOf(state.filter) !== -1;
      });
    }
    if (state.sort === 'number_desc') {
      list = list.slice().sort(function (a, b) { return (b.number || 0) - (a.number || 0); });
    } else if (state.sort === 'subject_asc') {
      list = list.slice().sort(function (a, b) {
        var na = (subjects.find(function (s) { return s.id === a.subjectId; }) || {}).name || '';
        var nb = (subjects.find(function (s) { return s.id === b.subjectId; }) || {}).name || '';
        return na.localeCompare(nb, 'ru') || (a.number || 0) - (b.number || 0);
      });
    } else if (state.sort === 'subject_desc') {
      list = list.slice().sort(function (a, b) {
        var na = (subjects.find(function (s) { return s.id === a.subjectId; }) || {}).name || '';
        var nb = (subjects.find(function (s) { return s.id === b.subjectId; }) || {}).name || '';
        return nb.localeCompare(na, 'ru') || (a.number || 0) - (b.number || 0);
      });
    } else {
      list = list.slice().sort(function (a, b) { return (a.number || 0) - (b.number || 0); });
    }
    var container = byId('tasks-list');
    if (!list.length) {
      container.innerHTML = '<p class="card__text admin-list-empty">' + (state.filter ? 'Ничего не найдено.' : 'Нет заданий.') + '</p>';
      return;
    }
    container.innerHTML = list.map(function (t) {
      var sub = subjects.find(function (s) { return s.id === t.subjectId; });
      var subName = sub ? sub.name : t.subjectId;
      return (
        '<div class="admin-item" data-id="' + escapeHtml(t.id) + '">' +
          '<div>' +
            '<div class="admin-item__title">Задание ' + t.number + ' — ' + escapeHtml(subName) + '</div>' +
            '<div class="admin-item__meta">Запись: ' + (t.recordingUrl ? 'есть' : '—') + ' | ДЗ: ' + (t.homeworkUrl ? 'есть' : '—') + ' | Материалы: ' + (t.materialsUrl ? 'есть' : '—') + '</div>' +
          '</div>' +
          '<div class="admin-item__actions">' +
            '<button type="button" class="btn btn--small btn--primary edit-task">Изменить</button>' +
            '<button type="button" class="btn btn--small btn--danger delete-task">Удалить</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    container.querySelectorAll('.edit-task').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openTaskModal(btn.closest('.admin-item').getAttribute('data-id'));
      });
    });
    container.querySelectorAll('.delete-task').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.closest('.admin-item').getAttribute('data-id');
        if (confirm('Удалить задание?')) {
          var data = getData();
          data.tasks = data.tasks.filter(function (t) { return t.id !== id; });
          setData(data);
          refreshAll();
        }
      });
    });
  }

  function openTaskModal(editId) {
    var data = getData();
    var task = editId ? data.tasks.find(function (t) { return t.id === editId; }) : null;
    var subjects = data.subjects || [];
    var subjectOptions = subjects.map(function (s) {
      var sel = (task && task.subjectId === s.id) || (!task && subjects[0] && s.id === subjects[0].id) ? ' selected' : '';
      return '<option value="' + escapeHtml(s.id) + '"' + sel + '>' + escapeHtml(s.name) + '</option>';
    }).join('');

    var html =
      '<h3>' + (editId ? 'Редактировать задание' : 'Новое задание') + '</h3>' +
      '<form id="task-form" class="form">' +
        '<label class="form__label">Предмет</label>' +
        '<select class="form__input" name="subjectId">' + subjectOptions + '</select>' +
        '<label class="form__label">Номер задания</label>' +
        '<input type="number" min="1" class="form__input" name="number" value="' + (task ? task.number : (data.tasks || []).length + 1) + '">' +
        '<label class="form__label">Ссылка: запись занятия</label>' +
        '<input type="url" class="form__input" name="recordingUrl" value="' + escapeHtml(task ? task.recordingUrl : '') + '" placeholder="https://...">' +
        '<label class="form__label">Ссылка: домашнее задание</label>' +
        '<input type="url" class="form__input" name="homeworkUrl" value="' + escapeHtml(task ? task.homeworkUrl : '') + '">' +
        '<label class="form__label">Ссылка: доп. материалы</label>' +
        '<input type="url" class="form__input" name="materialsUrl" value="' + escapeHtml(task ? task.materialsUrl : '') + '">' +
        '<label class="form__label">Ссылка: подсказки</label>' +
        '<input type="url" class="form__input" name="hintsUrl" value="' + escapeHtml(task ? task.hintsUrl : '') + '">' +
        '<label class="form__label">Ссылка: доп. задания</label>' +
        '<input type="url" class="form__input" name="extraTasksUrl" value="' + escapeHtml(task ? task.extraTasksUrl : '') + '">' +
        '<div class="form__row" style="margin-top:1rem">' +
          '<button type="submit" class="btn btn--primary">Сохранить</button>' +
          '<button type="button" class="btn btn--ghost cancel-modal">Отмена</button>' +
        '</div>' +
      '</form>';
    openModal(html);
    byId('modal-content').querySelector('.cancel-modal').addEventListener('click', closeModal);

    var tasksList = (data && data.tasks) || [];
    var numInput = document.querySelector('#task-form input[name="number"]');
    if (!editId && numInput) numInput.value = tasksList.length + 1;

    byId('task-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      var payload = {
        subjectId: form.subjectId.value,
        number: parseInt(form.number.value, 10) || 1,
        recordingUrl: (form.recordingUrl.value || '').trim(),
        homeworkUrl: (form.homeworkUrl.value || '').trim(),
        materialsUrl: (form.materialsUrl.value || '').trim(),
        hintsUrl: (form.hintsUrl.value || '').trim(),
        extraTasksUrl: (form.extraTasksUrl.value || '').trim()
      };
      var data = getData();
      if (editId) {
        var t = data.tasks.find(function (x) { return x.id === editId; });
        if (t) Object.assign(t, payload);
      } else {
        data.tasks.push(Object.assign({ id: nextId('t', data.tasks) }, payload));
      }
      setData(data);
      closeModal();
      refreshAll();
    });
  }

  byId('btn-add-task').addEventListener('click', function () {
    openTaskModal(null);
  });

  function refreshStatuses() {
    var data = getData();
    var students = data.students || [];
    var state = filterSortState('statuses');
    if (state.filter) {
      students = students.filter(function (s) {
        return (s.username || '').toLowerCase().indexOf(state.filter) !== -1;
      });
    }
    if (state.sort === 'username_desc') {
      students = students.slice().sort(function (a, b) { return (b.username || '').localeCompare(a.username || '', 'ru'); });
    } else {
      students = students.slice().sort(function (a, b) { return (a.username || '').localeCompare(b.username || '', 'ru'); });
    }
    var tasks = (data.tasks || []).sort(function (a, b) { return a.number - b.number; });
    var subjects = data.subjects || [];
    var container = byId('statuses-content');
    if (!students.length) {
      container.innerHTML = '<p class="card__text">' + (state.filter ? 'Никого не найдено.' : 'Нет учеников.') + '</p>';
      return;
    }
    container.innerHTML = students.map(function (student) {
      var studentSubjects = (student.subjectIds || []).map(function (sid) {
        return subjects.find(function (s) { return s.id === sid; });
      }).filter(Boolean);
      var studentTasks = tasks.filter(function (t) {
        return student.subjectIds && student.subjectIds.indexOf(t.subjectId) !== -1;
      });
      var buttons = studentTasks.map(function (task) {
        var status = getTaskStatus(data, student.id, task.id);
        var statusInfo = STATUSES.find(function (s) { return s.id === status; }) || STATUSES[0];
        return (
          '<button type="button" class="status-student__task-btn status-student__task-btn--' + status + '" data-student-id="' + escapeHtml(student.id) + '" data-task-id="' + escapeHtml(task.id) + '" title="Задание ' + task.number + '">' +
            statusInfo.icon + ' ' + task.number +
          '</button>'
        );
      }).join('');
      return (
        '<div class="status-student">' +
          '<div class="status-student__name">' + escapeHtml(student.username) + '</div>' +
          '<div class="status-student__tasks">' + buttons + '</div>' +
        '</div>'
      );
    }).join('');

    container.querySelectorAll('.status-student__task-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var studentId = btn.getAttribute('data-student-id');
        var taskId = btn.getAttribute('data-task-id');
        var data = getData();
        var current = getTaskStatus(data, studentId, taskId);
        var idx = STATUSES.findIndex(function (s) { return s.id === current; });
        var next = STATUSES[(idx + 1) % STATUSES.length];
        setTaskStatus(data, studentId, taskId, next.id);
        setData(data);
        var task = data.tasks.find(function (t) { return t.id === taskId; });
        btn.className = 'status-student__task-btn status-student__task-btn--' + next.id;
        btn.textContent = next.icon + ' ' + (task ? task.number : taskId);
      });
    });
  }

  function refreshAnnouncements() {
    var data = getData();
    var list = (data && data.announcements) || [];
    var state = filterSortState('announcements');
    if (state.filter) {
      list = list.filter(function (a) {
        var title = (a.title || '').toLowerCase();
        var content = (a.content || '').toLowerCase();
        return title.indexOf(state.filter) !== -1 || content.indexOf(state.filter) !== -1;
      });
    }
    if (state.sort === 'date_asc') {
      list = list.slice().sort(function (a, b) { return (a.createdAt || '').localeCompare(b.createdAt || '', 'ru'); });
    } else if (state.sort === 'title_asc') {
      list = list.slice().sort(function (a, b) { return (a.title || '').localeCompare(b.title || '', 'ru'); });
    } else if (state.sort === 'title_desc') {
      list = list.slice().sort(function (a, b) { return (b.title || '').localeCompare(a.title || '', 'ru'); });
    } else {
      list = list.slice().sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || '', 'ru'); });
    }
    var container = byId('announcements-admin-list');
    if (!list.length) {
      container.innerHTML = '<p class="card__text admin-list-empty">' + (state.filter ? 'Ничего не найдено.' : 'Нет объявлений.') + '</p>';
      return;
    }
    container.innerHTML = list.map(function (a) {
      var date = a.createdAt ? new Date(a.createdAt).toLocaleDateString('ru-RU') : '';
      return (
        '<div class="admin-item" data-id="' + escapeHtml(a.id) + '">' +
          '<div>' +
            '<div class="admin-item__title">' + escapeHtml(a.title) + '</div>' +
            '<div class="admin-item__meta">' + date + '</div>' +
            '<div class="admin-item__meta">' + escapeHtml((a.content || '').slice(0, 80)) + (a.content && a.content.length > 80 ? '…' : '') + '</div>' +
          '</div>' +
          '<div class="admin-item__actions">' +
            '<button type="button" class="btn btn--small btn--primary edit-announcement">Изменить</button>' +
            '<button type="button" class="btn btn--small btn--danger delete-announcement">Удалить</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    container.querySelectorAll('.edit-announcement').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openAnnouncementModal(btn.closest('.admin-item').getAttribute('data-id'));
      });
    });
    container.querySelectorAll('.delete-announcement').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.closest('.admin-item').getAttribute('data-id');
        if (confirm('Удалить объявление?')) {
          var data = getData();
          data.announcements = data.announcements.filter(function (a) { return a.id !== id; });
          setData(data);
          refreshAll();
        }
      });
    });
  }

  function openAnnouncementModal(editId) {
    var data = getData();
    var ann = editId ? data.announcements.find(function (a) { return a.id === editId; }) : null;
    var html =
      '<h3>' + (editId ? 'Редактировать объявление' : 'Новое объявление') + '</h3>' +
      '<form id="announcement-form" class="form">' +
        '<label class="form__label">Заголовок</label>' +
        '<input type="text" class="form__input" name="title" value="' + escapeHtml(ann ? ann.title : '') + '" required>' +
        '<label class="form__label">Текст</label>' +
        '<textarea class="form__textarea" name="content">' + escapeHtml(ann ? ann.content : '') + '</textarea>' +
        '<div class="form__row" style="margin-top:1rem">' +
          '<button type="submit" class="btn btn--primary">Сохранить</button>' +
          '<button type="button" class="btn btn--ghost cancel-modal">Отмена</button>' +
        '</div>' +
      '</form>';
    openModal(html);
    byId('modal-content').querySelector('.cancel-modal').addEventListener('click', closeModal);
    byId('announcement-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      var payload = {
        title: (form.title.value || '').trim(),
        content: (form.content.value || '').trim(),
        createdAt: (ann && ann.createdAt) || new Date().toISOString()
      };
      var data = getData();
      if (editId) {
        var a = data.announcements.find(function (x) { return x.id === editId; });
        if (a) Object.assign(a, payload);
      } else {
        data.announcements.push(Object.assign({ id: nextId('a', data.announcements) }, payload));
      }
      setData(data);
      closeModal();
      refreshAll();
    });
  }

  byId('btn-add-announcement').addEventListener('click', function () {
    openAnnouncementModal(null);
  });

  function bindFilterSort() {
    [
      ['students', refreshStudents],
      ['subjects', refreshSubjects],
      ['tasks', refreshTasks],
      ['statuses', refreshStatuses],
      ['announcements', refreshAnnouncements]
    ].forEach(function (p) {
      var tab = p[0], refresh = p[1];
      var filterEl = byId(tab + '-filter');
      var sortEl = byId(tab + '-sort');
      if (filterEl) filterEl.addEventListener('input', refresh);
      if (sortEl) sortEl.addEventListener('change', refresh);
    });
  }

  // Init
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      ensureData();
      bindFilterSort();
    });
  } else {
    ensureData();
    bindFilterSort();
  }
})();
