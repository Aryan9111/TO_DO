
import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: [true, "A task title is required."],
      trim: true,
      minlength: [1, "Task title cannot be empty."],
      maxlength: [100, "Task title cannot exceed 100 characters."],
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1000, "Description cannot exceed 1000 characters."],
    },

    isCompleted: {
      type: Boolean,
      default: false,
    },

    dueDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,

    toJSON: {
      transform: (_doc, task) => {
        task.id = task._id.toString();
        delete task._id;
        return task;
      },
    },
  }
);

// Create the Task model
const Task = mongoose.model("Task", taskSchema);

export default Task;
