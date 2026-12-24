
import { Router } from "express";
import mongoose from "mongoose";

import Task from "../models/Task.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);

const editableFields = [
  "title",
  "description",
  "isCompleted",
  "dueDate",
];

// Handle asynchronous route errors (Express 4 compatible)
const asyncHandler = (handler) => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

// Validate incoming task information
const validateTask = (data, requireTitle = true) => {
  const errors = [];

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return ["Task information must be a valid object."];
  }

  const unknownFields = Object.keys(data).filter(
    (field) => !editableFields.includes(field)
  );

  if (unknownFields.length) {
    errors.push(`Unsupported fields: ${unknownFields.join(", ")}.`);
  }

  if (requireTitle || data.title !== undefined) {
    if (typeof data.title !== "string" || !data.title.trim()) {
      errors.push("Task title is required.");
    } else if (data.title.trim().length > 100) {
      errors.push("Task title cannot exceed 100 characters.");
    }
  }

  if (data.description !== undefined) {
    if (
      typeof data.description !== "string" ||
      data.description.length > 1000
    ) {
      errors.push("Description must be text with at most 1000 characters.");
    }
  }

  if (
    data.isCompleted !== undefined &&
    typeof data.isCompleted !== "boolean"
  ) {
    errors.push("Completion status must be a boolean value.");
  }

  if (data.dueDate !== undefined && data.dueDate !== null) {
    if (
      typeof data.dueDate !== "string" ||
      !Number.isFinite(Date.parse(data.dueDate))
    ) {
      errors.push("Please provide a valid due date.");
    }
  }

  return errors;
};

// Check MongoDB document IDs
const validTaskId = (id) => mongoose.isValidObjectId(id);

// Build a query restricted to the current user
const ownedTaskQuery = (taskId, userId) => ({
  _id: taskId,
  user: userId,
});

// CREATE TASK
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const errors = validateTask(req.body);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        message: "Invalid task information.",
        errors,
      });
    }

    const { title, description, dueDate } = req.body;

    const task = await Task.create({
      title: title.trim(),
      description: description ?? "",
      dueDate: dueDate ?? null,
      user: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Task created successfully.",
      data: task,
    });
  })
);

// GET ALL TASKS
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = {
      user: req.user._id,
    };

    const { completed } = req.query;

    if (completed !== undefined) {
      if (!["true", "false"].includes(completed)) {
        return res.status(400).json({
          success: false,
          message: "Completed filter must be true or false.",
        });
      }

      query.isCompleted = completed === "true";
    }

    const tasks = await Task.find(query).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  })
);

// GET ONE TASK
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!validTaskId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task identifier.",
      });
    }

    const task = await Task.findOne(
      ownedTaskQuery(id, req.user._id)
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: task,
    });
  })
);

// REPLACE TASK
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!validTaskId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task identifier.",
      });
    }

    const errors = validateTask(req.body);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        message: "Please correct the task information.",
        errors,
      });
    }

    const { title, description, isCompleted, dueDate } = req.body;

    const replacement = {
      title: title.trim(),
      description: description ?? "",
      isCompleted: isCompleted ?? false,
      dueDate: dueDate ?? null,
    };

    const updatedTask = await Task.findOneAndUpdate(
      ownedTaskQuery(id, req.user._id),
      { $set: replacement },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task updated successfully.",
      data: updatedTask,
    });
  })
);

// UPDATE SELECTED FIELDS
router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!validTaskId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task identifier.",
      });
    }

    const changes = req.body;

    if (
      !changes ||
      typeof changes !== "object" ||
      Array.isArray(changes) ||
      Object.keys(changes).length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one field to update.",
      });
    }

    const errors = validateTask(changes, false);

    if (errors.length) {
      return res.status(400).json({
        success: false,
        message: "Invalid task changes.",
        errors,
      });
    }

    const updates = { ...changes };

    if (updates.title !== undefined) {
      updates.title = updates.title.trim();
    }

    const updatedTask = await Task.findOneAndUpdate(
      ownedTaskQuery(id, req.user._id),
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task changes saved successfully.",
      data: updatedTask,
    });
  })
);

// DELETE TASK
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!validTaskId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task identifier.",
      });
    }

    const deletedTask = await Task.findOneAndDelete(
      ownedTaskQuery(id, req.user._id)
    );

    if (!deletedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully.",
      data: deletedTask,
    });
  })
);

export default router;
