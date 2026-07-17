import asyncHandler from "express-async-handler";
import Contact from "../models/Contact.js";

// @desc Submit a contact/support message (public)
// @route POST /api/contact
export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !subject || !message) {
    res.status(400);
    throw new Error("All fields are required");
  }
  const contact = await Contact.create({ name, email, subject, message });
  res.status(201).json({ success: true, message: "Your message has been sent. Our support team will review it shortly.", contact });
});

// @desc Get all support messages (admin) — supports search + status filter
// @route GET /api/admin/support
export const getContacts = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const query = {};
  if (status) query.status = status;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { subject: { $regex: search, $options: "i" } },
      { message: { $regex: search, $options: "i" } },
    ];
  }
  const pageNum = Number(page);
  const limitNum = Number(limit);
  const [contacts, total, pendingCount] = await Promise.all([
    Contact.find(query).sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum),
    Contact.countDocuments(query),
    Contact.countDocuments({ status: "Pending" }),
  ]);
  res.json({ success: true, contacts, page: pageNum, pages: Math.ceil(total / limitNum), total, pendingCount });
});

// @desc Get single support message (admin)
// @route GET /api/admin/support/:id
export const getContactById = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);
  if (!contact) {
    res.status(404);
    throw new Error("Message not found");
  }
  res.json({ success: true, contact });
});

// @desc Update support message status (admin) — Pending / Replied / Resolved, no email sent
// @route PUT /api/admin/support/:id/status
export const updateContactStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["Pending", "Replied", "Resolved"].includes(status)) {
    res.status(400);
    throw new Error("Invalid status");
  }
  const contact = await Contact.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!contact) {
    res.status(404);
    throw new Error("Message not found");
  }
  res.json({ success: true, contact });
});

// @desc Delete a support message (admin)
// @route DELETE /api/admin/support/:id
export const deleteContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findByIdAndDelete(req.params.id);
  if (!contact) {
    res.status(404);
    throw new Error("Message not found");
  }
  res.json({ success: true, message: "Message deleted" });
});
