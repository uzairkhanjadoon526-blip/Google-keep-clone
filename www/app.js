const STORAGE_KEY = 'focus-list-tasks';

const form = document.querySelector('#task-form');
const input = document.querySelector('#task-input');
const taskList = document.querySelector('#task-list');
const emptyState = document.querySelector('#empty-state');
const emptyMessage = document.querySelector('#empty-message');
const taskCount = document.querySelector('#task-count');
const clearCompleted = document.querySelector('#clear-completed');
const filterButtons = document.querySelectorAll('.filter-button');

let tasks = loadTasks();
let currentFilter = 'all';

function loadTasks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveTasks() { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }

function render() {
  const visibleTasks = tasks.filter((task) => currentFilter === 'all' || (currentFilter === 'completed' ? task.completed : !task.completed));
  taskList.replaceChildren();

  visibleTasks.forEach((task) => {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;
    item.innerHTML = `
      <button class="check-button" type="button" aria-label="${task.completed ? 'Mark task open' : 'Mark task complete'}">${task.completed ? '✓' : ''}</button>
      <span class="task-text"></span>
      <button class="delete-button" type="button" aria-label="Delete task">×</button>
    `;
    item.querySelector('.task-text').textContent = task.text;
    item.querySelector('.check-button').addEventListener('click', () => toggleTask(task.id));
    item.querySelector('.delete-button').addEventListener('click', () => deleteTask(task.id));
    taskList.append(item);
  });

  const openTasks = tasks.filter((task) => !task.completed).length;
  taskCount.textContent = `${openTasks} ${openTasks === 1 ? 'task' : 'tasks'} left`;
  emptyState.hidden = visibleTasks.length > 0;
  if (currentFilter === 'completed') emptyMessage.innerHTML = 'No completed tasks yet.<br />Finish something and it will appear here.';
  else if (currentFilter === 'active') emptyMessage.innerHTML = 'You are all caught up.<br />Enjoy the clear space.';
  else emptyMessage.innerHTML = 'Your list is clear.<br />Add something small to begin.';
}

function addTask(text) {
  tasks.unshift({ id: crypto.randomUUID(), text: text.trim(), completed: false });
  saveTasks(); render();
}
function toggleTask(id) { tasks = tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task); saveTasks(); render(); }
function deleteTask(id) { tasks = tasks.filter((task) => task.id !== id); saveTasks(); render(); }

form.addEventListener('submit', (event) => { event.preventDefault(); if (input.value.trim()) { addTask(input.value); input.value = ''; input.focus(); } });
filterButtons.forEach((button) => button.addEventListener('click', () => { currentFilter = button.dataset.filter; filterButtons.forEach((item) => item.classList.toggle('active', item === button)); render(); }));
clearCompleted.addEventListener('click', () => { tasks = tasks.filter((task) => !task.completed); saveTasks(); render(); });
render();
