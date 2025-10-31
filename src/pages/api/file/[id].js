import { connectToDatabase } from "@/lib/db";
import Resume from "@/Models/Resume";

export default async function handler(req, res) {
  const { id } = req.query;

  try {
    await connectToDatabase();
    const resume = await Resume.findById(id);

    if (!resume) {
      return res.status(404).json({ error: "File not found" });
    }

    res.setHeader("Content-Type", resume.contentType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${resume.fileName}"`
    );

    //return res.send(resume.file);
    return res.send(resume.file);
  } catch (error) {
    console.error("❌ Error fetching file:", error);
    return res.status(500).json({ error: "Failed to fetch file" });
  }
}
