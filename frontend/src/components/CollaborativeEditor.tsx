
import { useEffect, useState } from "react";
import * as Y from "yjs";
import type { BlockNode, AstRoot } from "../types/ast";
import { connectSocket } from "../services/socket";
import { updateDocument } from "../services/documents";

type Props = {
  documentId: string;
  initialContent: AstRoot;
};

type SocketAck = {
  success: boolean;
  message?: string;
};

export default function CollaborativeEditor({
  documentId,
  initialContent,
}: Props) {
  const [blocks, setBlocks] = useState<BlockNode[]>([]);
  const [sharedBlocks, setSharedBlocks] =
    useState<Y.Array<BlockNode> | null>(null);
  const [connected, setConnected] = useState(false);
  const [synced, setSynced] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const ydoc = new Y.Doc();
    const yBlocks = ydoc.getArray<BlockNode>("blocks");

    let active = true;
    let joined = false;
    let socket: ReturnType<typeof connectSocket> | null = null;

    const refreshBlocks = () => {
      if (active) {
        setBlocks(yBlocks.toArray());
      }
    };

    const handleLocalUpdate = (
      update: Uint8Array,
      origin: unknown
    ) => {
      if (!active || origin === "remote" || !joined || !socket) {
        return;
      }

      socket.emit(
        "document-update",
        { documentId, update },
        (result: SocketAck) => {
          if (active && !result.success) {
            setError(
              result.message || "Unable to save document update."
            );
          }
        }
      );
    };

    const handleSync = (data: {
      documentId: string;
      update: Uint8Array | number[];
    }) => {
      if (!active || data.documentId !== documentId) return;

      try {
        Y.applyUpdate(ydoc, new Uint8Array(data.update), "remote");

        joined = true;
        setSharedBlocks(yBlocks);

        if (
          yBlocks.length === 0 &&
          initialContent.children.length > 0
        ) {
          ydoc.transact(() => {
            yBlocks.insert(0, initialContent.children);
          });
        }

        refreshBlocks();
        setSynced(true);
        setError("");
      } catch {
        setError("Unable to synchronize document.");
      }
    };

    const handleRemoteUpdate = (data: {
      documentId: string;
      update: Uint8Array | number[];
    }) => {
      if (!active || data.documentId !== documentId) return;

      try {
        Y.applyUpdate(ydoc, new Uint8Array(data.update), "remote");
      } catch {
        setError("Unable to apply remote update.");
      }
    };

    const joinDocument = () => {
      if (!socket || !active || joined) return;

      socket.emit(
        "join-document",
        { documentId },
        (result: SocketAck) => {
          if (!active) return;

          if (!result.success) {
            setError(
              result.message || "Unable to join document."
            );
          }
        }
      );
    };

    const handleConnect = () => {
      setConnected(true);
      joinDocument();
    };

    const handleDisconnect = () => {
      setConnected(false);
      setSynced(false);
      joined = false;
      setSharedBlocks(null);
    };

    const handleConnectError = (err: Error) => {
      setConnected(false);
      setSynced(false);
      setError(err.message);
    };

    yBlocks.observe(refreshBlocks);
    ydoc.on("update", handleLocalUpdate);

    try {
      socket = connectSocket();

      socket.on("document-sync", handleSync);
      socket.on("document-update", handleRemoteUpdate);
      socket.on("connect", handleConnect);
      socket.on("disconnect", handleDisconnect);
      socket.on("connect_error", handleConnectError);

      if (socket.connected) {
        queueMicrotask(() => {
          if (active) {
            handleConnect();
          }
        });
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : "Unable to connect to collaboration server.";

      queueMicrotask(() => {
        if (active) {
          setError(errorMessage);
        }
      });
    }

    return () => {
      active = false;

      if (socket) {
        socket.off("document-sync", handleSync);
        socket.off("document-update", handleRemoteUpdate);
        socket.off("connect", handleConnect);
        socket.off("disconnect", handleDisconnect);
        socket.off("connect_error", handleConnectError);
      }

      yBlocks.unobserve(refreshBlocks);
      ydoc.off("update", handleLocalUpdate);
      ydoc.destroy();
    };
  }, [documentId, initialContent]);

  // Save document changes to MongoDB through the REST API.
  useEffect(() => {
    if (!connected || !synced || !sharedBlocks) return;

    const timeout = window.setTimeout(async () => {
      try {
        await updateDocument(documentId, {
          content: {
            type: "document",
            children: blocks,
          },
        });

        setError("");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to save document."
        );
      }
    }, 700);

    return () => window.clearTimeout(timeout);
  }, [blocks, connected, synced, sharedBlocks, documentId]);

  function updateBlock(index: number, updated: BlockNode) {
    if (!sharedBlocks || !connected) {
      setError("Document is not synchronized yet.");
      return;
    }

    sharedBlocks.doc?.transact(() => {
      sharedBlocks.delete(index, 1);
      sharedBlocks.insert(index, [updated]);
    });
  }

  function addParagraph() {
    if (!sharedBlocks || !connected) {
      setError("Document is not synchronized yet.");
      return;
    }

    const newBlock: BlockNode = {
      id: crypto.randomUUID(),
      type: "paragraph",
      text: "",
    };

    sharedBlocks.push([newBlock]);
  }

  function deleteBlock(index: number) {
    if (!sharedBlocks || !connected) {
      setError("Document is not synchronized yet.");
      return;
    }

    sharedBlocks.delete(index, 1);
  }

  return (
    <section style={{ marginTop: "20px" }}>
      <p>
        Collaboration:{" "}
        <strong>
          {connected && synced ? "Connected" : "Connecting..."}
        </strong>
      </p>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <button onClick={addParagraph} disabled={!connected || !synced}>
        + Add paragraph
      </button>

      {blocks.map((block, index) => (
        <div
          key={block.id}
          style={{
            border: "1px solid #ddd",
            borderRadius: "8px",
            padding: "12px",
            marginTop: "12px",
          }}
        >
          {block.type === "heading" ? (
            <input
              value={block.text}
              onChange={(e) =>
                updateBlock(index, {
                  ...block,
                  text: e.target.value,
                })
              }
              placeholder="Heading"
            />
          ) : (
            <textarea
              value={block.text}
              onChange={(e) =>
                updateBlock(index, {
                  ...block,
                  text: e.target.value,
                })
              }
              placeholder={
                block.type === "code"
                  ? "Write code..."
                  : "Write something..."
              }
            />
          )}

          <button
            onClick={() => deleteBlock(index)}
            disabled={!connected || !synced}
          >
            Delete block
          </button>
        </div>
      ))}
    </section>
  );
}
