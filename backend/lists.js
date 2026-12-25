// The same departments and groups as in the registration forms.
// These will come from the database later.
const departments = [
  { dept_id: 1, dept_code: 'CSE' },
  { dept_id: 2, dept_code: 'EEE' },
  { dept_id: 3, dept_code: 'CE' },
  { dept_id: 4, dept_code: 'ME' },
  { dept_id: 5, dept_code: 'BBA' },
  { dept_id: 6, dept_code: 'ENG' },
];

const groups = [
  { group_id: 1, dept_code: 'CSE', batch: 'CSE-22 (L3T1)', section: 'A', group_name: 'A1' },
  { group_id: 2, dept_code: 'CSE', batch: 'CSE-22 (L3T1)', section: 'A', group_name: 'A2' },
  { group_id: 3, dept_code: 'CSE', batch: 'CSE-22 (L3T1)', section: 'B', group_name: 'B1' },
  { group_id: 4, dept_code: 'CSE', batch: 'CSE-22 (L3T1)', section: 'B', group_name: 'B2' },
  { group_id: 5, dept_code: 'CSE', batch: 'CSE-23 (L2T2)', section: 'A', group_name: 'A1' },
  { group_id: 6, dept_code: 'CSE', batch: 'CSE-23 (L2T2)', section: 'A', group_name: 'A2' },
  { group_id: 7, dept_code: 'EEE', batch: 'EEE-22 (L3T1)', section: 'A', group_name: 'A1' },
  { group_id: 8, dept_code: 'EEE', batch: 'EEE-22 (L3T1)', section: 'A', group_name: 'A2' },
  { group_id: 9, dept_code: 'BBA', batch: 'BBA-24 (L1T2)', section: 'A', group_name: 'A1' },
  { group_id: 10, dept_code: 'BBA', batch: 'BBA-24 (L1T2)', section: 'A', group_name: 'A2' },
];

const designations = ['Lecturer', 'Senior Lecturer', 'Assistant Professor', 'Associate Professor', 'Professor'];

module.exports = { departments, groups, designations };
