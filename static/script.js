let charts = {
    visualInception: null,
    decomposition: null,
    stationarity: null
};

let currentView = {
    inception: 'original',
    decomposition: 'all'
};

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    loadStats();
    loadVisualInception();
    loadDecomposition();
    loadStationarity();
    setupEventListeners();
});

// Load statistics
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const stats = await response.json();
        
        document.getElementById('total-records').textContent = stats.total_records.toLocaleString();
        document.getElementById('mean-value').textContent = Math.round(stats.mean).toLocaleString();
        document.getElementById('max-value').textContent = Math.round(stats.max).toLocaleString();
        document.getElementById('min-value').textContent = Math.round(stats.min).toLocaleString();
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Load Visual Inception Chart
async function loadVisualInception() {
    try {
        if (currentView.inception === 'original') {
            const response = await fetch('/api/data');
            const data = await response.json();
            renderVisualInception(data, 'original');
        } else {
            const response = await fetch('/api/resampled');
            const data = await response.json();
            renderVisualInception(data, 'resampled');
        }
    } catch (error) {
        console.error('Error loading visual inception:', error);
    }
}

// Render Visual Inception Chart
function renderVisualInception(data, type) {
    const ctx = document.getElementById('visualInceptionChart').getContext('2d');
    
    if (charts.visualInception) {
        charts.visualInception.destroy();
    }
    
    const datasets = [];
    
    if (type === 'original') {
        datasets.push({
            label: 'AirPassengers - Data Asli (Monthly)',
            data: data.passengers,
            borderColor: 'rgba(102, 126, 234, 1)',
            backgroundColor: 'rgba(102, 126, 234, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 5,
        });
    } else {
        datasets.push({
            label: 'Data Asli',
            data: data.passengers_original,
            borderColor: 'rgba(102, 126, 234, 1)',
            backgroundColor: 'rgba(102, 126, 234, 0.1)',
            borderWidth: 3,
            fill: false,
            tension: 0.4,
            pointRadius: 0,
        });
        datasets.push({
            label: 'Resampled (rule=M)',
            data: data.passengers_resampled,
            borderColor: 'rgba(245, 87, 108, 1)',
            backgroundColor: 'rgba(245, 87, 108, 0.1)',
            borderWidth: 3,
            borderDash: [5, 5],
            fill: false,
            tension: 0.4,
            pointRadius: 0,
        });
    }
    
    charts.visualInception = new Chart(ctx, {
        type: 'line',
        data: {
            labels: type === 'original' ? data.dates : data.dates_original,
            datasets: datasets
        },
        options: getChartOptions('Number of Passengers')
    });
}

// Load Decomposition Chart
async function loadDecomposition() {
    try {
        const response = await fetch('/api/decomposition');
        const data = await response.json();
        renderDecomposition(data, currentView.decomposition);
    } catch (error) {
        console.error('Error loading decomposition:', error);
    }
}

// Render Decomposition Chart
function renderDecomposition(data, view) {
    const ctx = document.getElementById('decompositionChart').getContext('2d');
    
    if (charts.decomposition) {
        charts.decomposition.destroy();
    }
    
    const datasets = [];
    
    if (view === 'all') {
        datasets.push(
            {
                label: 'Observed',
                data: data.observed,
                borderColor: 'rgba(102, 126, 234, 1)',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointRadius: 0,
            },
            {
                label: 'Trend',
                data: data.trend,
                borderColor: 'rgba(245, 87, 108, 1)',
                backgroundColor: 'rgba(245, 87, 108, 0.1)',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointRadius: 0,
            },
            {
                label: 'Seasonal',
                data: data.seasonal,
                borderColor: 'rgba(67, 233, 123, 1)',
                backgroundColor: 'rgba(67, 233, 123, 0.1)',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointRadius: 0,
            },
            {
                label: 'Residual',
                data: data.residual,
                borderColor: 'rgba(79, 172, 254, 1)',
                backgroundColor: 'rgba(79, 172, 254, 0.1)',
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointRadius: 0,
            }
        );
    } else if (view === 'trend') {
        datasets.push({
            label: 'Trend',
            data: data.trend,
            borderColor: 'rgba(245, 87, 108, 1)',
            backgroundColor: 'rgba(245, 87, 108, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
        });
    } else if (view === 'seasonal') {
        datasets.push({
            label: 'Seasonal',
            data: data.seasonal,
            borderColor: 'rgba(67, 233, 123, 1)',
            backgroundColor: 'rgba(67, 233, 123, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
        });
    } else if (view === 'residual') {
        datasets.push({
            label: 'Residual',
            data: data.residual,
            borderColor: 'rgba(79, 172, 254, 1)',
            backgroundColor: 'rgba(79, 172, 254, 0.1)',
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointRadius: 0,
        });
    }
    
    charts.decomposition = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.dates,
            datasets: datasets
        },
        options: getChartOptions('Value')
    });
}

// Load Stationarity Chart
async function loadStationarity() {
    try {
        console.log('Loading stationarity data...');
        const response = await fetch('/api/stationarity');
        
        // Check response status
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Stationarity data received:', data);
        
        // Check if there's an error in the response
        if (data.error) {
            console.error('API Error:', data.error);
            document.getElementById('adf-statistic').textContent = 'Error';
            document.getElementById('adf-pvalue').textContent = 'Error';
            document.getElementById('stationarity-status').textContent = data.error || 'Error loading data';
            document.getElementById('stationarity-status').style.color = '#f5576c';
            document.getElementById('critical-1').textContent = '-';
            document.getElementById('critical-5').textContent = '-';
            document.getElementById('critical-10').textContent = '-';
            return;
        }
        
        renderStationarity(data);
        
        // Update stationarity info
        const adfStatEl = document.getElementById('adf-statistic');
        const pValueEl = document.getElementById('adf-pvalue');
        
        if (data.adf_statistic !== undefined && data.adf_statistic !== null) {
            adfStatEl.textContent = data.adf_statistic.toFixed(4);
        } else {
            adfStatEl.textContent = 'N/A';
            console.warn('ADF statistic is undefined');
        }
        
        if (data.p_value !== undefined && data.p_value !== null) {
            pValueEl.textContent = data.p_value.toFixed(6);
        } else {
            pValueEl.textContent = 'N/A';
            console.warn('p-value is undefined');
        }
        
        // Update critical values
        if (data.critical_values) {
            const crit1 = data.critical_values['1%'];
            const crit5 = data.critical_values['5%'];
            const crit10 = data.critical_values['10%'];
            
            document.getElementById('critical-1').textContent = crit1 !== undefined && crit1 !== null ? crit1.toFixed(4) : '-';
            document.getElementById('critical-5').textContent = crit5 !== undefined && crit5 !== null ? crit5.toFixed(4) : '-';
            document.getElementById('critical-10').textContent = crit10 !== undefined && crit10 !== null ? crit10.toFixed(4) : '-';
        } else {
            document.getElementById('critical-1').textContent = '-';
            document.getElementById('critical-5').textContent = '-';
            document.getElementById('critical-10').textContent = '-';
        }
        
        const statusEl = document.getElementById('stationarity-status');
        if (data.is_stationary !== undefined) {
            if (data.is_stationary) {
                statusEl.textContent = 'Stationary ✓';
                statusEl.style.color = '#43e97b';
            } else {
                statusEl.textContent = 'Non-Stationary ✗';
                statusEl.style.color = '#f5576c';
            }
        } else {
            statusEl.textContent = 'Unknown';
            statusEl.style.color = '#a0a0b8';
        }
        
        console.log('Stationarity info updated successfully');
    } catch (error) {
        console.error('Error loading stationarity:', error);
        document.getElementById('adf-statistic').textContent = 'Error';
        document.getElementById('adf-pvalue').textContent = 'Error';
        document.getElementById('stationarity-status').textContent = 'Error: ' + error.message;
        document.getElementById('stationarity-status').style.color = '#f5576c';
    }
}

// Render Stationarity Chart
function renderStationarity(data) {
    const ctx = document.getElementById('stationarityChart').getContext('2d');
    
    if (charts.stationarity) {
        charts.stationarity.destroy();
    }
    
    charts.stationarity = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.dates,
            datasets: [
                {
                    label: 'Original Data',
                    data: data.original,
                    borderColor: 'rgba(102, 126, 234, 1)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    tension: 0.4,
                    pointRadius: 0,
                },
                {
                    label: 'Rolling Mean',
                    data: data.rolling_mean,
                    borderColor: 'rgba(245, 87, 108, 1)',
                    backgroundColor: 'rgba(245, 87, 108, 0.1)',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    fill: false,
                    tension: 0.4,
                    pointRadius: 0,
                },
                {
                    label: 'Rolling Std',
                    data: data.rolling_std,
                    borderColor: 'rgba(67, 233, 123, 1)',
                    backgroundColor: 'rgba(67, 233, 123, 0.1)',
                    borderWidth: 2,
                    borderDash: [10, 5],
                    fill: false,
                    tension: 0.4,
                    pointRadius: 0,
                }
            ]
        },
        options: getChartOptions('Value')
    });
}

// Get common chart options
function getChartOptions(yAxisLabel) {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top',
                labels: {
                    color: '#a0a0b8',
                    font: {
                        family: 'Inter',
                        size: 12,
                        weight: '500'
                    },
                    padding: 15,
                    usePointStyle: true,
                }
            },
            tooltip: {
                backgroundColor: 'rgba(26, 26, 46, 0.95)',
                titleColor: '#ffffff',
                bodyColor: '#a0a0b8',
                borderColor: '#667eea',
                borderWidth: 1,
                padding: 12,
                displayColors: true,
                callbacks: {
                    label: function(context) {
                        return `${context.dataset.label}: ${context.parsed.y.toLocaleString('en-US', {maximumFractionDigits: 2})}`;
                    }
                },
                titleFont: {
                    family: 'Inter',
                    size: 14,
                    weight: '600'
                },
                bodyFont: {
                    family: 'Inter',
                    size: 12
                }
            }
        },
        scales: {
            x: {
                grid: {
                    color: 'rgba(45, 45, 68, 0.5)',
                    drawBorder: false,
                },
                ticks: {
                    color: '#a0a0b8',
                    font: {
                        family: 'Inter',
                        size: 11
                    },
                    maxRotation: 45,
                    minRotation: 45
                }
            },
            y: {
                grid: {
                    color: 'rgba(45, 45, 68, 0.5)',
                    drawBorder: false,
                },
                ticks: {
                    color: '#a0a0b8',
                    font: {
                        family: 'Inter',
                        size: 11
                    },
                    callback: function(value) {
                        return value.toLocaleString('en-US', {maximumFractionDigits: 2});
                    }
                },
                beginAtZero: false
            }
        },
        interaction: {
            intersect: false,
            mode: 'index'
        },
        animation: {
            duration: 1000,
            easing: 'easeInOutQuart'
        }
    };
}

// Setup event listeners
function setupEventListeners() {
    // Visual Inception controls
    document.getElementById('btn-original').addEventListener('click', function() {
        currentView.inception = 'original';
        document.getElementById('btn-original').classList.add('active');
        document.getElementById('btn-resampled').classList.remove('active');
        loadVisualInception();
    });
    
    document.getElementById('btn-resampled').addEventListener('click', function() {
        currentView.inception = 'resampled';
        document.getElementById('btn-resampled').classList.add('active');
        document.getElementById('btn-original').classList.remove('active');
        loadVisualInception();
    });
    
    // Decomposition controls
    document.getElementById('btn-all-components').addEventListener('click', function() {
        currentView.decomposition = 'all';
        updateDecompositionButtons('btn-all-components');
        loadDecomposition();
    });
    
    document.getElementById('btn-trend').addEventListener('click', function() {
        currentView.decomposition = 'trend';
        updateDecompositionButtons('btn-trend');
        loadDecomposition();
    });
    
    document.getElementById('btn-seasonal').addEventListener('click', function() {
        currentView.decomposition = 'seasonal';
        updateDecompositionButtons('btn-seasonal');
        loadDecomposition();
    });
    
    document.getElementById('btn-residual').addEventListener('click', function() {
        currentView.decomposition = 'residual';
        updateDecompositionButtons('btn-residual');
        loadDecomposition();
    });
}

function updateDecompositionButtons(activeId) {
    const buttons = ['btn-all-components', 'btn-trend', 'btn-seasonal', 'btn-residual'];
    buttons.forEach(id => {
        const btn = document.getElementById(id);
        if (id === activeId) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}
