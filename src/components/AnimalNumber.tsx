export function AnimalNumber({ number }: { number?: number }) {
  return number === undefined ? null : (
    <span className="animal-number" aria-hidden="true">
      {number}
    </span>
  );
}
