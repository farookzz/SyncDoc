
const Document = require("../../../Database/models/Document");
const validateAST = require("../../../Database/validators/astValidator");
const astToHtml = require("../utils/astToHtml");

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

const getDocuments = async (req, res) => {
  try {
    const ownerId = req.user?.id;

    if (!ownerId) {
      return res.status(401).json({
        status: "error",
        message: "Authentication required",
      });
    }

    const documents = await Document.find({ ownerId }).sort({ updatedAt: -1 });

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

    const document = await Document.findOne({ _id: id, ownerId });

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

    const document = await Document.findOne({ _id: id, ownerId });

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

// EXPORT DOCUMENT AS HTML
const exportDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { format } = req.query;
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

    if (format !== "html") {
      return res.status(400).json({
        status: "error",
        message: "Unsupported export format. Use format=html",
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

    const validation = validateAST(document.content);

    if (!validation.valid) {
      return res.status(400).json({
        status: "error",
        message: "Invalid document structure",
        errors: validation.errors,
      });
    }

    const html = astToHtml(document.content, document.title);

    const safeFilename =
      document.title.replace(/[^a-z0-9-_]/gi, "_").slice(0, 100) ||
      "document";

    res.setHeader("Content-Type", "text/html; charset=utf-8");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeFilename}.html"`
    );

    return res.status(200).send(html);
  } catch (error) {
    console.error("Export document error:", error.message);

    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

// EXPORT CONTROLLERS
module.exports = {
  createDocument,
  getDocuments,
  getDocument,
  updateDocument,
  exportDocument,
};
