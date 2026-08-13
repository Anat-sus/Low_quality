const { useState } = React;
const { createRoot } = ReactDOM;
const VoiceToInventory = window.VoiceToInventory;

function App() {
  const [inventory, setInventory] = useState([]);

  return (
    <VoiceToInventory
      onSave={(items) => setInventory((current) => [...items, ...current])}
    />
  );
}

createRoot(document.getElementById('root')).render(<App />);
