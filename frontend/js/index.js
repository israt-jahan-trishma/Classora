const nowLine = document.getElementById('now');

// the class day in minutes: 08:00 to 16:15, the hour line goes on to 17:00
const START = 8 * 60;
const END = 16 * 60 + 15;
const LINE_END = 17 * 60;

// Gives the time of Dhaka, even if the computer has another time zone.
function getDhakaTime() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Dhaka' }));
}

// Says in words which part of the day it is.
function getStatus(day, minutes) {
  if (day === 5 || day === 6) {
    return 'Weekend. Classes start again on Sunday at 09:00.';
  }
  if (minutes < START) {
    return 'Classes start today at 08:00.';
  }
  if (minutes >= END) {
    return 'Classes are over for today.';
  }
  return 'Class hours are on, until 16:15.';
}

// Shows the clock, the date and the place of the yellow line.
function showTime(now) {
  const twoDigits = (number) => String(number).padStart(2, '0');
  const day = now.getDay(); // 0 is Sunday, 5 is Friday
  const minutes = now.getHours() * 60 + now.getMinutes();

  document.getElementById('time').textContent = twoDigits(now.getHours()) + ':' + twoDigits(now.getMinutes());
  document.getElementById('seconds').textContent = twoDigits(now.getSeconds());
  document.getElementById('date').textContent = now.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  document.getElementById('status').textContent = getStatus(day, minutes);

  nowLine.hidden = day === 5 || day === 6 || minutes < START || minutes >= LINE_END;
  nowLine.style.width = ((minutes - START) / (LINE_END - START)) * 100 + '%';
}

showTime(getDhakaTime());
setInterval(() => showTime(getDhakaTime()), 1000);
