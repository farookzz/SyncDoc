const mongoose = require("mongoose");
const { documentAstSchema } = require("./AST");
const validateAST = require("../validators/astValidator");

const documentSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        title: {
            type: String,
            required: true,
            trim: true
        },
        content: {
            type: documentAstSchema,
            required: true,
            validate: {
                validator: function(value) {
                    return validateAST(value).valid;
                },
                message: function(props) {
                    return validateAST(props.value).errors.join(", ");
                }
            }
        },
        ownerId: {
            type: String,
            required: true,
            trim: true
        }
    },
    {
    timestamps: true,
    versionKey: false,
    toJSON: {
        virtuals: true,
        transform: function(doc, ret) {
            ret.id = ret._id.toString();
            delete ret._id;
            return ret;
        }
    }
}
);

const Document = mongoose.model("Document", documentSchema);

module.exports = Document;