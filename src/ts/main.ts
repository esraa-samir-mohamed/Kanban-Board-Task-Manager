interface Task {
  id: number;
  title: string;
  priority: "Low" | "Medium" | "High";
  date: string;
  description: string;
  createAt: number;
  status: "todo" | "inProgress" | "completed";
}
// ! variables
const titleInput = document.getElementById("title") as HTMLInputElement;
const priorityInput = document.getElementById("priority") as HTMLSelectElement;
const dateInput = document.getElementById("date") as HTMLInputElement;
const descriptionInput = document.getElementById(
  "description",
) as HTMLTextAreaElement;
const taskForm = document.getElementById("taskForm") as HTMLFormElement;

const titleError = document.getElementById("titleError") as HTMLDivElement;
const dateError = document.getElementById("dateError") as HTMLDivElement;
let allTasks: Task[] = JSON.parse(
  localStorage.getItem("kanbanTasks") || "[]",
) as Task[];
const todoTasks = document.getElementById("todoTasks") as HTMLDivElement;
const inProgressTasks = document.getElementById(
  "inProgressTasks",
) as HTMLDivElement;
const completedTasks = document.getElementById(
  "completedTasks",
) as HTMLDivElement;
const priorityStyles: Record<Task["priority"], { pill: string; dot: string }> =
  {
    Low: { pill: "bg-blue-100 text-blue-600", dot: "bg-blue-600" },
    Medium: { pill: "bg-yellow-100 text-yellow-600", dot: "bg-yellow-600" },
    High: { pill: "bg-red-100 text-red-600", dot: "bg-red-600" },
  };
const closeModalBtn = document.getElementById(
  "closeModalBtn",
) as HTMLButtonElement;
const modalTitle = document.getElementById("modalTitle") as HTMLHeadingElement;
const submitBtnText = document.getElementById(
  "submitBtnText",
) as HTMLSpanElement;
const addModalTrigger = document.getElementById(
  "addModalTrigger",
) as HTMLButtonElement;
let editingTaskId: number | null = null;
const submitBtnIcon = document.getElementById("submitBtnIcon") as HTMLElement;
const todoCount = document.getElementById("todoCount") as HTMLParagraphElement;
const inProgressCount = document.getElementById(
  "inProgressCount",
) as HTMLParagraphElement;
const completedCount = document.getElementById(
  "completedCount",
) as HTMLParagraphElement;
const todoEmptyState = document.getElementById(
  "todoEmptyState",
) as HTMLDivElement;
const inProgressEmptyState = document.getElementById(
  "inProgressEmptyState",
) as HTMLDivElement;
const completedEmptyState = document.getElementById(
  "completedEmptyState",
) as HTMLDivElement;
const toast = document.getElementById("toast-top-right") as HTMLElement;
const toastMessage = document.getElementById("toastMessage") as HTMLElement;
// !events

taskForm.addEventListener("submit", function (e) {
  e.preventDefault();

  if (editingTaskId !== null) {
    updateTask();
  } else {
    addNewTask();
  }
});
document.addEventListener("click", function (e) {
  const target = e.target as HTMLElement;

  const button = target.closest(
    "button[data-action]",
  ) as HTMLButtonElement | null;

  if (!button) {
    return;
  }

  const id = Number(button.dataset.id);
  const action = button.dataset.action;

  if (action === "edit") {
    editTask(id);
    return;
  }

  if (action === "delete") {
    deleteTask(id);
    return;
  }

  if (action === "todo" || action === "inProgress" || action === "completed") {
    updateStatus(id, action);
  }
});
window.addEventListener("DOMContentLoaded", function () {
  displayTasks();
});
addModalTrigger.addEventListener("click", function () {
  editingTaskId = null;
  taskForm.reset();
  clearValidation();
  modalTitle.textContent = "Create New Task";
  submitBtnText.textContent = "Add Task";
  submitBtnIcon.className = "fa-solid fa-plus";
});
// !function
function addNewTask(): void {
  const title: string = titleInput.value.trim();
  const priority: string = priorityInput.value;
  const date: string = dateInput.value;
  const description: string = descriptionInput.value.trim();
  if (!Validate(title, date)) {
    return;
  }
  const newTask: Task = {
    id: Date.now(),
    title: title,
    priority: priority as Task["priority"],
    date: date,
    description: description,
    createAt: Date.now(),
    status: "todo",
  };
  allTasks.push(newTask);
  saveTasks();
  showToast("Task added successfully!");
  displayTasks();
  taskForm.reset();
  closeModalBtn.click();
}
function Validate(title: string, date: string): boolean {
  let isValid = true;
  if (title === "") {
    titleError.classList.remove("hidden");
    titleError.textContent = "Task title is required";
    titleInput.setAttribute("aria-invalid", "true");
    isValid = false;
  } else if (title.length < 3) {
    titleError.classList.remove("hidden");
    titleError.textContent = "Task title must be at least 3 characters";
    titleInput.setAttribute("aria-invalid", "true");
    isValid = false;
  } else {
    titleError.classList.add("hidden");
    titleError.textContent = "";
    titleInput.setAttribute("aria-invalid", "false");
  }
  if (date !== "") {
    const today = new Date();
    const selectedDate = new Date(date);
    today.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      dateError.classList.remove("hidden");
      dateError.textContent = "Due date cannot be in the past";
      dateInput.setAttribute("aria-invalid", "true");
      isValid = false;
    } else {
      dateError.classList.add("hidden");
      dateError.textContent = "";
      dateInput.setAttribute("aria-invalid", "false");
    }
  } else {
    dateError.classList.add("hidden");
    dateError.textContent = "";
    dateInput.setAttribute("aria-invalid", "false");
  }
  return isValid;
}
function clearValidation(): void {
  titleError.classList.add("hidden");
  dateError.classList.add("hidden");
  titleError.textContent = "";
  dateError.textContent = "";
  titleInput.setAttribute("aria-invalid", "false");
  dateInput.setAttribute("aria-invalid", "false");
}
function getCard(task: Task, number: number): string {
  return ` 
    <div
      class="group bg-[#FFFFFF] opacity-100 shadow-sm rounded-2xl p-5 mt-5 flex flex-col gap-3 ${
        isOverdue(task) ? "border border-red-200" : ""
      }"
    >
      <div class="text-xs flex items-center justify-between group">
        <div>
          <span class="inline-block w-2 h-2 rounded-full bg-slate-400"></span>
          <span class="opacity-30">#${String(number).padStart(3, "0")}</span>
        </div>

        <div class="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            class="p-2 rounded-sm text-[#90A1B9] hover:bg-[#EEF2FF] hover:text-[#818CF8] transition-colors duration-300"
            type="button"
            data-id="${task.id}"
            data-action="edit"
          >
            <i class="fa-solid fa-pen"></i>
          </button>

          <button
            class="p-2 rounded-sm text-[#90A1B9] hover:bg-red-100 hover:text-[#FB2C36] transition-colors duration-300"
            type="button"
            data-id="${task.id}"
            data-action="delete"
          >
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </div>

      <div class="flex flex-col gap-3">
        <p class="font-semibold ${
          task.status === "completed" ? "line-through opacity-70" : ""
        }">
          ${task.title}
        </p>

        <p class="opacity-70 text-sm">${task.description}</p>

        <div class="flex items-center gap-2">
          <p
            class="text-2xs font-semibold ${
              priorityStyles[task.priority].pill
            } px-2 py-1 w-fit rounded-3xl"
          >
            <span
              class="inline-block w-1 h-1 relative -top-0.5 rounded-full ${
                priorityStyles[task.priority].dot
              } me-1"
            ></span>
            ${task.priority}
          </p>

          ${
            isOverdue(task)
              ? `<span class="text-2xs font-semibold text-red-600 bg-red-100 px-2 py-1 rounded-3xl">
                  <i class="fa-solid fa-triangle-exclamation me-1"></i>
                  OVERDUE
                </span>`
              : ""
          }
        </div>

        <div class="font-semibold">
          ${
            task.date
              ? `<span class="text-xs me-2 ${
                  isOverdue(task) ? "text-red-500" : "opacity-30"
                }">
                  <i class="fa-regular fa-calendar"></i>
                  ${new Date(task.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>`
              : ""
          }

          <span class="text-xs opacity-30">
            <i class="fa-regular fa-clock"></i>
            ${getTimeAgo(task.createAt)}
          </span>
        </div>
      </div>

      <div class="border-t border-[#F1F5F9] pt-3">
        ${
          task.status === "todo"
            ? `
              <button
                type="button"
                class="inline-flex items-center font-semibold text-[#b55200] bg-[#FEF3C6] hover:bg-[#FEE685] border border-transparent shadow-xs me-2 hover:scale-[1.06] transition-all duration-500 leading-5 rounded-xl text-xs px-3 py-2"
                data-id="${task.id}"
                data-action="inProgress"
              >
                <i class="fa-solid fa-play me-1"></i>
                Start
              </button>

              <button
                type="button"
                class="inline-flex items-center font-semibold text-[#007a55] bg-[#D0FAE5] hover:bg-[#A4F4CF] border border-transparent shadow-xs me-2 hover:scale-[1.06] transition-all duration-500 leading-5 rounded-xl text-xs px-3 py-2"
                data-id="${task.id}"
                data-action="completed"
              >
                <i class="fa-solid fa-check me-1"></i>
                Complete
              </button>
            `
            : task.status === "inProgress"
              ? `
                <button
                  type="button"
                  class="inline-flex items-center font-semibold text-[#475569] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-transparent shadow-xs me-2 hover:scale-[1.06] transition-all duration-500 leading-5 rounded-xl text-xs px-3 py-2"
                  data-id="${task.id}"
                  data-action="todo"
                >
                  <i class="fa-solid fa-rotate-left me-1"></i>
                  To Do
                </button>

                <button
                  type="button"
                  class="inline-flex items-center font-semibold text-[#007a55] bg-[#D0FAE5] hover:bg-[#A4F4CF] border border-transparent shadow-xs me-2 hover:scale-[1.06] transition-all duration-500 leading-5 rounded-xl text-xs px-3 py-2"
                  data-id="${task.id}"
                  data-action="completed"
                >
                  <i class="fa-solid fa-check me-1"></i>
                  Complete
                </button>
              `
              : `
                <button
                  type="button"
                  class="inline-flex items-center font-semibold text-[#475569] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-transparent shadow-xs me-2 hover:scale-[1.06] transition-all duration-500 leading-5 rounded-xl text-xs px-3 py-2"
                  data-id="${task.id}"
                  data-action="todo"
                >
                  <i class="fa-solid fa-rotate-left me-1"></i>
                  To Do
                </button>

                <button
                  type="button"
                  class="inline-flex items-center font-semibold text-[#b55200] bg-[#FEF3C6] hover:bg-[#FEE685] border border-transparent shadow-xs me-2 hover:scale-[1.06] transition-all duration-500 leading-5 rounded-xl text-xs px-3 py-2"
                  data-id="${task.id}"
                  data-action="inProgress"
                >
                  <i class="fa-solid fa-play me-1"></i>
                  Start
                </button>
              `
        }
      </div>
    </div>
  `;
}
function getTimeAgo(time: number): string {
  const now = Date.now();
  const timeAgo: number = now - time;
  const minutes = Math.floor(timeAgo / (1000 * 60));
  const hours = Math.floor(timeAgo / (1000 * 60 * 60));
  const days = Math.floor(timeAgo / (1000 * 60 * 60 * 24));
  if (minutes < 1) {
    return "Just now";
  } else if (minutes < 60) {
    return `${minutes} m ago`;
  } else if (hours < 24) {
    return `${hours} h ago`;
  } else {
    return `${days} d ago`;
  }
}
function displayTasks(): void {
  todoTasks.innerHTML = "";
  inProgressTasks.innerHTML = "";
  completedTasks.innerHTML = "";
  for (let i = 0; i < allTasks.length; i++) {
    const card: string = getCard(allTasks[i], i + 1);
    if (allTasks[i].status === "todo") {
      todoTasks.innerHTML += card;
    } else if (allTasks[i].status === "inProgress") {
      inProgressTasks.innerHTML += card;
    } else if (allTasks[i].status === "completed") {
      completedTasks.innerHTML += card;
    }
  }
  updateColumn("todo", todoCount, todoEmptyState);
  updateColumn("inProgress", inProgressCount, inProgressEmptyState);
  updateColumn("completed", completedCount, completedEmptyState);
}
function updateStatus(id: number, newStatus: Task["status"]): void {
  for (let i = 0; i < allTasks.length; i++) {
    if (allTasks[i].id === id) {
      allTasks[i].status = newStatus;
      break;
    }
  }
  saveTasks();
  displayTasks();
}
function saveTasks(): void {
  localStorage.setItem("kanbanTasks", JSON.stringify(allTasks));
}
function editTask(id: number): void {
  for (let i = 0; i < allTasks.length; i++) {
    if (allTasks[i].id === id) {
      addModalTrigger.click();
      editingTaskId = id;
      titleInput.value = allTasks[i].title;
      priorityInput.value = allTasks[i].priority;
      dateInput.value = allTasks[i].date;
      descriptionInput.value = allTasks[i].description;
      modalTitle.textContent = "Edit Task";
      submitBtnText.textContent = "Save Changes";
      submitBtnIcon.className = "fa-solid fa-check";
      break;
    }
  }
}
function updateTask(): void {
  const title: string = titleInput.value.trim();
  const priority: string = priorityInput.value;
  const date: string = dateInput.value;
  const description: string = descriptionInput.value.trim();
  if (!Validate(title, date)) {
    return;
  }
  for (let i = 0; i < allTasks.length; i++) {
    if (allTasks[i].id === editingTaskId) {
      allTasks[i].title = title;
      allTasks[i].priority = priority as Task["priority"];
      allTasks[i].date = date;
      allTasks[i].description = description;
      break;
    }
  }

  saveTasks();
  showToast("Task updated successfully!");
  displayTasks();
  taskForm.reset();

  editingTaskId = null;
  modalTitle.textContent = "Create New Task";
  submitBtnText.textContent = "Add Task";

  closeModalBtn.click();
}
function deleteTask(id: number): void {
  allTasks = allTasks.filter(function (task) {
    return task.id !== id;
  });
  saveTasks();
  displayTasks();
}
function isOverdue(task: Task): boolean {
  if (!task.date || task.status === "completed") {
    return false;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(`${task.date}T00:00:00`);
  return dueDate <= today;
}
function updateColumn(
  status: Task["status"],
  countEl: HTMLElement,
  emptyEl: HTMLElement,
): void {
  const count = allTasks.filter((task) => task.status === status).length;
  countEl.textContent = `${count} ${count === 1 ? "task" : "tasks"}`;
  emptyEl.classList.toggle("hidden", count > 0);
}
function showToast(message: string): void {
  toastMessage.textContent = message;
  toast.classList.remove("hidden");

  setTimeout(() => {
    toast.classList.add("hidden");
  }, 3000);
}
