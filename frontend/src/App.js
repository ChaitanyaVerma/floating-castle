export default function App() {
  return (
    <iframe
      data-testid="game-frame"
      title="Floating Castle Dice Kingdom"
      src="/game/index.html"
      style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", border: 0, display: "block" }}
    />
  );
}
