
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { taskAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

const EMPTY_FORM = {
  title: "",
  description: "",
  dueDate: "",
};

// Extract a readable error message from API responses
const getErrorMessage = (error) => {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
};

// Support both MongoDB _id and serialized id
const getTaskId = (task) => task.id ?? task._id;

// Format a date for an HTML date input without UTC conversion
const formatDateForInput = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// Display dates in a readable format
const formatDisplayDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString();
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const notificationTimer = useRef(null);

  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Load tasks from the backend
  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await taskAPI.getAll();

      setTasks(response.data.data || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();

    return () => {
      if (notificationTimer.current) {
        window.clearTimeout(notificationTimer.current);
      }
    };
  }, [loadTasks]);

  // Show temporary success messages
  const showNotice = (message) => {
    setNotice(message);

    if (notificationTimer.current) {
      window.clearTimeout(notificationTimer.current);
    }

    notificationTimer.current = window.setTimeout(() => {
      setNotice("");
      notificationTimer.current = null;
    }, 3000);
  };

  // Update form fields
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Clear the task form
  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
  };

  // Create a new task or update an existing one
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");

    const title = form.title.trim();

    if (!title) {
      setError("Please enter a task title.");
      return;
    }

    const taskData = {
      title,
      description: form.description.trim(),
      dueDate: form.dueDate || null,
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await taskAPI.update(editingId, taskData);
        showNotice("Task updated successfully.");
      } else {
        await taskAPI.create(taskData);
        showNotice("Task created successfully.");
      }

      resetForm();
      await loadTasks();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Load selected task information into the form
  const startEditing = (task) => {
    setEditingId(getTaskId(task));

    setForm({
      title: task.title || "",
      description: task.description || "",
      dueDate: formatDateForInput(task.dueDate),
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Change completion status
  const toggleTask = async (task) => {
    const taskId = getTaskId(task);
    const updatedStatus = !task.isCompleted;

    try {
      setError("");

      await taskAPI.update(taskId, {
        isCompleted: updatedStatus,
      });

      setTasks((previous) =>
        previous.map((item) =>
          getTaskId(item) === taskId
            ? { ...item, isCompleted: updatedStatus }
            : item
        )
      );

      showNotice(
        updatedStatus
          ? "Task completed successfully."
          : "Task moved back to active."
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // Delete a task after confirmation
  const deleteTask = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await taskAPI.delete(taskId);

      setTasks((previous) =>
        previous.filter((task) => getTaskId(task) !== taskId)
      );

      if (editingId === taskId) {
        resetForm();
      }

      showNotice("Task deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  // End the current session
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Filter tasks according to their completion status
  const filteredTasks = useMemo(() => {
    switch (filter) {
      case "active":
        return tasks.filter((task) => !task.isCompleted);

      case "completed":
        return tasks.filter((task) => task.isCompleted);

      default:
        return tasks;
    }
  }, [tasks, filter]);

  // Calculate task statistics
  const completedCount = tasks.filter(
    (task) => task.isCompleted
  ).length;

  const activeCount = tasks.length - completedCount;

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <main className="dashboard-page">

      {/* Navigation bar */}
      <header className="topbar">
        <div className="topbar-inner">

          <div className="brand">
            <span className="brand-mark small">✓</span>
            <span>TaskFlow</span>
          </div>

          <div className="user-area">
            <span className="welcome-user">
              Hello, {user?.name || "User"}
            </span>

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>

        </div>
      </header>

      <section className="dashboard-content">

        {/* Dashboard heading */}
        <div className="dashboard-heading">

          <div>
            <p className="eyebrow">YOUR WORKSPACE</p>
            <h1>My Tasks</h1>

            <p className="muted">
              Organize your day and keep moving forward.
            </p>
          </div>

          <div className="date-label">
            {today}
          </div>

        </div>

        {/* Task statistics */}
        <section className="stats-grid">

          <div className="stat-card">
            <span className="stat-icon">▤</span>
            <p>Total tasks</p>
            <strong>{tasks.length}</strong>
          </div>

          <div className="stat-card">
            <span className="stat-icon">◷</span>
            <p>Active tasks</p>
            <strong>{activeCount}</strong>
          </div>

          <div className="stat-card">
            <span className="stat-icon">✓</span>
            <p>Completed</p>
            <strong>{completedCount}</strong>
          </div>

        </section>

        {/* Success and error messages */}
        {notice && (
          <div className="alert success" role="status">
            {notice}
          </div>
        )}

        {error && (
          <div className="alert error" role="alert">
            {error}
          </div>
        )}

        {/* Task creation and editing form */}
        <section className="task-form-card">

          <div className="section-heading">
            <div>
              <p className="eyebrow">
                {editingId !== null ? "UPDATE TASK" : "PLAN SOMETHING"}
              </p>

              <h2>
                {editingId !== null ? "Edit task" : "Add a new task"}
              </h2>
            </div>
          </div>

          <form className="task-form" onSubmit={handleSubmit}>

            <div className="form-field">
              <label htmlFor="title">Task title</label>

              <input
                id="title"
                name="title"
                type="text"
                maxLength={100}
                placeholder="What do you need to do?"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="description">Description</label>

              <textarea
                id="description"
                name="description"
                rows={3}
                placeholder="Add some details (optional)"
                value={form.description}
                onChange={handleChange}
              />
            </div>

            <div className="form-field">
              <label htmlFor="dueDate">Due date</label>

              <input
                id="dueDate"
                name="dueDate"
                type="date"
                value={form.dueDate}
                onChange={handleChange}
              />
            </div>

            <div className="form-actions">

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId !== null
                    ? "Save changes"
                    : "+ Add task"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  className="secondary-button"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}

            </div>
          </form>

        </section>

        {/* Task list */}
        <section className="task-list-section">

          <div className="list-heading">

            <div>
              <p className="eyebrow">STAY ON TRACK</p>
              <h2>Your task list</h2>
            </div>

            {/* Task filters */}
            <div className="filter-tabs">

              <button
                type="button"
                className={filter === "all" ? "filter active" : "filter"}
                onClick={() => setFilter("all")}
              >
                All
              </button>

              <button
                type="button"
                className={filter === "active" ? "filter active" : "filter"}
                onClick={() => setFilter("active")}
              >
                Active
              </button>

              <button
                type="button"
                className={filter === "completed" ? "filter active" : "filter"}
                onClick={() => setFilter("completed")}
              >
                Completed
              </button>

            </div>
          </div>

          {/* Loading indicator */}
          {loading ? (
            <div className="empty-state">
              <div className="spinner"></div>
              <p>Loading your tasks...</p>
            </div>

          ) : filteredTasks.length === 0 ? (

            /* Empty task message */
            <div className="empty-state">
              <div className="empty-icon">✓</div>

              <h3>No tasks found</h3>

              <p>
                {filter === "all"
                  ? "Add your first task using the form above."
                  : `There are no ${filter} tasks right now.`}
              </p>
            </div>

          ) : (

            /* Display available tasks */
            <div className="task-list">

              {filteredTasks.map((task) => {
                const taskId = getTaskId(task);

                return (
                  <article
                    className={
                      task.isCompleted
                        ? "task-card completed"
                        : "task-card"
                    }
                    key={taskId}
                  >

                    <button
                      type="button"
                      className={
                        task.isCompleted
                          ? "check-button checked"
                          : "check-button"
                      }
                      onClick={() => toggleTask(task)}
                      aria-label={
                        task.isCompleted
                          ? "Mark task as active"
                          : "Mark task as completed"
                      }
                    >
                      {task.isCompleted ? "✓" : ""}
                    </button>

                    <div className="task-details">

                      <h3>{task.title}</h3>

                      {task.description && (
                        <p>{task.description}</p>
                      )}

                      {task.dueDate && (
                        <span className="due-date">
                          Due: {formatDisplayDate(task.dueDate)}
                        </span>
                      )}

                    </div>

                    <div className="task-actions">

                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => startEditing(task)}
                        aria-label="Edit task"
                        title="Edit task"
                      >
                        ✎
                      </button>

                      <button
                        type="button"
                        className="icon-button delete"
                        onClick={() => deleteTask(taskId)}
                        aria-label="Delete task"
                        title="Delete task"
                      >
                        ×
                      </button>

                    </div>

                  </article>
                );
              })}

            </div>
          )}

        </section>

      </section>

      {/* Footer */}
      <footer className="footer">
        TaskFlow · Make every day productive.
      </footer>

    </main>
  );
}
