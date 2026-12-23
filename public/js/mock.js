// Sample answers used while the real server is not ready.
// They have the same shape as the real API, so the pages will not need to change later.
// This file is deleted at the end of the project.

const MOCK_DELAY = 200;

/* ---------- Data for the register page ---------- */

const mockDepartments = [
  { dept_id: 1, dept_code: 'CSE', dept_name: 'Computer Science and Engineering' },
  { dept_id: 2, dept_code: 'EEE', dept_name: 'Electrical and Electronic Engineering' },
  { dept_id: 3, dept_code: 'CE', dept_name: 'Civil Engineering' },
  { dept_id: 4, dept_code: 'ME', dept_name: 'Mechanical Engineering' },
  { dept_id: 5, dept_code: 'BBA', dept_name: 'Business Administration' },
  { dept_id: 6, dept_code: 'ENG', dept_name: 'English' },
];

const mockGroups = [
  { group_id: 1, group_name: 'A1', section_id: 1, section_name: 'A', batch_id: 1, batch_no: 22, level: 3, term: 1, dept_id: 1 },
  { group_id: 2, group_name: 'A2', section_id: 1, section_name: 'A', batch_id: 1, batch_no: 22, level: 3, term: 1, dept_id: 1 },
  { group_id: 3, group_name: 'B1', section_id: 2, section_name: 'B', batch_id: 1, batch_no: 22, level: 3, term: 1, dept_id: 1 },
  { group_id: 4, group_name: 'B2', section_id: 2, section_name: 'B', batch_id: 1, batch_no: 22, level: 3, term: 1, dept_id: 1 },
  { group_id: 5, group_name: 'A1', section_id: 3, section_name: 'A', batch_id: 2, batch_no: 23, level: 2, term: 2, dept_id: 1 },
  { group_id: 6, group_name: 'A2', section_id: 3, section_name: 'A', batch_id: 2, batch_no: 23, level: 2, term: 2, dept_id: 1 },
  { group_id: 7, group_name: 'A1', section_id: 4, section_name: 'A', batch_id: 3, batch_no: 22, level: 3, term: 1, dept_id: 2 },
  { group_id: 8, group_name: 'A2', section_id: 4, section_name: 'A', batch_id: 3, batch_no: 22, level: 3, term: 1, dept_id: 2 },
  { group_id: 9, group_name: 'A1', section_id: 5, section_name: 'A', batch_id: 4, batch_no: 24, level: 1, term: 2, dept_id: 5 },
  { group_id: 10, group_name: 'A2', section_id: 5, section_name: 'A', batch_id: 4, batch_no: 24, level: 1, term: 2, dept_id: 5 },
];

const mockCourses = [
  { course_id: 1, course_code: 'CSE-311', title: 'Computer Networks', dept_id: 1 },
  { course_id: 2, course_code: 'CSE-312', title: 'Computer Networks Sessional', dept_id: 1 },
  { course_id: 3, course_code: 'CSE-313', title: 'Operating Systems', dept_id: 1 },
  { course_id: 4, course_code: 'CSE-315', title: 'Database Management Systems', dept_id: 1 },
  { course_id: 5, course_code: 'CSE-316', title: 'Database Management Systems Sessional', dept_id: 1 },
  { course_id: 6, course_code: 'CSE-317', title: 'Software Engineering and Design Patterns', dept_id: 1 },
  { course_id: 7, course_code: 'CSE-318', title: 'Software Engineering and Design Patterns Sessional', dept_id: 1 },
  { course_id: 8, course_code: 'CSE-211', title: 'Data Structures', dept_id: 1 },
  { course_id: 9, course_code: 'CSE-212', title: 'Data Structures Sessional', dept_id: 1 },
  { course_id: 10, course_code: 'CSE-213', title: 'Digital Logic Design', dept_id: 1 },
  { course_id: 11, course_code: 'EEE-301', title: 'Power Systems', dept_id: 2 },
  { course_id: 12, course_code: 'EEE-302', title: 'Power Systems Lab', dept_id: 2 },
  { course_id: 13, course_code: 'EEE-303', title: 'Control Systems', dept_id: 2 },
];

const mockInterests = [
  { interest_id: 1, interest_name: 'Programming' },
  { interest_id: 2, interest_name: 'Reading' },
  { interest_id: 3, interest_name: 'Sports' },
  { interest_id: 4, interest_name: 'Music' },
  { interest_id: 5, interest_name: 'Photography' },
  { interest_id: 6, interest_name: 'Language learning' },
];

/* ---------- Demo accounts, one for each role ---------- */

const mockAccounts = [
  {
    password: 'admin123',
    user: {
      user_id: 1, first_name: 'System', last_name: 'Admin', email: 'admin@classora.local',
      user_type: 'Admin', account_status: 'Active', home: '/admin.html',
      designation: 'System Administrator',
    },
  },
  {
    password: 'faculty123',
    user: {
      user_id: 2, first_name: 'Tanvir', last_name: 'Ahmed', email: 'tanvir@classora.local',
      user_type: 'Faculty', account_status: 'Active', home: '/faculty.html',
      designation: 'Lecturer', dept_id: 1,
    },
  },
  {
    password: 'student123',
    user: {
      user_id: 8, first_name: 'Israt Jahan', last_name: 'Trishma', email: '1120080@student.classora.local',
      user_type: 'Student', account_status: 'Active', home: '/student.html',
      student_no: '1120080', group_id: 1,
    },
  },
];

/* ---------- Answers ---------- */

// Checks the email and password like the real server will do.
function mockLogin(body) {
  const email = String(body.email || '').toLowerCase();
  const account = mockAccounts.find((a) => a.user.email === email && a.password === body.password);
  if (!account) {
    throw apiError(401, 'Wrong email or password');
  }
  return { token: 'mock-token-' + account.user.user_id, user: account.user };
}

// Answers the register form. The new account is not kept, that needs the real database.
function mockRegister(body) {
  const email = body.email.toLowerCase();
  if (mockAccounts.some((a) => a.user.email === email)) {
    throw apiError(409, 'This email is already registered');
  }
  if (body.user_type === 'Faculty') {
    return {
      userId: 101,
      status: 'Pending',
      message: 'Registration received. You can log in after an admin approves your account.',
    };
  }
  if (mockAccounts.some((a) => a.user.student_no === body.student_no)) {
    throw apiError(409, 'This student ID is already registered');
  }
  return { userId: 100, status: 'Active', message: 'Registration complete. Your account is active.' };
}

// One function for each route we have a sample answer for.
const mockAnswers = {
  'GET /auth/options': () => ({
    departments: mockDepartments,
    groups: mockGroups,
    courses: mockCourses,
    interests: mockInterests,
  }),
  'POST /auth/login': mockLogin,
  'POST /auth/register': mockRegister,
};

// Finds the sample answer of a route. api() in common.js calls this.
async function mockApi(path, method, body) {
  // a real server also takes a moment
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY));

  const route = method + ' ' + path.split('?')[0];
  const answer = mockAnswers[route];
  if (!answer) {
    throw apiError(404, 'No sample answer yet for ' + route);
  }
  // copy it, so a page cannot change our sample data by mistake
  return structuredClone(answer(body || {}));
}
