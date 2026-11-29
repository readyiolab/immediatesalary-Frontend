const path = require('path');
const modulePath = 'd:/LoanFintech/Arun LendigoMicro/frontend/node_modules/date-fns';
const dateFns = require(modulePath);

const {
    parseISO,
    format,
    setDate,
    startOfDay,
    addMonths,
    endOfMonth,
    getDate
} = dateFns;

const calculateNextSalaryDate = (storedDate, todayOverride) => {
    if (!storedDate) return new Date();

    const stored = typeof storedDate === 'string' ? parseISO(storedDate) : new Date(storedDate);
    const salaryDay = getDate(stored);
    const today = startOfDay(todayOverride || new Date());

    let candidate = setDate(today, salaryDay);

    if (getDate(candidate) !== salaryDay) {
        candidate = endOfMonth(today);
    }

    if (candidate <= today) {
        const nextMonth = addMonths(today, 1);
        candidate = setDate(nextMonth, salaryDay);

        if (getDate(candidate) !== salaryDay) {
            candidate = endOfMonth(nextMonth);
        }
    }

    return startOfDay(candidate);
};

console.log("--- START VERIFICATION ---");

// Test Case 1: Today is Feb 28, 2026. Salary day 31.
// Expected: March 31, 2026
const today1 = new Date("2026-02-28T00:00:00Z");
const result1 = calculateNextSalaryDate("2026-03-31T00:00:00Z", today1);
console.log(`Test 1 (Today Feb 28, Target 31): ${format(result1, 'yyyy-MM-dd')} (Expected: 2026-03-31)`);

// Test Case 2: Today is Jan 31, 2026. Salary day 31.
// Expected: Feb 28, 2026 (since Feb doesn't have 31)
const today2 = new Date("2026-01-31T00:00:00Z");
const result2 = calculateNextSalaryDate("2026-12-31T00:00:00Z", today2);
console.log(`Test 2 (Today Jan 31, Target 31): ${format(result2, 'yyyy-MM-dd')} (Expected: 2026-02-28)`);

// Test Case 3: Today is March 1, 2026. Salary day 31.
// Expected: March 31, 2026
const today3 = new Date("2026-03-01T00:00:00Z");
const result3 = calculateNextSalaryDate("2026-03-31T00:00:00Z", today3);
console.log(`Test 3 (Today Mar 1, Target 31): ${format(result3, 'yyyy-MM-dd')} (Expected: 2026-03-31)`);

console.log("--- END VERIFICATION ---");
