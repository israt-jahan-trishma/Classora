const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const notice = document.querySelector('.notice');
let slots = [];

// Goes back to the login page and forgets the token.
function logout() {
  localStorage.removeItem('token');
  location.href = '/login.html';
}

// Asks the server for data, with the login token.
async function get(path) {
  const response = await fetch(path, {
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
  });
  const answer = await response.json();

  if (response.status === 401) {
    logout();
  } else if (response.status === 403) {
    // an admin or faculty member goes to their own page
    const user = await get('/api/auth/me');
    location.href = user.home;
  }
  if (!response.ok) {
    throw new Error(answer.error);
  }
  return answer;
}

// Returns one part of the date and time in Dhaka, like { weekday: 'short' } -> "Sun".
function dhaka(options) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', ...options }).format(new Date());
}

// Returns the classes of one day, the earliest first.
function classesOf(day) {
  return slots.filter((slot) => slot.day_of_week === day);
}

// Times like "09:00" and "13:00" can be compared as text.
function getStatus(slot, time) {
  if (slot.end <= time) {
    return 'Finished';
  }
  return slot.start <= time ? 'Running' : 'Upcoming';
}

// "306" is a room number, but "ED Lab" is a name already.
function roomText(slot) {
  return /^\d/.test(slot.room_no) ? 'Room ' + slot.room_no : slot.room_no;
}

// Fills the "Running now" or the "Next class" card.
function showCard(name, slot, emptyText, day) {
  let details = '';
  if (slot) {
    details = [day, slot.start + '–' + slot.end, roomText(slot), slot.faculty_name].filter(Boolean).join(' · ');
  }
  document.getElementById(name + '-course').textContent = slot ? slot.course_code : emptyText;
  document.getElementById(name + '-details').textContent = details;
}

// Adds one class to a table. The status is only for today's table.
function addClass(table, slot, status) {
  const row = table.insertRow();
  const course = slot.course_code + (slot.group_name ? ' (Group ' + slot.group_name + ')' : '');
  const texts = [slot.start + '–' + slot.end, course, slot.faculty_name || 'TBA', roomText(slot)];
  texts.forEach((text) => {
    row.insertCell().textContent = text;
  });

  if (status) {
    const badge = document.createElement('span');
    badge.textContent = status;
    badge.className = 'badge ' + status.toLowerCase();
    row.insertCell().append(badge);
  }
}

// Shows today's classes with their status.
function showToday(classes, time) {
  const table = document.getElementById('today-list');
  table.replaceChildren();
  classes.forEach((slot) => addClass(table, slot, getStatus(slot, time)));

  if (classes.length === 0) {
    const cell = table.insertRow().insertCell();
    cell.colSpan = 5;
    cell.className = 'empty';
    cell.textContent = 'You have no class today.';
  }
}

// Finds the next day that has a class. On Thursday it is Sunday.
function findNextDay(today) {
  let number = days.indexOf(today);
  do {
    number = (number + 1) % 7;
  } while (classesOf(days[number]).length === 0);
  return number;
}

// Shows the whole page for this moment.
function showPage() {
  const today = dhaka({ weekday: 'short' });
  const time = dhaka({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const classes = classesOf(today);
  const nextDay = findNextDay(today);
  const nextDayClasses = classesOf(days[nextDay]);

  document.getElementById('date').textContent =
    dhaka({ weekday: 'long' }) + ', ' + dhaka({ day: 'numeric', month: 'long', year: 'numeric' });

  const running = classes.find((slot) => getStatus(slot, time) === 'Running');
  const later = classes.find((slot) => getStatus(slot, time) === 'Upcoming');
  showCard('now', running, 'No class now');
  showCard('next', later || nextDayClasses[0], '', later ? 'Today' : dayNames[nextDay]);
  showToday(classes, time);

  document.getElementById('next-day').textContent = 'Next class day: ' + dayNames[nextDay];
  const table = document.getElementById('next-day-list');
  table.replaceChildren();
  nextDayClasses.forEach((slot) => addClass(table, slot));
}

// Shows a message in place of the routine.
function showNotice(text) {
  notice.textContent = text;
  notice.hidden = false;
}

// Gets the classes of the week, then shows today. It is shown again every
// 30 seconds, so the status changes without a refresh.
async function loadRoutine() {
  try {
    const week = await get('/api/student/week');
    document.getElementById('info').textContent = [week.semester, week.section].filter(Boolean).join(' · ');
    if (week.slots.length === 0) {
      showNotice('The routine of your section is not uploaded yet.');
      return;
    }
    if (!week.is_running) {
      showNotice(week.semester + ' is not running today. You can see its classes in the weekly routine.');
      return;
    }

    // period 2 is at place 1 in the list; a lab of 3 periods ends with its third period
    slots = week.slots.map((slot) => ({
      ...slot,
      start: week.periods[slot.start_period - 1].start_time,
      end: week.periods[slot.start_period + slot.period_count - 2].end_time,
    }));
    showPage();
    document.getElementById('routine').hidden = false;
    setInterval(showPage, 30000);
  } catch (error) {
    document.getElementById('info').textContent = '';
    showNotice(error.message);
  }
}

document.getElementById('logout').addEventListener('click', logout);
loadRoutine();
