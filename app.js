const STORAGE_KEY = 'marathonTrainingPlan';
const FULL_MARATHON_DISTANCE = 42.195;

let currentData = null;

function initApp() {
    const savedData = loadData();
    if (savedData) {
        currentData = savedData;
        showMainContent();
        renderAll(savedData);
    } else {
        showSetupForm();
        initDateInput();
    }

    setupEventListeners();
}

function setupEventListeners() {
    const setupForm = document.getElementById('setup-form');
    if (setupForm) {
        setupForm.addEventListener('submit', handleSetupSubmit);
    }

    const timeInput = document.getElementById('target-time');
    if (timeInput) {
        timeInput.addEventListener('input', handleTimeInput);
    }

    const resetBtn = document.getElementById('reset-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', handleReset);
    }

    window.addEventListener('resize', () => {
        if (currentData) {
            renderChart(currentData);
        }
    });
}

function handleTimeInput(e) {
    const input = e.target;
    const errorEl = document.getElementById('time-error');
    const val = input.value.trim();

    input.classList.remove('input-error');
    errorEl.textContent = '';

    if (!val) return;

    const match = val.match(/^(\d):([0-5]\d)$/);
    if (!match) {
        input.classList.add('input-error');
        errorEl.textContent = '格式错误，请使用 H:MM，例如 4:30';
    } else {
        const h = parseInt(match[1], 10);
        if (h < 2 || h > 8) {
            input.classList.add('input-error');
            errorEl.textContent = '小时数需在 2～8 之间';
        }
    }
}

function initDateInput() {
    const dateInput = document.getElementById('race-date');
    const today = new Date();
    const minDate = new Date(today);
    minDate.setDate(today.getDate() + 84);
    dateInput.min = formatDate(minDate);

    const defaultDate = new Date(today);
    defaultDate.setDate(today.getDate() + 90);
    dateInput.value = formatDate(defaultDate);
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatDateDisplay(dateStr) {
    const date = new Date(dateStr);
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

function handleSetupSubmit(e) {
    e.preventDefault();

    const raceDate = document.getElementById('race-date').value;
    const timeInput = document.getElementById('target-time');
    const timeError = document.getElementById('time-error');
    const rawValue = timeInput.value.trim();

    timeError.textContent = '';
    timeInput.classList.remove('input-error');

    if (!raceDate || !rawValue) {
        timeError.textContent = '请填写完整的比赛日期和目标完赛时间';
        if (!rawValue) timeInput.classList.add('input-error');
        return;
    }

    const match = rawValue.match(/^(\d):([0-5]\d)$/);
    if (!match) {
        timeError.textContent = '格式错误，请使用 H:MM 格式，例如 4:30、3:00';
        timeInput.classList.add('input-error');
        return;
    }

    const targetHours = parseInt(match[1], 10);
    const targetMinutes = parseInt(match[2], 10);

    if (targetHours < 2 || targetHours > 8) {
        timeError.textContent = '小时数需在 2～8 之间';
        timeInput.classList.add('input-error');
        return;
    }

    currentData = generatePlan(raceDate, targetHours, targetMinutes);
    saveData(currentData);
    showMainContent();
    renderAll(currentData);
}

function generatePlan(raceDate, targetHours, targetMinutes) {
    const totalHours = targetHours + targetMinutes / 60;
    const baseMileage = Math.max(30, FULL_MARATHON_DISTANCE * 0.7);

    const raceDateObj = new Date(raceDate);
    const trainingStartDate = new Date(raceDateObj);
    trainingStartDate.setDate(raceDateObj.getDate() - 84);

    const weeks = [];
    const taperWeeks = [3, 6, 9, 12];

    for (let i = 0; i < 12; i++) {
        const weekNum = i + 1;
        const weekStartDate = new Date(trainingStartDate);
        weekStartDate.setDate(trainingStartDate.getDate() + i * 7);

        let plannedMileage;
        if (taperWeeks.includes(weekNum)) {
            const prevWeek = i > 0 ? weeks[i - 1].plannedMileage : baseMileage;
            plannedMileage = Math.round(prevWeek * 0.7 * 10) / 10;
        } else {
            const growthRate = 0.08 + Math.random() * 0.02;
            plannedMileage = Math.round(baseMileage * Math.pow(1 + growthRate, i) * 10) / 10;
        }

        const longRun = Math.round(plannedMileage * 0.4 * 10) / 10;
        const speedRun = Math.round(plannedMileage * 0.25 * 10) / 10;
        const recoveryRun = Math.round(plannedMileage * 0.35 * 10) / 10;

        weeks.push({
            weekNum,
            startDate: formatDate(weekStartDate),
            plannedMileage,
            actualMileage: 0,
            trainingType: {
                longRun,
                speedRun,
                recoveryRun
            },
            completed: false
        });
    }

    return {
        raceDate,
        targetTime: {
            hours: targetHours,
            minutes: targetMinutes
        },
        createdAt: Date.now(),
        weeks
    };
}

function showSetupForm() {
    document.getElementById('setup-section').classList.remove('hidden');
    document.getElementById('main-content').classList.add('hidden');
}

function showMainContent() {
    document.getElementById('setup-section').classList.add('hidden');
    document.getElementById('main-content').classList.remove('hidden');
}

function saveData(data) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.error('保存数据失败:', e);
    }
}

function loadData() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : null;
    } catch (e) {
        console.error('加载数据失败:', e);
        return null;
    }
}

function handleReset() {
    if (confirm('确定要重新设置训练计划吗？所有已记录的训练数据将被清除。')) {
        localStorage.removeItem(STORAGE_KEY);
        currentData = null;
        showSetupForm();
        initDateInput();
        document.getElementById('target-time').value = '';
        document.getElementById('time-error').textContent = '';
        document.getElementById('target-time').classList.remove('input-error');
    }
}

function renderAll(data) {
    renderStats(data);
    renderChart(data);
    renderWeeksTable(data);
}

function renderStats(data) {
    const weeksUntilRace = calculateWeeksUntilRace(data.raceDate);
    const totalPlanned = getTotalPlannedMileage(data);
    const totalActual = getTotalActualMileage(data);
    const completionRate = getCompletionRate(totalActual, totalPlanned);
    const currentWeek = getCurrentWeekIndex(data);

    document.getElementById('weeks-until-race').textContent = weeksUntilRace >= 0 ? `${weeksUntilRace} 周` : '比赛已开始';
    document.getElementById('race-date-display').textContent = formatDateDisplay(data.raceDate);

    document.getElementById('total-planned').textContent = `${totalPlanned.toFixed(1)} km`;
    document.getElementById('target-time-display').textContent = `${data.targetTime.hours}:${String(data.targetTime.minutes).padStart(2, '0')}`;

    document.getElementById('total-actual').textContent = `${totalActual.toFixed(1)} km`;
    document.getElementById('current-week-status').textContent = currentWeek >= 0 && currentWeek < 12
        ? `第${currentWeek + 1}周进行中`
        : currentWeek >= 12
            ? '训练已完成'
            : '尚未开始';

    const rateEl = document.getElementById('total-completion-rate');
    rateEl.textContent = `${completionRate.toFixed(0)}%`;
    rateEl.className = 'stat-value';
    if (completionRate >= 90) rateEl.classList.add('completion-value', 'success');
    else if (completionRate >= 70) rateEl.classList.add('completion-value', 'warning');
    else rateEl.classList.add('completion-value', 'danger');
}

function calculateWeeksUntilRace(raceDate) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const race = new Date(raceDate);
    race.setHours(0, 0, 0, 0);
    const diffTime = race.getTime() - now.getTime();
    const diffWeeks = Math.ceil(diffTime / (7 * 24 * 60 * 60 * 1000));
    return diffWeeks;
}

function getCurrentWeekIndex(data) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    for (let i = 0; i < data.weeks.length; i++) {
        const weekStart = new Date(data.weeks[i].startDate);
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        if (now >= weekStart && now <= weekEnd) {
            return i;
        }
    }

    const firstWeek = new Date(data.weeks[0].startDate);
    firstWeek.setHours(0, 0, 0, 0);
    if (now < firstWeek) return -1;

    return 12;
}

function getTotalPlannedMileage(data) {
    return data.weeks.reduce((sum, week) => sum + week.plannedMileage, 0);
}

function getTotalActualMileage(data) {
    return data.weeks.reduce((sum, week) => sum + week.actualMileage, 0);
}

function getCompletionRate(actual, planned) {
    if (planned <= 0) return 0;
    return Math.min(100, (actual / planned) * 100);
}

function renderChart(data) {
    const canvas = document.getElementById('chart-canvas');
    const container = document.querySelector('.chart-container');
    const dpr = window.devicePixelRatio || 1;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 30, right: 30, bottom: 50, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    ctx.clearRect(0, 0, width, height);

    const maxPlanned = Math.max(...data.weeks.map(w => w.plannedMileage));
    const maxActual = Math.max(...data.weeks.map(w => w.actualMileage));
    const maxValue = Math.ceil(Math.max(maxPlanned, maxActual) * 1.1 / 10) * 10;

    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = padding.top + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        ctx.fillStyle = '#9CA3AF';
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'right';
        const value = maxValue - (maxValue / 5) * i;
        ctx.fillText(value.toFixed(0) + ' km', padding.left - 10, y + 4);
    }

    const barWidth = (chartWidth / 12) * 0.35;
    const barGap = (chartWidth / 12) * 0.3;

    const plannedColor = '#1E3A5F';
    const actualColor = '#FF6B35';
    const futureColor = '#C0C0C0';
    const currentWeekIndex = getCurrentWeekIndex(data);

    data.weeks.forEach((week, index) => {
        const x = padding.left + index * (chartWidth / 12) + barGap / 2;
        const isFuture = index > currentWeekIndex || currentWeekIndex < 0;

        const plannedHeight = (week.plannedMileage / maxValue) * chartHeight;
        const actualHeight = (week.actualMileage / maxValue) * chartHeight;

        const plannedY = padding.top + chartHeight - plannedHeight;
        const actualY = padding.top + chartHeight - actualHeight;

        if (isFuture) {
            drawDashedRect(ctx, x, plannedY, barWidth, plannedHeight, 4, futureColor);
            drawDashedRect(ctx, x + barWidth + 2, plannedY, barWidth, plannedHeight, 4, futureColor);
        } else {
            drawRoundedRect(ctx, x, plannedY, barWidth, plannedHeight, 4, plannedColor, 0.85);

            if (week.actualMileage > 0) {
                drawRoundedRect(ctx, x + barWidth + 2, actualY, barWidth, actualHeight, 4, actualColor, 0.95);
            } else {
                ctx.fillStyle = 'rgba(255, 107, 53, 0.2)';
                ctx.fillRect(x + barWidth + 2, padding.top + chartHeight - 2, barWidth, 2);
            }
        }

        ctx.fillStyle = isFuture ? '#C0C0C0' : '#6B7280';
        ctx.font = '12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`W${week.weekNum}`, x + barWidth + 1, height - padding.bottom + 20);

        if (!isFuture && week.actualMileage > 0 && week.actualMileage >= week.plannedMileage) {
            const checkX = x + barWidth + 1;
            const checkY = actualY - 10;
            ctx.fillStyle = '#2EC4B6';
            ctx.font = 'bold 14px Inter, sans-serif';
            ctx.fillText('✓', checkX, checkY);
        }
    });

    ctx.fillStyle = '#6B7280';
    ctx.font = '13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('训练周次', width / 2, height - 15);

    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('里程 (公里)', 0, 0);
    ctx.restore();
}

function drawRoundedRect(ctx, x, y, width, height, radius, color, alpha) {
    if (height <= 0) return;

    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
}

function drawDashedRect(ctx, x, y, width, height, radius, color) {
    if (height <= 0) return;

    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.08;

    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
}

function renderWeeksTable(data) {
    const container = document.getElementById('weeks-container');
    const currentWeekIndex = getCurrentWeekIndex(data);
    const taperWeeks = [3, 6, 9, 12];

    container.innerHTML = '';

    data.weeks.forEach((week, index) => {
        const completionRate = getCompletionRate(week.actualMileage, week.plannedMileage);
        const isCurrentWeek = index === currentWeekIndex;
        const isCompleted = week.actualMileage >= week.plannedMileage && week.actualMileage > 0;
        const isTaperWeek = taperWeeks.includes(week.weekNum);

        const weekCard = document.createElement('div');
        weekCard.className = 'week-card';
        if (isCurrentWeek) weekCard.classList.add('current-week');
        if (isCompleted) weekCard.classList.add('completed-week');

        let badgeHtml = '';
        if (isCurrentWeek) {
            badgeHtml = '<span class="week-badge current">本周</span>';
        } else if (isCompleted) {
            badgeHtml = '<span class="week-badge completed">已完成</span>';
        } else if (isTaperWeek) {
            badgeHtml = '<span class="week-badge taper">减量周</span>';
        }

        let rateClass = 'danger';
        if (completionRate >= 90) rateClass = 'success';
        else if (completionRate >= 70) rateClass = 'warning';

        weekCard.innerHTML = `
            <div class="week-header">
                <div>
                    <div class="week-number">第 ${week.weekNum} 周</div>
                    <div class="week-date">${formatDateDisplay(week.startDate)} 开始</div>
                </div>
                ${badgeHtml}
            </div>
            <div class="training-types">
                <div class="training-type long">
                    <div class="training-type-label">长跑</div>
                    <div class="training-type-value">${week.trainingType.longRun} km</div>
                </div>
                <div class="training-type speed">
                    <div class="training-type-label">速度跑</div>
                    <div class="training-type-value">${week.trainingType.speedRun} km</div>
                </div>
                <div class="training-type recovery">
                    <div class="training-type-label">恢复跑</div>
                    <div class="training-type-value">${week.trainingType.recoveryRun} km</div>
                </div>
            </div>
            <div class="week-mileage">
                <span class="mileage-label">计划里程</span>
                <span class="mileage-value">${week.plannedMileage.toFixed(1)}<span class="mileage-unit">km</span></span>
            </div>
            <div class="actual-input-group">
                <label for="actual-${index}">实际完成</label>
                <input type="number" id="actual-${index}" class="actual-input" 
                    data-week-index="${index}" 
                    value="${week.actualMileage || ''}" 
                    placeholder="0"
                    min="0"
                    step="0.1">
                <span class="mileage-unit" style="margin-right:4px;">km</span>
            </div>
            <div class="completion-rate">
                <span class="completion-label">完成率</span>
                <span class="completion-value ${rateClass}" id="rate-${index}">${completionRate.toFixed(0)}%</span>
            </div>
        `;

        container.appendChild(weekCard);
    });

    container.querySelectorAll('.actual-input').forEach(input => {
        input.addEventListener('change', handleActualMileageChange);
        input.addEventListener('input', handleActualMileageInput);
    });
}

function handleActualMileageInput(e) {
    const index = parseInt(e.target.dataset.weekIndex);
    const value = parseFloat(e.target.value) || 0;

    const week = currentData.weeks[index];
    const rate = getCompletionRate(value, week.plannedMileage);
    const rateEl = document.getElementById(`rate-${index}`);

    rateEl.textContent = `${rate.toFixed(0)}%`;
    rateEl.className = 'completion-value';
    if (rate >= 90) rateEl.classList.add('success');
    else if (rate >= 70) rateEl.classList.add('warning');
    else rateEl.classList.add('danger');
}

function handleActualMileageChange(e) {
    const index = parseInt(e.target.dataset.weekIndex);
    let value = parseFloat(e.target.value);

    if (isNaN(value) || value < 0) {
        value = 0;
        e.target.value = '';
    }

    updateActualMileage(index, value);
}

function updateActualMileage(weekIndex, mileage) {
    currentData.weeks[weekIndex].actualMileage = Math.round(mileage * 10) / 10;
    currentData.weeks[weekIndex].completed = currentData.weeks[weekIndex].actualMileage >= currentData.weeks[weekIndex].plannedMileage;

    saveData(currentData);
    renderStats(currentData);
    renderChart(currentData);
    renderWeeksTable(currentData);
}

document.addEventListener('DOMContentLoaded', initApp);
