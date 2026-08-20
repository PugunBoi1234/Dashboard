// Initial Theme Check (Executed before render)
if (localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
  document.documentElement.classList.add('dark');
} else {
  document.documentElement.classList.remove('dark');
}

const rawData = [
  { year: 2018, births: 6685, deaths: 4972, infantDeaths: 33, maternalDeaths: 1, birthRate: 10.4, mortalityRate: 7.7, infantMortalityRate: 4.9, maternalMortalityRate: 15.0 },
  { year: 2019, births: 6083, deaths: 5341, infantDeaths: 34, maternalDeaths: 1, birthRate: 9.4, mortalityRate: 8.3, infantMortalityRate: 5.6, maternalMortalityRate: 16.4 },
  { year: 2020, births: 5985, deaths: 5806, infantDeaths: 24, maternalDeaths: 1, birthRate: 9.3, mortalityRate: 9.0, infantMortalityRate: 4.0, maternalMortalityRate: 16.7 },
  { year: 2021, births: 5711, deaths: 5974, infantDeaths: 32, maternalDeaths: 0, birthRate: 9.28, mortalityRate: 8.87, infantMortalityRate: 5.61, maternalMortalityRate: 0.0 },
  { year: 2022, births: 4956, deaths: 6215, infantDeaths: 24, maternalDeaths: 1, birthRate: 7.7, mortalityRate: 9.7, infantMortalityRate: 4.9, maternalMortalityRate: 20.2 },
  { year: 2023, births: 5262, deaths: 5788, infantDeaths: 17, maternalDeaths: 0, birthRate: 8.2, mortalityRate: 9.1, infantMortalityRate: 3.2, maternalMortalityRate: 0.0 }
];

const allYears = rawData.map(d => d.year);
let selectedYears = [...allYears];
let chartInstances = {};

// CUSTOM CANVAS PLUGIN: Adaptive Colors for Dark/Light Mode
const pieCalloutPlugin = {
  id: 'pieCalloutPlugin',
  afterDraw(chart) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    if (!meta || !meta.data || meta.data.length === 0) return;

    const totalSum = chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
    const isDark = document.documentElement.classList.contains('dark');

    meta.data.forEach((element, index) => {
      if (element.hidden) return;
      
      const { x, y, startAngle, endAngle, outerRadius } = element;
      const midAngle = startAngle + (endAngle - startAngle) / 2;
      const val = chart.data.datasets[0].data[index];
      const label = chart.data.labels[index];
      if (val === undefined || val === null) return;

      const pct = totalSum > 0 ? ((val / totalSum) * 100).toFixed(1) : 0;

      // 1. Draw Numeric Value INSIDE Slice
      const innerRadius = outerRadius * 0.62;
      const innerX = x + Math.cos(midAngle) * innerRadius;
      const innerY = y + Math.sin(midAngle) * innerRadius;

      ctx.save();
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(val.toLocaleString(), innerX, innerY);
      ctx.restore();

      // 2. Draw Leader Line OUTSIDE
      const x1 = x + Math.cos(midAngle) * outerRadius;
      const y1 = y + Math.sin(midAngle) * outerRadius;

      const offset = 18;
      const x2 = x + Math.cos(midAngle) * (outerRadius + offset);
      const y2 = y + Math.sin(midAngle) * (outerRadius + offset);

      const isRight = Math.cos(midAngle) >= 0;
      const stubLen = 14;
      const x3 = x2 + (isRight ? stubLen : -stubLen);
      const y3 = y2;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.strokeStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Render Year Label & Percentage Outside
      ctx.font = '600 11px sans-serif';
      ctx.fillStyle = isDark ? '#f8fafc' : '#1e293b';
      ctx.textAlign = isRight ? 'left' : 'right';
      ctx.textBaseline = 'bottom';
      const textX = x3 + (isRight ? 5 : -5);
      
      ctx.fillText(`${label}`, textX, y3 - 1);
      
      ctx.font = '500 10px sans-serif';
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.textBaseline = 'top';
      ctx.fillText(`${pct}%`, textX, y3 + 1);

      ctx.restore();
    });
  }
};

document.addEventListener("DOMContentLoaded", () => {
  updateThemeUI(document.documentElement.classList.contains('dark'));
  initYearCheckboxList();
  initCharts();
  applyFilters();

  document.addEventListener('click', (e) => {
    const container = document.getElementById('yearMultiSelectContainer');
    if (!container.contains(e.target)) {
      document.getElementById('yearDropdownMenu').classList.add('hidden');
    }
  });
});

// DARK MODE TOGGLE LOGIC
function toggleDarkMode() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  updateThemeUI(isDark);
  updateChartsTheme(isDark);
}

function updateThemeUI(isDark) {
  const sunIcon = document.getElementById('themeSunIcon');
  const moonIcon = document.getElementById('themeMoonIcon');
  const toggleText = document.getElementById('themeToggleText');

  if (isDark) {
    sunIcon.classList.remove('hidden');
    moonIcon.classList.add('hidden');
    toggleText.innerText = 'Light Mode';
  } else {
    sunIcon.classList.add('hidden');
    moonIcon.classList.remove('hidden');
    toggleText.innerText = 'Dark Mode';
  }
}

function updateChartsTheme(isDark) {
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  Object.values(chartInstances).forEach(chart => {
    if (!chart) return;
    if (chart.options.scales) {
      if (chart.options.scales.x) {
        if (chart.options.scales.x.ticks) chart.options.scales.x.ticks.color = textColor;
        if (chart.options.scales.x.grid) chart.options.scales.x.grid.color = gridColor;
        if (chart.options.scales.x.title) chart.options.scales.x.title.color = textColor;
      }
      if (chart.options.scales.y) {
        if (chart.options.scales.y.ticks) chart.options.scales.y.ticks.color = textColor;
        if (chart.options.scales.y.grid) chart.options.scales.y.grid.color = gridColor;
        if (chart.options.scales.y.title) chart.options.scales.y.title.color = textColor;
      }
    }
    if (chart.options.plugins && chart.options.plugins.legend && chart.options.plugins.legend.labels) {
      chart.options.plugins.legend.labels.color = textColor;
    }
    chart.update();
  });
}

// MULTI-SELECT YEAR FILTER FUNCTIONS
function initYearCheckboxList() {
  const container = document.getElementById('yearCheckboxList');
  container.innerHTML = allYears.map(year => `
    <label class="flex items-center px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded cursor-pointer text-xs text-slate-700 dark:text-slate-200">
      <input type="checkbox" value="${year}" checked onchange="onYearCheckboxChange()" class="year-checkbox rounded text-blue-600 focus:ring-blue-500 mr-2">
      Year ${year}
    </label>
  `).join('');
}

function toggleYearDropdown(e) {
  e.stopPropagation();
  document.getElementById('yearDropdownMenu').classList.toggle('hidden');
}

function onYearCheckboxChange() {
  const checkboxes = document.querySelectorAll('.year-checkbox');
  selectedYears = Array.from(checkboxes).filter(cb => cb.checked).map(cb => parseInt(cb.value));
  
  const selectAllCb = document.getElementById('selectAllYears');
  selectAllCb.checked = selectedYears.length === allYears.length;
  selectAllCb.indeterminate = selectedYears.length > 0 && selectedYears.length < allYears.length;

  updateYearDropdownText();
  applyFilters();
}

function toggleSelectAllYears(masterCb) {
  const checkboxes = document.querySelectorAll('.year-checkbox');
  checkboxes.forEach(cb => cb.checked = masterCb.checked);
  selectedYears = masterCb.checked ? [...allYears] : [];
  updateYearDropdownText();
  applyFilters();
}

function updateYearDropdownText() {
  const btnText = document.getElementById('yearDropdownText');
  if (selectedYears.length === allYears.length) {
    btnText.innerText = "All Years Selected";
  } else if (selectedYears.length === 0) {
    btnText.innerText = "No Years Selected";
  } else if (selectedYears.length === 1) {
    btnText.innerText = `Year ${selectedYears[0]}`;
  } else {
    btnText.innerText = `${selectedYears.length} Years Selected`;
  }
}

// INITIALIZE CHARTS
function initCharts() {
  const labels = rawData.map(d => d.year);
  const bluePalette = ['#0f172a', '#1e3a8a', '#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa'];
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  // 1. Pie Chart
  chartInstances.pie = new Chart(document.getElementById('pieChart'), {
    type: 'pie',
    data: {
      labels: labels.map(y => `${y}`),
      datasets: [{
        data: rawData.map(d => d.infantDeaths),
        backgroundColor: bluePalette,
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    },
    plugins: [pieCalloutPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 25, bottom: 25, left: 55, right: 55 } },
      plugins: { legend: { display: false } }
    }
  });

  // 2. Translucent Stacked Bar Chart
  chartInstances.stacked = new Chart(document.getElementById('stackedColumnChart'), {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Infant Deaths (Count)',
          data: rawData.map(d => d.infantDeaths),
          backgroundColor: 'rgba(37, 99, 235, 0.65)',
          borderColor: '#1d4ed8',
          borderWidth: 1.5,
          borderRadius: 2
        },
        {
          label: 'Maternal Deaths (Count)',
          data: rawData.map(d => d.maternalDeaths),
          backgroundColor: 'rgba(56, 189, 248, 0.85)',
          borderColor: '#0284c7',
          borderWidth: 1.5,
          borderRadius: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { color: textColor } },
        y: { stacked: true, beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor }, title: { display: true, text: 'Total Count', font: { weight: 'bold' }, color: textColor } }
      },
      plugins: {
        legend: { position: 'top', labels: { color: textColor } },
        tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.raw} person(s)` } }
      }
    }
  });

  // 3. Scatter Chart
  chartInstances.scatter = new Chart(document.getElementById('scatterChart'), {
    type: 'scatter',
    data: {
      datasets: [{
        label: 'Yearly Pairs',
        data: rawData.map(d => ({ x: d.births, y: d.deaths, year: d.year })),
        backgroundColor: '#3b82f6',
        pointRadius: 6,
        pointHoverRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: 'Live Births', font: { size: 11 }, color: textColor }, grid: { color: gridColor }, ticks: { color: textColor } },
        y: { title: { display: true, text: 'Death Toll', font: { size: 11 }, color: textColor }, grid: { color: gridColor }, ticks: { color: textColor } }
      },
      plugins: {
        tooltip: { callbacks: { label: (ctx) => ` ${ctx.raw.year}: ${ctx.raw.x} Births / ${ctx.raw.y} Deaths` } }
      }
    }
  });

  // 4. Line Chart
  chartInstances.line = new Chart(document.getElementById('lineChart'), {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Number of Births',
          data: rawData.map(d => d.births),
          borderColor: '#3b82f6',
          backgroundColor: '#3b82f6',
          tension: 0.3,
          borderWidth: 3,
          pointRadius: 4
        },
        {
          label: 'Death Toll',
          data: rawData.map(d => d.deaths),
          borderColor: '#38bdf8',
          backgroundColor: '#38bdf8',
          borderDash: [5, 5],
          tension: 0.3,
          borderWidth: 2,
          pointRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { color: textColor } } },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: { beginAtZero: false, grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });

  // 5. Area Chart
  chartInstances.area = new Chart(document.getElementById('areaChart'), {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Birth Rate',
          data: rawData.map(d => d.birthRate),
          fill: true,
          backgroundColor: 'rgba(59, 130, 246, 0.25)',
          borderColor: '#3b82f6',
          tension: 0.4
        },
        {
          label: 'Mortality Rate',
          data: rawData.map(d => d.mortalityRate),
          fill: true,
          backgroundColor: 'rgba(14, 165, 233, 0.25)',
          borderColor: '#0ea5e9',
          tension: 0.4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { color: textColor } } },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor } },
        y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor } }
      }
    }
  });
}

// FILTER LOGIC
function applyFilters() {
  const metricVal = document.getElementById('metricFilter').value;
  const searchVal = document.getElementById('searchInput').value.toLowerCase().trim();

  const filteredData = rawData.filter(row => {
    const matchYear = selectedYears.includes(row.year);
    const matchSearch = Object.values(row).some(val => 
      val.toString().toLowerCase().includes(searchVal)
    );
    return matchYear && matchSearch;
  });

  renderTable(filteredData);
  updateKPIs(filteredData);
  updateCharts(filteredData, metricVal);
}

function resetFilters() {
  const checkboxes = document.querySelectorAll('.year-checkbox');
  checkboxes.forEach(cb => cb.checked = true);
  selectedYears = [...allYears];
  document.getElementById('selectAllYears').checked = true;
  document.getElementById('selectAllYears').indeterminate = false;
  document.getElementById('metricFilter').value = 'ALL';
  document.getElementById('searchInput').value = '';
  updateYearDropdownText();
  applyFilters();
}

function updateKPIs(data) {
  if (data.length === 0) {
    document.getElementById('kpiTotalBirths').innerText = '0';
    document.getElementById('kpiTotalDeaths').innerText = '0';
    document.getElementById('kpiAvgBirthRate').innerText = '0.0';
    document.getElementById('kpiAvgMortalityRate').innerText = '0.0';
    document.getElementById('kpiMaxBirthYear').innerText = '-';
    document.getElementById('kpiMaxBirthVal').innerText = '0 births';
    document.getElementById('kpiMaxDeathYear').innerText = '-';
    document.getElementById('kpiMaxDeathVal').innerText = '0 deaths';
    return;
  }

  const totalBirths = data.reduce((acc, curr) => acc + curr.births, 0);
  const totalDeaths = data.reduce((acc, curr) => acc + curr.deaths, 0);
  const avgBirthRate = (data.reduce((acc, curr) => acc + curr.birthRate, 0) / data.length).toFixed(2);
  const avgMortalityRate = (data.reduce((acc, curr) => acc + curr.mortalityRate, 0) / data.length).toFixed(2);

  const maxBirthRow = data.reduce((max, curr) => curr.births > max.births ? curr : max, data[0]);
  const maxDeathRow = data.reduce((max, curr) => curr.deaths > max.deaths ? curr : max, data[0]);

  document.getElementById('kpiTotalBirths').innerText = totalBirths.toLocaleString();
  document.getElementById('kpiTotalDeaths').innerText = totalDeaths.toLocaleString();
  document.getElementById('kpiAvgBirthRate').innerText = avgBirthRate;
  document.getElementById('kpiAvgMortalityRate').innerText = avgMortalityRate;

  document.getElementById('kpiMaxBirthYear').innerText = maxBirthRow.year;
  document.getElementById('kpiMaxBirthVal').innerText = `${maxBirthRow.births.toLocaleString()} births`;

  document.getElementById('kpiMaxDeathYear').innerText = maxDeathRow.year;
  document.getElementById('kpiMaxDeathVal').innerText = `${maxDeathRow.deaths.toLocaleString()} deaths`;
}

function updateCharts(data, categoryFilter) {
  const labels = data.map(d => d.year);
  const hideDeaths = (categoryFilter === 'BIRTHS');
  const hideBirths = (categoryFilter === 'MORTALITY');

  chartInstances.line.data.labels = labels;
  chartInstances.line.data.datasets[0].hidden = hideDeaths;
  chartInstances.line.data.datasets[0].data = data.map(d => d.births);
  chartInstances.line.data.datasets[1].hidden = hideBirths;
  chartInstances.line.data.datasets[1].data = data.map(d => d.deaths);
  chartInstances.line.update();

  chartInstances.pie.data.labels = labels.map(y => `${y}`);
  chartInstances.pie.data.datasets[0].data = data.map(d => d.infantDeaths);
  chartInstances.pie.update();

  chartInstances.stacked.data.labels = labels;
  chartInstances.stacked.data.datasets[0].data = data.map(d => d.infantDeaths);
  chartInstances.stacked.data.datasets[1].data = data.map(d => d.maternalDeaths);
  chartInstances.stacked.update();

  chartInstances.scatter.data.datasets[0].data = data.map(d => ({ x: d.births, y: d.deaths, year: d.year }));
  chartInstances.scatter.update();

  chartInstances.area.data.labels = labels;
  chartInstances.area.data.datasets[0].hidden = hideDeaths;
  chartInstances.area.data.datasets[0].data = data.map(d => d.birthRate);
  chartInstances.area.data.datasets[1].hidden = hideBirths;
  chartInstances.area.data.datasets[1].data = data.map(d => d.mortalityRate);
  chartInstances.area.update();
}

function renderTable(data) {
  const tbody = document.getElementById('dataTableBody');
  const countLabel = document.getElementById('recordCount');
  tbody.innerHTML = '';
  countLabel.innerText = `${data.length} Record${data.length === 1 ? '' : 's'}`;

  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-slate-400">No demographic records found matching criteria</td></tr>`;
    return;
  }

  data.forEach(row => {
    const tr = document.createElement('tr');
    tr.className = "hover:bg-slate-50 dark:hover:bg-slate-700/50 transition border-b border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200";
    tr.innerHTML = `
      <td class="py-3 px-4 font-bold text-blue-900 dark:text-blue-400">${row.year}</td>
      <td class="py-3 px-4 text-right font-medium text-slate-900 dark:text-white">${row.births.toLocaleString()}</td>
      <td class="py-3 px-4 text-right">${row.deaths.toLocaleString()}</td>
      <td class="py-3 px-4 text-right font-medium text-blue-700 dark:text-blue-400">${row.infantDeaths}</td>
      <td class="py-3 px-4 text-right font-medium text-sky-700 dark:text-sky-400">${row.maternalDeaths}</td>
      <td class="py-3 px-4 text-right">${row.birthRate}</td>
      <td class="py-3 px-4 text-right">${row.mortalityRate}</td>
      <td class="py-3 px-4 text-right">${row.infantMortalityRate}</td>
      <td class="py-3 px-4 text-right">${row.maternalMortalityRate}</td>
    `;
    tbody.appendChild(tr);
  });
}