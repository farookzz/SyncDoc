
const mongoose = require("mongoose");

const documentSyncStateSchema = new mongoose.Schema(
  {
    documentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      unique: true,
    },

    state: {
      type: Buffer,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const DocumentSyncState = mongoose.model(
  "DocumentSyncState",
  documentSyncStateSchema
);

module.exports = DocumentSyncState;
