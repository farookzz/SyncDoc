
const Document = require("../../../Database/models/Document");

const createDocument = async (req, res) => {
  try {
    const { title, content } = req.body;

    // Check required request fields
    if (!title || !content) {
      return res.status(400).json({
        status: "error",
        message: "Title and content are required",
      });
    }

    // Get owner ID from authenticated user
    const ownerId = req.user?.id;

    if (!ownerId) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required",
      });
    }

    // Create document in MongoDB
    const document = await Document.create({
      title,
      content,
      ownerId,
    });

    // Map MongoDB _id to API id
    const savedDocument = document.toObject();
    const { _id, ...documentData } = savedDocument;

    return res.status(201).json({
      status: "success",
      message: "Document created successfully",
      data: {
        id: _id.toString(),
        ...documentData,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        status: "error",
        message: error.message,
      });
    }

    console.error("Create document error:", error.message);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

module.exports = {
  createDocument,
};
