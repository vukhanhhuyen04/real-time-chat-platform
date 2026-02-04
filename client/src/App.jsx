import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const socket = io("http://localhost:5001");

function App() {
  const [status, setStatus] = useState("connecting...");
  const [pong, setPong] = useState(null);

  useEffect(() => {
    socket.on("connect", () => {
      setStatus("connected: " + socket.id);
    });

    socket.on("disconnect", () => {
      setStatus("disconnected");
    });

    socket.on("pong", (data) => {
      setPong(data);
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("pong");
    };
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h2>Chat App Client</h2>
      <p>{status}</p>

      <button onClick={() => socket.emit("ping")}>
        Send ping
      </button>

      {pong && (
        <pre>{JSON.stringify(pong, null, 2)}</pre>
      )}
    </div>
  );
}

export default App;
