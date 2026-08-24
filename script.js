// Initial Theme Check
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

const metricFieldMap = [
  { key: 'year', label: 'Year', align: 'left' },
  { key: 'births', label: 'Number of births', align: 'right' },
  { key: 'deaths', label: 'Death toll', align: 'right' },
  { key: 'infantDeaths', label: 'Number of infant deaths', align: 'right' },
  { key: 'maternalDeaths', label: 'Number of maternal deaths', align: 'right' },
  { key: 'birthRate', label: 'Birth rate', align: 'right' },
  { key: 'mortalityRate', label: 'Mortality rate', align: 'right' },
  { key: 'infantMortalityRate', label: 'Infant mortality rate', align: 'right' },
  { key: 'maternalMortalityRate', label: 'Maternal mortality rate', align: 'right' }
];

const allYears = rawData.map(d => d.year);
let selectedYears = [...allYears];
let chartInstances = {};

// CUSTOM CANVAS PLUGIN FOR PIE CHART
const pieCalloutPlugin = {
  id: 'pieCalloutPlugin',
  afterDraw(chart) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    if (!meta || !meta.data || meta.data.length === 0 || chart._isDestroyed) return;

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

      const offset = 18;
      const x1 = x + Math.cos(midAngle) * outerRadius;
      const y1 = y + Math.sin(midAngle) * outerRadius;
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
    if (container && !container.contains(e.target)) {
      const menu = document.getElementById('yearDropdownMenu');
      if (menu) menu.classList.add('hidden');
    }
  });
});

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
    sunIcon?.classList.remove('hidden');
    moonIcon?.classList.add('hidden');
    if (toggleText) toggleText.innerText = 'Light Mode';
  } else {
    sunIcon?.classList.add('hidden');
    moonIcon?.classList.remove('hidden');
    if (toggleText) toggleText.innerText = 'Dark Mode';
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

function initYearCheckboxList() {
  const container = document.getElementById('yearCheckboxList');
  if (!container) return;
  container.innerHTML = allYears.map(year => `
    <label class="flex items-center px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded cursor-pointer text-xs text-slate-700 dark:text-slate-200">
      <input type="checkbox" value="${year}" checked onchange="onYearCheckboxChange()" class="year-checkbox rounded text-blue-600 focus:ring-blue-500 mr-2">
      Year ${year}
    </label>
  `).join('');
}

function toggleYearDropdown(e) {
  e.stopPropagation();
  const menu = document.getElementById('yearDropdownMenu');
  if (menu) menu.classList.toggle('hidden');
}

function onYearCheckboxChange() {
  const checkboxes = document.querySelectorAll('.year-checkbox');
  selectedYears = Array.from(checkboxes).filter(cb => cb.checked).map(cb => parseInt(cb.value));
  
  const selectAllCb = document.getElementById('selectAllYears');
  if (selectAllCb) {
    selectAllCb.checked = selectedYears.length === allYears.length;
    selectAllCb.indeterminate = selectedYears.length > 0 && selectedYears.length < allYears.length;
  }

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
  if (!btnText) return;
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

function initCharts() {
  const labels = rawData.map(d => d.year);
  const bluePalette = ['#0f172a', '#1e3a8a', '#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa'];
  const isDark = document.documentElement.classList.contains('dark');
  const textColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  const pieElem = document.getElementById('pieChart');
  if (pieElem) {
    chartInstances.pie = new Chart(pieElem, {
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
  }

  const stackedElem = document.getElementById('stackedColumnChart');
  if (stackedElem) {
    chartInstances.stacked = new Chart(stackedElem, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Infant Deaths (Count)',
            data: rawData.map(d => d.infantDeaths),
            backgroundColor: 'rgba(37, 99, 235, 0.65)',
            borderColor: '#1d4ed8',
            borderWidth: 1.5
          },
          {
            label: 'Maternal Deaths (Count)',
            data: rawData.map(d => d.maternalDeaths),
            backgroundColor: 'rgba(56, 189, 248, 0.85)',
            borderColor: '#0284c7',
            borderWidth: 1.5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { stacked: true, grid: { display: false }, ticks: { color: textColor } },
          y: { stacked: true, beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor } }
        },
        plugins: { legend: { position: 'top', labels: { color: textColor } } }
      }
    });
  }

  const scatterElem = document.getElementById('scatterChart');
  if (scatterElem) {
    chartInstances.scatter = new Chart(scatterElem, {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Yearly Pairs (Births vs Deaths)',
          data: rawData.map(d => ({ x: d.births, y: d.deaths, year: d.year })),
          backgroundColor: '#3b82f6',
          pointRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { title: { display: true, text: 'Live Births', color: textColor }, grid: { color: gridColor }, ticks: { color: textColor } },
          y: { title: { display: true, text: 'Death Toll', color: textColor }, grid: { color: gridColor }, ticks: { color: textColor } }
        }
      }
    });
  }

  const lineElem = document.getElementById('lineChart');
  if (lineElem) {
    chartInstances.line = new Chart(lineElem, {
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
            borderWidth: 3
          },
          {
            label: 'Death Toll',
            data: rawData.map(d => d.deaths),
            borderColor: '#38bdf8',
            backgroundColor: '#38bdf8',
            borderDash: [5, 5],
            tension: 0.3,
            borderWidth: 2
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
  }

  const areaElem = document.getElementById('areaChart');
  if (areaElem) {
    chartInstances.area = new Chart(areaElem, {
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
}

// MAIN FILTER & SEARCH ENGINE
function applyFilters() {
  const metricElem = document.getElementById('metricFilter');
  const searchElem = document.getElementById('searchInput');
  const metricVal = metricElem ? metricElem.value : 'ALL';
  const searchVal = searchElem ? searchElem.value.toLowerCase().trim() : '';

  // 1. Filter rows by selected years from checkboxes
  let yearFilteredData = rawData.filter(row => selectedYears.includes(row.year));

  // 2. Determine active columns to display
  let activeColumns = [];

  if (!searchVal) {
    activeColumns = metricFieldMap.map(m => m.key);
  } else {
    metricFieldMap.forEach(field => {
      const labelLower = field.label.toLowerCase();
      
      if (searchVal === 'rate' && labelLower.includes('rate')) {
        activeColumns.push(field.key);
      } else if (searchVal === 'toll' && labelLower.includes('toll')) {
        activeColumns.push(field.key);
      } else if (searchVal === 'infant' && labelLower.includes('infant')) {
        activeColumns.push(field.key);
      } else if (searchVal === 'maternal' && labelLower.includes('maternal')) {
        activeColumns.push(field.key);
      } else if (labelLower.includes(searchVal)) {
        activeColumns.push(field.key);
      }
    });

    const isValueMatch = yearFilteredData.some(row => 
      Object.values(row).some(val => val.toString().toLowerCase().includes(searchVal))
    );

    if (activeColumns.length === 0 && isValueMatch) {
      activeColumns = metricFieldMap.map(m => m.key);
    } else if (activeColumns.length > 0 && !activeColumns.includes('year')) {
      activeColumns.unshift('year');
    }
  }

  // 3. Filter rows when searching specific numeric values
  let finalData = yearFilteredData.filter(row => {
    if (!searchVal) return true;
    
    // If searching for specific column labels, show all rows for those columns
    if (activeColumns.length < metricFieldMap.length && activeColumns.length > 0) return true;

    // If searching for numbers, filter rows matching the search value
    return Object.values(row).some(val => val.toString().toLowerCase().includes(searchVal));
  });

  renderDynamicTable(finalData, activeColumns, searchVal);
  updateKPIs(finalData);
  updateChartsByContext(finalData, metricVal, searchVal);
}

function resetFilters() {
  const checkboxes = document.querySelectorAll('.year-checkbox');
  checkboxes.forEach(cb => cb.checked = true);
  selectedYears = [...allYears];
  const selectAllCb = document.getElementById('selectAllYears');
  if (selectAllCb) {
    selectAllCb.checked = true;
    selectAllCb.indeterminate = false;
  }
  const metricElem = document.getElementById('metricFilter');
  const searchElem = document.getElementById('searchInput');
  if (metricElem) metricElem.value = 'ALL';
  if (searchElem) searchElem.value = '';
  
  updateYearDropdownText();
  applyFilters();
}

function updateKPIs(data) {
  const totalBirthsElem = document.getElementById('kpiTotalBirths');
  if (!totalBirthsElem) return;

  if (data.length === 0) {
    totalBirthsElem.innerText = '0';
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

  totalBirthsElem.innerText = totalBirths.toLocaleString();
  document.getElementById('kpiTotalDeaths').innerText = totalDeaths.toLocaleString();
  document.getElementById('kpiAvgBirthRate').innerText = avgBirthRate;
  document.getElementById('kpiAvgMortalityRate').innerText = avgMortalityRate;

  document.getElementById('kpiMaxBirthYear').innerText = maxBirthRow.year;
  document.getElementById('kpiMaxBirthVal').innerText = `${maxBirthRow.births.toLocaleString()} births`;

  document.getElementById('kpiMaxDeathYear').innerText = maxDeathRow.year;
  document.getElementById('kpiMaxDeathVal').innerText = `${maxDeathRow.deaths.toLocaleString()} deaths`;
}

function updateChartsByContext(data, categoryFilter, searchVal = '') {
  const labels = data.map(d => d.year);
  
  let showBirths = true;
  let showDeaths = true;
  let showInfant = true;
  let showMaternal = true;
  let showScatter = true;

  if (categoryFilter === 'BIRTHS') {
    showDeaths = false; showInfant = false; showMaternal = false;
  } else if (categoryFilter === 'MORTALITY') {
    showBirths = false;
  }

  if (searchVal) {
    if (searchVal === 'toll') {
      showBirths = false; showDeaths = true; showInfant = false; showMaternal = false; showScatter = false;
    } else if (searchVal === 'rate') {
      showBirths = true; showDeaths = true; showInfant = false; showMaternal = false; showScatter = false;
    } else if (searchVal === 'infant') {
      showBirths = false; showDeaths = false; showInfant = true; showMaternal = false; showScatter = false;
    } else if (searchVal === 'maternal') {
      showBirths = false; showDeaths = false; showInfant = false; showMaternal = true; showScatter = false;
    } else if (searchVal.includes('birth')) {
      showBirths = true; showDeaths = false; showInfant = false; showMaternal = false; showScatter = true;
    } else if (searchVal.includes('death') || searchVal.includes('mortality')) {
      showBirths = false; showDeaths = true; showInfant = true; showMaternal = true; showScatter = true;
    }
  }

  // 1. Line Chart
  if (chartInstances.line) {
    chartInstances.line.data.labels = labels;
    chartInstances.line.data.datasets[0].hidden = !showBirths;
    chartInstances.line.data.datasets[0].data = data.map(d => d.births);
    chartInstances.line.data.datasets[1].hidden = !showDeaths;
    chartInstances.line.data.datasets[1].data = data.map(d => d.deaths);
    chartInstances.line.update();
  }

  // 2. Pie Chart
  if (chartInstances.pie) {
    chartInstances.pie.data.labels = labels.map(y => `${y}`);
    chartInstances.pie.data.datasets[0].data = showInfant ? data.map(d => d.infantDeaths) : [];
    chartInstances.pie.update();
  }

  // 3. Stacked Bar Chart
  if (chartInstances.stacked) {
    chartInstances.stacked.data.labels = labels;
    chartInstances.stacked.data.datasets[0].hidden = !showInfant;
    chartInstances.stacked.data.datasets[0].data = data.map(d => d.infantDeaths);
    chartInstances.stacked.data.datasets[1].hidden = !showMaternal;
    chartInstances.stacked.data.datasets[1].data = data.map(d => d.maternalDeaths);
    chartInstances.stacked.update();
  }

  // 4. Scatter Chart
  if (chartInstances.scatter) {
    chartInstances.scatter.data.datasets[0].data = showScatter 
      ? data.map(d => ({ x: d.births, y: d.deaths, year: d.year }))
      : [];
    chartInstances.scatter.update();
  }

  // 5. Area Chart
  if (chartInstances.area) {
    chartInstances.area.data.labels = labels;
    chartInstances.area.data.datasets[0].hidden = !showBirths;
    chartInstances.area.data.datasets[0].data = data.map(d => d.birthRate);
    chartInstances.area.data.datasets[1].hidden = !showDeaths;
    chartInstances.area.data.datasets[1].data = data.map(d => d.mortalityRate);
    chartInstances.area.update();
  }
}

// Render dynamic table
function renderDynamicTable(data, activeKeys, searchVal = '') {
  // Comprehensively search for table tbody element
  const tbody = document.getElementById('dataTableBody');
  if (!tbody) return;

  // Find thead from the parent table of tbody
  const tableContainer = tbody.closest('table');
  let thead = tableContainer ? tableContainer.querySelector('thead') : null;
  const countLabel = document.getElementById('recordCount');

  // If thead does not exist, create it
  if (!thead && tableContainer) {
    thead = document.createElement('thead');
    tableContainer.insertBefore(thead, tbody);
  }

  const displayFields = metricFieldMap.filter(f => activeKeys.includes(f.key));
  
  if (countLabel) {
    countLabel.innerText = `${data.length} Record${data.length === 1 ? '' : 's'}`;
  }

  // 1. Render table header (TH)
  if (thead) {
    thead.innerHTML = `
      <tr class="bg-slate-50 dark:bg-slate-700/50 border-b border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        ${displayFields.map(f => `<th class="py-3 px-4 text-${f.align}">${f.label}</th>`).join('')}
      </tr>
    `;
  }

  // 2. Clear previous table content
  tbody.innerHTML = '';

  if (data.length === 0 || displayFields.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="${Math.max(displayFields.length, 1)}" class="py-6 text-center text-slate-400">
          No data found matching your search criteria
        </td>
      </tr>`;
    return;
  }

  const highlightText = (text) => {
    if (!searchVal) return text;
    const regex = new RegExp(`(${searchVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.toString().replace(regex, '<mark class="bg-amber-200 dark:bg-amber-500/40 dark:text-amber-200 px-0.5 rounded">$1</mark>');
  };

  // 3. Render data rows (TD)
  data.forEach(row => {
    const tr = document.createElement('tr');
    tr.className = "hover:bg-slate-50 dark:hover:bg-slate-700/50 transition border-b border-slate-100 dark:border-slate-700 text-slate-700 dark:text-slate-200";
    
    tr.innerHTML = displayFields.map(f => {
      const val = row[f.key];
      const formattedVal = (typeof val === 'number' && f.key !== 'year' && !f.key.toLowerCase().includes('rate')) 
        ? val.toLocaleString() 
        : val;
      
      const cellClass = f.key === 'year' 
        ? 'font-bold text-blue-900 dark:text-blue-400' 
        : (f.align === 'right' ? 'text-right' : '');

      return `<td class="py-3 px-4 ${cellClass}">${highlightText(formattedVal)}</td>`;
    }).join('');

    tbody.appendChild(tr);
  });
}