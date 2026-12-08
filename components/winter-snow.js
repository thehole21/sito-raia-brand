const snowflakes = [
  [5, 3, 10, 4], [12, 2, 14, 8], [20, 4, 12, 2],
  [27, 2, 15, 11], [33, 3, 13, 6], [41, 2, 11, 3],
  [48, 3, 16, 10], [55, 2, 12, 7], [62, 4, 14, 5],
  [70, 2, 11, 8], [76, 3, 15, 4], [83, 2, 13, 9],
  [89, 3, 12, 2], [95, 4, 17, 12],
];

export default function WinterSnow() {
  return (
    <div className="christmas-snow" id="christmas-snow" aria-hidden="true">
            {snowflakes.map(([position, size, duration, offset]) => (
              <i key={position} style={{
                '--flake-position': `${position}%`,
                '--flake-size': `${size}px`,
                '--flake-duration': `${duration}s`,
                '--flake-offset': `-${offset}s`,
              }} />
            ))}
          </div>
  );
}
