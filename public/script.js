// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.getElementById(tabName).classList.add('active');
        btn.classList.add('active');
    });
});

// Generate One-Way ANOVA inputs
function generateGroupInputs() {
    const numGroups = parseInt(document.getElementById('numGroups').value);
    const container = document.getElementById('groupInputs');
    container.innerHTML = '';

    for (let i = 0; i < numGroups; i++) {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'group-input';
        groupDiv.innerHTML = `
            <h4>Group ${i + 1}</h4>
            <input type="text" placeholder="Enter values separated by commas (e.g., 1.2, 2.3, 3.4)" id="group${i}">
        `;
        container.appendChild(groupDiv);
    }
}

// Generate Two-Way ANOVA inputs
function generateTwoWayInputs() {
    const a = parseInt(document.getElementById('factorALevels').value);
    const b = parseInt(document.getElementById('factorBLevels').value);
    const n = parseInt(document.getElementById('replicates').value);
    const container = document.getElementById('twoWayInputs');
    container.innerHTML = '';

    for (let i = 0; i < a; i++) {
        for (let j = 0; j < b; j++) {
            const cellDiv = document.createElement('div');
            cellDiv.className = 'group-input';
            cellDiv.innerHTML = `
                <h4>A${i + 1}B${j + 1}</h4>
                <input type="text" placeholder="Enter ${n} values separated by commas" id="cell${i}${j}">
            `;
            container.appendChild(cellDiv);
        }
    }
}

// Parse CSV input into array
function parseInput(str) {
    return str.split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v));
}

// Calculate One-Way ANOVA
async function calculateOneWay() {
    try {
        const numGroups = parseInt(document.getElementById('numGroups').value);
        const alpha = parseFloat(document.getElementById('alphaOneWay').value);
        const groups = [];

        for (let i = 0; i < numGroups; i++) {
            const inputValue = document.getElementById(`group${i}`).value;
            const groupData = parseInput(inputValue);
            if (groupData.length < 2) {
                alert(`Group ${i + 1} must have at least 2 values`);
                return;
            }
            groups.push(groupData);
        }

        const response = await fetch('/api/v1/anova/one-way', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ groups, alpha })
        });

        if (!response.ok) throw new Error('API error');
        const result = await response.json();
        displayOneWayResults(result);
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Calculate Two-Way ANOVA
async function calculateTwoWay() {
    try {
        const a = parseInt(document.getElementById('factorALevels').value);
        const b = parseInt(document.getElementById('factorBLevels').value);
        const alpha = parseFloat(document.getElementById('alphaTwoWay').value);
        const includeInteraction = document.getElementById('includeInteraction').checked;
        const data = [];

        for (let i = 0; i < a; i++) {
            const aLevel = [];
            for (let j = 0; j < b; j++) {
                const inputValue = document.getElementById(`cell${i}${j}`).value;
                const cellData = parseInput(inputValue);
                if (cellData.length === 0) {
                    alert(`Cell A${i + 1}B${j + 1} must have values`);
                    return;
                }
                aLevel.push(cellData);
            }
            data.push(aLevel);
        }

        const response = await fetch('/api/v1/anova/two-way', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data, alpha, includeInteraction })
        });

        if (!response.ok) throw new Error('API error');
        const result = await response.json();
        displayTwoWayResults(result);
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Display One-Way Results
function displayOneWayResults(result) {
    const resultsDiv = document.getElementById('oneWayResults');
    resultsDiv.classList.add('show');
    let html = '';

    // Descriptive Stats
    html += '<h3>📈 Descriptive Statistics</h3>';
    html += '<table>';
    html += '<tr><th>Group</th><th>N</th><th>Mean</th><th>Std Dev</th></tr>';
    result.results.descriptiveStats.forEach(stat => {
        html += `<tr><td>Group ${stat.group}</td><td>${stat.n}</td><td>${stat.mean.toFixed(4)}</td><td>${stat.stdDev.toFixed(4)}</td></tr>`;
    });
    html += '</table>';

    // ANOVA Table
    html += '<h3>📊 ANOVA Table</h3>';
    html += '<table>';
    html += '<tr><th>Source</th><th>SS</th><th>df</th><th>MS</th><th>F</th><th>p-value</th></tr>';
    const sources = result.results.anovaTable.sources;
    sources.forEach((src, i) => {
        const f = result.results.anovaTable.F[i] || '-';
        const p = result.results.anovaTable.pValue ? result.results.anovaTable.pValue.toFixed(6) : '-';
        const ms = result.results.anovaTable.MS[i] ? result.results.anovaTable.MS[i].toFixed(4) : '-';
        html += `<tr><td>${src}</td><td>${result.results.anovaTable.SS[i].toFixed(4)}</td><td>${result.results.anovaTable.df[i]}</td><td>${ms}</td><td>${typeof f === 'number' ? f.toFixed(4) : f}</td><td>${typeof p === 'number' ? p : p}</td></tr>`;
    });
    html += '</table>';

    // Effect Size
    html += '<h3>📐 Effect Size</h3>';
    html += `<div class="stat"><span class="stat-label">η² (eta squared):</span><span class="stat-value">${result.results.effectSizes.etaSquared.toFixed(4)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">ω² (omega squared):</span><span class="stat-value">${result.results.effectSizes.omegaSquared.toFixed(4)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">Interpretation:</span><span class="stat-value">${result.results.effectSizes.interpretation}</span></div>`;

    // Hypothesis Test
    html += '<h3>🧪 Hypothesis Testing</h3>';
    const isSignificant = result.results.hypothesisTesting.pValue < (parseFloat(document.getElementById('alphaOneWay').value));
    html += `<div class="stat"><span class="stat-label">F-statistic:</span><span class="stat-value">${result.results.hypothesisTesting.fStatistic.toFixed(4)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">p-value:</span><span class="stat-value">${result.results.hypothesisTesting.pValue.toFixed(6)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">Decision:</span><span class="stat-value ${isSignificant ? 'significant' : 'not-significant'}">${result.results.hypothesisTesting.decision}</span></div>`;

    // Post-hoc Tests
    if (result.results.postHocTests) {
        html += '<h3>🔍 Post-hoc Tests (Multiple Comparisons)</h3>';
        html += '<p><strong>Tukey HSD:</strong></p>';
        html += `<div class="stat"><span class="stat-label">HSD:</span><span class="stat-value">${result.results.postHocTests.tukey.hsd.toFixed(4)}</span></div>`;
        html += `<div class="stat"><span class="stat-label">Summary:</span><span class="stat-value">${result.results.postHocTests.tukey.summary}</span></div>`;
    }

    // Step-by-step
    html += '<h3>📝 Step-by-Step Calculations</h3>';
    html += '<div class="step-by-step"><ol>';
    result.results.stepByStep.forEach(step => {
        html += `<li>${step}</li>`;
    });
    html += '</ol></div>';

    resultsDiv.innerHTML = html;
}

// Display Two-Way Results
function displayTwoWayResults(result) {
    const resultsDiv = document.getElementById('twoWayResults');
    resultsDiv.classList.add('show');
    let html = '';

    // ANOVA Table
    html += '<h3>📊 ANOVA Table</h3>';
    html += '<table>';
    html += '<tr><th>Source</th><th>SS</th><th>df</th><th>MS</th><th>F</th><th>p-value</th></tr>';
    const sources = result.results.anovaTable.sources;
    sources.forEach((src, i) => {
        const f = result.results.anovaTable.F[i] || '-';
        const p = result.results.anovaTable.pValue[i] ? result.results.anovaTable.pValue[i].toFixed(6) : '-';
        const ms = result.results.anovaTable.MS[i] ? result.results.anovaTable.MS[i].toFixed(4) : '-';
        html += `<tr><td>${src}</td><td>${result.results.anovaTable.SS[i].toFixed(4)}</td><td>${result.results.anovaTable.df[i]}</td><td>${ms}</td><td>${typeof f === 'number' ? f.toFixed(4) : f}</td><td>${typeof p === 'number' ? p : p}</td></tr>`;
    });
    html += '</table>';

    // Main Effects
    html += '<h3>📈 Main Effects</h3>';
    html += '<h4>Factor A:</h4>';
    const fA = result.results.mainEffects.factorA;
    html += `<div class="stat"><span class="stat-label">F:</span><span class="stat-value">${fA.fStatistic.toFixed(4)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">p-value:</span><span class="stat-value">${fA.pValue.toFixed(6)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">Decision:</span><span class="stat-value ${fA.pValue < 0.05 ? 'significant' : 'not-significant'}">${fA.decision}</span></div>`;

    html += '<h4>Factor B:</h4>';
    const fB = result.results.mainEffects.factorB;
    html += `<div class="stat"><span class="stat-label">F:</span><span class="stat-value">${fB.fStatistic.toFixed(4)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">p-value:</span><span class="stat-value">${fB.pValue.toFixed(6)}</span></div>`;
    html += `<div class="stat"><span class="stat-label">Decision:</span><span class="stat-value ${fB.pValue < 0.05 ? 'significant' : 'not-significant'}">${fB.decision}</span></div>`;

    // Interaction
    if (result.results.interaction) {
        html += '<h4>Interaction (A × B):</h4>';
        const inter = result.results.interaction;
        html += `<div class="stat"><span class="stat-label">F:</span><span class="stat-value">${inter.fStatistic.toFixed(4)}</span></div>`;
        html += `<div class="stat"><span class="stat-label">p-value:</span><span class="stat-value">${inter.pValue.toFixed(6)}</span></div>`;
        html += `<div class="stat"><span class="stat-label">Decision:</span><span class="stat-value ${inter.pValue < 0.05 ? 'significant' : 'not-significant'}">${inter.decision}</span></div>`;
    }

    // Step-by-step
    html += '<h3>📝 Step-by-Step Calculations</h3>';
    html += '<div class="step-by-step"><ol>';
    result.results.stepByStep.forEach(step => {
        html += `<li>${step}</li>`;
    });
    html += '</ol></div>';

    resultsDiv.innerHTML = html;
}

// Initialize
generatGroupInputs();
generateTwoWayInputs();

function generateGroupInputs() {
    const numGroups = parseInt(document.getElementById('numGroups').value);
    const container = document.getElementById('groupInputs');
    container.innerHTML = '';

    for (let i = 0; i < numGroups; i++) {
        const groupDiv = document.createElement('div');
        groupDiv.className = 'group-input';
        groupDiv.innerHTML = `
            <h4>Group ${i + 1}</h4>
            <input type="text" placeholder="Enter values separated by commas (e.g., 1.2, 2.3, 3.4)" id="group${i}">
        `;
        container.appendChild(groupDiv);
    }
}

function generateTwoWayInputs() {
    const a = parseInt(document.getElementById('factorALevels').value);
    const b = parseInt(document.getElementById('factorBLevels').value);
    const n = parseInt(document.getElementById('replicates').value);
    const container = document.getElementById('twoWayInputs');
    container.innerHTML = '';

    for (let i = 0; i < a; i++) {
        for (let j = 0; j < b; j++) {
            const cellDiv = document.createElement('div');
            cellDiv.className = 'group-input';
            cellDiv.innerHTML = `
                <h4>A${i + 1}B${j + 1}</h4>
                <input type="text" placeholder="Enter ${n} values separated by commas" id="cell${i}${j}">
            `;
            container.appendChild(cellDiv);
        }
    }
}
