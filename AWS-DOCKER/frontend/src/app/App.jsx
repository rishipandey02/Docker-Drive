import "./App.css";
import { Editor } from "@monaco-editor/react";
import { MonacoBinding } from "y-monaco";
import { useRef, useMemo, useState, useEffect } from "react";
import * as Y from "yjs";
import { SocketIOProvider } from "y-socket.io";

function App() {
  // editor reference
  const editortRef = useRef(null);

  // username
  const [username, setUsername] = useState(() => {
    return new URLSearchParams(window.location.search).get("username") || "";
  });

  // Editor and Provider states
  const [editor, setEditor] = useState(null);
  const [provider, setProvider] = useState(null);

  // connected user
  const [users, setUsers] = useState([]);

  // yjs document
  const ydoc = useMemo(() => new Y.Doc(), []);

  // Shared Text
  const yText = useMemo(() => ydoc.getText("monaco"), [ydoc]);

  // Join room
  const handleJoin = (e) => {
    e.preventDefault();
    const name = e.target.username.value.trim();

    if (!name) return;

    window.history.pushState({}, "", `?username=${encodeURIComponent(name)}`);
    setUsername(name);
  };

  // initialize Socket.io Provider
  useEffect(() => {
    if (!username) return;

    const socketProvider = new SocketIOProvider(
      "/",
      "monaco",
      ydoc,
      { autoConnect: true },
    );

    // register current user
    socketProvider.awareness.setLocalStateField("user", { username });

    //  update connected user

    const updateUsers = () => {
      const states = Array.from(socketProvider.awareness.getStates().entries());

      const connectedUsers = states
        .filter(([clientId, state]) => state.user?.username)
        .map(([clientId, state]) => ({
          clientId,
          username: state.user.username,
        }));

      setUsers(connectedUsers);
    };

    socketProvider.awareness.on("change", updateUsers);

    updateUsers();

    setProvider(socketProvider);

    // cleanup

    return () => {
      socketProvider.awareness.off("change", updateUsers);

      socketProvider.awareness.setLocalState(null);

      socketProvider.disconnect();

      setProvider(null);
      setUsers([]);
    };
  }, [username, ydoc]);

  // initilize monaco + yjs binding

  useEffect(() => {
    if (!editor || !provider) return;

    const model = editor.getModel();

    if (!model) return;

    const binding = new MonacoBinding(
      yText,
      model,
      new Set([editor]),
      provider.awareness,
    );

    return () => {
      binding.destroy();
    };
  }, [editor, provider, yText]);

  // Monace initiallization
  const handleMount = (editorInstance) => {
    editortRef.current = editorInstance;
    setEditor(editorInstance)
  };

  // username Screen
  if (!username) {
    return (
      <main className="h-screen w-full bg-gray-600 flex gap-4 p-4 items-center justify-center">
        <form onSubmit={handleJoin} className="flex flex-col gap-4">
          <input
            type="text"
            placeholder="Enter Your Username"
            className="p-2 rounded-lg bg-gray-700 text-white"
            name="username"
          />
          <button className="p-2 rounded-lg bg-green-200  text-gray-950 font-bold">
            Join
          </button>
        </form>
      </main>
    );
  }

  return (
    <>
      <main className="h-screen w-full bg-gray-800 flex gap-4 p-3">
        <aside className="h-full w-1/6 bg-gray-950 rounded-lg">
          <h2 className="text-2xl font-bold p-4 text-amber-50 border-b-gray-700">Users</h2>
          <ul className="p-4">
            {users.map((user) => (
              <li
                key={user.clientId}
                className="p-2 bg-cyan-500 text-white rounded mb-2"
              >
                {user.username}
                {user.username === username && (
                    <span className="text-gray-400 ml-2">
                       (You)
                    </span>
                  )}
              </li>
            ))}
          </ul>
        </aside>
        <section className="w-3/3 bg-neutral-900 rounded-lg overflow-hidden ">
          <Editor
            height="100%"
            defaultLanguage="javascript"
            defaultValue="// Some Comment"
            theme="vs-dark"
            onMount={handleMount}
          />
        </section>
      </main>
    </>
  );
}

export default App;
