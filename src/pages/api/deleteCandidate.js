// import { MongoClient, ObjectId } from 'mongodb';

// const uri = process.env.MONGODB_URI;
// const client = new MongoClient(uri);

// export default async function handler(req, res) {
//   if (req.method === 'DELETE') {
//     try {
//       await client.connect();
//       const database = client.db('AlSayed');
//       const collection = database.collection('resumes');

//        const { _id } = req.query;

//       if (!_id) {
//         return res.status(400).json({ message: "Missing _id in request query" });
//       }

//       // ✅ Convert _id to ObjectId safely
//       const deleteCandidate = await collection.deleteOne({ _id: new ObjectId(_id) });

//       if (deleteCandidate.deletedCount === 1) {
//         res.status(200).json({ message: `Candidate ${_id} deleted successfully` });
//       } else {
//         res.status(404).json({ message: `Candidate ${_id} not found` });
//       }
      
//     } catch (error) {
//       console.error('Error deleting candidate:', error);
//       res.status(500).json({ message: 'Failed to delete candidate', error });
//     } finally {
//       await client.close();
//     }
//   } else {
//     res.status(405).json({ message: 'Method not allowed' });
//   }
// }




import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI;

export default async function handler(req, res) {
  if (req.method !== "DELETE") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const { _id } = req.query;
  if (!_id) {
    return res.status(400).json({ message: "Missing _id in request query" });
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const database = client.db("AlSayed");
    const collection = database.collection("resumes");

    const result = await collection.deleteOne({ _id: new ObjectId(_id) });

    if (result.deletedCount === 1) {
      res.status(200).json({ message: `Candidate ${_id} deleted successfully` });
    } else {
      res.status(404).json({ message: `Candidate ${_id} not found` });
    }
  } catch (error) {
    console.error("Error deleting candidate:", error);
    res.status(500).json({ message: "Failed to delete candidate", error: error.message });
  } finally {
    await client.close();
  }
}
