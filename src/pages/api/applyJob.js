import { connectToDatabase } from "@/lib/db";
import Resume from "@/Models/Resume";
import formidable from "formidable";
import fs from "fs/promises";

// 🚫 Disable Next.js default body parser for file uploads
export const config = {
  api: { bodyParser: false },
};

// 🧩 Parse form data (fields + file) using formidable
const parseForm = (req) =>
  new Promise((resolve, reject) => {
    const form = formidable({ multiples: false, keepExtensions: true });
    form.parse(req, (err, fields, files) => {
      if (err) reject(err);
      else resolve({ fields, files });
    });
  });

// 📄 GET — Fetch all resumes (excluding file data for performance)
async function handleGet(req, res) {
  try {
    await connectToDatabase();
    const resumes = await Resume.find({}, "-file"); // Exclude large binary data
    return res.status(200).json(resumes);
  } catch (error) {
    console.error("❌ Error fetching resumes:", error);
    return res.status(500).json({ error: "Failed to fetch resumes" });
  }
}

// 📤 POST — Upload and save resume (binary + file URL)
async function handlePost(req, res) {
  try {
    const { fields, files } = await parseForm(req);
  

    // ✅ Validate file existence
    const file = files.file?.[0] || files.file;
    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // ✅ Parse form details (JSON)
    const details = fields.formData 
      ? JSON.parse(fields.formData [0] || fields.formData )
      : {};

    // ✅ Read uploaded file as binary buffer
    const fileBuffer = await fs.readFile(file.filepath);

    // ✅ Connect to MongoDB
    await connectToDatabase();

    // ✅ Create initial resume document
    const resume = new Resume({
      fileName: file.originalFilename,
      contentType: file.mimetype,
      file: fileBuffer,
      size: file.size,
      jobEmailKey: `${details.jobId}${details.email}`, 
      ...details,
    });

    // ✅ Generate file URL (API endpoint for download/preview)
    resume.fileUrl = `/api/file/${resume._id}`;

    

    // ✅ Save final document
    await resume.save();



    return res.status(200).json({
      message: "File uploaded successfully",
      id: resume._id,
      fileName: resume.fileName,
      fileUrl: resume.fileUrl,
    });
  } catch (error) {
    
  if (error.code === 11000) {
    // Duplicate key error (MongoDB)
    return res.status(409).json({
      error: "You have already applied for this job using this email address.",
    });
  }

  // Other MongoDB error message (fallback)
  const message =
    error?.errorResponse?.errmsg ||
    error.message ||
    "An unexpected error occurred while uploading the resume.";

  return res.status(500).json({ error: message });
  }
}

// 🚀 Main API handler
export default async function handler(req, res) {
  switch (req.method) {
    case "GET":
      return handleGet(req, res);
    case "POST":
      return handlePost(req, res);
    default:
      res.setHeader("Allow", ["GET", "POST"]);
      return res
        .status(405)
        .json({ error: `Method ${req.method} Not Allowed` });
  }
}
