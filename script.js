// App Core States
let playing11 = [];
let matchHistory = JSON.parse(localStorage.getItem('cricketMatchHistory')) || [];

const roleIcons = {
    'Batsman': '🏏',
    'Wicket-Keeper Batsman': '🧤🏏',
    'Wicket-Keeper': '🧤',
    'All-Rounder': '🏏🥎',
    'Bowler': '🥎'
};

let currentOpponent = "";
let currentMatchDate = "";

// Tab Management
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    document.getElementById(tabId).classList.add('active');
    event.currentTarget.classList.add('active');

    if(tabId === 'history-tab') {
        renderHistoryList();
    }
}

// Match Scheduler Form Submission
document.getElementById('match-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const opponent = document.getElementById('opponent').value;
    const matchDate = document.getElementById('match-date').value;
    
    if (!matchDate) return;

    currentMatchDate = new Date(matchDate).toLocaleString('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'
    });
    currentOpponent = "Vs " + opponent;

    document.getElementById('view-opponent').innerText = currentOpponent;
    document.getElementById('view-date').innerText = currentMatchDate;
    document.getElementById('match-details-display').classList.remove('hidden');
});

// Save Player Form
function savePlayer() {
    const playerInput = document.getElementById('squad-player');
    const roleInput = document.getElementById('player-role');
    const editIndexInput = document.getElementById('edit-index');
    
    let name = playerInput.value.trim();
    const role = roleInput.value;
    const editIndex = parseInt(editIndexInput.value);

    if (name === "") name = "TBD";

    if (editIndex > -1) {
        playing11[editIndex] = { name, role };
        editIndexInput.value = "-1";
        document.getElementById('add-btn').innerText = "Add to 11";
    } else {
        if (playing11.length >= 11) {
            alert('Your Playing 11 is already full!');
            return;
        }
        playing11.push({ name, role });
    }

    playerInput.value = '';
    renderPlaying11();
}

// Render Builder UI List
function renderPlaying11() {
    const ol = document.getElementById('playing-11-list');
    ol.innerHTML = '';

    playing11.forEach((player, index) => {
        const li = document.createElement('li');
        li.setAttribute('draggable', 'true');
        li.setAttribute('data-index', index);
        
        li.addEventListener('dragstart', handleDragStart);
        li.addEventListener('dragover', handleDragOver);
        li.addEventListener('drop', handleDrop);
        li.addEventListener('dragend', handleDragEnd);

        const isTbd = player.name === "TBD";
        const icon = roleIcons[player.role] || '';
        const nameDisplay = isTbd ? `<span class="tbd-text">Blank Slot</span>` : player.name;
        const iconDisplay = isTbd ? '❓' : icon;

        // Note: data-html2canvas-ignore="true" hides the edit/delete buttons from final picture
        li.innerHTML = `
            <div class="player-row">
                <div class="player-info">
                    <span class="role-icon">${iconDisplay}</span>
                    <span>${nameDisplay}</span>
                </div>
                <div class="action-btns" data-html2canvas-ignore="true">
                    <button type="button" class="sm-btn btn-edit" onclick="editPlayer(${index})">✏️</button>
                    <button type="button" class="sm-btn btn-del" onclick="deletePlayer(${index})">❌</button>
                </div>
            </div>
        `;
        ol.appendChild(li);
    });
}

/* Drag Shuffling Engine */
let dragSourceIndex = null;
function handleDragStart(e) {
    this.classList.add('dragging');
    dragSourceIndex = parseInt(this.getAttribute('data-index'));
    e.dataTransfer.effectAllowed = 'move';
}
function handleDragOver(e) { if (e.preventDefault) e.preventDefault(); return false; }
function handleDrop(e) {
    e.stopPropagation();
    const targetIndex = parseInt(this.getAttribute('data-index'));
    if (dragSourceIndex !== targetIndex) {
        const movedItem = playing11.splice(dragSourceIndex, 1)[0];
        playing11.splice(targetIndex, 0, movedItem);
        renderPlaying11();
    }
    return false;
}
function handleDragEnd() { this.classList.remove('dragging'); }

function editPlayer(index) {
    const player = playing11[index];
    document.getElementById('squad-player').value = player.name === "TBD" ? "" : player.name;
    document.getElementById('player-role').value = player.role;
    document.getElementById('edit-index').value = index;
    document.getElementById('add-btn').innerText = "Update Player";
}

function deletePlayer(index) {
    playing11.splice(index, 1);
    renderPlaying11();
}

function clearTeam() {
    playing11 = [];
    document.getElementById('edit-index').value = "-1";
    document.getElementById('add-btn').innerText = "Add to 11";
    renderPlaying11();
}

/* --- Screenshot Engine (Saves Entire Squad Section as Crisp JPEG) --- */
function takeSquadScreenshot() {
    if (playing11.length === 0) {
        alert("Build your lineup before taking a screenshot!");
        return;
    }

    const captureTarget = document.getElementById('screenshot-area');

    // Run HTML-to-Canvas compiler render path
    html2canvas(captureTarget, {
        scale: 2,             // Up-scales image quality to ensure fonts and symbols are ultra-crisp
        useCORS: true,        // Prevents canvas security object blocking
        backgroundColor: '#ffffff' // Hardcodes clean card background base fill
    }).then(canvas => {
        // Formats base-64 data string as a high quality JPEG configuration matrix
        const jpegUrl = canvas.toDataURL('image/jpeg', 0.95);
        
        // Formats file anchor attachment trigger dynamically
        const fileLink = document.createElement('a');
        const fileTitle = currentOpponent ? currentOpponent.replace("Vs ", "Squad_vs_") : "Playing_11_Squad";
        
        fileLink.download = `${fileTitle}.jpg`;
        fileLink.href = jpegUrl;
        document.body.appendChild(fileLink);
        fileLink.click();
        fileLink.remove();
    }).catch(error => {
        alert("Failed to render graphic asset download layout automatically.");
        console.error(error);
    });
}

/* History Logs Operations */
function archiveMatch() {
    if (playing11.length === 0) {
        alert("Cannot save an empty team sheet!");
        return;
    }
    const opponentDisplay = currentOpponent || "Vs Unknown Opponent";
    const dateDisplay = currentMatchDate || "No Date Specified";

    const matchRecord = {
        id: Date.now(),
        opponent: opponentDisplay,
        date: dateDisplay,
        squad: [...playing11]
    };

    matchHistory.unshift(matchRecord);
    localStorage.setItem('cricketMatchHistory', JSON.stringify(matchHistory));
    alert("Match saved to history!");
}

function renderHistoryList() {
    const historyContainer = document.getElementById('history-list-container');
    historyContainer.innerHTML = '';

    if (matchHistory.length === 0) {
        historyContainer.innerHTML = `<p class="no-history">No archived matches found yet.</p>`;
        return;
    }

    matchHistory.forEach(match => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'history-item';

        let listItemsHtml = '';
        match.squad.forEach((player) => {
            const icon = roleIcons[player.role] || '🏏';
            listItemsHtml += `<li>${icon} ${player.name === 'TBD' ? 'Blank Slot' : player.name} (${player.role})</li>`;
        });

        itemDiv.innerHTML = `
            <div class="history-header" onclick="toggleAccordion(this)">
                <div><span class="history-title">${match.opponent}</span></div>
                <div>
                    <span class="history-date">${match.date}</span>
                    <span class="history-arrow">▼</span>
                </div>
            </div>
            <div class="history-content"><ol>${listItemsHtml}</ol></div>
        `;
        historyContainer.appendChild(itemDiv);
    });
}

function toggleAccordion(element) {
    element.parentElement.classList.toggle('open');
}

/* Backup Configs */
function backupSquad() {
    if (playing11.length === 0) { alert("Nothing to back up!"); return; }
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(playing11));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "cricket_playing_11_backup.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

function restoreSquad(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            if (Array.isArray(importedData)) {
                playing11 = importedData;
                renderPlaying11();
                alert("Squad config restored!");
            }
        } catch (err) { alert("Error reading backup file."); }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function shareTeamText() {
    if (playing11.length === 0) { alert("Build a team first!"); return; }
    let shareText = `📋 *MATCH SQUAD SHEET* 📋\n${currentOpponent} | ${currentMatchDate}\n\n`;
    playing11.forEach((player, index) => {
        const isTbd = player.name === "TBD";
        const icon = roleIcons[player.role] || '';
        shareText += `${index + 1}. ${isTbd ? '❓ [Blank Slot]' : `${icon} ${player.name}`}\n`;
    });
    navigator.clipboard.writeText(shareText).then(() => { alert('Squad copied to clipboard!'); });
}