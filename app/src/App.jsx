import { useState, useEffect } from "react";

function App() {
  const [status, setStatus] = useState("loading");
  const [env, setEnv] = useState("");

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => {
        setStatus(d.status);
        setEnv(d.environment);
      })
      .catch(() => setStatus("error"));
  }, []);

  return (
    <div style={{ fontFamily: "monospace", padding: "40px" }}>
      <h1>GitOps Demo App</h1>
      <p>Status: <strong>{status}</strong></p>
      <p>Environment: <strong>{env}</strong></p>
    </div>
  );
}

export default App;
