
const Document = require("../../../Database/models/Document");

// ==========================================
// CREATE DOCUMENT
// POST /api/documents
// ==========================================
const createDocument = async (req, res) => {
  try {
    const { title, content } = req.body || {};
    const ownerId = req.user?.id;

    if (!ownerId) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required",
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        status: "error",
        message: "Document title is required",
      });
    }

    if (title.trim().length > 100) {
      return res.status(400).json({
        status: "error",
        message: "Document title cannot exceed 100 characters",
      });
    }

    if (!content || typeof content !== "object" || Array.isArray(content)) {
      return res.status(400).json({
        status: "error",
        message: "Valid document content is required",
      });
    }

    const document = await Document.create({
      title: title.trim(),
      content,
      ownerId,
    });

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
    if (error.name === "ValidationError" || error.name === "CastError") {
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

// ==========================================
// GET ALL DOCUMENTS
// GET /api/documents
// ==========================================
const getDocuments = async (req, res) => {
  try {
    const ownerId = req.user?.id;

    if (!ownerId) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required",
      });
    }

    const documents = await Document.find({ ownerId })
      .sort({ updatedAt: -1 });

    return res.status(200).json({
      status: "success",
      message: "Documents retrieved successfully",
      data: documents.map((document) => {
        const documentData = document.toObject();
        const { _id, ...data } = documentData;

        return {
          id: _id.toString(),
          ...data,
        };
      }),
    });
  } catch (error) {
    console.error("Get documents error:", error.message);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

// ==========================================
// GET ONE DOCUMENT
// GET /api/documents/:id
// ==========================================
const getDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const ownerId = req.user?.id;

    if (!ownerId) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required",
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid document ID",
      });
    }

    const document = await Document.findOne({
      _id: id,
      ownerId,
    });

    if (!document) {
      return res.status(404).json({
        status: "error",
        message: "Document not found",
      });
    }

    const documentData = document.toObject();
    const { _id, ...data } = documentData;

    return res.status(200).json({
      status: "success",
      message: "Document retrieved successfully",
      data: {
        id: _id.toString(),
        ...data,
      },
    });
  } catch (error) {
    console.error("Get document error:", error.message);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

// ==========================================
// UPDATE DOCUMENT
// PUT /api/documents/:id
// ==========================================
const updateDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content } = req.body || {};
    const ownerId = req.user?.id;

    if (!ownerId) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required",
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        status: "error",
        message: "Invalid document ID",
      });
    }

    if (title === undefined && content === undefined) {
      return res.status(400).json({
        status: "error",
        message: "Provide a title or content to update",
      });
    }

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          status: "error",
          message: "Document title cannot be empty",
        });
      }

      if (title.trim().length > 100) {
        return res.status(400).json({
          status: "error",
          message: "Document title cannot exceed 100 characters",
        });
      }
    }

    if (
      content !== undefined &&
      (!content || typeof content !== "object" || Array.isArray(content))
    ) {
      return res.status(400).json({
        status: "error",
        message: "Valid document content is required",
      });
    }

    const document = await Document.findOne({
      _id: id,
      ownerId,
    });

    if (!document) {
      return res.status(404).json({
        status: "error",
        message: "Document not found",
      });
    }

    if (title !== undefined) {
      document.title = title.trim();
    }

    if (content !== undefined) {
      document.content = content;
    }

    await document.save();

    const updatedDocument = document.toObject();
    const { _id, ...documentData } = updatedDocument;

    return res.status(200).json({
      status: "success",
      message: "Document updated successfully",
      data: {
        id: _id.toString(),
        ...documentData,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        status: "error",
        message: error.message,
      });
    }

    console.error("Update document error:", error.message);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

module.exports = {
  createDocument,
  getDocuments,
  getDocument,
  updateDocument,
};
