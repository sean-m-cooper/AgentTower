// src/components/Dot.jsx
export default function Dot({ color, size = 8 }) {
  return (
    <span style={{ position: 'relative', display: 'inline-block', width: size, height: size, flexShrink: 0 }}>
      <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: color, opacity: 0.2, animation: 'ping 2s ease-in-out infinite' }} />
      <span style={{ position: 'absolute', inset: '2px', borderRadius: '50%', background: color }} />
    </span>
  )
}
