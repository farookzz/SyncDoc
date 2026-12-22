# SyncDoc – Abstract Syntax Tree (AST) Structure

## 1. Introduction

The Abstract Syntax Tree (AST) defines how document content is organized and stored in SyncDoc. Instead of storing content as plain text, SyncDoc represents it using structured JSON objects called nodes.

Each node represents a specific type of content, making documents easier to validate, store, retrieve and transform.

## 2. AST Node Types

SyncDoc initially supports four types of AST nodes:

### 2.1 Document Node

- Acts as the root node of the document.
- Contains an array of child nodes.
- Every document must have exactly one root node.
- The root node uses the type `document`.

### 2.2 Heading Node

- Represents document headings.
- Contains a unique block ID.
- Supports heading levels from 1 to 6.
- Stores the heading content as text.

### 2.3 Paragraph Node

- Represents normal text content.
- Contains a unique block ID.
- Stores the paragraph content as a string.

### 2.4 Code Node

- Represents programming code blocks.
- Contains a unique block ID.
- Stores the programming language.
- Stores the code content as a string.

## 3. AST JSON Structure

A SyncDoc document follows a hierarchical JSON structure. The document node acts as the parent, while heading, paragraph and code nodes are its children.

```json
{
  "type": "document",
  "children": [
    {
      "id": "block-001",
      "type": "heading",
      "level": 1,
      "text": "Welcome to SyncDoc"
    },
    {
      "id": "block-002",
      "type": "paragraph",
      "text": "A collaborative document editor."
    },
    {
      "id": "block-003",
      "type": "code",
      "language": "javascript",
      "text": "console.log('Hello SyncDoc');"
    }
  ]
}
```

## 4. AST Validation Rules

The following rules define the expected structure and constraints of AST data:

- Every document must have exactly one root node of type `document`.
- The root node must contain a `children` array.
- Every child node must have a unique ID within the document.
- Only heading, paragraph and code nodes are supported as initial child types.
- Heading levels must be integers between 1 and 6.
- Code nodes must contain a non-empty programming language.
- Text content must always be a string.
- Unsupported node types must be rejected.
- Heading, paragraph and code nodes are leaf nodes and must not contain child nodes.

## 5. Design Considerations

- **Unique Identification:** Every content block has its own ID to identify it independently.
- **Structured Storage:** JSON-based representation keeps document content organized.
- **Data Consistency:** Validation rules ensure that stored AST data follows the defined structure.
- **Extensibility:** Additional node types and nested structures can be introduced in future versions with team approval.
- **Transformation Support:** The structured representation provides a foundation for converting AST content into HTML.

## 6. Conclusion

The AST structure provides a consistent representation of document content in SyncDoc. By defining standard node types, field requirements and validation rules, it establishes a foundation for database storage, document processing and future transformation features.