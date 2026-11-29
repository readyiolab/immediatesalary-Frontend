const calculateNextSalaryDate = (storedDate) => {
    const stored = new Date(storedDate);
    const salaryDay = stored.getDate();
    const today = new Date("2026-02-28");
    today.setHours(0, 0, 0, 0);

    let candidate = new Date(today.getFullYear(), today.getMonth(), salaryDay);
    console.log(`Initial candidate: ${candidate.toDateString()}`);

    // Handle current month rollover (e.g., Feb 31 -> March 3)
    if (candidate.getDate() !== salaryDay) {
        console.log(`Rollover detected: ${candidate.getDate()} !== ${salaryDay}`);
        candidate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        console.log(`Corrected current month candidate: ${candidate.toDateString()}`);
    }

    if (candidate <= today) {
        console.log(`Candidate ${candidate.toDateString()} <= today ${today.toDateString()}, moving to next month`);
        candidate = new Date(today.getFullYear(), today.getMonth() + 1, salaryDay);
        console.log(`Next month candidate: ${candidate.toDateString()}`);
        // Handle next month rollover
        if (candidate.getDate() !== salaryDay) {
            console.log(`Next month rollover detected: ${candidate.getDate()} !== ${salaryDay}`);
            candidate = new Date(today.getFullYear(), today.getMonth() + 2, 0);
            console.log(`Corrected next month candidate: ${candidate.toDateString()}`);
        }
    }
    return candidate;
};

const result = calculateNextSalaryDate("2026-03-31");
console.log(`Final Result: ${result.toDateString()}`);
