// Sample data for the weekly routine page. The field names are the same as in the
// database view v_slot, so this file can be deleted when the real route is ready.

const periods = [
  { period_no: 1, start_time: '09:00', end_time: '10:00' },
  { period_no: 2, start_time: '10:00', end_time: '11:00' },
  { period_no: 3, start_time: '11:00', end_time: '12:00' },
  { period_no: 4, start_time: '12:00', end_time: '13:00' },
  { period_no: 5, start_time: '13:00', end_time: '14:00' },
  { period_no: 6, start_time: '14:00', end_time: '15:00' },
  { period_no: 7, start_time: '15:00', end_time: '16:00' },
  { period_no: 8, start_time: '16:00', end_time: '17:00' },
];

const theory = { course_type: 'Theory', group_name: null, period_count: 1 };
// a lab takes 3 hours, the networks lab only 2
const lab = { course_type: 'Lab', group_name: 'A1', period_count: 3 };

const networks = { ...theory, course_code: 'CSE-311', faculty_name: 'Sharmin Akter', room_no: '302' };
const systems = { ...theory, course_code: 'CSE-313', faculty_name: 'Kamal Hossain', room_no: '304' };
const database = { ...theory, course_code: 'CSE-315', faculty_name: 'Tanvir Ahmed', room_no: '302' };
const software = { ...theory, course_code: 'CSE-317', faculty_name: 'Nusrat Jahan', room_no: '304' };
const networksLab = { ...lab, period_count: 2, course_code: 'CSE-312', faculty_name: 'Sharmin Akter', room_no: '501' };
const databaseLab = { ...lab, course_code: 'CSE-316', faculty_name: 'Tanvir Ahmed', room_no: '502' };
const softwareLab = { ...lab, course_code: 'CSE-318', faculty_name: 'Nusrat Jahan', room_no: '502' };

const sampleWeek = {
  semester: 'Fall 2026',
  section: 'CSE-22 (L3T1), Section A, Group A1',
  periods,
  slots: [
    { ...database, day_of_week: 'Sun', start_period: 1 },
    { ...networks, day_of_week: 'Sun', start_period: 2 },
    { ...systems, day_of_week: 'Sun', start_period: 3 },
    { ...databaseLab, day_of_week: 'Sun', start_period: 4 },

    { ...software, day_of_week: 'Mon', start_period: 1 },
    { ...database, day_of_week: 'Mon', start_period: 2 },
    { ...networks, day_of_week: 'Mon', start_period: 4 },
    { ...systems, day_of_week: 'Mon', start_period: 5 },

    { ...networksLab, day_of_week: 'Tue', start_period: 1 },
    { ...software, day_of_week: 'Tue', start_period: 7 },

    { ...systems, day_of_week: 'Wed', start_period: 1 },
    { ...database, day_of_week: 'Wed', start_period: 3 },
    { ...softwareLab, day_of_week: 'Wed', start_period: 4 },

    { ...networks, day_of_week: 'Thu', start_period: 2 },
    { ...software, day_of_week: 'Thu', start_period: 4 },
  ],
};
