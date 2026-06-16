// --- Global Quantum State Manager Architecture ---
let state = {
    tasks: [],
    filter: 'all',
    searchQuery: ''
};

// --- DOM Cache Selectors ---
const taskForm = document.getElementById('task-form');
const taskInput = document.getElementById('task-input');
const taskPriority = document.getElementById('task-priority');
const taskDate = document.getElementById('task-date');
const taskStream = document.getElementById('task-matrix-stream');
const searchInput = document.getElementById('matrix-search');
const filterButtons = document.querySelectorAll('.filter-btn');
const themeToggle = document.getElementById('theme-matrix-toggle');

// --- Initialization Engine Loader ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Load data from local persistence matrix
    const localData = localStorage.getItem('quantum_tasks');
    if (localData) {
        state.tasks = JSON.parse(localData);
    }
    
    // 2. Synchronize visual UI theme state
    if (localStorage.getItem('theme') === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
        themeToggle.textContent = '☀️';
    }

    // 3. Set default date to today for UX optimization
    taskDate.value = new Date().toISOString().split('T')[0];

    // 4. Trigger initial rendering engine
    render();
});

// --- Theme Switching Operations ---
themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.classList.toggle('dark');
    themeToggle.textContent = isDark ? '☀️' : '🌙';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
});

// --- Centered State Controller Sync (Auto-save) ---
function updateStateAndPersist() {
    localStorage.setItem('quantum_tasks', JSON.stringify(state.tasks));
    render();
}

// --- CREATE: Task Deployment Controller ---
taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const text = taskInput.value.trim();
    if (!text) return;

    const newTask = {
        id: 'task_' + Date.now(),
        text: text,
        priority: taskPriority.value,
        dueDate: taskDate.value || 'No Timeline',
        completed: false,
        isEditing: false
    };

    state.tasks.unshift(newTask); // Push to top of array for visibility matrix
    taskInput.value = ''; // Flush input stream
    taskInput.focus();
    
    updateStateAndPersist();
});

// --- EVENT DELEGATION: Universal Event Capture Matrix ---
taskStream.addEventListener('click', (e) => {
    const target = e.target;
    const taskItem = target.closest('.task-item');
    if (!taskItem) return;
    const taskId = taskItem.dataset.id;

    // A. Handle Completion Toggle Click
    if (target.classList.contains('cb-input') || target.classList.contains('checkmark')) {
        state.tasks = state.tasks.map(task => 
            task.id === taskId ? { ...task, completed: !task.completed } : task
        );
        updateStateAndPersist();
    }

    // B. Handle DELETE Action Flow
    if (target.classList.contains('delete-btn')) {
        taskItem.style.transform = 'scale(0.9) translateX(30px)';
        taskItem.style.opacity = '0';
        setTimeout(() => {
            state.tasks = state.tasks.filter(task => task.id !== taskId);
            updateStateAndPersist();
        }, 200); // Smooth exit animation delay
    }

    // C. Handle EDIT State Toggle Button
    if (target.classList.contains('edit-btn')) {
        state.tasks = state.tasks.map(task => 
            task.id === taskId ? { ...task, isEditing: true } : task
        );
        render(); // Quick UI swap
        const editField = taskStream.querySelector(`[data-id="${taskId}"] .inline-edit-input`);
        if (editField) {
            editField.focus();
            editField.setSelectionRange(editField.value.length, editField.value.length);
        }
    }

    // D. Handle SAVE Inline Edit Action
    if (target.classList.contains('save-btn')) {
        saveInlineEdit(taskId);
    }
});

// --- Dynamic Inline Save Mechanics ---
function saveInlineEdit(taskId) {
    const editField = taskStream.querySelector(`[data-id="${taskId}"] .inline-edit-input`);
    if (!editField) return;
    
    const updatedText = editField.value.trim();
    if (updatedText) {
        state.tasks = state.tasks.map(task => 
            task.id === taskId ? { ...task, text: updatedText, isEditing: false } : task
        );
        updateStateAndPersist();
    }
}

// --- Key Listener Captures inside Stream Grid (Keyboard Shortcuts) ---
taskStream.addEventListener('keydown', (e) => {
    const target = e.target;
    if (!target.classList.contains('inline-edit-input')) return;
    const taskId = target.closest('.task-item').dataset.id;

    if (e.key === 'Enter') {
        saveInlineEdit(taskId);
    }
    if (e.key === 'Escape') {
        state.tasks = state.tasks.map(task => 
            task.id === taskId ? { ...task, isEditing: false } : task
        );
        render();
    }
});

// --- READ / RENDER: Master UI Logic Orchestrator ---
function render() {
    // 1. Compute Analytics Matrix Layout values
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);

    document.getElementById('total-count').textContent = total;
    document.getElementById('completed-count').textContent = completed;
    document.getElementById('efficiency-rate').textContent = `${rate}%`;
    document.getElementById('matrix-progress').style.width = `${rate}%`;

    // 2. Filter & Process Data Stream Matrix
    let processedTasks = state.tasks;

    // Apply Navbar Status Filters
    if (state.filter === 'active') {
        processedTasks = processedTasks.filter(t => !t.completed);
    } else if (state.filter === 'completed') {
        processedTasks = processedTasks.filter(t => t.completed);
    }

    // Apply Real-time Text String Search Query
    if (state.searchQuery) {
        processedTasks = processedTasks.filter(t => 
            t.text.toLowerCase().includes(state.searchQuery.toLowerCase())
        );
    }

    // 3. Structural Node Injection Stream Loop
    if (processedTasks.length === 0) {
        taskStream.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: var(--text-secondary);">
                <p style="font-size: 1.2rem; font-weight: 600;">No operational metrics found</p>
                <p style="font-size: 0.85rem; margin-top: 0.25rem;">Modify filter parameters or seed new tasks.</p>
            </div>
        `;
        return;
    }

    taskStream.innerHTML = processedTasks.map(task => {
        return `
            <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                <div class="task-left">
                    <label class="cb-container">
                        <input type="checkbox" class="cb-input" ${task.completed ? 'checked' : ''}>
                        <span class="checkmark"></span>
                    </label>
                    
                    <div class="task-details">
                        ${task.isEditing ? `
                            <input type="text" class="inline-edit-input" value="${escapeHTML(task.text)}">
                        ` : `
                            <span class="task-text">${escapeHTML(task.text)}</span>
                        `}
                        <div class="meta-row">
                            <span class="tag-priority ${task.priority}">${task.priority}</span>
                            <span class="tag-date">📅 ${task.dueDate}</span>
                        </div>
                    </div>
                </div>
                <div class="task-actions">
                    ${task.isEditing ? `
                        <button class="action-btn save-btn" style="color: var(--neon-green); border-color: var(--neon-green);">Save</button>
                    ` : `
                        <button class="action-btn edit-btn">Edit</button>
                    `}
                    <button class="action-btn delete-btn">Delete</button>
                </div>
            </li>
        `;
    }).join('');
}

// --- Live Filtering Listeners Registration ---
filterButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        filterButtons.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        state.filter = e.target.dataset.filter;
        render(); // Trigger data redraw stream
    });
});

// --- Live Query Search Registry Input Listener ---
searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    render();
});

// --- Security Helper: Protect matrix from XSS injections ---
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}