const SPEED_LINES = Array.from({ length: 18 }, (_, index) => {
  const angle = (index / 18) * 90 - 10;
  const rad = (angle * Math.PI) / 180;

  return {
    x2: (280 * Math.cos(rad)).toFixed(6),
    y2: (280 * Math.sin(rad)).toFixed(6),
  };
});

const CORNER_LINES = Array.from({ length: 12 }, (_, index) => {
  const angle = (index / 12) * 80;
  const rad = (angle * Math.PI) / 180;

  return {
    x2: (200 * Math.cos(rad)).toFixed(6),
    y2: (200 * Math.sin(rad)).toFixed(6),
  };
});

export default function GridBackground() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 0,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "-50px",
          left: "-50px",
          right: "-50px",
          bottom: "-50px",
          backgroundImage: `
            linear-gradient(rgba(230, 57, 70, 0.09) 1px, transparent 1px),
            linear-gradient(90deg, rgba(230, 57, 70, 0.09) 1px, transparent 1px)
          `,
          backgroundSize: "60px 60px",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: "-50px",
          left: "-50px",
          right: "-50px",
          bottom: "-50px",
          backgroundImage: `
            linear-gradient(rgba(230, 57, 70, 0.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(230, 57, 70, 0.035) 1px, transparent 1px)
          `,
          backgroundSize: "20px 20px",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 18% 16%, rgba(230, 57, 70, 0.16) 0%, rgba(230, 57, 70, 0.05) 22%, transparent 45%), radial-gradient(circle at 80% 24%, rgba(255, 209, 102, 0.08) 0%, rgba(255, 209, 102, 0.03) 18%, transparent 32%), radial-gradient(circle at 50% 70%, rgba(6, 214, 160, 0.06) 0%, transparent 26%)",
        }}
      />

      <svg
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "280px",
          height: "280px",
          opacity: 0.06,
        }}
        viewBox="0 0 280 280"
        fill="none"
      >
        {SPEED_LINES.map((line, index) => (
          <line
            key={index}
            x1="0"
            y1="0"
            x2={line.x2}
            y2={line.y2}
            stroke="#e63946"
            strokeWidth="1"
          />
        ))}
      </svg>

      <svg
        style={{
          position: "absolute",
          bottom: 0,
          right: 0,
          width: "280px",
          height: "280px",
          opacity: 0.06,
          transform: "rotate(180deg)",
        }}
        viewBox="0 0 280 280"
        fill="none"
      >
        {SPEED_LINES.map((line, index) => (
          <line
            key={index}
            x1="0"
            y1="0"
            x2={line.x2}
            y2={line.y2}
            stroke="#e63946"
            strokeWidth="1"
          />
        ))}
      </svg>

      <svg
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: "200px",
          height: "200px",
          opacity: 0.04,
          transform: "scaleX(-1)",
        }}
        viewBox="0 0 200 200"
        fill="none"
      >
        {CORNER_LINES.map((line, index) => (
          <line
            key={index}
            x1="0"
            y1="0"
            x2={line.x2}
            y2={line.y2}
            stroke="#ffd166"
            strokeWidth="1"
          />
        ))}
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0, 0, 0, 0.04) 3px, rgba(0, 0, 0, 0.04) 4px)",
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 50%, rgba(0, 0, 0, 0.45) 100%)",
        }}
      />
    </div>
  );
}
