"use client";
import React, { useEffect, useState, useMemo } from "react";
import Dashboard from "../Dashboard";
import axios from "axios";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import Loader from "@/components/loaders/Loader";
import Swal from "sweetalert2";

const ViewResume = () => {
  const [data, setData] = useState([]);
  const [loader, setLoader] = useState(false);
  const [filters, setFilters] = useState({
    position: "",
    location: "",
    date: "",
  });
  const [visibleCount, setVisibleCount] = useState(20);

  // ✅ Fetch resumes from MongoDB
  const fetchResumes = async () => {
    try {
      setLoader(true);
      const res = await axios.get("/api/applyJob", {
        headers: { "Cache-Control": "no-cache" },
      });
      setData(res.data || []);
    } catch (err) {
      console.error("❌ Error fetching resumes:", err);
      Swal.fire("Error", "Failed to fetch resumes.", "error");
    } finally {
      setLoader(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  // ✅ Filter logic
  const filteredData = useMemo(() => {
    return data
      .slice(0, visibleCount)
      .filter((user) => {
        const matchesPosition =
          !filters.position ||
          user.position?.toLowerCase().includes(filters.position.toLowerCase());
        const matchesLocation =
          !filters.location ||
          user.currentLocation
            ?.toLowerCase()
            .includes(filters.location.toLowerCase());
        const matchesDate =
          !filters.date ||
          (user.dob &&
            new Date(user.dob).toISOString().slice(0, 10) === filters.date);
        return matchesPosition && matchesLocation && matchesDate;
      });
  }, [data, filters, visibleCount]);

  // ✅ Download all visible resumes as ZIP
  const handleDownloadAll = async () => {
    if (!filteredData.length) return;

    const confirm = await Swal.fire({
      title: "Download all visible resumes?",
      text: "This will include only the filtered results.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Download",
    });

    if (!confirm.isConfirmed) return;
    setLoader(true);

    try {
      const zip = new JSZip();
      for (const user of filteredData) {
        if (user.fileUrl) {
          const response = await fetch(user.fileUrl);
          const blob = await response.blob();
          const arrayBuffer = await blob.arrayBuffer();
          zip.file(user.fileName || "resume.pdf", arrayBuffer);
        }
      }

      const blob = await zip.generateAsync({ type: "blob" });
      saveAs(blob, "resumes.zip");
    } catch (error) {
      console.error("❌ ZIP Error:", error);
      Swal.fire("Error", "Failed to generate ZIP.", "error");
    } finally {
      setLoader(false);
    }
  };

  // ✅ Preview file directly
  const handlePreview = (user) => {
    if (user.fileUrl) window.open(user.fileUrl, "_blank");
  };

  // ✅ Delete candidate
  const handleDelete = async (user) => {
    const confirm = await Swal.fire({
      title: `Delete ${user.candidateName}?`,
      text: "This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "Delete",
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await fetch(`/api/deleteCandidate?_id=${user._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        Swal.fire("Deleted!", "Candidate removed successfully.", "success");
        fetchResumes();
      } else {
        Swal.fire("Failed", "Could not delete candidate.", "error");
      }
    } catch (error) {
      console.error("❌ Delete Error:", error);
      Swal.fire("Error", "Something went wrong.", "error");
    }
  };

  const uniquePositions = useMemo(
    () => [...new Set(data.map((u) => u.position).filter(Boolean))],
    [data]
  );
  const uniqueLocations = useMemo(
    () => [...new Set(data.map((u) => u.currentLocation).filter(Boolean))],
    [data]
  );

  return (
    <div className="min-h-screen bg-BgColor-testing">
      <Dashboard />
      <div className="lg:px-[8%] lg:py-10 p-5">
        <p className="text-lg py-4 font-semibold">View Candidates Information</p>

        {/* 🔍 Filters */}
        <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
          <div className="flex flex-wrap gap-4">
            <input
              type="text"
              list="positions"
              placeholder="Search by Position"
              value={filters.position}
              onChange={(e) =>
                setFilters({ ...filters, position: e.target.value })
              }
              className="p-2 rounded-md border text-black border-gray-400"
            />
            <datalist id="positions">
              {uniquePositions.map((pos, i) => (
                <option key={i} value={pos} />
              ))}
            </datalist>

            <input
              type="text"
              list="locations"
              placeholder="Search by Location"
              value={filters.location}
              onChange={(e) =>
                setFilters({ ...filters, location: e.target.value })
              }
              className="p-2 rounded-md border text-black border-gray-400"
            />
            <datalist id="locations">
              {uniqueLocations.map((loc, i) => (
                <option key={i} value={loc} />
              ))}
            </datalist>

            <input
              type="date"
              value={filters.date}
              onChange={(e) =>
                setFilters({ ...filters, date: e.target.value })
              }
              className="p-2 rounded-md border text-black border-gray-400"
            />
          </div>

          {filteredData.length > 0 && (
            <button
              onClick={handleDownloadAll}
              className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-md shadow transition"
            >
              Download All (Visible)
            </button>
          )}
        </div>

        <hr className="border-t border-black my-4" />

        {loader ? (
          <Loader />
        ) : filteredData.length === 0 ? (
          <p className="text-gray-500">No resumes found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredData.map((user) => (
              <div
                key={user._id}
                className="bg-BgColor-contactcolor border border-gray-200 rounded-lg shadow-md p-5 transition hover:shadow-lg"
              >
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-2 capitalize">
                    {user.candidateName}
                  </h3>
                  <p className="text-sm text-gray-600 mb-4 capitalize">
                    {user.position}
                  </p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-700">
                    <p><strong>Email:</strong> {user.email}</p>
                    <p><strong>Contact:</strong> {user.contactNumber}</p>
                    <p><strong>Location:</strong> {user.currentLocation}</p>
                    <p><strong>Nationality:</strong> {user.nationality}</p>
                    <p><strong>DOB:</strong> {user.dob}</p>
                    <p><strong>Education:</strong> {user.education}</p>
                    <p><strong>Current Salary:</strong> {user.currentSalary}</p>
                    <p><strong>Expected Salary:</strong> {user.expectedSalary}</p>
                  </div>
                </div>

                {/* ✅ Always show buttons if fileUrl exists */}
                {user.fileUrl && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    <a
                      href={user.fileUrl}
                      download={user.fileName}
                      className="bg-violet-600 hover:bg-violet-700 text-white px-3 py-1 rounded-md text-sm"
                    >
                      Download
                    </a>
                    <button
                      onClick={() => handlePreview(user)}
                      className="bg-yellow-400 hover:bg-yellow-500 text-black px-3 py-1 rounded-md text-sm"
                    >
                      Preview
                    </button>
                    <button
                      onClick={() => handleDelete(user)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded-md text-sm"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {visibleCount < data.length && (
          <div className="flex justify-center mt-8">
            <button
              onClick={() => setVisibleCount((prev) => prev + 20)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md shadow"
            >
              Load More
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewResume;
