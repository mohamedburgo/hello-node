const express = require('express');
const session = require('express-session');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: 'super-secret-office-key',
    resave: false,
    saveUninitialized: true
}));

// --- PRODUCTION ROSTER DATA ---
const users = [
    { username: 'yousef', password: 'password123', role: 'manager', name: 'Yousef' },
    { username: 'ahmed', password: 'password123', role: 'worker', name: 'Ahmed' },
    { username: 'mohamed', password: 'password123', role: 'worker', name: 'Mohamed' },
    { username: 'tarek', password: 'password123', role: 'worker', name: 'Tarek' },
    { username: 'omar', password: 'password123', role: 'worker', name: 'Omar' }
];

let clockedInWorkers = [];
let vacationWorkers = [];
let globalMessage = "Welcome to the new shift! Stay sharp.";
let liveEvents = [];

// Initialize secure communication threads for the team
let chatThreads = {
    ahmed: [],
    mohamed: [],
    tarek: [],
    omar: []
};

function getTimestamp() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// --- CONTRAST PALETTE STYLES ---
const baseStyle = `
<style>
    * { box-sizing: border-box; font-family: '-apple-system', BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0; }
    html, body { background-color: #000000; color: #ffffff; height: 100%; width: 100%; overflow: hidden; position: fixed; display: flex; justify-content: center; }
    .app-viewport { display: flex; flex-direction: column; height: 100%; width: 100%; max-width: 500px; background: #0a0a0a; position: relative; border-left: 1px solid #1f1f1f; border-right: 1px solid #1f1f1f; }
    .app-header { background: #121212; padding: 16px; border-bottom: 1px solid #1f1f1f; display: flex; justify-content: space-between; align-items: center; z-index: 10; }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .app-header h2 { font-size: 16px; color: #ffffff; font-weight: 700; letter-spacing: 0.5px; }
    .logout-btn { color: #ffffff; text-decoration: none; font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 6px; background: #1f1f1f; border: 1px solid #2f2f2f; }
    .live-header-clock { font-size: 12px; background: #1f1f1f; color: #ffffff; padding: 4px 10px; border-radius: 20px; border: 1px solid #2f2f2f; font-family: monospace; font-weight: bold; margin-left: auto; margin-right: 12px; letter-spacing: 0.5px; }
    .main-scrollable { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 16px; -webkit-overflow-scrolling: touch; }
    .logo-container { display: center; justify-content: center; align-items: center; margin-bottom: 12px; }
    .logo-badge-photo-match { background-color: #ffffff; padding: 12px; border-radius: 4px; width: 72px; height: 72px; display: flex; justify-content: center; align-items: center; box-shadow: 0 4px 12px rgba(0,0,0,0.5); }
    .logo-badge-header { background-color: #ffffff; width: 32px; height: 32px; border-radius: 4px; display: flex; justify-content: center; align-items: center; padding: 4px; }
    .logo-svg-exact { width: 100%; height: 100%; color: #000000; fill: #000000; }
    .panel-card { background: #121212; border: 1px solid #1f1f1f; padding: 16px; border-radius: 8px; }
    .panel-card h3 { color: #888888; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px; }
    .employee-list { display: flex; flex-direction: column; gap: 8px; }
    .employee-row { display: flex; align-items: center; background: #161616; border: 1px solid #222222; padding: 12px; border-radius: 6px; cursor: pointer; transition: all 0.15s ease; }
    .employee-row:hover, .employee-row.active-chat { border-color: #ffffff; background: #1f1f1f; }
    .avatar-circle { width: 40px; height: 40px; border-radius: 50%; background: #2a2a2a; display: flex; justify-content: center; align-items: center; font-weight: 700; color: #ffffff; font-size: 14px; margin-right: 12px; border: 1px solid #333333; text-transform: uppercase; }
    .employee-info { flex: 1; min-width: 0; }
    .employee-name { font-size: 15px; font-weight: 600; color: #ffffff; }
    .employee-status { font-size: 12px; color: #aaaaaa; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .status-dot { width: 11px; height: 11px; border-radius: 50%; margin-left: 10px; flex-shrink: 0; }
    .status-dot.green { background-color: #10b981; box-shadow: 0 0 8px #10b981; }
    .status-dot.red { background-color: #ef4444; box-shadow: 0 0 8px #ef4444; }
    .status-dot.yellow { background-color: #f59e0b; box-shadow: 0 0 8px #f59e0b; }
    input { width: 100%; padding: 12px; background: #161616; border: 1px solid #2a2a2a; border-radius: 6px; color: #ffffff; font-size: 14px; }
    input:focus { outline: none; border-color: #ffffff; }
    button { background: #ffffff; color: #000000; border: none; padding: 12px; font-size: 14px; font-weight: 700; border-radius: 6px; cursor: pointer; width: 100%; }
    button:hover { background: #e5e5e5; }
    .chat-container-mobile { display: flex; flex-direction: column; flex: 1; min-height: 320px; background: #0e0e0e; border-radius: 8px; border: 1px solid #1f1f1f; overflow: hidden; }
    .chat-box { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; background: #0a0a0a; }
    .msg-bubble { max-width: 80%; padding: 10px 12px; border-radius: 8px; font-size: 14px; line-height: 1.4; word-wrap: break-word; }
    .msg-bubble.sent { background: #222222; color: #ffffff; align-self: flex-end; border: 1px solid #333333; }
    .msg-bubble.received { background: #121212; color: #dddddd; align-self: flex-start; border: 1px solid #1f1f1f; }
    .msg-time { font-size: 9px; color: #777777; text-align: right; margin-top: 4px; display: block; }
    .chat-footer { padding: 10px; background: #121212; border-top: 1px solid #1f1f1f; display: flex; gap: 8px; align-items: center; }

    #notification-toast { position: fixed; top: 16px; left: 50%; transform: translateX(-50%) translateY(-120px); background: #ffffff; color: #000000; padding: 14px 24px; border-radius: 8px; font-weight: 700; box-shadow: 0 12px 32px rgba(0,0,0,0.8); z-index: 9999; text-align: center; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); font-size: 13px; min-width: 290px; border: 1px solid #e5e5e5; }
    #notification-toast.show { transform: translateX(-50%) translateY(0); }
</style>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
`;

const clockScriptSnippet = `
<script>
    function updateClock() {
        var timeDisplay = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        var element = document.getElementById('header-live-clock');
        if (element) element.innerText = timeDisplay;
    }
    setInterval(updateClock, 1000);
    window.addEventListener('DOMContentLoaded', updateClock);
</script>
`;

const logoSvgSnippet = `
<svg class="logo-svg-exact" viewBox="0 0 100 100">
    <path d="M 72.8 71.2 A 38 38 0 1 1 79.5 61.5" fill="none" stroke="currentColor" stroke-width="11" stroke-linecap="square"/>
    <path d="M 47.5 70.5 L 61.5 56.5 L 72.5 67.5 L 59 81 Z" fill="currentColor"/>
    <rect x="56" y="66" width="7" height="7" transform="rotate(-45 59.5 69.5)" fill="#ffffff"/>
    <polygon points="76,71.5 83,64.5 87,68.5 80,75.5" fill="currentColor"/>
    <polygon points="83.5,79 92.5,70 98.5,75 89.5,84" fill="currentColor"/>
</svg>
`;

// --- ROUTES ---

app.get('/', (req, res) => res.redirect('/login'));

app.get('/login', (req, res) => {
    res.send(baseStyle + `
        <div class="app-viewport" style="justify-content: center; align-items: center; padding: 20px;">
            <div style="background: #121212; width: 100%; max-width: 360px; padding: 32px; border-radius: 12px; border: 1px solid #1f1f1f; text-align: center;">
                <div class="logo-container">
                    <div class="logo-badge-photo-match">${logoSvgSnippet}</div>
                </div>
                <h2 style="color: #ffffff; font-size: 26px; margin-bottom: 4px; font-weight: 700; letter-spacing: 0.5px;">Alqudra</h2>
                <p style="color: #888888; font-size: 12px; margin-bottom: 24px; text-transform: uppercase; letter-spacing: 1.5px;">Terminal Access</p>
                <form action="/login" method="POST">
                    <input type="text" name="username" placeholder="Username" required autocomplete="off" style="margin-bottom:12px;">
                    <input type="password" name="password" placeholder="Password" required style="margin-bottom:20px;">
                    <button type="submit">Sign In</button>
                </form>
            </div>
        </div>
    `);
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const cleanUsername = username.trim().toLowerCase();
    const user = users.find(u => u.username === cleanUsername && u.password === password);

    if (user) {
        req.session.user = { username: user.username, role: user.role };
        if (user.role === 'manager') return res.redirect('/manager-admin');
        return res.redirect('/worker-dashboard');
    }
    res.send(baseStyle + '<div style="padding:40px; text-align:center;"><h3>Authentication Failed.</h3><br><a href="/login"><button style="width:auto; padding:8px 16px;">Return</button></a></div>');
});

// ==========================================
// WORKER DASHBOARD
// ==========================================
app.get('/worker-dashboard', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    const username = req.session.user.username;
    const hasClockedIn = clockedInWorkers.includes(username);

    res.send(baseStyle + `
        <div class="app-viewport">
            <div class="app-header">
                <div class="header-left">
                    <div class="logo-badge-header">${logoSvgSnippet}</div>
                    <h2>Alqudra's IT office</h2>
                </div>
                <div class="live-header-clock" id="header-live-clock">--:--:--</div>
                <a href="/logout" class="logout-btn">Sign Out</a>
            </div>
            <div class="main-scrollable">
                <div class="panel-card">
                    <h3>📢 Notes</h3>
                    <p style="font-size: 14px; color:#ffffff; line-height: 1.4;">"${globalMessage}"</p>
                </div>
                <div class="panel-card">
                    <h3>⚡ Shift Logs</h3>
                    ` + (hasClockedIn
            ? `<p style="color:#10b981; font-weight:600; text-align:center; font-size: 14px; margin-bottom:12px;">🟢 Systems Online / Present</p>
                               <form action="/clock-out" method="POST"><button type="submit" style="background:#ef4444; color:#fff;">Clock Out of Shift</button></form>`
            : `<form action="/clock-in" method="POST"><button type="submit" style="background:#10b981; color:#fff;">Clock In for Duty</button></form>`
        ) + `
                </div>
                <div class="chat-container-mobile">
                    <div style="background:#121212; padding:12px; border-bottom:1px solid #1f1f1f; font-size:12px; font-weight:bold; color:#888888;">
                        SECURE CONTROL COMMUNICATIONS
                    </div>
                    <div class="chat-box" id="chatWindow"></div>
                    <div class="chat-footer">
                        <input type="text" id="msgInput" placeholder="Enter message packet..." style="margin:0;">
                        <button onclick="sendMessage()" style="width:auto; padding: 12px 18px;">Send</button>
                    </div>
                </div>
            </div>
        </div>
        ` + clockScriptSnippet + `
        <script>
            var loggedUser = "` + username + `";
            async function pullMessages() {
                try {
                    var response = await fetch('/api/messages?t=' + Date.now());
                    var logs = await response.json();
                    var chatWindow = document.getElementById('chatWindow');
                    var activeHTML = '';
                    
                    logs.forEach(function(msg) {
                        var alignment = msg.sender === loggedUser ? 'sent' : 'received';
                        activeHTML += '<div class="msg-bubble ' + alignment + '">' + msg.text + '<span class="msg-time">' + msg.time + '</span></div>';
                    });
                    
                    if(chatWindow.innerHTML !== activeHTML) {
                        chatWindow.innerHTML = activeHTML;
                        chatWindow.scrollTop = chatWindow.scrollHeight;
                    }
                } catch(e) {}
            }

            async function sendMessage() {
                var input = document.getElementById('msgInput');
                if(!input.value.trim()) return;
                
                await fetch('/api/messages/send', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ text: input.value })
                });
                input.value = '';
                pullMessages();
            }
            setInterval(pullMessages, 2000);
            pullMessages();
        </script>
    `);
});

app.post('/clock-in', (req, res) => {
    if (!req.session.user) return res.status(401).send();
    const username = req.session.user.username;
    if (!clockedInWorkers.includes(username)) {
        clockedInWorkers.push(username);
        liveEvents.push({ id: Date.now(), type: 'clock-in', worker: username, text: "Employee " + username.toUpperCase() + " checked in." });
    }
    res.redirect('/worker-dashboard');
});

app.post('/clock-out', (req, res) => {
    if (!req.session.user) return res.status(401).send();
    const username = req.session.user.username;
    const index = clockedInWorkers.indexOf(username);
    if (index !== -1) {
        clockedInWorkers.splice(index, 1);
        liveEvents.push({ id: Date.now(), type: 'clock-out', worker: username, text: "Notice: Employee " + username.toUpperCase() + " clocked out." });
    }
    res.redirect('/worker-dashboard');
});

// ==========================================
// MANAGER ADMIN SYSTEM (YOUSEF)
// ==========================================
app.get('/manager-admin', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'manager') return res.redirect('/login');
    const targetWorker = req.query.chatWith || 'ahmed';

    const employeeRowsHTML = users
        .filter(u => u.role === 'worker')
        .map(u => {
            const isClocked = clockedInWorkers.includes(u.username);
            const isOnVacation = vacationWorkers.includes(u.username);
            const initials = u.username.substring(0, 2);
            const rowClass = u.username === targetWorker ? 'employee-row active-chat' : 'employee-row';

            let statusDotColor = 'red';
            let statusLabelText = 'Offline / Shift Pending';

            if (isClocked) {
                statusDotColor = 'green';
                statusLabelText = 'Checked In / Active';
            } else if (isOnVacation) {
                statusDotColor = 'yellow';
                statusLabelText = 'On Leave';
            }

            return `
                <div class="${rowClass}" id="worker-row-${u.username}" onclick="switchActiveChat('${u.username}')">
                    <div class="avatar-circle">${initials}</div>
                    <div class="employee-info">
                        <div class="employee-name">${u.name}</div>
                        <div class="employee-status" id="worker-status-${u.username}">${statusLabelText}</div>
                    </div>
                    <div class="status-dot ${statusDotColor}" id="worker-dot-${u.username}"></div>
                </div>
            `;
        }).join('');

    res.send(baseStyle + `
        <div id="notification-toast"></div>

        <div class="app-viewport">
            <div class="app-header">
                <div class="header-left">
                    <div class="logo-badge-header">${logoSvgSnippet}</div>
                    <h2>Alqudra's IT office</h2>
                </div>
                <div class="live-header-clock" id="header-live-clock">--:--:--</div>
                <a href="/logout" class="logout-btn">Sign Out</a>
            </div>
            <div class="main-scrollable">
                <div class="panel-card">
                    <h3>📢 Notes</h3>
                    <div style="display:flex; gap:8px;">
                        <input type="text" id="globalInput" value="${globalMessage}" style="margin:0;">
                        <button onclick="updateGlobalMessage()" style="width:auto; padding:0 16px;">Update</button>
                    </div>
                </div>
                <div class="panel-card">
                    <h3>👥 Employees</h3>
                    <div class="employee-list">${employeeRowsHTML}</div>
                </div>
                
                <div class="panel-card">
                    <h3>📜 Live Audit History</h3>
                    <div id="historyLogWindow" style="background:#0a0a0a; border:1px solid #1f1f1f; border-radius:6px; height:130px; overflow-y:auto; padding:10px; font-family:monospace; font-size:12px; display:flex; flex-direction:column; gap:6px;">
                        <div style="color:#444;">[ SCANNING LOG CHANNELS... ]</div>
                    </div>
                </div>

                <div class="chat-container-mobile">
                    <div style="background:#121212; padding:12px; border-bottom:1px solid #1f1f1f; font-size:12px; font-weight:bold; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:#ffffff;">STREAM: ` + targetWorker.toUpperCase() + `</span>
                        <span style="font-size:10px; color:#666666;">Secure Console Connection</span>
                    </div>
                    <div class="chat-box" id="adminChatWindow"></div>
                    <div class="chat-footer">
                        <input type="text" id="adminMsgInput" placeholder="Type command message..." style="margin:0;">
                        <button onclick="sendAdminMessage()" style="width:auto; padding: 12px 18px;">Send</button>
                    </div>
                </div>
            </div>
        </div>
        ` + clockScriptSnippet + `
        <script>
            var currentTargetWorker = "` + targetWorker + `";
            var lastProcessedAlertId = null;

            function requestSystemNotificationAccess() {
                if ("Notification" in window) {
                    if (Notification.permission !== "granted" && Notification.permission !== "denied") {
                        Notification.requestPermission();
                    }
                }
            }

            function dispatchAlerts(alertText) {
                triggerWhiteToastBanner(alertText);

                if ("Notification" in window && Notification.permission === "granted") {
                    new Notification("Alqudra Portal", {
                        body: alertText,
                        tag: "alqudra-shift-event"
                    });
                }
            }

            var toastTimeout = null;
            function triggerWhiteToastBanner(text) {
                var toast = document.getElementById('notification-toast');
                if (!toast) return;
                
                toast.innerText = text;
                toast.classList.add('show');
                
                if (toastTimeout) clearTimeout(toastTimeout);
                toastTimeout = setTimeout(function() { 
                    toast.classList.remove('show'); 
                }, 4500);
            }

            function switchActiveChat(workerName) {
                window.location.href = '/manager-admin?chatWith=' + workerName;
            }

            async function updateGlobalMessage() {
                var msg = document.getElementById('globalInput').value;
                await fetch('/api/admin/global', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ globalMsg: msg })
                });
                triggerWhiteToastBanner("🔧 Broadcast message updated.");
            }

            async function syncManagerView() {
                var cacheBust = '?t=' + Date.now();

                // Chat Message Sync
                try {
                    var resChat = await fetch('/api/admin/messages/' + currentTargetWorker + cacheBust);
                    var logs = await resChat.json();
                    var chatWindow = document.getElementById('adminChatWindow');
                    var activeHTML = '';

                    logs.forEach(function(msg) {
                        var alignment = msg.sender === 'yousef' ? 'sent' : 'received';
                        activeHTML += '<div class="msg-bubble ' + alignment + '">' + msg.text + '<span class="msg-time">' + msg.time + '</span></div>';
                    });

                    if(chatWindow.innerHTML !== activeHTML) {
                        chatWindow.innerHTML = activeHTML;
                        chatWindow.scrollTop = chatWindow.scrollHeight;
                    }
                } catch(e){}

                // AUTOMATIC STATUS SYNC
                try {
                    var resStatus = await fetch('/api/admin/roster-status' + cacheBust);
                    var rosterState = await resStatus.json();
                    
                    rosterState.forEach(function(worker) {
                        var targetDot = document.getElementById('worker-dot-' + worker.username);
                        var targetLabel = document.getElementById('worker-status-' + worker.username);
                        
                        if(targetDot && targetLabel) {
                            var targetColorClass = "status-dot red";
                            var textLabel = "Offline / Shift Pending";
                            
                            if(worker.status === 'active') {
                                targetColorClass = "status-dot green";
                                textLabel = "Checked In / Active";
                            } else if(worker.status === 'vacation') {
                                targetColorClass = "status-dot yellow";
                                textLabel = "On Leave";
                            }
                            
                            if(targetDot.className !== targetColorClass) {
                                targetDot.className = targetColorClass;
                            }
                            if(targetLabel.innerText !== textLabel) {
                                targetLabel.innerText = textLabel;
                            }
                        }
                    });
                } catch(e){}

                // ALERTS PROCESSOR & GRAPHICAL LOG WINDOW SYNC
                try {
                    var resAlerts = await fetch('/api/admin/alerts' + cacheBust);
                    var currentAlerts = await resAlerts.json();
                    
                    // Render historical events into the dedicated visual panel element
                    var historyLogWindow = document.getElementById('historyLogWindow');
                    if(historyLogWindow) {
                        var logHTML = '';
                        if(currentAlerts.length === 0) {
                            logHTML = '<div style="color:#444; font-style:italic;">[ LOG REGISTER IS CLEAR - NO SHIFT ACTIVITY ]</div>';
                        } else {
                            currentAlerts.forEach(function(alert) {
                                var eventColor = alert.type === 'clock-in' ? '#10b981' : '#ef4444';
                                var stamp = new Date(alert.id).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit', second: '2-digit'});
                                logHTML += '<div style="border-bottom:1px solid #161616; padding-bottom:4px; line-height:1.4; color:#aaa;">' +
                                           '<span style="color:#555; margin-right:6px;">[' + stamp + ']</span>' +
                                           '<span style="color:' + eventColor + ';">' + alert.text + '</span>' +
                                           '</div>';
                            });
                        }
                        if(historyLogWindow.innerHTML !== logHTML) {
                            historyLogWindow.innerHTML = logHTML;
                            historyLogWindow.scrollTop = historyLogWindow.scrollHeight;
                        }
                    }

                    if(currentAlerts.length > 0) {
                        var newestAlert = currentAlerts[currentAlerts.length - 1];
                        if(lastProcessedAlertId !== newestAlert.id) {
                            if (lastProcessedAlertId !== null) {
                                dispatchAlerts(newestAlert.text);
                            }
                            lastProcessedAlertId = newestAlert.id;
                        }
                    } else {
                        if (lastProcessedAlertId === null) lastProcessedAlertId = 0;
                    }
                } catch(e){}
            }

            async function sendAdminMessage() {
                var input = document.getElementById('adminMsgInput');
                if(!input.value.trim()) return;

                await fetch('/api/admin/messages/send/' + currentTargetWorker, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ text: input.value })
                });
                input.value = '';
                syncManagerView();
            }

            window.addEventListener('DOMContentLoaded', function() {
                requestSystemNotificationAccess();
                syncManagerView();
            });
            setInterval(syncManagerView, 2000);
        </script>
    `);
});

// --- DATA PIPELINES ---
app.post('/api/admin/global', (req, res) => {
    if (req.session.user && req.session.user.role === 'manager') {
        globalMessage = req.body.globalMsg;
    }
    res.status(200).send();
});

// Direct dynamic roster tracking data endpoint
app.get('/api/admin/roster-status', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'manager') return res.status(401).send();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

    const statusPack = users.filter(u => u.role === 'worker').map(u => {
        let state = 'offline';
        if (clockedInWorkers.includes(u.username)) state = 'active';
        else if (vacationWorkers.includes(u.username)) state = 'vacation';
        return { username: u.username, status: state };
    });
    res.json(statusPack);
});

app.get('/api/messages', (req, res) => {
    if (!req.session.user) return res.status(401).json([]);
    res.json(chatThreads[req.session.user.username] || []);
});

app.post('/api/messages/send', (req, res) => {
    if (!req.session.user) return res.status(401).send();
    const user = req.session.user.username;
    if (!chatThreads[user]) chatThreads[user] = [];
    chatThreads[user].push({ sender: user, text: req.body.text, time: getTimestamp() });
    res.status(200).send();
});

app.get('/api/admin/messages/:worker', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'manager') return res.status(401).send();
    res.json(chatThreads[req.params.worker] || []);
});

app.post('/api/admin/messages/send/:worker', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'manager') return res.status(401).send();
    const target = req.params.worker;
    if (!chatThreads[target]) chatThreads[target] = [];
    chatThreads[target].push({ sender: 'yousef', text: req.body.text, time: getTimestamp() });
    res.status(200).send();
});

app.get('/api/admin/alerts', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'manager') return res.status(401).send();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.json(liveEvents);
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login');
});

app.listen(PORT, () => console.log(`Alqudra Portal Active on port ${PORT}`));
