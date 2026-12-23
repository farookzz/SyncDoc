
const mongoose = require("mongoose");

const headingSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ["heading"],
            required: true
        },
        level: {
            type: Number,
            required: true,
            min: 1,
            max: 6,
            validate: {
                validator: Number.isInteger,
                message: "Heading level must be an integer between 1 and 6"
            }
        },
        text: {
            type: String,
            required: true
        }
    },
    { _id: false }
);

const paragraphSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ["paragraph"],
            required: true
        },
        text: {
            type: String,
            required: true
        }
    },
    { _id: false }
);

const codeSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true
        },
        type: {
            type: String,
            enum: ["code"],
            required: true
        },
        language: {
            type: String,
            required: true,
            trim: true
        },
        text: {
            type: String,
            required: true
        }
    },
    { _id: false }
);

const astNodeSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["heading", "paragraph", "code"],
            required: true
        }
    },
    { _id: false, strict: false }
);

astNodeSchema.add({
    id: {
        type: String,
        required: true
    }
});

const documentAstSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["document"],
            required: true
        },
        children: {
            type: [astNodeSchema],
            required: true,
            default: []
        }
    },
    { _id: false }
);

module.exports = {
    headingSchema,
    paragraphSchema,
    codeSchema,
    documentAstSchema
};
